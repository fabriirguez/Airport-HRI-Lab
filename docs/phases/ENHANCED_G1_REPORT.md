# Enhanced Edition · Phase G.1 report — Baseline and technical foundation

Date: 2026-12-16 · Status: **reviewed and closed** — the closure items of the review are done (§11); G.2 starts on its own branch only after this PR is merged · Work branch `enhanced/g1-foundation` → PR into the integration branch `enhanced/photorealistic-simulation` (`f6c7a3d`) · Plan: [MASTER_PLAN.md](../enhanced/MASTER_PLAN.md) v1.0 (approved), §10 · Decisions D-036…D-047

## Try it

```bash
git clone https://github.com/fabriirguez/Airport-HRI-Lab.git && cd Airport-HRI-Lab
git switch enhanced/g1-foundation
npm ci && npx vite build && npx vite preview --port 4173 --host 127.0.0.1
```

| Open | What you see |
|---|---|
| `http://127.0.0.1:4173/?view=enhanced-hello` | **Hello Module**: the Blender GLB in the simulator, its SHA-256 checked; orbit with the mouse; «Colocar en PY-1…PY-5» places five instances from the plan; «Liberar recursos» frees them |
| `http://127.0.0.1:4173/` | the simulator in `legacy`: the Academic Edition, unchanged |
| `http://127.0.0.1:4173/?gfx=balanced` | a skeleton profile: a notice says it is not implemented yet; the legacy scene is shown |
| `http://127.0.0.1:4173/?probe=frame` | the simulator with the complete-frame probe (`window.__hriFrameStats.passenger.snapshot()` in the console) |

Rebuild the module from its Blender source (Blender 5.3.1 required) and check that it comes out byte-identical:
`npm ci --prefix tools/enhanced && node --no-warnings tools/enhanced/build-assets.ts --check`

## 0. Summary

- **G.0 closed:** PR #25 merged with a merge commit (`f6c7a3d`), Master Plan v1.0 approved, eleven decisions recorded (D-036…D-047), integration branch created from `f6c7a3d` and functionally identical to `academic-edition-v1.0`.
- **Baseline (Academic Edition, clean clone of `f6c7a3d`):** typecheck and build OK, **252/252** unit, **122/122** E2E.
- **G.1 (clean clone of the work branch):** typecheck and build OK, **271/271** unit (252 original + 19 new), **125/125** E2E on `368acd3` (122 original + 3 new); on `97258ac` 124/125 plus the one test interrupted by a lid-closed sleep, re-run alone and passed — **accepted** after the review, since every later change is documentation or the loader hardening of `0fd1774`, which no original test loads (§11); the Blender pipeline rebuilt **byte-identical** from a clean install.
- **Hello Module:** Blender 5.3.1 → GLB → glTF-Transform + Meshopt → glTF-Validator (0 errors, 0 warnings) → manifest → three.js in the browser, verified by SHA-256, placed from the plan, released. Captures from Blender and from Chrome below.
- **Benchmarks on the M2 (mains power, lid open, 3 runs per configuration):** the Academic baseline is reproduced with the original protocol (29/30 and 38/49 calls); with the complete-frame probe, a passenger frame at 1920 × 1080 costs **GPU p95 2.1–4.1 ms and CPU p95 0.7–1.1 ms** of a 16.7 ms frame (native DPR 2: GPU p95 4.6–6.6 ms), and the peak frame has more draw calls than the last-frame reading (check-in passenger **44–46** vs 38; still ≤ 60). Mean FPS 59.8–60 in both editions. The earlier battery runs and an interrupted mains-power attempt are kept as evidence and excluded (§6.5).
- `src/sim`, `src/data`, the academic tags, releases and rulesets: **unchanged**.

## 1. Closure of G.0

| Item | Result |
|---|---|
| PR #25 (P-11) | diff checked unchanged since review (head `527a8a1`, 2 commits, 16 documentation files, no code or script); merged with a **merge commit `f6c7a3d`** (parents `af7d6d0` + `527a8a1`; tree identical to `527a8a1`) |
| Post-merge on `main` | `invariants.ts` OK · `manifest-check.ts` 0 discrepancies · `github-presentation.ts --ref main` OK · tag objects unchanged (`academic-edition-v1.0` `fdb1214` → `ef7134b`; `final-2026-12-11` `92e4c81` → `7976663`; `docs-t4-models-c1`, `defense-rehearsal-2026-12-03` unchanged) · rulesets `protect-main`, `protect-academic-tags` active |
| Master Plan | v1.0 approved: decisions definitive, obsolete statements updated, G.2/G.3 dependency corrected (minimal invariance tests in G.2), §14.1 aligned with EG-1, Replay with profile version, resource hashes and fallbacks on seek. Now in the repository: [docs/enhanced/MASTER_PLAN.md](../enhanced/MASTER_PLAN.md) |
| Integration branch | `enhanced/photorealistic-simulation` = **`f6c7a3d`**. `git diff academic-edition-v1.0 f6c7a3d` and `git diff final-2026-12-11 f6c7a3d` on `src tests public index.html package.json package-lock.json vite.config.ts tsconfig*.json playwright.config.ts vitest.config.ts floorplans` → **empty** |

