# Airport HRI Lab — Enhanced Edition · Master Plan (Phase G.0)

**Photorealistic simulation and rendering upgrade: diagnosis, architecture, pipeline and roadmap G.0–G.7**

| | |
|---|---|
| Version | **1.0 — approved** (v0.3 consolidated + closure of G.0, 2026-12-16). Treated as approved: no further general review round |
| Date | 2026-12-16 |
| Status | **Approved by Fabricio on 2026-12-16 after ChatGPT Work's review of v0.3 and of the PR #25 diff. G.0 closed; G.1 expressly authorised.** All eleven decisions P-1…P-11 are definitive (§16). G.2 does not start until the G.1 results are reviewed. |
| Author | Claude Code (engineering role, Maestro v1) |
| Base audited | `main` = `af7d6d0` in `fabriirguez/Airport-HRI-Lab` (public), working copy `~/Projects/Airport-HRI-Lab-publish` |
| Scope of G.0 | Read-only planning and technical evaluation; then the closure: PR #25 (P-11) merged into `main` with a merge commit (`f6c7a3d`); integration branch `enhanced/photorealistic-simulation` created from `f6c7a3d`. Tags, releases and rulesets unchanged. |
| Language | English, as the repository documentation (D-035). The simulator UI stays in Spanish. |

> **What this document is.** An engineering plan for raising the visual quality of the *interactive* simulator, not only of offline renders. Facts are labelled by origin: **[measured]** (a number from a file in the repository, with its path), **[code]** (read in the source at `af7d6d0`), **[source T-xx/S-xx]** (an entry of `SOURCE_REGISTER.md`), **[verified doc]** (library or licence fact checked against official documentation during G.0, with its URL in Appendix C), **SIMULATION ASSUMPTION** (no source; to be recorded in `DECISIONS.md`) and **[proposal]** (a target or design choice awaiting approval). Budgets in §8 are proposed targets, not measurements.

### Changes from v0.3 to v1.0 — closure of G.0 (2026-12-16)
Requested by Fabricio after ChatGPT Work's direct review of v0.3 and of the PR #25 diff.

| # | Change | Where |
|---|---|---|
| E-1 | The eleven decisions recorded as **definitive**, with the wording of the approval | §16 |
| E-2 | Obsolete statements updated (G.1 "not authorised", "pending" decisions, P-11 "draft PR") | header, §0, §9.3, §10, §16, §17 |
| E-3 | **G.2/G.3 dependency corrected:** G.2 must have a minimal operational version of the visual-invariance tests needed for its go/no-go; G.3 completes and extends the suite | §10, §13.7, §14.3 |
| E-4 | §14.1 aligned with the `src/sim` allow-list of EG-1 | §14.1 |
| E-5 | Replay verifies the **profile version** and the **resource hashes**, and handles graphics fallbacks when **seeking forward or backward** | §5.10 (c) |
| E-6 | G.0 closure facts: PR #25 merged at `f6c7a3d` (merge commit; tree identical to the reviewed head `527a8a1`); integration branch `enhanced/photorealistic-simulation` = `f6c7a3d` | header, §9.3, §15.1, Appendix A |

### Changes from v0.2 (2026-12-16)
Fabricio approved v0.3 and the resolution of the five findings of the Codex read-only review of v0.2 (`CODEX_REVIEW_MASTER_PLAN_v0.2.md`, every finding verified in the code). No further full review round.

| # | Change | Where | Origin |
|---|---|---|---|
| D-1 | **Geometric validation** split into visual geometry, functional envelopes and collisions, with per-category tolerances and justified exceptions; roof, tree arms and suspended signage may project over walkable space without changing navigation | new §5.11; §5.1, EG-5, GN-3, T-R4 | Codex F-1 (blocking) |
| D-2 | **Graphics identity and Replay**: profile, versions and a verifiable identifier of the visual resources recorded; profile changes blocked during an active session; Replay detects resource differences and warns when it cannot reproduce the visual conditions; Academic compatibility kept | §5.10, EG-1b | Codex F-2 |
| D-3 | **Complete-frame measurement**: all render passes aggregated per frame; max, p50, p95, p99 of frame times, draw calls and triangles; CPU, GPU and presentation separated when possible; vsync is not treated as the hardware's capacity | §5.8, §8.2, §8.3, EG-3 | Codex F-3 |
| D-4 | **Controlled comparisons**: camera, FOV, viewport, DPR and render resolution fixed in every comparison; perceptual differences introduced by the profiles (including the DPR caps, new H-13) documented | new §14.4; §7.4, §14.3 | Codex F-4 + Claude Code's addition |
| D-5 | **HRI signals compared one by one** against `legacy` (light band, help grip and on-screen buttons, front and rear screens, label, pennant, floor arc): colour, luminance, contrast and legibility; lighting, tone mapping and post-processing cannot compromise them | §5.6, §14.3, EG-4, GN-2 | Codex F-5 |
| D-6 | **Licensing (P-11, direction approved)**: GPL-3.0-or-later for the published scripts that use the `bpy` API, after the compatibility and authorship check; all rights reserved for everything else; third-party licences respected. Check done, four scripts and affected items identified, separate documentation PR prepared | new §9.3; §6.5, §16 | Fabricio |
| D-7 | **Pending decisions** P-1, P-3, P-5, P-6, P-9 presented with alternatives and recommendation | new §16.2 | Fabricio |

### Changes from v0.1 (2026-12-16)

| # | Change | Where | Origin |
|---|---|---|---|
| C-1 | The diagnosis now separates the **procedural colour textures that already exist** (`textures.ts`: bamboo, floor, signs; `checkinTextures.ts`; robot screens) from the **PBR maps that do not exist yet** (normal, roughness/metalness/ORM, AO, lightmaps, environment) | §0, §2.3, §2.11 | ChatGPT's check of the code, requested by Fabricio |
| C-2 | Scope of the historical draw calls: 49 is the largest of 16 readings, each taken from the **last frame** of a run, not the absolute maximum during the runs | §0, §2.10, §8.1 | Fabricio |
| C-3 | Decisions recorded with their conditions: P-2 (propose only strictly necessary tools: §6.5), P-4 (profile in exports, compatible with Academic sessions and Replay: §5.10), P-7 (hybrid storage: §15.3), P-8 (Enhanced-only fixes; HRI ones as documented perceptual changes: §7.4), P-10 (Enhanced becomes `main` only once fully validated: §15.2) | §5.10, §6.5, §7, §11, §15, §16 | Fabricio |
| C-4 | EG-1 reworded: P-4 requires limited, tested changes in `src/sim` (export metadata, CSV column, Replay compatibility); everything else in `src/sim` and all of `src/data` stays unchanged | §6.4, §11 | consequence of P-4 |
| C-5 | New open decision **P-11**: licence of the published Blender Python scripts (blender.org states that published scripts using its Python API must use a GPL-compatible licence) | §6.5, §16, §17 | found while documenting P-2 |
| C-6 | Toolchain proposal with pinned versions, licences and storage (P-2); `sharp`/libvips arrive transitively with `@gltf-transform/functions` | §6.5 | P-2 |

---

## 0. Summary

1. **Base.** The public `main` (`af7d6d0`) is functionally identical to `academic-edition-v1.0` (`ef7134b`) and to `final-2026-12-11` (`7976663`): `git diff` shows no change in `src/`, `tests/`, `index.html`, `package.json`, `package-lock.json` or the Vite/TypeScript/Vitest/Playwright configuration. The differences are documentation, documentation tools, README, LICENSE and CITATION. Branching `enhanced/photorealistic-simulation` from `af7d6d0` keeps the branding, the licence and the video. **Recommended.**
2. **Diagnosis.** The scene is 100 % procedural (no GLB is loaded at runtime), lit by one hemisphere light, three directional lights and an ambient term. It already has **procedural colour textures** generated in code (bamboo ceiling, stone floor and signage in `textures.ts`; number strips, block signs and board in `checkinTextures.ts`; robot screens in `common.ts`), but **no PBR maps** (normal, roughness/metalness, AO, lightmaps), no environment map and no shadows; most surfaces are flat colours. It is cheap: passenger view 29–38 draw calls and 33–40 k triangles in the last frame of each run, p95 17.6–17.7 ms on the M2 **[measured]**. That headroom is what the Enhanced Edition can spend.
3. **Architecture (recommended).** A *hybrid, plan-driven kit*: the semantic floor plan (SVG → JSON) and the check-in configuration stay the single sources of position, dimension and navigation; Blender authors **reusable modules** (roof bay, Y-tree, facade bay, check-in desk bay, island end, stanchion, kiosk, robot shell), exported as optimised GLB and **placed and instanced by code from the plan**. Everything that carries HRI or wayfinding information (robot screens, band, grip, pennant, floor arc, number strips, block signs, board, wait-zone marks, notice) stays **dynamic and code-driven**. No single "terminal GLB" replaces the procedural architecture.
4. **Profiles.** `Performance`, `Balanced`, `Cinematic`, selected by URL (`?gfx=`), plus a `legacy` reference mode that renders the exact v1.0 scene for parity tests and side-by-side comparison. Proposed: `Balanced` becomes the study default only if it meets the M-9 threshold on the M2; `Cinematic` is for recordings and presentations, not for participant sessions unless measured.
5. **Pipeline.** Blender 5.3.1 (installed, already used headless by the documentation tools) → scripted glTF export → glTF-Transform (dedup, prune, weld, quantize, Meshopt; textures to KTX2) → glTF-Validator + dimensional checks against the plan → `public/enhanced/` with hashes in a manifest → runtime loader with **local** decoders (offline, R15).
6. **HRI safety.** Thirteen changes that may alter how participants perceive robot or wayfinding signals are listed in §7.4 (H-13, the DPR caps, added in v0.3); each signal is compared individually with `legacy` under controlled conditions (§14.3, §14.4). Per P-8, the fixes of T4-OBS-3 (blank block signs) and OBS-2 (arrival arc behind the robot) are made only in the Enhanced profiles and documented as perceptual changes; raising the resolution of the robot screens remains open (P-9). Post-processing must not tone-map the robot screens, which the v1.0 code deliberately renders with `toneMapped: false` (contrast measured in block 8).
7. **Pilot (G.2, designed here, not implemented).** One 36 m structural bay (x 29–65 m): roof (two 18 m waves), the Y-tree PY-2, facade panes S-2/S-3, island I2 with the destination block 796–799 (CK-A), floor, START-1 and Compañero. Compared with `legacy` under the three profiles, same build, same cameras, same scripted route.
8. **Decisions** (§16): all eleven (P-1…P-11) definitive since 2026-12-16 and recorded as D-037…D-047 (D-036: approval of this plan) on the integration branch.
9. **Codex review of v0.2** (single read-only pass): five findings, all verified and resolved in this version — geometric validation by category (§5.11), graphics identity and Replay (§5.10), complete-frame measurement (§5.8, §8.3), controlled comparisons (§14.4) and per-signal HRI comparison (§14.3).

---

## 1. Scope, rules and protected versions

