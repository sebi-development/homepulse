# 2. Containers (C4 level 2)

HomePulse runs as five Docker Compose services on one host (laptop for development, Raspberry Pi 4/5 for the final demo). Images are built for `amd64` and `arm64`.

```mermaid
flowchart LR
    user["<b>Homeowner</b><br/><i>[Person]</i>"]

    subgraph compose["Docker Compose · one host on the LAN"]
        direction LR
        web["<b>Web</b><br/><i>[nginx + React 19 SPA]</i><br/>Serves the UI; reverse-proxies<br/>/api and /ws to the API"]
        api["<b>API</b><br/><i>[Node.js 26 + Fastify]</i><br/>REST + WebSocket, MQTT ingestion,<br/>rules engine, command tracking"]
        broker["<b>MQTT broker</b><br/><i>[Eclipse Mosquitto 2.1]</i><br/>Device message bus,<br/>retained state, Last Will"]
        db[("<b>Database</b><br/><i>[PostgreSQL 18 + TimescaleDB]</i><br/>Devices, rules, commands,<br/>telemetry hypertable")]
        sim["<b>Simulator</b><br/><i>[Node.js + MQTT.js]</i><br/>Virtual devices and<br/>demo scenarios"]
    end

    hw["<b>Physical devices</b><br/><i>[ESP32, Zigbee2MQTT]</i><br/>Milestone 4"]

    user -->|"HTTP :8080"| web
    web -->|"HTTP /api, WebSocket /ws"| api
    api -->|"SQL, TCP :5432"| db
    api <-->|"MQTT :1883<br/>sub state, pub set"| broker
    sim <-->|"MQTT :1883<br/>pub state, sub set"| broker
    hw <-.->|"MQTT :1883"| broker

    classDef person fill:#08427b,stroke:#052e56,color:#ffffff
    classDef container fill:#438dd5,stroke:#2e6295,color:#ffffff
    classDef store fill:#438dd5,stroke:#2e6295,color:#ffffff
    classDef external fill:#999999,stroke:#6b6b6b,color:#ffffff
    class user person
    class web,api,broker,sim container
    class db store
    class hw external
```

## Containers

| Container | Technology | Responsibility | Exposed |
| --- | --- | --- | --- |
| Web | nginx serving the Vite build of the React app | Static UI; single origin for the browser by proxying `/api` and `/ws`, so no CORS | `:8080` |
| API | Node.js 26, Fastify 5, Drizzle, MQTT.js | The only gateway: REST and WebSocket for the browser, ingestion and commands over MQTT, automations, persistence | internal |
| MQTT broker | Eclipse Mosquitto 2.1 | Pub/sub for devices; password-file and ACL-file plugins; retained state and Last Will for availability | `:1883` on LAN for real devices |
| Database | PostgreSQL 18 + TimescaleDB | Relational data and telemetry hypertable with continuous aggregates and retention | internal |
| Simulator | Node.js 26, MQTT.js | Virtual devices that implement the MQTT contract | internal |

## Design notes

- **Why the browser never talks to MQTT directly:** the API stays the single place for validation, logging and (later) auth ([ADR-0006](../adr/0006-websocket-push-rest-commands.md)).
- **Why ingestion is inside the API:** one process means one hop from device to browser and one container less on a Pi. The ingestion code sits behind a port, so it can move into its own container if ever needed ([ADR-0003](../adr/0003-modular-monolith-ports-and-adapters.md)).
- **Development mode:** `compose.dev.yaml` runs only the broker and database in Docker (Colima on macOS); web, API and simulator run on the host with hot reload. See [development setup](../development-setup.md).
- **Optional later container:** `analytics` (Python) reads the database and publishes results as JSON over MQTT ([ADR-0002](../adr/0002-typescript-monorepo.md)).
