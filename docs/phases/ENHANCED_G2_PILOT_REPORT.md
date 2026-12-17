# Enhanced Edition · Phase G.2 report — Architectural pilot

Date: 2026-12-16 · Status: **closed (2026-12-17) with GN-1 partially validated**; exhaustive measurements moved to G.6 (accelerated strategy approved by Fabricio on 2026-12-17) · Branch `enhanced/g2-architectural-pilot` → PR #27 into the integration branch `enhanced/photorealistic-simulation` (`e2acacf`) · Plan: [MASTER_PLAN.md](../enhanced/MASTER_PLAN.md) v1.0 §13 · Art direction of K1–K3 approved on 2026-12-16 ([checkpoint](../enhanced/g2/CHECKPOINT_K1_K3.md)); art direction of the pilot and PC-G2-1/PC-G2-2 approved for the development variant on 2026-12-17, subject to new checks in G.3

## Try it

```bash
git clone https://github.com/fabriirguez/Airport-HRI-Lab.git && cd Airport-HRI-Lab
git switch enhanced/g2-architectural-pilot
npm ci && npx vite build && npx vite preview --port 4173 --host 127.0.0.1
```

| Open | What you see |
|---|---|
| `http://127.0.0.1:4173/?view=enhanced-pilot` | the pilot section; buttons Legacy / Enhanced, stations CS-1…CS-6, G-1, G-2 and the robot's look |
| `http://127.0.0.1:4173/?scenario=facturacion&enhanced=pilot` | **the simulator with the pilot in context**: the check-in mission (ZM 2041) with the six modules in the section |
| `http://127.0.0.1:4173/?view=researcher&enhanced=pilot` | the researcher window with the pilot (CS-7) |
| the same URLs without `enhanced=pilot` | the Academic Edition (`legacy`), unchanged |

Rebuild the kit from its Blender sources (Blender 5.3.1) and check that it is byte-identical: `npm ci --prefix tools/enhanced && node --no-warnings tools/enhanced/build-assets.ts --check`.
Captures and measurements: `node --no-warnings tools/enhanced/{capture-pilot,capture-mission,hri-invariance}.ts http://127.0.0.1:4173`.

## 0. Summary

- **Six modules in the 36 m section (x 29–65 m)**, made in Blender 5.3.1 from the v1.0 geometry sources and placed by the plan resolver from the plan JSON and the check-in configuration: K1 two 18 m roof bays, K2 the PY-2 tree (G.1 base + trunk, node and arms meeting the ceiling), K3 facades S-2/S-3 trimmed to the roof (9 m primary and 3 m secondary mullions), K4 island I2 with 40 desk bays and two gantries, K5 an own polished light-stone floor, K6 a first material pass on Compañero. Nine GLBs, **570 KB** in total; glTF-Validator 0 errors / 0 warnings; rebuild byte-identical; no personal path in any `.blend`.
- **Art direction adjustments** applied (bamboo, ribs, tree finish); lighting and glass deliberately left for later, as asked.
- **In context** (`?enhanced=pilot`, development only): the passenger and researcher windows run the v1.0 mission with the pilot section; every sign, number strip, board, barrier, kiosk, wait-zone mark and the HTML are the v1.0 ones. Plan and check-in configuration **byte-identical** to the Academic Edition; navigation, collisions and exports unchanged.
- **Checks:** typecheck · unit **289/289** · Enhanced E2E **7/7** (G.1 3/3; G.2 4/4: release, escort mission in context, researcher in context and with the sector proxy ≤ 60 calls) · full E2E suite on a clean clone of `70b839d` **126/128 + the 2 tests interrupted by a lid-closed sleep, re-run alone: passed** · geometric validation of the section by category · **HRI invariance (minimal, §14.3): 45 signal measurements, ΔE2000 ≤ 0.57, every contrast criterion met, noise floor 0** · memory back to the v1.0 baseline after every release · 0 external requests.
- **Benchmark (GN-1): partially validated** (see §4.4). On mains power with the optimised build: A/B complete and within every Balanced budget; check-in only 1 of 6 pilot runs (the browser closed during run 2, cause not identified) and the sector cost proxy not benchmarked. Where measured, the researcher stays at ≤ 54 calls (≤ 60). **GN-1 is not confirmed** (§4).
- **GN-1…GN-7:** GN-2, GN-3, GN-4, GN-5 (AI-assisted review), GN-6 and GN-7 **met**; **GN-1 partially validated** (§4.4; exhaustive protocol in G.6); PC-G2-1 and PC-G2-2 approved for the development variant (§5).

