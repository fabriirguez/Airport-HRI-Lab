# Block 9 — Wizard of Oz (C09; F3-1…F3-3; D-033)

Date: 2026-12-10 · Status: **corrected after Work's reviews of `58df637` (§9) and `32121b4` (§9.8); delivered for a new review** · Branch `fase3/b9-mago-de-oz` from `d25836e` (PR #18 merged) · Independent PR, open.

**Versions.**
- The academic reference is still **`8a91a40`**.
- The default mission, scripted and screen-driven, does not change: same behavior and same `params`, and therefore the same `paramsHash` and `effectiveHash` as before the block.
- The C09 mode only exists if it is requested with `?mode=wizard`.
- `meta.appVersion` becomes `0.4.0-b9` (approved by Work). The code is identified by `meta.build.commit`.

## 1. Assignment and result
| Item (Work, 2026-12-10) | Result | Evidence |
|---|---|---|
| Optional C09 mode: A/B, T-A, fixed guiding, collisions off; default mission and `8a91a40` untouched | Done | `wizardConfigProblem` and the warning «Configuración no válida para el modo C09» ("Invalid configuration for Wizard of Oz mode"). Test that the default mission is unchanged (`wizard.spec.ts`) |
| Channel: oral request heard by the operator and written response on the screen; recorded as a mixed interaction; no ASR, LLM or external services | Done | `meta.conditions.channel = oral_request_written_response`; `params.control`; D-033 |
| Instruction and separate card «Mostrador A» ("Counter A") | Done | Script `c09-v1`; card and label in the passenger view (screenshots §5) |
| Operator view in another window: note down what is heard, classify and choose only script responses; free text only for transcriptions and notes | Done | `?view=operator` (`src/apps/operator/OperatorApp.tsx`) |
| When a destination is processed, the existing confirmation; «Guíame» ("Guide me") belongs to the participant | Done | The operator view has no «Guíame». Unit and E2E tests |
| Four script branches | Done | §2; `wizard.test.ts` and `wizard.spec.ts` |
| Separate the transcribed request, the operator decision and the presented response; operator turns, times, clarifications and errors kept apart from the participant's | Done | Actor `operator`; three records (§3) |
| Manual, declared turn boundaries | Done | `boundary: manual` in events and CSV; notices in the operator view and in the dictionary |
| Reject duplicated commands or commands addressed to another session or attempt | Done | `applyWizardCommand`; `operator.command_rejected` (§4) |
| Mode, channel and script in the configuration identity; JSON, CSV and dictionary updated with compatibility | Done | `params.control`, `meta.config.wizardScript*`, `meta.conditions.control/channel`; `…_turnos.csv`; `docs/DATA_DICTIONARY.md` §1, §2.5, §3 and §5 |
| Check the four branches, the confirmation, the isolation and the exports | Done | §6 |
| Screenshots of the two views, exported test session | Done | §5; `docs/samples/c09/` |
| Final explanation to the participant (C09) | Done, text approved by Work (§9) | Shown by the operator once the attempt is closed |
| Automated-test data identified as test data | Done | `?test=automated` → `meta.automatedTest = true`, `sessionType = demo`; participant `PRUEBA-AUTOMATICA` |

## 2. Script and branches
**Instruction:** «Tienes que facturar. Pídele al robot de viva voz que te ayude a llegar a tu mostrador.» ("You have to check in. Ask the robot out loud to help you get to your counter.") **Card:** «Mostrador A».

