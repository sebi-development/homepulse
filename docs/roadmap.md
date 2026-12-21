# Roadmap

Seven milestones from foundations to submission on **2027-04-30**. Each milestone is a **vertical slice**: it ends with something that runs end to end and can be demonstrated, not with a finished layer. Thesis writing runs in parallel from January.

> **M0b is being built as ten checkpoints (C0 to C9)**, each with its own test gate: see the [foundation build plan](build-plan.md). It proposes new dates (foundations done January 25, feature freeze April 11), which replace the dates below once approved in C0.

```mermaid
gantt
    title HomePulse roadmap, Nov 2026 to Apr 2027
    dateFormat YYYY-MM-DD
    axisFormat %d %b
    tickInterval 2week

    section Foundations
    M0a Design, ADRs, diagrams        :done, m0a, 2026-11-26, 2026-11-30
    Supervisor checkpoint             :milestone, cp1, 2026-11-30, 0d
    M0b Runnable skeleton, CI         :m0b, 2026-12-01, 2026-12-20
    Semester credit (date TBC)        :milestone, cp2, 2026-12-18, 0d

    section Product
    M1 Telemetry and history          :m1, 2026-12-21, 2027-01-17
    Hardware purchased                :milestone, hw, 2026-12-31, 0d
    M2 Device control, scenarios      :m2, 2027-01-18, 2027-02-07
    M3 Automations and alerts         :m3, 2027-02-08, 2027-03-07
    M4 Real hardware integration      :m4, 2027-03-08, 2027-03-21
    M5 Auth, Pi deploy, benchmarks    :m5, 2027-03-22, 2027-04-04
    Feature freeze                    :milestone, ff, 2027-04-04, 0d

    section Thesis
    Theory and analysis chapters      :t1, 2027-01-04, 2027-02-28
    Design and implementation chapters:t2, 2027-03-01, 2027-04-11
    Evaluation chapter, measurements  :t3, 2027-04-05, 2027-04-18
    Review, corrections, formatting   :t4, 2027-04-19, 2027-04-27
    Submission                        :crit, milestone, sub, 2027-04-30, 0d
```

## Milestones and exit criteria

| Milestone | Dates | Scope | Done when |
| --- | --- | --- | --- |
| **M0a Design** | 26–30 Nov 2026 | README, CLAUDE.md, 8 ADRs, C4 / sequence / ER diagrams, MQTT contract, roadmap, testing strategy | Repository link sent to the supervisor |
| **M0b Skeleton** | 1–20 Dec 2026 | pnpm monorepo, `packages/contracts`, Compose stack (5 services), simulator with 3 devices, ingestion + batched storage, `/ws`, web with device list, one live chart, one working toggle; CI (lint, typecheck, unit, one integration test) | `docker compose up` shows live data and a confirmed toggle; CI green |
| **M1 Telemetry and history** | 21 Dec – 17 Jan | Hypertable + continuous aggregates + retention; history API with automatic resolution; dashboard tiles per room; history page with range picker; availability display | 30-day chart loads under 300 ms with a year of simulated data |
| **M2 Control and scenarios** | 18 Jan – 7 Feb | All 6 device types; command tracking with ack/timeout; simulator scenarios (`door-left-open`, `cold-morning`, `device-offline`); device detail page | Every actuator round-trips with confirmation; timeouts shown in UI |
| **M3 Automations and alerts** | 8 Feb – 7 Mar | Rules engine (triggers, AND/OR conditions, schedules, cooldown), rule editor form, rule run history, in-app alerts | Demo: "if door open for 5 min and outside temp < 10 °C, raise alert and turn plug off" works |
| **M4 Real hardware** | 8–21 Mar | ESP32 firmware or ESPHome speaking the native contract; Zigbee2MQTT adapter; mixed real + simulated home | One real sensor and one real actuator work with no core code changes |
| **M5 Hardening** | 22 Mar – 4 Apr | Local admin login (auth seam filled), Raspberry Pi deployment, Mosquitto TLS option, Playwright e2e suite, benchmarks (latency, ingestion rate, Timescale vs plain Postgres) | Runs on a Pi; measurements recorded for the evaluation chapter |
| **Thesis** | 4 Jan – 30 Apr 2027 | Written in parallel; final review after feature freeze | Submitted by 30 Apr 2027 |

## Risk buffer and cut line

If time runs short, scope is cut from the end, never from foundations or tests:

1. **First to cut:** Mosquitto TLS, Zigbee2MQTT adapter (keep ESP32 only), rule schedules (keep event triggers).
2. **Then:** auth (keep the seam, document it as future work).
3. **Never cut:** the end-to-end pipeline, command confirmation, automations with AND/OR, tests, CI, the evaluation measurements.

## Assumptions to confirm

- The semester credit date (shown as 18 Dec) is a placeholder until the supervisor confirms it.
- Writing language and template follow VŠB FEI rules (thesis text in Czech; code and repository in English).