## 1. What was built

### 1.1 Modules (kit `g2-pilot.2`, `public/enhanced/manifest.json`)
| Module | Content | Triangles | GLB | Category · check (§5.11) |
|---|---|---|---|---|
| K1 `roof_bay` × 2 (x0 29, 47) | one 18 m period of the v1.0 wave, 80 m deep: bamboo (own, procedural, 100 mm slats, T-21; base colour + normal 1024²), skylights cut on the crests with wells, diffusers and frames (v1.0 layout), chamfered steel ribs every 9 m, light strips over the void bands | 14,964 | 326 KB | B · lowest point 11.28 m; underside = roofY ± 0.003 m; seam 0 mm |
| K2 `ytree_base` + `ytree_upper` (PY-2) | G.1 base unchanged (`09626bde…`); v1.0 trunk 0.38 → 0.30 m up to 7 m, node, four tapered arms meeting the ceiling with bearing plates; gradient colour of its x, per instance | 888 + 1,776 | 9 + 15 KB | A · trunk 0.38 m inside the PY-2 circle (0.6 + 0.02) |
| K3 `facade_s2`, `facade_s3` | glazing trimmed to the roof (T4-OBS-2); primary mullions on the 9 m grid and at the ends (D-042), secondary every 3 m, transom 3.2 m, sill | 370 / 822 | 8 / 10 KB | A · inside the glass rectangles (≤ 0.0004 m excess) |
| K4 `checkin_island` (I2) | agent floor, central spine 0.5 × 2.8 m (v1.0), collector belts both sides, end caps | 132 | 8 KB | A · inside I2 (≤ 0.0005 m) |
| K4 `checkin_desk` × 40 | per desk bay (pitch 1.8 m, v1.0 front 0.14 × 1.05 m): counter with transaction ledge, weigh belt and feeder, agent desk, monitor | 144 | 9 KB | A · within the v1.0 desk-front overhang (0.14 m) |
| K4 `checkin_gantry` × 2 | posts every 3.6 m at 0.30 m from the face, beam at 2.0 m and the frame of the number strip (2.1–2.7 m), as v1.0; the strip itself stays code-driven | 168 | 4 KB | A · within the v1.0 post overhang (0.34 m, excess 0.009 ≤ 0.02) |
| K5 `floor_section` | own polished light stone, 1.5 m slabs on the v1.0 grid, per-slab tint and roughness (0.42–0.55), narrow joints (colour 2048² JPEG, normal 1024², ORM 512²) | 2 | 181 KB | floor (y = 0) |
| K6 Compañero finish (code) | shell, plinth, bezel and pole materials of the v1.0 robot; calibrated by the invariance run (§5.3) | — | — | robot geometry unchanged (E) |

Sources: `assets/enhanced/kit.json` (parameters, provenance of every dimension: v1.0 sources or SIMULATION ASSUMPTION), `assets/enhanced/blender/*.blend` (editable), `tools/enhanced/blender/build_kit_module.py` (GPL-3.0-or-later), evidence `docs/enhanced/g2/pipeline-report.json` and the Blender captures `docs/enhanced/g2/*-blender-{cycles,workbench}.jpg`.

### 1.2 Art direction adjustments (approval of 2026-12-16)
| Item | Done |
|---|---|
| Bamboo | warm tone kept, yellow saturation reduced (×0.82), per-slat hue variation and node marks |
| Ribs | geometry kept; chamfered section (25 mm), metallic finish (metallic 0.8, roughness 0.35) with the own environment |
| Skylights | geometry kept (well + frame); light contribution left for G.3 |
| PY-2 | arms and plates kept; painted-steel finish (dielectric, roughness 0.55) |
| Facade | 9 m primary + 3 m secondary mullions kept, trimmed to the wave |
| Glass | unchanged (reflections, transparency and depth later, as asked) |