| Operator classification | Script response | On the robot screen |
|---|---|---|
| Clear request for A | Process A | Existing confirmation «¿Te acompaño a este mostrador? · Mostrador A» ("Shall I go with you to this counter? · Counter A"), with «Guíame» and «Cambiar» ("Change") |
| Clear request for B | Process B, without correcting toward A | Confirmation of B. `system.request_target_discrepancy` is recorded (B requested, A in the task). If the participant presses «Guíame», the destination error is theirs (`participant.error`), as in the default mission |
| Ambiguous (1st) | «¿A qué mostrador quieres ir?» ("Which counter do you want to go to?") | Text, no buttons |
| Ambiguous (2nd) | «Dime la letra de tu mostrador» ("Tell me the letter of your counter") | Text, no buttons |
| Ambiguous (3rd and later) | **On-screen fallback** «Puedes elegir tu mostrador en la pantalla» ("You can choose your counter on the screen") | Text and the list «Mostrador A» / «Mostrador B» ("Counter B"). The participant chooses by touch: existing flow. It does not count as a clarification (§9.5) |
| Outside the catalog | «En esta prueba puedo acompañarte al mostrador A o al B. ¿A cuál quieres ir?» ("In this test I can go with you to counter A or B. Which one do you want to go to?") | Text; then the branches continue |
| Off-task (does not request a counter) | «Puedo ayudarte a llegar a un mostrador. ¿A qué mostrador quieres ir?» ("I can help you get to a counter. Which counter do you want to go to?") | Text, recorded separately. It is not a participant error (§9) |

- **Clarification cycle** (Work): two clarifications and then the on-screen fallback, which persists. The count is kept even if out-of-catalog or off-task requests are interleaved, and it returns to 0 when a destination is processed.
- **C09 welcome:** the usual title («Hola. Puedo acompañarte a tu mostrador.» ("Hello. I can go with you to your counter.")) **without the «Pedir ayuda» ("Ask for help") button**, because the request is oral. The robot's 3D screen does not show it either, and its printed label reads «Pide ayuda hablando» ("Ask for help by speaking") only in C09. The initial card asks the participant to come closer and speak; it does not invite them to touch the screen.

## 3. Operator, log and data
**Steps in the operator view:**
1. «Inicio de turno» ("Turn start") and «Fin de turno» ("Turn end"): manual marks.
2. Transcription («Lo que has oído» ("What you heard")).
3. Classification.
4. Response: the script's response is highlighted. A different one requires a second click and is recorded as an operator error.
5. Notes.
6. Final explanation.

The view also shows what the participant sees on the robot screen and the attempt log. Each step is a command that the passenger simulation validates; the view shows whether it was applied or the reason for its rejection.

| Record | Event | Actor |
|---|---|---|
| Request transcribed by hand | `operator.request_transcribed` (`origin: manual_transcription`, revisions) | `operator` |
| Operator decision | `operator.request_classified`, `operator.response_selected` (prescribed response, chosen response and whether it follows the script) | `operator` |
| Decision applied to the screen | `operator.response_selected` also carries what is applied (`kind`, text or destination, screen) and the latency **up to the decision** | `operator` |
| Response confirmed on screen | `robot.response_presented`: the **passenger view** confirms that its panel has been painted with the response, with the latency up to that confirmation (§9.3) | `robot` |
| Turns | `operator.turn_started` / `turn_ended` (`boundary: manual`) | `operator` |
| Operator errors | `operator.error` (`script_deviation`) | `operator` |
| Rejected commands | `operator.command_rejected` | `operator` |
| Notes and final explanation | `operator.note`, `operator.debrief_shown` | `operator` |
| Participant actions on the screen | `participant.guide_requested`, `participant.destination_selected`… | `participant` |

**Per-attempt summary** (attempts CSV): turns, clarifications, on-screen fallbacks, out-of-catalog information replies, redirections of off-task requests, turns following a clarification, operator errors, discrepancies, participant errors following an operator deviation, applied and confirmed responses, and the medians of the two latencies. They are `na` in scripted sessions and `unknown` in earlier files.

**New table `…_turnos.csv`:** one row per turn with marks, transcription, final classification and its revisions, prescribed and chosen response, what was applied, whether the painting was confirmed, and the two latencies.

## 4. Isolation
Each command carries session, attempt, turn and a unique identifier. The passenger simulation rejects and records:
- a command for **another session**, including that of a reloaded passenger tab;
- a **repeated identifier**: the command is applied only once;
- a command for **another attempt**, for example after «Reiniciar intento» ("Restart attempt"), or for an **earlier turn**, notes included (§9.1);
- a **step that is impossible** at that moment: responding without marking the end of the turn or without classifying, responding twice, processing after «Guíame», or showing the explanation while the attempt is open.

