# Foundation build plan (checkpoints C0 to C9)

This plan takes the repository from documentation to a running, tested skeleton (the M0b exit of the [roadmap](roadmap.md)) in ten small checkpoints. Each checkpoint is one branch and one pull request, and it ends with a **test gate** covering logic, edge cases and performance. The next checkpoint starts only when the gate is green.

It is written for two readers: the maintainer, who reviews every step, and Claude Code, which plans and builds each checkpoint. Before planning a checkpoint, read:

1. [Status](#status) to see where the project is.
2. [Rules for every checkpoint](#rules-for-every-checkpoint).
3. The checkpoint's own section, and the sections of the checkpoints it depends on.
4. [Hot path and index plan](#hot-path-and-index-plan) for C3, C5, C6 and C7.
5. The ADRs the checkpoint names, in particular [ADR-0003](adr/0003-modular-monolith-ports-and-adapters.md) (structure) and [ADR-0009](adr/0009-toolchain-refresh-node-26.md) (toolchain and versions).

The order follows one rule: build the guardrails first, then the contracts every part shares, then the riskiest path (MQTT message to database row) before anything that depends on it. The UI comes last because it only renders what the API already proves.

## Status

Each checkpoint pull request updates its own row.

| # | Checkpoint | Target date | Depends on | Status |
| --- | --- | --- | --- | --- |
| C0 | [Lock the decisions](#c0-lock-the-decisions) | Dec 20 | none | In progress: ADR-0009 and the development setup accepted ([PR 1](https://github.com/sebi-development/homepulse/pull/1)). ADR-0010 and the roadmap dates are open |
| C1 | [Workspace and quality gates](#c1-workspace-and-quality-gates) | Dec 22 | C0 (ADR-0009) | **Next** |
| C2 | [Contracts v1](#c2-contracts-v1) | Dec 28 | C1 | Not started |
| C3 | [Local infrastructure and database schema](#c3-local-infrastructure-and-database-schema) | Dec 31 | C1, C2 | Not started |
| C4 | [API skeleton](#c4-api-skeleton) | Jan 5 | C1, C3 | Not started |
| C5 | [Simulator and ingestion](#c5-simulator-and-ingestion-the-hot-path) | Jan 11 | C2, C3, C4, ADR-0010 | Not started |
| C6 | [Realtime and read API](#c6-realtime-and-read-api) | Jan 13 | C4, C5 | Not started |
| C7 | [Command round trip](#c7-command-round-trip) | Jan 18 | C5, C6 | Not started |
| C8 | [Web skeleton](#c8-web-skeleton) | Jan 22 | C2, C6, C7 | Not started |
| C9 | [Packaging and the M0b exit](#c9-packaging-and-the-m0b-exit) | Jan 25 | C1 to C8 | Not started |

### Dependencies

Work runs in order, C0 to C9. The arrows show which outputs a checkpoint consumes, so a change in one checkpoint tells you what to re-check.

```mermaid
flowchart LR
    adr10["ADR-0010<br/>ingestion write path"]
    c0["C0<br/>decisions"] --> c1["C1<br/>workspace + gates"]
    c1 --> c2["C2<br/>contracts v1"]
    c1 --> c3["C3<br/>infra + schema"]
    c2 --> c3
    c1 --> c4["C4<br/>API skeleton"]
    c3 --> c4
    c2 --> c5["C5<br/>simulator + ingestion"]
    c3 --> c5
    c4 --> c5
    adr10 --> c5
    c4 --> c6["C6<br/>realtime + read API"]
    c5 --> c6
    c5 --> c7["C7<br/>commands"]
    c6 --> c7
    c2 --> c8["C8<br/>web"]
    c6 --> c8
    c7 --> c8
    c8 --> c9["C9<br/>packaging, v0.1.0"]
```

| Checkpoint | Consumes |
| --- | --- |
| C2 | The workspace, strict `tsconfig` and Vitest projects from C1 |
| C3 | The topic layout from C2 (Mosquitto ACL patterns) and the capability definitions (database `capability` rows) |
| C4 | The Compose stack from C3 (readiness checks against the database and the broker) |
| C5 | Contracts (C2), schema and repositories (C3), `buildApp`, event bus and `Clock` (C4), and the write-path decision in ADR-0010 |
| C6 | Domain events emitted by ingestion (C5), the `authenticate` hook and event bus (C4) |
| C7 | The in-memory device registry and MQTT client (C5), the socket broadcaster (C6) |
| C8 | Contract types (C2), the read API and `/ws` (C6), the command endpoint (C7) |
| C9 | Everything above |

### Timeline

Proposed in the build plan of 2026-12-18. The roadmap is re-baselined to these dates as part of C0 (still open), so [roadmap.md](roadmap.md) shows the older M0b dates until then.

```mermaid
gantt
    title Foundations finish January 25, feature freeze moves to April 11
    dateFormat YYYY-MM-DD
    axisFormat %d %b
    tickInterval 2week

    section Foundations
    C0 Lock decisions               :c0, 2026-12-19, 2026-12-20
    C1 Workspace and gates          :c1, 2026-12-21, 2026-12-22
    C2 Contracts v1                 :c2, 2026-12-23, 2026-12-28
    C3 Infra and schema             :c3, 2026-12-29, 2026-12-31
    C4 API skeleton                 :c4, 2027-01-04, 2027-01-05
    C5 Ingestion hot path           :c5, 2027-01-06, 2027-01-11
    C6 Realtime and read API        :c6, 2027-01-12, 2027-01-13
    C7 Command round trip           :c7, 2027-01-14, 2027-01-18
    C8 Web skeleton                 :c8, 2027-01-19, 2027-01-22
    C9 Packaging, v0.1.0            :c9, 2027-01-23, 2027-01-25
    Foundations done                :milestone, done, 2027-01-25, 0d

    section Product
    M1 Telemetry history            :m1, 2027-01-26, 2027-02-14
    M2 Control, scenarios           :m2, 2027-02-15, 2027-02-28
    M3 Automations, alerts          :m3, 2027-03-01, 2027-03-21
    M4 Real hardware                :m4, 2027-03-22, 2027-04-01
    M5 Auth, Pi, benchmarks         :m5, 2027-04-02, 2027-04-11
    Feature freeze                  :milestone, ff, 2027-04-11, 0d

    section Thesis
    Thesis writing                  :t, 2027-01-04, 2027-04-27
    Submission                      :crit, milestone, sub, 2027-04-30, 0d
```

No work is planned on December 24 to 27 and January 1 to 3. M1 and M2 shrink to three and two weeks because C3 already builds the hypertable and indexes, and C7 builds command tracking. The cost is the buffer: with 19 days between freeze and submission, the roadmap's [cut line](roadmap.md#risk-buffer-and-cut-line) becomes the likely plan rather than a fallback.

## How each checkpoint runs

```mermaid
flowchart LR
    kickoff["Kickoff prompt<br/><i>local Claude Code</i>"] --> plan["Plan mode,<br/>agree scope"]
    plan --> build["Build on<br/>a branch"]
    build --> gate{"Gate<br/>green?"}
    gate -->|"no, fix"| build
    gate -->|"yes"| diff["Maintainer<br/>reviews the diff"]
    diff --> push["Push, open PR,<br/>CI"]
    push --> review["Review against<br/>the ADRs"]
    review --> merge["Merge"]
```

1. **Kickoff.** Start a new Claude Code session in plan mode (Opus) with the prompt below.
2. **Plan.** Claude Code proposes the plan for this checkpoint only, with one real alternative and its pros and cons for each key choice, and checks current versions and APIs in the official documentation. Nothing is written before the maintainer approves the plan.
3. **Build** on the branch `<type>/c<n>-<name>`, for example `chore/c1-workspace`.
4. **Gate.** Run the full gate (logic, edge cases, performance). A failure loops back to the build step.
5. **Diff review.** The maintainer reads the diff. Nothing is pushed before that.
6. **Pull request.** One pull request per checkpoint, CI green, reviewed against the ADRs, then merged. The pull request updates this plan's [status](#status) row and records the performance numbers.

Kickoff prompt:

```text
Enter plan mode. Implement checkpoint C<n> from docs/build-plan.md.
Read its section, the sections of the checkpoints it depends on, "Rules for
every checkpoint", and the ADRs it names. Follow CLAUDE.md. Propose the plan
with one real alternative (pros and cons) per key choice and check current
versions in the official docs. Wait for my approval, then build on branch
<type>/c<n>-<name>. Finish by running the full gate and showing me the diff.
Do not push.
```

## Rules for every checkpoint

These apply on top of [CLAUDE.md](../CLAUDE.md) and the ADRs.

- **Scope is the checkpoint, nothing more.** Work listed under a later checkpoint waits for it. If something is missing, propose a change to this plan instead of building ahead.
- **Gates have three parts.** Logic: unit tests with fake ports and a fake clock. Edge cases: integration tests against real Mosquitto and TimescaleDB (from C3 on). Performance: a measured number with a budget.
- **Performance numbers are recorded** in `docs/measurements.md` (created in C1) with the date, the commit, the machine (MacBook Air or Pro, on power or battery) and the runtime version. The Air throttles under sustained load, so budgets assume the Pro, or the Air on power. These numbers feed the evaluation chapter of the thesis.
- **Versions** come from the pnpm catalog only and are pinned exactly where ADR-0009 says so (TypeScript 7, Oxlint, Drizzle RC). An upgrade is its own commit.
- **Runtime-neutral code** ([ADR-0009](adr/0009-toolchain-refresh-node-26.md)): erasable TypeScript only (no `enum`, no parameter properties, no `namespace` with runtime code), `import type` for types, `.ts` extensions in relative imports, `#` subpath imports instead of `paths`, `node:` built-ins only, no `Bun.*` APIs.
- **Every frequent lookup has a fitting index or never touches the database.** The [index plan](#hot-path-and-index-plan) lists them, and C3 tests them.
- **Contracts first** for any boundary change: the Zod schema and `06-mqtt-contract.md` change in the same pull request, before the code that uses them.
- **Commits** follow Conventional Commits, are authored by the maintainer's GitHub account and carry no AI co-author or session trailers.
- **macOS and Colima** specifics (`127.0.0.1` instead of `localhost`, Testcontainers settings, named volumes) are in the [development setup](development-setup.md).

## The checkpoints

Day counts assume Claude Code writes most of the code and the maintainer reviews every diff.

### C0: Lock the decisions

| Where | Effort | Target | Depends on |
| --- | --- | --- | --- |
| Planning project | 1 day | Dec 20 | none |

**Goal:** every decision the build needs is written down and approved before code exists.

**Scope and status:**

- [x] ADR-0009, toolchain refresh: Node.js 26 LTS (Bun measured in C5), TypeScript 7, Oxlint and dependency-cruiser, PostgreSQL 18 with TimescaleDB 2.32, Drizzle 1.0 RC with postgres.js, Mosquitto 2.1 plugins, Vitest projects, Vite 8, Zod 4.5.
- [x] [Development setup](development-setup.md) (macOS, Colima profile `homepulse`, nvm, pnpm) and `scripts/colima-up.sh`.
- [x] This build plan in the repository.
- [ ] ADR-0010, ingestion write path: in-memory device registry, batched writes, coalesced state, bounded buffer ([proposed choices](#design-choices-for-adr-0010-and-later-checkpoints)). Needed before C5.
- [ ] New dates in `docs/roadmap.md` (the [timeline](#timeline) above). Needed before the next supervisor update.
- [ ] Commit attribution trailers turned off in the local Claude Code settings.

**Gate:** review only. Every decision in the [open decisions](#open-decisions) list has an ADR or a maintainer answer before the checkpoint that needs it starts.

### C1: Workspace and quality gates

| Where | Effort | Target | Depends on | Unblocks |
| --- | --- | --- | --- | --- |
| Local Claude Code | 2 days | Dec 22 | C0 (ADR-0009) | every later checkpoint |

**Goal:** an empty but strict monorepo in which wrong code cannot merge. The guardrails exist and are tested before any feature code does.

**Scope:**

- **Runtime pin:** `.nvmrc` and `.node-version` in the root, both containing `26` (nvm reads `.nvmrc`; pnpm, fnm, mise and `actions/setup-node` read `.node-version`). `engines.node` set to `>=26` in the root `package.json`.
- **pnpm workspace:** `pnpm-workspace.yaml` with `apps/api`, `apps/simulator`, `apps/web`, `packages/contracts`, `packages/config`, one catalog for every version and `catalogMode: strict`. The pnpm version pinned in `packageManager`, because Node.js 25 and later no longer bundle Corepack. Each package is `"private": true`, has a stub `src/index.ts` and one trivial test.
- **Shared strict `tsconfig`** in `packages/config`: the settings the [Node.js TypeScript docs](https://nodejs.org/api/typescript.html) recommend for type stripping (`target: esnext`, `module: nodenext`, `rewriteRelativeImportExtensions` or `allowImportingTsExtensions` with `noEmit`, `erasableSyntaxOnly`, `verbatimModuleSyntax`), plus `strict`, `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`. `apps/web` overrides what Vite needs (`moduleResolution: bundler`, DOM types, JSX). `#` subpath imports (`package.json` `imports`) instead of `paths`, which Node.js does not read.
- **Lint and format:** Oxlint with type-aware rules, and Prettier.
- **Architecture rules** with dependency-cruiser, from [ADR-0003](adr/0003-modular-monolith-ports-and-adapters.md): `apps/api/src/domain/` imports no framework or Node.js I/O; a module never imports another module; no cycles; only `app.ts` imports adapters into modules.
- **Vitest** with one root config and four projects: `unit`, `contract`, `integration`, `web`. Integration and web projects may stay empty until C3 and C8.
- **Scripts:** `pnpm check` runs format check, lint, architecture rules, typecheck and unit tests. Separate `format`, `lint`, `lint:arch`, `typecheck`, `test`, `test:integration` scripts.
- **CI:** a GitHub Actions workflow on push and pull request: Node.js from `.node-version`, pnpm from `packageManager`, cached store, `pnpm install --frozen-lockfile`, `pnpm check`.
- **Docs:** replace the "Planned" commands in `CLAUDE.md` with the real ones, and update its definition of done to `pnpm check`. Create `docs/measurements.md` with the C1 baseline.

**Out of scope:** Fastify, Zod, Drizzle, MQTT.js or any other runtime dependency; Docker and Compose (C3); real contract schemas (C2).

**Done when:** `pnpm check` is green locally and in CI from a clean clone with `--frozen-lockfile`.

**Gate:**

- **Logic:** a test feeds dependency-cruiser one fixture per rule (domain imports Fastify, module imports module, a cycle, a module imports an adapter) and asserts that each rule fires. The guardrails are tested, not trusted.
- **Edge cases:** Node.js runs a `.ts` file in `apps/api` that imports `packages/contracts` through the pnpm workspace link. Node.js refuses to strip types under `node_modules`, and this works only because it resolves the symlink to `packages/contracts`, so the test proves the setup. An `enum` and a parameter property each fail typecheck. A type imported without `import type` fails lint or typecheck.
- **Performance:** CI under 2 minutes. Install, typecheck, lint and test times recorded in `docs/measurements.md` as the baseline.

### C2: Contracts v1

| Where | Effort | Target | Depends on | Unblocks |
| --- | --- | --- | --- | --- |
| Local Claude Code | 2 days | Dec 28 | C1 | C3, C5, C8 |

**Goal:** every message that crosses a boundary has one Zod schema in `packages/contracts`, and the documentation is generated from it.

**Scope:**

- Zod schemas for the four MQTT messages (`meta`, `state`, `set`, `availability`) as specified in [06-mqtt-contract.md](architecture/06-mqtt-contract.md).
- A topic builder and parser for `homepulse/v1/<deviceId>/<kind>`, using plain string operations, no regular expression per message.
- Capability definitions for all six device types.
- The WebSocket event union with a version field.
- REST bodies for the device list and for commands.
- One error shape, RFC 9457 problem details.
- JSON Schema generated from Zod (`z.toJSONSchema`, no extra dependency) into `docs/contracts/`; CI fails if it is stale.

**Out of scope:** any runtime code that uses the schemas (C4 onward); the `superseded` command status (added in C7, contract first).

**Done when:** the schemas and `06-mqtt-contract.md` agree, and `packages/contracts` has full branch coverage.

**Gate:**

- **Logic:** table-driven valid and invalid cases for every message. A property test that building and then parsing any valid topic returns the same parts (fast-check, a development-only dependency).
- **Edge cases:** device ids with capitals, dots, `+`, `#`, `/`, empty, or 65 characters; extra topic segments or `v2`; `ts` missing, without seconds (Zod 4.5 rejects it) or with an offset; `1e309` (parses to `Infinity`); empty `values`; a `__proto__` key; a payload over the size limit, rejected before `JSON.parse`; `online` with a trailing newline.
- **Performance:** a Vitest benchmark of `StateMessage` parsing. Budget: 50,000 messages a second on the Mac, 100 times the target of 500 a second on a Raspberry Pi. Only below that is `z.compile()` worth turning on.

### C3: Local infrastructure and database schema

| Where | Effort | Target | Depends on | Unblocks |
| --- | --- | --- | --- | --- |
| Local Claude Code | 3 days | Dec 31 | C1, C2 | C4, C5 |

**Goal:** a reproducible local broker and database, with the schema and every index proven by real query plans.

**Scope:**

- `infra/compose.yaml` with pinned Mosquitto 2.1 and TimescaleDB 2.32 on PostgreSQL 18, health checks and named volumes (never a bind-mounted data folder, see the [development setup](development-setup.md#rules-the-code-follows-because-of-colima)).
- Mosquitto: anonymous access off; the password-file and acl-file plugins; ACL patterns keyed on the username (device username = device id); a small `max_packet_size`. The config, password and ACL files are copied into a small broker image (`infra/mosquitto/Dockerfile`) with the right owner, not bind-mounted. Development credentials only, documented in `.env.example`.
- Drizzle tables `room`, `device`, `capability`, `device_state`, `telemetry`, `command`. The remaining tables of the [data model](architecture/05-data-model.md) arrive with their milestones.
- A custom SQL migration that creates `telemetry` as a hypertable: 1-day chunks, columnstore segmented by `device_id, metric`, compressed after 7 days.
- `uuidv7()` primary keys.
- Every index from the [index plan](#hot-path-and-index-plan).
- A one-shot `migrate` step, and `pnpm infra:up`, `pnpm db:generate`, `pnpm db:migrate`.
- Testcontainers helpers that work on Colima: environment variables, and a wait for the listening port and a readiness log line together.

**Out of scope:** continuous aggregates and retention (M1); tables for rules, alerts and users (M3, M5).

**Done when:** `pnpm infra:up` is healthy from a clean clone in under 60 seconds, migrations run from an empty database, and a second run changes nothing.

**Gate:**

- **Logic:** repository tests: a device upsert by `external_id` is idempotent, capabilities are replaced when `meta` changes, `device_state` values merge.
- **Edge cases (real broker):** anonymous and wrong-password clients are refused; `kitchen-climate` cannot publish to another device's topics, cannot subscribe to `#`, and receives only its own `set`; the API user cannot publish `state`; an oversized packet disconnects the client. **Database:** a duplicate `external_id` is refused, and deleting a device cascades.
- **Performance (the index gate):** seed 1 million telemetry rows, run `EXPLAIN (ANALYZE, FORMAT JSON)` on every frequent query and fail on any sequential scan of `telemetry` or `command`. Budgets: dashboard query under 5 ms, one metric over 24 hours under 20 ms.

### C4: API skeleton

| Where | Effort | Target | Depends on | Unblocks |
| --- | --- | --- | --- | --- |
| Local Claude Code | 2 days | Jan 5 | C1, C3 | C5, C6 |

**Goal:** the composition root and the cross-cutting plumbing every module will use, with no feature yet.

**Scope:**

- `buildApp(deps)` in `apps/api/src/app.ts` as the only composition root ([ADR-0003](adr/0003-modular-monolith-ports-and-adapters.md)).
- Environment parsed with Zod and loaded with Node.js's built-in `--env-file` (no dotenv).
- `fastify-type-provider-zod`, and one error handler that returns problem details.
- The `authenticate` hook on the `/api` and `/ws` scopes ([ADR-0008](adr/0008-auth-deferred-with-seam.md)).
- `/health/live` and `/health/ready` (database and broker).
- OpenAPI at `/api/docs`.
- Pino logs with request ids.
- The typed, synchronous in-process event bus (about 40 lines, each handler isolated with try and catch).
- The `Clock` port with a system clock and a fake clock.
- Graceful shutdown in a fixed order: stop accepting, close sockets, flush buffers, close MQTT, close the database.

**Out of scope:** MQTT ingestion (C5), WebSocket broadcasting (C6), device routes (C6, C7).

**Done when:** the API boots against `pnpm infra:up` in under a second, and every test builds the app with `buildApp`.

**Gate:**

- **Logic:** the event bus keeps order, unsubscribes cleanly and isolates a throwing handler; a missing setting stops the process with a list of every problem.
- **Edge cases:** invalid JSON returns 400, an oversized body 413 and an unknown route 404, all as problem details; a test collects every route through Fastify's `onRoute` hook and fails if one escapes `authenticate`; readiness returns 503 while the database is down and recovers; `SIGTERM` lets an in-flight request finish.
- **Performance:** boot time and idle memory recorded; health endpoint throughput recorded as the framework overhead baseline.

### C5: Simulator and ingestion (the hot path)

| Where | Effort | Target | Depends on | Unblocks |
| --- | --- | --- | --- | --- |
| Local Claude Code | 5 days | Jan 11 | C2, C3, C4, ADR-0010 | C6, C7 |

**Goal:** simulated devices publish over the real broker, and every valid reading reaches the database with no database round trip per message.

**Scope, simulator (`apps/simulator`):**

- Devices defined in `devices.json`, checked with Zod (three devices: `kitchen-climate`, `living-plug`, `living-light`). See [open decisions](#open-decisions): ADR-0007 names `devices.yaml`.
- One MQTT connection per device with its own credentials and Last Will, as real hardware would have.
- A seeded random generator and an injectable clock, so test runs repeat exactly.
- A load mode with N virtual devices at a set rate.

**Scope, API (`apps/api`):**

- One MQTT client that subscribes to `meta` first and waits for the broker's acknowledgement, so retained `meta` messages arrive before any `state`.
- The device registry warmed from the database at boot and kept in memory.
- `meta` upserts the device and its capabilities in one transaction.
- `state` is parsed, filtered to known capabilities and buffered.
- A writer that flushes every second or every 500 rows in one transaction: the telemetry insert plus the coalesced `device_state` upsert ([hot path](#hot-path-and-index-plan)).
- A bounded buffer that drops the oldest rows and counts them while the database is away.
- `availability` updates `device_state.online`.
- Counters for received, rejected (by reason), dropped and flushed messages.

**Out of scope:** WebSocket output (C6), commands (C7), scenarios such as `door-left-open` (M2).

**Done when:** with the simulator running, rows arrive in `telemetry` and `device_state`, and a restarted API rebuilds its registry from retained `meta`.

**Gate:**

- **Logic:** flush by size, flush by time, no empty flush, last value wins per device and key, a failed flush retries in order, shutdown flushes, the buffer cap drops the oldest rows and counts them.
- **Edge cases:** `state` before `meta` for an unknown device (dropped and counted, accepted after `meta`); `meta` removes a capability; invalid JSON, schema failures and oversized payloads are counted and the connection stays up; the same `state` delivered twice is harmless; a `ts` more than 5 minutes off falls back to the receive time and is counted; the database down for 30 seconds loses nothing below the cap; a broker restart ends in a reconnect and a fresh subscribe; a killed device triggers its Last Will.
- **Performance:** the simulator's load mode at 500 messages a second for 5 minutes. Budgets: received equals inserted plus counted rejects, p95 receive-to-commit under 1.5 s, event-loop delay p99 under 20 ms, memory flat. Then raise the rate until lag grows: that knee is the first number for the evaluation chapter. **Runtime comparison:** run the same load test on Bun 1.5 and record knee, event-loop delay and memory next to the Node.js numbers ([ADR-0009](adr/0009-toolchain-refresh-node-26.md)).

### C6: Realtime and read API

| Where | Effort | Target | Depends on | Unblocks |
| --- | --- | --- | --- | --- |
| Local Claude Code | 2 days | Jan 13 | C4, C5 | C7, C8 |

**Goal:** the browser can load the home and then follow it live, and a slow client never slows the others.

**Scope:**

- `GET /api/v1/devices` (devices, capabilities and current state in one query) and `GET /api/v1/devices/:id`.
- `/ws` behind `authenticate` ([ADR-0006](adr/0006-websocket-push-rest-commands.md)).
- A realtime module that maps domain events to contract events.
- A broadcaster that serializes each event once and sends the same string to every client.
- Per-client backpressure: above 1 MB queued, telemetry for that client is skipped while state and command events still go; above 4 MB the socket closes with code 1013.
- A ping every 30 seconds that drops dead clients.
- Any message from a client closes it, because the socket is server to client only.

**Out of scope:** commands (C7), any UI (C8).

**Done when:** a test client sees live events, and the REST routes appear in OpenAPI.

**Gate:**

- **Logic:** each domain event maps to the right WebSocket event; the connection registry adds and removes.
- **Edge cases:** a client that never reads does not slow the others; 1,000 connect and disconnect cycles leave the registry empty; server shutdown closes sockets with code 1001; an event with no clients connected costs no serialization.
- **Performance:** 50 clients at 500 events a second; serialization count equals event count; p95 publish-to-receive under 50 ms locally; device list p95 under 10 ms.

### C7: Command round trip

| Where | Effort | Target | Depends on | Unblocks |
| --- | --- | --- | --- | --- |
| Local Claude Code | 3 days | Jan 18 | C5, C6 | C8 |

**Goal:** a command goes out over MQTT and the UI learns its outcome, and device state is shown only after the device confirms it ([data flows](architecture/04-data-flows.md)).

**Scope:**

- **Contract first:** add the `superseded` command status to `packages/contracts`, `06-mqtt-contract.md` and the data model.
- `POST /api/v1/devices/:id/commands` returns 202 with a `commandId`.
- Values checked against the in-memory registry (actuator, type, range).
- An optional client-supplied `commandId` makes retries safe: same id, same result, no second publish.
- A `pending` row, a QoS 1 publish to `set`, and one timer per command (5 s).
- Correlation by `commandId`, else by matching value.
- Acknowledged and timed-out commands update their row and emit their event.
- On boot, stale `pending` rows become `timeout`.
- A newer command for the same device and capability supersedes an older pending one.
- A simulator switch that ignores commands, for the timeout path.

**Out of scope:** UI (C8), automations that send commands (M3).

**Done when:** a command sent with `curl` reaches the simulator and comes back as `acked` over the socket, and the timeout path is visible.

**Gate:**

- **Logic (fake clock):** acknowledged by id; acknowledged by value; a late acknowledgement after timeout is ignored and logged; a duplicate acknowledgement changes nothing; an unknown `commandId` is ignored; two quick commands supersede; the pending map returns to empty.
- **Edge cases:** a device known to be offline returns 409; a sensor capability or an out-of-range value returns 422; an unknown device 404; the broker down returns 503 and the row is `failed`; an API restart with pending commands marks them `timeout`.
- **Performance:** p95 click-to-acknowledgement under 300 ms with the simulator's 100 to 300 ms device delay, so API overhead stays under 50 ms; 100 concurrent commands all resolve; no timers left afterwards.

### C8: Web skeleton

| Where | Effort | Target | Depends on | Unblocks |
| --- | --- | --- | --- | --- |
| Local Claude Code | 4 days | Jan 22 | C2, C6, C7 | C9 |

**Goal:** the first screen a user sees: live tiles, one live chart and one toggle that tells the truth.

**Scope:**

- Vite 8, React 19, TanStack Router and Query, Tailwind CSS v4, shadcn/ui.
- A typed API client built on the contracts.
- One `useLiveEvents` hook with one socket, reconnect with backoff and jitter, and a refetch after reconnect.
- Events applied to the query cache by a pure reducer.
- Device tiles grouped by room.
- One live chart fed by a bounded buffer (360 points).
- A toggle that shows pending, then confirmed, or reverted with a message.
- The Vite dev proxy for `/api` and `/ws`.

**Out of scope:** the history page and range picker (M1), the device detail page (M2), the rule editor (M3).

**Done when:** in development, tiles update live, the chart moves and a toggle confirms.

**Gate:**

- **Logic:** reducer tests for every event type; an event older than the cached state is ignored; an unknown event type is ignored and logged; the chart buffer stays at its cap.
- **Edge cases:** a dropped socket shows a reconnecting banner and refetches afterwards; a command timeout reverts the toggle; a double click sends one command; an offline device greys out and disables its toggle; an empty home shows a designed empty state.
- **Performance:** initial JavaScript under 200 kB gzipped, checked in CI; one telemetry event re-renders only its tile and the chart (a render-count test); a chart update under 16 ms.

### C9: Packaging and the M0b exit

| Where | Effort | Target | Depends on | Unblocks |
| --- | --- | --- | --- | --- |
| Local Claude Code | 2 days | Jan 25 | C1 to C8 | M1 |

**Goal:** one command on a fresh machine starts the whole system, and CI proves it on both CPU architectures.

**Scope:**

- Images for the API and the simulator that run the `.ts` sources on Node.js 26 as a non-root user, with production dependencies only.
- The web image builds with Vite and serves through nginx, which proxies `/api` and upgrades `/ws`.
- The full Compose profile, with `migrate` finishing before the API starts.
- CI adds the integration job, `amd64` and `arm64` image builds (`arm64` on GitHub's native `ubuntu-24.04-arm` runner, no QEMU), and a Playwright smoke test on `main`.
- README quick start. Tag `v0.1.0`.

**Known risk to settle in the C9 plan:** `pnpm deploy --prod` copies workspace dependencies such as `packages/contracts` into `node_modules` ([pnpm docs](https://pnpm.io/cli/deploy)), and Node.js refuses to strip types under `node_modules` ([Node.js docs](https://nodejs.org/api/typescript.html#type-stripping-in-dependencies)). Options to compare: keep the workspace layout in the image (`pnpm install --prod --frozen-lockfile` with symlinks, so `packages/contracts` stays outside `node_modules`); the `--experimental-strip-private-modules` flag (Node.js 26.14+, experimental); or compile only `packages/contracts` to JavaScript. Raise it early: C1's workspace-link test is the development half of the same question.

**Done when:** from a fresh clone, `docker compose up` shows live data and a confirmed toggle within 60 seconds, and pull-request CI stays under 5 minutes.

**Gate:**

- **Logic:** the Playwright smoke test (the page loads, a value changes within 15 s, a toggle confirms).
- **Edge cases:** start order holds; killing the API container loses no device state after restart (retained messages); killing the database flips readiness and ingestion recovers; the `arm64` image boots in CI.
- **Performance:** image sizes, idle RAM and CPU of the whole stack, and cold start time recorded as the baseline for the Raspberry Pi chapter.

## Hot path and index plan

A telemetry message costs zero database round trips on arrival, and the writer costs one transaction per second whatever the message rate. Everything a message needs to know is already in memory; the database only receives batches.

Per incoming `state` message:

1. Split the topic with plain string operations (no regular expression per message).
2. Check the byte size, then `JSON.parse` and the Zod schema.
3. Look up the device and its capabilities in an in-memory `Map` keyed by `external_id`.
4. Append numeric readings to the write buffer and merge the values into a per-device "dirty" entry.
5. Emit the domain event; the realtime module serializes it once for all sockets.

Once a second, or at 500 rows: one transaction with two statements.

- Telemetry goes in as one `INSERT … SELECT FROM unnest(times, ids, metrics, values)`, which uses four array parameters whatever the row count and so never meets PostgreSQL's 65,535-parameter limit.
- `device_state` is one `INSERT … ON CONFLICT (device_id) DO UPDATE SET values = device_state.values || excluded.values` for the devices that changed.

Timescale's own benchmark shows batched inserts about 30 times faster than single-row inserts at 1 million rows ([Timescale](https://www.tigerdata.com/learn/testing-postgres-ingest-insert-vs-batch-insert-vs-copy)).

Every frequent lookup has a fitting index or never touches the database:

| Lookup | How often | Served by |
| --- | --- | --- |
| Device and capabilities for an MQTT message | every message | In-memory registry; unique index `device(external_id)` for warm-up and `meta` upserts |
| Capability check for a command | every command | In-memory registry; unique index `capability(device_id, key)` |
| Pending command for an acknowledgement | every `state` with a `commandId` | In-memory map; primary key `command(id)`, a time-ordered `uuidv7()`, so new keys land at the right edge of the index |
| Dashboard: devices with current state | every page load | Primary key join `device` to `device_state`; index `device(room_id)` |
| Chart: one metric of one device over a range | every chart | Hypertable index `telemetry(device_id, metric, time DESC)`; continuous aggregates added in M1 |
| Latest value of a device | every tile | `device_state` row, never a scan of `telemetry` |
| Stale pending commands at boot | once per start | Partial index `command(created_at) WHERE status = 'pending'` |
| Command history of a device | device page (M2) | Index `command(device_id, created_at DESC)` |

`telemetry` gets no foreign key to `device`: ingestion already checks every row against the registry, and a foreign key would add a lookup per row and block deleting a device that has years of history. Deleting a device is an explicit use case instead. The C3 index gate proves this table with real query plans.

## Design choices for ADR-0010 and later checkpoints

The toolchain choices are recorded in [ADR-0009](adr/0009-toolchain-refresh-node-26.md). The choices below were proposed in the same plan and become "Considered options" in ADR-0010 (ingestion write path) or in the checkpoint that needs them. Each recommendation wins on the same three tests: less work per request, fewer moving parts, and a story that can be defended in the thesis.

| Choice | Recommended, and why | Alternatives: pros and cons | Lands in |
| --- | --- | --- | --- |
| Telemetry writes | **Batched `unnest` insert and coalesced state upsert, once a second.** One transaction a second at any rate | One insert per message: simplest, collapses under load. `COPY`: fastest for bulk loads, awkward to combine with the state upsert in one transaction; worth it only past the C5 knee | ADR-0010, C5 |
| Device lookup | **In-memory registry warmed at boot, updated by `meta`.** No database round trip per message | Query per message: always fresh, but a round trip on the hot path. A cache with expiry: more moving parts for data that only changes on `meta` | ADR-0010, C5 |
| Database away | **Bounded buffer, oldest rows dropped and counted** | Unbounded buffer: no loss until memory runs out. Back-pressure to MQTT: the broker queues instead, but QoS 0 telemetry is dropped there anyway | ADR-0010, C5 |
| Command timeouts | **One timer per pending command.** Exact to the millisecond, nothing to poll; boot recovery covers crashes | A sweep every second over the partial index: survives restarts by design, but adds a query a second and up to a second of lateness | C7 |
| Event bus | **About 40 lines of our own, typed and synchronous,** each handler isolated with try and catch | Node.js `EventEmitter`: built in, but untyped, and one throwing listener stops the rest. A library (mitt, emittery): typed, but a dependency for 40 lines | C4 |
| Test database isolation | **One container per test run, a fresh database per test file created from a migrated template** (`CREATE DATABASE … TEMPLATE`). Files run in parallel and never share rows | Testcontainers snapshot and restore: built in, but one database and every connection closed first. Truncate between tests: cheap, leaks sequences and races in parallel | C3 |
| Simulator config | **`devices.json` checked by Zod,** with a generated JSON Schema for editor completion. No new dependency | `devices.yaml` as in ADR-0007: allows comments, needs a YAML parser | C5 |

## Open decisions

| Decision | Proposal | Needed before |
| --- | --- | --- |
| ADR-0010, ingestion write path | The ADR-0010 rows of the table above | C5 |
| Simulator config format | `devices.json` instead of `devices.yaml` (amends ADR-0007) | C5 |
| `superseded` command status | Added to the contract and the data model | C7 |
| Roadmap dates | Foundations end January 25, feature freeze moves to April 11, the schedule buffer is gone | Next supervisor update |

## Sources

Opened on 2026-12-18 for the original plan, and on 2026-12-21 for the type stripping and `pnpm deploy` notes. Toolchain sources are listed in [ADR-0009](adr/0009-toolchain-refresh-node-26.md#sources).

- Node.js: [TypeScript type stripping](https://nodejs.org/api/typescript.html), [`--experimental-strip-private-modules`](https://nodejs.org/api/cli.html#--experimental-strip-private-modules)
- pnpm: [catalogs](https://pnpm.io/catalogs), [`pnpm deploy`](https://pnpm.io/cli/deploy)
- Tests: [Vitest projects](https://vitest.dev/guide/projects), [Testcontainers PostgreSQL module](https://node.testcontainers.org/modules/postgresql/)
- Zod: [Zod 4.5](https://zod.dev/blog/zod-4-5), [JSON Schema](https://zod.dev/json-schema)
- Database: [insert vs batch vs COPY benchmark](https://www.tigerdata.com/learn/testing-postgres-ingest-insert-vs-batch-insert-vs-copy), [CREATE TABLE with TimescaleDB options](https://www.tigerdata.com/docs/api/latest/hypertable/create_table/), [PostgreSQL 18 UUID functions](https://www.postgresql.org/docs/18/functions-uuid.html), [Drizzle custom migrations](https://orm.drizzle.team/docs/kit-custom-migrations), [postgres.js](https://github.com/porsager/postgres)
- Broker: [Mosquitto 2.1.0 release](https://mosquitto.org/blog/2026/01/version-2-1-0-released/), [password-file plugin](https://mosquitto.org/documentation/plugins/password-file/)
- Fastify: [@fastify/websocket](https://github.com/fastify/fastify-websocket)
