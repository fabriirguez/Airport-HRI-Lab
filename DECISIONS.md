# DECISIONS — Decision record (ADR)

Format: ID · date · status (proposed / accepted / superseded) · context · decision · alternatives · consequences. Phase 0 decisions remain in **proposed** status until the user's review.

## D-001 · 2026-12-01 · proposed → **applied** (F.2 closure, 2026-12-13) · Independent repository and phase-based workflow
Context: the project must coexist with WorldLore without touching it and follow a similar phase-based validation system.
Decision: folder `~/Projects/Airport-HRI-Lab` with its own git repository (branch `main`), root documents (`CLAUDE.md`, `PROJECT_SCOPE.md`, `SOURCE_REGISTER.md`, `ROBOT_SPECIFICATION.md`, `DECISIONS.md`), a roadmap with acceptance criteria and one report per phase. No phase starts without a review of the previous one.
Alternatives: monorepo with WorldLore (discarded: unnecessary coupling).
Consequences: explicit traceability; documentation cost accepted.

*F.2 closure (2026-12-13):* status applied. Evidence: own repository (private GitHub repository fabriirguez/Airport-HRI-Lab) and a report per phase in docs/phases (phase 0, blocks 1–10, documentation phases A–E).

## D-002 · 2026-12-01 · proposed → **applied, with TypeScript 5** (F.2 closure, 2026-12-13) · Stack and versions
Context: stack set by the user (React, TypeScript, Vite, Three.js, R3F, Zustand, Vitest, Playwright). Current versions on npm (A-05).
Decision: React 19 + @react-three/fiber 9 (R3F 9 requires React 19), three 0.187, Vite 8, TypeScript 7, Zustand 5, Vitest 5, Playwright 1.65. They will be installed in Phase 1 and pinned with a lockfile; if any combination fails, the specific major version is downgraded and noted here.
Alternatives: Vite 7 / TS 5 (more conservative). To be decided in Phase 1 with installation and build evidence.
Consequences: modern ecosystem; risk of early incompatibilities mitigated by the Phase 1 gate.

*F.2 closure (2026-12-13):* status applied, with TypeScript 5. Evidence: installed versions (package-lock.json): React 19.3.1, @react-three/fiber 9.8.2, three 0.187.0, Vite 8.4.0, Zustand 5.1.0, Vitest 5.1.2, Playwright 1.65.2 and TypeScript 5.9.3, not 7.

## D-003 · 2026-12-01 · proposed → **partly applied** (F.2 closure, 2026-12-13) · No backend; local persistence and client-side export
Decision: all state lives in the browser (Zustand + IndexedDB/localStorage for sessions); CSV/JSON export generated on the client. No external services.
Consequences: static deployment; participant data are downloaded at the end of each session and kept in the researcher's custody.

*F.2 closure (2026-12-13):* status partly applied. Evidence: no backend, and the session is exported from the client (JSON and CSV), but there is no local persistence: src/ uses neither IndexedDB nor localStorage, so the session lives in memory until it is downloaded.

## D-004 · 2026-12-01 · proposed → **superseded** (F.2 closure, 2026-12-13) · Scenario: Floor 2 (Departures/check-in) of T4, schematic section
Context: Aena does not publish PDF drawings (T-01); the CRTM drawing (T-02) gives the floor-level schema without dimensions; the architectural press (T-05) describes three linear modules, skylights of the "cañón" type (the term of the source), Y-shaped pillars colored by zone and a bamboo ceiling; the hall dimension "72 m wide" is unverified (T-07).
Decision: model a rectangular section of Floor 2 of approximately 180 × 72 m (length × width) with: a row of check-in islands with counters numbered in the 800–900 range (T-04), a retail area, information points, vertical circulation cores (stairs/elevators) and access to security control as a final "destination". The width is parameterized (`floor.width`) so it can be adjusted once T-07 is verified. The geometry will be schematic (volumes, simplified signage, colored Y-shaped pillars as orientation references).
Alternatives: Floor 0 (arrivals; fewer robot use cases), Floor 1 (boarding; sterile area, less variety of tasks).
Consequences: natural experimental tasks (finding a counter, reaching security, locating information); verticality is lost (elevators only as a destination).

*F.2 closure (2026-12-13):* status superseded. Evidence: the modeled sector is 144 × 80 m (D-014, D-017 and D-021), not about 180 × 72 m.

## D-005 · 2026-12-01 · proposed → **applied, with other values** (F.2 closure, 2026-12-13) · Robot as a parameterized archetype, not a replica
Context: there are no published specifications of the 2026 robot (ROBOT_SPECIFICATION §2).
Decision: simulated robot = "service guide robot" archetype with initial order-of-magnitude physical parameters (envelope 0.55 × 1.40 × 0.55 m; 1.0 m/s) taken from the category (S-06) and declared as assumptions. All parameters are exported with each session. Visible "schematic representation" label.
Consequences: methodological honesty; possibility of parametric studies (height, speed, social distance).

*F.2 closure (2026-12-13):* status applied, with other values. Evidence: the robot is a parameterized archetype; its final values are in ROBOT_SPECIFICATION.md §5.2.

## D-006 · 2026-12-01 · proposed → **superseded** (F.2 closure, 2026-12-13) · Robot state machine and guide/patrol model
Decision: states `idle | approach | interact | guide | patrol | return | error`, with a `guide → patrol` transition triggered by an emergency event (Control Room or script), implemented as a pure state machine in `src/sim/robot/` without React/Three dependencies, testable in Vitest.
Consequences: the "conceptual" Control Room representation is a direct reflection of the state.

*F.2 closure (2026-12-13):* status superseded. Evidence: the final states are those of the mission (ROBOT_STATES in src/sim/mission/mission.ts), without patrol (D-031).

## D-007 · 2026-12-01 · proposed → **partly applied** (F.2 closure, 2026-12-13) · Scripted dialogue + Wizard of Oz, no LLM
Decision: the robot responds through a multilingual dialogue tree (JSON) and/or manual responses from the researcher (WoZ). No LLM or speech recognition is integrated.
Consequences: experimental control and reproducibility; documented as a difference from the real system (which uses an LLM).

*F.2 closure (2026-12-13):* status partly applied. Evidence: fixed screen flow, and C09 Wizard of Oz with the closed script c09-v2 (D-033); there is no multilingual dialogue tree.

## D-008 · 2026-12-01 · proposed → **superseded by the actor model** (F.2 closure, 2026-12-13) · Separation of `sim.*` / `participant.*` data
Decision: event schema with mandatory fields `source ∈ {sim, participant, researcher}`, `t_sim` (simulation clock, ms) and `t_wall` (ISO 8601). CSV exports include the `source` column. `participant.*` data are never generated automatically.
Consequences: any analysis can filter by origin; this avoids confusing internal metrics with human data.

*F.2 closure (2026-12-13):* status superseded by the actor model. Evidence: events carry an actor (participant, robot, moderator, operator, system) and the clock t_elapsed instead of t_sim; the CSV files carry an origin column (D-030).

## D-009 · 2026-12-01 · proposed → **not applied** (F.2 closure, 2026-12-13) · Languages
Decision: ES/EN base in Phase 3 with i18n via JSON files; KO/ZH/JA/FR as an extension if the protocol requires it (the real system offers KO/EN/ZH/JA + FR/ES through interpretation, S-02).
Consequences: translation cost deferred; structure ready.

*F.2 closure (2026-12-13):* status not applied. Evidence: the interface is in Spanish only; English labels exist in the data only as a fallback.

## D-010 · 2026-12-01 · proposed → **applied, with 0.25 m cells** (F.2 closure, 2026-12-13) · Grid navigation + in-house A*
Decision: 2D occupancy map (0.5 m cell) derived from the floor plan schema; deterministic A* implemented in `src/sim/nav/` with tests. A navmesh (three-pathfinding / recast) is evaluated only if the grid proves insufficient.
Alternatives: three-pathfinding (navmesh; requires mesh authoring), yuka (steering; adds complexity).
Consequences: reproducible and testable trajectories; less realistic smoothing (mitigated with path smoothing).

*F.2 closure (2026-12-13):* status applied, with 0.25 m cells. Evidence: own deterministic A* (src/sim/nav) on a grid of 0.25 m cells (cellSize of the floor plan), not 0.5 m.

## D-011 · 2026-12-01 · proposed → **applied; design superseded** (F.2 closure, 2026-12-13) · Robot 3D model: procedural in code, Blender optional
Context: Blender is not installed on the development machine; study in `docs/research/ROBOT_MODELING_STUDY.md`.
Decision: the robot is built from parameterized primitives in Three.js (`src/scene/robot/`), with a prototype verifiable in Node (`tools/robot-proto/`). An equivalent Blender script (`tools/blender/robot_procedural.py`) is kept to produce a higher-quality glTF when Blender is available; until then it is unverified.
Consequences: zero dependency on external assets for the robot; parametric consistency between simulation and model.

*F.2 closure (2026-12-13):* status applied; design superseded. Evidence: the robot is built procedurally in code; its design is concept B «Compañero» (D-024, D-025).

## D-012 · 2026-12-01 · proposed → **applied (historical)** (F.2 closure, 2026-12-13) · Documentation language
Decision: project documentation in Spanish; code, identifiers, tests and commits in English (same convention as WorldLore).

*F.2 closure (2026-12-13):* status applied (historical). Evidence: documentation in Spanish and code in English until 2026-12-12; D-035 made the documentation English and keeps the Spanish originals in docs/history/es/.