## 2. Closure criteria of G.1 (brief §5)

| Criterion | Result | Evidence |
|---|---|---|
| Legacy passes the original tests | **met** | G.1 clean clone: 252 original unit tests inside 271/271; 122 original E2E inside 125/125 (`368acd3`) and 124/125 + the sleep-affected test re-run and passed (`97258ac`, §3); `legacy` is the default and renders the v1.0 scene |
| Functional equivalence demonstrated | **met** | source: §1 (empty diff of the functional paths); behaviour: same results of the original suites on the Academic baseline and on G.1; `src/sim` and `src/data` untouched (`git diff enhanced/photorealistic-simulation..enhanced/g1-foundation -- src/sim src/data` empty) |
| Pipeline from a clean installation | **met** | fresh clone from GitHub → `npm ci` (root, `tools/enhanced`, `tools/docs`) → typecheck → unit → `build-assets.ts --check` **REPRODUCED** (manifest and GLB byte-identical) → build; tree clean afterwards |
| First Blender GLB in the interactive environment | **met** | §5, captures, E2E «G.1 Hello Module» (offline, SHA-256 verified, released and reloaded) |
| Reference benchmark | **met** | §6: B1 and B2 on mains power, 3 runs per configuration, equivalent conditions; invalid runs kept and excluded (§6.5) |
| No functional regressions, no change to academic tags | **met** | the original suites pass; tags, releases and rulesets unchanged (§1) |

## 3. G.1.1 · Baseline

