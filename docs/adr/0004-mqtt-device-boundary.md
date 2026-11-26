# ADR-0004: MQTT as the only device boundary

- **Status:** Accepted
- **Date:** 2026-11-26

## Context

HomePulse must work with a simulator now and with real devices (ESP32, Zigbee via Zigbee2MQTT) later, without architecture changes. It must run entirely on the local network.

## Decision drivers

- Hardware-agnostic: the simulator and real devices are interchangeable.
- Local-first: no cloud bridges.
- Lightweight enough for a Raspberry Pi and for an ESP32.
- Compatible with existing home-automation ecosystems.

## Considered options

1. MQTT with Eclipse Mosquitto and our own versioned topic contract, plus adapters for foreign formats
2. HTTP polling or webhooks from devices to the API
3. Adopt the Home Assistant MQTT discovery format as our native contract
4. CoAP or a vendor protocol (Tuya, Shelly cloud)

## Decision

Option 1. Every device, real or simulated, talks only to Mosquitto. The native contract is `homepulse/v1/<deviceId>/{meta,state,set,availability}` with JSON payloads defined as Zod schemas in `packages/contracts` (full specification in [06-mqtt-contract.md](../architecture/06-mqtt-contract.md)). Foreign formats such as Zigbee2MQTT topics are translated by device adapters in the API, so the domain only ever sees the native model.

Mosquitto runs with a password file and topic ACLs from day one. TLS is optional on the LAN and documented as hardening.

## Comparison

| Driver | Own MQTT contract | HTTP from devices | Home Assistant discovery | CoAP / vendor |
| --- | --- | --- | --- | --- |
| Simulator and hardware interchangeable | Yes | Yes | Yes | Partly |
| Push from device, low latency | Yes | Polling or webhooks | Yes | Varies |
| Retained state, offline detection (Last Will) | Built in | Must build | Built in | Varies |
| Fits ESP32 / Zigbee2MQTT | Native | Possible, heavier | Native | Limited |
| Contract we fully control and can version | Yes | Yes | No, large external spec | No |
| Local-only | Yes | Yes | Yes | Often cloud |

Home Assistant's format is a good reference and could be added as an adapter, but adopting it as our core contract would tie the domain to a large external specification.

## Consequences

- **Positive:** the broker decouples devices from the backend; hardware arrives later as configuration plus an adapter; retained messages and Last Will give current state and offline detection for free.
- **Negative:** one more container; we maintain our own contract and its versioning.
- **Follow-ups:** contract tests ensure the simulator and API agree; a Zigbee2MQTT adapter in Milestone 4.
