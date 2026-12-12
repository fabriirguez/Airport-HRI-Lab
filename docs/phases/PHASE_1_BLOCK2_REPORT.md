# Phase 1 · Block 2 — First playable 3D mission

Date: 2026-12-01 · Status: **delivered for mission testing** (agreed stop before the final visual finish). Authorization: Fabricio, after validating `f2cecfe` (D-017, closure of block 1).

## 1. What can be done
- **Passenger** (`/`): first-person view in the T4-P2 didactic section; «Empezar» ("Start") accepts the task; the robot's own screen: «Elegir mostrador» ("Choose counter") → CK-A or CK-B → «Guíame» ("Guide me") / «Cambiar» ("Change"); during guiding «Detener» ("Stop") / «Reanudar» ("Resume") / «Cambiar destino» ("Change destination"); independent movement by keyboard; V key to observe the robot without moving the passenger.
- **Researcher** (`/?view=researcher`, another window): 3D isometric view and 2D map with robot and passenger shown separately, route, attempt status, time on task, distances, notices, events, and «Marcar ayuda» ("Mark help"), «Marcar abandono» ("Mark abandonment"), «Reiniciar intento» ("Restart attempt"), «Exportar JSON» ("Export JSON").
- Procedural scene generated from the same JSON as block 1: islands, counters, obstacles, Y-shaped pillars, glazed facade, security strip, information point, wait zones; legible signage with system fonts (works offline).

## 2. Success rule and decisive test
The attempt only closes with success when **the passenger** enters the wait zone of the task's counter, after requesting guidance, and stays for 3 s (D-016, D-018). If the robot arrives and the passenger is still at `START-1`, the robot records `robot.arrived` with `passengerInTargetZone: false`, the screen changes to «Hemos llegado» ("We have arrived") and **the attempt remains open**. Tests:
- Unit `mission.test.ts`: robot arrives alone → `status: open`, no `system.attempt_closed`, passenger at the start; the summary recomputed from the export says `outcome: open`.
- E2E `decisive test`: the same case in the real app (Chrome), checking the exported session.
- E2E `researcher view`: the researcher view shows «El robot ha llegado; el pasajero no está en la zona. El intento sigue abierto.» ("The robot has arrived; the passenger is not in the zone. The attempt remains open."), with the passenger at (21.0, 55.0).

## 3. Screenshots (Playwright, production build, 1440×900)
| File | What it shows |
|---|---|
| `docs/screenshots/b2-passenger-kiosk-choose.png` | **Passenger's perspective** facing the robot, screen «¿A qué mostrador vas?» ("Which counter are you going to?") |
| `docs/screenshots/b2-passenger-guiding.png` | Passenger's perspective: the robot moves away guiding toward CK-A |
| `docs/screenshots/b2-observe-robot.png` | Robot observation camera; the passenger does not move |
| `docs/screenshots/b2-researcher-robot-arrived.png` | Researcher view after the robot's arrival with the attempt open |
| `docs/screenshots/b2-passenger-robot-arrived.png` | Passenger's perspective at that moment (the robot is behind a pillar, about 33 m away) |
The E2E screenshots are taken at ×8 speed (the «solo pruebas» ("tests only") notice is visible).

## 4. Tests executed
| Command | Result |
|---|---|
| `npm run typecheck` | no errors (tsc 5.9, strict) |
| `npm test` | **44/44** (block 1: 31; mission: 13 new — decisive test, stop outside the zone, independent success, no success without guidance, assisted success, abandonment, wrong destination corrected without erasing the error, screen reach, stop/resume, speed ≤ cruise, the passenger does not pass through islands, determinism, metadata and poses) |
| `npm run e2e` | **4/4**, stable over 3 consecutive runs (decisive; observing does not move and the keyboard does move; researcher view; screen unusable from afar) |
| `npm run build` | static build correct |

## 5. Issues resolved during the block
- With the researcher view in another tab, the browser froze `requestAnimationFrame` in the passenger's tab and the mission stopped. Now a single time accumulator advances with each frame and, if the tab is hidden, with a fallback timer.
- The E2E tests run against the production build (`vite preview`) to avoid reloads of the development server in the middle of a test.
- The robot screen tilted inward into the truncated-cone body; it now follows the taper.

## 6. Known limitations
- No collision between passenger and robot; the robot does not wait or detect loss of following (`follow_lost` is F2-1).
- The observation camera follows the robot from behind and can be hidden by islands on some stretches.
- The robot is the procedural archetype from block 0 with the screen adjusted; the finish according to S-01 is left for after this test.
- Performance on the M2 has not been measured (F1-14); the screenshots are from headless Chrome with SwiftShader, with no performance value.
- JSON export available; the full data dictionary (F1-11) and the CSV export remain pending.
- Layer rules with ESLint (F1-1) pending.
- `CK-C` still does not appear in the selector (it is not in the configuration); its test on the kiosk completes M-14 when decided.