### 1.1 What G.0 did and did not do
- Read the code, data, documents, models, sheets and benchmark results listed in the brief; opened copies of the two `.blend` files in Blender in background mode without saving; downloaded the three assets of the release `docs-t4-models-c1` (≈ 7.6 MB) **to the session scratch directory only** and checked their SHA-256 against `docs/technical/models/t4/release.json`.
- Did **not** modify the simulator, the models, `main`, tags, releases or rulesets; did not create any branch, commit or pull request for the Enhanced Edition (the only exception is the separate documentation PR #25 for P-11, requested by Fabricio, draft and not merged; §9.3); did not install packages; did not run the test suites or the benchmark (G.1 does that on the new branch).

### 1.2 Protected versions (must not move)

| Reference | Object | Points to | Role |
|---|---|---|---|
| `academic-edition-v1.0` | annotated tag | `ef7134b` | Academic Edition v1.0 (documentation closed, phase F) |
| `final-2026-12-11` | annotated tag | `7976663` | Delivered simulator (appVersion `0.4.0-b9`) |
| `docs-t4-models-c1` | release + tag | — | Heavy T4 models (2 textured GLB + `terminal_t4.blend`) |
| `defense-rehearsal-2026-12-03` | tag | `9a9b1ec` | Rehearsal build |
| `8a91a40` | commit | — | Academic reference of the report's cases |
| Rulesets | `protect-main`, `protect-academic-tags` | — | `main` only by PR, no force-push; academic tags immutable |

### 1.3 Rules inherited and kept
- **Didactic reconstruction.** The scenario is a *representative didactic reconstruction inspired by T4*, not an official or certified replica, and not to scale beyond the documented proportions (D-017, D-021, Context §3). Every Enhanced view keeps the permanent notice (F1-6).
- **No branding.** No logos or visual identity of Aena, Incheon airport or manufacturers (Context §3). No real airline identity: the check-in airlines are fictitious (D-028).
- **Third-party material.** Only own material in the repository unless a licence is recorded in `assets/MANIFEST.md`; no third-party image or drawing ever enters the tracked tree (D-015).
- **Offline.** The simulator runs on an ordinary laptop without internet (R15, F1-13).
- **Scope rule.** Every function serves a technique or case of `docs/TRACEABILITY.md` (see §2.12).
- **Frozen behaviour.** Dimensions, coordinates, grids, destinations, collisions, robot states, passenger behaviour, event log and HRI interfaces are kept as in v1.0 unless a decision says otherwise (brief §5).

---

## 2. Diagnosis of the current system

### 2.1 Baseline equivalence (brief §1)

| Comparison | Paths compared | Result **[code]** |
|---|---|---|
| `ef7134b` (academic-edition-v1.0) → `af7d6d0` (main) | `src tests public index.html package.json package-lock.json vite.config.ts tsconfig*.json playwright.config.ts vitest.config.ts` | **no difference** |
| `7976663` (final-2026-12-11) → `ef7134b` | same | **no difference** |
| `ef7134b` → `af7d6d0`, whole tree | — | 49 files: `docs/**`, `tools/docs/**`, `README.md`, `README.es.md`, `LICENSE`, `CITATION.cff` |

Source-level equivalence is therefore established. Runtime equivalence (unit 252/252, E2E 122/122, benchmark within noise) is re-established in G.1 on the new branch, with the machine at rest (§8.3).

### 2.2 Scene architecture today

```mermaid
flowchart LR
  subgraph Data["Single sources (data)"]
    SVG["floorplans/t4-p2-checkin.svg<br/>semantic layers + provenance"] -->|tools/floorplan/compile.ts| PLAN["src/data/floorplans/t4-p2-checkin.json<br/>144 × 80 m · 32 elements · hash"]
    CKJ["src/data/checkin/t4-p2.checkin.json<br/>numbering, blocks, flights, board, kiosks"]
  end
  subgraph Sim["src/sim (no React, no three)"]
    GRID["grid 0.25 m + A*"]
    MIS["mission FSM · events · export"]
  end
  subgraph Scene["src/scene (React Three Fiber)"]
    TERM["Terminal.tsx<br/>floor, roof, PY trees, islands, glass, walls, POIs"]
    CHK["Checkin.tsx<br/>desks, strips, block signs, barriers, board"]
    SB["StaticBatch<br/>merge by material + sign atlas"]
    ROB["Actors.tsx → conceptB.ts<br/>Compañero, 12 parts"]
  end
  PLAN --> GRID
  PLAN --> TERM
  CKJ --> CHK
  CKJ --> MIS
  GRID --> MIS
  TERM --> SB
  CHK --> SB
  MIS -->|robotLookFor| ROB
```

- The simulation advances on a fixed 50 ms step with an accumulator fed by real time (`PassengerApp.tsx` `makeStepper`), so **frame rate does not change simulation outcomes**; it only changes how often input is sampled and how smooth the image is **[code]**.
- `Terminal` is mounted inside `StaticBatch` in the passenger, researcher, inspection and replay views. After mounting, `batchStatic` merges untextured meshes by material parameters (colour baked into vertex colours) and packs the sign canvases into an atlas at half resolution; number strips, block signs and the board are excluded (`userData.noBatch`) and keep full resolution. The original meshes stay mounted and hidden (D-026) **[code]**.

### 2.3 Materials and textures **[code]**
Two different things must not be confused: the scene **already has procedural textures** (colour images drawn in code on a canvas at runtime, own work, offline), but it **has no PBR map set** (the additional maps that describe relief, roughness, metalness, occlusion and baked light).

**What exists — procedural colour (albedo) textures and flat-colour materials**

| Item | Generator | Content | Size |
|---|---|---|---|
| Bamboo ceiling | `bambooTexture()` in `src/scene/textures.ts` | 30 laminated slats per 3 m tile (100 mm, T-21), deterministic tone variation, dark joints; repeat wrapping | 512 × 512 |
| Stone floor | `floorTexture()` in `src/scene/textures.ts` | 2 × 2 slabs of 1.5 m per tile, per-slab tint, 3 px joints, faint veining (block 10, D-034); repeat wrapping | 512 × 512 |
| Signage (islands, counters, info, security, wait-zone labels) | `signTexture()` in `src/scene/textures.ts` | text and pictograms with system fonts; atlased at scale 0.5 by `StaticBatch` | 1024 × N |
| Number strips, block signs, departures board | `numberStripTexture()`, `blockSignTexture()`, `boardTexture()` in `src/scene/checkinTextures.ts` | generated from the check-in configuration; not atlased (`noBatch`) | up to 2048 × 770 (exported GLB) |
| Robot screens, label, pennant | `screenTexture()` in `robot/concepts/common.ts`, `labelTexture()` and `flagTexture()` in `conceptB.ts` | state-dependent; `MeshBasicMaterial`, `toneMapped: false` | 512 × 352 · 512 × 104 · 192 × 256 |
| Everything else (trees, islands, desks, glass, walls, kiosks, robot shell) | `MeshStandardMaterial` / `MeshBasicMaterial` | **flat colour** with constant roughness/metalness; transparency (opacity 0.25–0.45) for glass, partitions and balustrades | — |

All colour textures are flagged sRGB; the floor and ceiling textures use their `map` slot only.

**What does not exist yet — the PBR layer the Enhanced Edition adds**
- Normal maps (relief of slats, joints, seams), roughness/metalness or packed ORM maps, ambient-occlusion maps, baked lightmaps (second UV set), an environment map for reflections and image-based light.
- Any compressed GPU texture format (KTX2/Basis); mipmapped texture sets authored for a texel density.

The Enhanced Edition therefore **keeps** the procedural generators (they are own work, offline and data-driven, and signage must stay generated from the configuration) and **adds** PBR maps where they improve materials. For bamboo and stone, the existing colour generators can become the base colour of the new sets.

### 2.4 Lighting, tone mapping and cameras **[code]**
- `Terminal.tsx` L261–265: `hemisphereLight` (#fff3dc / #8d8a84, 1.15), three `directionalLight`s (1.7 warm key, 0.75 cool fill from the facade, 0.35 back), `ambientLight` 0.12. **No shadow maps** (rejected in D-034: "would double the draw calls and put M-7 at risk").
- Renderer: `<Canvas dpr={[1, 2]} gl={{ antialias: true, preserveDrawingBuffer: true }}>`; no `flat`/`linear` props, so the installed React Three Fiber 9.8.2 applies **ACES Filmic tone mapping and sRGB output** by default (read in `node_modules/@react-three/fiber/dist/events-*.esm.js`). Screens, labels and signs opt out with `toneMapped: false`. Background: flat colour `#dfe6ec`.
- Cameras: passenger perspective FOV 70°, near 0.05, far 400, eye 1.60 m (D-018); "observe robot" chase camera 4.2 m behind / 2.8 m high; inspection close-up 0.75 m in front of the screen at 1.03 m; researcher and replay orthographic with `MapControls`; robot-concepts orbit (FOV 30).

### 2.5 Batching and optimisation **[code]**
- Static batching (above) is the only optimisation besides `mergeGeometries` inside components (skylights, ribs, kiosks, desk fronts, posts, barriers).
- Consequences documented in D-026: batched meshes are not frustum-culled piecewise; atlased signs are at half resolution; transparent batches do not write depth; any dynamic element added to `<Terminal>` must be marked `userData.noBatch`.
- No `InstancedMesh`, `BatchedMesh`, LOD, BVH, texture compression or geometry compression in `src/`.

### 2.6 Semantic plan and metric JSON **[code]**
- `floorplans/t4-p2-checkin.svg` (plan v2, D-021) compiles to `src/data/floorplans/t4-p2-checkin.json`: 144 × 80 m, cell 0.25 m, x east / y south, elements with `sources`, `assumptions` and `provenance` (`documented-relative`, `didactic`, `mixed`).
- Elements: `BAND-1…5` (voids), `PY-1…5` (columns at y = 29, pitch 36 m), `CK-A…C` (counters), `SECTOR`, `S-1…5` (glazing at y 56.6–57.0), `I1…I4` (islands 14 × 36.5 m), `POI-INFO-1`, `POI-SECURITY-1`, `START-1` (44, 54), `W-EAST`, `W-NORTH`, `W-WEST`, `WZ-CK-A…C`.
- The check-in configuration (D-028) generates desks (20 per face at 1.8 m), blocks, barriers and kiosks; barriers and kiosks also enter the navigation grid.
- **This is the asset that makes a plan-driven kit possible**: every visual instance can be placed from an element with an ID and a provenance.

### 2.7 Existing 3D models and Blender files **[measured]**
All GLBs were written by `THREE.GLTFExporter r187` from the running scene; **the app does not load any of them**. All SHA-256 match `docs/technical/validation/manifest.json` (except `tools/robot-proto/robot-proto.glb`, which has no manifest entry).

| File | Bytes | Meshes | Triangles | Materials | Textures | Note |
|---|---|---|---|---|---|---|
| `companero_geometry.glb` | 449,632 | 12 | 4,612 | 12 | 0 | geometric reference, hash-stable |
| `companero_<state>.glb` × 10 | 482,704–499,884 | 9–12 | 4,510–4,612 | 9–12 | 3–4 PNG | per-state, canvas textures |
| `faro_geometry.glb` / `provisional_8a91a40.glb` | 101,696 / 123,348 | 14 / 9 | 2,204 / 4,174 | 14 / 7 | 0 | records |
| `passenger_avatar.glb` | 21,316 | 3 | 676 | 3 | 0 | lowest point 0.08 m (T4-OBS-4) |
| `terminal_ab_geometry.glb` | 1,051,188 | 169 | 28,846 | 169 | 0 | 21 distinct base colours |
| `terminal_facturacion_geometry.glb` | 1,525,396 | 205 | 35,312 | 205 | 0 | 27 distinct base colours |
| `terminal_ab_textured.glb` (release) | 1,497,380 | 169 | 28,846 | 169 | 19 PNG | |
| `terminal_facturacion_textured.glb` (release) | 2,950,724 | 205 | 35,312 | 205 | 26 PNG | |

Observations relevant to the pipeline:
- One material per mesh (169/205) although only 21/27 base colours are distinct; materials are unnamed; transforms are written as node matrices; no mesh is referenced twice (no instancing); most terminal mesh nodes are unnamed, while plan IDs sit on group nodes (`PY-2`, `I2`, `S-3`, `CK-A`…).
- `companero.blend` (612,689 B) and `terminal_t4.blend` (3,159,009 B, release): Blender 5.3, metric, `scale_length` 1.0; built by importing the GLBs (no modifiers, no geometry nodes, no linked data in the terminal, packed images); Cycles CPU with Khronos PBR Neutral view transform; `companero.blend` holds 6 of the 10 states.
- **Direction of the existing pipeline: three.js → GLB → Blender (documentation only). Nothing flows from Blender back into the app.** The Enhanced pipeline reverses the direction for *modules*, and these files are useful as **dimensional references and import templates**, not as production sources: their meshes are triangulated exports with custom normals, unnamed materials and baked-in duplication.

### 2.8 Technical sheets
22 sheets: T4-001…T4-011 (11), ROB-001…ROB-010 (10) and VAL-ROB-001, all generated from the geometry of `7976663` (SVG + PDF + PNG; ROB-002 also DXF). They are the **dimensional specification** for modelling (T4-003 Y-tree and roof profile, T4-005 elevations, T4-006 sections, T4-011 block 796–799; ROB-001/002 envelope, ROB-006 HMI, ROB-007 states) and the **validation pattern** to reuse (VAL-ROB-001 compares simulator, drawing and Blender silhouettes; differences 0.036 mm). They describe the Academic Edition and are not regenerated in place (§15).

### 2.9 Pending observations (documented, not corrected in v1.0)
T4-OBS-1 (end-pillar arms outside the sector), T4-OBS-2 (constant-height glazing under an undulating roof), T4-OBS-3 (raised block signs blank: textured faces inside the frame box), T4-OBS-4 (passenger avatar 0.08 m above the floor); OBS-1 (mast 24.4–32.8 mm above the shell), OBS-2 (floor arc behind the robot), OBS-3 (comment says the screen is tilted; it is vertical). Proposals in §7.

### 2.10 Historical performance (MacBook Air M2) **[measured]**
Final run `bench/results/2026-12-11-defense-rehearsal-m2-b10-final-{ab,checkin}.json` (commit `4a850bf`, code equal to the tag; MacBook Air · Apple M2 · 8 GB, display 2880 × 1864, macOS 26.5, Chrome 158.0.8127.108, ANGLE Metal; AC power; 2 runs × 2 configurations × 2 windows; 120 s scripted mission after 3 s warm-up):

| Scenario · view | Calls (last frame) | Triangles (last frame) | Geometries | Textures | FPS | p50 / p95 / p99 (ms, all frames) | JS heap (passenger, end of run) |
|---|---|---|---|---|---|---|---|
| A/B · passenger | 29 | 33,362 | 30 | 15 | 59.8–60 | 16.7 / 17.6–17.7 / 17.7 | 41.5–61.7 MB |
| A/B · researcher | 30 | 10,276 | 30–31 | 14 | 59.7–60 | 16.7 / 17.6–17.7 / 17.7 | not recorded |
| Check-in · passenger | 38 | 39,740 | 47–49 | 25–26 | 59.9–60 | 16.7 / 17.6–17.7 / 17.7 | 33.3–61.1 MB |
| Check-in · researcher | 49 | 16,742 | 50 | 25 | 59.9–60 | 16.7 / 17.6–17.7 / 17.7 | not recorded |

**Scope of the render counts (calls, triangles, geometries, textures).** The benchmark reads `window.__hriRenderInfo` **once per run and per view, after the 120 s, i.e. on the last frame**. The final pair of files holds 16 such readings (2 scenarios × 2 configurations × 2 runs × 2 views). The often-quoted "at most 49 draw calls" is **the largest of those 16 last-frame readings** (check-in, researcher view), as `docs/technical/results/README.md` already states; it is **not necessarily the absolute maximum during the runs**, which was never sampled. Frame times, by contrast, cover every frame of the 120 s.

Same numbers at 1920 × 1080 @ DPR 1 and native 2880 × 1864 @ DPR 2. Isolated spikes up to 350–384 ms (A/B run 1, around the export/reset at ≈ 44.7 s, cause not isolated). Production bundle of 2026-12-11 in the working copy: one JS file of 1,487,085 B and one CSS file of 13,031 B, **no binary assets** (to re-measure on the branch in G.1).

**Limits of this baseline** (they shape §8.3): frame intervals come from `requestAnimationFrame` and are **capped by vsync** (p50 = 16.7 ms), so the headroom below 16.7 ms is unknown; no GPU time, no texture/buffer bytes, no shader program count, no load time, no cold/warm comparison; render counts are one end-of-run sample, not peaks; 2 runs per configuration; load average not stored in the JSON.

### 2.11 Visual diagnosis: why it does not read as professional architectural visualisation
Observed on `docs/technical/renders/app/app_passenger_facturacion_start.jpg`, `renders/webgl/t4_facturacion_cutaway.jpg` and `renders/cycles/*`:

| # | Symptom | Cause in the code | Lever |
|---|---|---|---|
| V-1 | Flat, shadowless volumes; objects "float" | no shadows, no AO, uniform hemisphere light | baked AO/lightmaps for statics; contact or bounded shadows for actors |
| V-2 | Materials look like plastic of one tone | most surfaces are flat colours with constant roughness; no PBR maps, no reflections | PBR sets (normal + ORM) and an environment map |
| V-3 | Ceiling reads as a printed pattern | the procedural bamboo texture (`bambooTexture()`) is colour only, on a smooth surface, with no normal or roughness map | roof module with slat relief (normal map) over the same procedural colour, skylight wells with depth |
| V-4 | Skylights are white discs | `CircleGeometry` with `MeshBasicMaterial` | modelled skylight wells, emissive diffuser, light contribution baked |
| V-5 | Y-trees are cylinders and a sphere | primitive geometry | modelled tree with tapered arms and node, concrete base (T-21) |
| V-6 | Glass is a tinted translucent slab | box with opacity 0.28, mullions every ≈ 3 m | facade bay module, thin frames, env reflections, trimmed to the roof (T4-OBS-2) |
| V-7 | Sky is a flat colour, outside is void | `<color attach="background">` | own sky gradient / simple exterior context (no real place) |
| V-8 | Furniture is box geometry | boxes for desks, kiosks, islands | modelled desk bay, island end, kiosk, stanchions |
| V-9 | Aliasing on thin elements | 1 px rods, mullions, belts | MSAA/SMAA per profile, LOD, minimum thickness rule |
| V-10 | Robot reads like a toy at close range | rounded boxes with uniform gloss | refined shell (same envelope), clearcoat-like finish, seams, bezel glass |

### 2.12 Constraints that the upgrade must respect
- **Scope rule.** The visual upgrade has no row of its own in `docs/TRACEABILITY.md`. It is justified through existing rows: C01/C03 (heuristic and standards inspection need legible, realistic states and signage), C06 and C10 (performance test and replay depend on a recognisable environment and robot), and the Maestro §6 "Demo · P2 environment" criterion. **Work should confirm this justification or add a traceability row (decision P-1).**
- **Tests coupled to the scene** **[code]**: `tests/unit/robotConcepts.test.ts` (every robot vertex inside the 0.275 m footprint; part names `helpGrip`, `frontScreen`, `band`, `flag`, `rearDisplay`, `arrivalArc`; ≤ 20 draw calls and < 20 000 triangles for the robot), `tests/unit/staticBatch.test.ts`, `tests/e2e/researcher-m7.spec.ts` (≤ 60 calls; batched vs unbatched parity), `concepts.spec.ts`/`robot-b.spec.ts` (`window.__hriRenderInfo` reports `ConceptB-Companero` and its look), `checkin.spec.ts` (board layout), `inspect.spec.ts`.
- **E2E tests write tracked screenshots** into `docs/screenshots/` (`page.screenshot({ path: 'docs/screenshots/…' })`). Running the suite dirties the tree; G.1 must run it in a worktree or restore those files.
- **Session schema** `airport-hri-lab/session@0.2` with `meta.conditions.{following, collisions, control, channel}`; a test fails if an exported field is not in `docs/DATA_DICTIONARY.md`.

---

## 3. Inventory of reusable resources and classification

Legend of the brief's categories: **1** keep procedural · **2** improve in code · **3** model or modify in Blender · **4** export as GLB · **5** instance or share geometry · **6** keep dynamic at runtime.

| Component (v1.0) | Today | 1 | 2 | 3 | 4 | 5 | 6 | Enhanced treatment |
|---|---|:-:|:-:|:-:|:-:|:-:|:-:|---|
| Floor `Floor` | plane from plan size + canvas | ✓ | ✓ | (bake) | | | | Geometry stays procedural (it *is* the plan); stone PBR set; UV1 = plan coordinates for a baked light/AO map |
| Roof surface `Roof` | cosine wave (13 ± 1.4 m, period 18 m) | | ✓ | ✓ | ✓ | ✓ | | 18 m roof module authored from the **same function** (parameters exported from code), instanced along x |
| Skylights, ribs, light strips | merged circles, tubes, planes | | | ✓ | ✓ | ✓ | | Part of the roof module (wells, diffusers, ribs) |
| Y-trees `Column` PY-1…5 | 5 trees × 7 primitive meshes (base, trunk, node, 4 arms) | ✓ (placement) | | ✓ | ✓ | ✓ | (colour) | One tree module; per-instance gradient colour by x (instance colour); arms clipped for end trees (T4-OBS-1) |
| Islands `Island` I1…I4 | 3 boxes + 2 signs | ✓ (placement) | | ✓ | ✓ | ✓ | | Island end caps + spine segments; length from the plan |
| Desk fronts, tops, gantry `DeskFace` | merged boxes per face | ✓ (positions from config) | | ✓ | ✓ | ✓ | | One 1.8 m desk-bay module instanced 160× (20 × 2 faces × 4 islands) |
| Number strips | full-res canvas, `noBatch` | | ✓ | | | | ✓ | Content stays generated from config; LCD-like emissive frame from the kit; **content resolution unchanged unless P-9** |
| Island signs, info sign, security sign | canvas → atlas | | ✓ | ✓ (frame) | ✓ (frame) | ✓ | ✓ | Frames from the kit; faces generated; atlas kept for `Performance` |
| Block signs `BlockSignage` | frame + 2 faces + rods | | ✓ | ✓ (frame) | ✓ | | ✓ | **T4-OBS-3 fixed only in Enhanced profiles, as a documented perceptual change (P-8)** |
| Departures board `Board` | canvas + frame + rods | | ✓ | ✓ (frame) | ✓ | | ✓ | Content unchanged (also readable as HTML) |
| Queue barriers | merged posts + belts | | | ✓ (post) | ✓ | ✓ | | Stanchion module instanced; belts generated between posts |
| Self-service kiosks | merged boxes | ✓ (positions) | | ✓ | ✓ | ✓ | | Own kiosk design (no manufacturer) |
| Glazing `Glass` S-1…5 | box + mullions every ≈ 3 m | ✓ (extent) | ✓ | ✓ | ✓ | ✓ | | Facade bay module; top edge trimmed to `roofY(x)` (T4-OBS-2); module length P-6 |
| Walls `Wall` (north, cut partitions) | boxes | ✓ | ✓ | | | | | Cut partitions stay as explicit *didactic* markers (D-021); north wall gets a material |
| Void bands `BAND-*` | dark plane + glass rail | ✓ | ✓ | (rail) | | ✓ | | Balustrade module; recess with baked AO |
| Info point `POI-INFO-1` | cylinder + pole + sign | | | ✓ | ✓ | | (sign) | Own info desk |
| Wait-zone marks `WaitZoneMark` | ring + label | ✓ | | | | | ✓ | **Unchanged** (wayfinding mark; see §7.4) |
| Lights | 5 runtime lights | | ✓ | (bake) | | | | Profile-dependent rig (§5.4) |
| Background | flat colour | | ✓ | (sky) | | | | Own sky gradient + abstract exterior (§4.4) |
| Compañero body, plinth, bezel, pole | rounded boxes, cylinder | (fallback) | ✓ | ✓ | ✓ | | | Refined shell **inside the same envelope**; G.5 |
| Compañero band, grip, pennant, arc, screens, label | emissive/basic materials, canvases | | ✓ | (geometry) | (geometry) | | ✓ | Geometry may come from the GLB; **materials, textures, visibility and colours stay code-driven** (`setState`) |
| Passenger avatar | capsule + sphere + box | | ✓ | ✓ | ✓ | | ✓ | Neutral own mannequin standing on the floor (T4-OBS-4) |
| `StaticBatch` | post-mount merge | ✓ | ✓ | | | | | Kept for `legacy` and `Performance`; kit instances are not re-batched |
| `RenderInfoProbe` | read-only probe | ✓ | ✓ | | | | | Same fields + `profile`, programs, GPU time if available, texture bytes estimate |
| Cameras | FOV 70°, eye 1.60 m | ✓ | | | | | ✓ | **Unchanged** (participant view geometry is part of the HRI condition) |
| HTML overlays (kiosk, board, notice) | DOM | ✓ | | | | | ✓ | **Unchanged** |

Reusable as-is: the floor-plan compiler and its JSON; the check-in configuration and resolver; the A* grid; `robotLookFor` and `setState`; the canvas generators; the GLB exporter, Blender wrappers (`tools/docs/*/blender.ts`), `scene.ts` GLB reader and the silhouette/bbox validation scripts of the documentation phases; the benchmark script (to extend).

---

## 4. Art direction

### 4.1 Intent
A **daylit, calm, legible architectural interior** that a visitor of T4 would recognise by its grammar — undulating bamboo ceiling, Y-shaped trees on concrete bases, large glazed facades, long check-in islands — rendered with the restraint of a professional architectural visualisation. *Legibility before beauty*: the Maestro §6 criterion "reserve detail for what the passenger needs to distinguish: silhouette and front of the robot, screen, signs and spatial references" governs every choice.

### 4.2 Elements, with their evidence

| Element | What is documented | Status in Enhanced |
|---|---|---|
| Undulating roof with skylights | T-05, T-21 (undulating roof with skylights), T-19 («más de 550 lucernarios en T4»), T-13 (18 m strut spacing → 18 m wave period used since D-018) | Shape: SIMULATION ASSUMPTION (13 ± 1.4 m, period 18 m; D-018/D-029). Skylight count/size: assumption |
| Bamboo ceiling | T-05, T-21 (MOSO, 100 mm slats) | Slat width from T-21; colour: assumption (no source gives it, T-21 "does not state") |
| Y-shaped trees | T-05 (Y-shaped pillars on a concrete base), T-21 (trunk and four inclined branches; steel on concrete base) | Proportions: SIMULATION ASSUMPTION (trunk top 7 m, D-029) |
| Colour gradient of the structure | T-05, T-19, T-20 (blue north → yellow centre → red south) | The v1.0 yellow→orange along x is a **visual device** (DIMENSIONS.md "Known differences"); kept unless decided otherwise |
| Glazed facade | T-13 (facade on a 9 m module), T-14 | Mullion module: **P-6** (keep ≈ 3 m or adopt 9 m from T-13) |
| Check-in islands and counters | T-14 (174 counters), T-17 (allocations per airline), T-20 (10 islands) | Desk geometry: SIMULATION ASSUMPTION (D-028) |
| Floor | — | Polished light stone: SIMULATION ASSUMPTION (D-029) |

Public photographs (T-22, Wikimedia Commons) and the press gallery (T-10) are **consulted by URL only**, never copied, traced or used as textures (D-015, T-11). The "inspired by T4" label stays on every sheet, README and release note.

### 4.3 Lighting mood
Bright overcast daylight from the facade and the skylights (cool), warm bounce from the bamboo ceiling, soft occlusion at the feet of furniture and trees, no hard sun shafts in participant profiles (they create glare zones on the robot screens and high-contrast patterns that compete with signage). Exposure is fixed per profile, never adaptive (auto-exposure would change signal luminance over time).

### 4.4 Palette and the HRI colour reserve
- Coral `#ff6a4d`, amber `#f2b134`, green `#3bb273`, the pale idle band `#ffe0d6` and the button coral `#c23f25` are **reserved for robot signals** (B_PALETTE, D-024/D-025). Large environment surfaces must stay clearly separated from them in hue and saturation; the yellow→orange tree gradient is checked against amber in the signal-invariance suite (§14.3).
- Signage keeps its own scheme (white on dark blue, D-018; airline colours of the fictitious carriers, D-028).
- Exterior beyond the facade: abstract (sky gradient, neutral ground, no recognisable buildings, aircraft liveries or Aena elements).

### 4.5 Compañero identity (unchanged)
White vertical body, front screen with bezel, 360° light band, dark base, pennant on a mast (brief §5; D-024). Enhanced refines finish and detail only: satin-gloss white shell with subtle panel seams, darker satin plinth, a glass cover on the screen bezel with **no reflection over the content area**, a mast collar that meets the shell (OBS-1), a fabric-like pennant that keeps the letter legible. **Not a humanoid, no face, no arms, no eyes.**

### 4.6 What the Enhanced Edition will not do
Real-world branding; human crowds (F2-7 remains a separate, pending research decision); animated people; weather; time-of-day changes; camera effects in participant views (motion blur, depth of field, lens flare, chromatic aberration, vignetting, film grain).

---

## 5. Proposed graphics architecture

### 5.1 Layers

```mermaid
flowchart TB
  subgraph L0["L0 · Simulation (src/sim) — unchanged"]
    S1["mission FSM, A* grid, events, export"]
  end
  subgraph L1["L1 · Semantic sources — unchanged"]
    P1["floor plan JSON (IDs, provenance)"]
    P2["check-in configuration"]
  end
  subgraph L2["L2 · Visual kit (new) — public/enhanced/"]
    K1["module GLBs from Blender<br/>roof bay · Y-tree · facade bay · desk bay · island end · stanchion · kiosk · robot shell"]
    K2["kit manifest: pivots, nominal dimensions, LODs, material slots, hashes"]
  end
  subgraph L3["L3 · Placement resolver (new, pure TS, testable in Node)"]
    R1["plan element / config entry → instance transforms + per-instance attributes"]
  end
  subgraph L4["L4 · Dynamic HRI & wayfinding layer — code-driven"]
    D1["robot signals and screens (setState)"]
    D2["strips, block signs, board, wait marks, notice"]
  end
  subgraph L5["L5 · Lighting & image (per profile)"]
    E1["environment (own, local) · baked light/AO maps · actor shadows · AA · optional post"]
  end
  PRO["?gfx = legacy / performance / balanced / cinematic"]
  P1 --> R1
  P2 --> R1
  K2 --> R1
  K1 --> R1
  P2 --> D2
  S1 -- "robotLookFor" --> D1
  R1 --> E1
  D1 --> E1
  D2 --> E1
  PRO --> R1
  PRO --> E1
  P1 --> S1
  P2 --> S1
```

Rules:
1. **One source of position.** No GLB carries a world position for plan elements; modules are authored at the origin with a documented pivot, and the resolver places them. A site-specific asset (e.g. the roof, whose wave depends on x) is generated from the same parameters as the code (`ROOF_BASE`, `ROOF_AMPLITUDE`, period, phase) and checked against `roofY(x)`.
2. **Visual ≠ collision.** Navigation and collisions keep coming only from the plan and configuration grids. Visual GLBs never feed the grid. Geometric consistency is checked per category of element, separating visual geometry, functional envelopes and collisions (§5.11, EG-5).
3. **Names and contracts are preserved.** Groups keep their plan IDs as `name` (`PY-2`, `I2`, `S-3`, `CK-A`, `board`, `checkin`…); the robot keeps `ConceptB-Companero` and its part names; `window.__hriRenderInfo` keeps its fields.
4. **`legacy` is the v1.0 code path**, untouched, used as the parity reference and as an automatic fallback (WebGL context loss, failed asset load, unsupported texture format).

### 5.2 Render profiles **[proposal]**

| Aspect | `legacy` (reference) | `Performance` | `Balanced` | `Cinematic` |
|---|---|---|---|---|
| Purpose | v1.0 image, parity tests | weakest hardware, defense laptop safety | default for new studies **if** M-9 is met (P-3) | recordings, screenshots, presentations |
| Geometry | v1.0 procedural | kit LOD1 or v1.0 procedural + materials (decided in G.2) | kit LOD0 near / LOD1 far | kit LOD0 |
| Batching | `StaticBatch` | `StaticBatch` + instancing | instancing / `BatchedMesh` | instancing |
| Materials | flat | PBR, ≤ 1K maps | PBR, ≤ 2K maps (KTX2) | PBR, 2K (selected 4K) |
| Light | 5 runtime lights | env map + baked light/AO (1 atlas set) | env + baked light/AO + contact shadow under actors | env + baked + 1 shadow-casting directional with tight frustum on actors |
| Anti-aliasing | MSAA (`antialias`) | MSAA | MSAA (or SMAA if post is on) | SMAA/MSAA + optional TAA-free supersampling for stills |
| Post-processing | none | none | none or AA only | AO (screen-space) + restrained bloom **excluding HRI surfaces** |
| DPR | [1, 2] | cap 1 | cap 1.5 | up to 2 |

The profile is chosen at load time; switching profile reloads the scene (no hot swap during a session). Per P-4 (approved), the profile is recorded in the exported session (§5.10).

### 5.3 Placement resolver and instancing
- `src/scene/enhanced/placement.ts` (pure TypeScript, unit-tested in Node like `staticBatch.ts`): input = plan JSON + check-in configuration + kit manifest; output = per-module lists of `{ id, matrix, attributes }` (e.g. tree colour by x; desk bay number; facade bay top trim).
- Rendering: one `InstancedMesh` per module part and material, or one `BatchedMesh` per material for parts with different geometry. `BatchedMesh` is in three core; all its geometries must share index usage and attribute layout, and it uses `WEBGL_multi_draw` (one counted call) or falls back to a loop of draw calls **[code]**. Draw calls then grow with *module types*, not with element counts. Expected order of magnitude, to be measured in G.2: the 160 desk bays in a handful of calls instead of 24 merged face meshes.
- LOD: distance-based for desk bays, trees and roof modules in `Balanced` (passenger eye height, long aisles); not used in the orthographic researcher view.

### 5.4 Lighting
- **Environment:** an **own** environment map, either generated procedurally at runtime from a scene of emissive panels (three.js `RoomEnvironment`-style, no file) or baked once in Blender from the hall itself and shipped as a small HDR/EXR or KTX2 cube; never a downloaded preset (the drei `Environment` presets are fetched from a CDN at runtime **[code]**, incompatible with R15 and with licence tracking).
- **Static light:** Cycles bake of indirect light and AO into UV1 lightmaps for the roof module, trees, islands/desks and floor. Because modules are instanced, two strategies are compared in G.2: (a) per-module AO baked in object space (instancing-friendly, cheap, approximate), (b) a sector lightmap atlas for the unique surfaces (floor, roof, facade) plus per-module AO. Recommendation pending the pilot.
- **Dynamic actors:** robot and passenger avatar get a contact shadow (`Balanced`) or a bounded real-time shadow from one directional light (`Cinematic`). This addresses V-1 where it matters most (the robot "standing" in the hall) at a fraction of the cost that D-034 rejected (scene-wide shadow maps).
- **Shadow type:** three r187 has deprecated `PCFSoftShadowMap` (it warns and falls back to `PCFShadowMap`), and the R3F `shadows={true}` shortcut selects that type **[verified doc/code]**. Where real-time shadows are used, the type is set explicitly (`PCFShadowMap` or `VSMShadowMap`).
- **Tone mapping:** one policy per profile, fixed exposure. v1.0 uses ACES Filmic (R3F default; three's own default is `NoToneMapping`). r187 also offers AgX and Neutral **[code]**. The three are compared in G.3 on the HRI colours; whatever is chosen, robot screens, labels and signage remain outside tone mapping (§5.6).
- **No adaptive quality inside a session.** drei offers `PerformanceMonitor`/`AdaptiveDpr`, which lower the resolution when frames are slow **[verified doc]**. They are not used in participant sessions: the visual condition must be constant within a session.

### 5.5 Materials and textures
- Physically based metal/roughness workflow (`MeshStandardMaterial`; `MeshPhysicalMaterial` only where it is visibly needed and measured — e.g. robot shell clearcoat, glazing).
- Texture sets per material: base colour (sRGB), normal (linear), ORM (occlusion/roughness/metalness, linear), optional emissive; power-of-two sizes; KTX2 (ETC1S for colour-like maps, UASTC for normal maps) with PNG/WebP fallback decided in G.1.
- Texel density targets **[proposal]**: architecture 256 px/m (Balanced), hero props and robot 1024 px/m; tiling materials (bamboo, stone) use detail tiling plus a low-frequency variation map to avoid visible repetition.
- All textures are **own**: authored procedurally in Blender (noise, Voronoi, wood/stone node setups baked to images) or from the existing canvas generators. No photo-sourced texture (§9).

### 5.6 HRI-safe image pipeline
- v1.0 relies on `toneMapped: false` for screens, labels, strips, signs and the board **[code]**. The documented behaviour of `@react-three/postprocessing` is to set the renderer to `NoToneMapping` while the composer is mounted and to apply tone mapping as a final full-screen effect **[verified doc, master docs; re-check on install]**. That final pass would tone-map those surfaces too and change their measured contrast (block 8: button `#c23f25` with white text, 5.21 : 1). Mitigations: (1) no post-processing in `Performance`/`Balanced`; (2) in `Cinematic`, render HRI surfaces in a separate pass after tone mapping, or exclude them by layer/mask; (3) bloom by selection (only the band/grip/pennant, with a capped intensity), never on screens and text. If the library is adopted, note that `postprocessing` 6.39.6 declares `three >= 0.168 < 0.188` as peer range **[verified doc]**, which ties the three.js version.
- Signal protection is a test, not a promise: each HRI signal is compared individually with `legacy` under matched conditions, and the protection rules apply to every profile (§14.3, §14.4).

### 5.7 Loading, memory and GPU lifecycle
- Assets load through one module (`src/scene/enhanced/assets.ts`) using **three's own** `GLTFLoader` (drei's `useGLTF` wraps the three-stdlib copy of the loader, a second implementation with a slightly different extension list **[code]**) + the Meshopt decoder (`three/examples/jsm/libs/meshopt_decoder.module.js`, 29,256 B, WASM embedded inline, so no fetch **[code]**) + `KTX2Loader`, which requires `setTranscoderPath()` and `detectSupport(renderer)` before loading **[code]**, with the Basis transcoder **served locally** from a copy of `three/examples/jsm/libs/basis/` (folder ≈ 580 KB **[code]**). The drei helpers default to CDNs for Draco (`gstatic.com`) and KTX2 (`jsdelivr`) **[code]**; they are not used, or their paths are overridden. Draco (decoder folder ≈ 1.8 MB) is not proposed: Meshopt covers geometry compression with a lighter decoder.
- Lightmaps: `GLTFLoader` maps `TEXCOORD_1` to `uv1` but never assigns a `lightMap` (an `occlusionTexture` becomes `aoMap`) **[code]**. The loader module assigns baked lightmaps from the kit manifest and sets `lightMap.channel = 1` explicitly; the shader reads the channel from the texture **[code]**.
- Texture formats: `KTX2Loader` chooses the GPU format at runtime (UASTC → ASTC first; ETC1S → ETC2 first) and falls back to uncompressed RGBA when nothing is available **[code]**; Khronos' developer guide states that Apple M1 and later support BC, ETC, ASTC and PVRTC1 **[verified doc]**. The runtime choice is logged by the probe, not assumed.
- Suspense with a neutral loading state; the mission does not start until the scene reports ready (the participant never sees a half-built hall; the time is recorded as `load` in the benchmark, not in the session).
- Disposal on unmount: geometries, materials, textures and ImageBitmaps of the kit; a test switches scenarios/views ten times and checks that `renderer.info.memory` returns to its baseline (EG-8).
- WebGL context loss or a failed asset load → automatic fall back to `legacy` with a visible notice for the moderator (not for the participant). A fallback changes the visual condition mid-session, so it is logged as `system.graphics_fallback` and the attempt is flagged for the researcher (§5.10).

### 5.8 Instrumentation (read-only, as v1.0)
**Complete-frame measurement (resolves Codex F-3).** In three r187 `renderer.info` is reset at every `render()` call by default, and the documentation recommends a custom reset when a frame has several passes (`WebGLRenderer.js` L540–552, `info.autoReset`) **[code]**. The v1.0 probe reads the counters as they are (`RenderInfoProbe.tsx` L11), which is correct today (one render call per frame) but would report only the last pass once contact shadows, shadow maps or post-processing add passes.

| Item | v0.3 rule |
|---|---|
| Frame boundary | one **visual frame** = everything rendered between two presentations of the canvas: main pass, shadow passes, contact-shadow pass, post-processing passes. `renderer.info.autoReset = false`; the probe resets the counters once at the start of each frame and reads them after the last pass |
| Per-frame record | draw calls, triangles, points/lines, programs (count), number of passes; CPU time of the frame; GPU time of the frame (when available); presentation interval |
| Aggregation | per second and per run: **max, p50, p95, p99** of each per-frame quantity (calls, triangles, CPU, GPU, presentation interval); the maximum is the maximum of **frames**, not of samples |
| CPU time | `performance.now()` from the start of the R3F frame (simulation step, `useFrame` callbacks) to the return of the last render/submit call: JavaScript and command submission, not GPU execution |
| GPU time | `EXT_disjoint_timer_query_webgl2` (Chrome exposes it; Safari does not ship it **[verified doc]**): one query around all the passes of a frame, read asynchronously; frames flagged *disjoint* are discarded and counted. Where unavailable, reported as "not available", never estimated silently |
| Presentation | intervals between `requestAnimationFrame` callbacks: what the participant sees; **bounded by the display refresh (vsync), so a p50 of 16.7 ms on a 60 Hz display shows that the target refresh is met, not the capacity of the hardware** |
| Headroom | capacity is read from CPU and GPU times (and from a run with the browser's frame-rate limit disabled, flags recorded, if they are confirmed in G.1), never from the presentation interval |
| Probe cost | measured: the same run with the extended probe on and off; the difference is reported |

The probe also reports: `profile`, estimated texture and geometry bytes (from formats and sizes), the KTX2 transcode target and a `sceneReady` timestamp. It stays read-only: nothing in it can change the simulation.

### 5.9 Alternatives considered

| Alternative | Verdict | Reason |
|---|---|---|
| A · One Blender-built terminal GLB replacing `<Terminal>` | **Rejected** (also excluded by the brief) | Duplicates the geometric source, breaks plan-driven navigation consistency (D-013), every plan change needs Blender, no per-element IDs |
| B · Improve the procedural code only (materials, lights, env, AO) | Kept as the **`Performance`** route and as fallback | Cheap and safe, but primitives (V-3…V-8) cap the achievable realism |
| C · **Hybrid plan-driven kit** (this plan) | **Recommended** | Blender quality where it shows, code where data and signals live; IDs, grids and tests preserved |
| D · WebGPU renderer | Deferred (re-evaluate after G.6) | `WebGPURenderer` falls back to a WebGL2 backend, but does not support `ShaderMaterial`, `onBeforeCompile` or `EffectComposer` (post-processing goes through its own pipeline), and no official "production-ready" statement was found **[verified doc]**; R3F 9 accepts an async renderer factory, so the door stays open. The defense-laptop path stays WebGL2 |
| E · Offline path-traced renders or video only | Out of scope | The brief asks for quality inside the interactive simulator |
| F · Photogrammetry / Gaussian splats of T4 | Rejected | Needs captures of a real building (rights of Aena, T-11), not editable, not plan-driven |

### 5.10 Graphics profile in exports and Replay compatibility (P-4, approved with condition)
Condition set by Fabricio: record the profile **while preserving compatibility with Academic Edition sessions and with Replay**. What the code does today **[code]**:
- The exporter writes `schema: 'airport-hri-lab/session@0.2'` (`src/sim/mission/mission.ts` L23) and the conditions `meta.conditions.{following, collisions, control, channel}` (L81, L215).
- The replayer accepts any file whose `schema` starts with `airport-hri-lab/session@` (`src/apps/replay/ReplayApp.tsx` L27), rejects a different floor plan or scenario, compares configuration hashes, and treats the panel and robot texts as faithful only for `appVersion` `0.3.0-b8` and `0.4.0-b9` (`FAITHFUL_TEXT_VERSIONS`, `src/sim/replay/replay.ts` L44); other versions load with a warning.
- The CSV export maps fields that old files lack to `unknown` (`src/sim/export/csv.ts`).

Design (v0.3, resolves Codex F-2 as decided by Fabricio):

**(a) What is recorded — the graphics identity of the session**

| Field | Content | Purpose |
|---|---|---|
| `meta.conditions.graphics` | `legacy` · `performance` · `balanced` · `cinematic` | the visual condition, same pattern as the block 7/9 conditions; CSV column `graphics` (`unknown` for 0.1/0.2 files) |
| `meta.graphics.profileVersion` | version of the profile definition (lighting rig, tone mapping, exposure, post settings, DPR cap), e.g. `balanced@1` | two builds with the same profile name but different settings are distinguishable |
| `meta.graphics.assets` | `{ kitVersion, manifestSha256, packs: [{ id, sha256 }] }` — the asset manifest lists every runtime file with its SHA-256; `null` in `legacy` | **verifiable identifier** of the visual resources actually loaded (computed at load time from the installed files, not only declared at build time) |
| `meta.graphics.render` | `{ dpr, bufferWidth, bufferHeight, viewportCss, fov }` at session start, plus event `system.render_changed` if the window is resized | resolution and camera conditions (F-4) |
| `meta.appVersion`, `meta.build` | as today (D-030) | code identity |

Schema `airport-hri-lab/session@0.3`; `docs/DATA_DICTIONARY.md` updated (its test enforces it).

**(b) Profile locked during a session**
- The profile is chosen **before** the session starts (URL/configuration) and is **immutable for the life of the session**: no UI control, no keyboard shortcut and no researcher/operator command can change it; changing it means ending the session and starting a new one (new `sessionId`, as after a reload, D-019).
- An involuntary change (WebGL context loss, failed asset load) is not a profile change but a fault: the scene falls back to `legacy`, the event `system.graphics_fallback {from, to, reason, t}` is logged, the researcher view flags the attempt as **visual condition broken**, and `meta.conditions.graphics` keeps the starting profile.
- Applies to every session type; for `pilot` and `study` sessions the researcher view refuses to start if the selected profile's assets are missing or fail verification.

**(c) Replay**

| Case | Behaviour |
|---|---|
| File with graphics identity (0.3): profile installed, **same profile version** and **all resource hashes equal** (manifest SHA-256 and every file of the module set) | replayed with the recorded profile; visual fidelity declared `exacto` for the scene resources |
| File 0.3, same profile name but **different profile version** (other lighting rig, tone mapping, exposure, post or DPR cap) | replayed with the installed version and a warning: "the profile definition differs from the session's: the image is approximate" (fidelity `aproximado`), naming both versions |
| File 0.3, profile installed but **different asset hashes** (other kit version) | replayed with the installed assets and a warning: "visual resources differ from the session's: the scene is approximate" (fidelity `aproximado`), listing the files that differ |
| File 0.3, profile **not installed** | replayed with `legacy` and a warning that the original visual conditions cannot be reproduced |
| File 0.3 with `system.graphics_fallback` | the visual condition at any instant *t* is a pure function of the events up to *t* (the replayer already folds events this way, D-034): before the fallback event the recorded profile, from it onwards `legacy`. **Seeking forward** past the event switches to `legacy`; **seeking backward** before it restores the recorded profile; the switch is recomputed on every seek and play step, never remembered from the previous position. The interval is marked on the timeline and the panel names the condition shown |
| Academic file (0.1/0.2, no graphics identity) | unchanged acceptance and hash checks (plan, scenario and check-in data do not change); replayed with `legacy`, note "graphics not recorded: shown with the Academic Edition scene" |
| Resolution/DPR different from the recorded one | warning only (Replay runs in the researcher's window) |

Tests cover every row, including seeks across a fallback in both directions and a mismatching profile version. These cases follow the existing pattern of the replayer, which already compares configuration hashes (`replay.ts` L74–92) and declares per-item fidelity and notes (D-034, `replay.ts` L116–124).

**(d) Compatibility with the Academic Edition**

| Item | Rule |
|---|---|
| Faithful texts | Enhanced `appVersion`s are added to `FAITHFUL_TEXT_VERSIONS` **only if** a test proves that the text code is unchanged (state catalogue test plus a byte comparison of the text sources) |
| Academic Replay (frozen tag) reading Enhanced files | by reading the code, accepted (schema prefix), the extra fields ignored and the texts flagged as not faithful because the version is not in its list. **To be proven** by a cross-version test that builds the tag in a separate worktree and loads Enhanced samples. The frozen replayer is not modified |
| Behavioural identity | golden test: the same scripted inputs produce identical events and poses in v1.0 and Enhanced, except the declared `meta` fields (determinism, F1-12) |

This requires small changes in `src/sim` (export metadata, schema constant, CSV column, Replay compatibility and the visual-fidelity notes), so EG-1 is reworded (§11).

### 5.11 Geometric validation: visual geometry, functional envelopes and collisions (resolves Codex F-1)
Three layers are kept separate:

| Layer | What it is | Source | Who uses it |
|---|---|---|---|
| **Visual geometry** | everything drawn (kit instances, procedural parts, signs, actors) | kit GLBs + code | the renderer only |
| **Functional envelope** | the part of an element that could physically stop or touch an actor: its geometry inside the **collision band**, projected on the floor | derived from the visual geometry per category (below) | the validation tests |
| **Collisions / navigation** | blocked plan elements and configuration obstacles, rasterised into the 0.25 m grid and inflated by the robot footprint | plan JSON + check-in configuration (**unchanged**) | the simulation |

**Collision band:** 0 – 2.00 m above the floor — SIMULATION ASSUMPTION to record in `DECISIONS.md` (tallest actor: Compañero's pennant top at 1.95 m, B_DIMENSIONS; passenger avatar up to 1.75 m; 0.05 m margin).

Why the v0.2 criterion failed (verified): the tree arms reach ±3.6 m from a 0.6 m plan circle (`Terminal.tsx` L92–93) and the roof, signs and board cover walkable cells by design; even v1.0 desk fronts protrude 0.14 m from the island face (`checkin.ts` L81/L85, `Checkin.tsx` L23) and the gantry posts stand at 0.30 m from it. A single "inside the plan element ±0.02 m" rule rejects correct architecture.

**Rules by category** (tolerances are proposals, confirmed by measuring v1.0 in G.1):

| Cat. | Elements | Rule | Tolerance / limit | Justification |
|---|---|---|---|---|
| A · floor-standing solids | island bodies and spines, desk fronts, tops and gantry posts, kiosks, stanchions and belts, tree bases and trunks, info desk, walls and cut partitions, glazing and mullions, void balustrades | the functional envelope (geometry within 0–2.00 m, projected) must lie inside the element's **reference envelope** = plan or configuration footprint grown by the **baseline overhang of that element type in v1.0** (e.g. desk fronts 0.14 m, gantry posts ≈ 0.34 m from the face line; measured, not assumed, in G.1) | + 0.02 m beyond the reference envelope | what can be bumped into must not exceed what v1.0 already showed next to the same blocked cells; navigation unchanged |
| B · overhead architecture | roof modules, skylights, ribs, light strips, tree node and arms | may project over walkable cells; no part below 2.00 m except the trunk (category A); roof surface vs `roofY(x)`; arms clipped at the sector edge (T4-OBS-1) | roof ±0.02 m; module seams ≤ 0.005 m | above every actor; does not affect navigation |
| C · suspended signage | island and counter signs, block signs, departures board, their rods | may project over walkable cells; lowest edge **not lower** than in v1.0 (board 2.50 m, block-sign frame 3.56 m); hangers rise from the sign | 0 m below the v1.0 value | above every actor; content also checked as HRI/wayfinding signal (§14.3) |
| D · floor marks | wait-zone rings and labels, floor details, robot arrival arc | height ≤ 0.02 m; not collision; positions as v1.0 (arc moved only under P-8) | ±0.01 m in plan | marks, not obstacles |
| E · actors | Compañero, passenger avatar | robot: every vertex except the arc within the 0.275 m footprint, on y = 0 (existing test); avatar on the floor (T4-OBS-4), inside the passenger collision radius 0.25 m (D-018) | as the v1.0 tests | the simulation's footprints |
| F · exterior context | sky, ground, anything beyond the glazing | entirely outside the sector polygon | — | not walkable |

**Exceptions:** any instance that does not satisfy its category rule must be listed in the kit manifest (`category`, `exception`, `reason`, `approvedBy`) and in the phase report. An exception can never change the grid, the plan or the configuration.

**Automated checks (Node, unit tests):** category A rasterised at 0.05 m within the band against the reference envelopes; minimum heights for B and C; heights and positions for D; the existing actor tests for E; polygon test for F; and the M-18 check in both directions (every blocked element has visual geometry; every category A instance belongs to a blocked element).

---

## 6. Production pipeline Blender → three.js

### 6.1 Flow

```mermaid
flowchart LR
  subgraph Author["Authoring (own work)"]
    B1[".blend module sources<br/>assets/enhanced/blender/*.blend"]
    B2["parameters exported from code<br/>(roof wave, desk pitch, envelope)"]
  end
  subgraph Build["Build (scripted, headless)"]
    X1["blender -b --factory-startup -P export_kit.py<br/>pinned Blender"]
    X2["Cycles bake (AO / lightmaps, UV1)"]
    X3["glTF-Transform<br/>dedup · prune · weld · quantize · meshopt · KTX2"]
  end
  subgraph Gate["Validation gate"]
    V1["Khronos glTF-Validator: 0 errors, 0 warnings"]
    V2["kit checks: names, pivots, dimensions vs plan/envelope, budgets, no lights/cameras"]
    V3["determinism: geometric hash stable"]
  end
  subgraph Run["Runtime"]
    R1["public/enhanced/*.glb + manifest.json"]
    R2["assets.ts loader (local decoders)"]
    R3["placement resolver + instancing/LOD"]
  end
  B2 --> B1
  B1 --> X1 --> X3
  B1 --> X2 --> X3
  X3 --> V1 --> V2 --> V3 --> R1 --> R2 --> R3
```

### 6.2 Conventions (each becomes a check in the gate)

| Topic | Convention |
|---|---|
| Units | Metric, `scale_length` 1.0, 1 Blender unit = 1 m (as the existing `.blend` files). The glTF exporter ignores the scene unit scale (Khronos glTF-Blender-IO issue #365, open) **[verified doc]**, so a scale other than 1.0 is a gate failure. |
| Axes | Blender Z-up authoring; export with +Y up. glTF (x, y, z) ↔ Blender (x, −z, y), as already used by `tools/docs/*/blender.ts`. Terminal: x = plan x (east), z = plan y (south). Robot: +Z forward. |
| Origin and pivots | Every module at the world origin with a documented pivot: floor-contact centre for trees, kiosks, stanchions and the robot; face-line/floor for desk bays (so a bay aligns to a desk position of the configuration); west edge/floor for facade bays; x = start of period, y = 0 for roof bays. Pivots are recorded in the kit manifest and asserted. |
| Transforms | Applied rotation and scale before export; no negative or non-uniform scale on exported nodes. |
| Naming | `<module>__<part>[__LOD<n>]`, ASCII, lower-case module, e.g. `ytree__trunk__LOD0`, `deskbay__front`. Materials `M_<name>` (`M_bamboo`, `M_steel_tree`, `M_concrete_base`, `M_glass_facade`, `M_stone_floor`, `M_desk_laminate`, `M_robot_shell`…). Unnamed nodes or materials fail the gate. |
| Semantic IDs | Generic modules carry **no** plan IDs; instance IDs come from the plan at runtime (group `name` = plan ID). Site-specific assets carry `extras.semanticId` and `extras.sourceElement`; the robot carries `extras.contract = "ConceptB-Companero/v1"`. |
| Materials | Principled BSDF limited to what glTF maps (base colour, metallic, roughness, normal, emission + strength, alpha, and, only if approved per material, transmission/clearcoat). Unlit surfaces are not authored in Blender: HRI surfaces are created in code. |
| UV | UV0 for material textures (texel density §5.5); UV1 for baked maps, non-overlapping, with padding; both checked for presence and bounds. The exporter writes UV layers as `TEXCOORD_0…n` **in layer order** **[verified doc]**, so the material UV map must be the first layer and the lightmap UV the second. |
| Textures | Own, power of two, ≤ profile maximum, colour space declared; KTX2 (ETC1S/UASTC) with a fallback set; total per profile in §8. |
| Export | `bpy.ops.export_scene.gltf` with every relevant parameter written explicitly in the script, because several defaults are not what the kit needs (checked on the exporter of Blender 5.3.0, add-on 5.3.43; to re-check on 5.3.1 in G.1) **[verified doc]**: `export_format='GLB'`, `export_yup=True` (default), `export_apply=True` (default `False`), `export_extras=True` (default `False`; needed for `extras`), `export_texcoords=True`, `export_cameras=False`, `export_lights=False`, `export_draco_mesh_compression_enable=False` and `export_meshopt_compression_enable=False` (compression happens in glTF-Transform), selection limited to the module collection. |
| Compression | Meshopt (`EXT_meshopt_compression`) + quantisation (`KHR_mesh_quantization`); KTX2 (`KHR_texture_basisu`). Draco only if Meshopt is insufficient (heavier decoder). glTF-Transform's `optimize` defaults would damage the kit **[verified doc]**: it prunes any `TEXCOORD_n` not referenced by a material texture (the lightmap UV1 would be deleted), flattens and joins nodes (names lost), simplifies meshes and builds palettes. The build therefore runs explicit steps or `optimize` with `--prune-attributes false`, `--flatten false`, `--join-named false`, `--simplify false`, `--palette false`. |
| Instancing and LOD | Instancing at runtime (resolver). LOD levels as separate meshes in the same GLB (`__LOD1`), selected by distance in code. `EXT_mesh_gpu_instancing` not required. |
| Visual vs collision | No collision meshes in the kit; navigation stays in the grid. Footprint test (EG-5). |
| GPU lifecycle | Loader registry with reference counting; dispose on last release; memory test (EG-8). |
| Validation | glTF-Validator, kit checks, dimensional checks against the plan, the configuration and `B_DIMENSIONS`/ROB-001, budget checks, geometric hash. |

### 6.3 Automation and feasibility
- **Blender:** 5.3.1 is installed (Homebrew cask, `/Applications/Blender.app`, also used by the documentation tools). Headless execution is proven in this repository: `tools/docs/robot/blender.ts` and `tools/docs/t4/blender.ts` run `Blender -b --factory-startup -P build_*.py -- <config.json>` and check a `BLEND_DONE` marker; Cycles runs on CPU because Metal hung in headless mode (`docs/technical/TOOLS.md`). The Enhanced scripts reuse that wrapper pattern.
- **TypeScript side:** `tools/enhanced/build-assets.ts` (Node ≥ 23, as the other tools) orchestrates Blender export and bake, glTF-Transform (through its Node API), the validator and the manifest. One command rebuilds all runtime assets.
- **Missing tools (P-2: proposal with pinned versions, licences and sizes in §6.5; installation needs G.1 authorisation):** glTF-Transform 4.5.1 (CLI or `@gltf-transform/core|extensions|functions`), `gltf-validator` (used by glTF-Transform's `validate`), and **KTX-Software ≥ 4.4.0**: glTF-Transform's `etc1s`/`uastc` commands call the external `ktx` binary and fail without it **[verified doc]**. Its `resize`/`webp` commands depend on `sharp` (native module). None of these tools is installed today (`gltf-transform`, `toktx` and `ktx` are not on the PATH). Sizes are measured before installation; disk impact is reported (§8.4).
- **Bake cost reference:** the documentation phase measured ≈ 340 s of Cycles CPU time for the robot `.blend`, its silhouettes and 5 renders on this M2 (`docs/technical/TOOLS.md`). Lightmap bakes are budgeted per module and timed in G.2.
- **Determinism:** as in the documentation phases, outputs are classed **geometric** (byte-identical on regeneration: GLB without textures, kit manifest) or **visual** (baked maps, KTX2, renders: hashed, not expected byte-identical). Blender PNG metadata is normalised as in F.3.

### 6.4 Repository layout **[proposal]**

```
assets/enhanced/blender/        .blend sources (own work) — storage per P-7
assets/enhanced/kit.json        kit manifest: modules, pivots, nominal dimensions, LODs, budgets
tools/enhanced/                 build-assets.ts, blender/*.py, checks/*.ts
public/enhanced/models/         optimised runtime GLB (+ KTX2) with content hashes
src/scene/enhanced/             assets.ts, placement.ts, profiles.ts, lighting.tsx, kit components
tests/unit/enhanced/            placement, footprint, manifest, disposal
docs/enhanced/                  plan, phase reports, Enhanced sheets and renders
```
`src/data/**` is not touched. `src/sim/**` changes only where P-4 requires it (export metadata, schema constant, CSV column, Replay compatibility; §5.10, EG-1).

### 6.5 Proposed toolchain (P-2: strictly necessary tools, pinned) **[proposal]**
Versions, licences and sizes read on 2026-12-16 from npm metadata (`npm view`), the GitHub release of KTX-Software and blender.org; nothing was installed. "Unpacked" is the size of the package itself; the exact installed footprint is measured at installation in G.1 and reported.

| Tool | Pinned version | Purpose | Licence | Storage | Kind | Needed from |
|---|---|---|---|---|---|---|
| Blender | 5.3.1 (already installed, Homebrew cask) | authoring, scripted export, Cycles bakes | Blender: GNU GPL (binaries distributed under GPL-3.0-or-later); "What you create with Blender is your sole property … including the .blend files" (blender.org/about/license) | 0 new | system | G.1 |
| `@gltf-transform/core` | 4.5.1 | read/write glTF in Node | MIT | 1,842,648 B (+ `property-graph` 4.1.0, 63,081 B) | devDependency | G.1 |
| `@gltf-transform/extensions` | 4.5.1 | Meshopt, quantisation, Basis/KTX2, materials extensions | MIT | 2,062,201 B (+ `ktx-parse` 1.1.0, 507,410 B) | devDependency | G.1 |
| `@gltf-transform/functions` | 4.5.1 | dedup, prune, weld, quantize, meshopt, texture steps | MIT | 1,980,246 B; **pulls `ndarray-pixels` 5.2.0 → `sharp` ^0.35** (0.35.6: 970,058 B, Apache-2.0) → `@img/sharp-darwin-arm64` 0.35.6 (292,247 B, Apache-2.0) and `@img/sharp-libvips-darwin-arm64` 1.3.5 (**18,393,550 B, LGPL-3.0-or-later**) | devDependency | G.1 |
| `meshoptimizer` | 1.2.0 (the range `~1.2.0` that glTF-Transform 4.5.1's own CLI declares; latest is 1.3.0) | Meshopt encoder passed to glTF-Transform | MIT | ≈ 0.3 MB (1.3.0: 313,134 B) | devDependency | G.1 |
| `gltf-validator` | 2.0.0-dev.3.10 | Khronos glTF validation (0 errors / 0 warnings gate) | Apache-2.0 | 383,347 B | devDependency | G.1 |
| KTX-Software (`ktx`) | 4.4.2 (latest release, 2025-10-04) | KTX2/Basis texture encoding called by glTF-Transform | Apache-2.0 for files unique to the project; incorporated material under other open-source licences listed in `LICENSES/` (REUSE) | `KTX-Software-4.4.2-Darwin-arm64.pkg`, 6,785,364 B; installed size to measure | system (official package; no Homebrew formula found under that name) | G.2 (first compressed textures) |

- **Estimated footprint** of the npm packages listed: ≈ 26.8 MB unpacked before small transitive packages (`ndarray*`), dominated by libvips (18.4 MB). Within the 3 GiB cap of §8.4.
- `sharp`/libvips are **development tools only**: they live in the ignored `node_modules/`, are never bundled into the app or committed, so the project does not redistribute them.
- **Not proposed:** `@gltf-transform/cli` (adds `draco3dgltf`, `listr2`, prompts and others; the API covers our needs), Draco encoder/decoder, `gltfpack`, any post-processing library (decided in G.3 only if `Cinematic` needs it).
- **Runtime:** no new dependency. The Basis transcoder (Apache-2.0) and the Meshopt decoder (MIT) come from the installed `three` 0.187.0 and are served locally with their licence notices.
- **Image metrics** for the HRI suite and parity: own code reusing `tools/docs/lib/png.ts` and `compare.ts`; no new dependency.
- **Licence of published Blender scripts (P-11, see §9.3).** blender.org states: "Blender's Python API is an integral part of the software … The GNU GPL license therefore requires that such scripts (if published) are being shared under a GPL compliant license." The public repository already contains four scripts that import `bpy` (`tools/blender/robot_procedural.py`, `tools/docs/blender/build_robot_blend.py`, `build_t4_blend.py`, `inspect_blend.py`) under the all-rights-reserved `LICENSE`, and the Enhanced pipeline would add more. This is Blender's stated position, not a legal assessment by this plan. **Direction approved by Fabricio (2026-12-16): GPL-3.0-or-later for these scripts; check, affected items and PR in §9.3.**

---

## 7. Architecture and robot: observations, improvements and HRI impact

### 7.1 Preserved without change (brief §5)
Functional dimensions and coordinates (plan v2, hash recorded in sessions); navigation grids and A* routes (A 35.87 m, B 35.95 m, D-022); destinations and wait zones; collisions and footprints (robot radius 0.275 m + clearance 0.15 m); robot states and the mission → look mapping (D-025); passenger kinematics and eye height; event log and export; HTML interfaces (kiosk panel, board, notice, researcher, operator, replay).

### 7.2 T4 observations
**P-8 (approved with condition):** the documented fixes are applied **only in the Enhanced profiles**; `legacy` keeps the v1.0 geometry, defects included, because it is the parity reference. Fixes that affect HRI or wayfinding signals are treated as **perceptual changes**: each one gets an entry in `docs/enhanced/PERCEPTUAL_CHANGES.md` (what changes, which profiles, before/after images at the fixed stations, the measurements of §14.3, the decision that approved it, and the note that sessions recorded before and after are a different visual condition).

| ID | Proposal | Effect on navigation/data | Effect on HRI perception |
|---|---|---|---|
| T4-OBS-1 | The two end trees use a variant with arms clipped at the sector edge (or the sector boundary hides them); the plan circles of PY-1/PY-5 do not move | none | none (only visible in exterior overviews) |
| T4-OBS-2 | Facade bays are generated per bay with the top edge following `roofY(x)` minus a constant reveal; no gaps or overlaps with the roof | none | minor (facade silhouette); not a signal |
| T4-OBS-3 | Separate the textured faces from the frame (±0.021 m) or thin the frame | none | **Yes — perceptual change (P-8):** a redundant wayfinding cue appears (the block range readable from the aisle); it changes the information available in the check-in task. Enhanced only, documented in `PERCEPTUAL_CHANGES.md` |
| T4-OBS-4 | New neutral avatar standing on the floor (or capsule centred at 0.77 m) | none | none for the participant (first-person view); visible in observation, researcher and replay views |

### 7.3 Compañero

| ID | Proposal | HRI effect |
|---|---|---|
| OBS-1 | Mast starts on the shell surface with a collar; overall height 1950 mm unchanged | negligible (detail) |
| OBS-2 | Rotate the arrival arc to the front (θ start 1.15π) | **Yes — perceptual change (P-8):** the floor signal moves from behind to in front of the robot; affects RD-3 and every "waiting"/"arrived" image. Enhanced only, documented in `PERCEPTUAL_CHANGES.md` |
| OBS-3 | Fix the comment | none |

Invariants for the Enhanced robot (checked by tests):
- Envelope 480 × 450 × 1950 mm (without arc); every vertex within the 0.275 m footprint; stands on y = 0.
- Part names and roles: `plinth`, `body`, `band`, `bezel`, `frontScreen`, `helpGrip`, `helpLabel`, `rearDisplay`, `pole`, `flag` (`flagBack`, `flagFront`), `arrivalArc`; root `ConceptB-Companero`; `userData.look`, `userData.flag`, `userData.helpLabelText`, screen `userData.screen`.
- Signal geometry positions: screen centre 1030 mm, grip 860 mm, band 655–705 mm, rear screen 1000 mm, pennant top 1950 mm (B_DIMENSIONS, ROB-001).
- Colours and intensities per state as in `conceptB.ts` and ROB-007, measured on screen after rendering (§14.3).
- Robot cost: the v1.0 test limit (≤ 20 draw calls, < 20 000 triangles) is kept for `Performance`; a separate limit for `Balanced`/`Cinematic` is proposed in §8.2.

### 7.4 Register of changes that may alter the perception of HRI signals

| # | Change | Signal affected | Evidence required before acceptance | Default |
|---|---|---|---|---|
| H-1 | Tone mapping / exposure change | all emissive signals, signage | colour and contrast measurements per state (§14.3) | fixed per profile |
| H-2 | Post-processing (any) | screens, labels, strips, board | proof that HRI surfaces are excluded; pixel checks | off in Performance/Balanced |
| H-3 | Bloom | band, grip, pennant | state colour separation, no halo over text | Cinematic only, selective |
| H-4 | Environment reflections on screens/bezel | front and rear screens | contrast at 0.75 m and 4 m | no reflection on content area |
| H-5 | Screen texture resolution | robot screens, label, pennant | **P-9** | unchanged (512 × 352) |
| H-6 | Shell shape and finish | robot silhouette and size | front, side and top silhouette masks vs the v1.0 masks of VAL-ROB-001 (proposed tolerance ±5 mm per edge) | same envelope |
| H-7 | OBS-2 arc to the front | floor mark | perceptual-change entry with before/after at CS-3/CS-4 (P-8 approved) | Enhanced profiles only; `legacy` unchanged |
| H-8 | T4-OBS-3 sign faces visible | block identification from the aisle | perceptual-change entry with glyph size and contrast at CS-2 (P-8 approved) | Enhanced profiles only; `legacy` unchanged |
| H-9 | Environment textures and contrast | robot vs background figure–ground; signage legibility | luminance contrast robot/background and glyph size at fixed stations ≥ legacy | — |
| H-10 | Contact/real shadows under the robot | perceived grounding and distance | record; no acceptance threshold | Balanced+ |
| H-11 | Frame rate / input latency | responsiveness of guidance and following | p95 per profile (§8) | — |
| H-12 | Camera FOV, eye height, chase camera | everything the participant sees | none: **not changed** | v1.0 values |
| H-13 | Render resolution: DPR caps of the profiles (Performance 1, Balanced 1.5) | sharpness of all text, screens and signals on high-DPR displays | delivered-resolution captures vs `legacy` and per-profile legibility minima (§14.4) | documented perceptual change in every capped profile |

Every row from H-1 to H-13 (except H-12, which never changes) that is actually changed in a profile gets an entry in `docs/enhanced/PERCEPTUAL_CHANGES.md` (P-8), not only H-7 and H-8.

**Data comparability.** Sessions recorded with Enhanced profiles are a different visual condition from the Academic Edition. They must not be pooled with Academic Edition sessions without the condition being recorded (P-4, `meta.conditions.graphics`) and analysed. This is a methodological point for the research team, flagged here, not decided here.

---

## 8. Performance and resources

### 8.1 Reference (Academic Edition on the M2)
§2.10. Two facts drive the budgets: (1) in the readings that exist, v1.0 uses a small fraction of the M-7 budget (at most 49 calls of 60 and 39,740 of 150,000 triangles **in the last-frame readings**; the per-run maximum was never sampled, so G.1 samples every second); (2) vsync hides the real headroom, so G.1 must first measure GPU time or unlocked frame time on v1.0 before any budget is frozen.

### 8.2 Proposed budgets per profile **[proposal — calibrated in G.1/G.2, then frozen by decision]**
Reference machine and view: MacBook Air M2, 8 GB (Mac14,15), macOS 26.5, Chrome (version recorded), passenger window plus researcher window as in v1.0, check-in scenario (the heavier one).

| Metric | Performance | Balanced | Cinematic |
|---|---|---|---|
| Presentation interval p95 (all frames), 1920 × 1080 @ DPR 1 | ≤ 17.7 ms (no regression vs v1.0 beyond noise) | ≤ 25 ms | ≤ 33 ms |
| Presentation interval p95, native @ DPR cap | ≤ 17.7 ms (DPR 1) | ≤ 33 ms (DPR 1.5) | informative (DPR 2) |
| Mean FPS, 1080 @ DPR 1 | ≥ 59 | ≥ 45 | ≥ 30 |
| Frames > 50 ms | ≤ 0.1 % | ≤ 0.5 % | ≤ 1 % |
| GPU time per complete frame, p95 (if measurable), 1080 @ DPR 1 | ≤ 8 ms | ≤ 14 ms | ≤ 28 ms |
| CPU time per complete frame, p95, 1080 @ DPR 1 | ≤ 6 ms | ≤ 8 ms | ≤ 10 ms |
| Draw calls per complete frame, passenger, **maximum over all frames** (all passes) | ≤ 60 (M-7) | ≤ 150 | ≤ 300 |
| Draw calls, researcher view | ≤ 60 (M-7) | ≤ 60 | ≤ 100 |
| Triangles per complete frame, **maximum over all frames** (all passes) | ≤ 150 k (M-7) | ≤ 600 k | ≤ 1.5 M |
| Shader programs | ≤ 20 | ≤ 30 | ≤ 45 |
| Estimated GPU texture memory | ≤ 48 MB | ≤ 192 MB | ≤ 384 MB |
| Estimated GPU geometry memory | ≤ 16 MB | ≤ 64 MB | ≤ 128 MB |
| JS heap (passenger, end of run) | ≤ 90 MB | ≤ 130 MB | ≤ 200 MB |
| Runtime asset transfer (compressed) | ≤ 5 MB over v1.0 | ≤ 40 MB | ≤ 120 MB |
| Scene ready, warm cache (local preview) | ≤ 3 s | ≤ 6 s | ≤ 12 s |
| Scene ready, cold cache | ≤ 5 s | ≤ 10 s | ≤ 20 s |
| Robot alone | ≤ 20 calls, < 20 k tris (v1.0 test) | ≤ 24 calls, < 60 k tris | ≤ 30 calls, < 150 k tris |

Rationale: `Performance` must be indistinguishable from v1.0 in smoothness on the defense laptop; `Balanced` keeps M-9's 33 ms threshold at native resolution with margin at 1080p; `Cinematic` keeps 30 fps for recorded walkthroughs. The 8 GB of unified memory (shared by CPU, GPU, Chrome and macOS) is why texture budgets are capped well below the theoretical maximum. The CPU and GPU limits are proposals to be calibrated against the CPU and GPU times of v1.0 measured in G.1 (never measured so far).

### 8.3 Measurement protocol (equivalent conditions, reproducible routes)
1. **Same build and machine state:** production build served by `vite preview`; mains power; `caffeinate`; Low Power Mode off; no other heavy application; load average recorded before and after each run and stored in the JSON (v1.0 did not store it; the F.3 report records E2E timing failures at load averages of 9–58, and runs at ≈ 5 that passed). Proposed rest condition: load average < 6 at the start. Display refresh and Chrome version recorded.
2. **Routes:**
   - **R-A (existing):** the 120 s scripted mission of `tools/bench/defense-rehearsal.ts` (A/B → Mostrador A; check-in → ZM 2041), unchanged, both windows.
   - **R-B (new):** a 60 s fixed camera path at eye height along the AC-2 aisle to block 796–799 and back, driven by timestamps (not by input), for frame-time stability under LOD and texture streaming.
   - **R-C (new):** fixed camera stations (§13.5) held 10 s each, for per-view cost and for the image set used by the quality review and the signal-invariance suite.
3. **Configurations:** 1920 × 1080 @ DPR 1 and native @ profile DPR cap; each profile and `legacy`; **3 runs** each (v1.0 used 2); median and range reported.
4. **Headroom:** capacity is read from the CPU and GPU times of complete frames (§5.8), never from the presentation interval, which vsync bounds at the display refresh; optionally one extra run per configuration with the browser frame-rate limit disabled (flags confirmed in G.1 and recorded).
5. **Metrics recorded per run (complete frames, §5.8):** for presentation interval, CPU time, GPU time, draw calls and triangles — **max, p50, p95, p99** over all frames, plus > 33 ms and > 50 ms counts for the presentation interval; per-second aggregates of the same quantities (so the peak frame is kept); programs, estimated texture/geometry bytes, JS heap (sampled), load timings (navigation → first frame → scene ready), transferred bytes (Resource Timing), GPU time if available.
6. **Output:** `bench/results/<date>-enhanced-<profile>-<scenario>.json` with the same `machine` and `verification` blocks as v1.0 plus `profile`, `loadAvg`, `route`.

### 8.4 Disk and memory budget for production
- Free space on 2026-12-16: **11 GiB** on the data volume (95 % used). Proposed working-set cap for the whole of phase G: **≤ 3 GiB** (Blender caches and bakes ≤ 1 GiB, new npm dev dependencies measured before install, test artefacts cleaned per run).
- No HDRI packs, texture libraries or model libraries are downloaded. Nothing outside the repository and the scratch area is deleted; no personal cache is cleared without authorisation.
- Blender bakes run with the simulator and Chrome closed (8 GB RAM).

---

## 9. External resources and licences

### 9.1 Policy proposed for the Enhanced Edition (P-5)
**Own material only for Enhanced v1.0**: geometry modelled by the project, textures authored procedurally (Blender node setups baked to images, or the existing canvas generators), environment generated from the project's own scene. This keeps the public, all-rights-reserved repository free of third-party licence obligations and matches D-015.

### 9.2 If an exception is ever needed
Only CC0 sources, fetched by a script with pinned URL and SHA-256 into an ignored folder, recorded in `assets/MANIFEST.md` before use, and never committed. None is proposed for G.1–G.2. Licence facts were read on the official pages on 2026-12-16 **[verified doc]**:

| Source (register ID) | Author / provider | Licence | Modify | Redistribute | Attribution | Status in this plan |
|---|---|---|---|---|---|---|
| Poly Haven (A-03): HDRIs, textures, models | Poly Haven contributors | CC0 (site logos, renders and texts are **not** CC0) | yes | yes | not required | not used |
| ambientCG: PBR materials | ambientCG | CC0 1.0 Universal | yes | yes, also raw files inside a project | not required | not used |
| Kenney (A-01): low-poly kits | Kenney | CC0 (the Kenney logo may not be used on its own) | yes | yes | not required | not used (style, scope) |
| Quaternius (A-02): packs | Quaternius | **per pack**: the licence page shows the "QAL v1.0" (no redistribution *as assets*, even modified), the FAQ says "CC0 or QAL" | yes | **not as assets** under QAL | not required | **excluded** (a public repository redistributes files) |
| three.js example HDRIs (`examples/textures/…`) | various | only `venice_sunset_1k.hdr` is credited (CC0, Poly Haven); the others state no licence | — | — | — | **never used** |
| Sketchfab (A-04) | various | mixed (CC-BY, SA, NC, "Standard") | — | — | in-app for CC-BY | excluded |
| Basis Universal transcoder (`basis_transcoder.js/.wasm`) | Binomial LLC | Apache-2.0 (ship LICENSE and NOTICE) | — | yes, with notices | notice file | **used** (copied from the installed `three` package) |
| Meshopt decoder (`meshopt_decoder.module.js`) | Arseny Kapoulkine (meshoptimizer) | MIT | — | yes, with notice | licence notice | **used** (bundled from `three`) |
| Draco decoder | Google | Apache-2.0 | — | yes, with notices | notice file | not proposed |

The decoders are third-party code shipped inside the build: they get a row in `assets/MANIFEST.md` (or a `THIRD_PARTY_NOTICES` file) with their licence texts, distinct from the project's all-rights-reserved licence.

Always excluded: photographs of T4 or of the Incheon robot (T-10, T-11, T-22, S-01 attachments), Aena or airline graphics, textures traced from photographs, AI-generated images presented as captures.

### 9.3 Licensing of the project's own material (P-11, direction approved 2026-12-16)
**Direction (Fabricio):** a split licence — **GPL-3.0-or-later** for the published scripts that use the `bpy` API, after checking compatibility and authorship; **all rights reserved** for every other original contribution (the simulator, its algorithms, the 3D models, Compañero, the documentation); third-party licences respected.

**Reason:** blender.org states that Blender's Python API is an integral part of the software and that scripts using it, if published, must be shared under a GPL-compliant licence; the same page states that what is created with Blender (images, `.blend` and other data files) is the property of its author (Appendix C).

**Check done on 2026-12-16** (report `docs/phases/DOCS_BPY_LICENSE_REPORT.md` in the PR):

| Script | First published commit | Tags that contain it | Third-party code |
|---|---|---|---|
| `tools/blender/robot_procedural.py` | `831048e` (phase 0) | `final-2026-12-11`, `defense-rehearsal-2026-12-03`, `docs-t4-models-c1`, `academic-edition-v1.0` | none found |
| `tools/docs/blender/build_robot_blend.py` | `2899348` (phase B) | `docs-t4-models-c1`, `academic-edition-v1.0` | none found |
| `tools/docs/blender/build_t4_blend.py` | `08944ef` (phase C) | `docs-t4-models-c1`, `academic-edition-v1.0` | none found |
| `tools/docs/blender/inspect_blend.py` | `f8deb33` (phase F.2) | `academic-edition-v1.0` | none found |

- **Authorship:** every commit made with Fabricio's git identity, with an AI co-author trailer; the project's citation data names Fabricio as sole human author (AI tools are not authors).
- **Compatibility:** only `bpy`, `mathutils` and the Python standard library are imported; nothing incompatible with GPL-3.0-or-later.
- **Affected dependencies:** none changes licence. The TypeScript launchers (`tools/docs/robot/blender.ts`, `tools/docs/t4/blender.ts`, `tools/docs/validation/blender-inspect.ts`) run Blender as a separate process and do not import `bpy`; the outputs (`.blend`, renders, silhouettes, measurement JSON, the `docs-t4-models-c1` assets) stay all rights reserved; the manifest cites the scripts by path and commit and stays valid because the scripts are not edited.
- **Earlier versions:** tags are not moved and history is not rewritten; section 8 of `LICENSE` states that the grant applies to every published version of the four files (commits, branches, tags and GitHub-generated source archives), effective on merge.

**Implementation:** separate documentation **PR #25** (`docs/bpy-scripts-license`), **merged on 2026-12-16 with a merge commit at `f6c7a3d`** after checking that its diff was the reviewed one (head `527a8a1`): `LICENSE` section 8 and Spanish summary, `LICENSES/GPL-3.0-or-later.txt` (unmodified GPL v3 text from gnu.org), README (EN/ES) and `CITATION.cff` message; the four scripts are not edited. All documentation checks passed (invariants, references 0 broken, README 25/25, previews, translation 74/74, CITATION regression, architecture 188/188, GitHub presentation OK, manifest 0 discrepancies, typecheck). Post-merge on `main`: invariants OK, manifest 0 discrepancies, GitHub presentation OK; tags, releases and rulesets unchanged.

**For the Enhanced Edition:** every new published script that imports `bpy` (export, bake, kit checks run inside Blender) is added to the list of `LICENSE` section 8 in the same pull request that publishes it; the TypeScript tools, the kit, the GLB/KTX2 outputs, the `.blend` sources and Compañero stay all rights reserved.

---

## 10. Roadmap G.0–G.7

```mermaid
flowchart LR
  G0["G.0<br/>Master Plan<br/>(read-only)"] -->|"approval"| G1["G.1<br/>Branch, baseline,<br/>toolchain, profiles skeleton"]
  G1 -->|"gate: legacy parity"| G2["G.2<br/>Pilot section"]
  G2 -->|"go / no-go"| G3["G.3<br/>Light, materials,<br/>profiles, HRI suite"]
  G3 --> G4["G.4<br/>Terminal-wide kit<br/>T4-OBS fixes"]
  G3 --> G5["G.5<br/>Compañero Enhanced"]
  G4 --> G6["G.6<br/>Validation and<br/>hardening"]
  G5 --> G6
  G6 -->|"audit"| G7["G.7<br/>Publication"]
```
G.4 and G.5 may run in sequence or overlap; each still closes with its own report and review.

| Phase | Objective | Main deliverables | Exit gate |
|---|---|---|---|
| **G.0** | Plan and audit | this document, one Codex read-only review, PR #25 (P-11) | **closed 2026-12-16**: plan approved, eleven decisions definitive, PR #25 merged, integration branch created |
| **G.1** | Foundation | branch `enhanced/photorealistic-simulation` from `af7d6d0`; equivalence run (typecheck, unit, E2E on a worktree, bench v1.0 with the extended protocol, headroom run); approved dependencies; `?gfx=` skeleton with `legacy` = v1.0; kit manifest schema; "hello module" end to end (Blender → GLB → gate → loader → dispose) | `legacy` passes 252 unit + 122 E2E; bench `legacy` within noise of v1.0; pipeline reproducible from a clean clone |
| **G.2** | Pilot (§13) | modules K1–K6, pilot view, measurements, quality review set, **minimal operational visual-invariance tests** (the §14.3 checks that GN-2 needs: screens, buttons, band, pennant and arc against matched `legacy` captures at CS-2/CS-3/CS-4, with the noise floor), report | go / no-go per §13.7; budgets of §8.2 confirmed or revised by decision |
| **G.3** | Light and materials | final lighting model and bake strategy, environment, tone-mapping policy, profiles, **complete and extended** HRI signal suite (all states, all profiles, wayfinding signage, automation in CI) | invariance suite green for every profile; budgets met on the pilot |
| **G.4** | Whole sector | kit applied to both scenarios and all views (passenger, researcher, inspection, replay, operator); instancing/LOD; T4-OBS-1/2/4; T4-OBS-3 as a documented perceptual change (P-8) | geometric checks (EG-5), budgets (EG-3), E2E under `legacy` and the default profile |
| **G.5** | Compañero Enhanced | refined shell in Blender within the envelope; code-driven signals; OBS-1/3; OBS-2 as a documented perceptual change (P-8); robot tests | §7.3 invariants; silhouette comparison with ROB-001; invariance suite |
| **G.6** | Validation | full protocol on the M2 (3 profiles + legacy, 2 configurations, 3 runs), offline cold start, memory, accessibility regression, Codex review if requested, evidence package for Work | all EG criteria (§11) |
| **G.7** | Publication | docs, decisions, CITATION, README "Editions", release `enhanced-edition-v1.0` (§15) | Fabricio's authorisation; anonymous-access check of the published state |

---

## 11. Acceptance criteria (Enhanced Edition)

| ID | Criterion | Verification |
|---|---|---|
| EG-1 | Academic invariants: tags, releases and rulesets unchanged; `git diff academic-edition-v1.0 -- src/data` empty; in `src/sim`, only the changes listed in §5.10 (export metadata, schema constant, CSV column, Replay compatibility), each covered by a test; golden test of identical events and poses for the same scripted inputs; plan hash, grid and route lengths unchanged | invariants script (extends `tools/docs/lib/invariants.ts`) with an allow-list of `src/sim` files; Vitest |
| EG-1b | Export and Replay compatibility (P-4): Enhanced Replay loads the Academic sample sessions (`docs/samples/`) with the same results as v1.0; the frozen Academic replayer loads Enhanced samples (cross-version test on a worktree of the tag); data dictionary test passes with `session@0.3` | Vitest + Playwright |
| EG-2 | `legacy` reproduces v1.0: unit 252/252 and E2E 122/122; pixel parity with v1.0 on the fixed stations (same tolerance as D-026, 0.009 % then) | Vitest, Playwright, image diff |
| EG-3 | Budgets of §8.2 met for each profile with the protocol of §8.3, measured on complete frames (all passes) with frame maxima; CPU, GPU and presentation reported separately where available | `bench/results/*enhanced*.json` |
| EG-4 | HRI signals compared one by one with `legacy` (§14.3) under matched conditions (§14.4) for every profile; noise floor measured; every intended difference covered by an approved perceptual-change entry | invariance report |
| EG-5 | Geometric validation by category (§5.11): category A functional envelopes inside their reference envelopes (+0.02 m); B and C above the collision band and not lower than v1.0; D, E, F as specified; every exception listed and approved; navigation grid, plan and configuration unchanged | unit tests (§5.11) |
| EG-6 | Pipeline: one command rebuilds every runtime asset from `.blend` sources with the pinned Blender; validator 0 errors / 0 warnings; geometric hashes stable on two consecutive builds | script + manifest |
| EG-7 | Reproducible install and offline run (P-7): from a clean clone, `npm ci` + one asset-fetch step (SHA-256 verified) installs everything; afterwards a cold start with the network blocked loads every installed profile, including decoders; `legacy` and `Performance` work from the clone alone, without the fetch | clean-clone script + `offline.spec.ts` extended |
| EG-8 | GPU lifecycle: ten scenario/view switches return `renderer.info.memory` to baseline; heap growth ≤ 5 MB | E2E |
| EG-9 | Licences: zero third-party files unless recorded and approved (P-5); no Aena/Incheon/airline branding; notice present in every view | M-10 test extended + review |
| EG-10 | Labelling: README, release notes and sheets state "didactic reconstruction inspired by T4, not an official replica" | review |
| EG-11 | Accessibility: HTML overlays, keyboard path and focus unchanged (`keyboard.spec.ts`, `screenreader.spec.ts`, `reflow.spec.ts` pass); no new motion effects | E2E |
| EG-12 | Documentation: phase report per G.x; decisions recorded; observations table closed with status; `docs/enhanced/PERCEPTUAL_CHANGES.md` complete for every applied H-x change (P-8) | review by Work |

---

## 12. Technical risks

| # | Risk | P | I | Mitigation |
|---|---|:-:|:-:|---|
| T-R1 | GPU memory pressure on 8 GB unified memory (Chrome + Blender + macOS) | M | H | texture budgets, KTX2, DPR caps, Blender never alongside measurements |
| T-R2 | Post-processing tone-maps the robot screens and signage | H if post is used | H | no post in Performance/Balanced; separate HRI pass; pixel tests (§5.6) |
| T-R3 | Bloom or exposure reduces state-colour discrimination (coral/amber) | M | H | selective bloom, fixed exposure, ΔE thresholds |
| T-R4 | Visual geometry diverges from navigation (furniture wider than its plan element) | M | H | category rules and reference envelopes (§5.11, EG-5); modules dimensioned from the configuration |
| T-R5 | Realism changes participant behaviour; datasets pooled by mistake | M | H | record the profile (P-4); guidance for the research team |
| T-R6 | Instancing incompatible with `StaticBatch` and its tests | M | M | kit path bypasses `StaticBatch`; `legacy` keeps it; draw-call accounting per profile |
| T-R7 | Lightmaps on instanced modules look wrong (identical AO everywhere) | M | M | compare strategies (a)/(b) in G.2 |
| T-R8 | Bake time and disk use on the M2 | M | M | resolution caps, per-module bakes, CPU denoise, 3 GiB cap |
| T-R9 | Blender version drift breaks exports | L | M | pinned version recorded in the manifest; export parameters in code; validator |
| T-R10 | Non-deterministic visual outputs (bakes, KTX2, PNG metadata) | H | L | geometric vs visual reproducibility classes; metadata normalisation |
| T-R11 | Thin geometry aliasing becomes more visible with richer lighting | M | M | minimum thickness rule, LOD, MSAA/SMAA |
| T-R12 | Load time grows beyond classroom tolerance | M | M | budgets, progressive load, Performance fallback |
| T-R13 | WebGL context loss with large textures | L | H | fallback to `legacy`, logged |
| T-R14 | E2E slow or flaky with heavy shaders under headless/software GL | M | M | E2E default `legacy`/Performance; profile-specific E2E limited to smoke tests |
| T-R15 | E2E writes tracked screenshots | H | L | run in a worktree; restore or redirect output |
| T-R16 | Measurement noise (machine load) | M | M | rest condition stored, 3 runs, medians |
| T-R17 | Scope creep towards a "game" or a demo | M | M | scope rule (§2.12), P-1, every module traced to a requirement |
| T-R18 | Third-party licence contamination | L | H | own-only policy (P-5) |

---

## 13. Pilot test design (G.2 — designed, not implemented)

### 13.1 Purpose
Decide with evidence whether the hybrid kit delivers a clearly better image at an acceptable cost on the M2, whether the Blender pipeline is reproducible, and whether HRI signals stay invariant — **before** transforming the whole terminal.

### 13.2 Section
x ∈ [29.0, 65.0] m (36 m = one tree pitch = two 18 m roof periods), y ∈ [0, 57.4] m (hall depth up to the glazing), plus the AC-2 mouth.

```
  schematic, not to scale · x east → · y south ↓ · metres
          x=29      x=36     x=41.5 x=46.5 x=47           x=61      x=65
y=0      +------------------------ W-NORTH ------------------------------+
y=11     |                                +----------------+             |
y=14-18  |   WZ-CK-A o (45,16)     CK-A > |# 796-799       |             |
         |   robot stop x (43,16)         |  I2 (R3)       |             |
y=29     |      Y PY-2 (36,29)            |  west 780-799  |             |
         |                                |  east 810-829  |             |
y=40     |                                |                |  o POI-INFO-1|
y=42.5   |  [][][] kiosks (x 36.5)        |                |             |
         |     ==== board (41.5, 42.5)    |                |             |
y=47.5   |                                +----------------+             |
y=54     |              @ START-1 (44,54)                                |
y=57     +===== S-2 =======+   AC-2   +========== S-3 ====================+  glazing
```
Coordinates from `src/data/floorplans/t4-p2-checkin.json` and `src/data/checkin/t4-p2.checkin.json` **[code]**. The A/B route START-1 → CK-A and the check-in route to ZM 2041 lie inside the section, so the real mission runs in it.

### 13.3 Content of the pilot kit

| Module | Brief item | Notes |
|---|---|---|
| K1 roof bay (18 m) × 2 | roof segment | bamboo slat relief, skylight wells, ribs, light strip; generated from the code parameters |
| K2 Y-tree | Y pillar | trunk, node, 4 arms, concrete base; gradient colour per instance |
| K3 facade bay | glazed facade | trimmed to the roof (T4-OBS-2); module length per P-6 (pilot shows both variants as stills) |
| K4 check-in module | check-in module | desk bay ×20 per face, island end caps, spine; stanchions; signage frames (content code-driven) |
| K5 floor material | floor | stone PBR + baked AO under islands, kiosks and the tree |
| K6 Compañero | robot | v1.0 geometry with Enhanced materials first; refined shell as a second variant if time allows |

Unchanged in the pilot: board, number strips, wait-zone mark, kiosks' screens, all HTML, all signals.

### 13.4 Variants
`legacy` (v1.0), `Performance`, `Balanced`, `Cinematic`, all in the **same build**. Two presentations: (1) **isolated section view** (dev-only route, e.g. `?view=enhanced-pilot`) for quality and controlled cost; (2) **in context**: the passenger app with the section replaced by its Enhanced counterpart and the rest in `legacy`, to test integration (mission, E2E path, mixed-scene cost). Neither is reachable without an explicit dev parameter.

### 13.5 Camera stations and paths
| ID | Station | Purpose |
|---|---|---|
| CS-1 | START-1, eye 1.60 m, looking north (the D-029 pilot camera of `tools/pilot/capture-ac2.ts`) | first impression, board legibility |
| CS-2 | aisle at 10 m from block 796–799 | wayfinding (strips, block sign) |
| CS-3 | 0.75 m in front of the robot screen at 1.03 m (inspection camera) | screen legibility and contrast |
| CS-4 | chase camera during the escort (4.2 m behind, 2.8 m high) | robot figure–ground |
| CS-5 | foot of PY-2, looking up to the roof junction | architectural quality |
| CS-6 | inside the facade, looking south | glazing, exposure, backlight |
| CS-7 | researcher orthographic, roof hidden | researcher view cost and clarity |
Paths: R-A restricted to the section (START-1 → CK-A, and → ZM 2041), R-B camera path (§8.3).

### 13.6 Measurements
- **Cost:** §8.3 metrics for each variant × 2 configurations × 3 runs; per-module cost table (calls, triangles, bytes) to **extrapolate** to the full sector (≈ 4 bays + ends) and compare with §8.2 — extrapolation is flagged as an estimate and checked in G.4.
- **Quality:** a blind, randomised side-by-side image set (CS-1…CS-7, legacy vs each profile) reviewed by Fabricio and Work with a short rubric: recognisability of the T4 grammar (roof, trees, glazing, islands), professional finish, robot identity preserved, legibility of signs and screens (worse / same / better). This is an expert design review, **not a study with participants**, and is reported as such.
- **HRI invariance:** §14.3 metrics at CS-2/CS-3/CS-4 for the eight mission looks.
- **Pipeline:** clean-clone rebuild time, validator output, hash stability, disk used.

### 13.7 Go / no-go criteria
GN-1 `Balanced` meets §8.2 in context (complete-frame measurement, §8.3), and the extrapolated full-sector cost stays within it with ≥ 20 % margin · GN-2 the **minimal operational** per-signal HRI comparison built in G.2 (§14.3) passes for the profiles exercised by the pilot at matched resolution (§14.4), and every intended difference has its perceptual-change entry · GN-3 geometric validation by category on the section (§5.11), grid, plan and configuration unchanged (EG-1, EG-5) · GN-4 pipeline reproducible (EG-6 on the pilot modules) · GN-5 the review rates `Balanced` better than `legacy` in finish and recognisability with **no item worse in legibility** · GN-6 memory and disposal within budget · GN-7 offline load. A partial pass leads to a revised plan, not to G.3.

### 13.8 Pilot deliverables
Report `docs/phases/ENHANCED_G2_PILOT_REPORT.md`, benchmark JSONs, image set, invariance report, kit sources and outputs, updated budgets for decision.

---

## 14. Validation strategy

### 14.1 Levels
1. **Invariants** (every PR): academic tags, releases and rulesets unchanged; `src/data` untouched; `src/sim` changed only in the files of the EG-1 allow-list (export metadata, schema constant, CSV column, Replay compatibility, §5.10), each with its test; plan hash, grid and route lengths unchanged.
2. **Unit** (Node): placement resolver, footprints vs plan, kit manifest schema, disposal registry, profile parsing; existing 252 tests unchanged.
3. **E2E** (Chrome): full suite under `legacy` (parity), smoke suite under each profile (load, mission to A, export, offline), memory test.
4. **Assets:** glTF-Validator, kit checks, dimensions, budgets, hashes.
5. **Image:** parity of `legacy` vs v1.0; HRI invariance; review image set.
6. **Performance:** §8.3 protocol on the M2.
7. **Review:** Codex review at the close of heavy phases (if Fabricio asks), Work audit of each phase report and evidence package, Fabricio's approval.

### 14.2 Parity of `legacy`
`legacy` must be the v1.0 path, not an imitation: the default code path in G.1 is `legacy`, and its images are compared with v1.0 at the fixed stations with the same tolerance as D-026.

### 14.3 HRI signal suite: each signal compared individually with `legacy` (resolves Codex F-5)
**Principle (Fabricio, 2026-12-16):** lighting, tone mapping and post-processing must not compromise the HRI signals. Each signal is compared **on its own** with `legacy`, not only through the separation between states. Every comparison is made under the controlled conditions of §14.4 (matched camera, FOV, viewport, DPR and render resolution).

**Signals and states covered.** All the robot looks of `docs/STATE_CATALOGUE.md` reachable in the inspection view (and the 8 mission looks at CS-3/CS-4):

| Signal (part) | What is measured, per state, against `legacy` | Proposed tolerance |
|---|---|---|
| Light band (`band`) | mean rendered colour; relative luminance; contrast against the adjacent shell | ΔE2000 ≤ 3; luminance ± 10 %; contrast ≥ `legacy` − 5 % |
| Help grip (`helpGrip`) | same as the band; lit vs dimmed state | ΔE2000 ≤ 3; luminance ± 10 % |
| On-screen buttons (front screen) | button fill colour; WCAG contrast of the button text | ΔE2000 ≤ 2; contrast ≥ `legacy` and ≥ 4.5 : 1 (v1.0: 5.21 : 1, block 8) |
| Front and rear screens (`frontScreen`, `rearDisplay`) | background and text colours; WCAG contrast of title, large letter and subtitle; legibility (§14.4) | ΔE2000 ≤ 2; contrast ≥ `legacy`; legibility ≥ `legacy` at matched resolution |
| Printed label (`helpLabel`) | colours, contrast, legibility; both texts («Pedir ayuda», «Pide ayuda hablando») | as the screens |
| Pennant (`flagFront`, `flagBack`) | colour per state (coral, amber, green); letter/✓ contrast; legibility at 4 m and 10 m | ΔE2000 ≤ 3; contrast ≥ `legacy`; legibility ≥ `legacy` |
| Floor arc (`arrivalArc`) | colour and luminance (waiting coral, arrived green); contrast against the floor | ΔE2000 ≤ 3; luminance ± 10 %; contrast against the floor ≥ `legacy` − 5 % |
| Between states | pairwise ΔE2000 (idle/help/guiding/stopped/waiting/arrived), coral vs amber, amber vs the tree gradient | not lower than `legacy` by more than 10 % |
| Robot vs background | luminance contrast at CS-4 | ≥ `legacy` |
| Wayfinding signage | number strips, board, island and block signs, wait-zone marks: contrast and legibility from CS-1/CS-2 | contrast ≥ `legacy`; legibility ≥ `legacy` |

**Noise floor first.** Before any tolerance is applied, `legacy` is captured repeatedly under the same conditions to measure run-to-run variation; tolerances below that floor are not meaningful and are adjusted in G.3 by decision.

**Protection rules (implementation, all profiles):**
1. Screens, label, number strips, signs and board stay outside tone mapping (`toneMapped: false`) and **outside every post-processing pass** (separate pass after tone mapping, or excluded by layer).
2. No bloom on screens or text; bloom, if used in `Cinematic`, only on band, grip and pennant, capped, and measured.
3. No environment reflection over the content area of the screens; fixed exposure; no auto-exposure.
4. The colours and intensities of the emissive signals are lit materials in v1.0 (`conceptB.ts` L26, L65, L102–107), so a new lighting rig can change them: if a profile's lighting changes their rendered appearance beyond tolerance, the signal materials are **calibrated** to match `legacy`, not left to drift.
5. Any **intended** difference beyond tolerance (e.g. the arc moved under P-8) is accepted only through a perceptual-change entry (P-8) approved explicitly; otherwise it is a failure.

**Phasing:** G.2 builds a minimal operational version (the signals and stations GN-2 needs, with the noise floor), enough for the pilot's go/no-go; G.3 completes and extends it (all states, all profiles, wayfinding signage, automation). Results form the invariance report of EG-4; thresholds are proposals until the noise floor is measured in G.2, and are confirmed in G.3.

### 14.4 Controlled comparisons and resolution (resolves Codex F-4)
- **Matched comparisons (acceptance):** every image used to accept or reject a profile is compared with `legacy` rendered with the **same camera pose, FOV (70°), CSS viewport, DPR and drawing-buffer size**. This isolates the effect of materials, lighting and geometry from the effect of resolution.
- **Delivered comparisons (documentation):** each profile is also captured at its own delivered resolution (its DPR cap) next to `legacy` at the resolution v1.0 would use on the same display. The differences are not pass/fail; they are **documented** as perceptual changes.
- **Legibility in two units:** glyph height in drawing-buffer pixels **and** in angular size (arcminutes, from FOV, viewport and distance), so that results do not depend silently on DPR. Each profile gets explicit legibility minima at its delivered resolution, approved by decision.
- **Fixed parameters recorded** with every capture and every benchmark run: camera pose, FOV, viewport, DPR, buffer size, profile and profile version (they are also recorded in the session, §5.10).
- **DPR caps are perceptual changes:** on a DPR 2 display, a profile capped at DPR 1 or 1.5 renders text and robot screens with fewer pixels than v1.0. The caps are registered as H-13 (§7.4) and documented in `PERCEPTUAL_CHANGES.md`.

---

## 15. Publication strategy

### 15.1 Branches, PRs and tags
- Integration branch `enhanced/photorealistic-simulation` from `af7d6d0`. Each G.x works on `enhanced/g<x>-<topic>` and merges into the integration branch by PR (merge commit, never squash or rebase, as for PR #21, to keep cited SHAs).
- Optional pre-release tags per milestone (e.g. `enhanced-pilot-g2`) only with Fabricio's authorisation; they are added to a ruleset after creation.
- At G.7, PR from the integration branch to `main` (ruleset `protect-main`), and tag `enhanced-edition-v1.0` on the merge commit.
- **The academic tags, the `docs-t4-models-c1` release and the `academic-edition-v1.0` release (with the video) never move.**

### 15.2 What `main` looks like after G.7 (P-10, approved with condition)
- **Decision (Fabricio, 2026-12-16):** the Enhanced Edition may become the main version **only when it is completely validated** (all EG criteria of §11 met at the end of G.6 and the G.7 publication authorised). The academic tags and releases stay intact.
- Until then `main` stays as it is (Academic Edition + documentation); all Enhanced work lives on `enhanced/photorealistic-simulation`.
- At G.7, README gains an "Editions" table: Academic v1.0 (frozen, used for the academic report; cite it for results) and Enhanced (visual upgrade; not used for academic results).

### 15.3 Assets in the repository (P-7, approved: hybrid storage)
Decision: light resources in Git, heavy resources in releases, with a reproducible installation and offline execution.

| Where | What | Rule **[proposal]** |
|---|---|---|
| Git | kit manifest, asset manifest with SHA-256 of every release file, export/bake scripts, small runtime GLBs (geometry, LOD1), the `Performance` texture set, decoders with notices | per file ≤ 2 MB; total added to the repository by the Enhanced Edition ≤ 25 MB |
| Release assets (one immutable release per asset version, e.g. `enhanced-assets-v1`) | `Balanced`/`Cinematic` texture packs, baked lightmaps, `.blend` sources above the per-file limit, renders, optional video | hashed in the Git manifest; tag added to the protected-tags ruleset after creation (Fabricio's authorisation) |
| Local, ignored by Git | fetched packs (`assets/enhanced/cache/` or similar) | written only by the fetch script |

- **Reproducible installation:** clean clone → `npm ci` → `npm run assets:fetch` (downloads the pinned release files with `gh` or HTTPS, verifies SHA-256, idempotent, refuses mismatches) → build. This is the only step that needs network.
- **Offline execution:** after the fetch the app never requests the network (decoders local; EG-7). `legacy` and `Performance` work from the clone alone, so the defense-laptop path never depends on a release download.
- **Missing pack:** a profile whose assets are absent is shown as unavailable to the moderator; it is never replaced silently during a participant session.
- No Git LFS (precedent of phase D).

### 15.4 Documents and citation
- New documents under `docs/enhanced/`; phase reports `docs/phases/ENHANCED_G<x>_REPORT.md`.
- The Academic documentation (sheets T4/ROB/VAL, renders, observations) stays as it is; Enhanced sheets or renders, if produced, get new identifiers or revision letters and say which edition they describe.
- `CITATION.cff`: version and release date of the Enhanced Edition; the academic citation instructions remain.
- Language: English documentation; Spanish UI (D-035).
- Optional Enhanced demo video at G.7, recorded with the same protocol as the Academic video, only if authorised.

---

## 16. Decisions
Recorded as definitive on 2026-12-16 (Fabricio, after ChatGPT Work's review of v0.3). In `DECISIONS.md` (integration branch) they are D-037…D-047; D-036 records the approval of this plan. Also recorded that day: **the modular Blender → GLB → three.js architecture is approved provisionally**, and `legacy`, the three profiles, the separation between representation and functional logic, and offline operation are to be kept. **G.0 closed and G.1 expressly authorised on 2026-12-16.**

### 16.1 Status of all decisions

| ID | Decision | Status (2026-12-16) | Recommendation / how the plan applies it |
|---|---|---|---|
| P-1 | Scope justification in `docs/TRACEABILITY.md` | **approved (definitive):** a specific row «Enhanced visual environment», tied to Maestro §6 and C01/C03/C06/C10 | row added in G.1 (integration branch) |
| P-2 | Toolchain | **approved (definitive):** only the strictly necessary development tools of §6.5, pinned, licences recorded; KTX-Software installed when needed in G.2 | installed in G.1 (Blender 5.3.1 already present; glTF-Transform 4.5.1, meshoptimizer 1.2.0, glTF-Validator 2.0.0-dev.3.10) |
| P-3 | Graphics profile of pilot and study sessions | **approved (definitive):** explicit and mandatory selection of the profile in pilot/study sessions; `Balanced` recommended once validated, `Performance` as alternative; `legacy` remains available as the academic reference | enforced when the profiles become usable for sessions (with P-4) |
| P-4 | Graphics profile in exports | **approved (definitive), with condition:** compatibility with Academic Edition sessions and Replay preserved | §5.10, EG-1, EG-1b |
| P-5 | Third-party assets | **approved (definitive):** exclusively own models, materials and textures for Enhanced v1.0, without prejudice to the software dependencies and their licences | §9.1 |
| P-6 | Facade module | **approved (definitive):** 9 m primary facade module (T-13), distinguishing the primary structure from secondary subdivisions; to be confirmed visually in G.2 | K3 of the pilot (§13.3) |
| P-7 | Asset storage | **approved (definitive):** hybrid (light in Git, heavy in releases), reproducible install, offline execution | §15.3, EG-7 |
| P-8 | Documented visual fixes | **approved (definitive), with condition:** only for the Enhanced Edition; those affecting HRI signals treated as perceptual changes and documented | §7.2–§7.4, `PERCEPTUAL_CHANGES.md`, EG-12 |
| P-9 | Robot screen resolution | **approved (definitive):** the original resolution of Compañero's screens in every research session; higher resolution only in Cinematic captures and recordings | §7.4 H-5 |
| P-10 | Shape of `main` after G.7 | **approved (definitive), with condition:** Enhanced becomes the main version only when completely validated; academic tags and releases intact; no Enhanced merge into `main` before G.7 | §15.2 |
| P-11 | Licence of the published Blender Python scripts | **approved (definitive):** GPL-3.0-or-later for the four identified scripts, with the historical scope of PR #25; all rights reserved for every other original contribution; third-party licences respected | PR #25 merged at `f6c7a3d` (§9.3); new `bpy` scripts are added to `LICENSE` section 8 in the PR that publishes them |

### 16.2 Proposals that led to P-1, P-3, P-5, P-6 and P-9 (historical, kept for the record)
Presented in v0.3 for the joint review; the definitive wording is in §16.1.

| ID | Question | Alternatives (and their consequences) | Recommendation | Why | Needed by |
|---|---|---|---|---|---|
| **P-1** | How does the visual upgrade satisfy the scope rule ("every function serves a technique or case of `docs/TRACEABILITY.md`")? | **(a)** New traceability row "Enhanced visual environment", tied to Maestro §6 "Demo · P2 environment" and to C01, C03, C06, C10, with EG-1…EG-12 as its criteria — explicit, auditable; Work edits the matrix. **(b)** Notes on the existing rows C01/C03/C06/C10 only — lighter, but no single place states the scope or its limits. **(c)** Declare the Enhanced Edition outside the research scope (presentation only) — no traceability work, but then no Enhanced profile may be used in pilot or study sessions | **(a)** | keeps the rule literal; makes the limits of the upgrade (no behavioural change, signals protected) part of the traceability; leaves (c) available for `Cinematic` only | before G.1 |
| **P-3** | Which graphics profile do new pilot and study sessions use? | **(a)** `Balanced` by default if it meets §8.2 in G.2/G.6, otherwise `Performance`. **(b)** Always `Performance` — closest to v1.0 cost and look, least risk, least visual gain. **(c)** `legacy` for studies until a dedicated validation shows the profile does not change task measures — maximum comparability with Academic data, the upgrade is then only for demos. **(d)** **No implicit default for pilot/study sessions**: the profile is an explicit study parameter, recorded (P-4), and the researcher view refuses to start a pilot/study session without it | **(d) + (a)**: explicit choice required for pilot/study; recommended value `Balanced` once validated, else `Performance`; demo sessions default to `Balanced` | the profile is now an experimental condition; making it explicit prevents silent mixing of conditions; the research team keeps the choice of (b) or (c) per study | before the first pilot/study use; the rule itself before G.1 |
| **P-5** | May the Enhanced Edition use third-party assets (HDRIs, textures, models)? | **(a)** **Own material only** — clean licensing in a public all-rights-reserved repository; more authoring work (procedural materials in Blender). **(b)** CC0 only (Poly Haven, ambientCG, Kenney), fetched by script with pinned hashes, never committed, recorded in `assets/MANIFEST.md` — faster realism, but the built app and any release would redistribute them (CC0 allows it) and provenance must be tracked per file; Poly Haven logos/renders excluded. **(c)** CC0 + CC-BY with in-app credits — wider choice, attribution obligations in the app. **(d)** Commercial assets — excluded (cost, redistribution) | **(a)** for Enhanced v1.0; (b) only by a later, per-asset decision | matches D-015 and the own-design identity of the terminal and Compañero; avoids a licence mix in a public repo; the pilot will show whether own materials are sufficient | before G.2 (pilot materials) |
| **P-6** | Facade mullion module in the Enhanced profiles | **(a)** Keep ≈ 3 m (v1.0, SIMULATION ASSUMPTION) — no change, no source. **(b)** **9 m primary module documented in T-13** (Lamela 2002, design-phase document) — sourced, fewer and larger panes. **(c)** 9 m primary module with secondary subdivisions (e.g. 4.5 m) — richer look, but the subdivision is an assumption | **(b)**, shown in the pilot as stills next to (a); (c) only if the pilot shows a visual need, labelled as assumption. `legacy` keeps 3 m | replaces an assumption with a sourced value at no HRI cost (the facade is not a signal); T-13's design-phase date is stated with the value | direction before G.1; confirmation with the pilot stills (G.2) |
| **P-9** | Resolution of the robot screen textures (v1.0: 512 × 352; label 512 × 104; pennant 192 × 256) | **(a)** **Unchanged in all participant profiles** — identical legibility condition to v1.0 (screen usable at ≤ 4 m, D-018). **(b)** Higher (e.g. 1024 × 704) in all Enhanced profiles — sharper text at distance, but a perceptual change that improves legibility and may change task measures. **(c)** Higher only in `Cinematic` stills and recordings, never in sessions. **(d)** Scale with DPR to keep texels per pixel constant — technically neat, but the condition then varies with the display | **(a) + (c)** | the screens are the main HRI channel; changing their legibility changes the experimental condition; (b) would require a perceptual-change entry and is better decided after a pilot measurement | before G.3/G.5 |

---

## 17. Open points and limits of this audit
- Runtime behaviour was not re-measured in G.0 (no test or benchmark runs). The equivalence statement is source-level; G.1 re-runs everything.
- Library capabilities and licence facts come from official documentation consulted during G.0 (Appendix C); exact API and parameter names are re-checked against the installed versions in G.1 before code is written.
- The budgets of §8.2 and the thresholds of §14.3 are proposals, not measurements; they are calibrated in G.1/G.2 and frozen by decision.
- No visual reference of the real T4 interior was inspected on screen for this plan (as in D-029, T-22 entries remain "not inspected"); art direction relies on the textual sources of the register and on the project's own renders.
- The GPU timer query and unlocked-vsync measurements depend on browser support on macOS; if unavailable, headroom is estimated with a load-to-break test (PERF_M2 §5 proposal, never run).
- The forward compatibility of the frozen Academic replayer with `session@0.3` files is inferred from its code (§5.10), not yet tested.
- P-11: the licence of the four published `bpy` scripts took effect with the merge of PR #25 (`f6c7a3d`); this plan gives no legal opinion.

---

## Appendix A — G.0 evidence (read-only)
Commands run (all read-only on the repository):
- `git status`, `git log`, `git tag -l -n1`, `git rev-parse academic-edition-v1.0^{commit} final-2026-12-11^{commit}` → `ef7134b…`, `7976663…`.
- `git diff --stat ef7134b af7d6d0 -- src tests public index.html package.json package-lock.json vite.config.ts tsconfig*.json playwright.config.ts vitest.config.ts` → empty; same for `7976663 ef7134b`; whole-tree name list → docs, tools/docs, README*, LICENSE, CITATION.cff.
- `df -h` → 11 GiB free; `sysctl hw.memsize hw.model` → 8 GiB, Mac14,15; `blender --version` → 5.3.1.
- `gh release download docs-t4-models-c1 --dir <scratch>`; `shasum -a 256` → matches `release.json`.
- Blender in background mode on **copies** of `companero.blend` and `terminal_t4.blend` (no save).
- GLB inspection with a local JSON-chunk parser (scratch).
- Final check: `git -C ~/Projects/Airport-HRI-Lab-publish status --porcelain` → empty.

Added for v0.2 (all read-only; nothing installed):
- `grep` in `src/sim/replay/replay.ts`, `src/apps/replay/ReplayApp.tsx`, `src/sim/mission/mission.ts`, `src/sim/export/csv.ts`, `src/scene/checkinTextures.ts`, `docs/DATA_DICTIONARY.md`.
- `npm view <package> version license dist.unpackedSize dependencies` for `@gltf-transform/{core,extensions,functions,cli}`, `meshoptimizer`, `gltf-validator`, `ndarray-pixels@5`, `sharp@0.35`, `@img/sharp-darwin-arm64`, `@img/sharp-libvips-darwin-arm64`, `property-graph@4`, `ktx-parse@1`.
- `gh release view --repo KhronosGroup/KTX-Software` (latest v4.4.2, 2025-10-04, macOS arm64 package 6,785,364 B) and its `LICENSE.md`; `brew info ktx-software` (no formula).
- blender.org/about/license (licence of Blender, ownership of output, statement on published Python scripts).
- `git ls-files '*.py'` → four scripts importing `bpy`.

Added for v0.3:
- Verification in the code of the five Codex findings (`Terminal.tsx` L92–93, `checkin.ts` L81/L85, `Checkin.tsx` L23, `WebGLRenderer.js` L540–552, `WebGLInfo.js` L65, `RenderInfoProbe.tsx`, `defense-rehearsal.ts` L19–20, `replay.ts` L74–124, `conceptB.ts` L26/L65/L102–107).
- P-11 check: `git log --follow` and `git tag --contains` for the four scripts; content search for third-party code; imports.
- **The only repository change of G.0:** draft PR #25 on branch `docs/bpy-scripts-license` (commits `83ef546`, `527a8a1`), requested by Fabricio for P-11; documentation only, not merged; `main` unchanged (`af7d6d0`); no tag, release or ruleset touched.

Added for v1.0 (closure of G.0, 2026-12-16):
- PR #25 checked before merging (head `527a8a1`, commits `83ef546`, `527a8a1`, 16 documentation files, no code or script); merged with a merge commit: `f6c7a3d` (parents `af7d6d0` + `527a8a1`, tree identical to `527a8a1`). Post-merge on `main`: `invariants.ts` OK, `manifest-check.ts` 0 discrepancies, `github-presentation.ts --ref main` OK; tag objects unchanged (`academic-edition-v1.0` `fdb1214` → `ef7134b`, `final-2026-12-11` `92e4c81` → `7976663`); rulesets `protect-main` and `protect-academic-tags` active.
- Integration branch `enhanced/photorealistic-simulation` created from `f6c7a3d` and pushed; `git diff academic-edition-v1.0 f6c7a3d` and `git diff final-2026-12-11 f6c7a3d` on `src tests public index.html package.json package-lock.json vite.config.ts tsconfig*.json playwright.config.ts vitest.config.ts floorplans` → empty.

## Appendix B — Files read
`src/scene/Terminal.tsx`, `Checkin.tsx`, `staticBatch.ts`, `StaticBatch.tsx`, `textures.ts`, `checkinTextures.ts`, `Actors.tsx`, `RenderInfoProbe.tsx`, `robot/concepts/{common,conceptB}.ts`; `src/apps/passenger/PassengerApp.tsx`, `researcher/ResearcherApp.tsx`, `inspect/InspectApp.tsx`, `shared/robotLook.ts`; `src/data/floorplans/t4-p2-checkin.json`, `src/data/checkin/t4-p2.checkin.json`, `floorplans/t4-p2-checkin.svg`; `tests/unit/robotConcepts.test.ts` and the E2E specs listed in §2.12; `bench/results/*.json`, `tools/bench/defense-rehearsal.ts`, `docs/phases/PERF_M2_DEFENSE_REHEARSAL.md`, `PERF_M7_RESEARCHER_VIEW.md`; `docs/technical/{t4,robot,models,renders,results,validation}/**`; `DECISIONS.md` (D-011…D-035), `SOURCE_REGISTER.md`, `docs/ROADMAP.md`, `docs/TRACEABILITY.md`, `docs/LIMITATIONS.md`, `docs/DATA_DICTIONARY.md`, `docs/research/{MODELING_PIPELINE_PROPOSAL,ASSETS_3D}.md`, `docs/academic/{Airport_HRI_Lab_Maestro_v1,AIRPORT_HRI_LAB_CONTEXTO}.md`, `assets/MANIFEST.md`; `tools/docs/{blender,robot,t4}/*`.

## Appendix C — Library and licence facts consulted in G.0
Checked on 2026-12-16 against the **installed** packages of the working copy (three 0.187.0, @react-three/fiber 9.8.2, @react-three/drei 10.7.9, three-stdlib 2.36.1) and against official documentation. "nm/" = `node_modules/` of `~/Projects/Airport-HRI-Lab-publish`. Exact APIs are re-checked in G.1 before writing code.

| Topic | Fact used in this plan | Source |
|---|---|---|
| R3F defaults | `toneMapping` = ACES Filmic unless `flat`; `outputColorSpace` sRGB unless `linear`; `shadows=false`; `frameloop='always'`; `dpr=[1,2]`; default renderer `powerPreference:'high-performance', antialias:true, alpha:true`; `shadows={true}` selects `PCFSoftShadowMap` | nm/@react-three/fiber/dist/events-e51d7528.esm.js |
| R3F `gl` prop | accepts parameters, a renderer, or a (sync/async) factory | Context7 `/pmndrs/react-three-fiber` (v9.8.2 docs, `canvas.mdx`) |
| three defaults | `WebGLRenderer` defaults to `NoToneMapping`, sRGB output; tone mappings available: Linear, Reinhard, Cineon, ACESFilmic, AgX, Neutral, Custom | nm/three/src/constants.js, `WebGLRenderer.js` |
| Shadows | `PCFSoftShadowMap` deprecated (r186); r187 warns and uses `PCFShadowMap`; Basic, PCF and VSM supported | nm/three/src/renderers/webgl/WebGLShadowMap.js L99–101 |
| HDR loading | `RGBELoader` deprecated since r180 in favour of `HDRLoader` | nm/three/examples/jsm/loaders/RGBELoader.js |
| Environment | `PMREMGenerator.fromScene/fromEquirectangular/fromCubemap`; `RoomEnvironment` with `fromScene`; `scene.environmentIntensity`, `environmentRotation` | nm/three/src/extras/PMREMGenerator.js, `src/scenes/Scene.js` |
| Light/AO maps | shader reads `lightMap.channel` / `aoMap.channel` (0–3 → uv…uv3); default 0 | nm/three/src/renderers/webgl/WebGLPrograms.js L283–284, `src/textures/Texture.js` |
| GLTFLoader | supports `EXT_meshopt_compression`, `KHR_mesh_quantization`, `KHR_texture_basisu` (needs `setKTX2Loader`), `KHR_draco_mesh_compression`, `EXT_mesh_gpu_instancing`, `KHR_materials_*` (transmission, clearcoat, emissive_strength, ior, specular, volume, sheen, …); `TEXCOORD_1` → `uv1`; no automatic `lightMap` | nm/three/examples/jsm/loaders/GLTFLoader.js |
| drei loaders | `useGLTF` uses three-stdlib's `GLTFLoader`; default Draco path `https://www.gstatic.com/draco/…`; `useKTX2` default `https://cdn.jsdelivr.net/gh/pmndrs/drei-assets@master/basis/` | nm/@react-three/drei/core/Gltf.js, `Ktx2.js`; nm/three-stdlib |
| drei Environment | presets load from `https://raw.githack.com/pmndrs/drei-assets/…/hdri/` at runtime; docs: presets "rely on CDNs" | nm/@react-three/drei/core/useEnvironment.js L8; Context7 `/pmndrs/drei` |
| drei performance helpers | `PerformanceMonitor`, `AdaptiveDpr`, `Detailed` (LOD), `Instances`, `Merged`, `BakeShadows`, `ContactShadows`, `AccumulativeShadows`, `Bvh` exist | nm/@react-three/drei/core/ |
| KTX2Loader | requires `setTranscoderPath()` and `detectSupport(renderer)`; UASTC → ASTC first, ETC1S → ETC2 first; fallback RGBA32 | nm/three/examples/jsm/loaders/KTX2Loader.js |
| Apple GPU formats | "Apple M1 and newer SoC support all … BC*, ETC*, ASTC, PVRTC1" | Khronos 3D-Formats-Guidelines, `KTXDeveloperGuideWebGL.md` |
| Decoders shipped with three | `libs/basis/` (transcoder JS + WASM), `libs/draco/`, `libs/meshopt_decoder.module.js` (WASM inline) | nm/three/examples/jsm/libs/ |
| BatchedMesh | in core; geometries must share index usage and attribute layout; uses `WEBGL_multi_draw` or a draw loop | nm/three/src/objects/BatchedMesh.js |
| Renderer info | `info.render.{calls,triangles,points,lines}`, `info.memory.{geometries,textures}`; a multi-draw counts as one call | nm/three/src/renderers/webgl/WebGLInfo.js |
| GPU timing | no timer in `WebGLRenderer`; `EXT_disjoint_timer_query_webgl2` in Chrome, not shipped in Safari | MDN browser-compat-data `api/EXT_disjoint_timer_query_webgl2` |
| WebGPURenderer | `three/webgpu`; WebGL2 fallback; no `ShaderMaterial`/`onBeforeCompile`/`EffectComposer`; no official production-readiness statement found | nm/three/src/renderers/webgpu/WebGPURenderer.js; threejs.org manual "WebGPURenderer" |
| Post-processing | `postprocessing` 6.39.6 peer `three >= 0.168.0 < 0.188.0`; `@react-three/postprocessing` 3.2.2 needs fiber ≥ 9.7.0; its `EffectComposer` sets `NoToneMapping` while mounted, tone mapping applied by a final effect (master docs) | `npm view`; Context7 `/pmndrs/react-postprocessing`, pmndrs postprocessing docs |
| glTF-Transform 4.5.1 | `optimize` defaults: meshopt, texture compression auto, texture size 2048, flatten, join, join-named, weld, simplify, palette, prune, prune-attributes; prune removes unreferenced `TEXCOORD_n`; `etc1s`/`uastc` need KTX-Software ≥ 4.4.0 `ktx`; `resize`/`webp` use sharp; `validate` uses gltf-validator | github.com/donmccurdy/glTF-Transform at `v4.5.1` (`packages/cli/src/cli.ts`, `packages/functions/src/prune.ts`, `transforms/toktx.ts`) |
| Blender glTF exporter | operator `bpy.ops.export_scene.gltf`; defaults `export_yup=True`, `export_apply=False`, `export_extras=False`, `export_texcoords=True`, Draco and Meshopt off; UV layers → `TEXCOORD_0…n` in order; material extensions from Principled BSDF incl. clearcoat, transmission, emissive_strength, ior, specular, volume; unit scale ignored (issue #365 open) | blender/blender `v5.3.0` `scripts/addons_core/io_scene_gltf2/` (add-on 5.3.43); Blender 5.x manual, glTF 2.0 page |
| Cycles baking | bakes into the active Image Texture node; needs a UV map; types include Combined, Diffuse, AO | docs.blender.org manual, "Render Baking" |
| Toolchain metadata (v0.2) | glTF-Transform 4.5.1 packages MIT; `@gltf-transform/functions` → `ndarray-pixels` 5.2.0 → `sharp` ^0.35 (Apache-2.0) → `@img/sharp-libvips-darwin-arm64` 1.3.5 (LGPL-3.0-or-later, 18,393,550 B); `meshoptimizer` MIT; `gltf-validator` 2.0.0-dev.3.10 Apache-2.0; KTX-Software 4.4.2 Apache-2.0 for project files, other open-source licences for incorporated material | `npm view` (2026-12-16); github.com/KhronosGroup/KTX-Software releases and `LICENSE.md` |
| Blender licence (v0.2) | Blender under GNU GPL (binaries GPL-3.0-or-later); output (.blend, images) is the author's property; "such scripts (if published) are being shared under a GPL compliant license" | blender.org/about/license |
| Licences | Poly Haven CC0 (logos/renders/texts excluded); ambientCG CC0 1.0; Kenney CC0; Quaternius QAL v1.0 or CC0 per pack; three.js example HDRIs: only `venice_sunset_1k.hdr` credited (CC0); Basis transcoder Apache-2.0 (+NOTICE); Draco Apache-2.0; meshopt MIT (file header: © Arseny Kapoulkine) | polyhaven.com/license; docs.ambientcg.com/license; kenney.nl/support; quaternius.com/license and /faq.html; nm/three/examples/textures/hdr-native/README.md; github.com/BinomialLLC/basis_universal; github.com/google/draco; nm/three/examples/jsm/libs/meshopt_decoder.module.js |
