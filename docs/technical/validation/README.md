# Validation and traceability

| File | Content |
|---|---|
| [manifest.json](manifest.json) | Generation manifest: each resource with its inputs, commit, command, versions, reproducibility class and SHA-256 |
| [COVERAGE.md](COVERAGE.md) · [coverage.json](coverage.json) · [coverage.csv](coverage.csv) | Documentation coverage matrix. The status is computed from the existing files |
| `tools/docs/validation/manifest-check.ts` | Checks the SHA-256 of all the outputs and inputs of the manifest and their git references |
| [determinism.json](determinism.json) | Resources of class `geometric` regenerated with an identical hash. Only those rewritten in that run count; with `--with-blender` Blender is included |
| [audit-verification.json](audit-verification.json) | Verification of the diagnosis (phase A) |
| [TPL-000-plantilla.pdf](TPL-000-plantilla.pdf) · [TPL-000-scale-check.json](TPL-000-scale-check.json) | A3 sheet standard and calibration of the printed scale |
| [robot/VAL-ROB-001.pdf](robot/VAL-ROB-001.pdf) | Simulator / drawing / Blender correspondence sheet |
| [robot/comparison.json](robot/comparison.json) | Per-part envelopes (source, GLB and Blender), silhouette IoU, drawing lines versus geometry, and glTF validator |
| [robot/pdf-scale.json](robot/pdf-scale.json) · [robot/pdf-scale-regression.json](robot/pdf-scale-regression.json) | Printed scale measured in the published PDFs of ROB-001, ROB-002, ROB-005 and ROB-009, and negative regression (exit code 1 for a false scale) |
| [t4/comparison.json](t4/comparison.json) · [t4/pdf-scale.json](t4/pdf-scale.json) | Phase C: floor plan ↔ scene element by element, scene ↔ Blender in full (64/64 groups), silhouettes, grids and routes; printed scale of the 16 scale bars of the T4 |
| [t4/blender-regression.json](t4/blender-regression.json) · [gltf-regression.json](gltf-regression.json) · [hlr-chain-regression.json](hlr-chain-regression.json) | C8 regressions: group missing in Blender (roof and unnamed group), glTF error hidden by a truncated report, and edge chaining on A → B → A paths |
| [t4/integrity-regression.json](t4/integrity-regression.json) | Phase D: GLB and Blender alterations detected with structured output. D1 contributed 10 (duplicate identifiers, missing groups, panes, queue-belt rows, posts, kiosks and merged meshes); D6 fixes 2 and adds 10 more (missing belt, floor, corrupt GLBs, rings, number of meshes, duplicates at any depth, .NNN suffix, empty object), with the result of the previous tool |
| [architecture-verification.json](architecture-verification.json) · [architecture-regression.json](architecture-regression.json) | Phase D: diagrams ARQ-01…ARQ-13 and `docs/ARCHITECTURE.md` against the code, with the transitions observed by running the actual mission and the measured deceleration. The regression introduces errors on purpose: 16 in D2 and 15 more in D6, the latter with the result of the previous verifier, plus the explorer's evidence on `not_started → open` |
| [references.json](references.json) | Phase D: links, anchors and `#Lnn` references of all the Markdown files |
| [floorplan-previews.json](floorplan-previews.json) | Phase D: PNG previews of `docs/floorplans/` against their SVG |
| `robot/webgl_*`, `robot/blender_*` | Silhouettes and orthographic views at 1 px = 1 mm (WebGL and Blender), with the Blender envelopes |

## Phase E (README)

| File | Content |
|---|---|
| [readme-check.json](readme-check.json) | Phase E: checks of `README.md` and `README.es.md`: correspondence of the two languages, figures against `docs/assets/readme/facts.json`, images and alt texts, captions, links and anchors, sizes and duplicates |
| [readme-preview.json](readme-preview.json) · [readme-preview/](readme-preview/) | Phase E: both READMEs rendered by the GitHub Markdown API in Chrome, light and dark, at 1280 px and 390 px: broken images, diagram, logo chosen by `<picture>`, horizontal overflow; screenshots |
