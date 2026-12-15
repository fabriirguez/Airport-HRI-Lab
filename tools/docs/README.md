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
| `validation/pdf-scale.ts` | Printed-scale check of a PDF (rasterized with macOS `sips`) |
| `lib/hlr.ts` | Hidden-line removal (software z-buffer) for orthographic views of the real meshes |
| `sheet/draw.ts` | View placement, ISO 129 dimensions, leaders, balloons, tables, embedded images |
| `robot/models.ts`, `robot/extract.ts`, `robot/dimensions.ts`, `robot/common.ts` | Robot builders (current, 8a91a40 via `git archive`, phase-0 proto), geometry/state extraction, dimensions from geometry |
| `robot/sheets.ts`, `robot/dxf.ts`, `robot/docs-md.ts` | Sheets ROB-001…010 and VAL-ROB-001, DXF evaluation, generated Markdown |
| `robot/export-glb.ts`, `robot/browser.ts`, `web/` | Geometry GLB in Node; per-state GLB, textures, WebGL renders and app capture in Chrome (Playwright) |
| `robot/blender.ts`, `blender/build_robot_blend.py` | Blender 5.3.1 (external): .blend, bounding boxes, silhouettes, Cycles renders |
| `diagrams/render-mermaid.ts` | Mermaid → SVG with the docs page (mermaid is a tools/docs devDependency) |
| `t4/browser.ts`, `web/terminal.html`, `web/terminal.tsx`, `web/vite.config.ts` | C: mounts the real `<Terminal>` in Chrome; inventories, geometry/textured GLBs, passenger avatar, WebGL renders, plan silhouettes, app captures |
| `t4/scene.ts`, `t4/data.ts`, `t4/common.ts`, `t4/sheets.ts`, `t4/docs-md.ts` | C: GLB → world meshes; destinations, grids and A* routes with the simulator's code, T-12 own measurements in meters; sheets T4-001…011; generated Markdown |
| `t4/blender.ts`, `blender/build_t4_blend.py`, `t4/release.ts` | C: Blender (.blend, boxes, silhouettes, Cycles); heavy models recorded and published as private release assets |
| `lib/raster.ts` | PNG masks via `sips` (temporary BMPs removed), IoU |
| `validation/glb.ts`, `validation/robot-compare.ts`, `validation/t4-compare.ts`, `validation/robot-pdf-scale.ts`, `validation/determinism.ts`, `validation/manifest-check.ts` | glTF validation, simulator/drawing/Blender correspondence (robot, T4), printed scale of every scale bar, byte-identical regeneration, manifest hashes |
| `lib/markdown.ts`, `validation/references.ts` | D: GitHub heading slugs, link / anchor / `#Lnn` checks of every Markdown file |
| `validation/tests/t4-integrity.regression.ts` | D: duplicate identifiers and missing glass, panes, belt rows, posts, kiosks and merged meshes must be detected (structured `ok: false`, exit 1) |
| `apps/captures.ts` | D: interface captures of the final build (reused media-pack images + new Playwright captures of the 7976663 dist) |
| `diagrams/explore-mission.ts`, `diagrams/verify-architecture.ts`, `diagrams/embed-architecture.ts`, `validation/tests/architecture-diagrams.regression.ts` | D: runs the real MissionSim (seeded, panel buttons / API) to observe every transition; verifies the ARQ diagrams and ARCHITECTURE.md against the code; embeds the diagrams; negative regression |
| `lib/before.ts` | D6: runs a tool as it was at an earlier commit (default 8b4ef35) on the same inputs, so a regression can show that a defect used to pass |
| `audit/floorplan-previews.ts` | D: committed PNG previews of `docs/floorplans/` compared with their SVG rasterized in Chrome. E: `--write <png> …` rewrites the named previews from their SVG and records them |
| `i18n/preserve-es.ts`, `i18n/check-translation.ts`, `i18n/remap-anchors.ts`, `i18n/retext-json.ts`, `i18n/TRANSLATION_BRIEF.md`, `i18n/CODE_TRANSLATION_BRIEF.md` | E (D-035): Spanish originals kept in `docs/history/es/`; mechanical check of each translation against its original; anchors of translated headings remapped; descriptive fields of three JSON outputs of the browser generators rewritten in English, the other fields compared with `b98294b` (E2, C-4); the briefs given for the translation |
| `i18n/check-originals.ts` | E2: every Spanish original in `docs/history/es/` byte-identical to `b98294b`; the text added in phase E to the phase D report kept in its addendum. E3: against the inventory derived from `b98294b` (missing, modified, unexpected files, missing translation) |
| `readme/facts.ts`, `readme/identity.ts`, `readme/check-readme.ts`, `readme/preview.ts` | E: figures of the READMEs computed from the evidence; mark, logos, badges and palette; checks of both READMEs (correspondence, figures, images, links, sizes, duplicates); rendering through the GitHub Markdown API in light/dark and desktop/mobile; E2: citation built from `CITATION.cff` and no corrected claim back (`check-readme.ts`) |
| `validation/sheet-layout.ts` | F.2: layout and legibility of the 22 sheets and the template in Chrome (overlaps, crossed title-block cells, text out of its box or frame, effective text heights), embedded diagrams included, after a self-test on a synthetic sheet |
| `blender/inspect_blend.py`, `validation/blender-inspect.ts` | F.2: the original `.blend` files opened from copies (never saved): contents, boxes against the build record, the builder and the GLB, Workbench views |
| `validation/ef1-routes.ts` | F.2: E-F1, the route lengths of proposal C and the final ones, with the tool of `33b6186` and only `astar.ts` of `8a91a40` |
| `readme/claims.ts`, `validation/tests/final-validation.regression.ts` | E3/E4: `CITATION.cff` parsed as YAML (`yaml`) and checked as CFF, citation and author line from every author, in order; the draw-call statements checked against an allowlist of approved sentences (not a general semantic check); earlier tools run with a fresh report and exit code required; claims corrected in E2, including the reading of the draw-call maximum; negative regression of the originals inventory, the authors and the draw calls, with the tools of `bad4ddf` run on the same alterations |
| `lib/png.ts`, `validation/png-metadata.ts` | F.3: PNG chunks, removal of the text chunks and hash of the decoded pixels; normalization of the Blender metadata of the committed PNGs, with the pixels checked identical |
| `validation/f3-rehearsal.ts` | F.3: functional defense rehearsal on the production build of a clean clone of `7976663` (mission, robot states, researcher view, export, replay, the five interfaces) |
| `validation/reproducibility.ts` | F.3: full regeneration with the documented commands in an isolated worktree, and each output classified as binary, metadata, pixels, geometric or different |
| `validation/f3-e2e-map.ts`, `validation/f3-collect.ts` | F.3: the requested functional items mapped on a real end-to-end report; the evidence of the clean-clone runs copied into `docs/technical/validation/f3/` and recorded (scratch paths replaced by «<scratch>», originals in the evidence package) |
| `validation/github-presentation.ts` | F.4: the GitHub rendering of both READMEs, read through the authenticated API, checked against the tree of that commit (images, light/dark sources, links, anchors, Mermaid, settings, CITATION.cff on the default branch) |
| `video/record-demo.ts`, `video/compose-demo.ts` | Demonstration video of the Academic Edition v1.0: the technical demonstration recorded on the production build of a clean clone of `7976663` (passenger driven by the script, `?test=automated`; frames of 1920 × 1080 with their timestamps), then cut between named marks at constant 30 fps, with titles and fades in the identity of the repository, into an H.264 MP4 for the release `academic-edition-v1.0`; the README thumbnail is a frame of that MP4 |
| `readme/branding.ts` | Branding (2026-12-15): the illustration supplied by the author (`docs/assets/branding/source/`, checked by SHA-256) made opaque, scaled to 640 px with transparent rounded corners for the top of both READMEs (one PNG, both themes), and the 1280 × 640 social preview; all recorded in the manifest |
| `readme/evidence.ts`, `validation/tests/readme-evidence.regression.ts` | E2: the unit-test figures only from a Vitest run made now that passed every test (C-1); the e2e listing with the list reporter only, without touching `test-results/e2e-report.json` (C-2); negative regression of C-1, C-2 and C-4 with the behavior of `5d02ab8` recorded (E3: C-4 through `retextFile()`, the real write path of `i18n/retext-json.ts`) |

Isolated dependencies: `tools/docs/package.json` (`npm install` inside `tools/docs`): `mermaid`, `gltf-validator` and, since E4, `yaml` (2.9.1, used by `readme/claims.ts` to read `CITATION.cff`). Scratch and historical sources go to
`tools/docs/.cache/` (ignored).

Run with Node ≥ 23.6 from the repo root, e.g. `node --no-warnings tools/docs/audit/verify-audit.ts`. See
`docs/technical/TOOLS.md` for tools, versions, formats and reproducibility classes.
