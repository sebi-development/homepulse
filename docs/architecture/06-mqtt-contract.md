# 6. MQTT device contract (v1)

This is the contract every device, real or simulated, must implement natively or through an adapter ([ADR-0004](../adr/0004-mqtt-device-boundary.md)). Payloads are JSON (UTF-8). Schemas live in `packages/contracts` as Zod schemas, which are the source of truth. This page documents them.

## Topics

| Topic | Direction | QoS | Retained | Purpose |
| --- | --- | --- | --- | --- |
| `homepulse/v1/<deviceId>/meta` | device → system | 1 | yes | Announces the device and its capabilities (self-registration) |
| `homepulse/v1/<deviceId>/state` | device → system | 0 (telemetry) or 1 (actuators) | yes | Current values; every publish is also a telemetry reading |
| `homepulse/v1/<deviceId>/set` | system → device | 1 | no | Command to change actuator values |
| `homepulse/v1/<deviceId>/availability` | device → system | 1 | yes | `online` or `offline`; `offline` is the MQTT Last Will |

`<deviceId>` is lowercase kebab-case, unique in the home, for example `kitchen-climate`, `living-light`. It maps to `device.external_id`.

**Why a version segment (`v1`):** a breaking payload change becomes `v2` and both can run side by side during migration, so no device breaks on update.

## Payloads

### `meta`

```json
{
  "name": "Kitchen climate",
  "type": "climate_sensor",
  "firmware": "sim-0.1.0",
  "capabilities": [
    { "key": "temperature", "kind": "sensor", "valueType": "number", "unit": "degC" },
    { "key": "humidity", "kind": "sensor", "valueType": "number", "unit": "percent" }
  ]
}
```

### `state`

```json
{
  "ts": "2026-12-01T08:15:30.120Z",
  "values": { "temperature": 21.4, "humidity": 46.2 },
  "commandId": "5f0c3c1e-8a7b-4c1d-9a55-2d0f1e7b9c11"
}
```

`ts` is optional (the API uses its receive time if missing). `commandId` is present only when the state results from a command.

### `set`

```json
{
  "commandId": "5f0c3c1e-8a7b-4c1d-9a55-2d0f1e7b9c11",
  "values": { "on": true }
}
```

### `availability`

Plain string payload: `online` or `offline`.

## Device types in v1

| Type | Capabilities | Simulated behaviour |
| --- | --- | --- |
| `climate_sensor` | `temperature` (°C), `humidity` (%) | Daily sine curve with noise, every 10 s |
| `smart_plug` | `on` (bool, actuator), `power` (W) | Power jumps when switched on, small fluctuations |
| `contact_sensor` | `contact` (bool: true = closed) | Opens and closes on scenario script |
| `motion_sensor` | `motion` (bool) | Random bursts during "daytime" |
| `light` | `on` (bool), `brightness` (0–100) | Applies commands after 100–300 ms delay |
| `thermostat` | `setpoint` (°C, actuator), `temperature` (°C) | Temperature drifts toward setpoint |

## Rules for implementers

1. Publish `meta` and `availability: online` (both retained) right after connecting, and set the Last Will to `availability: offline` (retained).
2. After applying a `set`, publish the full new `state`, echoing `commandId` when possible.
3. Unknown capability keys in `set` are ignored, not errors.
4. Telemetry interval: at least 1 s apart per device; 10 s is the default.

## Broker security

- Each device and the API have their own username and password (Mosquitto password file).
- ACLs: a device may publish only under `homepulse/v1/<its own id>/#` (except `set`) and subscribe only to its own `set`. The API may read everything and publish only `set`.
- TLS on port 8883 is optional hardening for the LAN, documented in Milestone 5.

## Foreign formats (Milestone 4)

| Source | Example topic | Mapped by |
| --- | --- | --- |
| Zigbee2MQTT | `zigbee2mqtt/living_plug` with `{"state":"ON","power":12.3}` | `adapters/devices/zigbee2mqtt.ts` maps to `state` with `on`, `power` |
| ESP32 (own firmware) | native topics above | none needed |
