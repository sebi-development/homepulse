# 3. API components (C4 level 3)

The API is a **modular monolith with ports and adapters** ([ADR-0003](../adr/0003-modular-monolith-ports-and-adapters.md)). The goal is that later features plug in as new modules, without edits to existing ones.

```mermaid
flowchart TB
    subgraph inbound["Inbound adapters"]
        direction LR
        rest["<b>REST routes</b><br/>Fastify + Zod"]
        wsIn["<b>WebSocket endpoint</b><br/>/ws handshake"]
        mqttIn["<b>MQTT ingestion</b><br/>MQTT.js subscriber"]
        sched["<b>Scheduler</b><br/>time-based triggers"]
    end

    subgraph modules["Application modules (Fastify plugins, never import each other)"]
        direction LR
        devices["<b>devices</b><br/>registry, capabilities,<br/>current state"]
        telemetry["<b>telemetry</b><br/>record readings,<br/>history queries"]
        commands["<b>commands</b><br/>send, correlate ack,<br/>timeouts"]
        automations["<b>automations</b><br/>triggers, AND/OR<br/>conditions, actions"]
        alerts["<b>alerts</b><br/>raise, list,<br/>acknowledge"]
        realtime["<b>realtime</b><br/>forwards events<br/>to browsers"]
    end

    bus{{"<b>Domain event bus</b><br/>in-process, typed"}}

    subgraph ports["Ports (interfaces in domain/)"]
        direction LR
        pRepo["Device / Command / Rule<br/>Repository"]
        pTs["TelemetryStore"]
        pMsg["MessageBus"]
        pBc["EventBroadcaster"]
        pClock["Clock"]
    end

    subgraph outbound["Outbound adapters"]
        direction LR
        drizzle["<b>Drizzle repositories</b><br/>PostgreSQL"]
        tsdb["<b>Timescale store</b><br/>batched inserts"]
        mqttOut["<b>MQTT publisher</b><br/>+ device format adapters"]
        wsOut["<b>WebSocket broadcaster</b><br/>connection registry"]
        clock["<b>System clock</b>"]
    end

    inbound -->|"call module use cases"| modules
    modules <-->|"publish and subscribe"| bus
    modules -->|"depend only on interfaces"| ports
    pRepo -.-|"implemented by"| drizzle
    pTs -.- tsdb
    pMsg -.- mqttOut
    pBc -.- wsOut
    pClock -.- clock
```

Solid arrows show the allowed direction of dependency. Dotted lines connect a port to the adapter that implements it, wired once in `app.ts`. Nothing points into `modules` from `outbound`: infrastructure depends on the domain, never the other way round.

## Dependency rules

| Rule | Why | Enforced by |
| --- | --- | --- |
| `domain/` imports no framework or I/O library | Logic is unit-testable with fakes, and swapping a library never touches it | dependency-cruiser rule in CI ([ADR-0009](../adr/0009-toolchain-refresh-node-26.md)) |
| A module never imports another module | Prevents spaghetti; modules stay replaceable | dependency-cruiser rule in CI |
| Modules talk via domain events or ports | Adding a feature means adding a subscriber, not editing a producer | Code review, ADR-0003 |
| Only `app.ts` constructs adapters | One place to see and change wiring | Code review |
| Every boundary is parsed with Zod | Invalid input never reaches the domain | Shared `packages/contracts` |

## Domain events (v1)

| Event | Produced by | Consumed by |
| --- | --- | --- |
| `DeviceAnnounced` | devices (from `meta` topic) | realtime |
| `TelemetryReceived` | telemetry | automations, realtime |
| `DeviceStateChanged` | devices | automations, commands (correlation), realtime |
| `AvailabilityChanged` | devices | alerts, realtime |
| `CommandRequested` / `CommandAcknowledged` / `CommandTimedOut` | commands | realtime |
| `RuleFired` | automations | alerts, commands (actions) |
| `AlertRaised` | alerts | realtime |

**Example of the extension principle:** alerts arrive in Milestone 3 as a new module that subscribes to `RuleFired` and `AvailabilityChanged`. No existing module changes.

## Folder mapping

```
apps/api/src/
├── domain/           entities, value objects, rules engine, ports, event types
├── adapters/
│   ├── db/           Drizzle schema, repositories, Timescale store
│   ├── mqtt/         client, ingestion subscriber, publisher
│   ├── devices/      native + foreign format adapters (Zigbee2MQTT later)
│   ├── ws/           /ws endpoint, connection registry, broadcaster
│   └── clock/
├── modules/          devices/, telemetry/, commands/, automations/, alerts/, realtime/
├── shared/           event bus, logger, auth hook, config (Zod-validated env)
└── app.ts            composition root
```
