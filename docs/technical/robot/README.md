# Robot · engineering documentation

Drawings, models and data of the robot **Compañero** (concept B, D-024 and D-025), **derived from the implemented geometry** in `src/scene/robot/concepts/conceptB.ts`, version `7976663`. The provisional robot used in the academic report's cases (`8a91a40`) and the design evolution are also documented. No drawing or render redraws or modifies the robot: everything comes from running its original constructors ([`tools/docs/robot/`](../../../tools/docs/robot/)).

> The robot is an **in-house design of a virtual prototype**. It is neither the Incheon robot nor a manufacturable product. It has no modeled sensors, wheels, motors or battery ([CAPABILITIES.md](CAPABILITIES.md)).

## Sheets (A3, SVG + PDF; PNG only as a preview)

| Drawing | Content | Scale | Files |
|---|---|---|---|
| ROB-001 | Dimensioned general drawing: front elevation, side view and top view | 1:10 | [PDF](sheets/ROB-001.pdf) · [SVG](sheets/ROB-001.svg) · [PNG](sheets/ROB-001.png) |
| ROB-002 | Six first-angle orthographic views, with hidden lines | 1:20 | [PDF](sheets/ROB-002.pdf) · [SVG](sheets/ROB-002.svg) · [PNG](sheets/ROB-002.png) · [DXF](sheets/ROB-002.dxf) (evaluation) |
| ROB-003 | Exploded view of the 12 modeled parts and parts list | not to scale | [PDF](sheets/ROB-003.pdf) · [SVG](sheets/ROB-003.svg) · [PNG](sheets/ROB-003.png) |
| ROB-004 | Axonometric view with WebGL render and Cycles render | not to scale | [PDF](sheets/ROB-004.pdf) · [SVG](sheets/ROB-004.svg) · [PNG](sheets/ROB-004.png) |
| ROB-005 | Envelope, simulated collision footprint and observations OBS-1 to OBS-3 | 1:10 / 1:20 / 1:1 | [PDF](sheets/ROB-005.pdf) · [SVG](sheets/ROB-005.svg) · [PNG](sheets/ROB-005.png) |
| ROB-006 | Human-robot interface: front and back, and actual textures of the screens, label and pennant | 1:5 | [PDF](sheets/ROB-006.pdf) · [SVG](sheets/ROB-006.svg) · [PNG](sheets/ROB-006.png) |
| ROB-007 | Visual behavior per state (10 variants) and mission → look correspondence | not to scale | [PDF](sheets/ROB-007.pdf) · [SVG](sheets/ROB-007.svg) · [PNG](sheets/ROB-007.png) |
| ROB-008 | Functional architecture: implemented / not modeled / documented / proposals | not to scale | [PDF](sheets/ROB-008.pdf) · [SVG](sheets/ROB-008.svg) · [PNG](sheets/ROB-008.png) |
| ROB-009 | Provisional robot `8a91a40` (reduced drawing) | 1:10 | [PDF](sheets/ROB-009.pdf) · [SVG](sheets/ROB-009.svg) · [PNG](sheets/ROB-009.png) |
| ROB-010 | Evolution: phase 0 prototype, provisional robot, Faro and Compañero | 1:20 | [PDF](sheets/ROB-010.pdf) · [SVG](sheets/ROB-010.svg) · [PNG](sheets/ROB-010.png) |

Simulator / drawing / Blender validation: [VAL-ROB-001](../validation/robot/VAL-ROB-001.pdf) and [comparison.json](../validation/robot/comparison.json).

## Documents

| Document | Content |
|---|---|
| [COMPONENTS.md](COMPONENTS.md) | The 12 parts: geometry, envelope, center, material, function and code line (generated) |
| [DIMENSIONS.md](DIMENSIONS.md) | Dimensions computed on the geometry and compared with the design constants (generated) |
| [STATES.md](STATES.md) | Look in each state, read from the actual materials, and mission → look correspondence (generated) |
| [CAPABILITIES.md](CAPABILITIES.md) | Implemented, kinematics, oracle, HRI interface, not modeled, Incheon robot and proposals |
| [OBSERVATIONS.md](OBSERVATIONS.md) | OBS-1 mast, OBS-2 arc and OBS-3 panel comment (uncorrected) |
| [data/](data/) | Geometry extracted from the four robots, states, dimensions and illustrative exploded-view offsets (JSON) |
| [textures/](textures/) | Actual canvas textures of the screens, label and pennant, with their index per state |

## 3D models ([../models/robot/](../models/robot/))

| File | Content | Reproducibility |
|---|---|---|
| `companero_geometry.glb` | The 12 visible parts, base colors, no textures. **Geometric reference** | geometric: the hash stays the same on regeneration |
| `companero_<estado>.glb` (10) | The parts visible in that state, with the canvas textures | visual (system fonts) |
| `companero.blend` | Blender 5.3.1, with the collections *Original* (do not edit), *Estados* (states), *Despiece* (exploded view; offset linked duplicates) and *Estudio* (studio; cameras, lights, floor) | visual |
| `provisional_8a91a40.glb` | Robot of the academic reference, without the screen texture | geometric |
| `faro_geometry.glb` | Concept A, as a record | geometric |

The 13 GLBs pass the Khronos validator with **0 errors and 0 warnings** (informational notes only). The per-part envelopes of the GLB and of Blender match the source with a difference of **0.036 mm** ([comparison.json](../validation/robot/comparison.json)).

## Reference system

- **Robot:** +Y up, +Z forward and origin on the floor, at the center of the footprint. It is the same system in glTF.
- **Blender:** it imports with Z up, so (x, y, z) in glTF becomes (x, −z, y) in Blender.
- **Placement in the scene:** `RobotActor` (`src/scene/Actors.tsx`) places the robot at (plan x, 0, plan y) and rotates it with `rotation.y = π/2 − rumbo`, where the heading (rumbo) is measured in the plan (x east, y south).

## Regenerate

```bash
node --no-warnings tools/docs/robot/extract.ts      # data (JSON)
node --no-warnings tools/docs/robot/export-glb.ts   # geometric GLBs (Node)
node --no-warnings tools/docs/robot/browser.ts      # per-state GLBs, textures, WebGL renders, app screenshot
node --no-warnings tools/docs/robot/blender.ts      # .blend, silhouettes and Cycles renders (requires Blender)
node --no-warnings tools/docs/validation/robot-compare.ts
node --no-warnings tools/docs/robot/sheets.ts       # sheets ROB-001…010 and VAL-ROB-001
node --no-warnings tools/docs/robot/dxf.ts          # evaluation DXF
node --no-warnings tools/docs/robot/docs-md.ts      # COMPONENTS, STATES, DIMENSIONS
```

## Revision history (F.2)

| Revision | Date | Sheets | Change |
|---|---|---|---|
| A | 2026-12-12 | all | first release (phase B, English in phase E) |
| B | 2026-12-12 | ROB-008 | D6: deceleration of the kinematics box |
| B | 2026-12-13 | all except ROB-008 | F.2: title-block captions and provenance lines raised from 1.8–1.9 mm to 2.2 mm. ROB-005: the long scale value keeps «1:10» in bold and its qualifier in regular text inside its cell (it crossed the divider), and the «OBS-1» label sits outside the dashed envelope with a leader. No dimension or drawn line changes |
| C | 2026-12-13 | ROB-008 | F.2: the same title block; its notes record the E2 labels «what can be pressed» and «drive type (§2)» |

Checked with `tools/docs/validation/sheet-layout.ts` (`../validation/sheet-layout.json`): no overlap, no crossed cell, no text out of its box; smallest text 2.0 mm (5.7 pt).
