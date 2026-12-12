# Technical proposal: 3D modeling pipeline for T4-P2 and the robot

Version 0.2 · 2026-12-01 · Status: **proposal revised for Work's audit; implementation not authorized**. Current reference: `docs/academic/Airport_HRI_Lab_Maestro_v1.md` (approved floor: T4, P2 check-in; Incheon 2026 guide/patrol robot; at least two didactic counters A/B; extensible destination catalog). Complements D-004, D-005, D-010, D-011; closes in D-013 when Fabricio authorizes it.

## 0. Changes from v0.1
| Adjustment requested by Work | Where it is resolved |
|---|---|
| 1. Sources for P2: check-in plan located by Work and the original Incheon press release with photo; separate the documented relative position from didactic dimensions/locations; own IDs for A/B; what is distributed and what is original work | §1, §2.1, §2.7 |
| 2. First functional mission brought forward; decisive test (robot arrives, passenger still at the start ⇒ no success); follow camera without moving the passenger | §2.5, §5 (M-11…M-13) and `docs/ROADMAP.md` Phase 1 |
| 3. Third destination via configuration; wait zone in front of the counter; robot width in turns and narrow passages; unreachable point inside the perimeter | §2.2, §5 (M-14…M-17) |
| 4. Keep pillars, roof, signage and views; first measure the defense mission on the M2 with declared resolution and DPR; harmonize 10 s / 2 min; mean FPS and p95; 50 background figures as a separate test | §4, M-9 |
| 5. M-5 conditional on Blender actually being used; version not pinned; press photos already in commits: declare it and review the second channel (git history) | §2.3, §2.7, M-5, M-10 and `assets/MANIFEST.md` |

## 1. Sources for P2 and what each one allows
| ID | Source | What it documents | What it does NOT document | Distributable? |
|---|---|---|---|---|
| T-12 | Aena / Exterior Plus, catalog "Soportes Aeropuerto Madrid Barajas" (PDF, 103 pp., hosted on aena.es), **p. 14 "Facturación – Planta 2 – Terminal 4"** (embedded 2122×1244 raster plan). Located by Work. | **Relative position** of P2: check-in hall with a row of ~10 counter islands; security control at the center of the back; Puente Aéreo and VIP Lounge beyond; Business Center at the back right; accesses from the road at the front (Departure/Arrival arrows); aisles between islands. | Scale, dimensions, counter numbering, heights. It is an advertising catalog, not an Aena wayfinding plan. | **No** (Aena legal notice, T-11; Exterior Plus brand). Private reference. |
| T-02 | CRTM, T4 zonal plan (vector PDF, April 2020) | Scheme of the three floors, position of retail areas, i points, Metro/Cercanías on P0. | Interior dimensions; scale only on the access plan. | Public document from the transparency portal; cited by URL; the file is not redistributed. |
| T-03, T-04 | Aena, flight connections; counter ranges (810–829, 850–859, 870–884, 900–904) | Vertical organization; actual numbering by ranges. | Geometric position of each range. | Citable text. |
| T-05, T-06 | Dezeen, ArchDaily | Visual grammar: Y-shaped pillars with a gradient, undulating roof, light canyons, bamboo, glass. | Module dimensions. | Citable; without copying images. |
| S-01 | **Original IIAC press release, 2026-05-18**, airport.kr press board (article 139381). Attachments: `별첨1_안내순찰 로봇 이용사진.jpg` (guide/patrol robot, 6000×4002) and `별첨2_셀프체크인 로봇 이용사진.jpg`. | Functions, languages, guide/patrol modes, 5G, digital twin, quote from Kim Beom-ho; robot morphology (official photo). | Manufacturer, model, dimensions, sensors. | Text citable by section; **photos © IIAC, not distributable**. |
| S-10 | Seo, Eun Jeong (IIAC), "Where Robots Meet Passengers", SOE Global Conference 2026 (PDF, 34 pp.; slides labeled 11–12 = PDF pages 20–21) | Guide Mode (interactive multilingual voice guidance; personalized services "from airport arrival to escort") and Patrol Mode (real-time video during incidents; emergency alerts). | Physical specifications. | Citable by slide; do not redistribute the PDF. |

**Separation rule.** In the SVG each element carries `data-source` (relative position taken from T-12/T-02) **or** `data-assumption` (dimension or didactic location decided by the team, with a decision ID). The two categories are exported to different JSON columns (`provenance: 'documented-relative' | 'didactic'`) and the phase report lists both.

