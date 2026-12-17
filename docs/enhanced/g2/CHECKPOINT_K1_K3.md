# Enhanced G.2 · visual checkpoint K1–K3 (roof, tree, facade)

> **Superseded** by [ENHANCED_G2_PILOT_REPORT.md](../../phases/ENHANCED_G2_PILOT_REPORT.md): the art direction was approved on 2026-12-16 and the pilot completed (K4–K6, in context). The station images below were regenerated with the complete pilot; the checkpoint images as reviewed are in commit `a257dba`.

Date: 2026-12-16 · Branch `enhanced/g2-architectural-pilot` (from the integration branch at `e2acacf`) · Master Plan v1.0 §13 · **Checkpoint for the art-direction review: K4–K6 are not started.**

## Try it
```bash
git switch enhanced/g2-architectural-pilot
npm ci && npx vite build && npx vite preview --port 4173 --host 127.0.0.1
# http://127.0.0.1:4173/?view=enhanced-pilot                    pilot, station CS-1 (buttons: Legacy / Enhanced, CS-1 · CS-5 · CS-6 · G-1)
# http://127.0.0.1:4173/?view=enhanced-pilot&variant=legacy     the same station in v1.0
# rebuild the kit from its Blender sources (Blender 5.3.1) and check it is byte-identical:
npm ci --prefix tools/enhanced && node --no-warnings tools/enhanced/build-assets.ts --check
# captures: node --no-warnings tools/enhanced/capture-pilot.ts http://127.0.0.1:4173
```

## What is in the section (x 29–65 m)
| Module | Content | Triangles | GLB | Checks (§5.11) |
|---|---|---|---|---|
| K1 `roof_bay` × 2 (x0 = 29, 47) | one 18 m period of the v1.0 wave, 80 m deep: own procedural bamboo (100 mm slats, T-21; base colour + normal, 1024², 184 KB), skylights cut on the crest (v1.0 layout) with wells, diffusers and frames, steel ribs every 9 m, light strips over the void bands | 14,892 | 316 KB | B: lowest point 11.30 m; underside within roofY ± 0.003 m; seam between bays 0 mm |
| K2 `ytree_base` + `ytree_upper` on PY-2 | G.1 base unchanged (`09626bde…`); v1.0 trunk 0.38 → 0.30 m up to 7 m, node, four tapered arms that now reach the ceiling with bearing plates; v1.0 gradient colour of its x (`#efb04a`), applied per instance | 888 + 1,776 | 9 + 15 KB | A: trunk within the PY-2 circle (0.38 ≤ 0.62 m); arms above 7 m |
| K3 `facade_s2`, `facade_s3` | glazing trimmed to the roof (T4-OBS-2); primary mullions on the 9 m grid and at the ends (D-042), secondary every 3 m, transom at 3.2 m, sill | 370 / 822 | 8 / 10 KB | A: within the glass rectangle of S-2 / S-3 (excess 0.0004 m ≤ 0.02) |

Everything else is the v1.0 `<Terminal>`, **mounted unchanged**: in the pilot variant PY-2, S-2 and S-3 are hidden and the v1.0 roof is clipped inside x 29–65. Plan, grid, navigation, collisions and check-in configuration are untouched; the kit is placed by the plan resolver from the plan JSON. glTF-Validator: 0 errors / 0 warnings on every module; the whole kit is 359 KB.

## Before / after (Chrome 159, real GPU, 1600 × 1000 @ DPR 1, fov 70°, same station)
| Station | Legacy (v1.0) | Pilot |
|---|---|---|
| CS-1 · START-1, eye 1.60 m, north | ![](pilot-CS-1-legacy.jpg) | ![](pilot-CS-1-enhanced.jpg) |
| CS-5 · foot of PY-2, up to the roof | ![](pilot-CS-5-legacy.jpg) | ![](pilot-CS-5-enhanced.jpg) |
| CS-6 · by the facade, south | ![](pilot-CS-6-legacy.jpg) | ![](pilot-CS-6-enhanced.jpg) |
| G-1 · general view (review only) | ![](pilot-G-1-legacy.jpg) | ![](pilot-G-1-enhanced.jpg) |

Blender 5.3.1 (Cycles, CPU): ![](roof_bay-blender-cycles.jpg) ![](ytree_upper-blender-cycles.jpg) ![](facade_s3-blender-cycles.jpg)

## Checked so far
| Item | Result |
|---|---|
| Geometry sources | unit tests: kit roof = `roofY` of `Terminal.tsx`; bay = one period, depth = plan height, v1.0 skylight/rib/strip layout; PY-2 trunk, reach and colour; facades span their glass elements; placements from the plan |
| Tests | typecheck OK · unit **278/278** (271 + 7) · Enhanced E2E (G.1 spec) 3/3; the pilot E2E comes after the checkpoint |
| Reproducibility | `build-assets.ts --check`: manifest and 5 GLBs byte-identical |
| Offline | 0 external requests (all captures) |
| Memory | legacy → pilot → legacy, twice on one page: geometries 80 → 114 → **80**, textures 16 → 20 → **16**, kit registry empty after each release |
| Documentation checks | references 0 broken · translation 74/74 · architecture 188/188 · `manifest-check.ts` the 6 expected divergences (EN-OBS-7) |
| No local paths | the factory UI of Blender keeps a File Browser whose directory is the user's home, and `ytree_base.blend` of G.1 carried it; the script now clears it before saving and every kit `.blend` was rebuilt without it (GLBs unchanged). The academic `docs/technical/models/robot/companero.blend` has the same field; it is frozen academic evidence and is **not** changed here |
| Cost at the stations (renderer counters, informative) | pilot vs legacy: calls 38–86 vs 40–82, triangles 55–63 k vs 24–30 k, programs 16–20 vs 7–9. The pilot view does not batch the legacy scene, so these are not the §8.2 figures: the benchmark (GN-1) runs in context after the checkpoint |

## For the review
- Bamboo tone and slat contrast; rib section (now 0.16 × 0.30 m, flush with the ceiling); skylight style (well + frame).
- Facade: 9 m primary + 3 m secondary mullions, one transom, glass tint.
- Tree: arms meeting the ceiling with plates (v1.0 stopped 0.41 m short).
- Known, by design of a section pilot: in wide views the v1.0 roof continues outside x 29–65 and the seam is visible; lighting is the v1.0 lights plus an own code-generated environment on the kit materials only (no baked AO yet).

Next, after the review: K4 island I2 and furniture, K5 floor, K6 Compañero materials, in-context integration, minimal HRI invariance tests, geometric validation of the section, GN-1…GN-7 and `docs/phases/ENHANCED_G2_PILOT_REPORT.md`.
