# ADR-0005: PostgreSQL with TimescaleDB for all storage

- **Status:** Accepted
- **Date:** 2026-11-26

## Context

HomePulse stores two kinds of data: relational data (devices, capabilities, automation rules, commands, alerts) and time-series telemetry. Estimated load: about 30 sensors at one reading every 10 s, which is roughly 260,000 rows per day or 95 million per year. Charts must load quickly for ranges from one hour to one year.

## Decision drivers

- One database to run, back up and explain.
- Fast chart queries over long ranges without sending millions of points to the browser.
- Automatic retention and compression so a Raspberry Pi's disk does not fill up.
- Plain SQL and good TypeScript tooling (Drizzle).

## Considered options

1. PostgreSQL 16 with the TimescaleDB extension
2. Plain PostgreSQL 16 (BRIN index on time, hand-written rollups)
3. InfluxDB (or VictoriaMetrics) for telemetry, PostgreSQL for the rest
4. SQLite

## Decision

Option 1, in a single container (`timescale/timescaledb`). Telemetry is a narrow hypertable `telemetry(time, device_id, metric, value)`. Continuous aggregates `telemetry_1m` and `telemetry_1h` (avg, min, max) back the charts, and the API picks the resolution from the requested range. Policies: raw data kept 30 days, 1-minute data 1 year, hourly data indefinitely; compression after 7 days. All other tables are ordinary Postgres tables in the same database.

Plain PostgreSQL remains the measured baseline: the thesis compares query latency for a 30-day chart with and without TimescaleDB.

## Comparison

| Driver | Postgres + Timescale | Plain Postgres | InfluxDB + Postgres | SQLite |
| --- | --- | --- | --- | --- |
| One database | Yes | Yes | No, two | Yes |
| Downsampled chart queries | Continuous aggregates | Hand-written jobs | Built in | Hand-written |
| Retention and compression | Policies, ~90% compression | Hand-written | Built in | Manual |
| Joins telemetry with devices and rules | Yes, plain SQL | Yes | No, cross-database | Yes |
| Drizzle / TypeScript tooling | Yes (raw SQL for Timescale functions) | Yes | Separate client | Yes |
| Footprint on a Pi | Moderate | Moderate | Higher (two engines) | Lowest |
| Licence | Apache core; compression and aggregates under the free Timescale License | PostgreSQL licence | MIT (v2 OSS) | Public domain |

## Consequences

- **Positive:** one engine for everything; fast long-range charts; bounded disk use; a measurable comparison for the thesis.
- **Negative:** some features use the Timescale License (free to self-host, not OSI open source); Drizzle cannot model hypertables or aggregates, so they are created in raw SQL migrations.
- **Follow-ups:** a raw SQL migration for hypertable, aggregates and policies in Milestone 1; a benchmark script for the thesis in Milestone 5.
