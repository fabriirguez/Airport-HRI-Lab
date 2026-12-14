# Phase 1 · Block 4 — Integration of robot B «Compañero» (D-024, D-025)

Date: 2026-12-02 · Status: **reviewed by Work on `af1019b`: correction approved; instruction adjustment delivered** (§8, §9) · Branch `fase1/b4-integrar-robot-b`, based on `main` after merging PR #7.

## 1. Objectives and acceptance criteria
| Criterion (request from Fabricio via Work) | Result | Evidence |
|---|---|---|
| B is the mission robot, in a separate PR | Met | B replaces the provisional robot in both views; an E2E test checks it in both (§3) |
| Front button «Pedir ayuda» ("Ask for help") | Met | First button on the robot screen and a printed label under the model's grip (screenshot 1) |
| Rear destination signaling | Met | Rear screen «Sígueme» ("Follow me") with the large letter and a pennant with the letter, legible from the front and from behind (screenshot 2) |
| Robot arrival distinct from the passenger's success, with the three-second rule | Met | «Mostrador A/B · Te espero aquí» ("Counter A/B · I'll wait for you here") when the robot arrives; «Has llegado ✓» ("You have arrived ✓") only after 3 s in the zone (D-019). Unit and E2E tests (§3) |
| Approved map and routes unchanged | Met | Drawing v2 (hash `1c6707e1dba8…`) and routes of 35.87 and 35.95 m intact; the robot only turns in place on arrival |
| Three screenshots from the passenger's perspective | Met | §2 |
| Case in which the robot arrives alone | Met | E2E and screenshots (§2) |
| Two-minute rehearsal on the M2 with both windows | Met with an incident | Five valid runs; one voided because the computer went to sleep (§4) |
| M-7 in the researcher view | **Still not met** | 151 draw calls versus 60 (§4.2) |

## 2. Screenshots for the review
| File | What it shows |
|---|---|
| `docs/screenshots/b4-1-primer-contacto.png` | **First contact.** The passenger at START-1 sees the robot head-on at 2.5 m: screen «Hola. ¿Te acompaño?» ("Hello. Shall I accompany you?") with the «Pedir ayuda» button, illuminated grip and «PEDIR AYUDA» ("ASK FOR HELP") label |
| `docs/screenshots/b4-2-seguimiento-diagonal-giro.png` | **Diagonal following during a turn**, route to B. The passenger is 1.7 m behind, offset about 32° from the robot's axis, while the robot turns. The rear screen «Sígueme · B» ("Follow me · B") and the pennant with the B are visible |
| `docs/screenshots/b4-3-llegada.png` | **Arrival.** After the 3 s in A's zone, the passenger turns toward the robot, which faces them with «Has llegado ✓»; band, arc and pennant in green. The «Tarea finalizada» ("Task finished") strip does not cover the scene |
| `docs/screenshots/b4-robot-solo-pasajero.png` | **Robot alone.** The passenger has not moved from START-1; the robot is about 37 m away and the kiosk says «Mostrador A · Te espero aquí» ("Counter A · I'll wait for you here") |
| `docs/screenshots/b4-robot-solo-observar.png` | **Robot alone, «Observar al robot» ("Observe the robot") view (V).** The robot waits next to A facing the zone, with a coral arc and the pennant with the A, without the success green |
| `docs/screenshots/b4-robot-solo-investigador.png` | **Robot alone, researcher view.** Attempt OPEN; notice «El robot ha llegado al Mostrador A. El pasajero está a 36,5 m de su zona de espera (necesita 3,0 s dentro). El intento sigue abierto.» ("The robot has arrived at Counter A. The passenger is 36.5 m from their wait zone (needs 3.0 s inside). The attempt remains open.") |

**About the turn.** The two approved routes are straight after the first step (D-022). While the passenger follows it, the robot only turns at two moments: when leaving, facing START-1, and in the final approach to its stop. When leaving toward B, the passenger ends up beside the robot, not behind it. That is why screenshot 2 is taken in the final approach to B: it is the only turn with the passenger following diagonally from behind. At that moment the kiosk already shows «Quedan 0 m» ("0 m left").