## 7. Recorded events (summary; full dictionary in F1-11)
`system.session_created`, `participant.task_accepted`, `participant.kiosk_destinations_opened`, `participant.destination_selected` {counterId, correct}, `participant.guide_requested`, `participant.error` {kind}, `participant.robot_stop_requested`, `participant.robot_resume_requested`, `participant.camera_changed`, `participant.entered_wait_zone`, `participant.left_wait_zone`, `robot.state_changed`, `robot.screen_changed`, `robot.guide_started` {pathLength}, `robot.arrived` {passengerInTargetZone}, `robot.no_route`, `moderator.help_given`, `moderator.abandon_marked`, `moderator.attempt_reset`, `system.attempt_closed` {outcome, timeOnTaskMs, errors, helps}. Each event carries `seq`, `t_elapsed` (ms, simulation clock), `t_wall` and `actor`. Poses separately, every 200 ms.

## 8. Revision 2 · response to Work's audit of 0bf6268 (D-019)
**1. Guided success.** Previously it was enough to have requested guidance toward any counter. Now the last requested destination must be the task's one, and the 3 s of dwell count from the moment both conditions are met. New unit tests:
- Task A, guidance toward B, the passenger reaches A alone: `participant.reached_target_unguided` is recorded, the attempt remains open and the error is kept.
- Next, the passenger goes back to the robot, requests A, follows it and arrives: success with `errors: 1`.
- With the passenger already inside A, success comes 3 s after requesting A, not before.

**2. A single session.** Passenger-window lock, `sessionId` per window, researcher binding, commands with session and attempt, recorded rejection and delivery of the full session on close or reload. Checked:
- A second passenger is locked and does not emit.
- The «Marcar ayuda» command is applied to the bound session.
- On reload, the session is new, the researcher rebinds and archives the full previous one, and the events shown are those of the new one.
- A command aimed at a previous attempt is rejected (unit test).

**3. Time.** Each event carries `t_elapsed` (simulation) and `t_real` (real). The simulation recovers the time of a hidden or frozen window and records it. In the E2E, with the window marked as hidden and the thread blocked for 12 s, the difference was 20 ms:

| Measure | Value |
|---|---|
| Hidden real time | 12,330 ms |
| Simulation time in that interval | 12,350 ms |

`system.time_gap` (without clipping) and more than 50 poses during the jump were recorded. Note: headless Chrome does not mark a background tab as hidden, it only slows it down; the test forces the worst case.

**4. Full walkthrough with normal controls.** E2E at ×1: «Empezar» → «Elegir mostrador» → «Mostrador A» ("Counter A") → «Guíame», and the passenger follows the robot pressing W/A/D up to A's zone.
- Result: `success_independent`.
- The JSON downloaded with the researcher's «Exportar JSON» button has the same `sessionId` and the same attempt, contains the expected events, and its recomputed summary matches `system.attempt_closed`.
- Screenshot: `docs/screenshots/b2-passenger-full-route-at-counter-A.png`.

**Results:** typecheck with no errors; `npm test` 58/58; `npm run e2e` 7/7, two full consecutive runs.

## 9. Revision 3 · Work's test of 433d6d0 (D-020)
Work confirmed that the robot's arrival without the passenger leaves the attempt open. It requested two adjustments to the researcher panel:
1. **Download the last session when the passenger window is closed.** Previously, the closed session remained bound, «Exportar JSON» stayed disabled and «Sesiones anteriores» ("Previous sessions") only showed the unbound ones. Therefore it could not be downloaded without opening another window. Now «La ventana del pasajero se cerró…» ("The passenger window was closed…") appears with «Descargar la última sesión» ("Download the last session"): the full session delivered on close or, if it did not arrive, the events received marked as partial. E2E: the window is closed after the robot's arrival. The downloaded JSON is the full session, with the same `sessionId`, the attempt open, the events and the poses, and it was not necessary to open another window. Screenshot: `docs/screenshots/b2-researcher-session-closed.png`.
2. **Open-attempt notice.** It is computed from the passenger's position, the last requested destination and the 3 s of waiting, with the four cases of D-020. The unit tests cover the four cases plus the robot's arrival at a wrong counter and the absence of a notice. In E2E:
   - With the passenger at the start, the notice says «El robot ha llegado al Mostrador A. El pasajero está a 32,3 m de su zona de espera (necesita 3,0 s dentro). El intento sigue abierto.» ("The robot has arrived at Counter A. The passenger is 32.3 m from their wait zone (needs 3.0 s inside). The attempt remains open.")
   - In the full keyboard walkthrough, inside the zone «Lleva x s de los 3,0 s de espera; faltan y s» ("x s of the 3.0 s wait elapsed; y s remaining") appears, and the notice disappears on closing with success.

**Fix found while repeating the tests.** In one out of every few runs, the closing `timeOnTaskRealMs` differed by 1 ms from the value recomputed from the export. The closure used unrounded real-clock readings, different from the ones that stamped the events. Now the durations are computed with the same rounded stamps that the events carry, so that the recomputation matches exactly (R4). A unit test with a fractional real clock reproduces the offset with the previous logic.

**Results:** typecheck with no errors; `npm test` 66/66; `npm run e2e` 8/8, in three full consecutive runs.

## 10. Next step after the test
Depending on what you observe: robot finish according to S-01, measurement on the M2 (F1-14), data dictionary and CSV (F1-11), `follow_lost` and inspection states (Phase 2).
