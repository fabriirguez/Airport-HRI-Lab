# HTML interfaces · functional documentation

The eight elements of the simulator's HTML interface in the final version `7976663` (`final-2026-12-11`). They have no 3D model: they are HTML pages or panels that React draws over the scene or in separate views. That is why, in the coverage matrix, their exported model is listed as **"not applicable"**.

Each entry covers:
- **purpose**;
- **source file**, with the line in commit `7976663`;
- **operation**: what it shows, what actions it offers and what it logs;
- **relation to experimentation**: cases C01–C10 of [`docs/TRACEABILITY.md`](../../TRACEABILITY.md) and requirements R1–R15 of [`docs/academic/AIRPORT_HRI_LAB_CONTEXTO.md`](../../academic/AIRPORT_HRI_LAB_CONTEXTO.md);
- **visual evidence.**

**Origin of the screenshots** ([`captures/`](captures/)):
- **reused:** the media package of 11 December, built from `7976663` with a clean tree;
- **new:** only the missing ones, taken with the same final `dist` (stamp `79766630…`, clean tree) served locally and driven with Playwright using the same steps as the E2E tests.

The script is `tools/docs/apps/captures.ts` and the provenance of each image is in the manifest. All the screenshot sessions are **automated tests** (`test=automated`), not participant data.

**Communication between windows:**
- The passenger, researcher and operator views communicate through a browser `BroadcastChannel` named `airport-hri-lab/v2` (`src/apps/shared/channel.ts:18`). There can only be one passenger window, which holds the web lock `airport-hri-lab/passenger-session` (`channel.ts:19`).
- There is no server, network or persistent storage. The session lives in the memory of the passenger tab and is exported as a file.
- The player and the inspection mode do not open the channel.