## 2. Pipeline

```
 references (private)          own authorship (distributable)        compilation                      consumption
 T-12 p.14 raster  ─┐          floorplans/t4-p2.svg                  tools/floorplan/compile.mjs      src/data/floorplans/t4-p2.json
 T-02 CRTM vector  ─┴─ trace ► ref layer (ignored when compiling)    svgson + svgpath → JSON (m)      ├─ scene/terminal (procedural R3F)
                               layers: footprint, walls, glass,      zod; provenance; tests           ├─ sim/nav (inflated grid + A*)
                               columns, counters(CK-A, CK-B, …),                                      ├─ sim/world (POIs, waitZones, start)
                               signage, pois, waitZones, nav-blocked,                                 └─ researcher/MiniMap (2D from JSON)
                               start, scale(data-assumption)
 S-01 photo ─► robot-params.json (morphology) ─► buildRobot (three) ─► GLB (envelope test) ─► scene/robot
                                              └► tools/blender/robot_procedural.py (optional, conditional)
 pillars / roof ─► Blender (optional) ─► gltf-transform ─► R3F instances   | if Blender is not used: simplified procedural version
```

### 2.1 SVG → JSON digitization (common geometric source)
- **Tracing**: `ref` layer with the T-12 p.14 raster and the CRTM vector, **outside the repository** (`assets/reference-private/`, ignored by git). The repo SVG links the `ref` layer through an optional relative path; if it is missing, it compiles anyway.
- **Semantic layers (original work, distributable):** `footprint`, `walls`, `glass`, `columns` (points), `counters` (rectangles with `data-id="CK-A"`, `data-label-es="Mostrador A"`, `data-range="850-859"` only if the actual T-04 range is to be evoked, marked as didactic), `signage`, `pois`, `waitZones` (polygon or circle in front of each counter, `data-counter="CK-A"`, radius `data-assumption`), `nav-blocked`, `nav-slow`, `start` (passenger start zone), `landmark` (visible reference point), `scale`.
- **Simulator identifiers**: counters `CK-A`, `CK-B`, `CK-C`…; POIs `POI-<kind>-<n>`; start zone `START-1`. Never actual Aena numbers as IDs (they can be shown as didactic text).
- **Physical geometry ≠ selectable destinations.** The `counters` layer describes *all* the islands and counters of the sector as physical obstacles (just like `columns`, `walls`, `glass`, `nav-blocked`). The destination catalog (`destinations`, in the task JSON) is a **subset** of those physical elements: `CK-A` and `CK-B` as the initial minimum; `CK-C` only as an extensibility test (M-14). A physical counter not included in `destinations` exists in the scene and blocks the grid, but does not appear in the kiosk selector.
- **Sector coverage (M-18)**: the compiler emits an inventory (`floorplan-inventory.md`) with each island, counter, pillar, wall, glass and blocked zone of the delimited sector, its ID, its provenance and its expected presence in the 3D scene and in the grid.
- **Scale**: `scale` with `data-metres` and `data-assumption="D-004"` until a verified dimension is available. Routes A and B are designed with equivalent lengths (Maestro §2) and recorded in simulation meters.
- **Compiler** (`tools/floorplan/compile.mjs`): parses (svgson), flattens transforms and curves (svgpath, tolerance 0.1 m), validates (zod), requires `data-source`/`data-assumption` on each element, computes `provenance`, emits deterministic JSON (stable hash) and a `floorplan-report.md` report with the list of assumptions.
- **Derived from the JSON**: 3D extrusions, instance positions, occupancy grid **inflated by the robot radius + margin** (D-010), wait and start zones, 2D minimap.

### 2.2 Navigation with robot width
- 0.25 m grid (finer than in v0.1 for turns and narrow passages); obstacles dilated by `robot.footprintRadius + clearance` (both are `RobotParams` parameters, assumptions).
- 8-connected A* with corner cutting prohibited and line-of-sight smoothing that **rechecks the width** on each segment.
- Fixed test cases (minimal SVG fixtures): straight corridor narrower than the robot ⇒ no route; corridor equal to width+margin ⇒ route; narrow L-turn ⇒ route only if the turn fits; **point inside the perimeter but surrounded by `nav-blocked` ⇒ `null`**, the UI reports «destino no accesible» ("destination not reachable") and the `sim.nav.unreachable` event remains in the export.
- **Wait zone**: a `waitZone` in front of each counter. The robot stops at `waitZone.robotStop` (a point) and the passenger's success is evaluated by entry into the `waitZone` with dwell ≥ `dwellSeconds` (assumption, Maestro §6 minimum contract).

