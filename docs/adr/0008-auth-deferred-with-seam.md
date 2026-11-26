# ADR-0008: Defer authentication, keep an auth seam

- **Status:** Accepted
- **Date:** 2026-11-26

## Context

HomePulse runs on a trusted home network. Authentication adds real work (login UI, sessions, password storage) that does not help prove the core pipeline. A single local admin account is planned for later. Adding auth to an app that was not designed for it usually means touching every route.

## Decision drivers

- Focus early milestones on the core pipeline.
- Adding auth later must not require changes to existing routes or modules.
- Be honest in the thesis about the security model of each milestone.

## Considered options

1. No auth now; every request passes through an `authenticate` hook that is a pass-through until auth is built
2. A single local admin account with session cookies from the start
3. An external identity provider (Keycloak, Authelia, OAuth)
4. No auth at all, no seam

## Decision

Option 1. A Fastify `onRequest` hook named `authenticate` is registered for all `/api` and `/ws` routes from Milestone 0b. It sets `request.user = { id: 'local', role: 'admin' }`. Later, the hook validates a session cookie instead (option 2), and no route changes. Mosquitto has a password file and ACLs from day one, because devices on the network are a separate trust boundary.

## Comparison

| Driver | Seam now, auth later | Local admin now | External IdP | Nothing |
| --- | --- | --- | --- | --- |
| Early milestone focus | High | Medium | Low | High |
| Later auth without route changes | Yes | n/a | n/a | No |
| Operational weight | None | Low | High (extra service) | None |
| Fits local-first (no cloud) | Yes | Yes | Self-hosted only | Yes |
| Security in the first months | LAN trust only | Good | Good | LAN trust only |

## Consequences

- **Positive:** no auth work until it adds value; adding it is a single change in one hook plus a login page.
- **Negative:** until then anyone on the LAN can use the UI. This is documented and acceptable for a home network and for demos.
- **Follow-ups:** local admin login (argon2 password hash, HTTP-only session cookie) in Milestone 5.