| ID | Element | View | Main screenshot |
|---|---|---|---|
| [`UI.kiosk`](#uikiosk--robot-screen-html-panel) | Robot screen (HTML panel) | passenger | [welcome](captures/ui_kiosk_welcome.jpg) · [confirmation](captures/ui_kiosk_confirm.jpg) |
| [`UI.taskCard`](#uitaskcard--task-card) | Task card | passenger | [A/B](captures/ui_taskcard_ab.jpg) · [check-in](captures/ui_taskcard_facturacion_boarding.jpg) |
| [`UI.disclaimer`](#uidisclaimer--notice-strip) | Notice strip | passenger, inspection | [A/B](captures/ui_taskcard_ab.jpg) |
| [`UI.controls`](#uicontrols--passenger-controls) | Passenger controls | passenger | [board F](captures/ui_controls_board_overlay.jpg) · [observe V](captures/ui_controls_observe_mode.jpg) |
| [`UI.researcher`](#uiresearcher--researcher-view) | Researcher view | `?view=researcher` | [check-in](captures/ui_researcher_attempt_closed.jpg) · [C09](captures/ui_researcher_c09.jpg) |
| [`UI.operator`](#uioperator--c09-operator-view) | C09 operator view | `?view=operator` | [operator](captures/ui_operator_c09.jpg) · [C09 passenger](captures/ui_passenger_c09_confirm.jpg) |
| [`UI.replay`](#uireplay--c10-session-player) | C10 session player | `?view=replay` | [isometric](captures/ui_replay_isometric.jpg) |
| [`UI.inspect`](#uiinspect--c01-inspection-mode) | C01 inspection mode | `?view=inspect` | [index](captures/ui_inspect_index.jpg) · [ST-29](captures/ui_inspect_st29.jpg) |

---

## UI.kiosk · Robot screen (HTML panel)

**Purpose:** it is the participant's interaction surface with the robot. It is what gets pressed, whereas the robot's 3D screen only mirrors it (ROB-006). It is present in every use case with a participant.

**Source:**
- `src/apps/passenger/PassengerApp.tsx:131` (`Kiosk`), with `<section aria-label="Pantalla del robot">`;
- content per screen: `src/apps/shared/kioskModel.ts:16-62`;
- texts: `src/apps/shared/kioskCopy.ts:3-15`;
- actions: `kioskModel.ts:70-78`.

**Operation:**
- **What it shows.** The mission screen (`KIOSK_SCREENS`, `src/sim/mission/mission.ts:28`), except for three presentation views that take priority, in this order (`kioskModel.ts:22-30`):
  - `success`: «Has llegado ✓» ("You have arrived ✓");
  - `standby`: «Pantalla en espera.» ("Screen on standby.") while the attempt is not open;
  - `out_of_range`: «Acércate al robot para usar su pantalla.» ("Come closer to the robot to use its screen.") at more than 4 m (`kioskRange`, `mission.ts:67`, `:240`).
- **Screens and buttons:**

  | Screen | Title | Buttons |
  |---|---|---|
  | `welcome` | «Hola. Puedo acompañarte a tu mostrador.» ("Hello. I can take you to your counter.") | «Pedir ayuda» ("Ask for help") (none in C09) |
  | `choose` | «¿A qué mostrador vas?» ("Which counter are you going to?") or «¿Qué vuelo facturas?» ("Which flight are you checking in for?") | one per destination |
  | `confirm` | «¿Te acompaño a este mostrador?» ("Shall I take you to this counter?") or «…a la cola de tus mostradores?» ("…to the queue for your counters?") | «Guíame» ("Guide me"), «Cambiar» ("Change") |
  | `guiding` | «Sígueme.» ("Follow me."), with «Quedan N m» ("N m to go"), or «Hay alguien delante: me detengo hasta que quede libre.» ("Someone is in front: I am stopping until the way is clear.") when blocked | «Detener» ("Stop") |
  | `paused` | «Me he detenido.» ("I have stopped.") | «Reanudar» ("Resume"), «Cambiar destino» ("Change destination") |
  | `arrived` | «<lugar> · Te espero aquí» ("<place> · I'll wait for you here") | «Elegir otro mostrador» ("Choose another counter") |
  | `follow_wait` | «Te espero aquí.» ("I'll wait for you here.") | «Cambiar destino»; «Reanudar» when the passenger is close again |
  | `wizard_reply` (C09) | the script text chosen by the operator | none |

- **Actions.** Each button calls the simulation in the tab directly (`runKioskAction` → `openDestinations`, `selectDestination`, `requestGuide`, `stopRobot` or `resumeRobot`). The other windows see them through snapshots and events.
- **Events it logs:**
  - `participant.kiosk_destinations_opened`, `destination_selected`, `guide_requested`, `robot_stop_requested` and `robot_resume_requested`;
  - on the robot side, `robot.screen_changed` and `robot.state_changed`.

**Relation to experimentation:**
- **C02 (cognitive walkthrough):** the sequence «Pedir ayuda» → choose → «Guíame».
- **C03 (standards inspection):** panel focus, `role="status"` region (`PassengerApp.tsx:147`, `:151`).
- **C06 (performance test):** errors and times come from these actions.
- **C09:** operator responses in `wizard_reply`.
- **Requirements:** R3 (events) and R12 (in C09 the screen does not offer «Pedir ayuda»; the request is oral).

**Evidence:** [welcome](captures/ui_kiosk_welcome.jpg), [confirmation](captures/ui_kiosk_confirm.jpg), [confirmation in C09](captures/ui_passenger_c09_confirm.jpg) and [pause in the player](captures/ui_replay_isometric.jpg). Phase C screenshots: [A/B after «Empezar» ("Start")](../renders/app/app_passenger_ab_start.jpg) and [check-in after «Empezar»](../renders/app/app_passenger_facturacion_start.jpg).

## UI.taskCard · Task card

**Purpose:** it presents the task to the participant and marks the measurable start of the attempt.

**Source:**
- `src/apps/passenger/PassengerApp.tsx:233` (`TaskCard`);
- boarding pass: `PassengerApp.tsx:167-182` (`BoardingCard`);
- start of the attempt: `MissionSim.acceptTask`, `src/sim/mission/mission.ts:231-238`.

**Operation:**
- **When it appears.** It is a modal dialog (`role="dialog"`, `aria-modal`). It is shown while the attempt is in `not_started`: when the session starts and after «Reiniciar intento» ("Restart attempt").
- **Content:**
  - «Tarea · intento N» ("Task · attempt N") and the task instruction;
  - a help line with the controls;
  - the «Empezar» button, with focus on it.
- **Variants by scenario:**
  - In **check-in**, the task comes with a **simulated boarding pass**: airline, flight, destination, departure, seat and participant code. It does not indicate counters; the departures board provides that.
  - In **C09**, the instruction comes from the script and a separate card says «Mostrador A» ("Counter A").
- **While it is open:**
  - the rest of the interface is inert (`PassengerApp.tsx:389`, `:433`, `:441-442`): keys have no effect (`:373`) and the passenger cannot walk (`:79-81`);
  - Tab does not leave the card and Escape does not close it.
- **When «Empezar» is pressed.** `participant.task_accepted` is logged and time on task starts. A «Tarea: …» ("Task: …") strip remains afterwards. When the attempt is closed, «Tarea finalizada · Espera las indicaciones de la persona que modera la sesión.» ("Task finished · Wait for instructions from the person moderating the session.") appears.

**Relation to experimentation:**
- **C06:** time on task is measured from `task_accepted` to `system.attempt_closed`.
- **R1:** tasks are defined by configuration.
- **C09:** oral request instruction.
- **Behavior change since `0.3.0-b8`:** walking before «Empezar» is no longer possible. In `8a91a40` it was (`docs/LIMITATIONS.md:22`).

**Evidence:** [A/B before «Empezar»](captures/ui_taskcard_ab.jpg), [check-in with boarding pass](captures/ui_taskcard_facturacion_boarding.jpg) and [C09, oral request](captures/ui_passenger_c09_oral_request.jpg).

## UI.disclaimer · Notice strip

**Purpose:** honesty towards the participant. It makes clear that this is an academic prototype, that the scenario is hypothetical and that it is not the actual interface of the reference robot.

**Source:** `src/apps/passenger/PassengerApp.tsx:428`. It also appears in the inspection mode (`src/apps/inspect/InspectApp.tsx:75`).

**Operation:** fixed strip at the top of the passenger view. It has no actions and logs no events. Exact text: «Prototipo académico · escenario hipotético T4-P2 · no es la interfaz real del robot de Incheon» ("Academic prototype · hypothetical T4-P2 scenario · not the actual interface of the Incheon robot").

**Relation to experimentation:**
- **R12** (honesty about voice and AI, together with the «voz simulada» ("simulated voice") notices of the operator and researcher views);
- session ethics;
- it appears in the passenger view, in the inspection mode and on the robot proposals page; the researcher view does not show it.

*Corrected in D6:* the previous version stated something about the academic report's screenshots that had not been checked.

**Evidence:** visible at the top in [A/B](captures/ui_taskcard_ab.jpg), in [C09](captures/ui_passenger_c09_confirm.jpg) and in [inspection](captures/ui_inspect_st29.jpg).

## UI.controls · Passenger controls

**Purpose:** to move the passenger, change the camera, consult the departures board in check-in and disable single-key shortcuts, for accessibility.

**Source:** `src/apps/passenger/PassengerApp.tsx:433-440` (help and buttons); keyboard at `:371-383` (mapping `:76-85`); camera at `:104-117`; departures board at `:186-210`.

**Operation:**
- **Movement:**
  - W/↑ and S/↓ to move forward and backward;
  - A/D or ←/→ to turn;
  - Q/E or Shift+←/→ to sidestep.
- **«Observar al robot (V)»** ("Observe the robot (V)") switches to a camera 4.2 m behind the robot. The passenger's position does not change and the notice «Observando al robot · tu posición no cambia» ("Observing the robot · your position does not change") appears.
- **«Panel de facturación (F)»** ("Check-in board (F)") only exists in check-in. It opens the departures board, legible at less than 14 m.
- **«Atajos de una tecla (W/A/S/D, Q/E, F, V)»** ("Single-key shortcuts (W/A/S/D, Q/E, F, V)") is a checkbox that disables the letters. They are also disabled with `?shortcuts=off`.
- **Passenger camera:** eye at 1.60 m, 70° field of view.
- **Events it logs:** `participant.camera_changed`, `participant.board_consulted` and `participant.shortcuts_changed`.

**Relation to experimentation:**
- **C03:** single-key shortcuts that can be disabled, WCAG criterion 2.1.4. Conformance with WCAG 2.2 is not claimed (`docs/LIMITATIONS.md:25`).
- **C06:** consulting the board in check-in.
- **R3:** events.

**Evidence:** [check-in board open](captures/ui_controls_board_overlay.jpg), [observe mode](captures/ui_controls_observe_mode.jpg) and the bottom bar of [A/B](captures/ui_taskcard_ab.jpg).

## UI.researcher · Researcher view

**Purpose:** to moderate the session and export the data from another window, which the participant does not see.

**Source:**
- `src/apps/researcher/ResearcherApp.tsx:55` (`?view=researcher`, `src/main.tsx:12`);
- commands: `src/apps/shared/session.ts:32-43`;
- binding to the session: `session.ts:15-25`;
- CSV export: `src/sim/export/csv.ts:140-145`.

**Operation:**
- **3D scene.** Isometric, without the roof, with robot, passenger, route and start point. Notice «Vista del investigador · no mostrar al participante · isométrica» ("Researcher view · do not show to the participant · isometric").
- **Attempt status table:**
  - status, time on task, last destination, errors and help events;
  - robot (state, speed, remaining distance, screen);
  - conditions;
  - control: «guionizado por pantalla» ("scripted via screen") or «Mago de Oz (C09)…» ("Wizard of Oz (C09)…"), with « · prueba automática» (" · automated test") appended if the session comes from an automated test (`ResearcherApp.tsx:164`);
  - shortcuts;
  - robot–passenger and passenger–target zone distances.
- **Buttons:**
  - «Marcar ayuda» ("Mark help"), «Marcar abandono» ("Mark abandonment") and «Reiniciar intento», which generate `moderator.*` events;
  - «Exportar JSON» ("Export JSON") and CSV of events, poses, attempts and, in C09, turns.
- **Also:** 2D minimap, list of the last 60 events, build and configuration stamp, and previous sessions to download.
- **Connection.** It connects with `hello` and stays bound to the session that broadcasts. If it receives no snapshot within 3 s, the session counts as «sin señal» ("no signal").

**Relation to experimentation:**
- **R9:** moderator controls separate from the participant.
- **C04 and C05:** the export provides the material for the interview and the questionnaire.
- **C06:** live metrics and export.
- **C09:** «Control» row and turns CSV.
- **R5, R7 and R13:** open export, build and configuration identity, test sessions flagged.

**Evidence:** [check-in before starting](captures/ui_researcher_facturacion_start.jpg), [attempt closed successfully](captures/ui_researcher_attempt_closed.jpg) and [C09 session](captures/ui_researcher_c09.jpg). The latter shows «Compilación 79766630b437 · árbol limpio» ("Build … · clean tree").

## UI.operator · C09 operator view

**Purpose:** the Wizard of Oz of C09. A person in the room listens to the participant's oral request and chooses the robot's written response from a closed script.

**Source:**
- `src/apps/operator/OperatorApp.tsx:24` (`?view=operator`);
- script: `src/data/wizard/c09.script.json` (`c09-v2`);
- commands: `src/apps/shared/session.ts:51-67`;
- simulation: `src/sim/mission/mission.ts:349-482`;
- mandatory conditions: `mission.ts:712-721` and `PassengerApp.tsx:51-59`.

**Operation:**
- **Mandatory passenger configuration:**
  - opened with `?mode=wizard`, in the A/B mission, task T-A;
  - fixed following and collisions off.
  - If this is not met, the passenger view shows «Configuración no válida para el modo C09» ("Invalid configuration for C09 mode").
- **What the operator sees:**
  - the notice «Voz simulada… No hay reconocimiento de voz» ("Simulated voice… There is no speech recognition");
  - what the participant sees on the robot screen.
- **Controls:**
  - manual turn start and end marks;
  - transcription (the participant does not see it);
  - classification into one of the 5 script categories: clear request A or B, ambiguous, outside the catalog, unrelated to the task;
  - response: the expected one is marked «según guion» ("per script"); departing from the script requires a second click and is logged as an operator error;
  - notes and the final explanation when the attempt is closed.
- **What the operator does not decide.** «Guíame» remains a participant action: the operator can only take the screen to the confirmation.
- **Presentation confirmation.** The passenger screen confirms that it has painted each response (`robot.response_presented`). That does not prove that the participant has read it.

**Relation to experimentation:**
- **C09 (Wizard of Oz):** technique 14 (Maestro §5).
- **R6:** WoZ with separate views and closed responses.
- **R12:** honesty about the voice.
- **Operator metrics** in the summary and in the turns CSV.
- **Versions:** it only exists in `7976663`, not in `8a91a40` (`8a91a40:src/main.tsx:6-8`).

**Evidence:** [operator view after a turn](captures/ui_operator_c09.jpg), [passenger in C09: oral request](captures/ui_passenger_c09_oral_request.jpg) and [passenger in C09: confirmation](captures/ui_passenger_c09_confirm.jpg).

## UI.replay · C10 session player

**Purpose:** the retrospective test. An exported session is watched again to discuss it with the participant.

**Source:** `src/apps/replay/ReplayApp.tsx:35` (`?view=replay`) and `src/sim/replay/replay.ts` (`SessionReplay`).

**Operation:**
- **Loading.** A JSON session file (`airport-hri-lab/session@…`) is loaded from a file picker. There is no automatic loading of samples.
- **Compatibility check.** The hashes of the floor plan, the scenario, the check-in configuration and the C09 script are verified; if they do not match, the file is rejected. Texts are presented as exact only for versions `0.3.0-b8` and `0.4.0-b9`.
- **Controls:** «Reproducir» ("Play")/«Pausa» ("Pause"), previous and next event, speed ×0.5 to ×4, instant slider and switch to the passenger view.
- **«Instante reconstruido» ("Reconstructed instant") panel.** It shows the fidelity of each datum: exact, interpolated, held, estimated or not recorded. The planned route and the wait timer are marked «no registrado» ("not recorded").
- **What it does not do:** it does not simulate again; it reconstructs from the events and from the poses at 5 Hz.

**Relation to experimentation:**
- **C10 (retrospective test):** technique 15.
- **R8:** session replay.
- **Loss of following.** It only appears in sessions recorded with `?following=adaptive`.
- **Files from `8a91a40`:** they can be opened, but the player warns that the texts are the current ones and not historical evidence (`docs/LIMITATIONS.md:20`).

**Evidence:** [A/B sample session, isometric view, at the pause](captures/ui_replay_isometric.jpg), with the sample [`docs/samples/c10/sesion-ab-prueba-automatica.json`](../../samples/c10/sesion-ab-prueba-automatica.json).

## UI.inspect · C01 inspection mode

**Purpose:** the heuristic evaluation. Each state of the system is accessed directly without running a session.

**Source:**
- `src/apps/inspect/InspectApp.tsx:88` (`?view=inspect`, `&state=ST-xx`);
- catalog: `src/apps/inspect/stateCatalogue.ts:65-179`, 32 entries;
- generated document: [`docs/STATE_CATALOGUE.md`](../../STATE_CATALOGUE.md), checked by `tests/unit/stateCatalogue.test.ts`.

**Operation:**
- **Index** of the 32 states in 9 groups.
- **Each state** is reconstructed with the actual simulation (`MissionSim`, session `INSPECT-ST-xx`). It reuses the same scene, card, departures board and screen as the passenger view, with buttons that have no effect.
- **Buttons:**
  - «Observar al robot» ("Observe the robot") / «Vista del pasajero» ("Passenger view");
  - «Pantalla del robot de cerca» ("Robot screen up close");
  - «Ver sin color» ("View without color") (grayscale).
- **What it does not do:** it is not a session; it does not log data or open the channel.

**Relation to experimentation:**
- **C01 (heuristic evaluation):** technique 01.
- **R10:** inspectable states with a catalog.
- **C02:** each step of the walkthrough has its own entry (ST-02, ST-03, ST-05).
- **Versions:** it does not exist in `8a91a40`.

**Evidence:** [index](captures/ui_inspect_index.jpg) and [ST-29, confirmation processed in C09](captures/ui_inspect_st29.jpg). The 32 entries, with their `st-*.png` images in `docs/screenshots/`, come from the E2E test generation. Since those images were made before the last change to `src/` (`bee9bbb`), they are not presented here as screenshots of the final version.