The operator view is linked to the passenger session by the same rule as the researcher view.

## 5. Screenshots and test session
**Passenger:**
- `b9-pasajero-1-peticion-oral.png`: task, card and screen without buttons.
- `b9-pasajero-2-aclaracion.png`.
- `b9-pasajero-3-confirmacion.png`.
- `b9-pasajero-4-explicacion-final.png`.

**Operator:**
- `b9-operador-1-tramitado.png`.
- `b9-operador-2-registro.png`.

**Researcher:** `b9-investigador.png` (condition «Mago de Oz (C09) · voz simulada» ("Wizard of Oz · simulated voice") and «prueba automática» ("automated test")).

**Catalog:** entries ST-24…ST-31, with screenshots `st-24.png`…`st-31.png` in inspection mode.

**Test session** (`docs/samples/c09/`): JSON and the four CSVs of a complete session generated by the E2E. The run is: off-task request, out of catalog, two clarifications, A, «Guíame», success and final explanation. It is marked as an automated test (`LEEME.md`).

## 6. Tests
**Commit measured:** `58df637` (clean tree).

| Command | Result |
|---|---|
| `npm run typecheck` | No errors |
| `npm test` | **227/227**. New: `wizard.test.ts` (18) and the C09 session of the data dictionary; catalog with 31 entries |
| `npm run e2e` | **117/117** in one full run (21.3 min, load average of 4.9 at start). New: `wizard.spec.ts` (12) and the eight C09 entries of the inspection mode |

**What `wizard.spec.ts` checks**, with two real windows and the controls of the operator view:
- **Complete session:**
  - out-of-catalog destination, two clarifications and a clear request for A;
  - confirmation on the screen, with no «Guíame» in the operator view;
  - the participant's «Guíame», following and success;
  - final explanation;
  - download of the JSON and the four CSVs from the researcher view.
- **Branch B:** processed without correction, with the discrepancy recorded; «Guíame» toward B is a participant error.
- **Three ambiguous requests:** the on-screen list and the participant's choice by touch.
- **Script deviation:** requires a second click and is recorded as an operator error, not a participant error.
- **Isolation:** duplicated command, another session, another attempt and reloaded passenger.
- **The participant view does not give the operator away:** «operador» ("operator"), «Mago de Oz» ("Wizard of Oz"), «voz simulada» ("simulated voice"), the transcription and the notes do not appear.
- **Invalid configurations:** check-in, adaptive following, collisions on and another task are rejected without creating a session.
- **Default mission untouched:** «Pedir ayuda», `scripted/screen` conditions and the operator view warning that there is no C09 mode.
- **Accessibility:** axe-core with no violations in the operator view and in the C09 response; «Inicio de turno» can be reached and pressed with the keyboard.

**Exported test session** (`docs/samples/c09/`):
- `meta.build.commit = 58df637…`, `treeClean = true`;
- `meta.automatedTest = true`, `sessionType = demo`, participant `PRUEBA-AUTOMATICA`;
- conditions `fixed / off / wizard / oral_request_written_response`; script `c09-v1`;
- closure `success_independent` with no errors; four turns in `…_turnos.csv`.

## 7. Questions for Work
The five from the previous delivery were resolved in the audit (§9). There are no new questions.

## 8. Limits
- **The voice is simulated:** there is no audio, recording or recognition. The transcription is the operator's and may contain the operator's errors.
- **The turn boundaries are marked by hand by the operator:** their durations and the latency depend on the operator's reaction; they are not speech times.
- There are two wall-clock latencies measured from the turn-end mark: up to the operator's decision, which includes the command's trip through the local channel, and up to the paint confirmation of the passenger panel. Neither proves that the participant has read the response, and the robot's 3D screen is not measured.
- **The operator must be in the same room** and the participant must not see the operator's window. The simulator does not guarantee this: it is a protocol condition.
- The C09 mode only covers the A/B mission with task T-A. Check-in, adaptive following and collisions are left out, as Work requested.
- The final explanation is shown on the screen. The moderator's oral explanation is outside the simulator.
- There is no session replay and no final visual finish: they belong to the next block.