### 2.3 Terminal: procedural vs. Blender (conditional)
Same split as in v0.1, with two nuances: (a) Y-shaped pillars, undulating roof and signage **are kept** as a recognizability requirement (Maestro §6: "pilares en Y, ritmo de cubierta, señalética"), with a **procedural fallback version** (pillar = inclined cylinder + two arms; roof = sinusoidal surface) that does not depend on Blender; (b) **Blender is only installed, and its version pinned, if the phase that uses it is approved** (M-5 conditional). The decision to install it is made in that phase by comparing the procedural fallback version with screenshots.

### 2.4 Optimization and loading in R3F
No changes: gltf-transform (dedup, weld, quantize, meshopt), instancing for pillars/seats/bays, textures ≤ 2 k, total GLB ≤ 8 MB, local loading without network (Maestro §6 "ejecución local sin internet").

### 2.5 Cameras and first mission
| View | Implementation | Maestro requirement |
|---|---|---|
| Passenger (first person) | Keyboard/mouse without pointer lock; assumed eye height 1.60 m; collision with `nav-blocked`; the passenger **moves only through participant input** | "Movimiento independiente del pasajero" |
| **Robot follow (observation)** | Boom/orbit camera centered on the robot; **does not move the passenger avatar**; can be activated by the moderator or the participant; generates the event `researcher.camera_changed` / `participant.camera_changed`; marked as an "illustrative view" when used in a demo | "La cámara de seguimiento debe poder observar al robot sin mover al pasajero" |
| Researcher (orbit) | OrbitControls with limits | Separate researcher view |
| Isometric | OrthographicCamera + MapControls | Summary and replay (C10) |
**Decisive test (Phase 1):** the robot reaches `CK-A` while the passenger stays at `START-1`; the attempt remains open, the summary does not declare success, and the log shows `sim.robot.arrived` without `participant.arrived`. Success is only declared when the passenger enters the correct `waitZone` after having requested guidance.

### 2.6 Robot: adjustment from the official photograph (S-01 attachment 1)
Observation in `ROBOT_SPECIFICATION.md` §2b (extended with the 6000×4002 photo). Changes to `robot-params.json`: bulging profile, large vertical screen in the mid-to-lower area, perforated gray band at the neck, dome with a dark face panel (two chevron "eyes" and visible optics), dot grille on the side, dark slot at the base. **No dimensions**: the height remains 1.40 m as assumption D-005. The actual interface (facility search with distances and a map button) is recorded as an observation; **it is not copied** (R12, Maestro §2 "interfaz propia").

### 2.7 What travels with the repository
| Material | Where | Status in git | Distributable when sharing the repo |
|---|---|---|---|
| Rendered CRTM plan | `assets/reference-private/crtm_t4_plano_zonal_2020-04.png` | **Local only** (excluded from the published history with `git filter-repo`) | Cited by URL (T-02) |
| Press photos (Hankyung, Asiae, Kyeonggi) | `assets/reference-private/press/*.jpg` | **Local only** (excluded from the published history; the original local repo keeps them) | **No** (© IIAC/media) |
| Official photo S-01 attachments 1 and 2, T-12 p.14, slide 12 of S-10 | `assets/reference-private/` | **Ignored** (`.gitignore`) | Does not travel. Re-downloaded from the registered URL. |
| Semantic SVG and compiled JSON | `floorplans/`, `src/data/` | tracked (future) | Yes: original work (without the `ref` layer) |
| Own GLB models | `public/models/` | tracked (future) | Yes |

## 3. Tools
No changes from v0.1 (§3), except: Blender **is not installed in this iteration**; PyMuPDF only to extract references once (outside the repo).

