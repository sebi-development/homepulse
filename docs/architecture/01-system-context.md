# 1. System context (C4 level 1)

HomePulse sits between the people in a household and their devices. Everything inside the dashed boundary runs on the home network; there are no external systems.

```mermaid
flowchart TB
    owner["<b>Homeowner</b><br/><i>[Person]</i><br/>Monitors the home, controls devices,<br/>defines automations"]
    member["<b>Household member</b><br/><i>[Person]</i><br/>Checks status and toggles devices"]

    subgraph home["Home network (LAN) · no internet required"]
        hp["<b>HomePulse</b><br/><i>[Software system]</i><br/>Collects telemetry, stores history,<br/>controls devices, runs automations"]
        sim["<b>Device simulator</b><br/><i>[Software system]</i><br/>Virtual sensors and actuators<br/>for development and demos"]
        dev["<b>Physical devices</b><br/><i>[External systems, Milestone 4]</i><br/>ESP32 sensors, Zigbee devices<br/>via Zigbee2MQTT"]
    end

    owner -->|"Uses, via web browser"| hp
    member -->|"Uses, via web browser"| hp
    sim <-->|"Telemetry and commands<br/>MQTT"| hp
    dev <-.->|"Telemetry and commands<br/>MQTT, same contract"| hp

    classDef person fill:#08427b,stroke:#052e56,color:#ffffff
    classDef system fill:#1168bd,stroke:#0b4884,color:#ffffff
    classDef external fill:#999999,stroke:#6b6b6b,color:#ffffff
    class owner,member person
    class hp system
    class sim,dev external
```

## Elements

| Element | Type | Responsibility |
| --- | --- | --- |
| Homeowner | Person | Full use: dashboard, history, control, automation rules. In v1 there is a single implicit admin ([ADR-0008](../adr/0008-auth-deferred-with-seam.md)). |
| Household member | Person | Day-to-day use. Distinct roles are a possible extension, not in scope for v1. |
| HomePulse | System in scope | The web application, API, broker and database described in [containers](02-containers.md). |
| Device simulator | Supporting system | Implements the [MQTT contract](06-mqtt-contract.md) with virtual devices ([ADR-0007](../adr/0007-simulation-first.md)). |
| Physical devices | External | Real hardware from Milestone 4. Speaks the same contract natively (ESP32) or through an adapter (Zigbee2MQTT). |

## What is deliberately outside the context

- **Cloud services** (vendor clouds, push notification services, remote access). External alert channels such as email or ntfy are a later, optional to-do.
- **Voice assistants and third-party platforms** (Home Assistant, Google Home). The MQTT contract keeps integration possible, but it is not a goal.
