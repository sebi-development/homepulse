# ADR-0007: Simulation first, hardware later

- **Status:** Accepted
- **Date:** 2026-11-26

## Context

No physical hardware is available at the start. Hardware will be bought once the foundations are done, by the end of 2026 at the latest. Development, CI and supervisor demos must work anywhere, at any time.

## Decision drivers

- Progress must not wait for hardware.
- Demos must be reliable and repeatable.
- Switching to real devices must not require architecture changes.
- Tests need realistic edge cases (offline devices, delayed acknowledgements).

## Considered options

1. A dedicated device simulator implementing the real MQTT contract
2. Mock devices inside the API process (no broker)
3. Wait for hardware and develop against it directly
4. Replay recorded datasets only

## Decision

Option 1. `apps/simulator` is a separate service that behaves like real devices over the real broker: it announces devices on `meta`, publishes telemetry with realistic patterns (daily temperature curve with noise, power spikes when a plug turns on, motion bursts), handles `set` commands and replies with new state, and can go offline through MQTT Last Will. Devices are defined in `devices.yaml`. Named scenarios (for example `door-left-open`, `cold-morning`) are scripted for demos and end-to-end tests.

## Comparison

| Driver | Simulator over MQTT | Mocks in the API | Wait for hardware | Replay datasets |
| --- | --- | --- | --- | --- |
| Progress without hardware | Yes | Yes | No | Yes |
| Exercises the real pipeline (broker, ingestion) | Yes | No | Yes | Yes |
| Handles commands | Yes | Fake | Yes | No |
| Reliable demos and CI | Yes | Yes | No | Yes |
| Hardware swap without code changes | Yes | No | n/a | Partly |

## Consequences

- **Positive:** the full pipeline is built and tested from day one; demos never depend on hardware; a hybrid setup (some real, some simulated devices) works out of the box.
- **Negative:** simulated data is idealised, so real-device quirks (dropped messages, clock drift, odd payloads) appear only in Milestone 4.
- **Follow-ups:** buy hardware by 2026-12-31 (for example ESP32 + DHT22/BME280 and a Zigbee USB stick with one plug); add the hardware adapter in Milestone 4.