## 9. Corrections after Work's audit of `58df637`
The four data faults were reproduced before being corrected, in a temporary test on `58df637`:

| Fault | Reproduction |
|---|---|
| Late note | Turn 1 ended, turn 2 open, note addressed to turn 1: accepted and stored in turn 2 |
| Two clear requests for B | A single discrepancy |
| B corrected to A before responding | One discrepancy counted |
| Decision and presentation | Same `t_real` in `operator.response_selected` and `robot.response_presented` |
| A requested, B processed by mistake, «Guíame» | Operator error and participant error not distinguished |

### 9.1 Note in the wrong turn
- The note carries its turn (0 before the first one). A late command for an earlier turn is rejected with `stale_turn` and is recorded in `operator.command_rejected`.
- **Regressions:** unit (the late note is not stored and no note changes turn; note before the first turn) and E2E with a late command sent through the channel.

### 9.2 Discrepancies per turn and by final classification
- The discrepancy is decided when the turn is responded to, using the **final classification** (the last one), and it is recorded once per responded turn (`basis: final_classification_of_turn`).
- All revisions remain in `operator.request_classified` (`reclassified`), and the turns table carries `classification_revisions`.
- **Regressions:** two B turns → two discrepancies; B corrected to A → none, with the two revisions in the history; A corrected to B → one.

