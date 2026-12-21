# ADR-0010: Develop in a dev container

- **Status:** Accepted
- **Date:** 2026-12-21
- **Amends:** [ADR-0009](0009-toolchain-refresh-node-26.md) (where Node.js and pnpm run during development). Versions and architecture do not change.

## Context

The development setup ran Node.js and pnpm directly on macOS. The maintainer wants the project to be easy to remove from the Mac, and development will move to Ubuntu later. Docker (through Colima) is already required for the broker, the database and Testcontainers.

## Decision drivers

- Few things installed on the workstation.
- The same toolchain on macOS, later on Ubuntu, and in the image.
- Editors, git and Claude Code on the host keep working on the files.
- A fast edit and test loop.

## Considered options

1. Dev container: repository bind-mounted, `node_modules` and the pnpm store in named volumes
2. Node.js and pnpm on the host (nvm and the standalone pnpm installer)
3. Dev container with the repository cloned into a volume

## Decision

Option 1. `.devcontainer/` holds a Node.js image with pnpm and git, described by a Compose file so that C3 can add the broker and database next to it. `scripts/dev <command>` runs a command inside it, and VS Code or Cursor attach to it through `devcontainer.json`.

## Comparison

| Driver | Bind mount + volumes | Host toolchain | Clone into a volume |
| --- | --- | --- | --- |
| Installed on the workstation | Docker only | Docker, nvm, Node.js, pnpm | Docker only |
| Same toolchain on every machine | Yes | By version files only | Yes |
| Host editor, git, Claude Code see the files | Yes | Yes | No |
| File access speed | Sources cross `virtiofs`, dependencies do not | Fastest | Fast |

## Consequences

- **Positive:** removing the project is deleting the containers, volumes, VM and folder. A new machine needs Docker and nothing else to run the gate.
- **Negative:** editors must attach to the container for types and lint hints. Git hooks need Docker running. Each new workspace package needs a volume line in the Compose file and a folder in the Dockerfile (`tooling/consistency.test.ts` fails otherwise). File watching across the mount depends on Colima's `--mount-inotify`.
- **Follow-ups:** C3 decides how Testcontainers reaches Docker from inside the container (mounting the Docker socket is the expected way); the host environment variables in the development setup apply to the host option only. CI keeps using `setup-node` for speed, and a second workflow checks the container when its files change. The ingestion write path ADR planned as 0010 becomes 0011.