## 3. Tests executed
| Command | Result |
|---|---|
| `npm run typecheck` | No errors |
| `npm test` | **86/86**. Includes `tests/unit/robotLook.test.ts`: sequence of looks, robot alone → «Te espera» ("Waiting for you"), 3 s rule (with 2.5 s in the zone the attempt remains open and without the success look; with 3.5 s it closes with success and the robot switches to «Llegada» ("Arrival")), abandonment, orientation toward the zone within 3° at A and at B, «Pedir ayuda» label and different colors between «Te espera» and «Llegada» |
| `npm run e2e` | **15/15** on the production build. New: the screenshots of §2, the robot-alone case (attempt open, without «Has llegado») and a test that checks with the readout probe that both views use B. The decisive test now requires «Mostrador A · Te espero aquí» without «Has llegado», and the full walkthrough requires «Has llegado ✓» after success |

The block 3 screenshots (`b3-*`) were restored after the E2E tests and are kept as a record.

## 4. Two-minute rehearsal on the M2
Protocol of `docs/phases/PERF_M2_DEFENSE_REHEARSAL.md`, with the script updated to «Pedir ayuda»:
- Local production build.
- Passenger and researcher visible, each in its own window.
- 1920 × 1080 at DPR 1 and native at DPR 2.
- Measured commit `6324d40`.

**Difference from the PR #6 rehearsal:** the computer was running **on battery (36–38%)**, not plugged in.

**Incident.** Two runs were interrupted because the Mac went to sleep, according to its power log (`pmset -g log`):
- **First attempt.** Idle sleep at 17:24:24, during the preparation of the first native run. It never measured; it was discarded entirely and repeated.
- **Repetition.** In the first 1080p run, the computer went to sleep 5 s into the measurement (18:15:12) and woke at 18:47. That run is **voided**: 6.1 s measured and a spike of 467–531 ms at the moment of sleep. It is in the JSON, but it does not count.
- **Additional runs.** The two 1080p runs were repeated with `caffeinate`, which prevents sleep.
- **Change in the script.** It now brings the passenger window to the front before waiting for the connection and saves the JSON after each run. I initially attributed the former to the pop-up window covering the passenger's; the power log shows that the cause was sleep. It is kept only as a precaution.

### 4.1 Smoothness (M-9: p95 ≤ 33 ms)
| Configuration | Run | View | Mean FPS | p95 (ms) | p99 (ms) | Max. (ms) | Frames > 33 ms |
|---|---|---|---|---|---|---|---|
| 1920 × 1080 · DPR 1 | 2 | Passenger | 59.9 | 17.6 | 17.7 | 66.8 | 0.03% |
| 1920 × 1080 · DPR 1 | 2 | Researcher | 59.9 | 17.6 | 17.7 | 83.3 | 0.06% |
| 1920 × 1080 · DPR 1 | 3 (caffeinate) | Passenger | 60 | 17.6 | 17.7 | 33.3 | 0% |
| 1920 × 1080 · DPR 1 | 3 (caffeinate) | Researcher | 60 | 17.6 | 17.7 | 33.3 | 0% |
| 1920 × 1080 · DPR 1 | 4 (caffeinate) | Passenger | 60 | 17.6 | 17.7 | 32.6 | 0% |
| 1920 × 1080 · DPR 1 | 4 (caffeinate) | Researcher | 59.9 | 17.6 | 17.7 | 34.1 | 0.04% |
| Native 2880 × 1864 · DPR 2 | 1 | Passenger | 60 | 17.6 | 17.7 | 17.8 | 0% |
| Native 2880 × 1864 · DPR 2 | 1 | Researcher | 60 | 17.6 | 17.7 | 17.8 | 0% |
| Native 2880 × 1864 · DPR 2 | 2 | Passenger | 60 | 17.6 | 17.7 | 17.8 | 0% |
| Native 2880 × 1864 · DPR 2 | 2 | Researcher | 60 | 17.6 | 17.7 | 17.8 | 0% |

