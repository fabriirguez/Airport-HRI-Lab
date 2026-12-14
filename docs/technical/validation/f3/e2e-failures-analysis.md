# F.3.2 · Analysis of the two end-to-end failures

**Run:** `npm run e2e` on a clean clone of `7976663` (`npm ci`), 2026-12-13 21:38–22:04 UTC, mains power.
- **Result:** 120 passed, 2 failed, 0 flaky, 25.3 min.
- **Raw evidence:** `07-e2e.log`, `e2e-report.json`, `e2e-failures/` (Playwright error context and trace of each failure).
- **Code:** neither `src/` nor `tests/` was modified. The reruns below are diagnostics of the same code.

## Conditions of the machine

- **System load average:** 13.8 when the suite started; it climbed to 17–19 at the end, and to 58 during the rerun.
- **Processes that were not part of the tests:**
  - `mobileassetd`, at about 105 % CPU, started when the charger was connected;
  - Spotlight indexing (`mdworker`, several processes at 25–50 %), of the files of the clean clones and of the reproducibility worktree created for F.3;
  - the editor (Trae Helper, 30–150 %), `npm ls` processes and WebKit.
- **Earlier runs:**
  - the reference run of the suite on 2026-12-11 (`bee9bbb`, 122/122) started with a load of 4.6;
  - the rehearsal of 2026-12-03 recorded an intermittent failure of this same walkthrough;
  - the playwright configuration keeps traces for it («intermittent full-route failure, block 4 §8»).
- **Rendering:** the suite renders with SwiftShader (`--use-angle=swiftshader`), that is, on the CPU. The researcher view draws a 3D isometric scene.

## Failure 1 · `mission.spec.ts:72`, full route with the normal controls

**The mission completed.** The researcher view shows:
- the attempt `cerrado · success_independent`, 0 errors, 0 helps;
- the robot `arrived`;
- the passenger in zone CK-A.

**What failed** is line 94, `notices seen: []`. The test samples the researcher's arrival notice only while the passenger stands in the wait zone (3 s), from the same loop that drives the keyboard, and expects to see the notice `dwelling` at least once.

**What the trace shows** (rerun, same assertion):
- the loop sampled the passenger every 125–450 ms;
- **only one** query to the researcher window happened while the passenger was in the zone, and that `evaluate` took **5,138 ms** to return;
- by the time it ran in the researcher page, the 3 s wait had ended and the attempt was closed, so the notice no longer existed and the query returned `null`;
- the researcher page's main thread was blocked for about 5 s.

**Reading:**
- The assertion depends on the researcher page answering within the 3 s of the wait. Under this load, with CPU rendering, it did not.
- Nothing shows that the notice is missing from the application.
- The confirmation is a run under low load, together with the performance rehearsal, which measures the notice in 16 attempts with a real GPU.

## Failure 2 · `mission.spec.ts:143`, one passenger session per researcher

- **Error:** after reloading the passenger window, the researcher's command went to the previous session (`S-ea35b467`) instead of the new one (`S-9d2a8f8c`) within the 5 s of the expectation.
- **Rerun** of the same test, same code, load about 20: **passed** (`08-e2e-rerun-failed.log`, `08-e2e-rerun-report.json`).
- **Reading:** a timing failure of the rebinding between windows under load, not reproduced.

## Second full run (Fabricio chose to repeat it when the load allowed)

- **Conditions:** started at load 8.0, the lowest reached in more than 30 minutes of waiting, because Spotlight and the tests of another project on the machine kept it high. The load was sampled every 30 s (`09-e2e-second-load.txt`): between 9 and 18 during the run.
- **Result:** 120 passed and 2 failed, 25.5 min (`09-e2e-second.log`, `09-e2e-second-report.json`, traces in `e2e-failures-second/`).
- **The two failures of the first run passed:** `mission.spec.ts:72` and `:143`.
- **Two other tests failed, which had passed in the first run:**
  - `researcher-m7.spec.ts:33`, parity of the batched image: `page.waitForFunction` timed out at 15 s, with two researcher windows building the scene;
  - `researcher-m7.spec.ts:65`: the passenger page returned batch statistics where `null` was expected. Run alone, it passes.
- **Diagnostic, the whole file `researcher-m7.spec.ts` alone, same code, load 13–15:** 3/3 passed (`10-e2e-rerun-m7.log`). Parity: 0.009 % of the pixels differ visibly (limit 1 %); draw calls 27 batched against 177 unbatched.

## Over the two full runs

- Every one of the 122 tests passed at least once; no test failed in both runs.
- Each failing test passed when it ran again in isolation, except `mission.spec.ts:72`. That one failed again in isolation at load 20–58 and passed in the second full run.
- The four failures depend on timing: a wait of 3 s sampled from another window, a 5 s rebinding, a 15 s wait for the scene, and a read made after that timeout.
- **What this does not prove:** that the suite passes 122/122 in a single run on this machine today. That needs a run under low load, which was not reached.

## Third full run, with the machine freed (definitive)

- **Conditions:**
  - Fabricio freed the machine and the load fell to 2.97 before the start;
  - the 1-minute load was 13.7 at the start, as the build of the suite began; during the run it stayed around 10, mostly from the suite's own Chrome rendering on the CPU (`11-e2e-third-load.txt`);
  - battery, with Low Power Mode off and `caffeinate` on;
  - same clean clone, same unchanged code.
- **Result: 122/122 passed**, 0 flaky, 23.6 min. That is the duration of the reference run of 2026-12-11 (`11-e2e-third.log`, `11-e2e-third-report.json`).
- The items requested for F.3, mapped on this run: `e2e-by-item.json`.

## Conclusion

- The four failures of the first two runs were timing failures under load: the windows of the browser did not answer within the waits of the tests.
- They are not functional defects: the mission always completed, each failing test passed in another run or in isolation, and the full suite passes 122/122 with the machine at rest.
- No file of `src/` or `tests/` was modified.

## State

- **F.3 resumed** after Fabricio's decision (repeat at rest).
