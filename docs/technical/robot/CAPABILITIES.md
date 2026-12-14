# Compañero · capabilities: implemented, not modeled, documented and proposals

This document separates five things that must not be confused:
1. what **exists in the code** of the simulator (version `7976663`);
2. the implemented **kinematics**;
3. the **simulated HRI capabilities**;
4. what **has not been modeled**;
5. what is **documented about the real Incheon robot**.

At the end, marked as such, there are some **proposals** for a future physical implementation. Sheet: [ROB-008](sheets/ROB-008.pdf). Source diagram: [`diagrams/robot-functional-architecture.mmd`](../diagrams/robot-functional-architecture.mmd).

```mermaid
flowchart LR
  subgraph IMP["IMPLEMENTED · 7976663"]
    MIS["Mission (MissionSim)"] --> KIN["Kinematics (RobotController)"] --> NAV["A* navigation"]
    ORA["Perception by oracle"] --> MIS
    MIS --> HRI["HRI interface: HTML panel + 3D screens"]
    MIS --> SIG["Signals: ring, grip, pennant, arc"]
    WOZ["C09 Wizard of Oz (human operator)"] --> HRI
  end
  subgraph NOM["NOT MODELED"]
    N1["Sensors"]; N2["Wheels and motors"]; N3["Battery, electronics, chassis"]; N4["Automatic voice / LLM"]
  end
  ORA -. replaces .-> N1
  KIN -. abstracts .-> N2
  WOZ -. simulates .-> N4
```

## 1. Geometry actually modeled

- **12 meshes**, listed in [COMPONENTS.md](COMPONENTS.md) with their code line:
  - plinth, body, ring, bezel, front screen, grip, label, rear screen, mast, the two faces of the pennant and floor arc.
- **Effective envelope:** 480 × 450 × 1950 mm ([DIMENSIONS.md](DIMENSIONS.md)).
- **It is a presentation shape.** It has no thicknesses, joints or internal parts.

## 2. Implemented kinematics

| Parameter | Value | Meaning in the code | Source |
|---|---|---|---|
| `cruiseSpeed` | 1.0 m/s | cruise speed along the route polyline | `src/sim/robot/robotController.ts` L10 (D-005) |
| `accel` | 0.5 m/s² | acceleration and arrival braking (profile `√(2 · accel · d)`, 0.5 m/s²). Speed never decreases faster than 1.0 m/s² (`2 × accel`), a cap that is reached when stopping with «Detener» ("Stop"), when waiting for the passenger or in a sharp turn. *Corrected in D6: it previously said "braking uses double (1.0 m/s²)"* | same |
| `turnRate` | π/2 rad/s | maximum turn rate; on arrival it turns in place towards the destination | same (D-018) |
| `arriveTolerance` | 0.2 m | distance to the stopping point that counts as arrival | same |
| Simulation step | fixed 50 ms | `DT = 0.05` | `src/apps/passenger/PassengerApp.tsx` L23 |
| Navigation footprint | radius 0.275 m | circle with which the robot occupies the grid (not the mesh) | `src/sim/nav/grid.ts` L7 (D-005) |
| Clearance | 0.15 m | guaranteed minimum distance to obstacles | same |
| Grid | 0.25 m cell; inflation 0.602 m | 8-neighbor A*, no corner cutting, with visibility smoothing | `src/sim/nav/grid.ts`, `src/sim/nav/astar.ts` L88 (D-010) |

The robot is **kinematic**: it follows a polyline with limited speed and acceleration. It does not simulate dynamics, mass, wheels, slip or energy consumption.

## 3. Simulated "perception": distance oracle

The robot **does not perceive**. The simulator computes exact distances between the positions of the robot and of the passenger on the floor plan (`src/sim/mission/mission.ts`):

| Use | Rule | Code |
|---|---|---|
| Usable panel | center-to-center distance ≤ 4 m | `canUseKiosk()` L240 (D-018) |
| Adaptive following (optional, `following=adaptive`) | stops if the passenger is more than 6 m away for 2 s; resumes under 3 m for 1 s | L68, L514 (D-031) |
| Collisions (optional, `collisions=on`) | blocking if the passenger comes within 0.275 + 0.25 + 0.3 m in front | `blockDistance()` (D-031) |

The code states this explicitly: *«SIMULATION ASSUMPTIONS, not real sensor specifications»*.

## 4. Simulated HRI capabilities

| Channel | Implementation | What it is not |
|---|---|---|
| Robot screen panel | The application's **HTML** panel (`Kiosk`, `src/apps/passenger/PassengerApp.tsx` L131). It is what gets pressed, with mouse or keyboard | It is not a physical touchscreen |
| Front and rear 3D screens | Canvas textures that repeat the information per state ([ROB-006](sheets/ROB-006.pdf), [STATES.md](STATES.md)) | They do not detect clicks |
| «Pedir ayuda» ("Ask for help") grip and label | Luminous piece and printed label; in C09 the label says «Pide ayuda hablando» ("Ask for help by speaking") | It is not a physical button |
| Status signals | 360° ring, pennant with the letter or ✓, floor arc, amber, coral and green colors | — |
| Voice (C09 only) | **Wizard of Oz:** a human operator hears the request and chooses the written response from the `c09-v2` script (`src/apps/operator/OperatorApp.tsx`, D-033) | There is no microphone, speech recognition, LLM or speech synthesis. The simulator has no audio (R11) |

## 5. Not modeled (does not exist in the prototype)

- **Sensors:** lidar, cameras, microphones, ultrasound, people detection.
- **Physical locomotion:** wheels, motors, traction, brakes, suspension.
- **Power and structure:** battery, electronics, wiring, chassis, internal structure, thicknesses.
- **Autonomous voice:** speech recognition, LLM, speech synthesis.
- **Physical touchscreen and speakers.**

**No drawing, model or render in this documentation represents these components as existing.**

The only historical exception is the phase 0 prototype (`tools/robot-proto`). It includes a `sensorBand` band that its own code describes as a generic marker, *«not a claim about the real robot»*, and it is not part of Compañero.

## 6. Documented about the real Incheon robot

Source: [`ROBOT_SPECIFICATION.md`](../../../ROBOT_SPECIFICATION.md) §1–§2. The identifiers refer to [`SOURCE_REGISTER.md`](../../../SOURCE_REGISTER.md).

| Documented fact | Source |
|---|---|
| Guide and patrol robot of Incheon International Airport Corporation (IIAC); deployment in May 2026 | S-02, S-05 |
| 19 units (9 in T1, 10 in T2) | S-03 |
| Voice conversation based on generative AI (LLM); 4 service languages | S-02, S-03 |
| Patrol mode with real-time video to the control center; private 5G network; digital twin | S-02, S-03 |
| **Not published:** manufacturer, model, dimensions, mass, speed, sensors, battery life, drive type, screen | §2 |

Compañero is an **in-house design** (D-024). The Incheon robot is the **functional reference**: functions are taken from it, not its shape, interface or specifications.

## 7. Proposals for a future physical implementation

> **PROPOSALS** by the team, without specification, without component selection and without commitment. **They are not features of the prototype.**

- Replace the distance oracle with real people detection and measure its effect on following.
- Replace the Wizard of Oz with real voice input and evaluate its comprehension with the same C09 script.
- Build a physical platform for tests with participants that keeps the interface and the states documented here.