- **M-9 is met** in the five valid runs, in both views. The p95 was 17.6 ms in all of them.
- **Spikes:**
  - The largest was 83 ms (1080p, run 2), with frames of more than 50 ms at 0.3 s and at 26.2–26.3 s. They do not coincide with moderator actions, which were at 43.7 and 87.6 s.
  - There were no spikes of 250–733 ms as in PR #6.
  - With five runs, that difference cannot be attributed to the robot or to any other cause. The cause of the PR #6 spikes remains unisolated.
- **Script completed:** each valid run closed two attempts with success (at about 44 and 88 s) and left the third in progress, as in PR #6.
- **Passenger JS memory:** 37.6, 47.1, 33.9, 32.5 and 47.7 MB.

### 4.2 Draw calls of the researcher view (M-7: ≤ 60)
| View | PR #6 (provisional robot) | This block (B integrated) | M-7 budget |
|---|---|---|---|
| Researcher (isometric of the whole sector) | 149 | **151** | 60 |
| Passenger (first person) | 25–35 | 27–30 | 60 |
| Researcher triangles | 7,374 | 7,716 | 150,000 |

- **M-7 is still not met in the researcher view**: 151 versus 60. B adds 2 calls compared with the provisional robot in the last measured frame, with the robot guiding (11 meshes versus 9).
- With the robot in the waiting or arrival look, B has 12 meshes, so the count would be 152. That value is derived from the model's count; it was not measured in the rehearsal.
- The excess comes from the terminal, not from the robot. The reduction (instancing pillars, signs and railings, and merging static geometry) remains pending and is not applied in this block.

Files: `bench/results/2026-12-02-defense-rehearsal-m2-robot-b.json` (includes the voided run) and `bench/results/2026-12-02-defense-rehearsal-m2-robot-b-1080p-repeat.json`.

## 5. Changes made
- `src/apps/shared/robotLook.ts` (new): pure mapping between the mission and the robot's look (table in D-025).
- `src/scene/robot/concepts/conceptB.ts`:
  - Looks «Parado» ("Stopped") and «Te espera».
  - «Pedir ayuda» label under the grip; above the grip it was hidden by the screen bezel.
  - Front and rear screen according to the look.
- `src/scene/robot/concepts/common.ts` and `conceptA.ts`: the six mission looks; A supports them for the explorer.
- `src/scene/Actors.tsx`, `PassengerApp.tsx` and `ResearcherApp.tsx`: B in both views, with «Pedir ayuda», «Mostrador X · Te espero aquí» ("Counter X · I'll wait for you here"), «Has llegado ✓» and the non-modal end-of-task strip.
- `src/sim/robot/robotController.ts` and `src/sim/mission/mission.ts`: on arrival, the robot turns in place toward the wait zone.
- `src/scene/RenderInfoProbe.tsx`: the readout probe additionally reports the robot model present and its look.
- Removed `src/scene/robot/buildRobot.ts` and `src/data/robot/robot-params.json`.
- `tools/bench/defense-rehearsal.ts`: script with «Pedir ayuda», passenger window to the front and saving after each run.
- Documentation:
  - `DECISIONS.md` (D-025).
  - `ROBOT_SPECIFICATION.md` §6.
  - `docs/design/ROBOT_CONCEPTS.md` (integration section and model cost).
  - `README.md`.

## 6. Limitations
- The D-024 sheets are kept without regeneration: they do not show the «Pedir ayuda» label or the new looks, which are visible in the explorer.
- The legibility of the rear signaling was only checked in screenshots, at an angle of about 32°. It has not been measured at what distance or angle it stops being legible.
- Rehearsal on battery and one run voided by sleep. For the defense, the computer should be plugged in and sleep disabled.
- Codex review not available: the configured model is not accessible with the ChatGPT account.

## 7. Proposed next step
Reduce the draw calls of the researcher view to meet M-7, and repeat the rehearsal plugged in.

## 8. Fix after Work's review: change of destination
**Problem reproduced.** With the robot waiting at B or stopped, when A was chosen on the panel, the robot's front screen still said «Mostrador B · Te espero aquí» ("Counter B · I'll wait for you here") or «Me he detenido» ("I have stopped"). The mapping between the mission and the robot's look gave priority to the robot's state over the panel. The simulation was already correct: the route only changed with «Guíame» ("Guide me") and the errors were kept.

