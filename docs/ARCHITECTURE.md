# ARCHITECTURE — Simulator architecture

**Version 1.1 · 2026-12-12 · describes the effective version `7976663`** (tag `final-2026-12-11`).

> **Corrections in v1.1 (D6).** An independent review of phase D found errors in v1.0, which are corrected here:
> - inspection does run simulation steps;
> - after a blockage, the robot does resume on its own;
> - arrival braking is 0.5 m/s² (1.0 m/s² is only the cap);
> - the Web Lock makes 9 attempts;
> - replay accepts any schema version;
> - the operator does not export;
> - the C01, C09 and C10 views come from blocks 8–10 and are not exclusive to `7976663`;
> - two transitions were missing from ARQ-OBS-1.
>
> The details are in the D6 matrix of `docs/phases/DOCS_PHASE_D_REPORT.md`; v1.0 remains in the Git history (`8b4ef35`).

This document replaces the v0.1 proposal from Phase 0. That proposal is preserved unchanged in [technical/history/ARCHITECTURE_v0.1.md](technical/history/ARCHITECTURE_v0.1.md).

Everything shown here has been checked against the code with `tools/docs/diagrams/verify-architecture.ts` (§17). The thirteen diagrams are Mermaid, which GitHub renders directly; each one also has its SVG in [technical/diagrams/architecture/](technical/diagrams/architecture/).

> **Scope.** This document covers the software architecture of the prototype. It does not describe the real Incheon robot ([ROBOT_SPECIFICATION.md](../ROBOT_SPECIFICATION.md)) or Terminal T4 ([technical/t4/](technical/t4/README.md)). The simulator's robot has no sensors, wheels, motors or speech recognition: its perception is an oracle of exact distances between centers on the floor plan.

## 1. Changes from the v0.1 proposal

