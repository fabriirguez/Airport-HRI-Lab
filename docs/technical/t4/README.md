# Terminal T4-P2 · architectural documentation

Drawings, models and data of the simulated T4 check-in sector, **obtained from the simulator's actual scene**: the `<Terminal>` component (`src/scene/Terminal.tsx`, and `src/scene/Checkin.tsx` in the check-in scenario) mounted on a documentation page, exported to GLB and drawn with hidden-line removal. Navigation is computed with the simulator's own code. Version `7976663` (`final-2026-12-11`); nothing in `src/` is modified.

> **Own didactic reconstruction. It is not an official Aena drawing.** The plan proportions come from our own measurements on a commercial catalog (T-12) and from two published dimensions (T-13, T-14). The heights, the roof, the pillars and the furniture are **simulation assumptions** (D-018, D-028, D-029). Every sheet carries this label.

## Sheets (A3, SVG + PDF; PNG only as a preview)

| Drawing | Content | Scale | Files |
|---|---|---|---|
| T4-001 | Schematic of the whole hall (islands R1–R10, drawn pillars, band and accesses) and delimitation of the simulated sector, based on our own measurements; table of measurements | 1:1000 | [PDF](sheets/T4-001.pdf) · [SVG](sheets/T4-001.svg) · [PNG](sheets/T4-001.png) |
| T4-002 | Dimensioned general plan of the A/B scenario (cut at 1.50 m), with the provenance of each floor plan element | 1:500 | [PDF](sheets/T4-002.pdf) · [SVG](sheets/T4-002.svg) · [PNG](sheets/T4-002.png) |
| T4-003 | Structure and roof: reflected ceiling plan, longitudinal profile and dimensioned Y-shaped pillar | 1:1000 · 1:500 · 1:200 | [PDF](sheets/T4-003.pdf) · [SVG](sheets/T4-003.svg) · [PNG](sheets/T4-003.png) |
| T4-004 | Check-in plan: counter numbering, blocks, queue belts, kiosks, departures board and destinations | 1:500 | [PDF](sheets/T4-004.pdf) · [SVG](sheets/T4-004.svg) · [PNG](sheets/T4-004.png) |
| T4-005 | South and west elevations, and interior elevation of the west face of I2 | 1:500 · 1:200 | [PDF](sheets/T4-005.pdf) · [SVG](sheets/T4-005.svg) · [PNG](sheets/T4-005.png) |
| T4-006 | Sections A-A (through island I2) and B-B (through the row of pillars) | 1:250 · 1:500 | [PDF](sheets/T4-006.pdf) · [SVG](sheets/T4-006.svg) · [PNG](sheets/T4-006.png) |
| T4-007 | Axonometric view without the roof and comparison of views: WebGL, Blender Cycles and the actual application | not to scale | [PDF](sheets/T4-007.pdf) · [SVG](sheets/T4-007.svg) · [PNG](sheets/T4-007.png) |
| T4-008 | Occupancy maps of the robot and of the passenger in A/B and in check-in | 1:1000 · 1:250 | [PDF](sheets/T4-008.pdf) · [SVG](sheets/T4-008.svg) · [PNG](sheets/T4-008.png) |
| T4-009 | A* routes of the robot and of the passenger: A/B versus check-in | 1:500 | [PDF](sheets/T4-009.pdf) · [SVG](sheets/T4-009.svg) · [PNG](sheets/T4-009.png) |
| T4-010 | Comparison of the model with our own measurements of T-12 (measurements and accesses) | 1:1000 | [PDF](sheets/T4-010.pdf) · [SVG](sheets/T4-010.svg) · [PNG](sheets/T4-010.png) |
| T4-011 | Detail of block 796–799 (destination of the check-in task) and passenger avatar | 1:100 · 1:50 | [PDF](sheets/T4-011.pdf) · [SVG](sheets/T4-011.svg) · [PNG](sheets/T4-011.png) |

Floor plan / scene / Blender validation: [../validation/t4/comparison.json](../validation/t4/comparison.json), with its regressions [blender-regression.json](../validation/t4/blender-regression.json) and [../validation/gltf-regression.json](../validation/gltf-regression.json).

## Documents