| Check | Academic Edition (`f6c7a3d`, clean clone) | G.1 (clean clone of the work branch) |
|---|---|---|
| `npm run typecheck` | OK (after `npm ci --prefix tools/docs`: the documentation tools' isolated `yaml` and `mermaid` are needed by the root typecheck; pre-existing) | OK |
| `vite build` | OK · `index-*.js` 1,487.08 kB | OK · `index-*.js` 1,495.80 kB (+8.72 kB: the complete-frame probe); separate files loaded only when needed: `graphicsProfile-*.js` 1.61 kB, `HelloModuleApp-*.js` 146.32 kB, the Basis transcoder (57.52 kB + 527.33 kB, KTX2 only) |
| Unit (Vitest) | **252/252** (22 files, 19.3 s) | **271/271** (27 files): 252 original + 19 new (15 at delivery + 4 for the loader hardening, `0fd1774`) |
| E2E (Playwright, system Chrome, SwiftShader) | **122/122** in 22.7 min (load 3.27 → 7.43) | `368acd3`: **125/125** in 22.9 min (122 original + 3 new). Final commit `97258ac`: **124/125** in 28.8 min — the one failure (`mission.spec.ts:252`, 5.9 min) ran while the lid was closed (macOS *Clamshell Sleep* 15:31:54–15:37:21); **re-run alone on the same commit: passed in 25.4 s**. The Enhanced spec also passed on `788441d` (3/3) |

**Academic evidence not altered.** The suites ran in temporary clones outside the working copy: the E2E tests rewrite tracked screenshots (`docs/screenshots/…`), 107 files in the Academic clone, discarded with the clone. Nothing of the working copy, `main` or the tags was touched.

## 4. G.1.2 · Toolchain (D-038)

Isolated in `tools/enhanced/package.json` (exact versions, `package-lock.json` committed), like `tools/docs`; nothing is bundled into the app. Free disk checked before and after (7.5 → 7.2 GiB); no personal file or cache deleted.

| Tool | Version | Licence | Footprint | Use |
|---|---|---|---|---|
| Blender | 5.3.1 (already installed) | GNU GPL; output (.blend, images) is the author's property (blender.org) | 0 new | modelling, export, captures |
| `@gltf-transform/core`, `extensions`, `functions` | 4.5.1 | MIT | `tools/enhanced/node_modules`: 36 MB in total, 48 packages | dedup, prune, weld, Meshopt |
| `meshoptimizer` | 1.2.0 | MIT | (included) | Meshopt encoder |
| `gltf-validator` | 2.0.0-dev.3.10 | Apache-2.0 | (included) | Khronos validation |
| `sharp` (transitive, via `ndarray-pixels`) | 0.35.6 (+ libvips 1.3.5, LGPL-3.0-or-later) | Apache-2.0 | (included) | not used by the pipeline; development only, never shipped |
| KTX-Software | — | — | — | **not installed** (G.2, when textures arrive) |

## 5. G.1.3 · Graphics architecture, G.1.4 · Hello Module

### 5.1 What exists now
| Piece | File | Behaviour |
|---|---|---|
| Profiles | `src/scene/enhanced/profiles.ts` | `legacy` (reference, default), `performance`, `balanced`, `cinematic` (**skeletons**, declared as such); selected once per page by `?gfx=` or `VITE_HRI_GFX`; unknown values rejected, never guessed; read-only for the page's lifetime; `window.__hriGraphics` |
| Notice | `src/apps/shared/graphicsProfile.tsx`, loaded dynamically by `src/main.tsx` (its static imports stay the Academic ones, verified by `verify-architecture.ts`) | only when the selection is not plain `legacy`: «Perfil gráfico «Balanced»: esqueleto, todavía no implementado (G.1). Se muestra la escena Legacy.» |
| Asset manifest | `src/scene/enhanced/manifest.ts`, `public/enhanced/manifest.json` | schema `airport-hri-lab/enhanced-assets@1`: every file with SHA-256, bytes, kind and storage (`git`/`release`); every module with category (§5.11), pivot, nominal and measured size, triangles, materials, source and provenance |
| Loader and lifecycle | `src/scene/enhanced/assets.ts` | three's `GLTFLoader` + Meshopt decoder (bundled, offline); bytes hashed and compared with the manifest **before** parsing (a mismatch is an error); reference counting; the last release disposes every geometry, material and texture of the module |
| Placement | `src/scene/enhanced/placement.ts` | plan element → instance transform (`column` → PY-1…PY-5); unknown types refused |
| Complete-frame probe | `src/scene/enhanced/FrameProbe.tsx`, `frameStats.ts` | only with `?probe=frame` (or in the Enhanced dev view): `renderer.info` reset once per frame and read after the last pass; per frame presentation interval, CPU time, GPU time (`EXT_disjoint_timer_query_webgl2`), calls, triangles; max/p50/p95/p99 and per-second maxima |
| Decoders and notices | `public/enhanced/decoders/` | Meshopt bundled in the JS; the Basis transcoder is emitted by Vite from three's `KTX2Loader` (`import.meta.url`): local, one copy; Apache-2.0 `LICENSE` + `NOTICE`, `THIRD_PARTY_NOTICES.md`; rows in `assets/MANIFEST.md` |
| Offline | E2E with every external request aborted | 0 external requests (E2E and captures) |

The P-4 export fields (§5.10 of the plan) are **not** implemented in G.1: the profiles are not yet usable for sessions, so `src/sim` was left untouched.

### 5.2 The Hello Module: `ytree_base`, the concrete base of the Y-shaped tree
Own design on the dimensions of the v1.0 base (Ø 1.20 m at the floor, Ø 0.90 m at 1.20 m; `Terminal.tsx` L101, D-029, SIMULATION ASSUMPTION) with a 15 mm chamfer and a steel top plate (own details). Category A. **Pivot: centre of the floor contact** (x = z = 0 on the axis, y = 0 on the floor, glTF axes, metres). Parameters in `assets/enhanced/kit.json`; source `assets/enhanced/blender/ytree_base.blend`.

| Step | Result |
|---|---|
| Blender 5.3.1 headless (`tools/enhanced/blender/build_kit_module.py`, GPL-3.0-or-later, added to LICENSE §8) | builds the module in metres (`scale_length` 1.0), saves the `.blend`, exports the GLB with explicit settings (+Y up, modifiers applied, extras, no camera/light, no compression), renders Workbench and Cycles captures · ≈ 15–17 s |
| glTF-Transform 4.5.1 | dedup → prune (attributes kept) → weld → Meshopt (quantised) · **22,828 B → 9,408 B** |
| Khronos glTF-Validator | raw 0/0/0 · uncompressed 0/0/0 · final **0 errors, 0 warnings**, 2 infos (`UNSUPPORTED_EXTENSION` for `EXT_meshopt_compression`, which the validator cannot decode, and `UNUSED_OBJECT` for the Meshopt fallback buffer; that is why the uncompressed file is validated too) |
| Kit checks | names `ytree_base`, `ytree_base__plinth`, `ytree_base__plate`; materials `M_concrete_base`, `M_steel_plate`; no cameras/lights; bounds x, z −0.600…0.600, y 0.00002…1.19999 (quantisation); size **1.200 × 1.200 × 1.200 m** (nominal ± 0.002); category-A footprint 0.60005 m ≤ 0.6 + 0.02; 888 triangles ≤ 2000; extras present |
| Manifest | `public/enhanced/manifest.json`: GLB SHA-256 `09626bde319d59da…`, 9,408 B; kit `g1-hello.1` |
| Determinism | three builds and the clean-clone `--check`: GLB and manifest **byte-identical** (the `.blend` and the captures are visual outputs) |
| Browser (Chrome 159.0.8154.59, ANGLE Metal, Apple M2) | SHA-256 verified, rendered with an image-based light generated in code (RoomEnvironment, no file); studio: 5 calls, 952 triangles; placed on PY-1…PY-5 by the resolver: 5 instances; released and reloaded; **0 external requests** |

### 5.3 Captures

Blender 5.3.1 (the `.blend` rendered by the pipeline): Cycles (CPU, 48 samples, denoised) and Workbench

![Hello Module in Blender, Cycles](../enhanced/g1/ytree_base-blender-cycles.jpg)
![Hello Module in Blender, Workbench](../enhanced/g1/ytree_base-blender-workbench.jpg)

Chrome, production build, real GPU, 1600 × 1000 @ DPR 1 (`tools/enhanced/capture-hello.ts`): studio, placed on PY-2 in the sector (legacy hall without its trees; the other four instances are along the row), and after «Liberar recursos»

![Hello Module in the browser, studio](../enhanced/g1/hello-module-browser-studio.jpg)
![Hello Module in the browser, sector](../enhanced/g1/hello-module-browser-sector.jpg)
![Hello Module in the browser, released](../enhanced/g1/hello-module-browser-released.jpg)

### 5.4 Release of the Enhanced resources (checked)
- **Unit (Node):** the last release fires `dispose` on every geometry and material of the module, an earlier release does nothing, a second release of the same handle is ignored, and a file with a different SHA-256 is refused without parsing.
- **E2E (browser):** release → reload → release returns `renderer.info.memory.geometries` to the same baseline; after visiting the sector (five instances in the legacy hall), returning to the studio and releasing, the kit geometries are back at the baseline, the registry is empty and **every InstancedMesh created was disposed** (counted by the view, since instance buffers are not in `renderer.info.memory`).
- **Capture run:** studio 7 geometries / 3 textures → after the sector and the release 5 geometries (= 7 − the module's 2) and `held: {}`.
- **Loader hardening after the review (`0fd1774`, 4 unit tests):** a loaded module is identified by its id **and** the SHA-256 of its file, so a manifest that points to another file never reuses the cached version; a handle is bound to the entry it came from, so a stale handle released after `dispose()` and a reload cannot decrement the new entry; `dispose()` while a load is in flight makes that `acquire` fail instead of returning a disposed scene; `disposeScene` releases each geometry, material and texture **once** (compressed textures included) and closes each `ImageBitmap` source once, also when several textures share it (`GLTFLoader` clones textures that differ only in sampler). Unit 271/271, Enhanced E2E 3/3 on `0fd1774`.

## 6. Benchmarks (MacBook Air M2)
Protocol (Master Plan §8.3): `tools/bench/defense-rehearsal.ts` (120 s scripted mission at ×1, passenger + researcher windows, 3 s warm-up), production build served locally, headed Chrome **159.0.8154.59**, ANGLE Metal, Apple M2, 8 GB, `caffeinate`, **mains power, lid open**, no other heavy application, **3 runs per configuration** (1920 × 1080 @ DPR 1 and native 1440 × 932 @ DPR 2) and scenario. B1 and B2 ran on the same evening under the same conditions; each was checked afterwards against the power log (`pmset -g log`: power source and sleeps). Valid files: `bench/results/2026-12-16-enhanced-g1-*-ac.json` (4). Tables: `node --no-warnings tools/enhanced/summarize-bench.ts <file>`.

### 6.1 B1 · Academic Edition (`f6c7a3d`), original script and protocol
Run 14:57–15:22 UTC, mains power throughout (one 1 s power blip at 15:19:28 UTC during the check-in native runs, recorded, no sleep), load average 5.37 (A/B) and 3.59 (check-in) at the start. Ranges over the 3 runs.

| Scenario · config · view | Calls (last frame) | Triangles (last frame) | rAF FPS | rAF p95 (ms) | rAF max (ms) | Frames > 50 ms |
|---|---|---|---|---|---|---|
| A/B · 1080 · passenger | 29 | 33,362 | 60 | 17.6–18.6 | 18.8–84.2 | 0–0.01 % |
| A/B · 1080 · researcher | 30 | 10,276 | 59.9–60 | 17.6–18.6 | 33.3–84.3 | 0–0.01 % |
| A/B · native · passenger | 29 | 33,362 | 60 | 18.6–18.7 | 18.8–35.0 | 0 |
| A/B · native · researcher | 30 | 10,276 | 60 | 18.6–18.7 | 20.2–51.9 | 0–0.01 % |
| Check-in · 1080 · passenger | 38 | 39,740 | 60 | 18.6 | 19.3–49.9 | 0 |
| Check-in · 1080 · researcher | 49 | 16,742 | 60 | 18.6 | 19.3–50.0 | 0 |
| Check-in · native · passenger | 38 | 39,740 | 59.9–60 | 17.6–18.4 | 17.8–234.3 | 0–0.01 % |
| Check-in · native · researcher | 49 | 16,742 | 59.8–60 | 17.6–18.4 | 17.8–265.8 | 0–0.01 % |

Same draw calls and triangles as the Academic results of 2026-12-11: **the baseline is reproduced**. 24 sessions exported and verified (build = HEAD, tree clean, conditions fixed/off, 24 × `success_independent`).

### 6.2 B2 · G.1 (`0fd1774`), `legacy` + complete-frame probe in both windows — CPU, GPU and presentation separately
Run 18:57–19:23 UTC, mains power throughout from 18:55:08 UTC, no sleep (power log), load average at the start of each run 2.3–4.4. Per complete frame (all passes). Presentation = rAF interval (bounded by the 60 Hz display: it shows that the refresh is met, **not** the hardware's capacity); CPU = JavaScript and command submission of the frame; GPU = `EXT_disjoint_timer_query_webgl2` around all passes (every frame sampled, **0 disjoint samples** in every run). Ranges over the 3 runs; p50 / p95 / max.

| Scenario · config · view | Presentation (ms) | CPU (ms) | GPU (ms) | Calls p50 / **max** | Triangles **max** |
|---|---|---|---|---|---|
| A/B · 1080 · passenger | 16.7 / 17.6 / 17.8–49.7 | 0.3–0.4 / 0.7–0.9 / 15.7–27.3 | 1.90–1.98 / 2.10–3.14 / 5.9–21.9 | 29 / **30** | 33,458 |
| A/B · 1080 · researcher | 16.7 / 17.6 / 33.3–49.8 | 0.3 / 4.6–4.9 / 21.1–45.3 | 2.58–2.59 / 2.93–3.11 / 17.9–24.2 | 30 / **31** | 10,372 |
| A/B · native · passenger | 16.7 / 17.6–17.7 / 17.8–133.3 | 0.3 / 0.7–0.8 / 9.6–22.1 | 3.23–4.04 / 4.60–6.62 / 16.0–41.3 | 29 / **30** | 33,458 |
| A/B · native · researcher | 16.7 / 17.6–17.7 / 34.3–200.1 | 0.3–0.4 / 4.9–5.2 / 20.3–50.1 | 3.78–6.52 / 7.19–8.17 / 27.0–72.0 | 30 / **31** | 10,372 |
| Check-in · 1080 · passenger | 16.7 / 17.6 / 17.8–33.3 | 0.4–0.5 / 1.0–1.1 / 13.8–17.3 | 2.02–2.52 / 3.06–4.08 / 9.7–10.9 | 39 / **45–46** | 39,916 |
| Check-in · 1080 · researcher | 16.7 / 17.6 / 17.8–33.4 | 0.4–0.5 / 5.3–5.4 / 13.2–18.6 | 2.46–2.58 / 3.10–3.89 / 17.1–39.5 | 49 / **50** | 16,838 |
| Check-in · native · passenger | 16.7 / 18.5–18.6 / 18.7–49.9 | 0.4 / 0.8 / 15.0–18.8 | 2.58–2.61 / 5.37–5.67 / 14.1–25.1 | 39 / **44** | 39,914 |
| Check-in · native · researcher | 16.7 / 18.5–18.6 / 18.8–50.0 | 0.5 / 5.4 / 13.0–20.5 | 3.85–3.90 / 6.84–6.94 / 36.5–55.2 | 49 / **50** | 16,838 |

24 sessions exported and verified (build = HEAD `0fd1774`, tree clean, conditions fixed/off, 24 × `success_independent`).

### 6.3 What the numbers say
- **Real headroom.** A passenger frame of the Academic scene costs about **3–5 ms** at 1920 × 1080 (GPU p95 2.1–4.1 ms + CPU p95 0.7–1.1 ms) and about **5–7 ms** at native DPR 2 (GPU p95 4.6–6.6 ms), against 16.7 ms per frame at 60 Hz. The researcher window adds its own CPU work (p95 4.6–5.4 ms) and GPU (p95 2.9–3.9 ms; 6.8–8.2 ms at DPR 2). CPU and GPU overlap and both windows share one GPU, so the figures are per window and do not add up to the device's load. This is the margin the Enhanced profiles can spend (Master Plan §8.2).
- **Peak frames.** Counting every frame, draw calls reach **44–46** in the check-in passenger view where the last-frame reading says 38, and 50 in the researcher (49): the last-frame readings of the Academic Edition underestimate the peak, as the plan expected (Codex F-3). Still within M-7 (≤ 60).
- **Presentation and probe cost.** Mean FPS 59.8–60 in every run of both editions. The rAF p95 is either ≈ 17.6 ms or ≈ 18.6 ms depending on the run, in **both** B1 and B2 (B1 A/B native 18.6–18.7, B2 A/B native 17.6–17.7; B1 check-in 1080 18.6, B2 17.6; B1 check-in native 17.6–18.4, B2 18.5–18.6): a run-to-run alternation of the frame-interval quantisation, not a difference between the editions. Within that spread the probe adds no measurable presentation cost; its own work is included in the CPU time reported.
- **No unlocked run.** Chrome 159 on this Mac does not lift the 60 Hz limit (EN-OBS-2), so capacity is read from CPU and GPU times only.

### 6.4 Conditions
| Item | Record |
|---|---|
| Power | mains power for every valid run (`machine.power` in each JSON; power log checked for both windows) |
| Lid and sleep | lid open; no sleep or wake event during the valid runs (`pmset -g log`) |
| Load average at start | B1 5.37 / 3.59 (per scenario; the original script does not store it per run); B2 2.3–4.4 (per run, `loadAvg` in each JSON) |
| Chrome, machine | Chrome 159.0.8154.59, MacBook Air M2 8 GB, macOS 26.5, 2880 × 1864 display at 60 Hz |
| Verification | every exported session of B1 and B2: build = HEAD, tree clean, conditions fixed/off, `success_independent` |

### 6.5 Runs kept as evidence and excluded from the valid statistics
| File (`bench/results/2026-12-16-enhanced-g1-…`) | Why excluded |
|---|---|
| `B1-academic-ab.json`, `B1-academic-checkin.json`, `B2-legacy-probe-ab.json`, `B2-legacy-probe-checkin.json`, `B2-legacy-probe-checkin-native.json` | first G.1 runs (delivery), **on battery** (64 % → 56 %), 2 runs per configuration and fewer for check-in. In `B2-legacy-probe-ab.json` the 1080 runs 2 and 3 were also cut by a lid-closed sleep (14:37:58–14:59:52, local time). Their figures were the ones of the first version of this report; they agree with §6.2 (passenger GPU p95 ≈ 2.2 ms at 1080) but are not used |
| `B2-legacy-probe-ab-ac-attempt1-invalid.json`, `B2-legacy-probe-checkin-ac-attempt1-invalid.json` | first mains-power attempt of B2 (15:22–16:16 UTC): the charger was unplugged at 15:28:41 UTC and the lid closed at 15:28:53 (Clamshell Sleep until 15:58:51). Only the A/B 1080 runs 1–2 were complete on mains power; A/B 1080 run 3 was cut by the sleep (6,928 frames), the A/B native runs and the whole check-in scenario ran on battery. Repeated in full (§6.2) |

## 7. Observations and limitations

| ID | Observation | Treatment |
|---|---|---|
| **EN-OBS-1** | The legacy `<Terminal>` leaves textures in GPU memory when it unmounts. Measured in the Hello Module view: textures 3 → 10 → **10** after leaving the sector with a wide view of the hall (**7 residual**), 3 → 5 → 5 with the close view (2 residual): the residue is the set of `<Terminal>` textures that had been uploaded. Geometries are freed. Pre-existing v1.0 behaviour; the probable cause (canvas textures created in `useMemo` and never disposed) is to be confirmed | **documented for G.4** (EG-8, scenario/view switches); the academic behaviour is **not** changed now. The Enhanced resources are freed (§5.4) |
| EN-OBS-2 | Chrome 159 on this Mac does not lift the 60 Hz presentation limit with `--disable-gpu-vsync --disable-frame-rate-limit` (blank page: 60 fps without, 57 fps with) | headroom is read from CPU and GPU times per frame (available: `EXT_disjoint_timer_query_webgl2`, 0 disjoint samples), never from the presentation interval |
| EN-OBS-3 | Chrome is 159.0.8154.59; the Academic benchmarks were measured with 158.0.8127.108 | the Academic baseline is re-measured here with the original protocol (§6), so both sides of the comparison use the same Chrome |
| EN-OBS-4 | glTF-Validator 2.0.0-dev.3.10 cannot decode `EXT_meshopt_compression` | the uncompressed GLB is validated as well (0/0/0) and the kit checks read the decoded file |
| EN-OBS-5 | Blender 5.3.1 warns that `Material.use_nodes` / `World.use_nodes` will be removed in Blender 6.0 | no effect on 5.3.1 (pinned); to revisit if the pin changes |
| EN-OBS-6 | The root typecheck of a clean clone needs `npm ci --prefix tools/docs` (and now `tools/enhanced`) because the tools' isolated dependencies are type-checked | pre-existing pattern; documented in «Try it» |
| EN-OBS-7 | `manifest-check.ts` reports **6 expected divergences** on this branch, all of them academic outputs whose inputs the Enhanced Edition changes by design: (a) `src/apps/passenger/PassengerApp.tsx` (2 lines for the probe) is an input of the academic captures `docs/technical/renders/app/app_passenger_{ab,facturacion}_start.jpg`, generated at `7976663`; (b) `docs/assets/readme/facts.json` (the README figures of the Academic Edition) has `DECISIONS.md`, `docs/TRACEABILITY.md`, `references.json` and `architecture-verification.json` as inputs, and its generator `tools/docs/readme/facts.ts` refuses to run where `src/`/`tests/` differ from the academic tag (it only runs on the frozen Academic Edition) | not regenerated: they document the Academic Edition. The academic documentation checks otherwise pass on the branch (references 0 broken, translation 74/74, architecture 188/188, README 25/25, CITATION regression OK); the probe mount adds no line, so the code line anchors of `docs/ARCHITECTURE.md` stay valid |

Limitations: the three Enhanced profiles render the legacy scene (skeletons); the P-4 session fields, the HRI invariance tests (G.2 minimal, G.3 complete) and KTX2 textures are later phases; the Hello Module view is a development view outside every mission.

## 8. Decisions
D-036 (Master Plan v1.0) and D-037…D-047 (P-1…P-11) recorded in [DECISIONS.md](../../DECISIONS.md); the traceability row «Enhanced visual environment» (D-037) in [TRACEABILITY.md](../TRACEABILITY.md); LICENSE section 8 lists the new `bpy` script (D-047). No new source in `SOURCE_REGISTER.md`.

## 9. Files changed (integration branch → `enhanced/g1-foundation`)
Against `enhanced/photorealistic-simulation` (`f6c7a3d`). **A** added, **M** modified. `src/sim/**` and `src/data/**`: none.

| Area | Files | Purpose |
|---|---|---|
| App, new (A) | `src/scene/enhanced/{profiles,manifest,assets,placement,frameStats}.ts`, `src/scene/enhanced/FrameProbe.tsx`, `src/apps/enhanced/HelloModuleApp.tsx`, `src/apps/shared/graphicsProfile.tsx` | profiles, manifest, loader and lifecycle, placement, complete-frame probe, Hello Module view, profile notice |
| App, modified (M) | `src/main.tsx` (two dynamic imports: the dev view and the profile notice), `src/apps/passenger/PassengerApp.tsx` and `src/apps/researcher/ResearcherApp.tsx` (**2 lines each, no line shifted**: probe only with `?probe=frame`), `src/styles.css` (classes used only by the notice and the dev view) | default pages unchanged |
| Runtime assets (A) | `public/enhanced/manifest.json`, `public/enhanced/models/ytree_base.glb` (9,408 B), `public/enhanced/decoders/{THIRD_PARTY_NOTICES.md, basis/LICENSE, basis/NOTICE}` | kit and licence notices |
| Kit sources (A) | `assets/enhanced/kit.json`, `assets/enhanced/blender/ytree_base.blend` | own work, all rights reserved |
| Pipeline (A) | `tools/enhanced/{build-assets.ts, capture-hello.ts, summarize-bench.ts, package.json, package-lock.json}`, `tools/enhanced/blender/build_kit_module.py` (GPL-3.0-or-later) | Blender → GLB → manifest; captures; bench tables |
| Tests (A) | `tests/unit/enhanced/{profiles,placement,frameStats,manifest,assets}.test.ts` (19 tests), `tests/e2e/enhanced-g1.spec.ts` (3 tests) | — |
| Bench (A/M) | `bench/results/2026-12-16-enhanced-g1-*-ac.json` (4 valid files, §6), the 5 battery files and the 2 `*-ac-attempt1-invalid.json` files (kept, excluded, §6.5); `tools/bench/defense-rehearsal.ts` (optional switches, default protocol unchanged) | §6 |
| Documentation (A) | `docs/enhanced/{MASTER_PLAN,CODEX_REVIEW_MASTER_PLAN_v0.2,PERCEPTUAL_CHANGES,README}.md`, `docs/enhanced/g1/*` (captures, pipeline and browser reports), this report | — |
| Documentation (M) | `DECISIONS.md` (D-036…D-047), `docs/TRACEABILITY.md` (D-037 row), `LICENSE` §8 (new `bpy` script), `README.md`, `README.es.md`, `CITATION.cff` (licence sentence without a number of scripts), `assets/MANIFEST.md` (Enhanced section), `.gitignore` | — |
| Documentation tools (M) | `tools/docs/i18n/check-translation.ts` (two exceptions for the Enhanced additions) and the regenerated validation outputs in `docs/technical/validation/` (`manifest.json`, `references.json`, `architecture-verification.json`, README checks and previews, GitHub presentation) | academic checks green on the branch (EN-OBS-7) |


## 10. Next
G.2 (architectural pilot, Master Plan §13) was authorised in the review: it starts on `enhanced/g2-architectural-pilot`, created from the integration branch after this PR is merged, with a visual checkpoint once the roof, the tree and the facade (K1–K3) are integrated.

## 11. Closure after the review (2026-12-16)

| Review item | Done | Evidence |
|---|---|---|
| Complete the benchmark repetitions of the plan (§8.3: mains power, lid open, no heavy load, 3 runs per configuration, equivalent conditions for the comparisons) | **done** | §6: B1 (Academic Edition `f6c7a3d`) and B2 (G.1 `0fd1774`, `legacy` + probe) on **mains power**, lid open, `caffeinate`, same Chrome, back to back, 3 runs per configuration and scenario; B1 24 and B2 24 sessions verified; the first mains-power attempt of B2 was interrupted (charger unplugged and lid closed at 15:28 UTC) and B2 was repeated in full |
| Keep the invalidated runs as evidence, outside the valid statistics | **done** | the battery files (`bench/results/2026-12-16-enhanced-g1-*.json` without the `-ac` suffix, including the two runs cut by the lid-closed sleep) stay in the repository; §6.5 lists them; no figure of §6.1–6.3 comes from them |
| Confirm that the changes after `97258ac` are documentation only, then accept 124 E2E + the re-run test | **done** | `97258ac..a648b80`: `docs/phases/ENHANCED_G1_REPORT.md`, `docs/technical/validation/{manifest,github-presentation}.json` only. `0fd1774` (requested in the same review) changes `src/scene/enhanced/assets.ts` and its unit test; the module is imported only by `src/apps/enhanced/HelloModuleApp.tsx`, which `src/main.tsx` loads lazily for `?view=enhanced-hello`, so none of the 122 original E2E specs loads it. **Accepted:** 124/125 on `97258ac` + `mission.spec.ts:252` re-run alone and passed; on `0fd1774` unit 271/271 and the Enhanced spec 3/3. The full suite was not repeated |
| EN-OBS-1 | **kept for G.4** | §7, unchanged |
| EN-OBS-7 | **kept** | the six expected divergences of `manifest-check.ts` stay; the academic evidence is not regenerated (see the table below) |
| Loader robustness (identity by id + hash, stale handles, ImageBitmap / shared / compressed textures, unit tests) | **done** | §5.4, `0fd1774`, 4 new unit tests |

**Validations of the two editions, kept apart**

| | Academic Edition (frozen: `academic-edition-v1.0` → `ef7134b`, `main` `f6c7a3d`) | Enhanced branch (`enhanced/g1-foundation`) |
|---|---|---|
| Scope | the published academic edition: its tests, its documentation and its generated evidence | the same app with the Enhanced foundation; the academic documentation is carried along unchanged |
| Tests | typecheck, build, unit 252/252, E2E 122/122 (clean clone of `f6c7a3d`, §3) | typecheck, build, unit 271/271, E2E 125/125 (`368acd3`), 124 + 1 re-run (`97258ac`), Enhanced 3/3 (`0fd1774`) |
| Documentation checks | `manifest-check.ts` **0** discrepancies, `invariants.ts` OK, `github-presentation.ts --ref main` OK (§1) | references 0 broken, translation 74/74, architecture 188/188, README 25/25, CITATION regression OK, GitHub presentation OK; `manifest-check.ts` **6 expected divergences** (EN-OBS-7: academic outputs whose inputs the branch changes by design; not regenerated) |
| Benchmarks | B1: original script and protocol | B2: `legacy` + complete-frame probe |
