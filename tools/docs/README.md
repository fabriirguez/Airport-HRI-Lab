# tools/docs — generators of the engineering documentation

Scripts of the documentation branch (`docs/presentacion-ingenieria`). They **read** the simulator's real code and data
(`src/`, tagged `final-2026-12-11` = `7976663`) and write into `docs/technical/`. They never modify `src/`, `tests/`,
`floorplans/` or the root `package.json`; `lib/invariants.ts` checks it.

| Path | Purpose |
|---|---|
| `lib/env.ts` | Repo paths, git helpers, SHA-256, code-line lookup, tool versions |
| `lib/invariants.ts` | The functional version is untouched (tag, frozen paths, private references) — `node --no-warnings tools/docs/lib/invariants.ts` |
| `lib/manifest.ts` | Generation manifest `docs/technical/validation/manifest.json` |
| `lib/sources.ts` | Loads the real plan, check-in configuration and scenarios through the simulator's own schemas |
| `audit/verify-audit.ts` | Phase A: re-verifies every figure of the approved diagnosis |
| `traceability/inventory.ts`, `traceability/build-coverage.ts`, `traceability/links.json` | Documentation coverage matrix; status is computed from existing files |
| `sheet/sheet.ts`, `sheet/export.ts`, `sheet/template.ts` | A3 sheet standard (ISO 5457 / 7200 / 128-2), SVG → PDF/PNG, template TPL-000 |
| `validation/pdf-scale.ts` | Printed-scale check of a PDF (rasterised with macOS `sips`) |
| `lib/hlr.ts` | Hidden-line removal (software z-buffer) for orthographic views of the real meshes |
| `sheet/draw.ts` | View placement, ISO 129 dimensions, leaders, balloons, tables, embedded images |
| `robot/models.ts`, `robot/extract.ts`, `robot/dimensions.ts`, `robot/common.ts` | Robot builders (current, 8a91a40 via `git archive`, phase-0 proto), geometry/state extraction, dimensions from geometry |
| `robot/sheets.ts`, `robot/dxf.ts`, `robot/docs-md.ts` | Sheets ROB-001…010 and VAL-ROB-001, DXF evaluation, generated Markdown |
| `robot/export-glb.ts`, `robot/browser.ts`, `web/` | Geometry GLB in Node; per-state GLB, textures, WebGL renders and app capture in Chrome (Playwright) |
| `robot/blender.ts`, `blender/build_robot_blend.py` | Blender 5.3.1 (external): .blend, bounding boxes, silhouettes, Cycles renders |
| `diagrams/render-mermaid.ts` | Mermaid → SVG with the docs page (mermaid is a tools/docs devDependency) |
| `validation/glb.ts`, `validation/robot-compare.ts`, `validation/robot-pdf-scale.ts`, `validation/determinism.ts` | glTF validation, simulator/drawing/Blender correspondence, printed scale, byte-identical regeneration |

Isolated dependencies: `tools/docs/package.json` (`npm install` inside `tools/docs`). Scratch and historical sources go to
`tools/docs/.cache/` (ignored).

Run with Node ≥ 23.6 from the repo root, e.g. `node --no-warnings tools/docs/audit/verify-audit.ts`. See
`docs/technical/TOOLS.md` for tools, versions, formats and reproducibility classes.
