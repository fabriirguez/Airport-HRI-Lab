<p align="center">
  <img src="docs/assets/branding/branding.png" alt="Airport HRI Lab: conceptual branding illustration with the robot Compañero in an airport terminal (not a capture of the simulator)" width="320">
</p>
<p align="center"><sub>Conceptual branding illustration, not a capture of the simulator · <a href="docs/assets/branding/README.md">Provenance</a></sub></p>

<p align="center"><b>English</b> · <a href="README.es.md">Español</a></p>

<p align="center">
  <img src="docs/assets/readme/badges/version.svg" alt="final version: final-2026-12-11 · 7976663">
  <img src="docs/assets/readme/badges/unit-tests.svg" alt="unit tests: 252/252 passed">
  <img src="docs/assets/readme/badges/e2e-tests.svg" alt="end-to-end tests: 122/122 passed · bee9bbb">
  <img src="docs/assets/readme/badges/performance.svg" alt="p95 frame time · M2: 17.6–17.7 ms">
  <br>
  <img src="docs/assets/readme/badges/doc-coverage.svg" alt="documentation coverage: 94/94 visible elements">
  <img src="docs/assets/readme/badges/architecture.svg" alt="architecture checks: 188/188">
  <img src="docs/assets/readme/badges/sheets.svg" alt="technical drawings: 22 A3 sheets">
  <img src="docs/assets/readme/badges/participants.svg" alt="HRI study with participants: not conducted">
  <a href="LICENSE"><img src="docs/assets/readme/badges/license.svg" alt="license: all rights reserved"></a>
</p>

<p align="center">
  <img src="docs/technical/renders/app/app_passenger_facturacion_start.jpg" alt="Passenger view of the final version in the check-in scenario: the robot Compañero in front of the passenger, the departures board with three fictitious flights and the robot screen panel" width="100%">
</p>
<p align="center"><sub>Real capture of the final version (<code>7976663</code>), check-in scenario: the passenger view with the robot «Compañero», the check-in board and the HTML panel of the robot screen. The simulator's interface is in Spanish. As its top strip says, it is an academic prototype in a hypothetical scenario, not the interface of the Incheon robot.</sub></p>

<p align="center"><a href="https://github.com/fabriirguez/Airport-HRI-Lab/releases/tag/academic-edition-v1.0"><b>▶ Demonstration video</b></a> · 1 min 58 s: a technical demonstration of the final version, recorded on the real simulator (release <code>academic-edition-v1.0</code>)</p>

**Airport HRI Lab** is a 3D web simulator for studying how passengers interact with an airport service robot that guides them to their check-in counter. It is an academic instrument, not a game or a visual demo. It supports usability techniques such as heuristic evaluation, performance tests, Wizard of Oz and retrospective tests, and every session can be exported as traceable data.