## D-013 · 2026-12-01 · proposed v0.2 (revised after Work's adjustments; closure pending authorization) · Modeling pipeline: semantic SVG → JSON as the single geometric source; Blender subject to approval
Context: request to reconstruct a recognizable sector of T4 from public references and to study scripted Blender from TRAE. Full proposal in `docs/research/MODELING_PIPELINE_PROPOSAL.md`.
Decision (pending review): (1) one SVG per floor, traced over the CRTM vector drawing, with semantic layers and mandatory `data-source`/`data-assumption` attributes; (2) a Node SVG→JSON compiler validated with zod; the 3D scene, the A* grid and the minimap are generated only from the JSON; (3) Blender (a pinned version; Homebrew offers blender@lts 5.2.5) run in the background for the Y-shaped pillars, the roof module and the "hero" robot, optimized with gltf-transform and instanced in R3F; (4) the rest of the terminal remains procedural in Three.js; (5) Aena images and press photos only as private references; (6) automatic benchmark on the MacBook Air M2 (8 GB) with a threshold of ≥ 50 fps average.
Alternatives: model the whole terminal in Blender (discarded: it duplicates the geometric source and makes it harder to parameterize the floor plan); navmesh from Blender (postponed, D-010).
Consequences: consistency between what is seen and what the robot navigates; SVG authoring cost; optional dependency on Blender.

Revision v0.2 (2026-12-01): incorporates T-12 and S-01 as sources for P2 and for the robot; separates `documented-relative` / `didactic` provenance; in-house IDs `CK-A`/`CK-B`; M-5 conditional on the actual use of Blender (version not pinned); harmonized performance protocol (2 min defense rehearsal + 10 s micro-benchmarks; average FPS and p95); M-10 extended to the git history; criteria M-11…M-17 (complete mission, decisive test, four outcomes, third destination, wait zone, width at turns, unreachable point). Details in `docs/research/MODELING_PIPELINE_PROPOSAL.md`.

## D-014 · 2026-12-01 · accepted (Fabricio's approval recorded in Work, Maestro v1 §2) · Scenario and mission
Decision: Madrid-Barajas T4, **P2 check-in area**, a single floor, a single main mission (asking to be accompanied to a counter). At least two didactic counters with the simulator's own identifiers (`CK-A`, `CK-B`); destination catalog extensible through configuration (test: `CK-C`). Start zone `START-1` and a visible landmark. Check-in, flights, checkpoints and floor changes are not simulated. Reference robot: Incheon guide/patrol robot, May 2026 generation; permanent notice «Prototipo académico · escenario hipotético T4-P2» ("Academic prototype · hypothetical scenario T4-P2"). Dimensions, speeds and distances remain configurable assumptions.
Supersedes the "proposed" part of D-004 (section ≈180 × 72 m): the section and its scale become `data-assumption` in the SVG and are fixed when it is drawn.

## D-015 · 2026-12-01 · open (Fabricio's decision) → **applied** (F.2 closure, 2026-12-13) · Policy on third-party material in the repository
Context: press photos © IIAC/media outlets already in the history (ebc55b5); Aena's legal notice (T-11). Options in `assets/MANIFEST.md`. In the meantime: all new third-party material goes to `assets/reference-private/` (ignored), and no third-party material enters `public/`.

*F.2 closure (2026-12-13):* status applied. Evidence: assets/MANIFEST.md records the rule as applied («the remote only receives links, provenance and observations of third-party references, never the files»); assets/reference-private/ is ignored by Git and has no tracked file (checked by tools/docs/lib/invariants.ts); Fabricio kept this rule as a standing instruction in every documentation phase.

## D-016 · 2026-12-01 · proposed · Minimum attempt contract (Maestro §6)
Decision: session with `appVersion`, `scenarioId`, `floorplanHash`, `sessionType` (demo/pilot/study), `participantCode`, `condition`, `taskId`, `destinationId`, `attempt`, `seed`, `robotParams`; events with `seq`, `t_elapsed` (monotonic), `t_wall`, `actor` (participant/robot/moderator/system), `type`, `data`; passenger and robot poses at a declared interval (5 Hz by default, assumption). Time starts when the instruction is accepted; success = the passenger enters the `waitZone` of the correct counter after having requested guidance and stays there for `dwellSeconds` (assumption); the attempt also ends by abandonment or by a preset limit, with a reason. Outcomes: independent arrival, assisted arrival, wrong destination, abandonment. The experiment pause is counted separately from the robot stop requested in the task. Measurement at ×1; auto-follow is a marked illustrative view. Adjusts D-008 (actor instead of only `source`; the sim/participant/researcher separation is kept as `actor`).

## D-017 · 2026-12-01 · proposed (Work's review of 9606521) · The sector is a didactic section, not a crop
Context: Work asked to clarify whether islands I1–I4 correspond to an identifiable crop of T-12 p. 14. They do not: the page shows a row of about ten islands without scale, with security control as a central block; the SVG takes four islands with an assumed pitch of 18 m and a security strip along the entire northern boundary, without calibrating positions island by island.
Decision: the drawing, the inventory, the report and the PR are labeled as «sección didáctica inspirada en la disposición relativa de T4-P2» ("didactic section inspired by the relative layout of T4-P2"). What is documented is the relative layout (a row of islands perpendicular to the facade, security at the back, access from the roadway); the selection of islands, their number, their dimensions and the shape of the security strip are assumptions. No comparison with p. 14 is produced because there is no correspondence to show.

## D-018 · 2026-12-01 · proposed (block 2) · Assumptions of the first playable mission
All of them are configurable simulation parameters, not data about the real robot or about T4:
- Robot: initial position (21, 52.5) facing south, 2.5 m from `START-1`; cruise speed 1.0 m/s, acceleration 0.5 m/s², turn rate 90°/s, arrival tolerance 0.2 m (D-005).
- Passenger: speed 1.4 m/s, turn rate 1.6 rad/s, collision radius 0.25 m, eye height 1.60 m; moves only through participant input and does not collide with the robot (limitation).
- Robot screen usable at ≤ 4 m. In-house texts in Spanish, neutral, without indicating success or failure.
- Success (D-016): the passenger enters the wait zone of the task's counter after having asked for guidance and stays there 3 s. The robot's arrival never closes the attempt. Recorded outcomes: independent success, assisted success (there was a «Marcar ayuda» ("Mark help")), abandonment; a wrong destination is recorded as an error and the attempt continues.
- Robot and passenger poses every 200 ms. Fixed-step simulation clock of 50 ms.
- Scene: roof at 13 m with a 1.4 m wave and an 18 m period, bamboo ceiling and light strips, Y-shaped pillars with a yellow→orange gradient, in-house signage (white on dark blue, without Aena or Incheon branding).
- `speed>1` only for testing; it is recorded as `simSpeed` and forces `sessionType=demo`.
- The researcher view runs in another window and is synchronized via a local `BroadcastChannel`. The simulation also advances with the passenger tab hidden.

## D-019 · 2026-12-01 · proposed (Work's audit of 0bf6268) · Guided success, single session and time model
1. **Guided success.** The attempt closes with success only if the **last** destination requested from the robot is the task's counter and the passenger stays 3 s in its wait zone, counted from the moment both conditions are met. Reaching the task's counter with the last request pointing to another one (or with no request) is recorded as `participant.reached_target_unguided` and is not a success. The `wrong_destination_requested` error is kept; the passenger can correct course by requesting the right counter. This replaces the rule of D-016/D-018 («tras pedir guía» ("after asking for guidance")).
2. **A single session.** Only one window can be the passenger's (Web Locks); a second one shows a notice and neither simulates nor emits. Each passenger window has a new `sessionId`, also after reloading. The researcher view binds to one session; if that session signs off (close or reload, handing over the complete session) or stops emitting for more than 3 s, the view binds to the next one and archives the previous one. Commands carry `sessionId` and the attempt; if they do not match the visible attempt, they are rejected and the rejection is logged (`moderator.command_rejected`). Each event carries its attempt number.
3. **Time.** Each event carries `t_elapsed` (simulation clock), `t_real` (monotonic real time since the start of the session) and `t_wall`. The simulation catches up on all elapsed real time even if the window is hidden or frozen (up to 10 min per update; the excess is recorded as `capped`). `system.visibility_changed` and `system.time_gap` (jumps > 1.5 s) are logged. `system.attempt_closed` includes `timeOnTaskMs` (simulation) and `timeOnTaskRealMs` (real). At ×1 both match except for a capped jump; with `speed>1` the simulation advances ×N.

## D-020 · 2026-12-02 · proposed (Work's test of 433d6d0) · Researcher panel: last session and open-attempt notice
1. If the passenger window closes or stops emitting, its session remains in the panel with a button to download it: the complete session handed over on closing or, if that did not arrive, the received events marked as partial. There is no need to open another passenger window.
2. The open-attempt notice is computed from the passenger's position, the last requested destination and the 3 s wait, with four cases: the robot has arrived and the passenger is X m from the zone of the requested destination; the passenger is waiting in the correct zone, with the seconds accumulated and those remaining; the passenger is in the target's zone, but the last requested destination is a different one or no guidance was requested; the passenger is in another counter's zone. No notice when the attempt is not open.

