> **Historical document.** Literal copy of `docs/ARCHITECTURE.md` at the tag `final-2026-12-11` (`7976663`): the Phase 0 proposal (v0.1), with the additions made to it during development (§3b, §3c and the folders `operator`, `replay`, `inspect` and `shared`). It does not describe the effective implementation: several folders, stores, states and interfaces that it proposes do not exist. The current architecture is [`docs/ARCHITECTURE.md`](../../ARCHITECTURE.md) v1.0.

# ARCHITECTURE — Modular architecture

Version 0.1 (Phase 0, proposal). Guiding principle: **the simulation is a pure, testable core; React and Three.js are presentation layers.**

## 1. Layers

```
┌─────────────────────────────────────────────────────────────────┐
│ apps (UI per mode)                                              │
│  passenger/   researcher/   control-room/   shell (layout, i18n)│
├─────────────────────────────────────────────────────────────────┤
│ scene (Three.js / R3F)                                          │
│  terminal/ (schematic T4 geometry)  robot/ (procedural model)   │
│  cameras/  overlays/ (HUD, labels, routes)                      │
├─────────────────────────────────────────────────────────────────┤
│ state (Zustand)                                                 │
│  sessionStore  simStore  uiStore  experimentStore               │
├─────────────────────────────────────────────────────────────────┤
│ sim (pure TypeScript, no DOM/Three)                             │
│  clock/  world/ (map, POIs)  nav/ (grid, A*)  robot/ (FSM,      │
│  locomotion)  dialogue/ (tree, WoZ)  events/ (log, schema)      │
│  experiment/ (conditions, tasks)  export/ (CSV/JSON)            │
├─────────────────────────────────────────────────────────────────┤
│ data (static, JSON)                                             │
│  floorplans/t4-p2-schematic.json  dialogues/*.json  i18n/*.json │
└─────────────────────────────────────────────────────────────────┘
```

Dependency rules (to be enforced with ESLint `import/no-restricted-paths` in Phase 1):
- `sim/` does not import from `scene/`, `state/`, `apps/` or from `three`/`react`.
- `scene/` imports from `sim/` and `state/`, never from `apps/`.
- `apps/` imports from all of the above.
- `data/` only contains JSON validated with schemas (zod) in `sim/schemas/`.

## 2. Proposed folder structure (Phase 1)

```
src/
  main.tsx, App.tsx
  apps/
    shell/            Panel layout, mode bar, i18n provider
    passenger/        Robot screen (kiosk), destination selector, queries
    researcher/       Experiment configurator, WoZ panel, log, export
    operator/         Wizard of Oz operator view (C09, block 9): turn marks, transcription, classification and script responses
    replay/           Session replayer (C10, block 10): loads an exported JSON, plays, pauses and jumps to an instant; it is not a simulation
    inspect/          Inspection mode and state catalogue (block 8, F2-2/F2-3): reuses the passenger components; it is not a session
    shared/           Passenger panel model (kioskModel), texts, robot appearance, local channel
    control-room/     2D/3D map of the robot state, alerts, guide/patrol mode
  scene/
    terminal/         FloorPlan.tsx, Columns.tsx, CheckInIsland.tsx, Signage.tsx
    robot/            ProceduralRobot.tsx (reads RobotParams)
    cameras/          OrbitResearch, FollowRobot, FirstPersonPassenger
    overlays/         PathLine, SocialZone, Labels
  state/
    sessionStore.ts   simStore.ts  uiStore.ts  experimentStore.ts
  sim/
    clock/            SimClock (fixed timestep, pausable, seedable)
    world/            FloorPlan model, POIs, occupancy grid builder
    nav/              astar.ts, grid.ts, pathSmoothing.ts
    robot/            robotFsm.ts, locomotion.ts, RobotParams
    dialogue/         dialogueTree.ts, wizardOfOz.ts
    events/           eventLog.ts, schema.ts (sim.* / participant.* / researcher.*)
    experiment/       conditions.ts, tasks.ts, session.ts
    export/           toCsv.ts, toJson.ts
    schemas/          zod schemas for data/*.json
  data/
    floorplans/       t4-p2-schematic.json
    dialogues/        guide-basic.es.json, guide-basic.en.json
    i18n/             es.json, en.json
tests/
  unit/   (Vitest, mirror of src/sim)
  e2e/    (Playwright: flows per mode)
tools/
  robot-proto/        Node prototype of the procedural robot (Phase 0)
  blender/            Optional Blender script (not verified in Phase 0)
docs/, assets/
```