### 1.3 How the pilot is drawn
- **Development view** `?view=enhanced-pilot` (`src/apps/enhanced/PilotApp.tsx`): the v1.0 `<Terminal>` stays mounted; the pilot variant hides the replaced objects and clips the v1.0 roof and floor inside the section; a Compañero stands on the route START-1 → CK-A with a selectable look. Used for the stations, the captures, the release cycle and the HRI probes.
- **In context** `?enhanced=pilot` (`src/apps/shared/enhancedPilot.tsx`, `src/scene/enhanced/pilotScene.tsx`; the passenger and researcher apps change on **one line each**, no line shifted): the v1.0 scene is batched as in v1.0 (`<StaticBatch>`), the replaced objects are hidden **before** the batch is built, and the kit is drawn as **static batches**: every opaque untextured material in **one** batch (colour in the vertices, roughness and metallic from a small palette texture), plus one per textured, emissive or transparent material; the kit floor lies on the v1.0 floor with a polygon offset (no clipping). This keeps the researcher within M-7 with margin (§4). The scene appears only when the nine modules are verified; if they cannot be loaded, the v1.0 scene is shown and the failure reported.
- **Replaced** (named as `<Terminal>` and `<CheckinFurniture>` name them, `src/scene/enhanced/pilotSection.ts`): PY-2, S-2, S-3; with a check-in configuration, the meshes of I2 and of its two desk faces except the number strips; the skylights, ribs and strips of the v1.0 roof (rebuilt outside the section exactly as v1.0, since once batched they could not be cut). **Not replaced:** island and block signs, number strips, board, queue barriers, kiosks, wait-zone marks, the robot's geometry and signals, all HTML.
- **A/B scenario:** v1.0 has no check-in furniture there (islands are plain blocks and CK-A is a counter marker), so K4 is placed only with a check-in configuration; K1–K3, K5 and K6 apply in both scenarios.

## 2. Captures (Chrome 159, real GPU, 1600 × 1000 @ DPR 1, fov 70°, same station for both variants)

### 2.1 Passenger perspective and architecture (`tools/enhanced/capture-pilot.ts`)
| Station | Legacy (v1.0) | Pilot |
|---|---|---|
| CS-1 · START-1, eye 1.60 m, north | ![pilot-CS-1-legacy](../enhanced/g2/pilot-CS-1-legacy.jpg) | ![pilot-CS-1-enhanced](../enhanced/g2/pilot-CS-1-enhanced.jpg) |
| CS-2 · aisle, 10 m from block 796–799 | ![pilot-CS-2-legacy](../enhanced/g2/pilot-CS-2-legacy.jpg) | ![pilot-CS-2-enhanced](../enhanced/g2/pilot-CS-2-enhanced.jpg) |
| CS-3 · 0.75 m in front of the robot screen | ![pilot-CS-3-legacy](../enhanced/g2/pilot-CS-3-legacy.jpg) | ![pilot-CS-3-enhanced](../enhanced/g2/pilot-CS-3-enhanced.jpg) |
| CS-4 · chase camera | ![pilot-CS-4-legacy](../enhanced/g2/pilot-CS-4-legacy.jpg) | ![pilot-CS-4-enhanced](../enhanced/g2/pilot-CS-4-enhanced.jpg) |
| CS-5 · foot of PY-2, up | ![pilot-CS-5-legacy](../enhanced/g2/pilot-CS-5-legacy.jpg) | ![pilot-CS-5-enhanced](../enhanced/g2/pilot-CS-5-enhanced.jpg) |
| CS-6 · by the facade, south | ![pilot-CS-6-legacy](../enhanced/g2/pilot-CS-6-legacy.jpg) | ![pilot-CS-6-enhanced](../enhanced/g2/pilot-CS-6-enhanced.jpg) |
| G-1 · general view, north-west | ![pilot-G-1-legacy](../enhanced/g2/pilot-G-1-legacy.jpg) | ![pilot-G-1-enhanced](../enhanced/g2/pilot-G-1-enhanced.jpg) |
| G-2 · island I2 from the west aisle | ![pilot-G-2-legacy](../enhanced/g2/pilot-G-2-legacy.jpg) | ![pilot-G-2-enhanced](../enhanced/g2/pilot-G-2-enhanced.jpg) |

