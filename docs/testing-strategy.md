# Testing and demonstration strategy

The goal is confidence that each boundary works, at the lowest cost per test. Most tests are fast unit tests of pure domain logic; a smaller number run against **real** Mosquitto and TimescaleDB; a handful drive the whole system through the browser. During the foundations, every checkpoint ends with a gate of logic, edge-case and performance tests, listed in the [build plan](build-plan.md).

```mermaid
flowchart TB
    e2e["<b>End-to-end</b> · Playwright<br/>full Compose stack + simulator scenarios<br/><i>~10 tests, minutes</i>"]
    integ["<b>Integration</b> · Vitest + Testcontainers<br/>real Mosquitto and TimescaleDB per suite<br/><i>~30 tests, tens of seconds</i>"]
    contract["<b>Contract</b> · Vitest<br/>Zod schemas: simulator, API and web agree<br/><i>~30 tests, milliseconds</i>"]
    unit["<b>Unit</b> · Vitest<br/>domain logic with fake ports and clock<br/><i>~200 tests, milliseconds</i>"]
    e2e --- integ --- contract --- unit
```

## Test levels

| Level | Tool | What it covers | Example |
| --- | --- | --- | --- |
| Unit | Vitest | Domain logic in `domain/` with in-memory fakes for every port and a fake `Clock` | Rule "temp < 18 for 10 min AND window closed" fires exactly once with cooldown |
| Contract | Vitest + `packages/contracts` | Every simulator message parses with the API's schema; WebSocket events parse in the web client | Simulator `state` for each device type validates against `StateMessage` |
| Integration | Vitest + Testcontainers | Adapters against real infrastructure: MQTT ingestion, Drizzle repositories, Timescale aggregates, WebSocket broadcast | Publish a reading → row exists in `telemetry` and an event arrives on `/ws` |
| End-to-end | Playwright + Compose | User journeys through the browser with the simulator running | Toggle a light → UI shows pending → confirmed within 1 s |
| Performance | k6 or a Node script + SQL | Measurements for the evaluation chapter | Ingestion rate, sensor-to-screen latency, 30-day chart query time with and without Timescale |

**Why Testcontainers instead of a shared Compose stack in CI:** each suite gets a fresh, isolated broker and database, tests can run in parallel, and the same command works locally and in CI. A shared stack is simpler but leaks state between tests. On macOS the containers run in Colima, which needs three environment variables and a port-plus-readiness wait strategy ([development setup](development-setup.md#environment-variables-for-testcontainers)).

**Why not mock MQTT and the database in integration tests:** the riskiest code is exactly the glue to those systems (topic wildcards, QoS, SQL for hypertables). Mocks would hide those bugs.

## CI pipeline (GitHub Actions)

```mermaid
flowchart LR
    push["push / PR"] --> install["pnpm install<br/>(cached)"]
    install --> lint["lint +<br/>dependency rules"]
    install --> types["typecheck"]
    install --> unit["unit +<br/>contract tests"]
    lint & types & unit --> integ["integration tests<br/>(Testcontainers)"]
    integ --> build["build images<br/>amd64 + arm64<br/>(native arm64 runner)"]
    build --> e2e["e2e smoke<br/>(main branch only)"]
```

Target: under 5 minutes for a pull request (e2e runs on `main` only).

## Demonstration plan

Demos never depend on hardware or internet. The simulator runs named scenarios on demand:

| Scenario | Shows |
| --- | --- |
| `normal-day` | Live telemetry, history charts filling up, availability |
| `door-left-open` | Event detection, automation with AND condition, in-app alert |
| `cold-morning` | Schedule-based rule switching the thermostat setpoint |
| `device-offline` | Last Will, tile greys out, availability alert |
| `command-timeout` | Simulated device ignores a command; UI reverts and shows the error |

The final demo (Milestone 5) runs on a Raspberry Pi with one real sensor and one real actuator next to simulated devices, showing that both behave identically in the UI.

## Measurements for the thesis

| Metric | Method | Target |
| --- | --- | --- |
| Sensor-to-screen latency | Timestamp at simulator publish vs. browser receive (p50, p95) | p95 < 500 ms on LAN |
| Ingestion throughput | Simulator in load mode, increasing devices until lag appears | > 500 msg/s on a Pi 4 |
| Chart query time | 30-day and 1-year range, raw vs. continuous aggregates vs. plain Postgres | < 300 ms with aggregates |
| Storage | Disk use per month of simulated data, with and without compression | Report ratio |
| Resource use | CPU and RAM of the whole stack on the Pi at idle and under load | Report |