## D-021 · 2026-12-02 · **accepted** (Work, 2026-12-02) · Adjustment of the T4-P2 sector to the verified proportions of T-12
Context: visual comparison in `docs/research/T4_P2_VISUAL_COMPARISON.md`. The proportions measured on T-12 p. 14 (without scale) differ from the model in island width, pitch, pillar rows, the band of cores along the facade and the alignment of the START-1 access.
Options: A) keep the didactic section (D-017); B) adopt the verified proportions with a scale assumption (island length); C) as B, with a verifiable external scale. Proposed mapping: I2 ↔ R3 (CK-A), I3 ↔ R4 (CK-B), A-1/START-1 ↔ AC-2.
Pending decision: neither the floorplan nor the scene is modified until then.
Update 2026-12-02 (Work's review of 671eed7):
- **Adopted:** AC-2 as the entrance, R3/R4 as the islands of A/B with in-house labels, security control as the central reference at the back, the information point next to R3 as an approximate landmark, and pillars described as drawn.
- **Scale check:** T-15 not accessible. The scale is obtained from T-14 (350 × 57 m) on the hall walls along two axes: 0.27149 and 0.27536 m/px. The reading contributes ±0.26% and ±1.62% per axis; the 1.4% difference between axes is attributed to the assumption used to identify the walls. The reference value is 0.2716 m/px. Cross-checking against T-13 gives a pitch of the drawn pillars of 35.9–36.4 m (≈ 2 × 18 m).
- **Code's recommendation: C**, with islands of 14 × 36.5 m, a 36 m pitch, a 22 m aisle, a 57 m hall, a 20.5 m south band and a 5 m access. B on the west face of R4 to equalize the routes to A and B (35.5 and 35.6 m).
- Details in §8–§10 of `docs/research/T4_P2_VISUAL_COMPARISON.md`.
**Closure (2026-12-02, Work):**
- **C is adopted as the estimated documentary scale** (range across axes 0.27149–0.27536 m/px).
- CK-B moves to the **west face of R4** to equalize the routes; A stays on the west face of R3 and AC-2 is the entrance.
- T-15 remains a pending source.
- Before closure, the claim about the ±0.7% was corrected and reading and identification were separated; the access width uses the specific reading of AC-2 (19 px).
- Activation of the new floor plan is done in a separate PR.

## D-022 · 2026-12-02 · proposed (block 3) → **accepted; incorporated into the active floor plan v2** (F.3 annotation, 2026-12-13) · Activation of floor plan v2 and exact route endpoints
1. The active floor plan becomes v2 (proposal C of D-021), with hash `1c6707e1dba8…`. v1 is frozen for the historical comparator. The scenario places the robot at (44, 51.5). The robot's design does not change in this block.
2. `findPath` starts at the exact origin position and ends at the exact destination point, not at the center of the cell. The added segments stay within the free start and end cells, so the guaranteed clearance is maintained. Final routes: robot 35.87 m to A and 35.95 m to B; passenger 38.37 and 38.43 m.

*F.2 closure (2026-12-13):* the route lengths recorded with proposal C (35.51 / 35.60 m robot, 38.01 / 38.08 m passenger) were measured before this decision changed src/sim/nav/astar.ts. On the same plan and the same cells, the exact origin and goal add 0.1768 m each, which gives 35.87 / 35.95 m and 38.37 / 38.43 m. The recorded figures are kept; evidence in docs/technical/validation/t4/ef1-routes.json (E-F1). The status of this heading is left as written.

*F.3 annotation (2026-12-13):* the proposal was accepted and incorporated into the active floor plan v2. Commit 8a91a40 (2026-12-02) activated the plan (src/data/floorplans/t4-p2-checkin.json, version 2, hash 1c6707e1dba8…) and the exact endpoints (src/sim/nav/astar.ts); neither file changed again up to 7976663. D-024 and D-025, both accepted, keep «the approved map and routes (D-021, D-022)». The geometry of the active plan equals that of proposal C (docs/technical/validation/t4/ef1-routes.json, check proposal-c-equals-active-geometry). The original status «proposed (block 3)» stays in the heading; the F.2 note above is kept as written then.

## D-023 · 2026-12-02 · record (Work's review of c941946) · Result of the defense rehearsal on the M2
- **M-9:** meets the rehearsal's smoothness threshold (p95 ≤ 33 ms) in all five runs, at 1920 × 1080 / DPR 1 and at native resolution / DPR 2, with the passenger and researcher views open.
- **M-7:** the researcher view reaches 149 draw calls against the budget of 60. The passenger view (25–35) meets it. Reducing calls in the researcher view remains pending.
- **Isolated spikes** of 250 to 733 ms in three of the four main runs: **cause not isolated**. A clean control run does not allow any cause to be ruled out.
- The next performance rehearsal will be done with the chosen robot model integrated into the terminal (D-024).

## D-024 · 2026-12-02 · accepted (Fabricio, via Work) · Robot with its own industrial design and interface; Incheon as the functional reference
- **Decision:** the Airport HRI Lab robot has its own industrial design and interface. The Incheon guide and patrol robot (2026) is the **functional reference** of the study: accompaniment to a destination, multilingual service, voice conversation (simulated by Wizard of Oz) and patrol mode (postponed). **Its form is not reproduced**, nor is its interface.
- **Supersedes** the morphological intent of D-005 and criterion M-6 («robot ajustado a S-01» ("robot matched to S-01")). The navigation parameters of D-005 are kept as assumptions: circular footprint with a 0.275 m radius, and speeds.
- **Proposals:** two original concepts are presented, A «Faro» and B «Compañero» (`docs/design/ROBOT_CONCEPTS.md`), with front and rear views showing how help is requested, how the robot is identified during the journey and how arrival is recognized.
- **Until the choice:** the mission keeps the provisional robot. The next performance rehearsal will be done with the chosen model integrated into the terminal (D-023).
- **Choice (2026-12-02, Fabricio via Work):** **B · «Compañero»** is Airport HRI Lab's own design. Both sheets (A and B) are kept as a record of the process. Integration into the mission goes in a separate PR, with these changes:
  - Front «Pedir ayuda» ("Ask for help") button and rear destination signage.
  - The robot's arrival («Mostrador A/B · Te espero aquí» ("Counter A/B · I'll wait for you here")) is distinguished from the passenger's success («Has llegado ✓» ("You have arrived ✓")), with the three-second rule (D-019).
  - The approved map and routes are kept (D-021, D-022).

## D-025 · 2026-12-02 · **accepted** (Work, 2026-12-03; PR #8 merged at `98026f3`) · Integration of robot B «Compañero» into the mission
- **Replacement:** B replaces the provisional robot in the passenger and researcher views. `src/scene/robot/buildRobot.ts` and `src/data/robot/robot-params.json` are removed. `tools/robot-proto/` (Phase 0) remains as a record.
- **Mission → robot appearance mapping** (`src/apps/shared/robotLook.ts`, pure function with tests):

| Mission situation | Appearance | Front screen | Rear screen | Band · banner · floor |
|---|---|---|---|---|
| Attempt open, no destination requested | Standby | «Hola. ¿Te acompaño?» ("Hello. Shall I accompany you?") with the «Pedir ayuda» button | «Asistente de guía» ("Guide assistant") | Faint warm band; illuminated handle; no banner |
| Kiosk in selection or confirmation | Help | «¿A qué mostrador vas?» ("Which counter are you going to?") with the destinations | «Atendiendo» ("Attending") | Medium coral band; illuminated handle |
| Robot guiding | Guiding | «Vamos al Mostrador X» ("Let's go to Counter X") · «Pulsa «Detener» en la pantalla» ("Press 'Stop' on the screen") | «Sígueme» ("Follow me") with the large letter | Coral band; banner with the letter |
| Robot stopped by the passenger | Stopped | «Me he detenido» ("I have stopped") · «Pulsa «Reanudar» para seguir» ("Press 'Resume' to continue") (amber) | «Parado» ("Stopped") with the letter | Amber band and banner |
| **Robot arrived, attempt open** | Waiting for you | **«Mostrador X · Te espero aquí»** ("Counter X · I'll wait for you here") | **«Mostrador X · Te espero aquí»** | Coral arc on the floor; banner with the letter |
| **Attempt closed with success (D-019)** | Arrival | **«Has llegado ✓»** | **«Has llegado ✓»** | Band, arc and banner in green with ✓ |
| Attempt closed without success (abandonment, time) | Standby | As in standby | As in standby | As in standby |

- **Robot arrival versus passenger success.** The robot's arrival never closes the attempt or shows «Has llegado» ("You have arrived"). Only when the rule of D-019 is met (the last requested destination is the task's and the passenger spends 3 s in its wait zone) do the robot and the kiosk screen change to «Has llegado ✓».
- **Orientation after arriving:** the robot turns in place until it faces the center of the wait zone, so that its screen faces whoever arrives. It only turns; it does not move, so the routes do not change.
- **«Pedir ayuda» button:** replaces «Elegir mostrador» ("Choose counter") as the first button on the robot screen. In the 3D model it is a printed label under the illuminated handle.
- **End of task:** the «Tarea finalizada» ("Task finished") notice changes from a modal window to a top strip, so that «Has llegado ✓» remains visible.
- **Unchanged:** floor plan v2 (hash `1c6707e1dba8…`) and approved routes (35.87 m to A and 35.95 m to B, D-021 and D-022). Sheets A and B in `docs/design/robot-concepts/` are kept as approved in D-024; they do not show the label or the «Parado» and «Te espera» ("Waiting for you") appearances, which do appear in the explorer.
- **Performance:** the two-minute rehearsal on the M2 was repeated with B integrated (`docs/phases/PHASE_1_BLOCK4_REPORT.md`).
- **Change of destination (correction after Work's review of `ec23c4e`).** Previously, if the passenger chose another destination while the robot was waiting or stopped, the front screen kept showing «Mostrador B · Te espero aquí» ("Counter B · I'll wait for you here") or «Me he detenido» while the panel confirmed A. Now, while the panel is choosing or confirming:
  - **The front screen follows the panel.** When choosing, it shows «¿A qué mostrador vas?» with the destinations. When confirming, it shows the same question as the panel, «¿Te acompaño a este mostrador?» ("Shall I accompany you to this counter?"), with the chosen letter shown large.
  - **The rest of the robot keeps the active route** until «Guíame» ("Guide me") is pressed: rear screen, banner, band and floor arc. With the robot waiting at B, «Mostrador B · Te espero aquí», the B and the coral arc remain; with the robot stopped, «Parado», the B and the amber remain.
  - **The route is only replaced when «Guíame» is pressed.** Choosing or confirming another destination neither moves the robot nor changes its route.
  - **Previous errors are kept.** Requesting the task's counter afterwards does not add an error.
  - «Te espero aquí» ("I'll wait for you here") and «Has llegado ✓» remain as before.
  - **Approved by Work on `af1019b`.** The banner keeps showing the active destination until the passenger presses «Guíame».
- **Front screen instructions (Work's review of `af1019b`).** They name the button that the panel offers at that moment:
  - Guiding: «Pulsa «Detener» en la pantalla». Replaces «Toca el asa para parar» ("Touch the handle to stop").
  - Paused: «Pulsa «Reanudar» para seguir». Replaces «Toca la pantalla para seguir» ("Touch the screen to continue").

## D-026 · 2026-12-03 · **accepted** (Work, 2026-12-11, closure of block 10) · Static batching of the terminal in the researcher view (M-7)
- **Context:** the researcher view drew 151 calls against M-7's budget of 60 (D-023). Each piece of the terminal was its own mesh, and each sign its own texture.
- **Decision:** the researcher view wraps `<Terminal>` in `<StaticBatch>`. After mounting, it merges the static meshes:
  - Those without a texture, one per group of material parameters, with the color in the vertices.
  - The signs, into a texture atlas.
  - Batched transparent meshes do not write depth.
  - The original meshes remain mounted and hidden: `<Terminal>` remains the single source of geometry.
- **Scope:** only the researcher view. The passenger view does not change and keeps field-of-view culling. `?batch=off` draws without batches, only for the parity test.
- **Discarded alternatives:**
  - Instanced meshes per piece type: they do not solve the signs, which carry different textures.
  - Rewriting `<Terminal>` as fixed merged geometry: it would duplicate the source for the passenger view.
- **Result (M2, same rehearsal):** 151 → **28** calls in the researcher view. p95 of 17.4–17.6 ms before and after. Visual parity with 0.009% of pixels different. Details in `docs/phases/PERF_M7_RESEARCHER_VIEW.md`.
- **Consequences:**
  - Drawn triangles rise from 7,716 to 8,036, because batches are not culled piecewise.
  - Atlas signs are at half resolution.
  - Any dynamic element added to `<Terminal>` must be marked `userData.noBatch`.

## D-027 · 2026-12-03 · **accepted** (Work, 2026-12-11, closure of block 10) · Version identifier for the defense rehearsal
- **Context:** the version tagged for the rehearsal (`defense-rehearsal-2026-12-03`, at `9a9b1ec`) exports sessions with `meta.appVersion = "0.2.2-b2"`, an identifier that does not distinguish that build from the previous ones.
- **Decision:** the next build carries `APP_VERSION = "0.2.3-rehearsal.1"` (proposed by Fabricio). It is introduced by commit **`39ad323`**. The export schema remains `airport-hri-lab/session@0.1`: only the value of `meta.appVersion` changes.
- **The tag does not move.** `defense-rehearsal-2026-12-03` stays at `9a9b1ec`, whose code is the one measured in the rehearsal (M-7 and M-9). If the rehearsal is run with the new version, the scene and simulation code is the same; the exported identifier changes and the researcher panel displays it.
- **Check:** the full-walkthrough E2E test requires that the version shown in the researcher panel be the one written in `meta.appVersion` of the downloaded JSON and that it match `0.2.3-rehearsal.1`; a unit test pins the value and the schema.
- **Consequence:** sessions exported from `39ad323` onward are distinguished by `meta.appVersion`; those from the tag still say `0.2.2-b2`.
- **Verified in the 2026-12-03 rehearsal with both windows visible** (`docs/phases/REHEARSAL_2026-12-03_DWELL_VERSION.md`): the eight JSON files exported during the rehearsal carry `0.2.3-rehearsal.1` and the `session@0.1` schema, and the researcher panel showed the 3 s wait in all eight attempts, between 3 and 107 ms after entry into the zone.
- **Timing log (same PR):** the researcher window records when it receives each snapshot and each zone event, and when the notice changes in the DOM (`src/apps/shared/researcherTiming.ts`, `window.__hriResearcherTiming()`); each snapshot carries `sentAt`. It is read-only and changes neither the simulation nor the export.

## D-028 · 2026-12-03 · **accepted** (Work, 2026-12-11, closure of block 10; didactic numbering and estimated dimensions, D-018) · Realistic check-in at T4-P2: one configuration, two flights, block versus counter
- **Context:** request for a first playable version of check-in: simulated flight card, check-in board, overhead island sign, numbers per desk and Compañero guiding to the correct queue. The defense A/B scenario must remain reproducible.
- **Numbering (didactic decision).** Aena publishes counter allocation **by airline** (T-17), for example Iberia 780-799, 810-829, 840-859 and 870-899; its location labels group tens. It **does not publish** which numbers are on each physical island (`docs/research/T4_CHECKIN_NUMBERING.md`). The jumps between tens and the range–island mapping of the sector are therefore **didactic decisions** where evidence is lacking: 20 desks per face at 1.8 m (estimate), two faces per island, R2 = 720–769, R3 = 780–829, R4 = 840–889, R5 = 900–949 (in-house labels of floor plan v2; the sector is not attributed to any pending sheet), with jumps of ten between faces read from Aena's labels. Numbers increase toward the north (away from AC-2).
- **A single configuration** (`src/data/checkin/t4-p2.checkin.json`, validated by `src/sim/world/checkin.ts`) feeds the boarding pass, the board (3D and HTML), the overhead island and block signs, the desks' number strips, Compañero's screens and its navigation destination. Adding flights, airlines or destinations is a configuration change. The flights and airlines are **fictitious** (ZM «Aerovías Meridiano», ZK «Línea Cantábrica»).
- **Block versus counter.** A destination can be a flight (→ the robot guides to the **queue entrance** of its block: the floor plan's wait zone WZ-CK-A / WZ-CK-B), an individual desk (→ derived wait zone 2 m in front of the desk, robot stop at 4 m) or, in the A/B scenario, a floor-plan counter. `CK-A` and `CK-B` remain the internal identifiers of the blocks (796–799 on the west face of R3; 840–843 on the west face of R4). The attempt is completed with the scenario's rule (3 s in the zone, D-019).
- **Scenarios:** `?scenario=facturacion` opens check-in (tasks T-ZM2041, T-ZK1187 and T-D785); without the parameter, the defense A/B scenario opens, which does not change. The `counterId` / `targetCounterId` fields of the `session@0.1` schema now store the generic destination identifier (flight, `DESK-n` or counter); the schema does not change.
- **What is visible:** a number strip over all desks of the sector (open ones in their airline's color, the rest «Cerrado» ("Closed")), an overhead block sign over the aisle (letter, range, airline, island), island signs with their range, a check-in board hanging at the mouth of AC-2 and readable from START-1, queue barriers at the entrance of each block. Positions and sizes are simulation assumptions.
- **New event:** `participant.board_consulted {open}` when the passenger opens or closes the readable board (F key). The navigation mechanics do not change (floor plan v2, D-022).
- **Discarded alternatives:** editing the SVG to draw 160 desks (it would break the single geometric source for the sake of derivable furniture); putting the board on the boarding pass (it would cancel out consulting the board).
- **Work's review of `d63cb71` (2026-12-03):**
  - **Isolation between scenarios in both views.** Check-in furniture and signage (desks, signs, board, barriers, kiosks) are shown only when the scenario has a check-in configuration. The passenger view decides this by the open scenario; the researcher view, by the `scenarioId` of the bound session. The A/B scenario looks as in the tagged version, with the visual pilot (D-029).
  - **Barriers and kiosks in the navigation map.** The configuration generates `blocked` elements (0.1 m queue belts and 0.55 × 0.55 m kiosks) that enter the robot's and the passenger's grids. The belts run from 0.8 to 2.4 m in front of the face so as not to cross the approved routes (D-022): the robot's routes to A and to B do not change length.
  - **Minimap:** draws the actual zone of each destination of the session (block queue or desk zone) with the task's zone highlighted and the last requested one marked, as well as the furniture obstacles.
  - **Two flights in the same queue:** ZM 2043 (Paris) shares block CK-A with ZM 2041. When several destinations share a zone, the zone the passenger is in is attributed to the task's target (if applicable), then to the last requested destination and, otherwise, to the first; this way both tasks close correctly and requesting the sibling flight still counts as a wrong destination.

## D-029 · 2026-12-03 · **accepted** (Work, 2026-12-11, closure of block 10; procedural and estimated finish, not a measured reconstruction) · T4 visual pilot: roof, trees, light, floor and furniture
- **Context:** the sector must be recognizable as T4 through the passenger's eyes. References: texts by RSHP, Lamela, MOSO, Dezeen and Aena (T-19, T-21) and listed public photographs (T-22), not inspected on screen in this phase.
- **Changes (procedural, on the current 3D engine):** circular skylights on the crests of each wave and steel ribs following the wave; "trees" with a trunk and four inclined branches (two along the hall, two across) on a concrete base; 100 mm bamboo slats with joints; warm light bounced off the roof and cool light from the glazed facade; a floor of 1.5 m tiles with variable tone; self-service kiosks next to the entrance aisle. All dimensions are estimates (D-018).
- **Pilot view:** `docs/screenshots/pilot-ac2-antes.png` (commit `322beee`) and `pilot-ac2-despues.png`, taken with the **same camera** by `tools/pilot/capture-ac2.ts` (START-1, facing north, eyes at 1.6 m). Since the scene is procedural, the finish applies to the whole sector; the review of the image pair decides whether it is kept, adjusted or removed.
- **Performance:** the passenger view now uses static batching (D-026), with the number strips and the board outside the atlas (full resolution). Result in the two-minute rehearsal: `docs/phases/PHASE_1_BLOCK5_REPORT.md`.
- **Out of scope:** AutoCAD or Blender, reserved for a specific geometric or visual need.

## D-030 · 2026-12-08 · **accepted** (Work, 2026-12-08; PR #15 merged at `46b0fee`) · Build and configuration identity in exports; CSV and data dictionary
- **Context:** `meta.appVersion` was the only identity of a session, and different builds exported the same label: `8a91a40` and `9a9b1ec` give `0.2.2-b2`; `322beee` and `e74552e` give `0.2.3-rehearsal.1`. R5 calls for open export with a dictionary; R7, for reproducibility.
- **Build identity (`meta.build`):** full commit, UTC build date and tree state (`treeClean`, `dirtyPaths`), injected by `vite.config.ts` at build time. Outside a Vite build, for example in unit tests, they are `unknown`/`null`. The researcher panel shows the same values as the export.
- **Configuration identity (`meta.config`):** SHA-256 of the canonical JSON (sorted keys) of the scenario, of the check-in configuration and of the parameters, plus the already existing floor plan hash and an `effectiveHash` of the four. The session identifier and the participant are not included: two sessions with the same configuration give the same hashes.
- **Schema `airport-hri-lab/session@0.2`:** adds `meta.build`, `meta.config` and the attempt of each pose (`poses[].attempt`); the other fields do not change. In `session@0.1` files those data appear as **unknown** (`unknown`), never assumed. Compatibility in `docs/DATA_DICTIONARY.md` §3.
- **CSV:** three tables per session (events, poses and attempts), with the session, build and configuration identifiers in each row, units in the column names and an `origin` column (`participant`, `robot`, `moderator`, `system`, `sim`, `derived`). They are downloaded from the researcher view or with `tools/export/session-to-csv.ts`, which also converts 0.1 files.
- **Data dictionary:** `docs/DATA_DICTIONARY.md`. The test `tests/unit/dataDictionary.test.ts` fails if an undocumented field, column or event type is exported. It runs through a session that emits the simulator's 23 event types.
- **Defect fixed when computing the effective configuration — behavior change with respect to `e74552e`:** the application also passed the check-in configuration to the A/B mission. The isolation approved in `6361cc9` covered the rendering, but the queue belts and kiosks, invisible in A/B, blocked its navigation grids. Now the configuration only takes part if the scenario declares it (`checkinId`): the A/B mission uses it neither in navigation nor in its identity (`checkinId: null`). **In the A/B mission the passenger can once again walk through where those invisible belts and kiosks were.** The robot's routes do not change.
- **Attempt of each pose (Work's review of `bd24dcd`):** each pose records the attempt current when it was captured (`poses[].attempt`) and the CSV uses it as is. The previous event-based derivation assigned the pose captured at the instant of a restart to the new attempt. For files without that data, the reconstruction from restarts and the `unknown` cases are in `docs/DATA_DICTIONARY.md` §3.1.
- **Startup without external access (F1-13):** an E2E test that blocks any host other than the local server and runs through the mission and exports in both scenarios; it requires that no external request be attempted.

*F.2 closure (2026-12-13):* the figure of 23 event types is kept as written. It could not be reproduced: at the commit of its acceptance (46b0fee) the push calls of src/ use 25 distinct types (counted with the rule of the architecture verifier) and the data dictionary names 24. The final version has 45 (architecture-verification.json).

## D-031 · 2026-12-08 · **accepted** (Work, 2026-12-08; PR #16 merged at `f8b3ee5`, head `ed2e313`) · Adaptive following and collisions as optional conditions
- **Context:** Work's decisions of 2026-12-08 (`docs/phases/PLAN_CIERRE.md` §7). Fixed guiding is the historical behavior and remains the default.
- **Two independent settings** in `params` (and therefore in `config.paramsHash`, in `meta.conditions` and in all exports). In the passenger view they are selected with `?following=adaptive` and `?collisions=on`:
  - `following.mode`: `fixed` (default) or `adaptive`.
  - `collisions.mode`: `off` (default) or `on`.
- **Adaptive following:**
  - If the separation between the centers of the robot and the passenger in the plane exceeds **6 m** for **2 continuous s**, the robot stops in place and shows «Te espero aquí». State `waiting_passenger`, event `robot.follow_lost`.
  - With **3 m or less** for **1 continuous s**, «Reanudar» ("Resume") is enabled (`robot.follow_recovered`). **There is no automatic resumption.** When «Reanudar» is pressed, the robot continues guiding (`robot.follow_resumed`).
  - **Recovery is revocable (review of 4b041ce):** if, with «Reanudar» already enabled, the passenger again exceeds 3 m before pressing it, «Reanudar» is withdrawn (`robot.follow_recovery_revoked`), the counter returns to 0 and another continuous second at 3 m or less is needed. The robot keeps waiting in place.
  - The robot does not go back to look for the passenger.
  - A manual pause (`paused`) neither starts the wait nor is cleared when the distance is recovered.
- **Collisions:**
  - Declared footprints: robot 0.275 m (`robotNav.footprintRadius`) and passenger 0.25 m (`passengerNav.footprintRadius`). The passenger cannot enter the robot's footprint, but can always move away; the passenger is never pushed or teleported.
  - **Check of the actual movement (review of 4b041ce):** before applying each displacement, the robot checks the point it would reach. If that point is closer to the passenger than the sum of footprints plus 0.3 m and the move also brings it closer, the displacement is not applied: the robot stops (`blocked`, event `robot.blocked` with `reason: passenger_in_path`). Moving away is always allowed.
  - This replaces the ±70° frontal zone of the initial proposal. That zone let the robot advance during a turn toward a passenger who was to one side: Work reproduced a 0.476 m separation with a 0.525 m sum of footprints. The `frontHalfAngle` parameter is removed.
  - The robot continues on its own when the next displacement is no longer rejected; while it is blocked, an additional 0.2 m (`releaseMargin`) is required to avoid toggling at the limit (`robot.unblocked`, `reason: passenger_clear`).
  - A manual pause replaces the block (`robot.unblocked`, `reason: manual_pause`).
- **Configurable simulator assumptions**, not specifications of real sensors. The distance is between centers in the plane. The timers use the simulation clock in fixed 50 ms steps: they are evaluated once per step, after moving the passenger and before moving the robot, and a step that does not meet the condition resets them to 0.
- **Three distinct stops:** manual pause (`paused`), distance wait (`waiting_passenger`) and proximity block (`blocked`), each with its own state, events and appearance on the robot.
- **Data:**
  - The wait and the block do not add errors, do not close the attempt and **do not subtract** time from the task. The per-attempt summary reports waits, blocks and their duration separately (`follow_waits`, `follow_wait_ms`, `blocks`, `blocked_ms`).
  - The success rule does not change: correct destination requested and 3 s in its zone (D-019).
  - **Cut-off instant (review of 4b041ce):** each export records `exportedAt` (`t_elapsed`, `t_real`, `t_wall`). A wait or block still open in the open attempt is measured up to `exportedAt.t_elapsed`. Exporting neither closes the attempt nor adds events, so a later export measures again from the start of the interval to its own cut-off and does not count time twice. The intervals of a closed attempt end at closure and do not change between exports.
  - Earlier files do not record the conditions: they appear as `unknown`. Nor do they have `exportedAt`: their open intervals are reported as `null` in JSON and `unknown` in CSV, never as 0 (`docs/DATA_DICTIONARY.md` §4.1).
- **Consequence:** since `params` now includes the two settings, the `paramsHash` of a session with fixed guiding and without collisions differs from that of block 6 sessions, even though the behavior is the same.

## D-032 · 2026-12-08 · **accepted** (Work, 2026-12-09; PR #17 merged at `656b20d`, head `14855a7`) · Keyboard walkthrough, scoped accessibility review, state catalog and inspection mode
- **Context:** Work's authorization of 2026-12-08 for block 8 (`PLAN_CIERRE.md` §5.3; F2-2, F2-3, F2-8; C01, C02, C03; R10). The academic version remains `8a91a40`; the results of this block are identified by the build commit and stored separately.
- **Passenger panel from a pure model** (`src/apps/shared/kioskModel.ts`): title, texts and buttons of each screen. Both the component and the catalog use it, so the catalog lists what the participant sees. The texts do not change.
- **Focus after a screen change:** if focus was lost with the previous buttons, or was already on the panel, it moves to the **panel** (`tabindex="-1"`, no ring) and the next Tab reaches its first button. A button is not focused because that would highlight one option: in T-A, «Mostrador A» ("Counter A") is the correct answer and the first in the list. Focus is never taken away from another control. With a mouse there is no visible change.
- **Reading order:** the overlaid elements go in a container in the order task → controls → check-in board → robot panel. This matches the visual order on wide screens (left to right) and on narrow ones (one column).
- **Two-color focus indicator** (technique C40): yellow halo `#f2c14e` next to the control and a `#0b1626` ring around it; contrast between the two 10.8:1.
- **Contrast fixes** detected by axe-core or by calculation: boarding pass header (4.03:1 → 4.95:1), `system` events in the researcher view (3.46:1 → 5.35:1), test speed notice (3.43:1 → 5.55:1).
- **Narrow screens (320 px):** the task card stays above the robot panel (previously the panel covered it and hid «Empezar» ("Start")), and the panels stack in a scrolling column.
- **Panel title as an `aria-live="polite"` region:** it announces the screen change. It has not been verified with a screen reader.
- **State catalog** (`src/apps/inspect/stateCatalogue.ts`, 23 entries ST-01…ST-23; the S- prefix already identifies sources): each entry is built with the real mission and declares the robot state, the panel screen and the attempt. `docs/STATE_CATALOGUE.md` is generated from the code (`npm run catalogue`) and a test fails if it does not match or if any robot state or screen is missing.
- **Inspection mode** (`?view=inspect`, `?view=inspect&state=ST-xx`): direct access to each entry with the 3D scene and robot B, a «sin color» ("no color") view (grayscale) and an observation view. **It is not a session:** the simulation does not advance, it does not take the window lock, it does not open the channel to the researcher, and the panel buttons do not act.
- **Test tool:** `@axe-core/playwright` 4.14.1 as a development dependency (MPL-2.0 license; not included in the build). It only covers an automatable part of WCAG and does not demonstrate conformance.
- **No changes** to the simulation, the exported data, the `session@0.2` schema or the academic mission.
- **Rehearsal:** the script `tools/bench/defense-rehearsal.ts` now stores the exact closure of each attempt from `system.attempt_closed` (Work's request after `ed2e313`).
- **Discarded alternatives:**
  - Focusing the first button of each screen: faster with a keyboard, but it highlights one option.
  - An inspection mode with active buttons: the state would no longer be the cataloged one.
- **Work's review of `9266fc0`** (2026-12-09):
  - **Task card as a modal dialog:** `aria-modal`, focus stays inside with Tab and Shift+Tab, and the rest carries `inert`. While it is open, neither shortcuts nor movement act. This is a behavior change: in `8a91a40` and up to `0.2.3-rehearsal.1` the passenger could walk behind the card, so the attempt could start from a position other than the starting point; since `0.3.0-b8` it always starts at the starting point.
  - **Researcher grid:** columns and rows with `minmax(0, …)`. The 3D canvas kept its previous width when the window was narrowed or zoomed to 400%.
  - **Single-key shortcuts (WCAG 2.1.4):** they can be disabled with a checkbox or with `?shortcuts=off`; by default they remain enabled. Shift + ←/→ is the alternative sidestep to Q/E. Logging: `meta.input.singleKeyShortcuts` (initial value), event `participant.shortcuts_changed` and CSV column `single_key_shortcuts`. It is an interface setting: it is not included in the hashes. Additive field: the schema remains `session@0.2`.
  - **Robot B screens:** button background `#c23f25` (approved by Work). Screens and printed label **without tone mapping**: with tone mapping, the rendered contrast was 3.75:1; without it, it is 5.17:1. Their appearance now matches the design colors.
  - **Panel status region:** the visible title and message (`role="status"`, `aria-atomic`). It announces the change in availability of «Reanudar» and does not repeat the message. The remaining distance is left out.
  - **Version label** `0.3.0-b8` (approved by Work). The identity remains in `meta.build` and `meta.config`.
  - **Inspection mode:** «Pantalla del robot de cerca» ("Robot screen up close") view for reading and measuring the front screen.
- **Work's review of PR #17** (2026-12-09):
  - **Accepted:** robot B screens without tone mapping.
  - **Accepted as a rule of the current protocol** (since `0.3.0-b8`): no movement or shortcuts before «Empezar». The academic reference `8a91a40` does not change. In `8a91a40` and up to `0.2.3-rehearsal.1` the passenger could walk behind the card, so the attempt could start from a position other than the starting point; since `0.3.0-b8` it always starts at the starting point.
  - **Correction:** the controls end before the robot panel and grow upward. At 1280 × 720 in check-in, the panel covered the shortcuts checkbox. Full-visibility test between 641 and 1920 px.
  - **VoiceOver:** pending a manual check by Fabricio before the defense. «región de estado actualizada y verificada automáticamente» ("status region updated and automatically verified") is distinguished from «mensaje escuchado con VoiceOver» ("message heard with VoiceOver"), and no accessibility conformance is claimed.

*F.2 closure (2026-12-13):* 23 catalogue entries was the figure of its block (14855a7 has 23 ST entries); the final version has 32 (src/apps/inspect/stateCatalogue.ts).

## D-033 · 2026-12-10 · **accepted** (Work, 2026-12-10; PR #19 merged at `8feea4f`, head `cdbe5e5`) · C09 «Mago de Oz» ("Wizard of Oz") mode: operator in another window, closed script and mixed interaction
- **Context:** Work's authorization of 2026-12-10 for block 9 (C09; F3-1…F3-3; R6, R12; D-007). The academic version `8a91a40` and the default mission do not change.
- **Scope:** C09 mode is optional (`?mode=wizard`) and exists only for the A/B mission, task T-A, fixed guiding and collisions off. Any other combination is rejected **before** the session is created: a notice in the passenger view and an error in the simulation.
- **Channel set by Work: mixed interaction.**
  - The request is **oral** and the operator hears it in the room.
  - The response is **written** on the robot screen.
  - No speech recognition, LLM or external services. Speech understanding is **simulated** by the operator (R12).
  - Recorded as `meta.conditions.channel = oral_request_written_response`.
- **Closed script** (`src/data/wizard/c09.script.json`, `c09-v2` since the review of PR #19; `c09-v1` at `58df637`, validated with zod). Instruction, card, branches and responses as set by Work:
  - **Clear request for A:** A is processed without clarification.
  - **Clear request for B:** B is processed without correcting it toward A, and the discrepancy with the task is logged (`system.request_target_discrepancy`).
  - **Ambiguous request:** «¿A qué mostrador quieres ir?» ("Which counter do you want to go to?"); if it remains ambiguous, «Dime la letra de tu mostrador» ("Tell me the letter of your counter"); if the participant still does not specify, the **on-screen way out** «Puedes elegir tu mostrador en la pantalla» ("You can choose your counter on the screen"), with the list of counters. The on-screen way out **does not count as a clarification** (review of PR #19).
  - **Off-task request** (does not ask for a counter): «Puedo ayudarte a llegar a un mostrador. ¿A qué mostrador quieres ir?» ("I can help you get to a counter. Which counter do you want to go to?"), logged separately. It is not a participant error (Work, review of PR #19).
  - **Destination outside the catalog:** «En esta prueba puedo acompañarte al mostrador A o al B. ¿A cuál quieres ir?» ("In this test I can accompany you to counter A or B. Which one do you want to go to?"); then the branches continue.
- **Clarification cycle** (Work, review of PR #19): the n-th ambiguous request of the cycle receives the n-th step of the ambiguous branch: two clarifications and then the on-screen way out, which is maintained. The counter is kept even if out-of-catalog or off-task requests are interleaved, and returns to 0 when a destination is processed.
- **Operator view** (`?view=operator`, another window; F3-1):
  - **Manual** turn start and end marks, declared as such in the data: they are not detected speech times.
  - Free-text transcription and notes, which are never shown to the participant.
  - Classification into four categories.
  - Response only from the script, with the prescribed one highlighted. A different response requires confirmation and is logged as an operator error (`operator.error`, `script_deviation`).
  - Final explanation, with the attempt closed.
- **The participant keeps «Guíame»:** processing a destination only shows the existing confirmation. The C09 welcome screen does not offer «Pedir ayuda», because the request is oral.
- **Logging (F3-2, F3-3):**
  - New actor `operator`.
  - Three distinct records:
    - the transcribed request (`operator.request_transcribed`, `origin: manual_transcription`);
    - the operator's decision (`operator.request_classified`, `operator.response_selected`);
    - the response actually presented (`robot.response_presented`, with the latency from the end of the turn on the real clock).
  - Operator errors, rejected commands and notes, kept separate from the participant's.
- **Isolation:** each operator command names the session, attempt and turn, and is validated by the passenger's simulation. The following are rejected and logged:
  - a command for another session, including that of a reloaded tab;
  - a repeated command identifier;
  - a command for another attempt or for an earlier turn;
  - a step that is impossible at that moment.
- **Configuration identity:**
  - `params.control = {mode, channel, scriptId}` **only in C09 sessions**. Scripted sessions keep their previous `params` and therefore their previous `paramsHash` and `effectiveHash`.
  - `meta.config.wizardScriptId` and `wizardScriptHash`; the script hash is included in `effectiveHash` only in C09.
  - `meta.conditions.control` and `channel`.
  - `meta.automatedTest` flags automated-test sessions.
  - Additive fields: the schema remains `session@0.2`.
  - CSV: new columns (`na` outside C09, `unknown` in earlier files) and the `…_turnos.csv` table.
- **C09 final explanation:** the operator shows it when the attempt ends. Text **approved by Work** (2026-12-10), which includes the option to withdraw the data: «Gracias por participar. En esta prueba, una persona del equipo escuchaba tus peticiones y seleccionaba las respuestas escritas y el destino del robot. El robot no reconocía tu voz automáticamente. Puedes hacer preguntas y, si prefieres que no utilicemos tus datos, comunicárselo ahora a quien modera.» ("Thank you for taking part. In this test, a member of the team was listening to your requests and selecting the written responses and the robot's destination. The robot was not recognizing your voice automatically. You can ask questions and, if you would prefer that we not use your data, let the person moderating know now.")
- **The «voz simulada» ("simulated voice") label** appears in the operator view, the researcher view, the data and the final explanation. It does not appear in the participant view during the task, because R6 requires that the operator not be given away.
- **Discarded alternatives:**
  - Having the operator press «Guíame»: excluded by Work.
  - Free text to the participant: excluded by R6 and by Work.
  - Speech recognition: out of scope (R12).
- **Work's review of PR #19** (`58df637`, 2026-12-10):
  - **Note with turn:** a note is addressed to a turn (0 before the first); a late command for an earlier turn is rejected with reason `stale_turn`.
  - **Discrepancy per turn and by final classification:** it is logged once per answered turn, when the response is presented, based on the last classification. All revisions remain in the events; a correction before responding does not count as a wrong request by the participant.
  - **Separate decision and presentation:** `operator.response_selected` is the decision and its application to the screen state (same instant in the simulator). `robot.response_presented` is emitted by the **passenger view** when its HTML panel has been painted with the response, after the frame that paints it; once per response, with duplicates rejected and logged. Two latencies: up to the decision and up to the paint confirmation. Limits: the 3D screen is not measured, and it is not shown that the participant has read the response.
  - **Provenance of the participant error:** in C09, `participant.error` carries `provenance` (`participant_choice`, `operator_route` or `operator_route_after_deviation`) and `operatorTurn`. The confirm action is kept; an error after an operator deviation is not interpreted as a wrong oral request. The scripted mission does not add these keys.
  - **Names and counts:** the on-screen way out is counted separately from clarifications; «turnos posteriores a una aclaración» ("turns following a clarification") replaces «reformulaciones» ("rephrasings"), which is reserved for a coding of what was said.
  - **C09 welcome:** without «Pedir ayuda» (accepted). Robot B's printed label says «Pide ayuda hablando» ("Ask for help by speaking") only in C09, and the initial card does not invite touching the screen before speaking.
  - **Version label** `0.4.0-b9`, approved by Work; commit, hashes and export compatibility unchanged.

*F.2 closure (2026-12-13):* erratum. «Four categories» describes the first script, c09-v1 (58df637). The script accepted with this decision (cdbe5e5) is c09-v2, with five categories: clear_A, clear_B, ambiguous, out_of_catalogue, off_task.

## D-034 · 2026-12-11 · **accepted** (Work, 2026-12-11, technical sign-off on `2b70b6c`; replayer limits and the estimated nature of the finish retained) · Session replayer and scoped visual finish
- **Context:** closure of the simulator (Work, 2026-12-10): block 10 grouped with the replayer (C10; F3-4, F3-5; R8), scoped visual finish, documentation for Claude Desktop and final validation. The default mission and the academic reference `8a91a40` do not change.
- **Replayer** (`?view=replay`, pure `src/sim/replay/replay.ts` and `src/apps/replay/ReplayApp.tsx`):
  - Loads an exported JSON (`session@0.1` or `0.2`) in the browser. Rejects files from another floor plan or files that are not sessions.
  - **It does not re-simulate:** it reconstructs each instant by folding the events up to that instant and reading the poses at 5 Hz.
  - **Fidelity declared per data item:** `exacto` (events and pose samples), `interpolado` (poses between two samples of the same attempt, linear), `mantenido` (last sample), `estimado` (remaining distance: straight line to the stop of the requested destination) and `no registrado` (planned route, 3 s wait timer, participant camera, key presses).
  - After a restart, robot and passenger are placed at their starting positions: exact at the instant of the restart and «mantenido» ("held") until the first sample of the new attempt (review of PR #20). In files without `poses[].attempt` the attempt of each sample is reconstructed from the restarts; the sample taken at the instant of a restart is ambiguous and is not used; there is never interpolation across attempts.
  - The passenger's zone follows the simulation's rule for shared queues: task target, last requested destination and then another matching destination (review of PR #20).
  - **Declared compatibility:** the texts of the panel and of the robot screens are the ones the participant saw only in files from `0.3.0-b8` and `0.4.0-b9` (same text code). With earlier files, including the reference `8a91a40` (same floor plan, different interface), the replayer loads the session, reconstructs the file's screens, states and positions and **warns** that the texts shown are the current ones and not historical evidence. The file's configuration is compared **by hash** with that of this version (floor plan, scenario, check-in when used and C09 script when the session is C09), with the same `hashOf` as the exports: a difference is rejected even if the identifier matches; a missing hash is declared unverified and the texts are no longer taken as exact (review of `e468fe5`).
  - The passenger panel and robot B's screens are reconstructed with the **same code** as the live view (`kioskModel`, `robotLookFor`) from the reconstructed state: same title, message and buttons.
  - Playback on the real clock scaled by a speed (×0.5 to ×4), pause, time scrubber, jump to the previous or next event, and event list.
  - **Original / reconstructed comparison** (F3-5): an E2E test captures moments of a live session at ×1, exports the JSON and compares the same instants in the replayer; the result is saved in `docs/samples/c10/comparacion-original-reconstruido.json`. The unit tests compare all 50 ms steps of four sessions.
- **Scoped visual finish** (no changes to geometry, navigation or the draw-call budget; no shadow maps):
  - Floor: cooler gray stone with subtle joints and veining (procedural texture), roughness 0.5.
  - Light: less flat ambient light, a more intense warm main light and cool fill from the glazed facade; a faint backlight. Estimated intensities (D-029).
  - Islands: dark satin top cap and a lighter body.
  - Compañero: glossier shell and satin plinth. **Finish only:** the design and dimensions of D-024/D-025 do not change.
  - References: the texts of D-029 and the press photographs of the Incheon robot (`assets/reference-private`, not published), only as a hint for the general finish (glossy white robot, polished floor); **the form** of the real robot **is not reproduced** (D-024).
  - Comparable screenshots with the same camera: `docs/screenshots/visual-before/` and `visual-after/`.
- **Discarded alternatives:**
  - Re-simulating from the events for playback: it would give positions different from those recorded and would hide what is in the file.
  - Shadow maps: they would double the draw calls and put M-7 at risk.


## D-035 · 2026-12-12 · **accepted** (Fabricio, 2026-12-12, during phase E; registration by Work pending) · Repository language: English
- **Context:** during phase E (visual identity and presentation of the research repository), Fabricio asked for the whole repository to be in English. The scope Fabricio chose:
  - everything except what is frozen;
  - a complete Spanish entry point (`README.es.md`);
  - the documents translated and their originals kept;
  - the sheets regenerated in English.
- **Decision:**
  - English for the project documentation (Markdown), for the text produced by the documentation tools (sheets, generated documents, validation JSON, architecture diagrams, floor-plan figures) and for the messages of those tools.
  - The Spanish original of every translated Markdown document is kept verbatim in `docs/history/es/`, at the same relative path (see `docs/history/README.md`).
  - `README.md` is English and `README.es.md` is its complete Spanish version.
  - The code conventions do not change (code, identifiers, comments, tests and commits were already in English).
  - This replaces the documentation-language clause of D-012. D-012 keeps its own status, which is pending Work.
- **What stays in Spanish, and why:**
  - **The frozen simulator** (`src/`, `tests/`, tag `final-2026-12-11`), with its user interface and its data: `label.es` labels, scenario ids such as `facturacion`, and CSV file names such as `_eventos.csv`.
  - **The texts the simulator produces:**
    - `docs/STATE_CATALOGUE.md`, which a test compares with the code;
    - `docs/samples/`, with the exported sessions and `LEEME.md`, written by tests;
    - `bench/results/`;
    - the screenshots of the application.
  - **UI strings quoted in the documents:** kept in «…» with an English gloss.
  - **Sources and references:** the canonical Excel source register, the titles of cited works and literal quotations.
  - **Internal names inside binary models that are not rebuilt:** the collections, cameras and lights of `companero.blend` and of the T4 `.blend` files of the private release, and the `(sin nombre)` group paths of the T4 GLB inventories. The Blender scripts keep those names, so each script still matches its file.
  - **Generators that also write frozen data or simulator files:**
    - `tools/floorplan/compile.ts`, which writes `src/data/floorplans/…`;
    - the simulator tools `tools/bench` and `tools/catalogue`, the latter producing `docs/STATE_CATALOGUE.md`.
  - **The proposal C figure and its compiled JSON** (`docs/floorplans/comparison/t4-p2-proposal-C*`, 2026-12-02, D-021). Regenerating them with the final code would change their data, not only their language: with the same `ckbTop` = 43 the final code gives robot routes of 35.87 m to A and 35.95 m to B, against the recorded 35.51 m and 35.6 m. They are kept as recorded, and the discrepancy is reported for the phase F audit.
- **Consequences:**
  - **Sheets:** they keep their revision letter and date. The translation changes the language of labels and notes, not geometry, dimensions or values; the Spanish sheets are those of commit `b98294b`.
  - **Tools that read the wording of the documents:** the architecture verifier, the audit verifier and the regressions changed in the same step. Their results did not change: 186/186, 28/28, and every regression OK with the same failing checks.
  - **Anchors:** links to headings whose slug changed with the translation were remapped with `tools/docs/i18n/remap-anchors.ts`.
  - **Documents approved by others** (Maestro v1, source register export): the Spanish original in `docs/history/es/` is the approved text, and the English version is a translation of it.
- **Alternatives discarded:**
  - Bilingual documents: they double the maintenance.
  - Translating the user interface of the simulator: it would change `src/` and the tagged version.

## D-036 · 2026-12-16 · **accepted** (Fabricio, 2026-12-16, after ChatGPT Work's review of v0.3 and of the PR #25 diff) · Enhanced Edition: Master Plan v1.0
- **Context:** after the Academic Edition v1.0, a new stage upgrades the visual quality of the *interactive* simulator (Blender, glTF, real-time rendering). Plan: `docs/enhanced/MASTER_PLAN.md` (v1.0, approved; G.0 closed on 2026-12-16).
- **Decision:** modular architecture Blender → GLB → three.js driven by the plan (kit modules placed and instanced from the floor-plan JSON; HRI and wayfinding surfaces stay code-driven); a `legacy` mode that is the Academic Edition scene; three profiles `performance`, `balanced`, `cinematic`; separation between representation and functional logic; offline operation (R15). Work on `enhanced/photorealistic-simulation` (created from `f6c7a3d`), by branches and PRs; nothing of the Enhanced Edition reaches `main` before G.7.
- **Unchanged:** academic tags, releases and rulesets; `src/data`; the behaviour of the simulation (only the `src/sim` changes listed in EG-1 of the plan, each with its test).
- **The eleven decisions of the plan** are recorded as D-037 … D-047 (P-1 … P-11).

## D-037 · 2026-12-16 · **accepted** (Fabricio) · Enhanced P-1: scope in the traceability matrix
A specific row «Enhanced visual environment» in `docs/TRACEABILITY.md`, tied to Maestro §6 and to cases C01, C03, C06 and C10; its criteria are EG-1 … EG-12 of the plan.

## D-038 · 2026-12-16 · **accepted** (Fabricio) · Enhanced P-2: development toolchain
Only the strictly necessary development tools, pinned, licences recorded: Blender 5.3.1 (already installed), `@gltf-transform/core|extensions|functions` 4.5.1, `meshoptimizer` 1.2.0, `gltf-validator` 2.0.0-dev.3.10, isolated in `tools/enhanced/package.json` (not bundled). KTX-Software is installed when needed in G.2. No new runtime dependency: the decoders come from the installed `three` 0.187.0.

## D-039 · 2026-12-16 · **accepted** (Fabricio) · Enhanced P-3: profile of pilot and study sessions
Explicit and mandatory selection of the graphics profile in `pilot` and `study` sessions; `balanced` recommended once validated, `performance` as alternative; `legacy` remains available as the academic reference. Enforced when the Enhanced profiles become usable for sessions, together with D-040.

## D-040 · 2026-12-16 · **accepted** (Fabricio) · Enhanced P-4: graphics profile in the exported data
The profile, its version and a verifiable identifier of the visual resources are recorded in the session (plan §5.10), with compatibility with Academic Edition sessions and Replay preserved. The profile cannot change during a session.

## D-041 · 2026-12-16 · **accepted** (Fabricio) · Enhanced P-5: own material only
Exclusively own models, materials and textures for Enhanced v1.0, without prejudice to the software dependencies and their licences.

## D-042 · 2026-12-16 · **accepted** (Fabricio) · Enhanced P-6: facade module
9 m primary facade module (T-13, a 2002 design-phase document), distinguishing the primary structure from secondary subdivisions (the latter a SIMULATION ASSUMPTION); to be confirmed visually in G.2. `legacy` keeps the ≈ 3 m mullions of v1.0.

## D-043 · 2026-12-16 · **accepted** (Fabricio) · Enhanced P-7: hybrid storage
Light resources in Git, heavy resources in immutable releases fetched and verified by SHA-256; reproducible installation; offline execution after installation; `legacy` and `performance` work from a clone alone.

## D-044 · 2026-12-16 · **accepted** (Fabricio) · Enhanced P-8: documented visual fixes
The documented observations (T4-OBS-1…4, OBS-1…3) are corrected only in the Enhanced Edition; `legacy` keeps v1.0. Fixes affecting HRI signals (T4-OBS-3, OBS-2) are perceptual changes, documented in `docs/enhanced/PERCEPTUAL_CHANGES.md`.

## D-045 · 2026-12-16 · **accepted** (Fabricio) · Enhanced P-9: robot screen resolution
The original resolution of Compañero's screens (512 × 352; label 512 × 104; pennant 192 × 256) in every research session; higher resolution only in Cinematic captures and recordings.

## D-046 · 2026-12-16 · **accepted** (Fabricio) · Enhanced P-10: the main version
The Enhanced Edition may become the main version of the repository only when it is completely validated (G.6) and its publication is authorised (G.7); the academic tags and releases stay intact.

## D-047 · 2026-12-16 · **accepted** (Fabricio; applied by PR #25, merged at `f6c7a3d`) · Enhanced P-11: licence of the published Blender Python scripts
GPL-3.0-or-later for the published scripts that use the `bpy` API (LICENSE section 8), including every earlier version (commits, branches, tags and generated source archives); all rights reserved for every other original contribution; third-party licences respected. New `bpy` scripts are added to LICENSE section 8 in the PR that publishes them (G.1: `tools/enhanced/blender/build_kit_module.py`).

## D-048 · 2026-12-16 · **accepted** (Master Plan v1.0 §5.11, approved by Fabricio on 2026-12-16; applied in G.2) · Enhanced: collision band for the geometric validation
SIMULATION ASSUMPTION: the collision band is 0–2.00 m above the floor (tallest actor: Compañero's pennant top at 1.95 m, B_DIMENSIONS; passenger avatar up to 1.75 m; 0.05 m margin). Only kit geometry inside the band is a functional envelope (category A); geometry above it (roof, tree node and arms, signs) is overhead (category B or C) and may cover walkable cells. Navigation, collisions and the grid stay those of the plan and the check-in configuration; the band is used only by the checks of the Enhanced kit (`tools/enhanced/build-assets.ts`, `tests/unit/enhanced/pilot.test.ts`).

## D-049 · 2026-12-18 · **applied** (Master Plan v1.0 §5.10, P-4 approved by Fabricio; G.6) · Enhanced: graphics identity of every session
Exported sessions move to `airport-hri-lab/session@0.3`: `meta.graphics` records the profile selected and effective, the profile version, the selection source, the SHA-256 of the resource manifest and of every Enhanced file actually loaded (verified before drawing), the render conditions of the passenger canvas and every fallback with its moment (`t_elapsed`) and cause; `meta.conditions.graphics` and four CSV columns (`graphics_*`) carry it to the tables; events `system.graphics_identity`, `system.graphics_fallback`, `system.graphics_change_rejected`. The profile is fixed for the page's lifetime and the session refuses a change. The researcher view shows the session's graphics condition and warns when it renders with another profile or when a fallback broke the condition. Replay renders with the recorded profile, reproduces recorded fallbacks from their moment and declares its fidelity (`exacto`, `aproximado` with the differences in versions or resources, or `legacy`). Files 0.1/0.2 (Academic Edition) stay readable: graphics `unknown` in the CSV, the v1.0 scene in Replay. Data dictionary §1.10. Consequence: the experimental-use notice of the Enhanced profiles is removed only once P-4 is verified (G.6 validation).

## D-050 · 2026-12-18 · **applied** (Fabricio's G.6 instructions, 2026-12-18) · Enhanced: profiles of the first Enhanced release; Performance disabled
`balanced` is the Enhanced profile for studies; `cinematic` is for demonstrations and recordings (the page says so); `legacy` stays the academic reference and the default. `performance` is **disabled** in the first Enhanced release: a request for it (`?gfx=performance` or `VITE_HRI_GFX`) draws the v1.0 scene and says so; it is not presented as validated and its §8.2 budgets are not relaxed. Reason: in G.3–G.5 it drew the Enhanced kit and exceeded programs (24 > 20), triangles (184 k > 150 k) and texture memory (> 48 MB). Investigation of the 48 MB budget against the 83 MB measured for `legacy`: (1) the estimator counted every mesh of the scene graph, including the hidden originals kept by `StaticBatch` and the v1.0 objects hidden by the kit, which are never drawn or uploaded; it now counts visible meshes only (`FrameProbe.memoryEstimate`, the whole-graph figure kept as `allMeshes`): `legacy` 59.6 MB (passenger, check-in scenario); (2) those 59.6 MB are the v1.0 canvas signage (island and block signs 2048 × 680, departures board 2048 × 770, number strips 3840 × 144…), estimated as RGBA8 with mipmaps. So no profile that keeps the v1.0 signage at its resolution can meet 48 MB; the only remaining lever (lower-resolution signage or a sign atlas) changes text legibility (H-8, P-9) and is not a low-cost optimisation. Reopening requires a recalibrated budget or a validated signage change, by decision.

## D-051 · 2026-12-18 · **accepted** (Fabricio, G.6 instructions) · Enhanced: Compañero keeps its v1.0 geometry (scope reduction)
The Blender-modelled shell of Compañero foreseen by the Master Plan (§7.3) is not built for the first Enhanced release. Compañero keeps the v1.0 geometry (`buildConceptB`) with the industrial refinement made in code (`src/scene/enhanced/companion.ts`: seams, collar, bumper, grille, K6 materials) — perceptual changes PC-G5-1, PC-G5-2 and PC-G6-2, each with its records and checks. G.6 fixes: the upper seam moved from the rounded top of the shell (where it drew a broken line) to its straight part; seams and bumper follow the v1.0 surfaces at every height (the bumper no longer floats over the rounded plinth), 1.5–3 mm proud, no coplanar faces, flat-shaded; the collar sinks into the shell all round.

## D-052 · 2026-12-19 · **accepted** (Fabricio, authorisation of the publication of the Enhanced Edition v1.0) · Enhanced: publication conditions
**Context.** G.6 closed the validation of the frozen candidate `9adac1d` and G.7 prepared the release; four decisions stayed with Fabricio (ENHANCED_G6_REPORT.md §6, ENHANCED_G7_REPORT.md §4).
**Decision.** (1) `balanced` is approved for new controlled studies, as an explicit graphics condition recorded in every session (P-4, D-049); the approval does not imply validation with participants nor a demonstrated experimental equivalence with `legacy`. (2) The GN-1 margin of shader programs (25 of 30, 17 %) is accepted; the original budgets of Master Plan §8.2 are kept. (3) `cinematic` stays reserved for demonstrations and recordings; `performance` stays disabled (D-050). (4) The documented reductions of the §8.3 benchmark protocol (G.6 §2.3) are accepted and are not to be presented as an integral execution of the original protocol. The publication: PR #31 merged into `main` with a merge commit, tag `enhanced-edition-v1.0` on that commit, release with the notes of `docs/enhanced/RELEASE_NOTES_v1.0.md`, tag protected; the academic tags and releases untouched.
**Alternatives.** Keep `balanced` as «available» without study use until a participant study (rejected: there is no participant study planned yet, and the condition is recorded in the data); re-run the §8.3 protocol in full and headed (rejected by Fabricio: no more long runs).
**Consequences.** `docs/DATA_DICTIONARY.md` §1.10 documents the meaning of `meta.graphics.status`; the READMEs, the release notes and the changelog drop the «release candidate» wording; `CITATION.cff` carries the Enhanced version and release date and keeps the Academic citation (Master Plan §15.4).

