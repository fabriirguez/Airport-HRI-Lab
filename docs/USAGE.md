# Running the simulator

How to start each view of the final version (`final-2026-12-11`, commit `7976663`) and what the URL parameters do. This text comes from the «Arranque» section of the previous README, which is kept in Spanish in [`docs/history/es/README.md`](history/es/README.md). Only the test count changed: 252 unit tests in the final version, where that README said 246. The user interface of the simulator is in Spanish, so the labels of its buttons are quoted as they appear, in «…», with an English gloss.

## Requirements and start

Node ≥ 23.6 and Google Chrome. The end-to-end tests use the system Chrome; they do not download browsers.

```
npm install --legacy-peer-deps   # npm 11.4 fails to resolve the peers of vitest 5 without this option
npm run dev                      # http://localhost:5173  → passenger view
                                 # http://localhost:5173/?view=researcher → researcher view (another window)
```

For a session, open the two views in **different windows** of the same browser. The passenger view runs the simulation, and the researcher view observes it through a local channel (`BroadcastChannel`, no network). Only **one** passenger window can be active; a second one shows a notice. Reloading the passenger window starts a new session: the researcher binds to it and keeps the previous one in «Sesiones anteriores» ("Previous sessions"), where it can be downloaded. If the passenger window is closed, the researcher offers «Descargar la última sesión» ("Download the last session"). The exported times distinguish simulation time (`t_elapsed`) and real time (`t_real`); see D-019.

## Views and parameters

**Passenger:** press «Empezar» ("Start"). Until then the passenger cannot walk: this is a protocol rule since `0.3.0-b8`, and the academic version `8a91a40` allowed walking. Then go to the robot, which is already 2.5 m away, and use its screen: «Pedir ayuda» ("Ask for help") → «Mostrador A» ("Counter A") → «Guíame» ("Guide me"), and follow it. When the robot arrives it shows «Mostrador A · Te espero aquí» ("Counter A · I'll wait for you here"). «Has llegado ✓» ("You have arrived ✓") only appears when the passenger stays 3 s in the wait zone (D-019, D-025).

The robot screen only responds within 4 m. Controls:

| Key | Action |
|---|---|
| W/S or ↑/↓ | Move forward or back |
| A/D or ←/→ | Turn |
| Q/E or Shift + ←/→ | Side step |
| V | Watch the robot without moving (V again to return) |

**Robot (D-024, D-025):** the mission uses the robot's own design B «Compañero». The explorer `http://localhost:5173/?view=robot-concepts` shows its six appearances next to proposal A, and `&board=A|B` shows the boards.

**Realistic check-in (D-028):** `http://localhost:5173/?scenario=facturacion` opens the first playable version of the check-in scenario. It has:

- a simulated boarding pass, with fictitious flights: ZM 2041 to London, ZM 2043 to Paris (sharing the same queue) and ZK 1187 to Lisbon;
- a check-in board at the mouth of AC-2, read with the **F** key;
- island and block signs with the ranges, and numbers on every desk;
- Compañero, which confirms the flight and guides the passenger to the queue entrance of its counters.

Tasks: `&task=T-ZM2041` (block 796–799, R3), `&task=T-ZK1187` (block 840–843, R4) and `&task=T-D785` (one specific desk). Without `scenario`, the A/B scenario of the defense opens. Flights, airlines and numbering are in `src/data/checkin/t4-p2.checkin.json`; the numbering is didactic (see `docs/research/T4_CHECKIN_NUMBERING.md`).

**Researcher:** state of the attempt, the separate positions of robot and passenger (isometric view and 2D map), the events, and these buttons:

- «Marcar ayuda» ("Mark help") and «Marcar abandono» ("Mark abandonment");
- «Reiniciar intento» ("Restart attempt");
- «Exportar JSON» ("Export JSON") and «CSV: eventos · poses · intentos» ("CSV: events · poses · attempts").

The view shows the build (commit, UTC date, tree state) and the hash of the effective configuration of the session.

URL parameters of the passenger view:

| Parameter | Effect |
|---|---|
| `task=T-A\|T-B` | Task of the A/B mission |
| `participant=P-01` | Participant code |
| `type=demo\|pilot\|study` | Session type |
| `speed=1..16` | Tests only: it is recorded and forces `sessionType=demo` |
| `shortcuts=off` | Start without single-key shortcuts (block 8) |

**Block 7 conditions (D-031):**

- `following=adaptive`: the robot waits if the passenger stays more than 6 m away for 2 s. «Reanudar» ("Resume") appears after coming back to 3 m or less for 1 s.
- `collisions=on`: no overlap; the robot stops in front of the passenger.

