# Development setup (macOS + Colima)

> **Since [ADR-0010](adr/0010-develop-in-a-dev-container.md), Node.js and pnpm run in a dev container.** Start with the section below. The nvm and pnpm installation further down is only needed to run the tools directly on a host.

## Dev container

1. Install Colima and Docker: `brew install colima docker docker-compose docker-buildx`, then apply the `cliPluginsExtraDirs` setting [below](#one-time-install). Check that `docker compose version` works.
2. `scripts/colima-up.sh`
3. `scripts/dev pnpm install`
4. `git config core.hooksPath .githooks`
5. `scripts/dev pnpm check`

In VS Code or Cursor, run **Dev Containers: Reopen in Container** to get types and lint hints. Commit and push from the host; the hooks run their checks inside the container.

File watching needs the VM to forward file events. Check with `grep mountInotify ~/.colima/homepulse/colima.yaml`. If it says `false`, restart the VM:

```bash
colima stop homepulse && colima start homepulse --mount-inotify
```

## Removing it from the Mac

1. `docker compose -f .devcontainer/compose.yaml down -v --rmi all` removes the container, image and volumes.
2. `colima delete homepulse`, then delete the repository folder.
3. Optional, shared with other projects: `brew uninstall colima docker docker-compose docker-buildx gh`, the `~/.docker/config.json` entry and the VS Code extensions.
4. Optional, not needed for HomePulse: nvm (`~/.nvm`), the standalone pnpm (`~/Library/pnpm`) and their lines in `~/.zshrc`.

The reference workstation is an Apple silicon Mac (MacBook Air or Pro) with Docker running inside a Colima virtual machine. Application code (API, simulator, web) runs directly on macOS with hot reload. Only the infrastructure (Mosquitto, TimescaleDB) and the Testcontainers used by integration tests run in Docker.

Any Docker-compatible engine works. This page lists what is specific to Colima so that a fresh Mac reaches a green `pnpm check` and `pnpm test:integration` on the first try.

## Why Colima

| Option | For | Against |
| --- | --- | --- |
| **Colima (chosen)** | Open source and free for any use. Command line only. Uses Apple's Virtualization framework (`vz`) and `virtiofs` shared folders. One script sizes it per machine | No GUI. A few Testcontainers settings needed (below) |
| Docker Desktop | Most common, GUI, works with Testcontainers out of the box | Heavier in the background. Paid subscription for work use in larger companies |
| OrbStack | Fastest file sharing and start-up on macOS | Proprietary. Free for personal use only |
| Podman | Daemonless and rootless | Compose and Testcontainers need extra configuration (Ryuk, socket) |

## What runs where

```mermaid
flowchart LR
    subgraph mac["macOS (arm64)"]
        api["API · Node.js 26"]
        sim["Simulator · Node.js 26"]
        web["Vite dev server"]
        tests["Vitest"]
    end
    subgraph vm["Colima VM (Linux arm64, vz)"]
        broker["Mosquitto"]
        db[("TimescaleDB")]
        tc["Testcontainers<br/>per test run"]
    end
    web -->|"proxies /api, /ws"| api
    api & sim -->|"127.0.0.1:1883"| broker
    api -->|"127.0.0.1:5432"| db
    tests -->|"Docker socket"| tc
```

Because the code runs on macOS, file watching uses macOS's own file events and is not affected by the VM. Containers only see a few read-only config files through bind mounts.

## One-time install

```bash
brew install colima docker docker-compose docker-buildx
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.42.0/install.sh | bash
# open a new terminal tab, then:
nvm install                     # reads .nvmrc (26)
nvm alias default 26
curl -fsSL https://get.pnpm.io/install.sh | sh -
```

The repository carries both `.nvmrc` and `.node-version`, each containing `26`. nvm reads only `.nvmrc`. pnpm, fnm and mise read `.node-version`, so either file lets another tool take over later without changing the repo.

| Node.js manager | For | Against |
| --- | --- | --- |
| **nvm (chosen)** | Most widely known. Installs `npm` and `npx` with Node.js, which other projects on this machine need. Removal is `rm -rf ~/.nvm` plus two lines in `~/.zshrc` | Reads only `.nvmrc`. No automatic switch on `cd` unless a small shell hook is added. It is a shell script loaded at every terminal start |
| pnpm as runtime manager (`pnpm runtime set node`) | Nothing extra to install. Reads `.node-version` and switches per folder | Installs no `npm`, `npx` or `corepack`, which is a gap for other projects |
| fnm | Fast, Rust binary, reads both files, switches on `cd` | One more tool and one more shell line |
| mise | Manages Node.js, pnpm and other tools from one file | More than this project needs |

Homebrew installs the Compose and Buildx plugins outside Docker's default plugin folder. Tell the Docker CLI where they are in `~/.docker/config.json`:

```json
{ "cliPluginsExtraDirs": ["/opt/homebrew/lib/docker/cli-plugins"] }
```

Check with `docker compose version` and `docker buildx version`.

pnpm is installed with its own standalone installer because Node.js 25 and later no longer bundle Corepack. pnpm 12 is a native program and does not need Node.js to run. The pnpm version is still pinned in the root `package.json` (`packageManager`), and CI uses the same version.

## Start the VM: `scripts/colima-up.sh`

HomePulse uses its own Colima profile, `homepulse`, so the whole VM can be deleted with one command (`colima delete homepulse`) without touching any other Docker setup. Its Docker context is `colima-homepulse`.

The same script runs on both Macs. It detects the model and RAM and sizes the VM so macOS, the editor and the browser keep most of the memory. Creating the profile by hand with `colima start homepulse --vm-type vz --mount-type virtiofs --arch aarch64 --cpu 4 --memory 6 --disk 40` works as well.

| Machine | CPU | Memory | Disk | Reason |
| --- | --- | --- | --- | --- |
| MacBook Air | 4 | 4 GiB (16 GB Mac) or 6 GiB | 60 GiB | Fanless: a small VM keeps sustained load from throttling the whole Mac |
| MacBook Pro | 6 | RAM / 3, at most 12 GiB | 100 GiB | More headroom for load tests and the full Compose stack |

Override one run with `CPU=6 MEM=10 scripts/colima-up.sh`, or use another profile with `PROFILE=name`.

The first run creates the VM with `--arch aarch64 --vm-type vz --mount-type virtiofs --mount-inotify`. These four settings are fixed at creation. CPU and memory can change on any later start. `--mount-inotify` only matters for a process inside a container that watches a bind mount. HomePulse has none in development, so it is harmless and kept for other projects.

All HomePulse images (`eclipse-mosquitto`, `timescale/timescaledb`, `node`, `nginx`) are published for `arm64`, so Rosetta emulation is not needed.

## Environment variables for Testcontainers

Colima makes `colima-homepulse` the current Docker context, which is enough for the `docker` and `docker compose` commands (`docker context use colima-homepulse` switches back to it). Testcontainers reads the socket from the environment instead. Add these to `~/.zshrc`, as the [Testcontainers documentation](https://node.testcontainers.org/supported-container-runtimes) recommends for Colima:

```bash
export DOCKER_HOST="unix://${HOME}/.colima/homepulse/docker.sock"
export TESTCONTAINERS_DOCKER_SOCKET_OVERRIDE=/var/run/docker.sock
export NODE_OPTIONS="--dns-result-order=ipv4first"
```

The last line exists because Colima does not forward IPv6. Without it, `localhost` can resolve to `::1` and connections are refused. For the same reason, `.env.example` uses `127.0.0.1`, never `localhost`.

## Rules the code follows because of Colima

| Rule | Why | Where |
| --- | --- | --- |
| Testcontainers waits for the listening port and for a readiness signal together: `Wait.forAll([Wait.forListeningPorts(), Wait.forLogMessage(...)])` | Colima forwards ports periodically, so a container can be ready seconds before its port is reachable | Testcontainers helpers (C3) |
| Database data lives in named volumes, never in a bind-mounted folder | PostgreSQL must own its data folder, and changing ownership on a `virtiofs` mount fails. The VM's own disk is also faster | `infra/compose.yaml` (C3) |
| Mosquitto's password and ACL files are copied into a small broker image with `--chown` and `--chmod 0700`, not bind-mounted | Mosquitto 2 warns when its password file is not owned by the `mosquitto` user or is readable by others, and says future versions will refuse it. A bind-mounted file is owned by your Mac user | `infra/mosquitto/Dockerfile` (C3) |
| The repository lives under `/Users/<you>` | Colima shares only the home folder by default, and a bind mount from anywhere else is silently empty | Clone location |
| Performance numbers record the machine they were measured on | The Air throttles under sustained load. Gate budgets assume the Pro, or the Air on power | C2 to C7 performance gates |

## Daily use

```bash
scripts/colima-up.sh     # start the VM
pnpm infra:up            # Mosquitto + TimescaleDB
pnpm dev                 # API, simulator and web on macOS with hot reload
pnpm test:integration    # Testcontainers in the same VM
colima stop homepulse     # free the memory when done
```

Disk housekeeping, when the VM disk fills with old Testcontainers images:

```bash
docker system prune
colima ssh -p homepulse -- sudo fstrim -a     # return freed blocks to macOS
```

## Same architecture as the Raspberry Pi

The Mac, the Colima VM, the CI `arm64` job and the Raspberry Pi are all `arm64`. An image built on the Mac is the image the Pi runs. One difference remains: the Raspberry Pi 5 kernel uses 16 KB memory pages, while the Colima VM uses 4 KB. Node.js, PostgreSQL and Mosquitto work with both, so this matters only if the runtime ever changes ([ADR-0009](adr/0009-toolchain-refresh-node-26.md)).

## Sources

- [Colima FAQ](https://raw.githubusercontent.com/abiosoft/colima/main/docs/FAQ.md): Docker socket, disk size, mounts outside the home folder
- [Testcontainers for Node.js, supported container runtimes](https://node.testcontainers.org/supported-container-runtimes): Colima variables, IPv6, port-forwarding delay
- [Node.js stops bundling Corepack from version 25](https://socket.dev/blog/node-js-tsc-votes-to-stop-distributing-corepack)
- [Raspberry Pi kernel documentation](https://www.raspberrypi.com/documentation/linux/kernel/index.html): 16 KB page kernel on Pi 5
