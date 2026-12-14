# Block 10 — Session replayer, bounded visual finish and closure (C10; F3-4, F3-5; F5; D-034)

Date: 2026-12-11 · Status: **closed: technical approval from Work on `2b70b6c`** · Branch `fase3/b10-reproductor-acabado` from `8feea4f` (PR #19 merged) · Independent PR, open, with separate commits per part.

**Versions.** The academic reference is still **`8a91a40`**. The default mission (A/B, fixed guiding, no collisions, scripted control) does not change. `appVersion` remains at `0.4.0-b9`. The results in this report are identified by the build commit (§6).

## 1. Assignment and result
| Item (Work, 2026-12-10) | Result | Evidence |
|---|---|---|
| Closure of PR #19 | Done | Timeout explanation corrected; D-033 accepted; merged in `8feea4f` with head `cdbe5e5` |
| Replayer: load a session, play, pause, jump to an instant | Done | `?view=replay`; `src/sim/replay/replay.ts`; `tests/unit/replay.test.ts`; `tests/e2e/replay.spec.ts` |
| Which states and messages it reconstructs faithfully; documented limits | Done | §2, §3 and D-034; fidelity declared per data item in the view itself |
| Visual finish: materials, lighting and signage; cross-checked references; comparable screenshots; estimated elements identified | Done, bounded | §4; `docs/screenshots/visual-before/` and `visual-after/` with the same camera |
| Closure documentation: roadmap, traceability, startup, limitations, summary for Claude Desktop | Done | `docs/ROADMAP.md` and `docs/TRACEABILITY.md` (closure sections), `README.md`, `docs/LIMITATIONS.md`, `docs/academic/RESUMEN_PARA_CLAUDE_DESKTOP.md` |
| Validation: tests during development, full suite, performance rehearsal and offline operation | Done | §8 (definitive validation); §6 is the historical validation of the initial delivery |
| Differentiated commits and PR, not merged; academic reference and default conditions untouched | Done | Three commits in the PR: replayer, visual finish, documentation |

## 2. Session replayer (C10, R8)
**What it does.** It loads an exported JSON (`session@0.1` or `0.2`) in the browser and, for any instant of the simulation clock, shows the 3D scene (isometric or from the passenger's eyes), the robot panel with its screen and its message, the 3D screens of robot B, the attempt, the 2D map and the event list. Controls: «Reproducir» ("Play") / «Pausa» ("Pause") in wall-clock time multiplied by a speed (×0.5 to ×4), instant bar, jump to the previous or next event, and click on any event.

**How it reconstructs.** It does not re-simulate. It folds the events up to the requested instant and reads the poses at 5 Hz. The panel and the robot screens are drawn with the **same code** as the live view (`kioskModel`, `robotLookFor`) on the reconstructed state.

| Data item | Fidelity | Source |
|---|---|---|
| Panel screen (which screen) and its buttons | **Exact** at every instant | `robot.screen_changed`, chosen and requested destinations, C09 responses |
| Title and text of the panel and of the robot screens | **Exact only in files from `0.3.0-b8` and `0.4.0-b9`** (same text code). In earlier versions, including `8a91a40`, the current texts are shown with a warning: they are not historical evidence | `kioskModel` / `robotLookFor` on the reconstructed state |
| Robot state (idle, interact, guide, paused, arrived, waiting_passenger, blocked) | **Exact** | `robot.state_changed` |
| Attempt: status, chosen and requested destination, errors, helps, outcome | **Exact** | participant, moderator and system events |
| «Reanudar» ("Resume") available in the adaptive wait | **Exact** | `follow_recovered`, `follow_recovery_revoked`, `follow_resumed` |
| Operator responses (C09), processed confirmation, final explanation | **Exact** | `operator.response_selected`, `operator.debrief_shown` |
| Positions and headings | **Exact** at each sample (every 200 ms); **interpolated** linearly between two samples of the same attempt; **held** after the last one. In files without `poses[].attempt` the attempt of each sample is reconstructed from the restarts; the sample at the instant of a restart is not used | `poses[]`, `moderator.attempt_reset` |
| After a restart | **Exact** at the instant of the restart (start position of the robot and of the passenger); **held** until the first sample of the new attempt, because the participant may have started moving | `moderator.attempt_reset`, `robotHome`, `plan.start` |
| Passenger zone (shared queues) | **Exact**: same rule as the simulation (target, last requested, another matching one) | poses and destinations |
| Remaining distance («Quedan N m» ("N m left")) | **Estimated**: straight line to the stop of the requested destination | not in the file |
| Planned route, 3 s wait timer, researcher notice, participant camera, presses | **Not recorded** | — |

Each data item carries its label in the view («exacto» ("exact"), «interpolado entre muestras» ("interpolated between samples"), «estimado» ("estimated"), «no registrado» ("not recorded")), and the «Textos del panel» ("Panel texts") row states whether they are those of the file's version. The file's configuration is checked **by hash** (floor plan, scenario, check-in and C09 script, with the same computation as the exports): if it differs, even if the identifier matches, it is rejected with the reason; if it is missing, it is declared unverified. A file from a version with other texts is loaded with the warning visible.

## 3. Original / reconstructed comparison (F3-5)
**Unit** (`tests/unit/replay.test.ts`): four sessions simulated step by step, with the passenger walking with normal input (no teleports): A/B with wrong destination, pause, resumption, restart and success; adaptive following with wait, revoked recovery and resumption; check-in; and C09. At **every 50 ms step** the screen, robot state, attempt, «Reanudar», panel title and buttons and robot appearance match. Positions are exact at each sample and deviate by at most 0.15 m between samples (interpolation at 200 ms with ≤ 1.4 m/s).

**E2E** (`tests/e2e/replay.spec.ts`): a live A/B session at ×1 with the researcher, eight captured moments (welcome, choose, confirm, guiding, pause, robot at destination, in the zone, success), the JSON downloaded from the researcher view and the same instants in the replayer. Result in `docs/samples/c10/comparacion-original-reconstruido.json`:

| Moment | t (ms) | Original → reconstructed screen | Original → reconstructed robot | Robot deviation (m) | Passenger deviation (m) | Poses |
|---|---|---|---|---|---|---|
| bienvenida (welcome) | 4350 | welcome → welcome | idle → idle | 0.000 | 0.000 | interpolated |
| elegir (choose) | 4800 | choose → choose | interact → interact | 0.000 | 0.000 | exact |
| confirmar (confirm) | 5150 | confirm → confirm | interact → interact | 0.000 | 0.000 | interpolated |
| guiando (guiding) | 6500 | guiding → guiding | guide → guide | 0.024 | 0.000 | interpolated |
| pausa (pause) | 6900 | paused → paused | paused → paused | 0.010 | 0.000 | interpolated |
| robot en destino (robot at destination) | 45300 | arrived → arrived | arrived → arrived | 0.000 | 0.000 | interpolated |
| en la zona (in the zone) | 46700 | arrived → arrived | arrived → arrived | 0.000 | 0.070 | interpolated |
| éxito (success) | 50700 | arrived → arrived | arrived → arrived | 0.000 | 0.000 | interpolated |

In the eight moments the screen, panel view, title, robot state and attempt data match; the maximum position deviation is the one shown in the table. The captured instants fall between pose samples, hence the «interpolado» ("interpolated") label.

**Limits of the comparison:** the original instant is taken from the state published by the passenger view (every 100 ms); the position deviations come from the interpolation between samples. What is not recorded (route, timer) cannot be compared.

## 4. Bounded visual finish
**Scope:** materials, lighting and signage on the current terminal and Compañero, without changing geometry, navigation, routes or draw budget. No shadow maps.

| Element | Before | After | Basis |
|---|---|---|---|
| Floor | Almost uniform warm beige, faint joint, roughness 0.35 | Cooler gray stone, 3 px joint and slight veining, roughness 0.5 | Estimate (D-029); the polished floor in the photographs of the Incheon robot used only as a general hint |
| Light | Ambient 0.3; hemispheric 1.5; key 1.3; cool fill 0.55 | Ambient 0.12; hemispheric 1.15; warm key 1.7; cool fill 0.75; back light 0.35 | Estimate: warm light bounced off the bamboo roof and cool light from the facade (D-029) |
| Islands | Light matte box with gray trim | Lighter body, dark satin trim | Estimate |
| Compañero | Shell roughness 0.5; matte plinth | Shell 0.28 (gloss), satin plinth and bevel | Finish only; design and dimensions of D-024/D-025 untouched |
| Signage | No changes: contrasts checked in block 8 | — | — |

- **Discarded trial:** a first version with a very glossy floor (roughness 0.22) produced a blown-out reflection of the key light in the foreground; it was withdrawn.
- **Comparable screenshots** (same camera, same rasterizer): `docs/screenshots/visual-before/` and `visual-after/`: `ac2-ab.png`, `ac2-facturacion.png` (from START-1 looking north, `tools/pilot/capture-ac2.ts`), `robot-guiding.png`, `robot-closeup.png`, `checkin-guiding.png` and `researcher-iso.png`.
- **Estimated elements:** the whole finish (D-018, D-029, D-034). The available references are texts and drawings; no photographs of T4 have been inspected on screen, and the press photographs of the Incheon robot (`assets/reference-private`, not published) are not reproduced (D-024).
- **Budget:** `researcher-m7.spec.ts` and `robotScreen.spec.ts` pass after the change (draw calls within M-7; contrast of the robot screens unchanged: they have no tone mapping). The two-minute rehearsal is repeated in §6.

## 5. Closure documentation
- `docs/ROADMAP.md` and `docs/TRACEABILITY.md`: section "Status at closure" with each criterion and requirement.
- `README.md`: startup, views and parameters, including the replayer.
- `docs/LIMITATIONS.md`: single list of limitations and pending items.
- `docs/academic/RESUMEN_PARA_CLAUDE_DESKTOP.md`: final version, functions, changes with respect to `8a91a40`, data, and what the academic report must not claim.
- `docs/ARCHITECTURE.md`: modules `sim/replay` and `apps/replay`.
- `DECISIONS.md`: D-033 with its merge; D-034.

## 6. Historical validation (initial delivery, `b37fcab`)
This section keeps the validation of the initial delivery. **The definitive validation of the final code is the one in §8**, because Work's two reviews changed the replayer and its tests after `b37fcab`.

**Commit measured at the time:** `b37fcab` (clean tree): three separate commits on top of `8feea4f`: `16f146e` (replayer), `bd60856` (visual finish) and `b37fcab` (documentation).

| Command | Result |
|---|---|
| `npm run typecheck` | No errors |
| `npm test` | **246/246** (new: 5 from `replay.test.ts`) |
| Full `npm run e2e` | **122/122** on `b37fcab` (25.3 min; load average 4.5 at start). Includes the two replayer tests, the two offline tests (`offline.spec.ts`), the M-7 budget (`researcher-m7.spec.ts`) and the rendered contrast of the robot screens after the finish |
| `tests/e2e/researcher-m7.spec.ts`, `robotScreen.spec.ts`, `concepts.spec.ts` after the visual finish | 11/11 (targeted run during development), repeated within the full suite |

**Targeted tests during development** (before the suite): `replay.spec.ts` was corrected four times for failures of the test itself, not of the replayer: contrast of the event list (rows dimmed with opacity; now white background and border), reading the panel DOM before it was redrawn with the snapshot (≤ 100 ms; it now waits), reading the instant before React committed the jump (now `expect.poll`), and a «anterior» ("previous") jump from the first mark, which does not exist. An intermediate failure with `robot en destino` was the same DOM race.

**Sample sessions:** those of this initial delivery were regenerated later; the ones in the repository come from the definitive suite on `bee9bbb` (§8).

**Two-minute performance rehearsal:** the definitive one is in §8, on `4a850bf` with a clean tree and on mains power; the code is the same as that of `bee9bbb`.

## 7. Pending items (single list)
See `docs/LIMITATIONS.md`. Those that depend on people: the manual check with VoiceOver (Fabricio, before the defense), Work's final audit and the approval of the decisions that remain proposed (D-026 to D-029 and D-034).

## 8. Corrections after Work's reviews of PR #20 and definitive validation
1. **Restarts and old files.** Without `poses[].attempt`, after the first restart the replay stayed at the start position. Now the attempt of each sample is reconstructed from the restarts (a sample strictly after a restart belongs to the attempt that the restart opened; the one taken at the same instant is ambiguous and is not used), it never interpolates between attempts, and the start position is only "exact" at the instant of the restart: afterwards it stays "held" until the first sample. **Regression:** file without `poses[].attempt` or `exportedAt` with movement in the second attempt, compared step by step with the live session.
2. **Shared queues.** Work's case reproduced (task T-ZM2043, request ZM2041, passenger in the shared queue: the simulation gives ZM2043 and the replayer gave ZM2041). It now applies the same priority as `MissionSim.zoneOf`: task target, last requested destination and then another matching destination. **Regression:** that case and the case of a requested destination versus another matching one, compared with the simulation at every step.
3. **Compatibility.** The floor plan hash was not enough. The replayer now declares what it can reconstruct faithfully: screens, states, attempt and positions are read from the file in any version; the **texts** are only the ones the participant saw in `0.3.0-b8` and `0.4.0-b9`, whose text code is the current one. With another version, including `8a91a40`, it loads with a visible warning and the «Textos del panel» row indicates it. A different check-in configuration is rejected. **Regressions:** unit (version classification) and E2E (file with `appVersion` `0.2.2-b2` and without `poses[].attempt`: warning and label).
4. **Documentation.** The fidelity table (§2) distinguishes screen from texts, and the start position after a restart; `docs/LIMITATIONS.md` and D-034 record it; the summary for Claude Desktop replaces «conserva el comportamiento de la referencia» ("preserves the behavior of the reference") with the list of documented changes, including preventing movement before «Empezar» ("Start").

5. **Hash-based compatibility (review of `e468fe5`).** Comparing `checkinId` was not enough: Work reproduced a session with the same identifier and another configuration («ZM 2043 · Roma» (Rome) in the session, «París» (Paris) in the replayer, shown as exact). The replayer now compares `scenarioHash`, `checkinHash` (when the scenario uses check-in) and `wizardScriptHash` (when the session is C09) with the hashes of this version, computed with the **same `hashOf`** as the exports, in addition to the floor plan. If they differ, it **rejects** the replay with the reason; if the file does not carry them (earlier than block 6), it loads, **declares that it could not be verified** and does not treat the texts as exact. The texts are only treated as exact with the current text version **and** the verified configuration. **Regressions:** unit tests with the same id and different content for check-in (Rome/Paris), scenario and C09 script; file without hashes; tampered file; E2E with an altered scenario hash (rejection) and without hashes (notice).

**Tests of this round:** (`bee9bbb`, clean tree; `git diff b37fcab..bee9bbb -- src tests` only touches the replayer, its tests and the regressions)

| Command | Result |
|---|---|
| `npm run typecheck` | No errors |
| `npm test` | **252/252** (new: 6 regressions from the review in `replay.test.ts`) |
| Full `npm run e2e` | **122/122** on `bee9bbb` (23.6 min; 10:27–10:51, on mains power, load average 4.6 at start) |

**Failed run kept on record:** a suite launched at 00:37 on battery power ended at 06:43 with 21 tests timed out from the halfway point onward (from 1 to 24 minutes each), the pattern of a suspended or saturated machine. Log and traces in `.local/e2e-traces/2026-12-11-b10-night/`. It is not taken as a result; the cause (suspension, load) is not isolated.

**Sample sessions (the ones in the repository):** regenerated in the full run on `bee9bbb` (`meta.build.commit = bee9bbb…`, clean tree, `automatedTest = true`).

**Performance rehearsal (preliminary, not definitive; superseded by the definitive one below):** it was run right after the suite, on the build of `bee9bbb` with the tree **dirty only in `docs/samples/`** (the sample sessions that the suite had just regenerated), so `meta.build.treeClean` is `false` even though the code was that of `bee9bbb`; in addition, the machine switched to battery power during the check-in rehearsal. Files `bench/results/2026-12-11-defense-rehearsal-m2-b10-prelim-*.json`. Values: p95 17.6–17.8 ms in the 16 measurements; 29 / 30 calls in A/B and 38 / 49 in check-in; 16 `success_independent` sessions; 3 s wait shown in all of them. **Repeated with a clean tree and on mains power: done on 2026-12-11 (13:26–13:43), on mains power throughout the rehearsal and with a load average of 4.0 at start.**

**Code measured:** `4a850bf`, clean tree. Compared with `bee9bbb` (the E2E suite), only `docs/samples/`, `bench/results/` and this report change: `git diff bee9bbb..4a850bf -- src tests` is empty. The 16 exports of the rehearsal (one per attempt: 16 closed attempts in 8 sessions, two per run) carry `meta.build.commit = 4a850bf…`, `treeClean = true`, conditions fixed guiding / collisions off and closure `success_independent`.

| Scenario and conditions | Configuration | Run | Passenger: FPS · p95 · max. | Researcher: FPS · p95 · max. | Calls |
|---|---|---|---|---|---|
| A/B · fixed guiding · collisions off | 1920 × 1080 · DPR 1 | 1 | 59.8 · 17.6 ms · 350 ms | 59.7 · 17.6 ms · 384 ms | 29 / 30 |
| A/B · fixed guiding · collisions off | 1920 × 1080 · DPR 1 | 2 | 59.9 · 17.6 ms · 67 ms | 59.9 · 17.6 ms · 67 ms | 29 / 30 |
| A/B · fixed guiding · collisions off | Native · DPR 2 | 1 | 60 · 17.6 ms · 33 ms | 60 · 17.6 ms · 33 ms | 29 / 30 |
| A/B · fixed guiding · collisions off | Native · DPR 2 | 2 | 59.9 · 17.7 ms · 83 ms | 59.9 · 17.7 ms · 83 ms | 29 / 30 |
| Check-in · fixed guiding · collisions off | 1920 × 1080 · DPR 1 | 1 | 59.9 · 17.6 ms · 50 ms | 59.9 · 17.6 ms · 51 ms | 38 / 49 |
| Check-in · fixed guiding · collisions off | 1920 × 1080 · DPR 1 | 2 | 60 · 17.6 ms · 34 ms | 60 · 17.6 ms · 34 ms | 38 / 49 |
| Check-in · fixed guiding · collisions off | Native · DPR 2 | 1 | 60 · 17.7 ms · 33 ms | 60 · 17.7 ms · 51 ms | 38 / 49 |
| Check-in · fixed guiding · collisions off | Native · DPR 2 | 2 | 59.9 · 17.6 ms · 83 ms | 59.9 · 17.6 ms · 99 ms | 38 / 49 |

- **M-9 is met** in the 16 measurements (p95 17.6–17.7 ms). **So is M-7:** 29 / 30 and 38 / 49 calls, against the limit of 60. Compared with the block 9 figures, after the visual finish there is one more call per view in A/B (28 / 29 → 29 / 30) and two more per view in check-in (36 / 47 → 38 / 49); it remains within budget.
- An isolated spike of 350–384 ms in the first A/B run, which does not move the p95; cause not isolated, as in earlier rehearsals.
- **3 s wait shown to the researcher** in the 16 attempts, between 22 and 105 ms after entering the zone.
- Files: `bench/results/2026-12-11-defense-rehearsal-m2-b10-final-ab.json` and `…-b10-final-checkin.json`. The preliminary rehearsal (`…-b10-prelim-*.json`) remains only as a record.**