By default the simulator uses fixed guiding and no collisions, as in the historical mission. The researcher view shows the conditions of the session.

**Exported sessions** (`airport-hri-lab/session@0.2`, block 6) carry:

- the **build** (`meta.build`): full commit, UTC date, clean or modified tree;
- the **effective configuration** (`meta.config`): SHA-256 hashes of the scenario, the floor plan, the check-in configuration and the parameters.

`meta.appVersion` remains a readable label: `0.4.0-b9` since block 9, `0.3.0-b8` in block 8, and `0.2.3-rehearsal.1` before that. Fields and columns: `docs/DATA_DICTIONARY.md`. To convert JSON files that were already exported, `session@0.1` included, to CSV: `node --no-warnings tools/export/session-to-csv.ts <session.json> [--out <folder>]`. The version measured in the defense rehearsal is tagged `defense-rehearsal-2026-12-03` (D-027).

**Keyboard and accessibility (block 8, D-032):** the whole walkthrough works with the keyboard.

| Key | Action |
|---|---|
| Tab | Reach a button |
| Enter or Space | Press it |
| W/A/S/D | Walk |
| F | Open the check-in board |
| Esc | Close the check-in board |

After each change of screen, the focus stays on the robot panel, and the next Tab reaches its first button. The single-key shortcuts (W/A/S/D, Q/E, F, V) can be turned off with the checkbox of the controls or with `?shortcuts=off`; the arrows, Shift + ←/→ for the side step and the buttons remain. The accessibility review is **scoped**: it declares which WCAG 2.2 criteria were examined and does not claim conformance (`docs/phases/PHASE_2_BLOCK8_REPORT.md`).

**Wizard of Oz, C09 (block 9, D-033):** open the passenger view with `?mode=wizard`. This works only with the A/B mission, task T-A, fixed guiding and collisions off. In **another window that the participant does not see**, open `?view=operator`. A turn runs like this:

1. The participant asks for help out loud.
2. The operator listens in the room and marks the start and end of the turn by hand.
3. The operator transcribes and classifies the request, and chooses a response from the closed script (`src/data/wizard/c09.script.json`, `c09-v2`).
4. The response appears written on the robot screen, and the passenger view confirms when it has been painted on its panel.
5. The participant always presses «Guíame» ("Guide me").

There is no speech recognition and no LLM: the voice is simulated. `test=automated` marks the sessions of automated tests. Sample session: `docs/samples/c09/`.

**Session replay, C10 (block 10, D-034):** `?view=replay` loads an exported JSON (0.1 or 0.2) and replays it. Its controls are «Reproducir» / «Pausa» ("Play" / "Pause"), speed, an instant slider, a jump to the previous or next event, and the event list.

- At each instant it reconstructs the robot screen with its message, the state of the robot, the attempt and the poses. Poses are exact at each 200 ms sample and interpolated between samples.
- What the file does not record is declared: the planned route, the wait timer and the exact remaining distance, which is estimated in a straight line.
- It is local: the file does not leave the browser.

Sample sessions: `docs/samples/c09/` and `docs/samples/c10/`.

**Inspection mode (block 8):** `?view=inspect` opens the index of the state catalogue, and `?view=inspect&state=ST-07` opens one state, with the 3D scene, robot B and the «sin color» ("without color") view. It is not a session: it records no data and does not talk to the researcher. The catalogue `docs/STATE_CATALOGUE.md` is generated with `npm run catalogue`.

The researcher view groups the terminal into a few draw calls (D-026). `?view=researcher&batch=off` draws it without grouping, only for the parity test.

## Build, tests and tools

```
npm run build && npm run preview # static version, no network, as in the classroom
npm run typecheck && npm test    # tsc strict + vitest (252 tests)
npm run e2e                      # Playwright on the production build (122 tests, screenshots in docs/screenshots/)
npm run floorplan:build          # SVG → JSON + inventory + 2D plan + route figure
node --no-warnings tools/bench/defense-rehearsal.ts http://127.0.0.1:4173 2   # defense rehearsal with a real GPU (visible Chrome; requires preview)
```

`npm run floorplan:build` rewrites `src/data/floorplans/t4-p2-checkin.json`, which belongs to the frozen version: on the documentation branch it is not run.

Single geometric source: `floorplans/t4-p2-checkin.svg` → `src/data/floorplans/t4-p2-checkin.json` → 3D scene, navigation and 2D map. Axes of the floor plan: x east, y south; in 3D, the y of the floor plan → z.

The tools of the engineering documentation (sheets, models, renders, validations) are separate from the simulator: see [`tools/docs/README.md`](../tools/docs/README.md).