### 2.2 Compañero during the escort mission, in context (`tools/enhanced/capture-mission.ts`; check-in, ZM 2041 → desks 796–799)
| Moment | Legacy (v1.0) | Pilot (`?enhanced=pilot`) |
|---|---|---|
| START-1, first person | ![mission-1-start-legacy](../enhanced/g2/mission-1-start-legacy.jpg) | ![mission-1-start-pilot](../enhanced/g2/mission-1-start-pilot.jpg) |
| The robot leads away | ![mission-2-guiding-legacy](../enhanced/g2/mission-2-guiding-legacy.jpg) | ![mission-2-guiding-pilot](../enhanced/g2/mission-2-guiding-pilot.jpg) |
| Escort, chase camera | ![mission-3-escort-chase-legacy](../enhanced/g2/mission-3-escort-chase-legacy.jpg) | ![mission-3-escort-chase-pilot](../enhanced/g2/mission-3-escort-chase-pilot.jpg) |
| At block 796–799 | ![mission-4-at-block-chase-legacy](../enhanced/g2/mission-4-at-block-chase-legacy.jpg) | ![mission-4-at-block-chase-pilot](../enhanced/g2/mission-4-at-block-chase-pilot.jpg) |
| CS-7 · researcher window | ![mission-researcher-legacy](../enhanced/g2/mission-researcher-legacy.jpg) | ![mission-researcher-pilot](../enhanced/g2/mission-researcher-pilot.jpg) |

### 2.3 Blender 5.3.1 (Cycles, CPU)
![roof_bay-blender-cycles](../enhanced/g2/roof_bay-blender-cycles.jpg) ![ytree_upper-blender-cycles](../enhanced/g2/ytree_upper-blender-cycles.jpg) ![facade_s3-blender-cycles](../enhanced/g2/facade_s3-blender-cycles.jpg)
![checkin_island-blender-cycles](../enhanced/g2/checkin_island-blender-cycles.jpg) ![checkin_desk-blender-cycles](../enhanced/g2/checkin_desk-blender-cycles.jpg) ![checkin_gantry-blender-cycles](../enhanced/g2/checkin_gantry-blender-cycles.jpg) ![floor_section-blender-cycles](../enhanced/g2/floor_section-blender-cycles.jpg)

## 3. Validation

### 3.1 Tests
| Check | Result |
|---|---|
| `npm run typecheck` | OK |
| Unit (Vitest) | **289/289** (271 of G.1 + 18 of G.2: geometry sources, placements, geometric validation of the section, pipeline evidence, sector proxy) |
| E2E Enhanced | G.1 3/3 · **G.2 4/4** (on `a67a4cf`): release twice to the v1.0 baseline, offline · the A/B escort mission reaches CK-A in context (robot `arrived`, session with `robot.arrived`) · check-in in context: researcher **50 calls** at rest (≤ 60; 56 before the GN-1 optimisations) · sector cost proxy in context: nine modules over the sector, researcher **41** calls at rest |
| E2E full suite | clean clone of `70b839d` (system Chrome, SwiftShader; suite run in a temporary clone so that the tracked academic screenshots are not rewritten): **126/128** in 45.9 min. The 2 failures (`inspect.spec.ts` ST-10, page timeout; ST-11, browser launch timeout) ran while the Mac was in *Clamshell Sleep* on battery (22:49–23:10 UTC, `pmset -g log`); the view they test (`InspectApp`) is not changed by G.2. **Re-run alone on the same clone: 2/2 passed** (13.7 s). Changes after `70b839d` are confined to the pilot code loaded only with `?enhanced=…` (`pilotScene.tsx`, `pilotSection.ts`, the mode parsing of `enhancedPilot.tsx`, default off), the kit and the tools; re-checked with unit 289/289 and Enhanced E2E 7/7; the full suite was not repeated |
| Documentation checks | references 0 broken · translation 74/74 · architecture 188/188 · `manifest-check.ts` the 6 expected divergences (EN-OBS-7) |

