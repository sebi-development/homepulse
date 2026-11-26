# ADR-0002: TypeScript monorepo with Fastify backend

- **Status:** Accepted
- **Date:** 2026-11-26

## Context

The system has three programs that must agree on the same messages: the web app, the API, and the device simulator. The original proposal used Python (FastAPI) for the API and simulator and TypeScript for the web. The developer is fluent in TypeScript and Zod and has not used Python for about a year. The backend never talks to hardware directly; devices only speak MQTT to the broker ([ADR-0004](0004-mqtt-device-boundary.md)).

## Decision drivers

- One source of truth for every message crossing a boundary (MQTT, REST, WebSocket).
- Developer productivity within a fixed deadline (2027-04-30).
- Strong typing and runtime validation at every edge.
- Lightweight, modern tooling with little ceremony.
- Enforceable module boundaries ([ADR-0003](0003-modular-monolith-ports-and-adapters.md)).

## Considered options

1. TypeScript everywhere; Fastify backend
2. TypeScript everywhere; Express backend
3. TypeScript everywhere; NestJS backend
4. Python (FastAPI) backend and simulator, TypeScript frontend
5. TypeScript everywhere; Hono backend

## Decision

Option 1. Web, API and simulator are TypeScript in one pnpm workspace and share Zod schemas from `packages/contracts`. Fastify is the HTTP framework because it gives typed, schema-validated routes, an encapsulated plugin system that maps directly onto our modules, first-class WebSocket support and OpenAPI generation, without the decorator and dependency-injection ceremony of NestJS.

Python stays available for a later, optional analytics service (`apps/analytics`) that reads TimescaleDB and publishes results as JSON over MQTT. The core never depends on it.

## Comparison

| Driver | Fastify | Express 5 | NestJS | FastAPI (Python) | Hono |
| --- | --- | --- | --- | --- | --- |
| Shared contracts with web | One Zod package | One Zod package | One Zod package (or class-validator) | Generated TS types from OpenAPI; two schema systems | One Zod package |
| Validation and typing built in | Yes (schemas, type providers) | No, hand-wired middleware | Yes (decorators) | Yes (Pydantic) | Yes (validators) |
| Module encapsulation | Plugins with scoped dependencies | None | Strong (modules + DI) | None (folders only) | Weak |
| WebSocket support | @fastify/websocket | ws, manual | Gateways | Built in | Runtime-specific |
| OpenAPI | @fastify/swagger from the same schemas | Manual | @nestjs/swagger | Automatic | Plugin |
| Ceremony / learning cost | Low | Lowest | High | Medium (relearning Python) | Low |
| Ecosystem maturity on Node | High | Highest | High | n/a | Medium, edge-focused |
| Data-analysis libraries | Weak | Weak | Weak | Strong | Weak |

Express loses on structure: everything Fastify gives by default would be hand-built. NestJS enforces modules strongly but adds a heavy framework layer for a solo project. Hono is excellent for edge runtimes, which we do not need. FastAPI is a fine framework, but two languages mean two schema systems and slower progress for this developer, and its data-science advantage can be added later as a separate service.

## Consequences

- **Positive:** one language, one toolchain (pnpm, Vitest, ESLint) and one CI job; contracts cannot drift between web, API and simulator; faster delivery.
- **Negative:** Node's data-analysis ecosystem is weaker; if analytics become central, a Python service is added and must respect the MQTT and database contracts.
- **Follow-ups:** set up `packages/contracts` and `packages/config` in Milestone 0b; record the analytics service in its own ADR if it is built.
