# Architecture overview

HomePulse is a **local-first** system: every component runs on one machine on the home network, and nothing depends on the internet. Devices talk MQTT to a local broker; one API process ingests their messages, stores them, runs automations and pushes live updates to the browser.

The diagrams follow the [C4 model](https://c4model.com/) (context → containers → components) and are written in Mermaid so they render on GitHub and are versioned with the code.

| # | Document | Question it answers |
| --- | --- | --- |
| 1 | [System context](01-system-context.md) | Who uses HomePulse and what does it talk to? |
| 2 | [Containers](02-containers.md) | Which deployable parts exist and how do they communicate? |
| 3 | [API components](03-api-components.md) | How is the backend structured internally, and why won't it turn into spaghetti? |
| 4 | [Data flows](04-data-flows.md) | What happens, step by step, when a sensor reports or the user flips a switch? |
| 5 | [Data model](05-data-model.md) | What is stored, and how? |
| 6 | [MQTT contract](06-mqtt-contract.md) | Exactly which topics and payloads must a device (real or simulated) use? |

## Quality goals

These are the properties the architecture optimises for, in priority order. Each is measured or demonstrated in the thesis ([testing strategy](../testing-strategy.md)).

| Priority | Quality goal | Target (to be measured) | Main mechanism |
| --- | --- | --- | --- |
| 1 | **Local autonomy** | Full function with the internet unplugged | Docker Compose on one host, no external calls |
| 2 | **Extensibility** | New feature = new module, no edits to existing ones | Ports and adapters, domain events ([ADR-0003](../adr/0003-modular-monolith-ports-and-adapters.md)) |
| 3 | **Hardware independence** | Simulator and real device interchangeable without code change | MQTT contract ([ADR-0004](../adr/0004-mqtt-device-boundary.md)) |
| 4 | **Responsiveness** | Sensor-to-screen latency under 500 ms on the LAN | In-process ingestion, WebSocket push |
| 5 | **Efficiency** | Runs on a Raspberry Pi 4 (4 GB); long-range charts under 300 ms | TimescaleDB aggregates, batched inserts |
| 6 | **Correctness at boundaries** | Invalid messages are rejected and counted, never crash the API | Zod validation at every edge |

## Key constraints

- Single developer, final deadline 2027-04-30.
- One household: up to about 30 devices and a handful of users.
- No physical hardware until Milestone 4 ([ADR-0007](../adr/0007-simulation-first.md)).
- No authentication before Milestone 5, with an auth seam in place ([ADR-0008](../adr/0008-auth-deferred-with-seam.md)).

## Decision log

All architectural decisions, with the alternatives that were considered, are in [docs/adr](../adr/README.md).
