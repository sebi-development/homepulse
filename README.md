# HomePulse

**Local-first smart home monitoring and control.** Real-time telemetry, history charts, device control and automations, running entirely on your home network with no cloud dependency.

> Bachelor's thesis project, VŠB – Technical University of Ostrava, Faculty of Electrical Engineering and Computer Science.
> *Development of a Web Application for Local Smart Home Monitoring and Control* (*Vývoj webové aplikace pro lokální správu a monitoring chytré domácnosti*).

**Status:** Milestone 0, foundations. Architecture, decisions and roadmap are defined; the runnable skeleton is next. See the [roadmap](docs/roadmap.md) and the [foundation build plan](docs/build-plan.md).

---

## Why local-first

| Goal | How HomePulse meets it |
| --- | --- |
| Works without internet | Every component runs in Docker Compose on one machine on the LAN (laptop or Raspberry Pi 4/5). No external services are called. |
| Privacy | Telemetry never leaves the house. There is no vendor cloud and no account. |
| Low latency | Device → broker → API → browser stays on the LAN. Target: under 500 ms from sensor reading to screen. |
| Hardware-agnostic | Devices speak a documented MQTT contract. A simulator implements the same contract, so the whole system runs and is testable without physical hardware. |

## Architecture at a glance

```mermaid
flowchart LR
    user["Homeowner<br/><i>browser on the LAN</i>"]

    subgraph lan["Local network · Docker Compose"]
        web["Web<br/><i>React 19 + Vite, served by nginx</i>"]
        api["API<br/><i>Node.js 26 + Fastify</i><br/>REST, WebSocket, ingestion, rules"]
        broker["MQTT broker<br/><i>Eclipse Mosquitto 2.1</i>"]
        db[("PostgreSQL 18<br/>+ TimescaleDB")]
        sim["Device simulator<br/><i>Node.js 26 + MQTT.js</i>"]
    end

    hw["Physical devices<br/><i>ESP32, Zigbee2MQTT</i><br/>(later milestone)"]

    user -->|"HTTP"| web
    web -->|"proxies /api and /ws"| api
    api <-->|"MQTT"| broker
    sim <-->|"MQTT"| broker
    hw -.->|"MQTT, same contract"| broker
    api -->|"SQL"| db
```

Devices only ever talk MQTT to the broker, and the browser only ever talks HTTP and WebSocket to the API. Swapping the simulator for real hardware changes nothing to the right of the broker. Details are in [docs/architecture](docs/architecture/README.md).

## Tech stack

| Layer | Technology | Decision record |
| --- | --- | --- |
| Language | TypeScript (strict) across the whole monorepo | [ADR-0002](docs/adr/0002-typescript-monorepo.md) |
| Frontend | React 19, Vite, Tailwind CSS, TanStack Query and Router, Recharts | [ADR-0002](docs/adr/0002-typescript-monorepo.md) |
| API | Fastify 5, Zod, @fastify/websocket, Drizzle ORM | [ADR-0002](docs/adr/0002-typescript-monorepo.md) |
| Architecture style | Modular monolith, ports and adapters | [ADR-0003](docs/adr/0003-modular-monolith-ports-and-adapters.md) |
| Device protocol | MQTT via Eclipse Mosquitto, versioned topic contract | [ADR-0004](docs/adr/0004-mqtt-device-boundary.md) |
| Storage | PostgreSQL 18 + TimescaleDB | [ADR-0005](docs/adr/0005-postgres-timescaledb.md), [ADR-0009](docs/adr/0009-toolchain-refresh-node-26.md) |
| Real-time | WebSocket push, commands over REST | [ADR-0006](docs/adr/0006-websocket-push-rest-commands.md) |
| Devices | Simulation first, real hardware later | [ADR-0007](docs/adr/0007-simulation-first.md) |
| Security | No auth in v1, auth seam from day one | [ADR-0008](docs/adr/0008-auth-deferred-with-seam.md) |
| Runtime | Node.js 26 LTS running TypeScript natively; Docker Compose, amd64 + arm64 images | [ADR-0009](docs/adr/0009-toolchain-refresh-node-26.md) |
| Tooling | pnpm, TypeScript 7, Oxlint, dependency-cruiser | [ADR-0009](docs/adr/0009-toolchain-refresh-node-26.md) |
| Quality | Vitest, Testcontainers, Playwright, GitHub Actions | [Testing strategy](docs/testing-strategy.md) |

## Repository layout

```
homepulse/
├── apps/
│   ├── web/          React frontend
│   ├── api/          Fastify backend (domain, adapters, modules)
│   ├── simulator/    virtual devices over MQTT
│   └── analytics/    optional Python service (later)
├── packages/
│   ├── contracts/    Zod schemas shared by web, api and simulator
│   └── config/       shared tsconfig, Oxlint and Prettier presets
├── infra/            Compose files, Mosquitto and database config
├── scripts/          developer scripts (Colima VM setup)
├── docs/             architecture, ADRs, roadmap, testing strategy
└── e2e/              Playwright end-to-end tests
```

## Quickstart

> Available from Milestone 0b (runnable skeleton).

```bash
git clone https://github.com/sebi-development/homepulse.git
cd homepulse
docker compose -f infra/compose.yaml up
# open http://localhost:8080
```

The simulator starts automatically, so the dashboard shows live data on first run.

## Documentation

- [Architecture overview and diagrams](docs/architecture/README.md)
- [MQTT device contract](docs/architecture/06-mqtt-contract.md)
- [Architecture Decision Records](docs/adr/README.md)
- [Roadmap and milestones](docs/roadmap.md)
- [Foundation build plan, checkpoints C0 to C9](docs/build-plan.md)
- [Testing and demonstration strategy](docs/testing-strategy.md)
- [Development setup (macOS + Colima)](docs/development-setup.md)
