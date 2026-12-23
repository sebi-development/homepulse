# Architecture Decision Records

Each significant decision is recorded as a short, immutable document: the context, the options considered, the decision and its consequences. Format: a lightweight variant of [MADR](https://adr.github.io/madr/).

A decision is never edited after it is accepted. If it changes, a new ADR supersedes it and the old one is marked `Superseded by ADR-XXXX`.

| ADR | Title | Status | Date |
| --- | --- | --- | --- |
| [0001](0001-record-architecture-decisions.md) | Record architecture decisions | Accepted | 2026-11-26 |
| [0002](0002-typescript-monorepo.md) | TypeScript monorepo with Fastify backend | Accepted | 2026-11-26 |
| [0003](0003-modular-monolith-ports-and-adapters.md) | Modular monolith with ports and adapters | Accepted | 2026-11-26 |
| [0004](0004-mqtt-device-boundary.md) | MQTT as the only device boundary | Accepted | 2026-11-26 |
| [0005](0005-postgres-timescaledb.md) | PostgreSQL with TimescaleDB for all storage | Accepted | 2026-11-26 |
| [0006](0006-websocket-push-rest-commands.md) | WebSocket for push, REST for commands | Accepted | 2026-11-26 |
| [0007](0007-simulation-first.md) | Simulation first, hardware later | Accepted | 2026-11-26 |
| [0008](0008-auth-deferred-with-seam.md) | Defer authentication, keep an auth seam | Accepted | 2026-11-26 |
| [0009](0009-toolchain-refresh-node-26.md) | Refresh the toolchain and stay on Node.js (version 26 LTS) | Accepted | 2026-12-21 |
| [0010](0010-develop-in-a-dev-container.md) | Develop in a dev container | Accepted | 2026-12-21 |

New ADR: copy [0000-template.md](0000-template.md), take the next number, open a PR.
