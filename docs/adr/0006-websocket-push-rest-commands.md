# ADR-0006: WebSocket for push, REST for commands

- **Status:** Accepted
- **Date:** 2026-11-26

## Context

The dashboard must show telemetry, device state, availability and alerts in real time, and must let the user send commands (turn on a light, set a thermostat). The browser keeps server data in the TanStack Query cache.

## Decision drivers

- Live updates under 500 ms on the LAN.
- The API stays the only gateway: validation, logging and auth happen in one place.
- Commands must be easy to validate, log and test.
- One source of truth for data on the client.

## Considered options

1. One WebSocket endpoint for server → client events; commands via REST
2. Server-Sent Events for push; commands via REST
3. Browser connects directly to Mosquitto over MQTT-over-WebSockets
4. Everything (queries and commands) over one WebSocket

## Decision

Option 1. `GET /ws` (via the same-origin reverse proxy) streams typed events: `telemetry`, `device_state`, `availability`, `command_status`, `alert`. They are defined as a Zod discriminated union in `packages/contracts`. The web client writes each event into the TanStack Query cache (`setQueryData`), so components read one cache whether data came from REST or the socket. Commands are `POST /api/v1/devices/:id/commands`, return `202 Accepted` with a `commandId`, and their outcome arrives later as a `command_status` event.

## Comparison

| Driver | WebSocket push + REST | SSE + REST | Browser → MQTT direct | All over WebSocket |
| --- | --- | --- | --- | --- |
| Latency | Low | Low | Lowest | Low |
| API is the only gateway | Yes | Yes | No, browser bypasses validation and logs | Yes |
| Commands testable with plain HTTP | Yes | Yes | No | No |
| Reconnect handling | Small custom hook | Built into browsers | Library | Custom |
| Two-way later (e.g. live subscriptions per view) | Possible | No | Yes | Yes |
| Connection limits on HTTP/1.1 | None | 6 per host | None | None |
| Complexity | Low | Lowest | Medium (broker ACLs per user) | High (own RPC protocol) |

SSE is a close second and would also work. WebSocket wins because Fastify supports it as a first-class route and it leaves room for two-way features without changing transport.

## Consequences

- **Positive:** commands are plain, testable HTTP; live data has one channel and one event schema; the client cache stays consistent.
- **Negative:** reconnect and resubscribe logic must be written (a small hook with backoff, refetching queries after reconnect).
- **Follow-ups:** the in-memory connection registry assumes one API instance ([ADR-0003](0003-modular-monolith-ports-and-adapters.md)).
