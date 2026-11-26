# 4. Data flows

Two flows prove the system end to end: **telemetry in** (device → screen) and **command out** (screen → device → confirmation). Milestone 0b implements both for one device each.

## 4.1 Telemetry ingestion to live dashboard

```mermaid
sequenceDiagram
    autonumber
    participant D as Device<br/>(simulator or ESP32)
    participant B as Mosquitto
    participant I as MQTT ingestion<br/>(API)
    participant T as telemetry module
    participant E as Domain event bus
    participant A as automations module
    participant S as Timescale store
    participant W as WebSocket gateway
    participant UI as Browser<br/>(TanStack Query cache)

    D->>B: PUBLISH homepulse/v1/kitchen-climate/state (QoS 0)
    B->>I: deliver message
    I->>I: parse with Zod StateMessage
    alt payload invalid
        I->>I: log warning, increment rejected counter, drop
    else payload valid
        I->>T: recordReading(deviceId, values, ts)
        T->>S: buffer readings
        Note over S: flush every 1 s or 500 rows<br/>as one batched INSERT
        T->>E: emit TelemetryReceived
        par live update
            E->>W: TelemetryReceived
            W->>UI: event telemetry (JSON)
            UI->>UI: setQueryData, tiles and chart re-render
        and automation check
            E->>A: TelemetryReceived
            A->>A: evaluate rules that watch this metric
        end
    end
```

**Design points**

- Validation happens once, at the edge (step 3). Everything after it is typed.
- Persistence is batched and does not block the live path: the browser can update before the row is written.
- Automations react to the same event stream in memory instead of polling the database.

## 4.2 Command round trip with acknowledgement

```mermaid
sequenceDiagram
    autonumber
    participant UI as Browser
    participant R as REST route<br/>(API)
    participant C as commands module
    participant DB as PostgreSQL
    participant B as Mosquitto
    participant D as Device<br/>(simulator or real)
    participant I as MQTT ingestion
    participant W as WebSocket gateway

    UI->>R: POST /api/v1/devices/living-light/commands (on = true)
    R->>R: authenticate hook, Zod validation
    R->>C: sendCommand(deviceId, values)
    C->>DB: INSERT command (status pending)
    C->>B: PUBLISH homepulse/v1/living-light/set (QoS 1, commandId)
    R-->>UI: 202 Accepted (commandId, status pending)
    UI->>UI: show toggle as pending
    B->>D: deliver set message
    D->>D: apply change
    D->>B: PUBLISH homepulse/v1/living-light/state (retained, on = true, commandId)
    B->>I: deliver state
    I->>C: DeviceStateChanged
    C->>C: correlate by commandId,<br/>or by matching value within 5 s
    alt matched
        C->>DB: UPDATE command (status acked)
        C->>W: CommandAcknowledged
        W->>UI: event command_status (acked) + device_state
        UI->>UI: toggle confirmed
    else no match within 5 s
        C->>DB: UPDATE command (status timeout)
        C->>W: CommandTimedOut
        W->>UI: event command_status (timeout)
        UI->>UI: revert toggle, show error
    end
```

**Design points**

- The UI only shows "on" once the **device** confirms it. This closed loop is what distinguishes monitoring-and-control from fire-and-forget.
- `commandId` correlation works for our native devices; value matching within a timeout covers devices that cannot echo an ID (for example most Zigbee devices).
- REST returns `202 Accepted` immediately; the outcome arrives over WebSocket ([ADR-0006](../adr/0006-websocket-push-rest-commands.md)).

## 4.3 Device availability

```mermaid
sequenceDiagram
    participant D as Device
    participant B as Mosquitto
    participant API as API
    participant UI as Browser

    D->>B: CONNECT with Last Will (availability = offline, retained)
    D->>B: PUBLISH availability = online (retained)
    B->>API: availability online
    API->>UI: event availability (online)
    Note over D,B: device loses power or network
    B->>B: keep-alive expires, publish Last Will
    B->>API: availability offline
    API->>UI: event availability (offline), tile greyed out
```

The broker, not the API, decides when a device is offline. There are no guessed timeouts in the backend.
