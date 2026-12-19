# Enhanced Edition · Phase G.6 report — Final validation and release preparation

Date: 2026-12-18 · Branch `enhanced/g6-validation` (from the integration branch at `6710bd6`, after the merge of PR #28, #29 and #30) · Frozen candidate: `9adac1d` · Plan: [MASTER_PLAN.md](../enhanced/MASTER_PLAN.md) §5.10, §8, §11, §14 · Instructions: Fabricio, 2026-12-18 (G.6)

## 1. Corrections before freezing
| Item | Result |
|---|---|
| **P-4 graphics identity** (D-049) | `session@0.3`: profile selected and effective, profile version, selection source, SHA-256 of the manifest and of every Enhanced file loaded, render conditions, fallbacks with their moment and cause; `meta.conditions.graphics`, four CSV columns, three `system.graphics_*` events; profile fixed for the session (a change is refused and logged); researcher coherence check; Replay with the recorded profile, recorded fallbacks reproduced, fidelity `exacto` / `aproximado` / `legacy`; 0.1/0.2 files readable. Data dictionary §1.10 |
| **Profiles** (D-050) | `balanced` for studies (no notice), `cinematic` for demonstrations (notice), `legacy` the default and reference; `performance` **disabled**: it draws `legacy` and says so; budgets unchanged |
| **48 vs 83 MB** (D-050) | the estimator counted hidden meshes (StaticBatch originals, v1.0 objects replaced by the kit); it now counts drawn meshes: `legacy` 59.6 MB, all of it v1.0 canvas signage (2048 × 680 island and block signs, 2048 × 770 board, 3840 × 144 strips). No profile that keeps that signage meets 48 MB; lowering it is a legibility change (H-8, P-9), not a cheap optimisation |
| **Compañero** (D-051, PC-G6-2) | upper seam moved from the rounded top of the shell (broken sub-pixel line at grazing angles) to its straight part (0.742 m); seams and bumper follow the v1.0 surfaces at every height, 1.5–3 mm proud, no coplanar faces, flat-shaded; bumper on the plinth's equator (no floating line); collar sinks into the shell all round. Blender shell left out (scope reduction approved) |
| **Block signs** (PC-G6-1) | same content; «Mostradores» over the range in large digits (the range was cut at the right edge), airline pill sized to its text, island clear of it (it overlapped the pill) |
| Experimental-use notice | removed from `balanced` in the frozen candidate, conditional on this validation (P-4 verified by unit and E2E tests, §2.1); `cinematic` keeps a demonstration notice |

## 2. Consolidated validation (single round on `9adac1d`)
Machine: MacBook Air M2 (8 GB), macOS, Google Chrome 159.0.8154.108; mains power, lid open, `caffeinate` (power log checked). Every browser run is **headless** (Fabricio's request) except the check-in benchmark, which ran headed before that request (§2.2). Runs on 2026-12-18 13:21–14:01 and 2026-12-19 14:29–14:55; the machine slept in between (lid closed), never during a run (power log checked). Evidence: `docs/enhanced/g6/`, `bench/results/2026-12-18-enhanced-g6-*.json`.

### 2.1 Checks
| Check | Result |
|---|---|
| Typecheck · build | OK · OK |
| Unit (Vitest) | **308/308** (includes the P-4 tests, the data-dictionary coverage with `session@0.3`, the Compañero, signage and silhouette tests) |
| E2E (Playwright, production build) | **132/132, accumulated** over the initial full run and selective repetitions (not one uninterrupted run). The full run of 01:08 was invalidated by the machine: the lid was closed at 01:24 on battery and the suite ran 9.8 h in sleep/dark-wake (94 passed, 38 failed, all after 01:24). The 38 were read one by one: 33 timeouts of the sleep, and **5 real**: the academic specs compared `meta.conditions` with exact equality and P-4 adds `graphics` (`4f7c993`: expectations only, `graphics: 'legacy'`, 7 assertions in following, keyboard and wizard; the screenreader failure was a timeout). Re-run of the 38 only, on mains power: 37 passed; `wizard.spec.ts:44` failed once on timing (the passenger window stopped emitting for > 3 s at load ≈ 9) and passed when re-run alone. The suite writes academic screenshots and samples: restored, unchanged |
| HRI invariance (§14.3), whole terminal, 6 robot states at CS-3/CS-4 + CS-1/CS-2 | **Balanced and Cinematic: pass.** 42 signal measurements each, robot signals **ΔE2000 ≤ 0.05**, noise floor 0, 18 contrasts (band/shell front and rear, robot/background) ≥ `legacy`, 28 state separations met; intended differences only: arrival arc (PC-G5-1) and block sign (PC-G3-1 + PC-G6-1) — `hri-invariance-{balanced,cinematic}.json` |
| Silhouette vs ROB-001 (H-6, ±5 mm per edge, exact triangle sections every 2 mm) | front **2.98 mm**, side **3.0 mm**, top **0 mm**; the mast collar (OBS-1, documented) is the only addition beyond, all of it inside its own footprint (`silhouette.test.ts`) |
| Renderer counters and memory (headless, check-in escort, both windows) | passenger / researcher: `legacy` 44 / 49 calls, 11 programs, 59.6 MB textures · `performance` request → **draws `legacy`** (disabled, identical counters) · Balanced 43 / 47 calls, 186.9 k triangles, 24 programs, 100 MB textures, 10.6 MB geometry · Cinematic 55 / 47 calls, 194 k triangles, 30 programs; no external request — `counters.json` |
| GPU and heap lifecycle (EG-8) | 10 load/release cycles of the whole-terminal kit on one page (after one warm-up): renderer memory back to the `legacy` baseline after every release, registry empty, JS heap **+1.14 MB** (≤ 5 MB) — `lifecycle.json` |
| Reproducible kit (EG-6) | `build-assets.ts --check`: the 15 GLB and the manifest rebuilt from the `.blend` sources **byte-identical**; glTF-Validator 0 errors / 0 warnings on every module |
| Offline (EG-7) | `offline.spec.ts` (both scenarios), the P-4 and G.4 specs and every headless tool ran with external requests blocked: **0** attempted |
| README (both languages) | `tools/docs/readme/check-readme.ts`: **25/25** (same structure in English and Spanish, links, images ≤ 1 MiB, figures); its academic record files were not rewritten |
| Academic invariants (EG-1) | `git diff academic-edition-v1.0 -- src/data` empty; in `src/sim` only `csv.ts`, `mission.ts` (same-line edits) and the new `graphics.ts` (P-4 allow-list); v1.0 scene files (`src/scene` outside `enhanced/`) identical to the tag; tags and `main` (`f6c7a3d`) unchanged on the remote |
| Cross-version Replay (EG-1b) | **met.** Built `academic-edition-v1.0` and the candidate side by side: an Enhanced `session@0.3` (Balanced, recorded by the app) loads in the **frozen Academic replayer**, and the Academic samples `c09` and `c10` (`session@0.2`) load in the Enhanced replayer; for the three files the two replayers give **identical frames** (21 instants: robot and passenger poses, robot state and screen, attempt) — `cross-replay.json` |

### 2.2 Benchmark (§8.3, GN-1, EG-3)
Route R-A (`tools/bench/defense-rehearsal.ts`, 120 s scripted mission, passenger + researcher windows, complete-frame probe in both), clean build of `9adac1d`, 1920 × 1080 @ DPR 1 and native 1440 × 932 @ DPR 2 (the profile caps it: Balanced 1.5, Cinematic 2), **3 runs each**; `legacy` reference = the valid G.2 files of 2026-12-17 (same machine, mains power; the `legacy` scene has not changed since the tag).

| Budget (§8.2), check-in scenario, headed, mains power | Balanced: measured (budget) | Cinematic: measured (budget) |
|---|---|---|
| Presentation p95, 1080 @ DPR 1 | 17.5–17.7 ms (≤ 25) | 17.4–17.5 ms (≤ 33) |
| Mean FPS | 59.3–60 (≥ 45) | ≈ 60 (≥ 30) |
| Frames > 50 ms | ≤ 0.14 % (≤ 0.5 %) | ≤ 0.25 % (≤ 1 %) |
| GPU time p95, 1080 @ DPR 1 (passenger / researcher) | ≤ 4.9 / ≤ 5.1 ms (≤ 14) | ≤ 6.6 / ≤ 6.2 ms (≤ 28) |
| CPU time p95 (passenger / researcher) | ≤ 1.4 / ≤ 5.0 ms (≤ 8) | ≤ 1.6 / ≤ 4.9 ms (≤ 10) |
| Draw calls, frame maximum (passenger / researcher) | 45 / 48 (≤ 150 / ≤ 60) | 57 / 48 (≤ 300 / ≤ 100) |
| Triangles, frame maximum | 187 k (≤ 600 k) | 194 k (≤ 1.5 M) |
| Shader programs | 25 (≤ 30) | 31 (≤ 45) |
| Textures · geometry (estimate of what is drawn) | 100 · 10.6 MB (≤ 192 · ≤ 64) | 100 · 10.6 MB (≤ 384 · ≤ 128) |
| JS heap (passenger) | ≤ 74.9 MB (≤ 130) | ≤ 71.9 MB (≤ 200) |
| Native resolution at the DPR cap | presentation p95 ≤ 17.6 ms, GPU p95 ≤ 7.2 ms (≤ 33 ms) | informative: GPU p95 passenger ≤ 9.2 ms, researcher ≤ 16.4 ms |
| Scene ready (warm · cold) · transfer (headless) | 0.39–0.50 s · 0.54–0.64 s (≤ 6 · ≤ 10 s) · 0.64 MB of `/enhanced/` (≤ 40 MB) | 0.44–0.54 s · 0.55–0.56 s (≤ 12 · ≤ 20 s) · 0.64 MB (≤ 120 MB) |

A/B scenario (headless, 2026-12-19 14:29–14:55, mains power, lid open, no sleep; §2.3): **Balanced** — draw calls (frame maximum) 35 / 35 passenger / researcher (≤ 150 / ≤ 60), 160.7 k triangles, 25 programs, 58.6 MB textures, GPU p95 ≤ 4.6 / ≤ 4.6 ms at 1080 (≤ 14), CPU p95 ≤ 1.2 / ≤ 5.0 ms (≤ 8), frames > 50 ms ≤ 0.06 %, heap ≤ 55 MB; **Cinematic** — 47 / 35 calls, 167.8 k triangles, 31 programs, GPU p95 ≤ 9.4 / ≤ 7.9 ms at 1080 (≤ 28), CPU p95 ≤ 1.7 / ≤ 5.0 ms (≤ 10), frames > 50 ms ≤ 0.36 % (one run with a 1.2 s stall while the machine swapped: 11–12 GB of swap in use by other applications), heap ≤ 57 MB. Every mission ended in success (12 of 12 per profile). Files `bench/results/2026-12-19-enhanced-g6-*-ab-headless.json`.

**Coverage:** both scenarios (check-in headed, A/B headless) × both enabled profiles × both configurations × 3 runs; `legacy` from G.2; `performance` disabled. **GN-1 (closed here; partially validated in G.2):** Balanced meets every §8.2 budget in context, on the **whole terminal measured directly** (the extrapolation from the section that GN-1's 20 % margin was meant to cover is no longer needed). Measured margins are ≥ 20 % on every metric except shader programs (25 of 30, 17 %); the researcher's draw calls sit exactly at the 20 % margin (48 of 60).

### 2.3 Reductions of the §8.3 protocol (documented)
- **Headless where requested.** After the check-in configurations had run headed, Fabricio asked for no visible Chrome windows; the A/B configurations and the scene-ready measurement ran headless with the same build, route, configurations and repetitions (`BENCH_HEADLESS=1`, recorded in each file). Headless Chrome uses the real GPU (ANGLE Metal, Apple M2), so calls, triangles, programs, memory and the CPU/GPU time of complete frames remain valid; **its presentation interval is paced by Chrome, not by the display, and is not used against the budgets**. The check-in scenario — the reference of §8.2, the heavier one — has the full headed measurement.
- **Route R-A only**, as in G.1/G.2: the R-B camera path and R-C station holds of §8.3 were not built as benchmark routes; the fixed stations are covered by the counters, HRI and capture tools.
- **`legacy` not re-measured:** the valid G.2 files (2026-12-17, Chrome 159.0.8154.60) are the reference; the scene is unchanged since the tag. The optional headroom run (frame-rate limit lifted) was not made.
- `performance` is not benchmarked: disabled (D-050).
- Load average at the start of the runs: 5.6 (check-in, headed); 5.8 (A/B, headless; 11–12 GB of swap in use by other applications throughout). Recorded per run in the files.

## 3. Acceptance criteria (Master Plan §11)
| ID | Status | Evidence |
|---|---|---|
| EG-1 academic invariants | **met** | §2.1 |
| EG-1b export and Replay compatibility | **met** (cross-version run with identical frames; P-4 E2E; data dictionary test with `session@0.3`) | §2.1, P-4 E2E, data dictionary test (`session@0.3`) |
| EG-2 `legacy` reproduces v1.0 | **met by construction, pixel diff not re-run**: unit and E2E suites (which contain every academic test) pass; the v1.0 scene code is identical to the tag; the passenger app only adds a component that draws nothing (P-4 bridge) | §2.1 |
| EG-3 budgets of §8.2 | **met for Balanced and Cinematic** (check-in headed; A/B headless, presentation not used); `performance` disabled | §2.2, §2.3 |
| EG-4 HRI signals vs `legacy` | **met** (Balanced, Cinematic) | §2.1 |
| EG-5 geometric validation | **met** (unit tests of §5.11; plan, grid and configuration unchanged) | `pilot.test.ts`, EG-1 |
| EG-6 pipeline | **met** (byte-identical rebuild, validator 0/0) | §2.1 |
| EG-7 offline | **met** for the run (0 external requests); the kit is in Git (D-043), so a clone installs everything with `npm install`; a clean-clone install was not repeated in G.6 | §2.1 |
| EG-8 GPU lifecycle | **met** | `lifecycle.json` |
| EG-9 licences | **met**: own resources only, third-party software recorded | `assets/MANIFEST.md` |
| EG-10 labelling | **met**: README (both languages) and release notes say «didactic reconstruction inspired by T4, not an official replica» | README, release notes |
| EG-11 accessibility | **met**: `keyboard`, `screenreader`, `reflow` specs pass | E2E |
| EG-12 documentation | **met** (reports G.1–G.6, decisions D-049…D-051, observations §4, perceptual changes complete) | this report |

## 4. Observations
| ID | Status |
|---|---|
| T4-OBS-1 end trees | fixed in the Enhanced scene (variants `ytree_upper_py1/py5`, G.4) |
| T4-OBS-2 glazing under the roof | fixed in the Enhanced scene (facade modules follow `roofY`, G.2/G.4) |
| T4-OBS-3 block signs | fixed in the Enhanced scene, PC-G3-1 + PC-G6-1 |
| T4-OBS-4 avatar above the floor | fixed in the Enhanced scene (G.3) |
| OBS-1 mast | fixed in the Enhanced scene (collar, G.5/G.6) |
| OBS-2 arrival arc | fixed in the Enhanced scene, PC-G5-1 |
| OBS-3 comment in `conceptB.ts` | **not applied**: comment only, no effect; the v1.0 source is kept byte-identical to the tag |

`legacy` keeps every observation, as the parity reference (D-044).

## 5. G.7 preparation
README (both languages: editions section, comparison table, install and run, real captures), [CHANGELOG.md](../../CHANGELOG.md), [release notes](../enhanced/RELEASE_NOTES_v1.0.md), inventory of resources and licences ([assets/MANIFEST.md](../../assets/MANIFEST.md)), this report. The pull request towards `main` is prepared and **not merged**; no release is published.

## 6. Limitations and open items

> **Resolved on 2026-12-19 (D-052):** `balanced` approved for new controlled studies as an explicit, recorded graphics condition (no participant validation, no demonstrated equivalence with `legacy`); the GN-1 margin accepted with the original budgets; `cinematic` for demonstrations only and `performance` disabled; the §8.3 protocol reductions accepted as documented. The remaining items below stay as limitations.
- **Balanced for studies:** the code marks it `available`; per Fabricio's instruction it is not to be used for studies until this validation is accepted. Every blocking check above has passed; the decision is his.
- **Performance** disabled (D-050). **Compañero** keeps the v1.0 geometry (D-051).
- **Headless parts of the benchmark** (A/B, scene ready): presentation interval not comparable with headed runs (§2.3).
- **GN-1 margin:** programs at 17 % of margin (25 of 30) — within budget, below the 20 % that GN-1 asked of an extrapolation.
- **No study with participants** has been run with either edition.
- The full E2E took two runs because the machine slept during the first (§2.1); a single clean run of the whole suite was not repeated.
- The memory pressure of the machine (11–12 GB of swap used by other applications) may add stalls to the timings; it did not change any verdict.
