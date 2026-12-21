# HomePulse: notes for Claude Code

Local-first smart home monitoring and control. Bachelor's thesis at VŠB-TUO, final deadline 2027-04-30.
Read `docs/architecture/README.md` and the ADRs in `docs/adr/` before changing structure.
The skeleton is built in checkpoints C0 to C9: before planning one, read its section, the [status](docs/build-plan.md#status) and the rules in `docs/build-plan.md`.

## How to work in this repo

- **Plan first.** For anything bigger than a small fix, start in plan mode and agree on the approach before writing code.
- **Explain, don't just deliver.** Every proposal states why it is the best option and compares at least one real alternative (pros and cons). The maintainer wants to understand and defend every decision.
- **Show before pushing.** Never push or open a PR without the maintainer reviewing the diff first.
- **Small vertical slices.** One feature end to end (contract → API → web → test) per branch and PR, not one layer at a time.
- **New architectural decision = new ADR** in `docs/adr/` (copy `0000-template.md`). This applies to new dependencies, new services and changes to the MQTT contract.

## Architecture rules (enforced in review)

1. **Modular monolith, ports and adapters** ([ADR-0003](docs/adr/0003-modular-monolith-ports-and-adapters.md)).
   - `apps/api/src/domain/` has **no** imports from Fastify, MQTT.js, Drizzle, or Node I/O. It holds pure logic and port interfaces.
   - `apps/api/src/adapters/` implement ports (MQTT, database, WebSocket, clock).
   - `apps/api/src/modules/<name>/` are Fastify plugins. **A module never imports another module.** Modules communicate through the in-process domain event bus or through ports.
   - `apps/api/src/app.ts` is the only composition root: it wires adapters into modules.
2. **Contracts first.** Every message crossing a boundary (MQTT payload, REST body, WebSocket event) is a Zod schema in `packages/contracts`. Change the schema first, then the code. Topics and events are versioned (`v1`).
3. **Devices are reached only through MQTT.** No device-specific code outside a device adapter. Foreign formats (Zigbee2MQTT etc.) are mapped in `adapters/devices/`.
4. **Commands go over REST, live updates over WebSocket.** The socket is server → client only.
5. **Auth seam.** Every route passes through the `authenticate` hook, which is a pass-through until auth is built ([ADR-0008](docs/adr/0008-auth-deferred-with-seam.md)). Do not bypass it.
6. **Lightweight by default.** Prefer the platform and existing deps. Adding a runtime dependency needs a one-line justification in the PR, and an ADR if it is architectural.

## Stack

TypeScript (strict) everywhere · pnpm workspaces · Node.js 26 LTS running `.ts` natively (type stripping, no build step) ([ADR-0009](docs/adr/0009-toolchain-refresh-node-26.md)).
Web: React 19, Vite, Tailwind CSS v4, TanStack Query + Router, Recharts, shadcn/ui.
API: Fastify 5, Zod (fastify-type-provider-zod), @fastify/websocket, @fastify/swagger, Drizzle ORM, MQTT.js.
Infra: Mosquitto 2.1, PostgreSQL 18 + TimescaleDB 2.32, Docker Compose. Tests: Vitest, Testcontainers, Playwright.
Tooling: TypeScript 7, Oxlint (type-aware), dependency-cruiser, Prettier.

## Local environment

- macOS + Colima (profile `homepulse`); setup and Testcontainers settings in `docs/development-setup.md`. Use `127.0.0.1`, never `localhost`.
- Runtime-neutral code: erasable TypeScript only (no `enum`, no parameter properties), `node:` built-ins, no `Bun.*` APIs.

## Commands

Run them inside the dev container: `scripts/dev <command>` from the host, or a terminal in VS Code attached to the container ([ADR-0010](docs/adr/0010-develop-in-a-dev-container.md)).

```bash
pnpm install
pnpm check               # everything CI runs: format, lint, architecture rules, types, tests
pnpm format              # apply Prettier
pnpm lint                # Oxlint, type-aware
pnpm lint:arch           # dependency-cruiser boundaries
pnpm typecheck
pnpm test                # unit + contract tests (Vitest)
pnpm test:watch
pnpm test:integration    # empty until C3
```

> Planned, not available yet: `pnpm dev`, `pnpm infra:up` (C3), `pnpm db:generate && pnpm db:migrate` (C3), `pnpm test:e2e` (C9).

Enable the git hooks once per clone: `git config core.hooksPath .githooks`.

## Conventions

- TypeScript `strict`, no `any`, no non-null `!` outside tests. Parse unknown input with Zod at the edge, trust types inside.
- Named exports only. File names in `kebab-case.ts`. One module = one folder with `index.ts` as its public surface.
- Errors: domain functions return typed results for expected failures; throw only for bugs.
- Time: always UTC `Date` / ISO 8601 strings in contracts. Inject the `Clock` port; never call `Date.now()` in domain code.
- Conventional Commits (`feat(api): ...`, `fix(web): ...`, `docs(adr): ...`), authored by the maintainer with no AI co-author, session or "Generated with" lines.
- Tests next to code (`*.test.ts`) for unit tests; integration tests in `apps/api/test/integration/`.

## Definition of done

- [ ] Contract schema updated (if a boundary changed)
- [ ] Unit tests for domain logic; integration test if an adapter changed
- [ ] `pnpm check` passes locally and in CI
- [ ] Docs updated (README, diagrams, ADR) when behaviour or structure changed
- [ ] Works with the simulator via `docker compose up`

## Where things are

| Need | Look in |
| --- | --- |
| Why something is built this way | `docs/adr/` |
| Diagrams (C4, sequences, ER) | `docs/architecture/` |
| MQTT topics and payloads | `docs/architecture/06-mqtt-contract.md`, `packages/contracts/` |
| What to build next | `docs/build-plan.md` (checkpoints), `docs/roadmap.md` (milestones) |
| How things are tested and demoed | `docs/testing-strategy.md` |
