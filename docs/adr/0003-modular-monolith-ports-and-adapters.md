# ADR-0003: Modular monolith with ports and adapters

- **Status:** Accepted
- **Date:** 2026-11-26

## Context

The guiding principle is "solid foundations first": later features (automations, alerts, auth, real hardware, analytics) must plug in without refactoring or breaking changes, and modules must not grow into tangled dependencies. At the same time the system runs on one small machine for one household, so operational simplicity matters.

## Decision drivers

- Features added later must not force changes in existing modules.
- Domain logic (rules engine, command correlation) must be unit-testable without a broker or database.
- One process and few containers, so it runs well on a Raspberry Pi.
- Easy to explain and defend in the thesis.

## Considered options

1. Modular monolith: one API process, modules as Fastify plugins, ports and adapters inside, modules talk through an in-process event bus
2. Layered monolith (controllers → services → repositories) without module boundaries
3. Microservices (separate ingestion, API, automation services) connected by MQTT or a queue

## Decision

Option 1. The API is one Node process with this structure:

- `domain/` holds pure logic and **port** interfaces (`DeviceRepository`, `TelemetryStore`, `MessageBus`, `EventBroadcaster`, `Clock`). It imports no framework.
- `adapters/` implement those ports (Drizzle, MQTT.js, WebSocket, system clock).
- `modules/` (devices, telemetry, commands, automations, alerts) are Fastify plugins. A module never imports another module. Modules react to typed **domain events** (`TelemetryReceived`, `DeviceStateChanged`, `CommandAcknowledged`, ...) on an in-process event bus.
- `app.ts` is the single composition root that wires adapters into modules.

Example: the automations module subscribes to `TelemetryReceived`. The telemetry module does not know automations exist, so adding alerts later is a new subscriber, not an edit to telemetry.

## Comparison

| Driver | Modular monolith | Layered monolith | Microservices |
| --- | --- | --- | --- |
| Add features without touching others | Yes, new module subscribes to events | Weak, services call each other directly | Yes |
| Domain testable without infrastructure | Yes, ports are faked | Partly | Yes, per service |
| Operational weight on a Pi | One process | One process | 3+ processes, more failure modes |
| Debugging and local dev | Simple | Simple | Distributed tracing needed |
| Path to split later | Move a module behind its port | Hard | Already split |
| Thesis defensibility | Strong, a well-known pattern | Weak, no boundaries | Over-engineered for one household |

## Consequences

- **Positive:** clean seams for every planned extension; fast unit tests; one container for the backend.
- **Negative:** the in-process event bus and in-memory WebSocket connections assume a single API instance. Scaling to several instances would need Postgres LISTEN/NOTIFY or a broker topic as the event transport, which is a contained change behind the `EventBroadcaster` port.
- **Follow-ups:** add an ESLint import rule (`no-restricted-imports` or dependency-cruiser) in Milestone 0b so `domain/` and cross-module imports fail CI.