### 3.2 Geometric validation of the section (GN-3, §5.11)
- **Plan and configuration unchanged:** SHA-256 of `src/data/floorplans/t4-p2-checkin.json` and `src/data/checkin/t4-p2.checkin.json` equal to the Academic Edition (unit test); the grid, navigation and collisions come from them only.
- **Category A** (every instance, moved by its placement): island inside I2; desks within the v1.0 desk-front overhang (0.14 m); gantries within the v1.0 post overhang (0.34 m); facades inside S-2/S-3; tree trunk inside the PY-2 circle — tolerance 0.02 m, all met (pipeline per module, unit test per instance). **Category B:** nothing of the roof below 2.00 m (D-048); underside on `roofY` within 0.003 m; bay seam 0 mm. **Floor:** flat at y = 0. **M-18 both ways** for the replaced elements.

### 3.3 HRI invariance, minimal operational version (GN-2, §14.3; `docs/enhanced/g2/hri-invariance.json`)
Matched conditions (§14.4): same camera pose, fov 70°, 1600 × 1000 @ DPR 1, buffer 1600 × 1000; probes on the visible face of each part (7 × 7 px); `legacy` captured three times first.

| Measurement | Result |
|---|---|
| Noise floor (`legacy` × 3) | ΔE2000 **0** (deterministic render) |
| Signals, per look (idle, help, guiding, paused, waiting, arrived) at CS-3/CS-4: band, help grip, label, front and rear screens, pennant, arrival arc; signs at CS-1/CS-2: board, block sign, number strip | **45 measurements, ΔE2000 ≤ 0.57** (tolerance 2–3), luminance within **± 2.6 %** (± 10 %) |
| Band vs adjacent shell (front and rear, every look) | ≥ `legacy` − 5 % in all 12 |
| Robot shell vs background at CS-4 | **1.45** vs `legacy` 1.29 (≥ `legacy`) |
| Separation between states (band, pairwise ΔE2000) | 28 pairs, none lower than `legacy` by more than 10 % |
| Re-measured | after the GN-1 optimisations (`a67a4cf`: one opaque batch, fewer shader variants, plinth/pole/bezel programs shared): same results, ΔE2000 ≤ 0.57, every criterion met |
| Calibration | the first K6 shell (glossier, with the environment) made the rear shell brighter and lowered the band/shell contrast in `idle` (1.01 vs 1.17) and `paused`; per rule 4 the shell was calibrated (v1.0 base, clear coat from the direct lights only) and the floor's environment reduced; re-measured: pass |
| Perceptual changes | PC-G2-1 (H-6, robot finish) and PC-G2-2 (H-9, environment) **approved for the development variant** (Fabricio, 2026-12-17), subject to new checks in G.3 |

### 3.4 Resources, offline and reproducibility
| Item | Result |
|---|---|
| Release (GN-6) | development view, legacy → pilot → legacy twice: geometries 91 → 100 → **91**, textures 21 → 27 → **21**, registry empty, every batch and material disposed (E2E) |
| Offline (GN-7) | 0 external requests in every capture, measurement and E2E run |
| Reproducibility (GN-4) | `build-assets.ts --check`: manifest and nine GLBs byte-identical; `ytree_base` identical to G.1 |
| Privacy of the sources | every `.blend` checked by the pipeline: no home directory, user name, cache or temporary path (Blender keeps a File Browser directory and packed-image paths in fixed buffers; both cleared). The academic `docs/technical/models/robot/companero.blend` keeps its own such field and is **not** changed (approved) |

### 3.5 Visual review (GN-5)
**AI-assisted visual review**, recorded as such: ChatGPT (Work) reviewed PR #27, this report, `PERCEPTUAL_CHANGES.md`, the 26 images of the blind set ([docs/enhanced/g2/review](../enhanced/g2/review/README.md), as of commit `5e1d4a3`) and afterwards its key. Result: architecture and finish better than `legacy` in **13 of 13 pairs**; Compañero's identity preserved in the views where it can be judged; **no appreciable loss of legibility** in the views where it can be judged. Approved by Fabricio on 2026-12-17. This is **not** a study with participants nor an independent human evaluation. The station images in §2 were regenerated after the GN-1 optimisations (robot plinth, pole and bezel finish; floor maps); the blind set is kept as reviewed.

