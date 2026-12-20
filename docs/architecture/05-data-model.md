# 5. Data model

One PostgreSQL 18 database with the TimescaleDB extension ([ADR-0005](../adr/0005-postgres-timescaledb.md), version per [ADR-0009](../adr/0009-toolchain-refresh-node-26.md)). Relational tables describe the home; one hypertable stores telemetry.

```mermaid
erDiagram
    ROOM ||--o{ DEVICE : contains
    DEVICE ||--|{ CAPABILITY : exposes
    DEVICE ||--|| DEVICE_STATE : "has current"
    DEVICE ||--o{ TELEMETRY : records
    DEVICE ||--o{ COMMAND : receives
    DEVICE |o--o{ EVENT : "relates to"
    AUTOMATION_RULE ||--o{ RULE_RUN : "is evaluated in"
    RULE_RUN |o--o{ COMMAND : issues
    RULE_RUN |o--o{ ALERT : raises
    DEVICE |o--o{ ALERT : concerns

    ROOM {
        uuid id PK
        text name UK
        int sort_order
    }
    DEVICE {
        uuid id PK
        text external_id UK "id used in MQTT topics"
        text name
        text type "climate_sensor, smart_plug, contact_sensor, motion_sensor, light, thermostat"
        text adapter "native, zigbee2mqtt"
        uuid room_id FK
        timestamptz created_at
    }
    CAPABILITY {
        uuid id PK
        uuid device_id FK
        text key "temperature, humidity, power, on, brightness, setpoint, contact, motion"
        text kind "sensor, actuator"
        text value_type "number, boolean, enum"
        text unit "degC, percent, W"
        jsonb constraints "min, max, step, options"
    }
    DEVICE_STATE {
        uuid device_id PK, FK
        boolean online
        timestamptz last_seen
        jsonb values "latest value per capability"
    }
    TELEMETRY {
        timestamptz time "hypertable partition key"
        uuid device_id FK
        text metric "capability key"
        double value
    }
    COMMAND {
        uuid id PK "commandId in MQTT"
        uuid device_id FK
        jsonb values "requested values"
        text source "user, automation"
        uuid rule_run_id FK "null for user commands"
        text status "pending, acked, timeout, failed"
        timestamptz created_at
        timestamptz resolved_at
    }
    EVENT {
        bigint id PK
        timestamptz time
        uuid device_id FK "nullable"
        text kind "state_changed, availability_changed, contact_opened, motion_detected"
        jsonb payload
    }
    AUTOMATION_RULE {
        uuid id PK
        text name
        boolean enabled
        jsonb trigger "telemetry threshold, state change, or schedule"
        jsonb conditions "AND/OR tree"
        jsonb actions "commands and alerts"
        int cooldown_seconds
        timestamptz updated_at
    }
    RULE_RUN {
        uuid id PK
        uuid rule_id FK
        timestamptz fired_at
        jsonb context "values that matched"
    }
    ALERT {
        uuid id PK
        uuid rule_run_id FK "nullable"
        uuid device_id FK "nullable"
        text severity "info, warning, critical"
        text message
        timestamptz created_at
        timestamptz acknowledged_at
    }
```

## Design choices

| Choice | Reason | Alternative considered |
| --- | --- | --- |
| **Narrow telemetry** `(time, device_id, metric, value)` | New device types need no migration; one aggregate definition serves every metric | Wide table with a column per sensor type: faster for fixed schemas, but every new sensor is a migration |
| **Numeric telemetry only** | Charts and aggregates need numbers; discrete happenings (door opened, motion) go to `EVENT` | Store everything in telemetry as 0/1: loses meaning and makes queries awkward |
| **`DEVICE_STATE` as a current-state cache** | Dashboard loads with one query instead of "latest row per metric" over the hypertable | Compute from telemetry each time: correct but slower and more complex |
| **Rules as JSONB** (`trigger`, `conditions`, `actions`) | AND/OR condition trees and schedules vary in shape; validated by Zod schemas from `packages/contracts` | Normalised tables per condition type: rigid and many joins for little gain |
| **`RULE_RUN` table** | Explains every automated action ("why did the light turn on?"), useful in the UI and the thesis | Log only to files: not queryable |
| **No `USER` table yet** | No auth until Milestone 5 ([ADR-0008](../adr/0008-auth-deferred-with-seam.md)) | Add now: unused schema and code |

## TimescaleDB objects (raw SQL migration)

| Object | Definition |
| --- | --- |
| Hypertable | `telemetry`, chunk interval 1 day |
| Index | `(device_id, metric, time DESC)` |
| Continuous aggregate `telemetry_1m` | `time_bucket('1 minute')`, avg/min/max per device and metric |
| Continuous aggregate `telemetry_1h` | `time_bucket('1 hour')` over `telemetry_1m` (hierarchical) |
| Retention | raw 30 days, `telemetry_1m` 1 year, `telemetry_1h` kept |
| Compression | chunks older than 7 days, segmented by `device_id, metric` |

**Query resolution rule:** ranges up to 6 h read raw data, up to 14 days read `telemetry_1m`, longer ranges read `telemetry_1h`. A chart never receives more than about 1,000 points per series.
