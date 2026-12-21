# ADR-0009: Refresh the toolchain and stay on Node.js (version 26 LTS)

- **Status:** Accepted
- **Date:** 2026-12-21
- **Amends:** [ADR-0002](0002-typescript-monorepo.md) (runtime and tooling versions) and [ADR-0005](0005-postgres-timescaledb.md) (PostgreSQL version). The architecture itself does not change.

## Context

ADR-0002 and ADR-0005 named the versions that were current on 2026-11-26. Four things have moved since then:

- **Node.js 22**, named in ADR-0002, reaches end of life in April 2027, the month of submission. Node.js 26 has been LTS since October 2026 and is supported until April 2029.
- **The tools around the code moved:** TypeScript 7 (the Go port), Oxlint type-aware linting, PostgreSQL 18 support in TimescaleDB 2.32, the Drizzle 1.0 release candidate and Mosquitto 2.1 all shipped or matured.
- **The development machine is now an Apple silicon Mac** (Air or Pro) running Docker through Colima ([development setup](../development-setup.md)). Development is now `arm64`, the same architecture as the Raspberry Pi target.
- **Bun was proposed as the runtime** for better performance. Bun 1.5 (2026-12-18) reports Node.js 26 compatibility, so it is a real candidate and is compared below.

## Decision drivers

1. **Supported until after the defence:** the runtime and tools must receive fixes until mid-2027 at least.
2. **Runs unchanged everywhere:** macOS `arm64` for development, Linux `amd64` and `arm64` in CI, and Raspberry Pi 4 and 5 on stock Raspberry Pi OS.
3. **The hot-path libraries are tested on it by their own maintainers:** Fastify, `@fastify/websocket` (built on `ws`), MQTT.js, postgres.js, Drizzle, Testcontainers and Vitest.
4. **Little work per message, few moving parts** (project principle).
5. **Defensible in the thesis:** every choice has a reason and, where it matters, a measured number.

## Runtime

### Considered options

1. Node.js 26 LTS
2. Bun 1.5 as runtime, package manager and test runner
3. Bun for development tools only (install, scripts), Node.js in production
4. Node.js 24 LTS
5. Node.js 22 LTS (the ADR-0002 choice)

### Decision

**Option 1: Node.js 26 LTS.** The code stays runtime-neutral, and Bun is measured instead of assumed:

- Only erasable TypeScript syntax (`erasableSyntaxOnly`), only `node:` built-ins and no `Bun.*` or Node-only flags in application code. Node.js native type stripping already requires this, and Bun runs the same files unchanged.
- In checkpoint C5 the ingestion load test runs once more on Bun 1.5. The result (throughput knee, event-loop delay, memory) goes into the evaluation chapter as a runtime comparison.
- Switching later costs one base-image line and one CI matrix entry. A switch is worth it only if that measurement shows a gain on our workload and the Raspberry Pi blockers below are closed.

Bun is faster at what it is famous for: installs, cold start and raw HTTP through its own `Bun.serve`. Our hot path does not use those. A message costs one `JSON.parse`, one Zod parse and one `Map` lookup, about 20 µs at the C2 budget, so 500 messages a second use about 1% of one core. The database sees one transaction a second. Even a runtime twice as fast changes that 1% to 0.5%, which no user notices. The risks, on the other hand, land exactly where this project is weakest: the WebSocket backpressure rule in C6 and the Raspberry Pi demo.

### Comparison

| Driver | Node.js 26 LTS | Bun 1.5 | Bun for tools, Node.js in production | Node.js 24 |
| --- | --- | --- | --- | --- |
| Support window | LTS until April 2029 | No LTS line. 1.4 (Aug 2026) rewrote Bun from Zig to Rust, and 1.5 (Dec 18, 2026) has breaking changes | Node.js side as option 1 | LTS until April 2028, older V8 |
| Fastify and `@fastify/websocket` | Their primary platform | Fastify `inject` and `injectWS` work. Bun's `ws` was a shim until October 2026, and its port passes 234 of the 271 `ws` tests | As option 1 in production. Tests and production would run on different runtimes | Primary platform |
| WebSocket backpressure (C6 drops telemetry above 1 MB queued) | `ws` `bufferedAmount` has been stable for years | `bufferedAmount` and `drain` semantics changed in October 2026 | As option 1 | Stable |
| MQTT.js, postgres.js, Drizzle, Testcontainers, Vitest | All tested on Node.js | Reported working by Bun's release notes, not by these projects | Mixed | All tested |
| Raspberry Pi 5 with the stock 16 KB page kernel | Runs | Not supported: the tracking issue for non-4 KB pages on `arm64` Linux is open. The Pi must switch to the 4 KB `kernel8.img` | Runs | Runs |
| Raspberry Pi 4 (ARMv8.0 core) | Runs | Crashed with SIGILL until 1.3.9. A new report against 1.4.5 in November 2026 was not reproduced by maintainers | Runs | Runs |
| Running `.ts` files | Native type stripping, erasable syntax only | Full TypeScript, including `enum` | Both | Type stripping is stable on 24 too |
| Install and cold start | pnpm installs are cached in CI; start time is not on any budget | Fastest installs and starts | Fast installs, two tools to explain | Same as 26 |
| Effect on our hot path (500 msg/s) | Baseline | Not measurable at this load; C5 measures it | Baseline | Same as 26 |

**Why not option 3:** it adds a second tool to install and explain, while install time is not a bottleneck (CI caches it) and pnpm's strict catalogs and `pnpm deploy --prod` (used for the C9 images) have no direct Bun equivalent we have tested. **Why not Node.js 24 or 22:** 24 has a year less support and nothing in its favour. 22 would ship the thesis on an end-of-life runtime.

