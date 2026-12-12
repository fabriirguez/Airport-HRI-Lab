# Block 6 — Build identity, configuration and data (D-030)

Date: 2026-12-08 · Status: **reviewed by Work on `bd24dcd`; corrections delivered (§10)** · Branch `fase2/b6-identidad-datos` from `e74552e` · PR #15, open. The mission does not change behavior except for the isolation fix in §6, which **is a behavior change** with respect to `e74552e`.

## 1. Assignment and result
| Item (Work's authorization, 2026-12-08) | Result | Evidence |
|---|---|---|
| 1. Build identity: full commit, UTC date and tree state, consistent between panel and exports | Done | `meta.build` (`src/sim/build/buildInfo.ts`, `vite.config.ts`). The full-walkthrough E2E checks that the panel, the JSON and the three CSVs give the same commit and that it is `git rev-parse HEAD` |
| 2. Reproducible hashes of the effective configuration | Done | `meta.config` (`src/sim/build/hash.ts`, `configIdentity` in `mission.ts`). In-house SHA-256, verified against `node:crypto`; identical configurations give identical hashes and any change to one part changes the effective one |
| 3. CSV of events, poses and per-attempt summary | Done | `src/sim/export/csv.ts`; «CSV: eventos · poses · intentos» ("CSV: events · poses · attempts") buttons; `tools/export/session-to-csv.ts` |
| 4. Data dictionary with coverage check; compatibility with `session@0.1` | Done | `docs/DATA_DICTIONARY.md`; `tests/unit/dataDictionary.test.ts`; data absent in 0.1 come out as `unknown` |
| 5. Startup from the local server with external access blocked, with mission and export | Done | `tests/e2e/offline.spec.ts` (A/B and check-in scenarios) |
| 6. Stabilize the turn test while keeping what it demonstrates | Done | `tests/e2e/robot-b.spec.ts` «capture 2»: 8/8 consecutive repetitions (§5) |

## 2. Build identity
- At build time, `vite.config.ts` computes the commit (`git rev-parse HEAD`), the date in UTC and the number of paths with uncommitted changes (`git status --porcelain`), and injects them as `__HRI_BUILD__`.
- Each session carries `meta.build = { commit, builtAtUtc, treeClean, dirtyPaths }`. If the build includes local changes, `treeClean` is `false` and the session says so.
- The researcher panel shows «Compilación `<12 caracteres del commit>` · `<fecha>` UTC · árbol limpio / con N cambios» ("Build [first twelve characters of the commit] · [date] UTC · clean tree / with N changes") and carries the full values in attributes that the test compares with the JSON and the CSVs.
- `meta.appVersion` is kept as a readable label; it is no longer the identity.

## 3. Effective configuration
| Field | What it summarizes |
|---|---|
| `scenarioHash` | The scenario as the session uses it (destinations, tasks, robot position) |
| `floorplanHash` | The compiled floor plan (the existing hash) |
| `checkinHash` | The check-in configuration, or `null` if the scenario does not use it |
| `paramsHash` | The mission parameters (navigation, motion, distances) |
| `effectiveHash` | The four above combined |

Canonical JSON (sorted keys) + SHA-256. The session identifier and the participant are not included, so two sessions with the same configuration share hashes.

## 4. CSV and dictionary
- Three files per session: `…_eventos.csv`, `…_poses.csv` and `…_intentos.csv`. RFC 4180, UTF-8, CRLF.
- Each row carries the session, build and configuration identifiers, so that tables and files can be joined.
- **Attempt of each pose:** it is recorded when the sample is captured (`poses[].attempt`) and exported as is with `attempt_basis = recorded`. See §10.
- Units are in the column names (`_ms`, `_m`, `_rad`, `_iso`).
- The `origin` column separates participant data (`participant`) from internal metrics (`robot`, `system`, `sim`), moderator actions (`moderator`) and computed values (`derived`).
- The per-attempt summary is recomputed from the events with the same function the application uses (R4).
- **Compatibility:** a `session@0.1` file is converted with `build_*`, `config_*`, `scenario_hash`, `params_hash`, `checkin_*` = `unknown`. The floor-plan hash is known in 0.1. In 0.2, "no check-in" is written as empty, distinct from "unknown".
- **Coverage:** the test walks through a session that emits the 23 event types that appear in the simulator code, and requires that all leaf fields of the JSON, the data of each event type and the columns of the three tables be documented. It also checks the check-in scenario.

## 5. Turn test stabilized
**What it demonstrates (unchanged):** the passenger follows the robot from behind and off its axis while the robot turns, with the rear signage «Sígueme · B» ("Follow me · B") in view. The approved routes are straight after the first step, so the only turn with the passenger behind is the final approach to B: a left turn of about 41° that lasts about 0.2 s.

**Why it failed (31/32 on 2026-12-08), according to the recorded diagnostics:**
- The follower sampled every ~0.15 s and only sometimes landed inside the turn.
- A passenger to the right of the robot ends up more aligned when the robot turns left.
- With the software rasterizer, a key press shorter than one frame could be lost.

**Stabilization, using only the normal controls:**
1. Follow the robot until 9 m from its stop.
2. Hold W+Q until 1.5 m or more to the **left** of the robot. Then match the pace with W, only while more than 2.6 m behind, until the stop. Keys are released according to the positions reported by the simulation, not by time.
3. Stand still, sample every frame and capture when the criterion is met.

**Criterion (`turnCaptureOk`, tightened after the review of `bd24dcd`):**
- The robot is **turning at that moment**: its heading changes by more than 0.3° between the current sample and the previous one with a **different simulation time**. Two samples with the same time do not count, because no frame ran between them.
- In addition, it has turned more than 6° since the passenger stopped, and it is still guiding.
- The passenger is behind (less than 90°), off-axis (more than 20°) and less than 6 m away.
- A robot that has already finished turning is rejected even if the accumulated turn is large. A browserless test checks this with synthetic samples: it accepts a turn in progress; it rejects a finished turn (same heading at two different times), two samples from the same instant, an aligned passenger and a robot that is no longer guiding.

| Run | Result | Change between samples | Accumulated turn | Off-axis | Distance |
|---|---|---|---|---|---|
| Previous criterion (accumulated turn only), 8 repetitions | 8/8 | not measured | 9–13.5° | 29–37° | 3.6–3.8 m |
| New criterion, 6 consecutive repetitions | 6/6 | 4.5–9° | 9–13.5° | 33.6–42.3° | 3.5–4.0 m |

The screenshot is saved directly to `docs/screenshots/b6-giro-estabilizado.png`. The test no longer writes to the approved screenshot `b4-2-seguimiento-diagonal-giro.png`, which remains untouched.

## 6. Defect found and fixed: isolation of the A/B mission (behavior change with respect to `e74552e`)
While computing the effective configuration, it emerged that the application was also passing the check-in configuration to the A/B mission.

**Consequence:** the queue belts and the kiosks, which are not drawn in A/B (isolation from `6361cc9`), did block its navigation grids. They were invisible obstacles for the passenger in the historical mission. The robot routes did not change: the belts lie outside them.

**Fix:** the configuration only takes effect if the scenario declares it (`checkinId`). **It is a behavior change:** in the A/B mission the passenger can again walk through where those invisible belts and kiosks were, as in the versions prior to check-in. The robot routes do not change. A unit test builds the A/B mission passing it the configuration, as the application does, and checks that the belt and kiosk cells are free and that its identity says `checkinId: null`.

## 7. Tests
| Command | Result |
|---|---|
| `npm run typecheck` | No errors |
| `npm test` | **139/139**. New: `exportIdentity.test.ts` (hashes against `node:crypto`, identity per scenario, A/B isolation, CSV, conversion from 0.1), `dataDictionary.test.ts` (coverage) and `poseAttempt.test.ts` (attempt of each pose, §10) |
| `npm run e2e` | **35/35** (§8) |

## 8. Full browser suite
| Run | Commit | Result |
|---|---|---|
| First delivery | `bd24dcd` | 34/34 in one full run |
| After the corrections of §10 | this commit | **35/35** in one full run (9.5 min, 2.1 GiB free on disk). The new test is the turn-criterion one. The turn screenshot was taken with 9° of change between samples, 13.5° accumulated, 46.5° off-axis and 4.0 m. No failures, so there are no new traces |

Background: in PR #13 the full suite gave 31/32 (this turn screenshot failed) and the isolated rerun passed; that rerun did not resolve the failure. With the stabilization of §5: 8/8 and 6/6 consecutive repetitions and two full suites without failures. Two full runs do not prove that the failure cannot come back; if it reappears, the traces are kept (`trace: retain-on-failure`).

## 9. Pending items and limits
- Sessions exported before this block still have no build identity: they are read as `unknown`.
- `treeClean` describes the tree **at build time**. A build with local changes is flagged, but the changes are not stored in the session.
- Block 7 (following and collisions) has not started; its decisions are recorded in `docs/phases/PLAN_CIERRE.md` §7.

## 10. Corrections after Work's review of `bd24dcd`
### 10.1 Attempt of each pose
**Failure reproduced (Work's case):** accept T-A, advance 40 steps of 0.05 s, restart and accept again without another step. The pose captured at 2,000 ms during attempt 1 was exported as attempt 2. The function `attemptAt` inferred the attempt from the last event with `t_elapsed` ≤ the instant of the pose, and the restart has the same instant. The new tests failed before the fix (7 of 7) and pass after it.

**Fix:**
- Each pose stores the attempt in force **when it is captured** (`poses[].attempt`, `session@0.2` contract).
- The CSV uses it as is, with the new column `attempt_basis = recorded`.
- For files without that field (0.1), the reconstruction uses the instants of the restarts (`docs/DATA_DICTIONARY.md` §3.1). A pose with the same instant as a restart is left as **`unknown`**, because the file does not make it possible to know whether it came before or after.

**Regressions (`tests/unit/poseAttempt.test.ts`):**

| Case | What is checked |
|---|---|
| Restart exactly at a sampling instant (Work's case) | The 2,000 ms pose stays in attempt 1, in the JSON and in the CSV (`recorded`); the 2,200 ms one belongs to attempt 2 |
| Restart between two samples | All poses up to 2,000 ms stay in attempt 1; the next one belongs to attempt 2 |
| Several restarts without advancing the clock | No earlier pose changes (comparison of the JSON before and after); the next one belongs to attempt 4 |
| Mixed sequence | Every pose has an attempt and the attempt never goes backwards |
| File without the field: restart at a sampling instant | Earlier pose → 1; pose at the restart instant → `unknown`; later → 2 (`reconstructed`) |
| File without the field: several restarts at one instant | Pose at that instant → `unknown`; later → attempt of the last restart |
| File with the field | The recorded one is used; it is never reconstructed |

The dictionary and the coverage test include `poses[].attempt` and `attempt_basis`.

### 10.2 Turn test
- In addition to the accumulated turn, the criterion requires a **change of heading between consecutive samples with different simulation times**. It rejects a robot that has already finished turning (§5).
- A browserless test checks the criterion with synthetic samples.
- The check of the passenger's diagonal position is kept.
- The screenshot is saved to `b6-giro-estabilizado.png` without touching the approved `b4-2`.
- **Result:** 6/6 consecutive repetitions and the full suite (§8).

### 10.3 Behavior change identified
The invisible-obstacle fix of §6 **is a behavior change** with respect to `e74552e`: in the A/B mission the passenger can again walk through where the check-in belts and kiosks were, which are not drawn in that mission. It is recorded as such in D-030 and in this report.

### 10.4 What was actually checked
| Check | Result |
|---|---|
| `npm run typecheck` | No errors |
| `npm test` | 139/139 |
| Turn test and its criterion, isolated | 6/6 consecutive |
| `npm run e2e` (full) | 35/35 |