**Fix** (`src/apps/shared/robotLook.ts` and `conceptB.ts`; details in D-025):
- While the panel is choosing or confirming, the front screen follows the panel. On confirming, it shows «¿Te acompaño a este mostrador?» ("Shall I accompany you to this counter?") with the chosen letter in large type.
- The rear screen, the pennant, the band and the floor arc keep the active route until «Guíame».

**Cases reproduced and regression tests:**

| Case | Unit test | E2E test (×1, normal controls) |
|---|---|---|
| Task A: requests B, reaches B and corrects to A | Errors = 2 before and after correcting. Route and robot state unchanged until «Guíame»; afterwards, the route ends at A's stop. It closes with success and keeps the 2 errors | Panel and front screen say the same thing («¿Te acompaño a este mostrador?» with A). Rear «Mostrador B · Te espero aquí» and pennant B. Route unchanged until «Guíame»; afterwards, route to A with the 2 errors |
| Task A: requests B, stops the robot and changes to A | Robot stopped in the same position and with the same route until «Guíame»; errors = 1 before and after | Front screen confirms A; rear «Parado» with B. «Guíame» replaces the route with A's without adding errors |

Both unit tests **fail with the previous priority** and pass with the fix. This was checked by temporarily reversing the order of the mapping.

**Screenshots:**
- `docs/screenshots/b4-rectificacion-en-B.png`: moment of the correction, in the center of B's zone. The front screen shows «¿Te acompaño a este mostrador?» with a large A, the same as the panel. The pennant stays on B and the arc in coral until «Guíame».
- `docs/screenshots/b4-rectificacion-en-pausa.png`: correction during the pause, seen from START-1. The rear «Parado · B» ("Stopped · B") and the amber pennant with the B are visible; the panel confirms A.

**Design reading (for review).** During confirmation, the robot simultaneously shows the A on the front and the B on the rear and the pennant. This is intentional: the front reflects what is being confirmed and the rest the current route, which does not change until «Guíame». If Work prefers to hide the pennant during confirmation, it is a one-line change.

**Tests after the fix:**

| Command | Result |
|---|---|
| `npm run typecheck` | No errors |
| `npm test` | **88/88**: the previous 86 and the 2 regression tests |
| `npm run e2e` | **17/17**: the previous 15 and the 2 regression tests |

In the first full run, two tests failed:
- **The one that checks B in both views.** It compared with exact equality and the probe now also reports the screens. It was switched to a partial comparison.
- **The full walkthrough at ×1.** It failed once, with a longer duration than usual (1.2 min versus about 52 s). The error was not recorded and it did not reproduce in five later runs: four isolated and one in the full suite (17/17). It is noted as an intermittent failure of unknown cause.

The screenshots regenerated by the E2E tests were restored; only the two correction screenshots are added.

**Out of scope:** the draw-call optimization of the researcher view (M-7) will go in a separate PR.

## 9. Adjustment after Work's review of `af1019b`
- **Correction approved.** The pennant keeps showing the active destination until the passenger presses «Guíame», as it already did. The regression tests check it.
- **Front screen instructions**, which now name the panel button:
  - Guiding: «Pulsa «Detener» en la pantalla» ("Press "Stop" on the screen").
  - Paused: «Pulsa «Reanudar» para seguir» ("Press "Resume" to continue").
- **Guiding and pause test** (E2E of correction during the pause). In each state it reads the front instruction with the probe, extracts the button between quotation marks and checks that the panel offers at that moment a button with that exact name: «Detener» ("Stop") when guiding and «Reanudar» ("Resume") when paused. The unit tests check the same texts.
- **Trace of the intermittent failure.** Playwright now saves the trace of any failure (`trace: 'retain-on-failure'`) and a JSON report in `test-results/`, which is outside version control.

**Tests:**

| Command | Result |
|---|---|
| `npm run typecheck` | No errors |
| `npm test` | **88/88** |
| `npm run e2e`, two full consecutive runs | **17/17** and **17/17**. The full walkthrough took 58.1 and 56.7 s |

The intermittent failure of the full walkthrough did not reappear, so there is no trace to keep. Since that failure, the full walkthrough has passed in seven runs: four isolated and three within the full suite.
