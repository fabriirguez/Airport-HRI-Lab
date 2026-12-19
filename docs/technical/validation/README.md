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

## Phase F.2 (audit corrections)

| File | Content |
|---|---|
| [sheet-layout.json](sheet-layout.json) | Layout and legibility of the 22 sheets and the template, measured in Chrome on the SVG: overlaps, title-block cells crossed, text out of its box or frame, and the effective height of every text. Every check covers the texts of the embedded diagram of ROB-008 (since the Codex review of F.2, F2R-6), and a synthetic sheet is measured first as a self-test |
| [blender-inspection.json](blender-inspection.json) · [blender-inspection/](blender-inspection/) | The two original `.blend` files opened from copies: collections, objects, materials, images, cameras and lights; robot meshes and T4 groups against the boxes recorded when they were built, the real builder and the release GLBs; new Workbench views |
| [t4/blender_bboxes_from_blend.json](t4/blender_bboxes_from_blend.json) · [t4/comparison-from-blend.json](t4/comparison-from-blend.json) | The full T4 comparison run again with the Blender boxes measured in F.2 from the `.blend` itself |
| [t4/ef1-routes.json](t4/ef1-routes.json) | E-F1: the recorded route lengths of proposal C and the final ones, explained by D-022 on the same plan |
| [final-validation-regression.json](final-validation-regression.json) | E3/E4/F.2 and the Codex review of F.2: negative regression of the README and originals checks, and of the harness that runs earlier tools |

## Phase F.3 (final validation)

| File | Content |
|---|---|
| [png-metadata.json](png-metadata.json) | Text chunks of every tracked PNG; the 12 Blender PNGs normalized (metadata removed, decoded pixels identical); no PNG keeps Blender metadata or a local path |
| [f3/](f3/) | Evidence of the runs on clean clones of `7976663`: unit tests ([unit-vitest.json](f3/unit-vitest.json), JUnit), end-to-end report of the definitive run ([e2e-report.json](f3/e2e-report.json), 122/122) and per requested item ([e2e-by-item.json](f3/e2e-by-item.json)), [analysis of the failures under load](f3/e2e-failures-analysis.md), functional defense rehearsal ([rehearsal.json](f3/rehearsal.json)) and its [backup session](f3/defense-backup-session-ab.json), performance rehearsal (A/B and check-in), and the clean build against the delivery build ([build-vs-delivery.json](f3/build-vs-delivery.json)) |

## Phase F.4 (closure)

| File | Content |
|---|---|
| [github-presentation.json](github-presentation.json) | GitHub's rendering of both READMEs (authenticated API) checked against the tree of the same commit: images, light/dark sources, links, anchors, Mermaid, repository settings and «Cite this repository» |

## Frozen Academic evidence and live records (publication of the Enhanced Edition, 2026-12-19)

Since the Enhanced Edition shares the repository with the Academic Edition, the manifest holds two kinds of entries. **Frozen evidence** was generated at the functional tag `final-2026-12-11` (`7976663`) or from inputs that only the Academic Edition has (the figures of its READMEs, `facts.json`); where the Enhanced Edition changed those inputs by design (`src/sim/mission/mission.ts`, `src/apps/passenger/PassengerApp.tsx`), the recorded input hashes no longer match the working tree. Those entries are listed, each with its reason, in [`manifest-frozen.json`](manifest-frozen.json); `manifest-check.ts` prints their divergences under «frozen», keeps them and does not regenerate them. **Live records** describe the current documentation (README checks and previews, references, architecture verification, GitHub presentation, the final regression) and must match: their divergences are «live» and fail the check. Nothing is deleted or hidden; the frozen files can be regenerated exactly from the tag (`docs/DEFENSE_GUIDE.md`, `docs/technical/TOOLS.md`).