## 4. Benchmarks (GN-1)
Protocol (Master Plan §8.3): same clean build (`539f49e`, after the GN-1 optimisations of `a67a4cf`), passenger + researcher windows, complete-frame probe in both, `legacy` and the pilot in context interleaved, 1920 × 1080 @ DPR 1 and native @ DPR 2 (stricter than the Balanced cap of 1.5), 3 runs each, **mains power, lid open, no sleep** (power log checked, 09:39–10:21 UTC). Files `bench/results/2026-12-17-enhanced-g2-*.json`.

### 4.1 Valid results (ranges over the runs; per complete frame; max of calls over all frames)
| Scenario · config · view | Variant | Calls max | Triangles max | GPU p95 (ms) | CPU p95 (ms) | Presentation p95 (ms) | Programs | Textures (est.) | Heap |
|---|---|---|---|---|---|---|---|---|---|
| A/B · 1080 · passenger | legacy / **pilot** | 30 / **37** | 33 k / 61 k | 2.14–2.78 / **3.06–3.38** | 0.9–1.0 / **1.3** | 17.6 / 17.6–18.6 | 12 / **25** | 46 / **87 MB** | ≤ 38 / ≤ 47 MB |
| A/B · 1080 · researcher | legacy / **pilot** | 31 / **35** | 10 k / 13 k | 2.92–3.13 / **3.68–3.74** | 5.1–5.3 / **5.3** | 17.6 / 17.6–18.6 | 11 / **20–21** | 45 / **74 MB** | |
| A/B · native · passenger | legacy / **pilot** | 30 / **37** | 33 k / 61 k | 4.67–4.75 / **6.21–6.23** | 0.8 / **1.2** | 17.6–18.3 / 18.6 | | | |
| A/B · native · researcher | legacy / **pilot** | 31 / **35** | 10 k / 13 k | 7.39–7.57 / **8.90–8.93** | 5.1–5.2 / **5.3** | 17.6–18.3 / 18.5–18.6 | | | |
| Check-in · 1080 · passenger | legacy / **pilot (1 run)** | 45 / **52** | 40 k / 72 k | 2.19–2.41 / **3.12** | 1.0–1.1 / **1.3** | 18.5–18.6 / 18.6 | 12 / **25** | 83 / **123 MB** | ≤ 45 / 51 MB |
| Check-in · 1080 · researcher | legacy / **pilot (1 run)** | 50 / **54** | 17 k / 25 k | 2.93–2.96 / **3.73** | 5.3–5.5 / **5.4** | 18.5–18.6 / 18.6 | 11 / **20** | 81 / **111 MB** | |
| Check-in · native | legacy / pilot | 44–45 · 50 / **not measured** | | | | | | | |

Mean FPS 59.8–60 and frames > 50 ms ≤ 0.04 % in every valid run of both variants; 0 disjoint GPU samples; every exported session verified (build = HEAD, tree clean, `success_independent`; A/B and check-in `legacy`: 12 + 12 + 12 sessions).

### 4.2 Against the Balanced budgets (§8.2) and the 20 % margin
- **Measured in context, within Balanced** wherever measured: calls (passenger ≤ 150: max 52; researcher ≤ 60: max **54**), triangles (≤ 600 k: 72 k), GPU p95 at 1080 (≤ 14 ms: 3.7), CPU p95 (≤ 8 ms: 5.4), presentation p95 (≤ 25 ms: 18.6), programs (≤ 30: 25), textures (≤ 192 MB: 123), JS heap (≤ 130 MB: 51), transfer (≤ 40 MB: 0.57 MB).
- **Margin in the section itself:** researcher check-in 54 of 60 calls (10 %), programs 25 of 30 (17 %): within the budget, below a 20 % margin. The plan asks the 20 % margin of the **extrapolated full sector**, which replaces more v1.0 objects (whose batches then disappear).
- **Full-sector extrapolation:** the sector cost proxy (`?enhanced=sector`) could **not** be benchmarked (see 4.3). Only a non-protocol reading exists (8 s, 1600 × 1000, check-in, guiding): researcher 44 calls (margin 27 %), passenger 38, programs 22 (margin 27 %), textures 123 MB (36 %), triangles 183 k (69 %), GPU p95 6.4 ms; and the E2E (researcher at rest 41). These point to a pass but **are not the protocol measurement**.