## 4. Performance: harmonized protocol
Declared equipment: MacBook Air M2 (4P+4E), 8 GB, macOS 26.5, Chrome; native display 2880×1864 (DPR 2). Measurement resolutions: **1920×1080 window at DPR 1** (the Maestro's "1080p" reference) and **native at DPR 2**; classroom projector once it is known.
| Test | Duration | Scene | Metrics | Threshold |
|---|---|---|---|---|
| **Defense rehearsal** (main) | 2 min, fixed script: start → CK-A selection → guidance → arrival → summary | Full P2 + robot + 0 background figures | Mean FPS, **p95 frame time**, draw calls, triangles, JS memory | 60 fps target; **p95 ≤ 33 ms** (Maestro §6) |
| Regression micro-benchmark | 10 s per scene | baseline / terminal / terminal+robot | Mean FPS, p95 | No regression > 10% between commits |
| Load (separate) | 60 s | terminal + robot + 50 static background figures | same | Informative; does not condition acceptance |
Equipment, resolution, DPR, app version and floorplan hash are recorded in `bench/results/<fecha>.json`; the phase report reproduces them. If the threshold is not met: reduce shadows and furniture before legibility or telemetry (Maestro §6).

## 5. Acceptance criteria (revised)
| ID | Criterion | Verification |
|---|---|---|
| M-1 | SVG with semantic layers; each element with `data-source` or `data-assumption`; `ref` layer outside the repo | the compiler rejects elements without provenance; test |
| M-2 | `compile.mjs` deterministic; JSON with `provenance` per element and a `floorplan-report.md` of assumptions | Vitest + hash |
| M-3 | Scene, grid and minimap only from the JSON | ESLint + test |
| M-4 | Y-shaped pillars, undulating roof, glass, islands with `CK-*`, signage; procedural fallback version without Blender | screenshots + presence test |
| M-5 | **Conditional**: only if using Blender is approved. Then: reproducible background execution, version pinned in that phase | script + hash |
| M-6 | ~~Robot adjusted to S-01 (morphology)~~ **Replaced by D-024:** robot of in-house design chosen from proposals A/B, body within the navigation footprint | tests in `tests/unit/robotConcepts.test.ts` + performance rehearsal with the integrated model |
| M-7 | Budgets: ≤ 150 k tri, ≤ 60 draw calls, GLB ≤ 8 MB, loading without network | `renderer.info`; offline startup in E2E |
| M-8 | Passenger, follow (without moving the passenger), researcher and isometric views; changes logged | E2E |
| M-9 | Performance protocol of §4 run on the M2 with declared resolution and DPR; mean FPS and p95 in the report | `bench/results` |
| M-10 | Third-party material: none in `public/`, **nor in new tracked files**, and history review documented in `MANIFEST.md` | test (`git ls-files` ∩ patterns) + review |
| M-11 | Complete mission: choose counter → ask for guidance → follow → outcome → export (JSON with dictionary) | E2E |
| M-12 | **Decisive test**: robot arrives and passenger at `START-1` ⇒ attempt open, no success | E2E + Vitest |
| M-13 | Four reproducible outcomes: independent arrival, assisted arrival, wrong destination, abandonment; destination correction without erasing the previous error | Vitest + E2E |
| M-14 | Third destination (`CK-C`) added only through configuration: appears in the selector, generates a valid route, allows arrival and is identified in the export | parameterized E2E |
| M-15 | `waitZone` defined per counter; success by entry + dwell of `dwellSeconds` (declared assumption) | Vitest |
| M-16 | The route respects the robot width on straights, L-turns and narrow passages (fixtures) | Vitest |
| M-17 | Point inside the perimeter and unreachable ⇒ no route, UI warning and exported event | Vitest + E2E |
| M-18 | **P2 sector coverage**: (a) sector delimited by a `footprint` polygon with provenance; (b) complete inventory of islands and obstacles generated by the compiler (ID, type, provenance); (c) 1:1 correspondence of the inventory with the 3D scene (node with the same ID) and with the navigation grid (blocked cells derived from the same element). Physical geometry (all islands) kept separate from selectable destinations (`CK-A`/`CK-B` minimum; `CK-C` extensibility) | test that walks the inventory and checks presence in the scene graph and in the grid; test that a physical counter outside `destinations` does not appear in the selector |

## 6. Risks (updated)
- The git history already contains press photos (D-015 pending).
- No dimensions: the A/B route lengths are assumptions; this affects task times (declared in the data dictionary).
- 8 GB RAM: Blender (if approved) in batches, never alongside the demo.
- Recognizability depends on 3 elements (pillars, roof, signage); if performance falls short, shadows and furniture are degraded, not these.

## 7. Proposed execution order (after authorization)
1. P2 SVG with the delimited sector, all islands and obstacles, A/B as destinations, start, visible landmark and wait zones + compiler + inventory + tests (M-1…M-3, M-15…M-18).
2. Procedural fallback scene + adjusted robot + cameras + complete mission with the four outcomes and export (M-4, M-6, M-8, M-11…M-13).
3. Measured 2-min defense rehearsal (M-9) and third destination (M-14).
4. Only then, decide on Blender (M-5) and fine optimization (M-7).