Bun has been owned by Anthropic since December 2025. That secures its funding, but it does not change the facts above.

## Other toolchain choices

Each line is the chosen option first, then the alternatives considered.

| Area | Decision | Alternatives and why not |
| --- | --- | --- |
| Running TypeScript | Native type stripping in Node.js 26. No build step and no `dist/`. Costs: no `enum` or parameter properties, `.ts` extensions in imports, `#` subpath imports instead of `paths` | `tsx`: full TypeScript, but one more dependency in development and production. `tsc` to `dist/`: classic, slower loop, two trees to keep in sync |
| Package manager | pnpm with one catalog (`catalogMode: strict`) in `pnpm-workspace.yaml`. Installed with its standalone installer, Homebrew or `npm i -g pnpm`, because Node.js 25+ no longer bundles Corepack. Version pinned in `packageManager` | `bun install`: faster and supports catalogs, but a second tool next to the Node.js runtime. npm workspaces: no catalogs, weaker isolation |
| Type checker | TypeScript 7 | TypeScript 6: the last JavaScript-based compiler, slower, and needed only if typescript-eslint is kept |
| Linting and architecture rules | Oxlint with type-aware rules for code. dependency-cruiser for the architecture rules of ADR-0003, and for the dependency graph in the thesis | ESLint with typescript-eslint: the largest rule set, but it cannot run on TypeScript 7 yet. Biome: fast, fewer type-aware rules |
| Database | PostgreSQL 18 with TimescaleDB 2.32, for native `uuidv7()` keys that stay ordered in the index | PostgreSQL 17: more field use, UUIDv7 from the application. PostgreSQL 16: the ADR-0005 choice and the oldest line TimescaleDB still supports |
| ORM and driver | Drizzle 1.0 release candidate, pinned to an exact version, with postgres.js | Drizzle 0.x: stable now, but a forced migration-format change later. node-postgres: most used, no automatic prepared statements |
| Broker | Mosquitto 2.1 with the password-file and ACL-file plugins | The deprecated `password_file` and `acl_file` options, removed in 3.0. The dynamic-security plugin: runtime changes over MQTT, but a JSON store and admin topics to secure |
| Tests | Vitest 5.1 with one root config and four projects (unit, contract, integration, web) | `bun test`: fast, but has no `bench` (C2 needs it) and would tie tests to Bun. Jest: slower, weaker ESM support |
| Web build | Vite 8 (Rolldown) | Vite 7: older bundler, no reason to start there |
| Validation | Zod 4.5. `z.compile()` only if the C2 benchmark misses its budget | Valibot: smaller bundle, but `fastify-type-provider-zod` and the contracts are built on Zod |
| Container engine for development | Any Docker-compatible engine. The reference setup is Colima on macOS ([development setup](../development-setup.md)) | Covered in the development setup document, as it is a workstation choice, not part of the system |
| CI images | `amd64` and `arm64` images, the `arm64` one built on GitHub's native `ubuntu-24.04-arm` runners instead of QEMU emulation | QEMU on `amd64` runners: works everywhere, several times slower builds |

## Consequences

- **Positive:** the runtime is supported 24 months past submission. Development (Mac), CI (`arm64` job) and the Raspberry Pi share one CPU architecture. Code stays portable to Bun at the cost of one image line. The thesis gains a measured runtime comparison instead of a claim.
- **Negative:** no `enum` or parameter properties, because of type stripping. Several tools are young (TypeScript 7, Oxlint type-aware, Drizzle RC), so they are pinned exactly and upgraded on purpose. Bun's speed in installs and start-up is left on the table.
- **Follow-ups:** C1 sets `erasableSyntaxOnly`, the pnpm catalog and the Oxlint and dependency-cruiser rules. C3 adds the Testcontainers settings for Colima. C5 adds the Bun comparison run. C9 adds the native `arm64` CI build. Revisit the runtime if C5 shows a large gain and Bun closes the 16 KB page issue.

## Sources

Opened on 2026-12-18 (see the foundation build plan) and 2026-12-20:

- Bun: [Bun 1.4 release](https://bun.com/blog/bun-v1.4), [Bun 1.5 release](https://bun.com/blog/bun-v1.5), [`ws` rewritten on native transports (PR 45223)](https://github.com/oven-sh/bun/pull/45223), [non-4 KB page sizes on `arm64` Linux (issue 17627)](https://github.com/oven-sh/bun/issues/17627), [ARMv8.0 crash report against `oven/bun:1.4.5`](https://github.com/openchamber/openchamber/issues/7568), [Anthropic acquires Bun](https://www.anthropic.com/news/anthropic-acquires-bun-as-claude-code-reaches-usd1b-milestone)
- Raspberry Pi: [kernel documentation, 16 KB `kernel_2712.img` default](https://www.raspberrypi.com/documentation/linux/kernel/index.html)
- Node.js: release schedule, TypeScript type stripping, [Corepack no longer bundled from Node.js 25](https://socket.dev/blog/node-js-tsc-votes-to-stop-distributing-corepack)
- CI: [`arm64` standard runners in all repositories](https://github.blog/changelog/2026-01-29-arm64-standard-runners-are-now-available-in-private-repositories)
- Tools and versions: see the Sources section of the foundation build plan (TypeScript 7, Oxlint, dependency-cruiser, pnpm catalogs, Vitest projects, Vite 8.1, Zod 4.5, TimescaleDB, PostgreSQL 18, Drizzle, postgres.js, Mosquitto 2.1)