### 4.4 Short check and closure (accelerated strategy, 2026-12-17)
- **Sector cost proxy, check-in, both windows** (`2026-12-17-enhanced-g2-sector-checkin-short.json`; build `7536656`, 1 run per configuration, **on battery, load 7–9**: not the protocol conditions): passenger max **39** calls, researcher max **45** (budget 60, **margin 25 %**), triangles max 184 k (margin 69 %), programs 22 (margin 27 %), textures 123 MB (36 %), geometry 12 MB, JS heap 50–71 MB, GPU p95 at 1080 3.5 / 4.4 ms, CPU p95 0.9 / 5.0 ms, presentation p95 17.6 ms, 60 FPS; 4 sessions verified. **Every Balanced budget with ≥ 20 % margin** in this short check.
- **Pilot check-in, short:** the first page load timed out waiting for «Empezar» (load 8.6, battery); a direct functional check right after: «Empezar» in 0.39 s, pilot and researcher ready, robot guiding.
- **Browser closures of 10:20 UTC:** no crash report and no memory-pressure event; each new Chrome window opened by three different tools closed within seconds, one tool completed a measurement before (scene ready: cold 0.63 s, warm 0.46 s, 577 KB) — most likely closed from outside; not a fault of the pilot as far as can be told.
- **GN-1: partially validated.** Not claimed as passed under the original protocol (3 runs per configuration on mains power for every variant). The exhaustive measurements move to **G.6**.

### 4.3 Not completed — kept as evidence
| Run | Record |
|---|---|
| 2026-12-17 00:05 UTC (`70b839d`) | invalid: charger unplugged and lid closed after 5 min (`2026-12-17-enhanced-g2-legacy-ab-attempt1-invalid.json`) |
| 2026-12-17 09:22 UTC (`70b839d`) | stopped on purpose after 1 min to measure the optimised build instead |
| 2026-12-17 10:17 UTC (`539f49e`), pilot check-in | run 1 complete (`…-pilot-checkin-incomplete.json`, used above as one run); **run 2 aborted: the browser closed** («Target page, context or browser has been closed»), at 1080 @ DPR 1; cause not identified. The sector-proxy block and the scene-ready measurement that followed failed immediately after. **Open issue**: whether this is a fault of the pilot (e.g. memory with both windows) or of the harness is not known |
| Scene ready (§8.2) | not measured by the protocol; development readings 0.5–1.2 s (warm limit 6 s) |

## 5. Go / no-go (Master Plan §13.7)
| Criterion | Status | Evidence |
|---|---|---|
| GN-1 Balanced meets §8.2 in context; full-sector extrapolation within it with ≥ 20 % margin | **partially validated** | A/B complete and within budget (protocol); check-in pilot 1 protocol run within budget; sector proxy short check within every budget with ≥ 20 % margin (researcher 45/60); exhaustive protocol moved to G.6 (§4.4) |
| GN-2 minimal per-signal HRI comparison passes at matched resolution; every intended difference has its perceptual-change entry | **met**; entries approved for the development variant (2026-12-17) | §3.3; PC-G2-1, PC-G2-2 |
| GN-3 geometric validation by category; grid, plan and configuration unchanged | **met** | §3.2 |
| GN-4 pipeline reproducible | **met** | `build-assets.ts --check` byte-identical; privacy check of every `.blend` |
| GN-5 the review rates the pilot better in finish and recognisability, no item worse in legibility | **met** (AI-assisted visual review, not a participant study) | §3.5 |
| GN-6 memory and disposal within budget | **met** where measured (release; textures 123 MB, heap 51 MB) | §3.4, §4 — the browser closure of §4.3 is not explained |
| GN-7 offline load | **met** | 0 external requests everywhere |

