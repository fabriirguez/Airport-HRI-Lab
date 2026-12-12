# Block 7 — Adaptive following and collisions (D-031)

Date: 2026-12-08 · Status: **corrected after Work's review of `4b041ce` (§8); delivered for a new review** · Branch `fase2/b7-seguimiento-colisiones` from `46b0fee` (PR #15 merged) · Separate PR, open.

## 1. Assignment and result
| Item (Work's authorization, 2026-12-08) | Result | Evidence |
|---|---|---|
| Optional adaptive following: more than 6 m for 2 s continuously → the robot stops and shows «Te espero aquí» ("I'll wait for you here") | Done | `following.test.ts` («stops and waits exactly when…»); E2E of the cycle (§4) |
| Recovery to 3 m or less for 1 s continuously → allows «Reanudar» ("Resume") | Done | `following.test.ts` (continuous recovery, rejection before recovery); E2E |
| Waits in place, without going back to look for the passenger | Done | The robot's position does not change during the wait (unit and E2E) |
| No automatic resumption; a manual pause is not removed when the distance is recovered | Done | `following.test.ts` (5 s after recovering it is still waiting; manual pause with the passenger far away and then near) |
| Center-to-center distance in the plane and the timers' clock documented as configurable assumptions | Done | D-031; `docs/DATA_DICTIONARY.md` §1.4 and §4 |
| Collisions: no overlap with the declared footprints; the robot stops in front of the passenger; the passenger can step aside, with no pushing or teleporting | Done | `following.test.ts` (minimum distance ≥ sum of footprints, passenger motionless while the robot acts, backing away possible, a prior overlap can only move apart); collision E2E |
| Distinguish distance wait, manual pause and proximity block | Done | Three robot states (`waiting_passenger`, `paused`, `blocked`), each with its own events and appearance |
| Following and collisions as independent settings, in the effective configuration, its hashes and the exports | Done | `params.following` and `params.collisions`; `meta.conditions`; `following` and `collisions` columns in the three CSVs; the four parameter hashes are distinct |
| Current behavior by default | Done | `fixed` and `off` by default; decisive test M-12 in the fixed condition (unit and E2E) |
| Loss, recovery, wait and block as events with reasons and times | Done | `robot.follow_lost`, `robot.follow_recovered`, `robot.follow_resumed`, `robot.blocked`, `robot.unblocked`, `robot.state_changed` |
| The wait adds no errors, does not close the attempt, does not deduct time | Done | Unit: errors 0, attempt open, time on task = closure − acceptance; the summary reports the wait separately |
| Success rule unchanged | Done | Unit: after waiting and resuming, 3 s in the A zone → `success_independent` |

## 2. How it works
**Adaptive following** (`?following=adaptive`):

| Step | Condition (configurable assumption) | What the robot does | Record |
|---|---|---|---|
| Guiding | — | Moves along the approved route | — |
| Loss | Separation **> 6 m** for **2 s continuously** | Stops in place; screen «Te espero aquí · Acércate para continuar» ("I'll wait for you here · Come closer to continue") | `robot.follow_lost {distanceM, thresholdM, sustainedMs}`; state `waiting_passenger`; screen `follow_wait` |
| Recovery | Separation **≤ 3 m** for **1 s continuously** | Keeps waiting; screen «Te espero aquí · Pulsa «Reanudar» para seguir» ("I'll wait for you here · Press 'Resume' to continue") | `robot.follow_recovered {distanceM, thresholdM, sustainedMs, waitedMs}` |
| Revocation | Already recovered, separation **> 3 m** before pressing «Reanudar» | Keeps waiting; withdraws «Reanudar»; another continuous second at 3 m or less is needed | `robot.follow_recovery_revoked {distanceM, thresholdM, waitedMs}` *(added after the review of 4b041ce, §8)* |
| Resume | The passenger presses «Reanudar» (within reach of the screen) | Continues guiding | `participant.robot_resume_requested {after: 'follow_wait'}`, `robot.follow_resumed {waitedMs}` |

- **Distance:** between the centers of the robot and of the passenger in the plane.
- **Clock:** the simulation clock, in fixed steps of 50 ms. The timers are evaluated once per step, after moving the passenger and before moving the robot. A single step that does not meet the condition resets them to 0.
- **Timer reset:** they are set to 0 on resuming, on pausing manually, on requesting another destination and on restarting the attempt.

**Collisions** (`?collisions=on`):
- Declared footprints: robot 0.275 m and passenger 0.25 m.
- **Passenger:** cannot enter the robot's footprint. Moving away is always allowed, even if already too close. The robot never moves the passenger.
- **Robot:** before applying each displacement, it checks the point it would reach. If that point leaves it less than 0.825 m (0.275 + 0.25 + 0.3) from the passenger and also brings it closer, it does not move and switches to `blocked`. It continues on its own when the next displacement is no longer rejected, with an additional 0.2 m of margin while it is blocked. Events `robot.blocked {reason: passenger_in_path}` and `robot.unblocked {reason, blockedMs}`. *(Corrected after the review of 4b041ce; the reviewed version used a front zone of ±70°, §8.)*
- With «Detener» ("Stop"), the manual pause replaces the block (`unblocked` with `reason: manual_pause`).

**The three stops are distinct:**

| Stop | State | Robot screen | How it ends |
|---|---|---|---|
| Manual pause («Detener») | `paused` | «Me he detenido · Pulsa «Reanudar» para seguir» ("I have stopped · Press 'Resume' to continue") | Only «Reanudar» |
| Distance wait | `waiting_passenger` | «Te espero aquí · Acércate para continuar» → «… Pulsa «Reanudar» para seguir» | «Reanudar», only after recovery |
| Proximity block | `blocked` | «Hay alguien delante · Me detengo hasta que quede libre» ("Someone is in front · I'm stopping until the way is clear") | On its own, when the passenger steps aside |

## 3. Conditions and data
- `params.following` and `params.collisions` are independent; they are included in `config.paramsHash` and in `config.effectiveHash`. `meta.conditions` repeats them in readable form.
- The three CSVs carry the `following` and `collisions` columns. The attempts CSV adds `follow_waits`, `follow_wait_ms`, `blocks` and `blocked_ms`; that wait **is not deducted** from `time_on_task_ms`.
- In earlier files the conditions appear as `unknown`. Those versions only had fixed guiding without collisions, but the file does not record it.
- **Consequence:** since the two settings are included in `params`, the `paramsHash` of a fixed session without collisions differs from that of the block 6 sessions, even though the behavior is the same.

## 4. Cycle follow → fall behind → wait → approach → resume
E2E test with the normal controls (W, A/D) at ×1, adaptive condition, passenger and researcher windows:

| Screenshot | Moment |
|---|---|
| `docs/screenshots/c7-1-siguiendo.png` | Following at about 2.5 m; rear «Sígueme · A» ("Follow me · A") |
| `docs/screenshots/c7-2-quedandose-atras.png` | The passenger stops; the robot moves more than 5.5 m away |
| `docs/screenshots/c7-3-esperando.png` | After 2 s at more than 6 m, the robot stops in place: «Te espero aquí» |
| `docs/screenshots/c7-3r-investigador-esperando.png` | Researcher view: `waiting_passenger`, conditions and following state, event `robot.follow_lost` |
| `docs/screenshots/c7-4-acercandose-reanudar.png` | After coming within 3 m for 1 s: «Pulsa «Reanudar»» on the robot and the «Reanudar» button in the panel |
| `docs/screenshots/c7-5-reanudado.png` | After «Reanudar», the robot guides again |
| `docs/screenshots/c7-6-colision-frente-al-robot.png` | Collisions on: the passenger walks toward the robot and stops at its footprint |

The test also checks:
- **Event order:** `follow_lost` → `follow_recovered` → «Reanudar» → `follow_resumed`.
- **Recorded values:** 6 m and 2,000 ms at the loss; 3 m and 1,000 ms at the recovery.
- **Wait in place:** the robot does not move during the wait.
- **No automatic resumption:** 0.8 s after recovering, the robot is still waiting.
- **Attempt data:** it stays open and without errors.

## 5. Tests
| Command | Result |
|---|---|
| `npm run typecheck` | No errors |
| `npm test` | **165/165** after the corrections (§8); 156/156 in the previous delivery. New `tests/unit/following.test.ts` (17 tests): exact continuous threshold (39 steps without a wait and 40 with a wait, at 2,000 ms) and its reset; wait in place; no errors and no closure; continuous recovery and its reset; «Reanudar» rejected before recovering; no automatic resumption; time on task without deduction, and summary; manual pause with the passenger far away and then near; timer reset on a new destination and on restart; fixed guiding M-12; hashes of the four condition pairs; block and release; no overlap; passenger never pushed; prior overlap; manual pause over a block; collisions off as before. The dictionary coverage includes the five new events |
| `npm run e2e` | **39/39** in one full run after the corrections (11.8 min); 38/38 in the previous delivery. New in `tests/e2e/following.spec.ts`: the full cycle with screenshots, the collision with the normal controls and fixed guiding by default. The decisive test M-12 ("the robot arrives on its own and the attempt stays open") passes in the fixed condition |

## 6. Two-minute rehearsal on the M2
**Protocol:** the usual one, with both conditions enabled (`BENCH_QUERY='&following=adaptive&collisions=on'`).
- Passenger and researcher visible, each in its own window.
- 1920 × 1080 / DPR 1 and native / DPR 2, two runs of each.
- Machine plugged into mains power, with `caffeinate`.
- **Measured code:** production build of commit `75cd71b`, with a clean tree. The rehearsal checks this in each exported JSON, not only against the machine's `HEAD` (§8.4).

**A/B scenario** (Counter A):

| Configuration | Run | Passenger: FPS · p95 · max. | Researcher: FPS · p95 · max. | Calls (passenger / researcher) |
|---|---|---|---|---|
| 1920 × 1080 · DPR 1 | 1 | 59.9 · 17.4 ms · 50 ms | 59.9 · 17.4 ms · 67 ms | 28 / 29 |
| 1920 × 1080 · DPR 1 | 2 | 60 · 17.6 ms · 20 ms | 60 · 17.6 ms · 33 ms | 28 / 29 |
| Native · DPR 2 | 1 | 59.9 · 17.6 ms · 100 ms | 59.9 · 17.6 ms · 100 ms | 28 / 29 |
| Native · DPR 2 | 2 | 59.9 · 17.6 ms · 50 ms | 59.9 · 17.6 ms · 83 ms | 28 / 29 |

**Check-in scenario** (flight ZM 2041 → block A queue, `BENCH_ZONE_ID=ZM2041`):

| Configuration | Run | Passenger: FPS · p95 · max. | Researcher: FPS · p95 · max. | Calls (passenger / researcher) |
|---|---|---|---|---|
| 1920 × 1080 · DPR 1 | 1 | 59.9 · 17.7 ms · 50 ms | 59.9 · 17.7 ms · 66 ms | 36 / 47 |
| 1920 × 1080 · DPR 1 | 2 | 59.7 · 17.6 ms · 300 ms | 59.7 · 17.6 ms · 250 ms | 36 / 47 |
| Native · DPR 2 | 1 | 60 · 17.6 ms · 51 ms | 60 · 17.6 ms · 51 ms | 36 / 47 |
| Native · DPR 2 | 2 | 59.6 · 17.6 ms · 150 ms | 59.6 · 17.6 ms · 166 ms | 36 / 47 |

- **M-9 is met** in all 16 measurements (p95 between 17.4 and 17.7 ms). **So is M-7** (28 / 29 and 36 / 47 calls, against 60).
- **Isolated spikes** of up to 300 ms in check-in, which do not move the p95; cause not isolated, as in previous rehearsals.
- **Script:** each run closed two attempts, at about 44 and 88 s. The rehearsal does not store the result of each attempt; since it requests the correct destination and does not abandon, the closure can only be a success (D-019).
- **3 s wait in the researcher view:** it was shown in all 16 attempts, between 36 and 103 ms after entering the zone in A/B and between 6 and 97 ms in check-in.
- **Passenger JS memory:** between 40 and 51 MB in A/B and between 36 and 76 MB in check-in.

Files: `bench/results/2026-12-08-defense-rehearsal-m2-b7-review-ab.json` and `…-b7-review-checkin.json`. The file `2026-12-08-defense-rehearsal-m2-b7.json` is the rehearsal of the previous delivery: it measured the uncommitted working tree on top of `46b0fee` and is not valid for the current code.

## 7. Limits
- **Rehearsal follower:** the rehearsal script follows the robot at about 1.8 m, so it does not trigger waits or blocks. The rehearsal measures the cost of the enabled conditions, not the wait cycle. The cycle is checked in the E2E tests (§4 and §8.4).
- **Block:** it is decided on the robot's next displacement, not on its full route. The robot does not go around the passenger or replan: it waits for the passenger to step aside.
- **Walking speed:** the passenger walks at 1.4 m/s and the robot at 1.0 m/s, assumptions from D-018 and D-005. A passenger who falls behind can catch up in a few seconds.

## 8. Corrections after Work's review of `4b041ce`
Work reproduced three problems in `4b041ce`. I also reproduced them before fixing them, in a working copy of that commit.

| Problem | Reproduction in `4b041ce` |
|---|---|
| Overlap when turning | T-A with collisions, passenger 0.55 m north of the robot before guiding to CK-A: minimum separation 0.476 m, with a footprint sum of 0.525 m |
| Non-revocable recovery | After 1 s at 2.5 m, «Reanudar» becomes enabled; 0.5 s later at 5 m it is still enabled |
| Duration of an open wait | An open wait of 5 s exports `followWaitMs = 0` |

### 8.1 Collisions during turns
- **Cause:** the ±70° front zone was evaluated with the robot's heading, but the robot moves toward the next route point while it turns. A passenger to one side was left outside the zone even though the displacement brought the robot closer to them.
- **Fix:** before applying each displacement, the robot checks the point it would reach. If that point is closer than the sum of footprints plus 0.3 m and brings the robot closer to the passenger, the displacement is not applied and the robot switches to `blocked` (`reason: passenger_in_path`). The passenger is never moved by the robot. `frontHalfAngle` is removed.
- **Regressions** (`tests/unit/following.review.test.ts`): Work's case, without going below 0.525 m and with the passenger motionless; a sweep with the passenger in 8 directions and 3 distances next to the start of each approved route; the robot continues when the passenger steps aside.

### 8.2 Revocable recovery
- If, once «Reanudar» is enabled, the passenger again goes beyond 3 m, «Reanudar» is withdrawn, the counter returns to 0 and another continuous second at 3 m or less is needed. Event `robot.follow_recovery_revoked {distanceM, thresholdM, waitedMs}`.
- The manual pause does not change: it remains independent of the distance.
- **Regressions:** revocation, counter reset and a new full second; passenger screen and manual pause intact; the integrated check-in E2E checks that the button disappears.

### 8.3 Durations in the export
- Each export carries `exportedAt {t_elapsed, t_real, t_wall}`, its cut-off instant. Open waits and blocks in an open attempt are measured up to that instant. Exporting neither closes the attempt nor adds events.
- Each export recomputes from the events: an open wait of 5 s is worth 5,000 ms and, exported again 3 s later, 8,000 ms, not 13,000. Closed at 9 s, it is worth 9,000 ms in any later export.
- The CSV adds the column `exported_at_t_elapsed_ms`.
- **Old files:** without `exportedAt`, an interval still open at the end of the events is reported as `null` in the summary and `unknown` in the CSV, never as 0. Closed intervals are summed normally. Files prior to block 7 have no waits or blocks (`docs/DATA_DICTIONARY.md` §4.1).
- **Regressions:** open wait up to the cut-off without double counting; open block up to the cut-off; file without a cut-off.

### 8.4 Integrated test and rehearsal
- **Integrated unit test:** check-in with adaptive following and collisions, flight ZM 2041. It goes through wait, revocation, resumption, a block on the way, arrival at the queue and success, and checks the conditions in the export.
- **Integrated E2E** (`tests/e2e/following.spec.ts`): the same sequence in the browser with the normal controls at ×1, except for the block. It downloads the JSON from the researcher view and checks `meta.conditions = {adaptive, on}`, the check-in configuration, `exportedAt`, the loss, recovery, revocation and resumption events, and the closure with `success_independent` without errors.
- **Rehearsal (§6):** the rehearsal now reads each exported JSON and records `meta.build.commit`, `meta.build.treeClean` and `meta.conditions`. When it finishes, it adds a `verification` block to the results file:

| Check | A/B | Check-in |
|---|---|---|
| Exported sessions | 8 | 8 |
| Commit in the JSONs | `75cd71bf5007caa4a52995675901f000114e435b` | the same |
| Clean tree in the build | yes, in all 8 | yes, in all 8 |
| Matches the machine's `HEAD` | yes | yes |
| Conditions `adaptive` / `on` | yes, in all 8 | yes, in all 8 |

- **Prior check:** the served bundle contains `75cd71bf…` with `treeClean: true`.
- **Rehearsal incident:** a first attempt in check-in failed when requesting «Mostrador A» ("Counter A"), which does not exist in that scenario. A second attempt with the correct flight but with the zone `CK-A` measured performance correctly and verified commit and conditions, but not the 3 s wait, because the flight's zone is `ZM2041`. Only the third is kept, with the correct zone.

### 8.5 Tests after the corrections
| Command | Result |
|---|---|
| `npm run typecheck` | No errors (includes `tools/bench`) |
| `npm test` | **165/165** (new `following.review.test.ts`, 9 tests; the 48-case sweep takes about 10 s and has a 60 s limit) |
| `npm run e2e` | **39/39** in one full run (11.8 min) |

The screenshots regenerated by the E2E were restored to the approved versions; the corrections do not change the cycle of the c7 screenshots.