| Document | Content |
|---|---|
| [DIMENSIONS.md](DIMENSIONS.md) | 28 dimensions measured on the meshes, with their class (documented, inferred, didactic, assumption, implemented), their basis and their reference range (generated) |
| [NAVIGATION.md](NAVIGATION.md) | Grids and A* routes of the two scenarios and effect of the furniture (generated) |
| [OBSERVATIONS.md](OBSERVATIONS.md) | T4-OBS-1 to T4-OBS-4, measured on the geometry, uncorrected (generated) |
| [T4-OBS-3_NOTA.md](T4-OBS-3_NOTA.md) | Note for the academic report, the presentation and the check-in screenshots: raised block signs without text (affected versions, what is visible, possible effect on wayfinding) |
| [SOURCES.md](SOURCES.md) | Sources used, what is taken from each one and reproduction permissions |
| [data/](data/) | Mesh inventories of the scene ([A/B](data/scene-ab.inventory.json), [check-in](data/scene-facturacion.inventory.json)), [navigation](data/navigation.json), [T-12 schematic in meters](data/t12-schematic.json) and [dimensions](data/t4.dimensions.json) |

## 3D models ([../models/t4/](../models/t4/))

| File | Content | Where | Reproducibility |
|---|---|---|---|
| `terminal_ab_geometry.glb` | A/B scene: 169 meshes, base colors, no textures. **Geometric reference** | Git | geometric: identical hash on regeneration |
| `terminal_facturacion_geometry.glb` | Check-in scene: 205 meshes, with furniture | Git | geometric |
| `passenger_avatar.glb` | Passenger avatar of the observation and researcher views | Git | geometric |
| `terminal_ab_textured.glb`, `terminal_facturacion_textured.glb` | The same scenes with canvas textures (floor, bamboo, signs, number strips, flight board) | private release `docs-t4-models-c1` | visual |
| `terminal_t4.blend` | Blender model with both scenarios and a studio collection | private release `docs-t4-models-c1` | visual |

The heavy files are not in Git because of the size budget; their version, bytes and SHA-256 are in [../models/t4/release.json](../models/t4/release.json) and in the manifest. They are downloaded with `node --no-warnings tools/docs/t4/release.ts --download` (requires access to the repository while it is private).

The scene's hemisphere and ambient lights do not exist in glTF and are not exported. Renders: [../renders/webgl/](../renders/webgl/) (`t4_*`), [../renders/cycles/](../renders/cycles/) (`t4_*`) and application screenshots in [../renders/app/](../renders/app/) (`app_passenger_*`).

## How it is regenerated

```bash
node --no-warnings tools/docs/t4/browser.ts        # actual scene in Chrome: inventories, GLB, WebGL renders, silhouettes, app screenshots
node --no-warnings tools/docs/t4/data.ts           # destinations, grids and A* routes with the simulator code; T-12 in meters
node --no-warnings tools/docs/t4/blender.ts        # Blender (external tool): .blend, boxes, silhouettes and Cycles
node --no-warnings tools/docs/t4/sheets.ts         # sheets T4-001…T4-011 (SVG, PDF, PNG)
node --no-warnings tools/docs/t4/docs-md.ts        # DIMENSIONS, NAVIGATION, OBSERVATIONS
node --no-warnings tools/docs/t4/release.ts        # hashes of the release files (--publish creates or updates it)
node --no-warnings tools/docs/validation/t4-compare.ts
```

The sheet SVGs without embedded images, the geometry GLBs, the inventories and the navigation data are **geometric** (identical bytes on regeneration); the PDFs, PNGs, renders and Blender files are **visual**.

## Revision history (F.2)

| Revision | Date | Sheets | Change |
|---|---|---|---|
| A | 2026-12-12 | all | first release (phase C, English in phase E) |
| B | 2026-12-13 | all | F.2: title-block captions 2.2 mm; drawing and table texts of 1.8–1.95 mm raised to 2.0 mm (T4-002, T4-007, T4-008, T4-009, T4-010, T4-011). T4-004 and T4-011, note 2: the counter numbering is didactic (D-028), the airlines and flights are fictitious (it said «fictitious» for all). T4-009: «8-neighbor». T4-011: the 1:50 scale bar of the avatar moves down 6 mm, out of the «Ø0.44» dimension. No dimension or drawn line changes |

Checked with `tools/docs/validation/sheet-layout.ts` (`../validation/sheet-layout.json`): no overlap, no crossed cell, no text out of its box; smallest text 2.0 mm (5.7 pt).
