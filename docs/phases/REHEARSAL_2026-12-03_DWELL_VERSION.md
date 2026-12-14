# Rehearsal with both windows visible · 3 s wait in the researcher view and exported version

Date: 2026-12-03 · Status: **delivered for Work's review** · Branch `fase1/ensayo-registro-espera` · Base `main` at `d64ec9b` (PR #10 merged).

## 1. What was checked
Work's request after PR #10: in the next rehearsal with both windows visible, check that **the researcher sees the 3-second wait** and that **the JSON of that same session contains `0.2.3-rehearsal.1`**. And, if the delay of the researcher view reappears, record **when the passenger enters the zone, when the panel receives that update and when it displays it**, so as to locate it without attributing it in advance to the Mac's load.

## 2. Timing log (new, read-only instrumentation)
To be able to record those three moments, this PR adds:
- **`sentAt` in each snapshot** that the passenger window publishes through the local channel: its `Date.now()` when sending it.
- **`src/apps/shared/researcherTiming.ts`**, in the researcher window. It stores, with that window's `Date.now()`:
  - **Reception of each snapshot:** time, `sentAt`, simulation time, attempt, robot state and passenger zone.
  - **Reception of the zone events** (`participant.entered_wait_zone`, `left_wait_zone`, `robot.arrived`, `system.attempt_closed`, `moderator.attempt_reset`), with their `t_wall`.
  - **Change of the arrival notice in the DOM** (layout effect, before painting): time, notice type, attempt.
  - It is read with `window.__hriResearcherTiming()`, like the render probe. Buffers bounded to 2,000 entries.
- **The rehearsal script** (`tools/bench/defense-rehearsal.ts`) adds a `dwellChecks` record per attempt:
  - Passenger's entry into the zone: `t_wall` of the `participant.entered_wait_zone` event in the exported JSON of that session.
  - Reception in the panel: first snapshot received with the passenger in the zone (`sentAt` and reception time) and reception of the zone event.
  - Display in the panel: first «dwelling» notice in the DOM.
  - Independent observation by the script: sampling of the panel notice at each step while the passenger is in the zone.
  - `meta.appVersion` and `schema` of the JSON downloaded from «Exportar JSON» ("Export JSON").

Both windows share the system clock, so the times are comparable. The script does not touch the simulation.

## 3. Conditions
- MacBook Air M2, Chrome with a real GPU, local production build.
- Passenger and researcher visible, each in its own window.
- 1920 × 1080 at DPR 1 and native at DPR 2; two runs of each; 120 s at ×1.
- `caffeinate` active (no sleep). **Computer on battery (55%)**, not plugged in.
- Code measured: `d64ec9b` plus the instrumentation of this PR, commit `aa6f246` (the simulation and the scene do not change; the rehearsal JSON records `d64ec9b` because it was measured before committing).

## 4. Result: 3 s wait as seen by the researcher
Eight attempts closed with success, two per run. In **all eight**, the researcher panel showed the wait notice, and the script saw it independently in all of them.

| Configuration · run | Attempt | Zone entry → snapshot received | → event received | → notice displayed | Received → displayed | Script samples with notice |
|---|---|---|---|---|---|---|
| 1920 × 1080 · 1 | 1 | 1 ms | 101 ms | 3 ms | 2 ms | yes (26) |
| 1920 × 1080 · 1 | 2 | 67 ms | 101 ms | 69 ms | 2 ms | yes (26) |
| 1920 × 1080 · 2 | 1 | 18 ms | 101 ms | 20 ms | 2 ms | yes (25) |
| 1920 × 1080 · 2 | 2 | 84 ms | 107 ms | 87 ms | 3 ms | yes (25) |
| Native · 1 | 1 | 103 ms | 107 ms | 107 ms | 4 ms | yes (26) |
| Native · 1 | 2 | 2 ms | 103 ms | 3 ms | 1 ms | yes (25) |
| Native · 2 | 1 | 36 ms | 102 ms | 37 ms | 1 ms | yes (26) |
| Native · 2 | 2 | 51 ms | 102 ms | 53 ms | 2 ms | yes (15) |

Reading:
- **Entry → snapshot received: 1 to 103 ms.** The passenger publishes a snapshot every 100 ms at most, so that delay depends on the point in the publication cycle at which they enter the zone. It is within expectations.
- **Entry → event received: 101 to 107 ms.** Events are batched and sent 100 ms after the first pending one. Also expected.
- **Snapshot received → notice displayed: 1 to 4 ms.** The panel displays the notice as soon as it receives the snapshot.
- **The delay of the first E2E run did not reappear.** That time the panel's simulation time advanced 0.15 s in 4 s of clock time; here, in the worst attempt, the notice was displayed 107 ms after entering the zone. With this log, if it reappears, it will be visible in which of the three stretches it accumulates: publication, channel or panel.

## 5. Result: version in the JSON of the same session
In the eight JSON files downloaded from the panel during the rehearsal:
- `meta.appVersion` = **`0.2.3-rehearsal.1`**.
- `schema` = `airport-hri-lab/session@0.1`.
- `meta.sessionId` matches the session bound in the panel (one session per run: `S-67285f5a`, `S-eb76efe0`, `S-cfc005c9` and the fourth).

## 6. Smoothness and draw calls in this rehearsal
| Configuration | Run | View | Mean FPS | p95 | Max. |
|---|---|---|---|---|---|
| 1920 × 1080 · DPR 1 | 1 | Passenger / Researcher | 59.7 / 59.7 | 17.6 ms / 17.6 ms | 333 ms / 317 ms |
| 1920 × 1080 · DPR 1 | 2 | Passenger / Researcher | 60 / 59.9 | 17.6 ms / 17.6 ms | 50 ms / 67 ms |
| Native · DPR 2 | 1 | Passenger / Researcher | 60 / 60 | 17.6 ms / 17.6 ms | 33 ms / 33 ms |
| Native · DPR 2 | 2 | Passenger / Researcher | 59.6 / 59.5 | 17.6 ms / 17.6 ms | 134 ms / 134 ms |

- M-9 holds (p95 ≤ 33 ms) and the researcher view remains at **28 draw calls** (M-7).
- Isolated spikes of up to 333 ms in one run, with no effect on the p95. Cause not isolated, as in the previous rehearsals.

## 7. Traces of the first E2E run (kept)
`.local/e2e-traces/2026-12-03-run1/`, outside version control: Playwright traces of the two failures (full walkthrough and passenger scene), the JSON report and the full output. They are opened with `npx playwright show-trace <trace.zip>`.

## 8. Tests
| Command | Result |
|---|---|
| `npm run typecheck` | No errors |
| `npm test` | **96/96**, with 2 tests of the timing log |
| `npm run e2e` | **20/20** (§9) |

## 9. Full E2E run after the instrumentation
`npm run e2e`: **20/20** in 6.0 min, with the system load average between 6 and 11 during the run. The intermittent failure of the full walkthrough did not reappear; there are no new traces to keep.

## 10. Files
- `bench/results/2026-12-03-defense-rehearsal-m2-dwell-version.json`: four runs with `dwellChecks` per attempt.
- `tools/bench/summarize.ts`: wait and version table.