## 6. Observations and limitations
| ID | Observation | Treatment |
|---|---|---|
| EN-OBS-8 | **T4-OBS-3 remains:** the raised block signs show a blank frame (their textured faces sit inside the frame box) in `legacy` and in the pilot | signs are not changed in the pilot (§13.3); the fix is a perceptual change (P-8, H-8) for a later phase |
| EN-OBS-9 | In the A/B scenario the island I2 stays v1.0 (no check-in furniture there in v1.0) | K4 needs the check-in configuration; documented in §1.3 |
| EN-OBS-10 | Sessions recorded with `?enhanced=pilot` carry the condition only in the URL query of the bench files; the P-4 session fields (§5.10) are not implemented yet | the pilot is a development variant, never offered to participants; P-4 fields remain for the profile work |
| EN-OBS-11 | The section ends at x 29 and 65: in wide views the v1.0 roof, trees and islands continue outside | by design of a section pilot |
| EN-OBS-1 | v1.0 `<Terminal>` textures left on unmount | still for G.4; the development view keeps one `<Terminal>` mounted so the kit release is measured on its own |
| — | Lighting is the v1.0 lights plus the own environment on the kit and the robot finish only; no baked light or AO; glass unchanged | as asked: definitive lighting (G.3) and glass later |

## 7. Decisions
D-048 (collision band 0–2.00 m, from Master Plan §5.11) recorded in [DECISIONS.md](../../DECISIONS.md). Implementation choices of this phase, without effect on data or method: development parameter `?enhanced=pilot`; hide-before-batch integration and static batches of the kit; shared (roughness, metallic) palette of the kit; K4 only with a check-in configuration; K6 as a material set in code on the v1.0 robot geometry. Perceptual changes PC-G2-1 and PC-G2-2: **approved for the development variant** (Fabricio, 2026-12-17), subject to new checks in G.3.

## 8. Files (integration branch → `enhanced/g2-architectural-pilot`)
| Area | Files |
|---|---|
| App, new | `src/apps/enhanced/PilotApp.tsx`, `src/apps/shared/enhancedPilot.tsx`, `src/scene/enhanced/pilotScene.tsx`, `src/scene/enhanced/pilotSection.ts` |
| App, modified | `src/main.tsx` (one dynamic import and the route), `src/apps/passenger/PassengerApp.tsx` and `src/apps/researcher/ResearcherApp.tsx` (one line each, no line shifted), `src/scene/enhanced/{placement,manifest}.ts` |
| Kit | `assets/enhanced/kit.json`, `assets/enhanced/blender/{roof_bay,ytree_upper,facade_s2,facade_s3,checkin_island,checkin_desk,checkin_gantry,floor_section}.blend`, `public/enhanced/models/*.glb`, `public/enhanced/manifest.json` (`ytree_base` unchanged) |
| Pipeline and tools | `tools/enhanced/blender/build_kit_module.py`, `tools/enhanced/build-assets.ts`, `tools/enhanced/{capture-pilot,capture-mission,hri-invariance}.ts` |
| Tests | `tests/unit/enhanced/pilot.test.ts` (new), `tests/unit/enhanced/placement.test.ts` (one case: `island` is now implemented), `tests/e2e/enhanced-g2.spec.ts` (new) |
| Evidence | `docs/enhanced/g2/` (captures, `pipeline-report.json`, `pilot-browser.json`, `mission-captures.json`, `hri-invariance.json`, checkpoint), `bench/results/2026-12-16-enhanced-g2-*.json` |
| Documentation | this report, `DECISIONS.md` (D-048), `docs/enhanced/PERCEPTUAL_CHANGES.md` (PC-G2-1, PC-G2-2), `assets/MANIFEST.md` |

## 9. Next
G.2 closed with GN-1 partially validated; pending for G.6: the full protocol (3 runs per configuration on mains power) for the pilot and the sector in check-in, scene ready cold/warm, the full E2E suite. Next: G.3 (lighting and materials), G.4 (full terminal), G.5 (Compañero), with short validations (accelerated strategy).
