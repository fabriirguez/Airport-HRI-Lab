# Diagrams

Mermaid sources (`.mmd`), which GitHub renders directly, and their SVG version generated with `tools/docs/diagrams/render-mermaid.ts`.

## Software architecture (phase D, version `7976663`)

The thirteen diagrams are in [architecture/](architecture/) and are explained in [docs/ARCHITECTURE.md](../../ARCHITECTURE.md), where they appear embedded.

**How they are verified.** `tools/docs/diagrams/verify-architecture.ts` checks them against the code and runs the actual mission for the state machines. It writes the result to [validation/architecture-verification.json](../validation/architecture-verification.json). The negative regression that shows that it detects errors is in [validation/architecture-regression.json](../validation/architecture-regression.json).

| ID | Diagram | Source | SVG |
|---|---|---|---|
| ARQ-01 | General architecture | [mmd](architecture/ARQ-01-general.mmd) | [svg](architecture/ARQ-01-general.svg) |
| ARQ-02 | Actual layers and dependencies | [mmd](architecture/ARQ-02-layers.mmd) | [svg](architecture/ARQ-02-layers.svg) |
| ARQ-03 | Information flow | [mmd](architecture/ARQ-03-information-flow.mmd) | [svg](architecture/ARQ-03-information-flow.svg) |
| ARQ-04 | Communication between windows | [mmd](architecture/ARQ-04-windows.mmd) | [svg](architecture/ARQ-04-windows.svg) |
| ARQ-05 | Robot state machine | [mmd](architecture/ARQ-05-robot-fsm.mmd) | [svg](architecture/ARQ-05-robot-fsm.svg) |
| ARQ-06 | Passenger panel screens | [mmd](architecture/ARQ-06-panel-fsm.mmd) | [svg](architecture/ARQ-06-panel-fsm.svg) |
| ARQ-07 | A* navigation and environment | [mmd](architecture/ARQ-07-navigation.mmd) | [svg](architecture/ARQ-07-navigation.svg) |
| ARQ-08 | Kinematics and adaptive following | [mmd](architecture/ARQ-08-kinematics-following.mmd) | [svg](architecture/ARQ-08-kinematics-following.svg) |
| ARQ-09 | Session lifecycle | [mmd](architecture/ARQ-09-session-lifecycle.mmd) | [svg](architecture/ARQ-09-session-lifecycle.svg) |
| ARQ-10 | Events, metrics and export | [mmd](architecture/ARQ-10-events-export.mmd) | [svg](architecture/ARQ-10-events-export.svg) |
| ARQ-11 | C09 "Wizard of Oz" sequence | [mmd](architecture/ARQ-11-c09-sequence.mmd) | [svg](architecture/ARQ-11-c09-sequence.svg) |
| ARQ-12 | C10 replay | [mmd](architecture/ARQ-12-c10-replay.mmd) | [svg](architecture/ARQ-12-c10-replay.svg) |
| ARQ-13 | Cases C01–C10 and implementation | [mmd](architecture/ARQ-13-cases.mmd) | [svg](architecture/ARQ-13-cases.svg) |

## Robot

[robot-functional-architecture.mmd](robot-functional-architecture.mmd) contains the functional architecture of the robot, in layers: what is implemented, what is not modeled, what is documented about the Incheon robot, and the proposals. It is drawn on sheet ROB-008 (phase B).