## 3. Event data model (D-008)

```ts
type EventSource = 'sim' | 'participant' | 'researcher';
interface SimEvent {
  id: string;            // ulid
  sessionId: string;
  source: EventSource;
  type: string;          // 'sim.robot.state_changed' | 'participant.task_started' | 'researcher.woz_response' …
  t_sim: number;         // ms of the simulation clock
  t_wall: string;        // ISO 8601
  payload: Record<string, unknown>;
}
```
Type convention: prefix = `source`. CSV export: one row per event, `payload` flattened with the prefix `p_`. JSON export: full session (config, robot params, floorplan id, events).

## 3b. Floorplan axis convention
The SVG and the JSON use x towards the east and y towards the south (road/façade), with the origin at the northwest corner of the sector, 1 unit = 1 m. In the Three.js scene (Y up) the mapping is `x → x`, `y_plan → z`. The navigation grid and the minimap use the plan coordinates untransformed.

## 3c. Check-in configuration (D-028)
`src/data/checkin/t4-p2.checkin.json` → `src/sim/world/checkin.ts` (`resolveCheckin(plan, config)`): derives the numbered desks from the faces of the plan's islands, the blocks (subsets of desks with the plan's queue zone), the fictitious flights and the board rows. The scenarios (`src/sim/world/scenario.ts`) accept three classes of destination: `counter` (counter of the plan), `flight` (flight → queue of its block) and `desk` (individual desk → derived zone). The same configuration feeds the card, the board (3D and HTML), the signage (`src/scene/Checkin.tsx`), the robot screens (`robotLook.ts`) and the navigation destination. Scenarios are chosen with `?scenario=` (`src/data/mission.ts`).

## 4. Simulation loop
- `SimClock` with a fixed step (e.g. 50 ms) decoupled from rendering; R3F's `useFrame` only interpolates.
- Determinism: seeded RNG (`seedrandom` or an in-house implementation) for any randomness (e.g. background passengers).
- Pause/resume and ×1/×2 speed from Researcher Mode; each change is logged as a `researcher.*` event.

## 5. Key interfaces

```ts
interface RobotParams { width: number; height: number; depth: number; cruiseSpeed: number; accel: number; socialDistance: number; screenHeight: number; }
type RobotState = 'idle' | 'approach' | 'interact' | 'guide' | 'patrol' | 'return' | 'error';
interface FloorPlan { id: string; width: number; length: number; cellSize: number; obstacles: Polygon[]; pois: Poi[]; spawn: Vec2; }
interface Poi { id: string; kind: 'checkin' | 'info' | 'security' | 'shop' | 'elevator' | 'restroom' | 'gate_access'; label: Record<string, string>; position: Vec2; }
```

## 6. Tests
- Unit (Vitest): A* (optimality on small grids, obstacles, no route), FSM (valid/invalid transitions), locomotion (speed ≤ cruise, arrival), event schema, CSV export (escapes, columns), JSON data schemas.
- Components: smoke render of each mode.
- E2E (Playwright): full passenger flow (choose destination → guiding → arrival), researcher flow (configure → WoZ → export), control room flow (switch guide → patrol).

## 7. Target performance
60 fps on a laptop with integrated graphics and a schematic scene (< 150k triangles, instancing for pillars/seats). Budget verified in Phase 1 with `stats.js`.