| v0.1 proposal (Phase 0) | Effective implementation in `7976663` |
|---|---|
| Layers `apps` · `scene` · `state` · `sim` · `data` | Kept. Two nuances: `scene` imports a utility from `apps` (§3), and no ESLint configuration enforces the dependency rules; the verifier checks them (§17) |
| Stores `sessionStore`, `simStore`, `uiStore`, `experimentStore` | There is a single store, `useMissionUi`, holding the latest snapshot, the recent events and the camera. The simulation does not live in it: it lives in the passenger tab |
| `sim/clock` with a pausable, seeded `SimClock` | Does not exist. The fixed 0.05 s step is set by `makeStepper()` in the passenger view. The simulation uses no randomness (`meta.seed` is always 0) and cannot be paused |
| `sim/robot/robotFsm.ts` and `locomotion` | The state machine is inside `MissionSim`, with seven states (§6). The kinematics are in `RobotController` (§9) |
| States `approach`, `patrol`, `return`, `error` | Do not exist. The actual states are described in §6 |
| `sim/dialogue`, `data/dialogues`, `i18n` in Spanish and English | Do not exist. The panel texts, in Spanish only, are in `src/apps/shared/kioskCopy.ts`. C09 has a closed script (`src/data/wizard/c09.script.json`) |
| `control-room` (control room) | Does not exist; it is postponed ([TRACEABILITY.md §3](TRACEABILITY.md#3-functions-planned-in-phase-0-that-the-maestro-postpones)) |
| `sim.*`, `participant.*` and `researcher.*` events with a `source` field | The actors are `participant`, `robot`, `moderator`, `operator` and `system`, and the type starts with the actor. The `sim.*` namespace does not exist. In the CSV files, poses carry `origin = sim` (§11) |
| `RobotParams` with `socialDistance` and `screenHeight` | They do not exist as parameters: the actual parameters are in `DEFAULT_MISSION_PARAMS` (§9) |
| ×1/×2 speed and pause from the researcher view | Speed is chosen only in the URL (`?speed=`, from 1 to 16). A session that does not run at ×1 is recorded as `demo`. There is no pause |

## 2. Overall architecture

The application is compiled with `vite build` into static files and has no backend: a local server serves those files (`npm run preview`, or `npm run dev` while developing). Each view opens in its own tab or window, and [src/main.tsx:12](../src/main.tsx#L12) chooses which one to show according to the `?view=` parameter.

Only the passenger tab runs the mission. To ensure a single passenger tab, access is controlled with a Web Lock. The other views receive the state through a local `BroadcastChannel`, without any network. Two views are not part of any session:
- inspection, which builds each state of the catalog by running the real mission (its public actions and 0.05 s steps with [`step`](../src/apps/inspect/stateCatalogue.ts#L32), in `stateCatalogue.ts`). Afterwards, the view does not advance time, does not use the channel and is not a session;
- replay, which reads an exported file.

<!-- ARQ-01 -->
```mermaid
%% ARQ-01 · General architecture · effective version 7976663 (final-2026-12-11). Derived from src/main.tsx and from the views in src/apps.
flowchart TB
  subgraph NAV["Browser · static files from vite build, served locally · no backend, no network and no storage (R11)"]
    direction TB
    URL["src/main.tsx · chooses the view by ?view="]
    subgraph VIS["Views (each in its own tab or window)"]
      direction LR
      PAS["Passenger (no ?view)<br/>PassengerGate → PassengerApp<br/>sole owner of the simulation"]
      INV["?view=researcher<br/>ResearcherApp"]
      OPE["?view=operator<br/>OperatorApp · C09"]
      REP["?view=replay<br/>ReplayApp · C10"]
      INS["?view=inspect<br/>InspectApp · C01"]
      CON["?view=robot-concepts<br/>RobotConceptsApp · D-024"]
    end
    URL --> PAS & INV & OPE & REP & INS & CON
    BC[("BroadcastChannel<br/>airport-hri-lab/v2")]
    LOCK[("Web Lock<br/>airport-hri-lab/passenger-session")]
    PAS -->|"a single passenger tab"| LOCK
    PAS <-->|"publishes the state, applies commands"| BC
    INV <-->|"observes, commands, exports"| BC
    OPE <-->|"C09 commands"| BC
  end
  DATA["src/data · JSON validated with zod<br/>floor plan · A/B and check-in scenarios · check-in · C09 script"]
  SIM["src/sim · pure TypeScript<br/>MissionSim · RobotController · PassengerController<br/>buildGrid() · findPath() · EventLog · SessionReplay"]
  SCN["src/scene · Three.js + React Three Fiber<br/>Terminal · CheckinFurniture · RobotActor · PassengerAvatar"]
  FIL["Files downloaded by the researcher<br/>session JSON · CSV"]
  DATA --> SIM
  PAS -->|"step() · panel actions"| SIM
  INS -->|"catalogue recipes: actions and step()"| SIM
  REP -->|"at(t)"| SIM
  VIS -->|"every view except OperatorApp"| SCN
  INV --> FIL
  FIL -->|"local load"| REP
```

[SVG](technical/diagrams/architecture/ARQ-01-general.svg)

| View | Component | Runs `MissionSim` | Uses the channel | Cases |
|---|---|---|---|---|
| Passenger (no `?view`) | [`PassengerGate`](../src/apps/passenger/PassengerApp.tsx#L279) → `PassengerApp` | yes, it owns the session | emits the state and applies the commands | C02, C06, C07 |
| `?view=researcher` | [`ResearcherApp`](../src/apps/researcher/ResearcherApp.tsx#L55) | no | receives the state, sends commands and exports | C04, C05, C06 |
| `?view=operator` | [`OperatorApp`](../src/apps/operator/OperatorApp.tsx#L24) | no | sends C09 commands | C09 |
| `?view=replay` | [`ReplayApp`](../src/apps/replay/ReplayApp.tsx#L35) | no (uses `SessionReplay`) | no | C10 |
| `?view=inspect` | [`InspectApp`](../src/apps/inspect/InspectApp.tsx#L88) | yes, only to build each state | no | C01, C03 |
| `?view=robot-concepts` | `RobotConceptsApp` | no | no | robot proposals (D-024) |

## 3. Layers and dependencies

The figures on the edges are actual `import` statements between folders of `src/` (`value` = imports code, `type` = `import type`). The verifier recalculates them on every run.

<!-- ARQ-02 -->
```mermaid
%% ARQ-02 · Layers and real dependencies between the folders of src/ (import statements of 7976663; «type» = import type).
%% The edges inside each layer are not drawn. The verification recomputes these figures with tools/docs/diagrams/verify-architecture.ts.
%% ext X_react = react
%% ext X_dom = react-dom
%% ext X_three = three
%% ext X_fiber = @react-three/fiber
%% ext X_drei = @react-three/drei
%% ext X_zustand = zustand
%% ext X_zod = zod
flowchart TB
  main["main.tsx<br/>routed by ?view="]
  apps["src/apps<br/>passenger · researcher · operator · replay · inspect · concepts · shared"]
  scene["src/scene<br/>Terminal · Checkin · Actors · StaticBatch · robot/concepts"]
  state["src/state<br/>missionStore (useMissionUi)"]
  data["src/data<br/>mission.ts + JSON"]
  sim["src/sim<br/>mission · robot · passenger · nav · world · events · export · replay · wizard · build"]
  main -->|"6 value · 0 type"| apps
  apps -->|"17 value · 1 type"| scene
  apps -->|"3 value · 0 type"| state
  apps -->|"6 value · 0 type"| data
  apps -->|"9 value · 18 type"| sim
  scene -->|"2 value · 5 type"| sim
  scene -->|"1 value · 0 type"| apps
  state -->|"0 value · 2 type"| sim
  data -->|"4 value · 0 type"| sim
  X_react(["react"])
  X_dom(["react-dom"])
  X_three(["three"])
  X_fiber(["@react-three/fiber"])
  X_drei(["@react-three/drei"])
  X_zustand(["zustand"])
  X_zod(["zod"])
  main -.->|"1"| X_react
  main -.->|"1"| X_dom
  apps -.->|"6"| X_react
  apps -.->|"5"| X_fiber
  apps -.->|"3"| X_drei
  apps -.->|"1"| X_three
  scene -.->|"5"| X_react
  scene -.->|"2"| X_fiber
  scene -.->|"14"| X_three
  state -.->|"1"| X_zustand
  sim -.->|"4"| X_zod
```

[SVG](technical/diagrams/architecture/ARQ-02-layers.svg)

- **`src/sim` is pure TypeScript.** It depends only on `zod`: it does not import React, Three.js or any other layer. That is why the unit tests and the documentation tools run it in Node.
- **`src/state` imports only types from `sim`.** The store keeps snapshots; it knows nothing about the simulation.
- **`src/data` validates the JSON files with the `sim` schemas** when loading them ([`PLAN`](../src/data/mission.ts#L12)).
- **Documented inversion.** `src/scene/Actors.tsx` imports [`lookKey`](../src/scene/Actors.tsx#L6) and the `RobotLook` type from `src/apps/shared/robotLook.ts`. It is the only dependency from `scene` on `apps`. It is described as is, without correcting it, because `src/` is frozen.

## 4. Information flow

<!-- ARQ-03 -->
```mermaid
%% ARQ-03 · Information flow in a session (7976663). Derived from src/data/mission.ts, src/apps/passenger/PassengerApp.tsx and src/apps/researcher/ResearcherApp.tsx.
flowchart TB
  J["src/data/**/*.json"] -->|"zod parse()"| D["src/data/mission.ts<br/>PLAN · CHECKIN · SCENARIOS · C09_SCRIPT"]
  D --> MS["MissionSim (passenger tab)<br/>buildGrid() ×2 · resolveDestinations() · configIdentity()"]
  KB["Keyboard: W/S, A/D, Q/E, arrows"] -->|"setPassengerInput()"| MS
  BT["Panel buttons"] -->|"runKioskAction()"| MS
  CLK["makeStepper()<br/>real-time accumulator × speed<br/>useFrame and a 100 ms timer"] -->|"step(0.05 s)"| MS
  MS -->|"snapshot() at most once every 100 ms, or forced after an action"| ST["useMissionUi (zustand)"]
  ST --> UI["React: Kiosk · TaskCard · FidsPanel"]
  ST -->|"robotLookFor()"| R3F["R3F: RobotActor · PassengerAvatar · CameraRig"]
  MS -->|"position and heading read every frame"| R3F
  MS -->|"«snapshot» · «events» in 100 ms batches"| BC[("BroadcastChannel")]
  BC --> RV["ResearcherApp"]
  BC --> OV["OperatorApp · C09"]
  RV -->|"«command»"| BC
  OV -->|"«wizard»"| BC
  BC -->|"applyCommand() · applyWizardCommand()"| MS
  MS -->|"exportSession()"| EX["ExportedSession"]
  EX -->|"«export» · «bye»"| RV
  RV -->|"downloadJson() · sessionCsvFiles()"| F["JSON · CSV"]
  F -->|"SessionReplay.at(t)"| RP["ReplayApp"]
```

[SVG](technical/diagrams/architecture/ARQ-03-information-flow.svg)

**Time model** ([`TIME_MODEL`](../src/sim/mission/mission.ts#L99)). The simulation advances in fixed steps of [`DT`](../src/apps/passenger/PassengerApp.tsx#L23) = 0.05 s.

[`makeStepper()`](../src/apps/passenger/PassengerApp.tsx#L70) accumulates real time multiplied by the speed and converts it into steps. It is called from every frame and, as a fallback, from a 100 ms timer, because the browser stops `requestAnimationFrame` in hidden tabs. In this way, simulated time follows real time:
- a gap of more than 1.5 s is recorded as `system.time_gap`;
- of a gap of more than 600 s, only 600 s are simulated, and the rest is marked as capped.

Each event carries three clocks:
- `t_elapsed`: the simulation clock;
- `t_real`: monotonic real time since the session started;
- `t_wall`: system time, informational only.

[`publish()`](../src/apps/passenger/PassengerApp.tsx#L325) sends a snapshot at most every 100 ms, unless one is forced after an action. The 3D scene does not wait for snapshots: it reads the robot and passenger poses on every frame.

## 5. Communication between windows

<!-- ARQ-04 -->
```mermaid
%% ARQ-04 · Communication between windows (7976663). Derived from src/apps/shared/channel.ts, src/apps/shared/session.ts and the views.
%% The nine ChannelMsg message kinds go between «». There is no network: BroadcastChannel only joins tabs of the same origin and profile.
sequenceDiagram
  autonumber
  participant P as Passenger · PassengerApp
  participant L as Web Lock
  participant C as BroadcastChannel airport-hri-lab/v2
  participant I as Researcher · ResearcherApp
  participant O as Operator · OperatorApp
  P->>L: navigator.locks.request(passenger-session, ifAvailable)
  alt lock granted
    L-->>P: creates MissionSim with a new sessionId
  else busy after 9 attempts (8 retries every 250 ms)
    L-->>P: BusyNotice · this tab neither simulates nor emits
  end
  P->>C: «events» with the whole log and «snapshot»
  I->>C: «hello» (OperatorApp too, when it opens)
  C->>P: «hello»
  P->>C: «events» with the whole log and «snapshot»
  loop while the session lives
    P->>C: «snapshot» (sessionId, snap, sentAt) at most once every 100 ms, or forced after an action
    P->>C: «events» in 100 ms batches
  end
  Note over C,O: bindingReducer() binds each view to ONE session<br/>and switches if it sends «bye» or is silent for more than STALE_MS = 3000 ms
  I->>C: «command» (cmd help, abandon, reset or export · sessionId · attempt)
  C->>P: «command»
  P->>P: applyCommand() checks session and attempt
  P->>C: «command_result» (applied or rejected with a reason)
  opt cmd export
    P->>C: «export» with exportSession()
    C->>I: «export» → downloads the JSON or a CSV
  end
  O->>C: «wizard» (op, sessionId, attempt, turn, commandId)
  C->>P: «wizard» (only one C09 session handles it)
  P->>P: applyWizardCommand() checks session, repeated id, attempt and turn
  P->>C: «wizard_result» (applied or rejected with a reason)
  P->>C: «bye» on pagehide (close or reload) with exportSession()
  C->>I: «bye» → the session is archived and can be downloaded
```

[SVG](technical/diagrams/architecture/ARQ-04-windows.svg)

The messages are defined in [`ChannelMsg`](../src/apps/shared/channel.ts#L6) and travel over the [`CHANNEL_NAME`](../src/apps/shared/channel.ts#L18) channel. The passenger tab is protected by the [`PASSENGER_LOCK`](../src/apps/shared/channel.ts#L19) lock.

| Message | Sent by | Handled by | Content |
|---|---|---|---|
| `hello` | researcher, operator | passenger | requests the full log and a snapshot |
| `snapshot` | passenger | researcher, operator | `sessionId`, `Snapshot`, `sentAt` |
| `events` | passenger | researcher, operator | batch of events (no duplicates, by `seq`) |
| `bye` | passenger, on close or reload | researcher, operator | full `ExportedSession` |
| `command` | researcher | passenger, [`applyCommand()`](../src/apps/shared/session.ts#L32) | `help`, `abandon`, `reset` or `export`, with session and attempt |
| `command_result` | passenger | researcher | `applied` or `rejected` with the reason |
| `export` | passenger | researcher | `ExportedSession` |
| `wizard` | operator | passenger, [`applyWizardCommand()`](../src/apps/shared/session.ts#L51) | C09 operation, with session, attempt, turn and command identifier |
| `wizard_result` | passenger | operator | `applied` or `rejected` with the reason |

Each control view binds to a single session through [`bindingReducer()`](../src/apps/shared/session.ts#L15). The view switches session when the bound one sends `bye` or has been silent for more than [`STALE_MS`](../src/apps/shared/session.ts#L10) (3000 ms). A command is applied only to its own session and to the attempt that was visible when it was pressed. Rejected commands are recorded as moderator or operator data, never as participant data.

## 6. Robot state machine

The states are in [`ROBOT_STATES`](../src/sim/mission/mission.ts#L31). The edges have been **observed by running the real mission**, pressing only the buttons the panel offers (§17), and they match those of the diagram.

**Transition types** ("Type" column of the tables):
- **interface:** produced by an action available in the application: a button on the panel or on the task card, a moderator command from the researcher view, or a C09 operator command;
- **automatic:** performed by the engine on its own within `step()`, without anyone acting;
- **API only:** `MissionSim` accepts it if called directly, but no view offers it (ARQ-OBS-1, §7).

<!-- ARQ-05 -->
```mermaid
%% ARQ-05 · Robot state machine (MissionSim, ROBOT_STATES). Edges observed by running the real mission with the buttons
%% of the panel (tools/docs/diagrams/explore-mission.ts) and checked against this file by verify-architecture.ts.
%% «automatic» = done by the engine in step(), without anyone's action; the rest, an action of the interface (panel, moderator or operator).
stateDiagram-v2
  direction TB
  [*] --> idle : MissionSim() · system.session_created
  idle --> interact : openDestinations() «Pedir ayuda» (Ask for help) · C09 wizardRespond()
  interact --> guide : requestGuide() «Guíame» (Guide me) · robot.guide_started
  guide --> paused : stopRobot() «Detener» (Stop)
  paused --> guide : resumeRobot() «Reanudar» (Resume) · requestGuide() after «Cambiar destino» (Change destination)
  guide --> waiting_passenger : automatic · step() · robot.follow_lost
  waiting_passenger --> guide : resumeRobot() «Reanudar» · robot.follow_resumed · requestGuide() after «Cambiar destino»
  guide --> blocked : automatic · step() · robot.blocked
  blocked --> guide : automatic · step() · robot.unblocked
  blocked --> paused : stopRobot() «Detener» · robot.unblocked
  guide --> arrived : automatic · step() · robot.arrived
  arrived --> guide : requestGuide() after «Elegir otro mostrador» (Choose another counter)
  note right of waiting_passenger : Adaptive following only. «Reanudar» appears after robot.follow_recovered (3 m for 1 s)
  note right of blocked : Collisions on only. It resumes by itself when the way is clear. No replanning
  note left of idle : resetAttempt() returns any state to idle without robot.state_changed
```

[SVG](technical/diagrams/architecture/ARQ-05-robot-fsm.svg)

| Transition | Produced by | Type | Condition |
|---|---|---|---|
| `idle` → `interact` | [`openDestinations()`](../src/sim/mission/mission.ts#L242) | interface (in C09, API only) | attempt open and passenger within 4 m |
| `idle` → `interact` | [`wizardRespond()`](../src/sim/mission/mission.ts#L406) (C09) | interface (operator) | attempt open, turn closed and classified, and no previous «Guíame» ("Guide me") in the attempt |
| `interact`, `paused`, `waiting_passenger`, `arrived` → `guide` | [`requestGuide()`](../src/sim/mission/mission.ts#L259) | interface | attempt open, passenger within 4 m, `confirm` screen with a destination, and an A* route found |
| `paused` → `guide` | [`resumeRobot()`](../src/sim/mission/mission.ts#L293) | interface | manual pause |
| `waiting_passenger` → `guide` | `resumeRobot()` | interface | only after `robot.follow_recovered` |
| `guide`, `blocked` → `paused` | [`stopRobot()`](../src/sim/mission/mission.ts#L284) | interface | «Detener» ("Stop"); if the robot was blocked, it records `robot.unblocked` with reason `manual_pause` |
| `guide` → `waiting_passenger` | [`updateFollowing()`](../src/sim/mission/mission.ts#L511) within `step()` | automatic | adaptive following; separation greater than 6 m for 2 s |
| `guide` → `blocked` | [`updateCollisionAfterStep()`](../src/sim/mission/mission.ts#L545) within `step()` | automatic | collisions on and movement rejected by `canMove` |
| `blocked` → `guide` | `updateCollisionAfterStep()` within `step()` | **automatic** | the path is clear again, with a hysteresis of 0.2 m: the robot **resumes on its own** (`robot.unblocked`, reason `passenger_clear`) |
| `guide` → `arrived` | [`step()`](../src/sim/mission/mission.ts#L485) | automatic | `RobotController` reaches the last point of the route (`robot.arrived`) |
| any → `idle` | [`resetAttempt()`](../src/sim/mission/mission.ts#L335) | interface (moderator) | reset, by direct assignment and without `robot.state_changed` |

**What does not exist:**
- automatic exit from `arrived`;
- automatic resumption after a **distance wait**: after `robot.follow_recovered`, «Reanudar» ("Resume") must be pressed. In contrast, after a **blockage** the robot does resume on its own when the path is clear;
- replanning in response to a blockage: the robot waits and follows the same route;
- patrol, return or error states.

Closing the attempt does not stop the robot: if it was guiding, it continues until it arrives.

## 7. Passenger panel

The screens are in [`KIOSK_SCREENS`](../src/sim/mission/mission.ts#L28). What the participant sees is decided by [`kioskModel()`](../src/apps/shared/kioskModel.ts#L16), which applies this precedence ([`success`](../src/apps/shared/kioskModel.ts#L28)):
1. attempt closed with success;
2. attempt not open (standby);
3. passenger more than 4 m from the robot (out of range);
4. the mission screen.

The buttons only execute [`runKioskAction()`](../src/apps/shared/kioskModel.ts#L70).

<!-- ARQ-06 -->
```mermaid
%% ARQ-06 · Screens of the passenger panel (MissionSim, KIOSK_SCREENS) with the buttons that kioskModel shows.
%% Edges observed with the real buttons of the panel and the commands of the C09 operator; checked by verify-architecture.ts.
%% «automatic» = done by the engine in step(); route, screen_choice, clarification, information and redirect = C09 response kind.
stateDiagram-v2
  direction TB
  [*] --> welcome
  welcome --> choose : openDestinations() «Pedir ayuda» (Ask for help)
  choose --> confirm : selectDestination()
  confirm --> choose : openDestinations() «Cambiar» (Change)
  confirm --> guiding : requestGuide() «Guíame» (Guide me)
  guiding --> paused : stopRobot() «Detener» (Stop)
  paused --> guiding : resumeRobot() «Reanudar» (Resume)
  paused --> choose : openDestinations() «Cambiar destino» (Change destination)
  guiding --> follow_wait : automatic · step() · robot.follow_lost
  follow_wait --> guiding : resumeRobot() «Reanudar» · robot.follow_resumed
  follow_wait --> choose : openDestinations() «Cambiar destino»
  guiding --> arrived : automatic · step() · robot.arrived
  arrived --> choose : openDestinations() «Elegir otro mostrador» (Choose another counter)
  welcome --> confirm : C09 wizardRespond() route
  welcome --> wizard_reply : C09 wizardRespond() clarification, information or redirect
  welcome --> choose : C09 wizardRespond() screen_choice
  choose --> confirm : C09 wizardRespond() route
  choose --> wizard_reply : C09 wizardRespond() clarification, information or redirect
  confirm --> choose : C09 wizardRespond() screen_choice
  confirm --> wizard_reply : C09 wizardRespond() clarification, information or redirect
  wizard_reply --> confirm : C09 wizardRespond() route
  wizard_reply --> choose : C09 wizardRespond() screen_choice
  note right of welcome : In C09 the welcome screen has no button. resetAttempt() returns to welcome without robot.screen_changed
  note right of guiding : Panel view (kioskModel) by precedence success, standby, out_of_range (more than 4 m), screen
```

[SVG](technical/diagrams/architecture/ARQ-06-panel-fsm.svg)

| Screen | Buttons (action) |
|---|---|
| `welcome` | «Pedir ayuda» ("Ask for help") (`openDestinations`). In C09 there is no button: the request is oral |
| `choose` | one button per destination (`selectDestination`) |
| `confirm` | «Guíame» (`requestGuide`) · «Cambiar» ("Change") (`openDestinations`) |
| `guiding` | «Detener» (`stopRobot`). If the robot is blocked, the screen reads «Hay alguien delante…» ("Someone is in front…") |
| `paused` | «Reanudar» (`resumeRobot`) · «Cambiar destino» ("Change destination") (`openDestinations`) |
| `follow_wait` | «Cambiar destino»; «Reanudar» only once the distance has been recovered |
| `arrived` | «Elegir otro mostrador» ("Choose another counter") (`openDestinations`) |
| `wizard_reply` | none: shows the text of the operator's response (C09) |

**ARQ-OBS-1 · Transitions that the API accepts but the interface does not.** They are obtained by comparing, **configuration by configuration**, the transitions that `MissionSim` accepts with direct calls (`api` mode of the explorer, §17) with those produced by pressing only what the interface shows (`ui` mode). The configurations in which each one was observed are in `validation/architecture-verification.json`.

| Transition | Method | Condition in the code | Why not from the interface? |
|---|---|---|---|
| `choose` → `guiding` | `resumeRobot()` | robot paused, or waiting with the distance recovered, with the panel on `choose` | the `choose` screen does not offer «Reanudar» |
| `confirm` → `guiding` | `resumeRobot()` | the same, with the panel on `confirm` | the `confirm` screen only offers «Guíame» and «Cambiar» |
| `welcome` → `choose` (C09) | `openDestinations()` | C09 session with the panel on `welcome`: `openDestinations()` does not check the control mode | in C09 the welcome screen does not show «Pedir ayuda»: the request is oral |
| `idle` → `interact` (C09) | `openDestinations()` | the same call, with the robot in `idle` | idem |

They are documented as is and not corrected, because `src/` is frozen. Neither the participant nor the operator can produce these transitions. Only code that called `MissionSim` directly could do so, and no view does.

## 8. A* navigation and environment representation

<!-- ARQ-07 -->
```mermaid
%% ARQ-07 · Representation of the environment and A* navigation (src/sim/nav/grid.ts, src/sim/nav/astar.ts, src/sim/world/checkin.ts).
%% The grids are built once, in the MissionSim constructor; the path is computed only in requestGuide().
flowchart TB
  P["Floor plan src/data/floorplans/t4-p2-checkin.json<br/>144 × 80 m · 32 elements · cell 0.25 m"]
  Q{"does the scenario declare checkinId?"}
  P --> Q
  Q -->|"yes · check-in"| PF["planWithFurniture()<br/>belts and kiosks become obstacles"]
  Q -->|"no · A/B mission"| G
  PF --> G["buildGrid() · 576 × 320 cells<br/>a cell is blocked outside the footprint of the sector<br/>or with its center closer than inflation to an obstacle"]
  G --> GR["Robot grid · inflation 0.602 m<br/>footprint 0.275 + clearance 0.15 + half diagonal 0.177"]
  G --> GP["Passenger grid · inflation 0.427 m<br/>footprint 0.25 + clearance 0 + half diagonal 0.177"]
  GR --> RQ["requestGuide() with the screen in confirm"]
  RQ --> FP["findPath() from the position of the robot<br/>to robotStop of the wait zone of the destination"]
  FP --> AS["findPathCells() · 8-neighbor A*<br/>cost 1 or √2 · octile heuristic<br/>no corner cutting · ties broken by cell index"]
  AS -->|"path of cells"| SM["smoothPath() with lineOfSight()<br/>only segments with full visibility: they keep the clearance"]
  SM --> EP["exact endpoints: position of the robot and robotStop"]
  EP --> RC["RobotController.setPath()<br/>robot.guide_started"]
  AS -->|"no path"| NR["robot.no_route · the screen stays in confirm"]
  GP --> PC["PassengerController.step()<br/>moves if the target cell is free<br/>or slides along one axis"]
```

[SVG](technical/diagrams/architecture/ARQ-07-navigation.svg)

- [`buildGrid()`](../src/sim/nav/grid.ts#L26) is called twice, in the `MissionSim` constructor: one grid for the robot and another for the passenger.
  - A free cell guarantees the clearance at every one of its points, not only at its center: it is inflated by the footprint plus the clearance plus half the cell diagonal.
  - In the check-in scenario, the queue belts and the kiosks are obstacles in both grids.
- [`findPathCells()`](../src/sim/nav/astar.ts#L13) is deterministic: at equal cost, it breaks ties by cell index ([`less`](../src/sim/nav/astar.ts#L124)).
  - [`smoothPath()`](../src/sim/nav/astar.ts#L76) only joins points with full visibility ([`lineOfSight()`](../src/sim/nav/astar.ts#L56)), so it preserves the clearance.
  - [`findPath()`](../src/sim/nav/astar.ts#L88) ends the route at the exact origin and destination.
- **What does not exist:** planning outside `requestGuide()`, replanning, dynamic obstacles in the grid, and other agents or crowds. The passenger only blocks the robot through `canMove`, with collisions on.
- Data and routes of the two scenarios: [technical/t4/NAVIGATION.md](technical/t4/NAVIGATION.md).

## 9. Kinematics and adaptive following

<!-- ARQ-08 -->
```mermaid
%% ARQ-08 · Simulation step, robot kinematics and adaptive following (src/sim/mission/mission.ts, src/sim/robot/robotController.ts).
%% Default values of DEFAULT_MISSION_PARAMS; all of them are simulation assumptions (D-005, D-018, D-031).
flowchart TB
  subgraph STEP["MissionSim.step(0.05 s) · fixed order of each step"]
    direction TB
    S1["1 · PassengerController.step()<br/>1.4 m/s · turn 1.6 rad/s"] --> S2["2 · updateFollowing()<br/>adaptive following only"]
    S2 --> S3["3 · RobotController.step()"] --> S4["4 · updateCollisionAfterStep()<br/>collisions on only"]
    S4 --> S5["5 · arrival: arrived · robot.arrived<br/>the robot turns towards the wait zone"] --> S6["6 · updateZones()<br/>wait zones, dwell, closing of the attempt"]
    S6 --> S7["7 · samplePose() every 200 ms"]
  end
  subgraph KIN["RobotController.step() · kinematic model, without dynamics or wheels"]
    direction TB
    K1["turns towards the next waypoint · at most π/2 rad/s"]
    K2["target speed = minimum of 1.0 m/s × turnFactor and brake<br/>turnFactor = cos(min(abs(err), π/2)), never less than 0.2<br/>brake = square root of 2 × 0.5 × (remaining distance − 0.1)"]
    K3["accelerates at 0.5 m/s² · on arrival it brakes with the brake profile: 0.5 m/s²<br/>the speed drops by at most 1.0 m/s in each second (1.0 m/s²):<br/>a cap reached when stopping (pause or wait) or in a sharp turn"]
    K4["canMove() before each displacement, collisions on only:<br/>it does not come closer to the passenger than 0.825 m<br/>or than 1.025 m if it is already blocked<br/>if the move is refused, the speed becomes 0 in that step"]
    K5["moves in a straight line towards the waypoint<br/>arrives on reaching the last one, or within 0.2 m below 0.05 m/s"]
    K1 --> K2 --> K3 --> K4 --> K5
  end
  subgraph FOL["updateFollowing() · ?following=adaptive"]
    direction TB
    F1["guide: separation greater than 6 m for 2 s<br/>→ waiting_passenger · robot.follow_lost"]
    F2["waiting_passenger: 3 m or less for 1 s<br/>→ robot.follow_recovered · «Reanudar» (Resume) appears"]
    F3["moves beyond 3 m again<br/>→ robot.follow_recovery_revoked"]
    F4["resuming is always manual: resumeRobot()"]
    F1 --> F2 --> F4
    F2 --> F3 --> F2
  end
  S2 -.-> FOL
  S3 -.-> KIN
```

[SVG](technical/diagrams/architecture/ARQ-08-kinematics-following.svg)

The parameters are in [`DEFAULT_MISSION_PARAMS`](../src/sim/mission/mission.ts#L65), [`DEFAULT_ROBOT_MOTION`](../src/sim/robot/robotController.ts#L10), [`DEFAULT_PASSENGER`](../src/sim/passenger/passengerController.ts#L10) and [`DEFAULT_NAV_PARAMS`](../src/sim/nav/grid.ts#L7). All of them are **simulation assumptions** (D-005, D-018, D-031); none is a specification of the real robot.

The model is kinematic ([`RobotController.step()`](../src/sim/robot/robotController.ts#L43)):
- it advances in a straight line toward the next point of the route while turning;
- it reduces speed in sharp turns;
- it brakes to arrive following the profile `brake = √(2 · 0,5 · d)`, that is, at **0.5 m/s²**;
- speed decreases **by at most 1.0 m/s²** (`2 × accel`). That cap is reached when stopping with «Detener» or when waiting for the passenger, and when a sharp turn abruptly lowers the target speed;
- with collisions on, if `canMove` rejects the movement, the speed drops to 0 in that step.

It does not model mass, wheels or friction. Speed does not adapt to the passenger's distance. Adaptive following only stops the robot and leaves it waiting, and resumption is always manual.

## 10. Lifecycle of the experimental session

<!-- ARQ-09 -->
```mermaid
%% ARQ-09 · Life cycle of the experimental session and of each attempt (PassengerApp.tsx, mission.ts, session.ts).
%% States of the attempt: AttemptStatus not_started · open · closed. Edges observed and checked by verify-architecture.ts.
%% «automatic» = the engine closes the attempt in step(); the rest, actions of the interface (task card, moderator).
stateDiagram-v2
  direction TB
  state "PassengerGate" as gate
  state "Second-window notice" as busy
  state "Invalid C09 configuration" as cfgerr
  [*] --> gate
  gate --> cfgerr : mode=wizard outside A/B, T-A, fixed guiding and collisions off
  gate --> busy : Web Lock busy
  gate --> not_started : Web Lock granted · MissionSim() · system.session_created
  not_started --> open : acceptTask() «Empezar» (Start) · participant.task_accepted
  open --> closed : automatic · step() · success_independent or success_assisted · system.attempt_closed
  open --> closed : abandon() «Marcar abandono» (Mark abandonment) · resetAttempt() with the attempt open · abandoned · moderator.abandon_marked · system.attempt_closed
  closed --> not_started : resetAttempt() «Reiniciar intento» (Restart attempt) · moderator.attempt_reset
  not_started --> not_started : resetAttempt() · moderator.attempt_reset
  note right of open : Success if the passenger remains 3 s in the zone of the task and the last «Guíame» (Guide me) asked for that destination. success_assisted if there was markHelp()
  note right of closed : Closing does not stop the robot. Each restart creates the next attempt in not_started and keeps the log
  note left of gate : In any state, pagehide sends «bye» with exportSession() and «export» delivers it on demand
```

[SVG](technical/diagrams/architecture/ARQ-09-session-lifecycle.svg)

**Before the session is created.** [`PassengerGate`](../src/apps/passenger/PassengerApp.tsx#L279) performs two checks:
- that there is a single passenger tab, with the Web Lock;
- in C09, that the configuration is the approved one: A/B mission, task T-A, fixed guiding and collisions off ([`wizardProblemOf()`](../src/apps/passenger/PassengerApp.tsx#L51) and [`wizardConfigProblem()`](../src/sim/mission/mission.ts#L712)).

**When the session is created.** The session records `system.session_created` with `meta`, which includes:
- `build`: the compiled commit and the state of the tree, injected by `vite.config.ts` as `__HRI_BUILD__`;
- `config`: the hashes of the effective configuration, computed with [`configIdentity()`](../src/sim/mission/mission.ts#L686);
- `conditions`, `input` and `automatedTest`.

**During the attempt.**
- [`acceptTask()`](../src/sim/mission/mission.ts#L231) opens the attempt.
- Success is decided by [`updateZones()`](../src/sim/mission/mission.ts#L558): the passenger must stay 3 s in the task zone, and the last «Guíame» must have requested that destination (D-019).
- [`close()`](../src/sim/mission/mission.ts#L585) records `system.attempt_closed` with both clocks.
- [`markHelp()`](../src/sim/mission/mission.ts#L322) turns the success into `success_assisted`.
- [`abandon()`](../src/sim/mission/mission.ts#L328) and a reset with the attempt open close it as `abandoned`.

**When the tab is closed.** The session is delivered to the researcher with `bye` ([`pagehide`](../src/apps/passenger/PassengerApp.tsx#L368)).

## 11. Event log, metrics and JSON export

<!-- ARQ-10 -->
```mermaid
%% ARQ-10 · Event log, metrics and export (src/sim/events/eventLog.ts, mission.ts, summary.ts, src/sim/export/csv.ts).
%% Counts of event types per actor computed from the code by verify-architecture.ts.
flowchart LR
  subgraph ACT["Actor = prefix of the event type"]
    direction TB
    PA["participant · 13 types"]
    RO["robot · 14 types"]
    MO["moderator · 4 types"]
    OP["operator · 9 types"]
    SY["system · 8 types"]
  end
  PA & RO & MO & OP & SY --> LOG["EventLog.push()<br/>rejects a type that does not start with its actor<br/>seq · attempt · t_elapsed · t_real · t_wall · actor · type · data"]
  POSE["samplePose() every 200 ms (5 Hz)<br/>attempt · robot x, y, h · passenger x, y, h"]
  LOG --> EX["exportSession()<br/>airport-hri-lab/session@0.3<br/>schema · meta · params · robotHome · attempts · events · poses · exportedAt"]
  POSE --> EX
  EX --> JS["Session JSON<br/>downloadJson()"]
  EX --> SUM["summarize()<br/>per-attempt metrics recomputed from the events:<br/>time on task with both clocks, errors, help marks,<br/>waits, blockings and C09 metrics"]
  EX --> CSV["sessionCsvFiles()"]
  SUM --> CSV
  CSV --> C1["_eventos.csv · origin = actor"]
  CSV --> C2["_poses.csv · origin = sim"]
  CSV --> C3["_intentos.csv · origin = derived"]
  CSV --> C4["_turnos.csv · origin = operator · C09 only"]
```

[SVG](technical/diagrams/architecture/ARQ-10-events-export.svg)

**Event log.** [`EventLog.push()`](../src/sim/events/eventLog.ts#L30) rejects a type that does not start with its actor, so every data item declares its origin. `participant.*` events are recorded only in response to a participant action. Moderator, operator and system actions carry their own actor.

**Export.** [`exportSession()`](../src/sim/mission/mission.ts#L629) produces the session JSON. From it come:
- [`summarize()`](../src/sim/mission/summary.ts#L33), which recalculates the metrics solely from the events (R4);
- [`sessionCsvFiles()`](../src/sim/export/csv.ts#L148), which generates the CSV files.

**Separation between simulation data and participant data.** In the CSV files, the `origin` column separates:
- the poses, internal to the simulation (`sim`);
- the derived metrics (`derived`);
- the operator turns (`operator`);
- the events, according to their actor.

The complete schema is in [DATA_DICTIONARY.md](DATA_DICTIONARY.md#19-event-types-and-their-data).

## 12. C09 "Wizard of Oz" sequence

<!-- ARQ-11 -->
```mermaid
%% ARQ-11 · Sequence of a C09 «Wizard of Oz» turn (block 9, D-033). Derived from OperatorApp.tsx, session.ts, mission.ts and PassengerApp.tsx.
%% There is no speech recognition, language model or external service: a person listens to the request in the room.
sequenceDiagram
  autonumber
  actor Pa as Participant
  actor Op as Human operator
  participant OV as OperatorApp
  participant CH as BroadcastChannel
  participant SIM as MissionSim · passenger tab
  participant PV as Passenger panel
  Pa->>Op: spoken request in the room
  Op->>OV: marks the start of the turn
  OV->>CH: «wizard» op=turn_start
  CH->>SIM: applyWizardCommand() → wizardTurnStart() · operator.turn_started
  Op->>OV: marks the end of the turn
  OV->>CH: «wizard» op=turn_end
  CH->>SIM: wizardTurnEnd() · operator.turn_ended
  Op->>OV: transcribes what was heard and chooses a category (clear_A, clear_B, ambiguous, out_of_catalogue, off_task)
  OV->>CH: «wizard» op=transcribe and op=classify
  CH->>SIM: wizardTranscribe() · operator.request_transcribed · wizardClassify() · operator.request_classified
  Op->>OV: chooses a response from script c09-v2 (departing from the expected one takes a second click)
  OV->>CH: «wizard» op=respond
  CH->>SIM: wizardRespond() · operator.response_selected, and operator.error if it departs from the script
  SIM-->>OV: «wizard_result» applied or rejected, through the channel
  SIM->>PV: snapshot() with the confirm, choose or wizard_reply screen
  PV->>SIM: confirmResponsePresented() after painting it · robot.response_presented
  alt route response
    Pa->>PV: presses «Guíame» (Guide me) · guiding is still the participant's action
    PV->>SIM: requestGuide() · participant.guide_requested
  end
  Note over SIM: after «Guíame», wizardRespond() is rejected (guidance_already_requested)
  Op->>OV: notes of the turn (op=note) · operator.note
  Op->>OV: with the attempt closed, final explanation
  OV->>CH: «wizard» op=debrief
  CH->>SIM: wizardDebrief() · operator.debrief_shown
```

[SVG](technical/diagrams/architecture/ARQ-11-c09-sequence.svg)

**How the turn works.** The channel is "oral request, written response" ([`WIZARD_CHANNEL`](../src/sim/wizard/script.ts#L7)). A person listens to the participant in the room; **there is no speech recognition, language model or external service**.
- The turn marks are set by hand by the operator and recorded as such (`boundary: manual`).
- The operator can only present responses from the script. [`expectedResponse()`](../src/sim/wizard/script.ts#L48) indicates the expected one; any other is presented anyway, but it is recorded as `operator.error` (`script_deviation`).
- «Guíame» is still a participant action.

**Presentation confirmation.** [`confirmResponsePresented()`](../src/sim/mission/mission.ts#L447) only confirms that the response is rendered on the passenger's HTML panel ([`confirming`](../src/apps/passenger/PassengerApp.tsx#L395)). It does not confirm that the participant read it.

**Per-turn metrics.** The decision and presentation latencies are computed with the real clock.

## 13. Replay of C10 sessions

<!-- ARQ-12 -->
```mermaid
%% ARQ-12 · Replay of C10 sessions (block 10, D-034). Derived from src/sim/replay/replay.ts and src/apps/replay/ReplayApp.tsx.
%% It is not a simulation: MissionSim is not run again; only the exported file is read.
flowchart TB
  F["Exported file<br/>schema airport-hri-lab/session@…"] --> LD["ReplayApp · load()<br/>requires schema to start with airport-hri-lab/session@<br/>and a known scenario"]
  LD --> SR["SessionReplay()<br/>compares floor plan, scenario, check-in and C09 script by hash<br/>a different hash with the same identifier → file rejected"]
  SR --> CP["compat<br/>faithful texts only for 0.3.0-b8 and 0.4.0-b9 with the verified configuration<br/>attempt of each pose recorded, or reconstructed from the resets"]
  SR --> MK["marks · labeled events: Empezar (Start), Guíame (Guide me), Robot en destino (Robot at destination)…"]
  CT["Controls: Reproducir (Play) or Pausa (Pause) · speed ×0.5 ×1 ×2 ×4<br/>previous or next mark · time slider"] --> AT
  MK --> CT
  SR --> AT["at(t)"]
  AT --> FO["folds the events with t_elapsed up to t<br/>attempt · robot state · screen · C09 state"]
  AT --> IP["exact poses at each sample, interpolated between two samples<br/>of the same attempt and held after the last one"]
  FO & IP --> FR["ReplayFrame<br/>snapshot + fidelity of each datum:<br/>exact · interpolated · held · estimated · missing"]
  FR --> UI["useMissionUi.setSnap() → Kiosk · TaskCard · RobotActor · MiniMap"]
  NO["Not reconstructed: planned path, dwell and following timers,<br/>camera of the participant · remaining distance estimated in a straight line"] -.- FR
```

[SVG](technical/diagrams/architecture/ARQ-12-c10-replay.svg)

**Which files it accepts.** `load()` only requires that `schema` start with `airport-hri-lab/session@` and that the scenario be known; it does not restrict the version. The existing versions are 0.1 and 0.2, and for 0.1 the attempt of each pose is reconstructed.

**How it reconstructs.** [`SessionReplay`](../src/sim/replay/replay.ts#L61) does not re-run the simulation. For any instant, [`at()`](../src/sim/replay/replay.ts#L128) folds the events and poses of the file and declares the fidelity of each data item.

**When it rejects a file.** If a hash in the file does not match that of this version even though the identifier is the same, the file is rejected.

**Faithful texts.** The panel texts are faithful only for the versions in [`FAITHFUL_TEXT_VERSIONS`](../src/sim/replay/replay.ts#L44) and with the verified configuration.

## 14. Mapping of cases C01–C10

<!-- ARQ-13 -->
```mermaid
%% ARQ-13 · Correspondence of cases C01–C10 with the implementation of 7976663 (status at closure in docs/TRACEABILITY.md §5).
%% «not in 8a91a40, since block N»: the view does not exist in 8a91a40 (the version the academic report describes) and was added in block N,
%% before the final version 7976663 (checked with git by verify-architecture.ts).
flowchart LR
  subgraph CASES["Cases of Part 2"]
    direction TB
    C01["C01 · Heuristic evaluation"]
    C02["C02 · Cognitive walkthrough"]
    C03["C03 · Standards inspection"]
    C04["C04 · Interview"]
    C05["C05 · SUS questionnaires"]
    C06["C06 · Performance"]
    C07["C07 · Think-aloud"]
    C08["C08 · Co-discovery"]
    C09["C09 · Wizard of Oz"]
    C10["C10 · Retrospective test"]
  end
  subgraph IMPL["Implementation"]
    direction TB
    INS["InspectApp + stateCatalogue<br/>32 states · ?view=inspect"]
    KIO["Passenger panel · kioskModel<br/>«Pedir ayuda» (Ask for help), choose, confirm, «Guíame» (Guide me)"]
    ACC["Keyboard, focus, role=status<br/>single-key shortcuts that can be turned off"]
    RES["ResearcherApp<br/>session, participant, conditions, export"]
    MET["summarize() · per-attempt metrics<br/>time, errors, help marks, outcome"]
    OPE["OperatorApp + script c09-v2<br/>?view=operator"]
    REP["ReplayApp + SessionReplay<br/>?view=replay"]
    FUE["Outside the simulator<br/>questionnaires, interview, conversation"]
  end
  C01 -->|"Implemented · not in 8a91a40, since block 8"| INS
  C02 -->|"Implemented"| KIO
  C03 -->|"Implemented · bounded accessibility review"| ACC
  C04 -->|"Outside the simulator · provides the log"| RES
  C05 -->|"Outside the simulator · identifiers to link it"| RES
  C06 -->|"Implemented"| MET
  C06 -->|"latencies and mistakes of the operator"| OPE
  C07 -->|"Partial · no touch condition and no time-stamped notes"| KIO
  C08 -->|"No specific functions for pairs"| FUE
  C09 -->|"Implemented · not in 8a91a40, since block 9"| OPE
  C10 -->|"Implemented · not in 8a91a40, since block 10"| REP
  C04 & C05 -.-> FUE
```

[SVG](technical/diagrams/architecture/ARQ-13-cases.svg)

The status of each case is the one in [TRACEABILITY.md §5 "Status at closure"](TRACEABILITY.md#5-status-at-closure-block-10-2026-12-11).

**Version distinction.** The academic report describes `8a91a40`, a version that only has the passenger and researcher views (F.2: the report contains no screenshots of the simulator; it was written on 2026-12-03, before blocks 6–10). Inspection (C01), the operator (C09) and replay (C10) **do not exist in `8a91a40`**: they were added in blocks 8, 9 and 10 (`c3346df`, `58df637`, `16f146e`) and are in the final version `7976663`. The verifier checks both things with Git: that the view is not in `git show 8a91a40:src/main.tsx`, and the block of the commit that added its component.

## 15. What does not exist in the code

**Perception, voice and environment:**
- sensors of any kind, mapping or localization (SLAM), and odometry;
- automatic speech recognition, speech synthesis and language models;
- other agents, crowds or moving extras.

**Simulation:**
- physics, dynamics, wheels or motors;
- randomness (only the session and command identifiers use `crypto.randomUUID`);
- route replanning;
- distance-based speed modulation;
- patrol mode.

**Application:**
- network, server and persistent storage;
- control room;
- a second language: the JSON files include English texts, but the interface only uses the Spanish ones;
- `sim.*` events.

## 16. Conventions that are kept

**Floor-plan axes.** The floor plan uses x toward the east and y toward the south, with the origin at the northwest corner of the sector and 1 unit = 1 m. In the Three.js scene, with Y up, `x → x` and `y_plan → z` are applied. The navigation grid and the minimap use floor-plan coordinates.

**Check-in configuration (D-028).** `src/data/checkin/t4-p2.checkin.json` is resolved with `resolveCheckin()` in `src/sim/world/checkin.ts`, which obtains:
- the numbered desks of the islands;
- the blocks with their queue zone;
- the fictitious flights;
- the rows of the board.

Destinations can be of three kinds: `counter`, `flight` and `desk`. The same configuration feeds the boarding pass, the flight board (3D and HTML), the signage (`src/scene/Checkin.tsx`), the robot screens (`src/apps/shared/robotLook.ts`) and the navigation destination.

## 17. Verification

```bash
node --no-warnings tools/docs/diagrams/embed-architecture.ts       # copies each ARQ-xx.mmd into its block of this document
node --no-warnings tools/docs/diagrams/render-mermaid.ts docs/technical/diagrams/architecture/ARQ-*.mmd   # SVG
node --no-warnings tools/docs/diagrams/verify-architecture.ts      # checks against the code (exit code 1 if any fails)
node --no-warnings tools/docs/validation/tests/architecture-diagrams.regression.ts   # 16 deliberately introduced errors: all detected
```

The verifier writes [validation/architecture-verification.json](technical/validation/architecture-verification.json), and the regression writes [validation/architecture-regression.json](technical/validation/architecture-regression.json). The verifier checks the following.

**Layers (ARQ-02).** The edges between layers and the external dependencies match the `import` statements of all the files in `src/`.

**State machines (ARQ-05, ARQ-06, ARQ-09).** [explore-mission.ts](../tools/docs/diagrams/explore-mission.ts) runs the real mission with a fixed seed, in six configurations:
- A/B with fixed or adaptive guiding and with or without collisions;
- check-in;
- C09.

The actions are performed with the task card and the buttons the panel shows, the real moderator and operator commands, and steps of 0.05 s. Each event is attributed to the code function that emitted it: the innermost one from `mission.ts` or `session.ts` in the call stack, such as `updateFollowing` for `robot.follow_lost`. On that basis, it requires:
- that the observed edges be exactly those of the diagram;
- **on each label line separately:**
  - that each named method has produced that edge;
  - that each named event was emitted by the same code path at the same instant;
  - that each qualifier (C09 response type, attempt outcome) has been observed with those methods;
- that the labels name all the methods that produce the edge;
- that the `step()` transitions be marked "automatic" and the others not.

The `api` mode calls the methods in any state. The differences from the interface mode, configuration by configuration, must match the rows of ARQ-OBS-1 exactly.

**Names and figures.** The following must exist in the code:
- the event types, the channel messages and the operator operations;
- the `?view=` values, the called symbols, and the names of components, functions and variables written without parentheses;
- the `src/…` paths; a path with wildcards must match at least one file.

In addition, every figure printed in a diagram is recalculated from the code or the data.

**Cases (ARQ-13).** The statuses match TRACEABILITY §5. Each "not in 8a91a40, since block N" is checked with Git: the view is not in `8a91a40`, and the commit that added its component is the one from block N.

**Before/after evidence (D6).** The regressions also run each new case with the tool as it was at the end of D5 (`8b4ef35`). This records that the defect passed before and fails now.

**This document.** The Mermaid blocks are identical to the `.mmd` files, and the links, anchors and `#Lnn` lines resolve. In a line link, the identifier in the link text must appear on that line.