### 9.3 Decision and presentation separated
- `operator.response_selected` records the **decision and its application** to the screen state, at the same instant within the simulator, with `decisionLatencyFromTurnEnd*`.
- `robot.response_presented` is now emitted by the **passenger view**: when the DOM of its panel (`data-testid="kiosk"`, the robot's HTML screen) shows the expected screen and the response text, it sends the confirmation after the frame that paints it (double `requestAnimationFrame`). It carries `confirmedBy: passenger_panel` and the latencies from the decision and from the end of the turn.
- **Which screen confirms:** the passenger panel. **Limits:** the robot's 3D screen is not measured; it is updated in the same frame but is not checked. And the confirmation does not prove that the participant has read the response.
- A response is confirmed only once. The confirmation names the **attempt**, turn and response (§9.8). Duplicates, confirmations from another attempt, for another response, and those arriving after a screen change are rejected and recorded (`robot.presentation_confirmation_rejected`). A response that was replaced by another, whose screen changed before it was confirmed, or whose attempt was restarted is recorded as `robot.presentation_unconfirmed`.
- The summary separates `decision_latency_median_real_ms` and `presentation_latency_median_real_ms`, and counts `responses_applied` and `responses_presented`.
- **Regressions:** unit tests with a delayed update (the confirmation arrives 300 ms of simulation time later and keeps its time), duplicates and unconfirmed responses; E2E with the participant out of range: the response is decided, stays pending and is confirmed only once when the participant comes back and the panel paints it, with more than one second between decision and presentation.
- In the sample session, the five responses carry their decision and their later confirmation, with no rejections.

### 9.4 Provenance of the participant error
- In C09, `participant.error` carries `provenance`: `participant_choice`, `operator_route` or `operator_route_after_deviation`, and `operatorTurn`.
- The action of confirming B is kept as a participant action. With `operator_route_after_deviation` no discrepancy is recorded, because the participant did not request B, and the summary counts it in `errors_after_operator_deviation`.
- The scripted mission does not add these keys.
- **Regressions:** the three provenance cases and the data shape of the scripted mission.

### 9.5 Names and counts
- The on-screen fallback becomes `kind: screen_choice` (`offer_screen_choice`) and is counted in `wizard_screen_choice_offers`, not as a clarification.
- `turns_after_clarification` replaces «reformulaciones» ("reformulations"): turns opened after a response that was not a processing of a destination. The dictionary warns that it does not prove a reformulation.
- Out-of-catalog information replies and redirections of off-task requests are counted separately.

### 9.6 Work's decisions applied
- **Final explanation:** approved text, including data withdrawal. Script `c09-v2`; the script hash changes, and with it the identity of C09 sessions.
- **Welcome without button:** accepted. Robot B's printed label «Pide ayuda hablando» only in C09 (unit test) and an initial card with no invitation to touch the screen (E2E test).
- **Clarification cycle:** kept when out-of-catalog or off-task requests are interleaved, and reset when a destination is processed. Documented this way in D-033 and in the dictionary.
- **Off-task requests:** category `off_task` and response `redirect_to_task`, recorded separately; neither an unanswered request nor a participant error. Catalog entry ST-32.
- **Version:** `0.4.0-b9`.

### 9.7 Tests of the previous round (`9c7f8e6`)
- `npm run typecheck` with no errors; `npm test` 240/240.
- Full `npm run e2e`: **118/120** (25.5 min), with a system load average of 17 during part of the run. The two failures, described separately:
  - **`checkin.spec.ts`, "asking for the other flight…":** it timed out at 120 s while pressing «Detener» ("Stop"). The trace shows the button unstable and then gone; the final screenshot shows the robot already at its destination and the passenger out of range of the screen. The test ran at ×8 and depended on the click arriving before the robot left the 4 m. **Cause in the test**, corrected in §9.8.
  - **`screenreader.spec.ts`:** **it was not a timeout** but an assertion on the content of the accessibility tree: the tree was captured when the attempt closed, before the panel was redrawn with the success screen (≤ 100 ms). The test now waits for the success panel (`32121b4`).
- Isolated reruns passed (13/13), but an isolated rerun does not replace the full run; the high load is an observed circumstance, not a proven cause.

### 9.8 Work's review of `32121b4`
**Screen confirmation bound to the attempt.**
- **Case reproduced by Work:** attempt 1, turn 1, `route_CK-A` pending confirmation; restart; attempt 2, turn 1, `route_CK-A`; the late confirmation from attempt 1 arrives and was being accepted in attempt 2.
- **Correction:** the confirmation carries the attempt (`confirmResponsePresented(attempt, turn, responseId)`), the tracking key is attempt/turn/response, and the simulation rejects with `other_attempt` any confirmation that does not belong to the current attempt. On restart, a pending presentation is recorded as `robot.presentation_unconfirmed` (`attempt_reset`) in the old attempt. In the passenger view, the callback key includes the attempt, the pending `requestAnimationFrame` is canceled when the pending response changes, and the callback re-checks attempt, turn and response before confirming.
- **Regression** (`wizard.test.ts`): Work's exact case; the old confirmation is rejected, the new one is confirmed once and the second one is `duplicate`; the summaries of the two attempts end at 1 applied / 0 confirmed and 1 / 1.

**Wrong-flight check-in test.**
- It runs at **×1**. After «Guíame», the participant walks toward the robot while pressing «Detener» when it is within reach, as a person would; the robot is slower than the passenger, so the stop does not depend on the speed of the click. The checks are the same: one error for requesting Lisbon, change to London, route up to A's stop, and a single error.
- **Test time limit:** it went from 120 to 180 s because the run at ×1 lasts longer than at ×8. What stabilizes the test is the run, not the margin; the PR comment that said «no se amplió el timeout» ("the timeout was not extended") was incorrect (documentary correction accepted by Work, without rerunning tests; the results of `1cad7be` are kept).

**Tests of this round:** (`1cad7be`, clean tree)

| Command | Result |
|---|---|
| `npm run typecheck` | No errors |
| `npm test` | **241/241** (new: Work's exact case about the attempt) |
| Full `npm run e2e` | **120/120** (23.9 min; load average of 5.0 at start), with no isolated reruns |

Test session (`docs/samples/c09/`) regenerated in that run on `1cad7be`.