**Contents:** [Overview](#project-overview) · [Live simulation](#live-simulation) · [Architectural engineering](#architectural-engineering) · [Robot engineering](#robot-engineering) · [Software architecture](#software-architecture) · [HRI research methodology](#hri-research-methodology) · [Verification results](#verification-results) · [Editions](#editions) · [Getting started](#getting-started) · [Technical documentation](#technical-documentation) · [Limitations](#limitations) · [Citation and references](#citation-and-references)

## Project overview

| | |
|---|---|
| **Reference system** | The guide and patrol robots of Incheon International Airport, deployed in May 2026: 19 units, voice conversation with generative AI and four service languages (S-02, S-03 in [SOURCE_REGISTER.md](SOURCE_REGISTER.md)). Only their **functions** are the reference. Their form is visible in official photographs (S-01) but is deliberately not reproduced (D-024); their manufacturer, model, sensors and dimensions are not published ([ROBOT_SPECIFICATION.md](ROBOT_SPECIFICATION.md) §1–2b). |
| **Simulated robot** | «Compañero», an industrial design of this project (D-024, D-025). Its dimensions and kinematics are **simulation assumptions**, not specifications of a real robot. |
| **Scenario** | The check-in sector of level 2 of Terminal 4 at Adolfo Suárez Madrid-Barajas: 144 × 80 m with islands R2–R5. It is a didactic reconstruction from public references, not an official Aena drawing (D-021, D-028). Two scenarios: the A/B mission (counters A and B) and a check-in configuration with fictitious airlines and flights and a didactic counter numbering (D-028). |
| **Academic context** | Course «Robótica de Servicio», UCJC · Ingeniería en Robótica e IA. Cases C01–C10 come from the approved master document, Maestro v1 (approved Spanish [original](docs/history/es/docs/academic/Airport_HRI_Lab_Maestro_v1.md); [English translation](docs/academic/Airport_HRI_Lab_Maestro_v1.md)), and requirements R1–R15 from the [context document](docs/academic/AIRPORT_HRI_LAB_CONTEXTO.md). |
| **Status** | Academic Edition: development closed at the tag `final-2026-12-11` (`7976663`); its engineering documentation (phases A–E) did not modify `src/` or `tests/`. Enhanced Edition v1.0: a visual upgrade of the same simulator, released on 2026-12-19 at the tag `enhanced-edition-v1.0` ([Editions](#editions)). |

## Live simulation

<p align="center">
  <a href="https://github.com/fabriirguez/Airport-HRI-Lab/releases/tag/academic-edition-v1.0"><img src="docs/assets/readme/demo-video.jpg" alt="Frame of the demonstration video: the robot Compañero guides the passenger towards counter A, with the title «Guiado» of the video" width="100%"></a>
</p>
<p align="center"><sub><b>Demonstration video</b> (MP4, 1920 × 1080, 1 min 58 s, titles in Spanish), an asset of the release <code>academic-edition-v1.0</code> of this repository, published while the repository was still private. It is a technical demonstration of the final version (<code>7976663</code>, production build of a clean clone): the passenger is driven by a script (automated test), so no participant takes part and no participant result is shown. It covers the terminal, the robot Compañero, the counter selection, the guiding, the arrival, the researcher view, the JSON export and the replay. The image is a frame of the video, with its title. How it was recorded and edited: <a href="docs/technical/video/README.md">docs/technical/video/</a>.</sub></p>

There is no hosted demo: the simulator runs locally, served by a local Vite server, with no backend and no network ([Getting started](#getting-started)). Open each view in its own browser window ([docs/USAGE.md](docs/USAGE.md)); the views talk through a local `BroadcastChannel`. All the captures below are real, taken from the final version.

<table>
  <tr>
    <td width="50%"><img src="docs/technical/interfaces/captures/ui_kiosk_confirm.jpg" alt="Robot screen panel: confirmation of the destination with the buttons Guíame and Cambiar" width="100%"><br><sub><b>Passenger</b> (default view): the robot screen panel confirms the destination before guiding.</sub></td>
    <td width="50%"><img src="docs/technical/interfaces/captures/ui_researcher_attempt_closed.jpg" alt="Researcher view with the attempt closed as success_independent, the 2D map and the event list" width="100%"><br><sub><b>Researcher</b> (<code>?view=researcher</code>): the attempt state, the positions, the events and the export.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/technical/interfaces/captures/ui_operator_c09.jpg" alt="Operator view of C09 after one turn: what the participant sees, transcript, category and scripted response" width="100%"><br><sub><b>Operator, C09 Wizard of Oz</b> (<code>?view=operator</code>): a person listens, transcribes and chooses a scripted response.</sub></td>
    <td><img src="docs/technical/interfaces/captures/ui_replay_isometric.jpg" alt="Session replayer with the A/B sample session in isometric view" width="100%"><br><sub><b>Replay, C10</b> (<code>?view=replay</code>): it replays an exported session without re-simulating it.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/technical/interfaces/captures/ui_inspect_st29.jpg" alt="Inspection mode showing state ST-29 of the state catalogue" width="100%"><br><sub><b>Inspection, C01</b> (<code>?view=inspect</code>): 32 catalogued interface states rebuilt with the real simulation.</sub></td>
    <td><img src="docs/technical/renders/app/app_passenger_ab_start.jpg" alt="Passenger view of the A/B mission after pressing Empezar" width="100%"><br><sub><b>A/B mission</b>: the robot starts 2.5 m from the passenger, who walks with the keyboard.</sub></td>
  </tr>
</table>

Full list of views and URL parameters: [docs/USAGE.md](docs/USAGE.md). Fact sheets of the eight interfaces: [docs/technical/interfaces/](docs/technical/interfaces/README.md).

## Architectural engineering

The terminal sector is drawn, modeled and validated from the simulator's own sources: the JSON floor plan (`src/data/floorplans/t4-p2-checkin.json`, 32 elements, 0.25 m cells) and the 3D scene built on it (`src/scene/Terminal.tsx`, `src/scene/Checkin.tsx`), which adds the heights, the roof and the furniture as simulation assumptions.

<table>
  <tr>
    <td width="50%"><a href="docs/technical/t4/sheets/T4-001.pdf"><img src="docs/technical/t4/sheets/T4-001.png" alt="Sheet T4-001: overall diagram of the check-in hall of level 2 and the modeled sector" width="100%"></a><br><sub><b>T4-001</b> · overall diagram and modeled sector (own drawing from measured proportions; the source image is not reproduced).</sub></td>
    <td width="50%"><a href="docs/technical/t4/sheets/T4-007.pdf"><img src="docs/technical/t4/sheets/T4-007.png" alt="Sheet T4-007: axonometric view with hidden lines removed and WebGL and Cycles renders of the check-in scenario" width="100%"></a><br><sub><b>T4-007</b> · axonometric view and the same camera in WebGL, Blender Cycles and the application.</sub></td>
  </tr>
</table>

- **11 A3 sheets** T4-001…T4-011 (SVG, PDF and PNG): plans, structure and roof, elevations, sections, occupancy grids, A* navigation, comparison with the references, and the detail of counters 796–799. As their title blocks state, no sheet has had a human review yet. Index: [docs/technical/t4/](docs/technical/t4/README.md).
- **Models:** geometry GLBs of both scenarios in Git ([models/t4](docs/technical/models/t4/)). The textured GLBs and the `.blend` file are in the release [`docs-t4-models-c1`](https://github.com/fabriirguez/Airport-HRI-Lab/releases/tag/docs-t4-models-c1) of this repository: own work, published while the repository was private.
- **Validation:** all 64 element checks of the floor plan (both scenarios) find their element in the exported scene, with a maximum deviation of 0 m. The scene and the Blender import match one to one, and the occupancy grids and routes match the audit ([t4/comparison.json](docs/technical/validation/t4/comparison.json)).
- **Documented, not corrected:** observations T4-OBS-1 to T4-OBS-4 of the simulated geometry ([t4/OBSERVATIONS.md](docs/technical/t4/OBSERVATIONS.md)).

## Robot engineering

<p align="center"><img src="docs/technical/renders/cycles/companero_states_lineup_cycles.jpg" alt="Blender Cycles render of six robots Compañero showing its visual states, from idle to arrival" width="100%"></p>
<p align="center"><sub>Blender Cycles render of the exported GLBs, one per visual state: idle, help, guiding, paused, waiting at the counter and arrival. It is a presentation render; the shape and dimensions are those of the GLB.</sub></p>

<table>
  <tr>
    <td width="50%"><a href="docs/technical/robot/sheets/ROB-001.pdf"><img src="docs/technical/robot/sheets/ROB-001.png" alt="Sheet ROB-001: general arrangement drawing of Compañero with elevation, side view and top view" width="100%"></a><br><sub><b>ROB-001</b> · general arrangement drawing, 1:10, dimensions measured on the real 3D builder.</sub></td>
    <td width="50%"><a href="docs/technical/robot/sheets/ROB-010.pdf"><img src="docs/technical/robot/sheets/ROB-010.png" alt="Sheet ROB-010: design evolution from the phase 0 prototype to Compañero, at the same scale" width="100%"></a><br><sub><b>ROB-010</b> · design evolution, from the phase 0 prototype to Compañero, at 1:20.</sub></td>
  </tr>
</table>

- **Compañero:** envelope of 480 × 450 × 1950 mm, 12 meshes, a 360° light ring, a grip, a pennant and an arrival arc that change with the state ([robot/STATES.md](docs/technical/robot/STATES.md)). The dimensions are design assumptions (D-024).
- **10 A3 sheets plus one validation sheet:** ROB-001…ROB-010 cover general arrangement, orthographic views, exploded view, axonometric view, envelope and collision, interface, states, functional architecture, the provisional robot and the evolution. VAL-ROB-001 holds the validation. There is also a DXF of the views of ROB-002, as an evaluation export. As their title blocks state, no sheet has had a human review yet. Index: [docs/technical/robot/](docs/technical/robot/README.md).
- **What is simulated and what is not:** [CAPABILITIES.md](docs/technical/robot/CAPABILITIES.md) separates five things, and marks its proposals for a future physical implementation as such:
  - what exists in the code, including the modeled geometry and a distance oracle in place of perception;
  - the implemented kinematics;
  - the simulated HRI capabilities: the HTML panel and, in C09, Wizard of Oz;
  - what is **not modeled**: sensors, wheels, motors, battery and speech recognition;
  - what is documented for the Incheon robot.
- **Documented defects, not corrected:** OBS-1 to OBS-3 ([OBSERVATIONS.md](docs/technical/robot/OBSERVATIONS.md)), for example the gap of 24.4–32.8 mm between mast and shell.

## Software architecture

React, TypeScript, Three.js with React Three Fiber, Zustand and zod, built with Vite. There is no backend, no database and no network. The simulation (`src/sim`) is pure TypeScript and does not depend on React or Three.js.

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

[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) has 13 diagrams: general architecture, layers, information flow, windows, the robot and panel state machines, navigation, kinematics, session life cycle, events and export, the C09 sequence, C10 replay and the cases. A verifier checks them against the code; its 188 of 188 checks pass, two of which check that the diagram above is the published ARQ-01 ([architecture-verification.json](docs/technical/validation/architecture-verification.json)). The state machines are compared with the transitions observed while driving the real mission.

## HRI research methodology

The ten cases of the course apply usability techniques to the guided walk to a counter. Every function of the simulator serves at least one case, but not every case has functions of its own: C04 and C05 take place outside the simulator, and C08 has no specific functions ([TRACEABILITY.md](docs/TRACEABILITY.md)). Status at the closure of development:

| Case | Technique | Status in the simulator |
|---|---|---|
| C01 | Heuristic evaluation | Implemented: state catalogue and inspection mode |
| C02 | Cognitive walkthrough | Implemented: robot screen in Spanish, keyboard and mouse |
| C03 | Standards inspection | Implemented: scoped accessibility review; no WCAG conformance is claimed; the VoiceOver check is pending |
| C04 | Interview | Outside the simulator: the session log provides the material |
| C05 | Questionnaires (SUS) | Outside the simulator |
| C06 | Performance test | Implemented: A/B mission, metrics per attempt, operator latencies in C09 |
| C07 | Think-aloud | **Partial**: no touch condition and no time-stamped observer notes |
| C08 | Co-discovery | No specific functions for pairs |
| C09 | Wizard of Oz | Implemented: a human operator in another window, closed script, simulated voice |
| C10 | Retrospective test | Implemented: replay with pause and jump to an instant |

- **Data:** every event carries three clocks (`t_elapsed`, `t_real`, `t_wall`) and an actor (`participant`, `robot`, `moderator`, `operator`, `system`). The CSV files carry an `origin` column (actor, `sim`, `derived`, `operator`), so simulation data and human data are never mixed without their origin. Each session records its build and the hashes of its configuration. Fields: [DATA_DICTIONARY.md](docs/DATA_DICTIONARY.md).
- **Wizard of Oz (C09):** there is no speech recognition and no language model. A person listens in the room and chooses written responses from a closed script, and the participant always presses «Guíame» ("Guide me") (D-033).

## Verification results

> [!IMPORTANT]
> **No study with human participants is reported in this repository.** The figures below are engineering checks: automated tests, documentation validation and performance rehearsals run by scripts. The sessions in `docs/samples/` are automated test sessions (`meta.automatedTest = true`, participant `PRUEBA-AUTOMATICA`), not participant data.

- **Unit tests: 252/252 passed.** Vitest on the code of `7976663` (run in phase E).
- **End-to-end tests: 122/122 passed.** Playwright on the production build of `bee9bbb`, whose code and tests equal the tag (block 10). They are automated tests, not users.
- **Performance rehearsal: p95 17.6–17.7 ms; at most 49 draw calls in the last frame of each run.** Two-minute rehearsals on a MacBook Air M2 at `4a850bf`, whose code equals the tag: 8 runs × 2 views, 16 measurements (budgets: p95 ≤ 33 ms, ≤ 60 calls). The p95 is computed over the frames of each run; the draw calls were read once per run and view, on its last frame, so 49 is the largest of those 16 readings, not the peak over the two minutes. The sessions are automated.
- **Documentation coverage: 94/94 visible elements.** Each visible element has a drawing, an exported model when applicable, and evidence. It is documentation coverage, **not** test coverage.
- **Architecture verifier: 188/188 checks.** The diagrams and ARCHITECTURE.md agree with the code.
- **Robot (simulator ↔ drawing ↔ Blender): 38/38 checks.** Silhouette IoU ≥ 0.98 and bounding boxes within 0.1 mm. The share of drawing lines that lie on the rendered geometry is a **filtered** figure, not a total coverage: against the threshold of 0.99, the unfiltered figure was 93.14 % in the side view and 98.96 % in the top view, and only after seeing those results (phase C) was the criterion reformulated to leave out the samples of flat parts seen exactly edge-on (front screen, rear screen and help label), which WebGL does not draw. The unfiltered figures and the excluded samples per part are kept in [robot/comparison.json](docs/technical/validation/robot/comparison.json).
- **Terminal (floor plan ↔ scene ↔ Blender): 64/64 element checks, deviation 0 m.** The obstacle coverage is also **filtered**, not a total coverage: with every obstacle it was 0.9895 (A/B) and 0.9894 (check-in), below the threshold of 0.99, and only after seeing that result (phase C) were the elements thinner than a pixel left out (glass panes S-1…S-5 and queue-belt rows QB-*), which are checked one by one instead. The figure with every obstacle is kept next to the filtered one.

Sources of every figure: [docs/assets/readme/facts.json](docs/assets/readme/facts.json), computed by `tools/docs/readme/facts.ts`; the [validation reports](docs/technical/validation/README.md) for the documentation figures; [PHASE_3_BLOCK10_REPORT.md](docs/phases/PHASE_3_BLOCK10_REPORT.md) §8 for the end-to-end tests; and [bench/results/](bench/results/) for the performance rehearsal.

## Editions

The same simulator ships in two editions. The **Academic Edition** is the instrument of the course and the reference for every result reported above; the **Enhanced Edition** is a visual upgrade of the same build for new studies and demonstrations. Both draw a didactic reconstruction inspired by T4, not an official replica.

| | Academic Edition v1.0 | Enhanced Edition v1.0 |
|---|---|---|
| Where | tags `academic-edition-v1.0` and `final-2026-12-11` | tag `enhanced-edition-v1.0` (merge of PR #31 into `main`, 2026-12-19; [release](https://github.com/fabriirguez/Airport-HRI-Lab/releases/tag/enhanced-edition-v1.0)) |
| Scene | procedural v1.0 scene | own kit of 15 Blender modules placed from the same floor plan and check-in configuration (D-041) |
| Graphics profile (`?gfx=`) | — | `legacy` (default: the Academic scene, unchanged) · `balanced` (approved for new controlled studies as an explicit, recorded graphics condition, D-052: no participant validation and no demonstrated experimental equivalence with `legacy`) · `cinematic` (demonstrations and recordings only); `performance` disabled (D-050) |
| Robot «Compañero» | v1.0 | same geometry, dimensions and signals; industrial finish and recorded perceptual changes (D-051) |
| Mission, navigation, HRI signals | v1.0 | unchanged; signals compared one by one with `legacy` |
| Exported sessions | `session@0.2` | `session@0.3`: the graphics identity of each session (D-049); older files stay readable |
| Network | none | none: the kit (0.8 MB) is in the repository and verified by SHA-256 before drawing |

<p align="center">
  <img src="docs/enhanced/release/terminal-cinematic.jpg" alt="Enhanced Edition, Cinematic profile: real capture of the check-in hall of the simulator with the Y-shaped trees, the undulating roof, the facades and the check-in islands" width="100%">
</p>
<p align="center">
  <img src="docs/enhanced/release/companero-cinematic.jpg" alt="Enhanced Edition, Cinematic profile: real capture of the robot Compañero guiding in the check-in hall, with its screen, light band and pennant" width="100%">
</p>
<p align="center"><sub>Real captures of the Enhanced Edition v1.0 (Cinematic profile, development view of the simulator, headless Chrome). Didactic reconstruction inspired by T4, not an official replica; fictitious airlines and flights.</sub></p>

Run it (the researcher window must use the same profile as the passenger window; it warns otherwise):

```
npm install --legacy-peer-deps
npm run build && npm run preview  # http://localhost:4173
# passenger: /?gfx=balanced           researcher: /?view=researcher&gfx=balanced
# demonstrations: &gfx=cinematic      Academic scene: no gfx parameter
```

Changes and validation: [CHANGELOG.md](CHANGELOG.md) · [release notes](docs/enhanced/RELEASE_NOTES_v1.0.md) · [Enhanced Edition documents](docs/enhanced/README.md) · [perceptual changes](docs/enhanced/PERCEPTUAL_CHANGES.md).

## Getting started

Requirements: Node ≥ 23.6 and Google Chrome.

```
npm install --legacy-peer-deps
npm run dev                       # http://localhost:5173 → passenger view
                                  # http://localhost:5173/?view=researcher → researcher view, in another window
npm run typecheck && npm test     # tsc strict + unit tests
npm run build && npm run preview  # static build, no network, as in the classroom
npm run e2e                       # Playwright tests on the production build
```

The passenger presses «Empezar» ("Start"), walks to the robot (W/A/S/D or the arrows), uses its screen («Pedir ayuda» → «Mostrador A» → «Guíame») and follows it. Scenarios, conditions, Wizard of Oz, replay and inspection: [docs/USAGE.md](docs/USAGE.md). The documentation tools (sheets, models, renders, validations) have their own guide: [tools/docs/README.md](tools/docs/README.md).

## Technical documentation

| Area | Where |
|---|---|
| Rules, scope, roles | [CLAUDE.md](CLAUDE.md) · [PROJECT_SCOPE.md](PROJECT_SCOPE.md) · [docs/ROADMAP.md](docs/ROADMAP.md) |
| Robot: documented facts vs assumptions | [ROBOT_SPECIFICATION.md](ROBOT_SPECIFICATION.md) · [docs/design/ROBOT_CONCEPTS.md](docs/design/ROBOT_CONCEPTS.md) |
| Robot engineering (sheets, models, renders) | [docs/technical/robot/](docs/technical/robot/README.md) · [models](docs/technical/models/README.md) · [renders](docs/technical/renders/README.md) |
| Terminal engineering (11 sheets, models) | [docs/technical/t4/](docs/technical/t4/README.md) · [floor plans](docs/floorplans/README.md) · [release `docs-t4-models-c1`](https://github.com/fabriirguez/Airport-HRI-Lab/releases/tag/docs-t4-models-c1) |
| Software architecture and diagrams | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · [diagrams](docs/technical/diagrams/README.md) · [interfaces](docs/technical/interfaces/README.md) |
| Using the simulator: views, URL parameters, scenarios | [docs/USAGE.md](docs/USAGE.md) |
| Data and exports | [docs/DATA_DICTIONARY.md](docs/DATA_DICTIONARY.md) · [docs/samples/](docs/samples/) |
| Cases C01–C10 and requirements | [docs/TRACEABILITY.md](docs/TRACEABILITY.md) · [state catalogue](docs/STATE_CATALOGUE.md) (generated, in Spanish) |
| Validation reports and coverage | [docs/technical/validation/](docs/technical/validation/README.md) · [COVERAGE.md](docs/technical/validation/COVERAGE.md) · [AUDIT.md](docs/technical/AUDIT.md) |
| Sources and decisions | [SOURCE_REGISTER.md](SOURCE_REGISTER.md) · [DECISIONS.md](DECISIONS.md) (D-001…D-035) · [academic register](docs/academic/Registro_de_fuentes_export.md) (English translation of the export) |
| Phase reports | [docs/phases/](docs/phases/) (development: phase 0, blocks 1–10; documentation: phases A–E) |
| Limitations | [docs/LIMITATIONS.md](docs/LIMITATIONS.md) |
| Visual identity of this README | [docs/assets/readme/](docs/assets/readme/README.md) |
| Spanish originals of the documentation | [docs/history/](docs/history/README.md) |

## Limitations

- **No participant study:** the simulator has not been evaluated with people in this repository. The VoiceOver check is pending, and whether there will be a pilot has not been decided.
- **Simulation assumptions:** the robot's dimensions, speeds, following thresholds and collision footprints are assumptions (D-005, D-018, D-031), not data of the Incheon robot. Its perception is an oracle of exact distances.
- **Simulated voice:** C09 has no audio or recognition. The operator's transcriptions and turn marks are manual.
- **Didactic terminal:** T4 is recognizable by its grammar (Y-shaped pillars, undulating bamboo roof), not by a measured reconstruction. The airlines and flights are fictitious; the counter numbering is didactic, built where evidence is lacking from the ranges on Aena's location tags (D-028).
- **Scoped accessibility:** the review is limited to declared criteria. The 3D orientation task is not accessible without vision.
- **Documented defects:** the defects of the robot (OBS-1–3) and the terminal (T4-OBS-1–4) are recorded and not corrected. Proposal C of the floor plan (D-021, accepted) is the active floor plan v2; the only open point is that its comparison figure of 2026-12-02 keeps the routes of an earlier navigation, left for phase F (E-F1, [phase E report](docs/phases/DOCS_PHASE_E_REPORT.md) §6).
- **Language:** the simulator's interface and the texts it generates are in Spanish (D-035).

Complete list: [docs/LIMITATIONS.md](docs/LIMITATIONS.md).

## Citation and references

If you refer to this work, cite it with [CITATION.cff](CITATION.cff) (validated with cffconvert 2.0.0 against the CFF 1.2.0 schema; whether GitHub offers it under «Cite this repository» is checked in phase F). In APA style, from its metadata:

> Rodriguez Laura, F. A. (2026). *Airport HRI Lab: a 3D web simulator for passenger–service robot interaction research* (Version enhanced-edition-v1.0) [Computer software]. https://github.com/fabriirguez/Airport-HRI-Lab

To cite the **Academic Edition**, the course instrument and the source of every academic result above, use its own version (tag `academic-edition-v1.0`, functional version `final-2026-12-11`, `7976663`):

> Rodriguez Laura, F. A. (2026). *Airport HRI Lab: a 3D web simulator for passenger–service robot interaction research* (Version final-2026-12-11) [Computer software]. https://github.com/fabriirguez/Airport-HRI-Lab

**Author:** Fabricio Andree Rodriguez Laura (UCJC · Ingeniería en Robótica e IA), course «Robótica de Servicio». The AI tools used in the project are listed with their roles in [CLAUDE.md](CLAUDE.md); they are not authors.

**Main references** (full entries, with what each source supports and what it does not, in [SOURCE_REGISTER.md](SOURCE_REGISTER.md)):

- S-02 · Choi Youngchan, "Incheon Airport Introduces World's First Autonomous Self Check-In Robots…", *The Asia Business Daily*, 2026-05-18.
- S-03 · Park Jun-cheol, "World's first autonomous self check-in robot at Incheon Airport", *The Kyunghyang Shinmun*, 2026-05-19.
- T-12 · Aena / Exterior Plus, «Soportes Aeropuerto Madrid Barajas», p. 14. Used only for measured proportions; the image is not reproduced.
- T-13 · Lamela, C. (2002). «Nueva área terminal del aeropuerto de Madrid-Barajas». *Informes de la Construcción*, 54(479).
- T-14 · Dragados, «Barajas Airport Terminal», project sheet.
- Academic sources of the usability techniques: F01–F29 and R01–R04 in the research team's register (`docs/academic/Registro_de_fuentes_Airport_HRI_Lab.xlsx`, in Spanish; [English translation of its export](docs/academic/Registro_de_fuentes_export.md)).

**License:** © 2026 Fabricio Andree Rodriguez Laura. All rights reserved on the original contributions of this repository; no open-source license is granted, except GPL-3.0-or-later for the Blender Python scripts listed in section 8 of [LICENSE](LICENSE). [LICENSE](LICENSE) says what you may do without asking (read, clone and fork on GitHub, run locally for study, cite) and what needs written permission (redistribution, derivative works, commercial use, training of machine-learning models). The software dependencies keep their own licenses (MIT and compatible) and are not redistributed. Third-party reference material is not included: the Aena drawings and the press photographs are cited by URL only (`assets/reference-private/` was never published), and the drawings and models of this repository are own work.
