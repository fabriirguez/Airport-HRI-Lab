# Tools, formats and reproducibility

Engineering documentation of Airport HRI Lab (branch `docs/presentacion-ingenieria`). **None of these tools is part of the simulator.** The root `package.json` and its runtime dependencies do not change. The scripts live in `tools/docs/` and read `src/` without modifying it.

## 1. Tools

| Tool | Recorded version | Installation | Use |
|---|---|---|---|
| Node.js | 23.7.0 | already present (`engines: >=23.6`) | Runs the TypeScript scripts with native type stripping (`node --no-warnings archivo.ts`) |
| three.js | 0.187.0 | existing simulator dependency | Builds the actual objects (`buildConceptB`, `buildGrid`…), `Box3`, `EdgesGeometry`, `GLTFExporter` |
| Playwright + Google Chrome | 1.65.2 + Chrome 158 | existing development dependency | A3 PDF (`page.pdf`), PNG previews, canvas textures, textured GLB, WebGL renders |
| macOS `sips` | 316 | system | Rasterizes the PDF to check its printed scale; converts BMP ↔ PNG (occupancy maps, silhouettes). Temporary BMPs are deleted once read |
| Blender | 5.3.1 | `brew install --cask blender` (external, `/Applications/Blender.app`) | Imports the GLBs (glTF-Blender-IO included), saves `.blend` and renders with Cycles. Headless use: `Blender -b --factory-startup -P script.py` |
| gltf-validator (Khronos) | 2.0.0-dev.3.10 | `npm install` inside `tools/docs/` (isolated) | Validates the GLBs |
| mermaid | 12.4.1 | `npm install` inside `tools/docs/` (isolated) | Draws diagrams to SVG for the sheets. In Markdown, GitHub renders Mermaid natively |
| Python 3 + ezdxf | 3.13.1 + ezdxf 1.4.5 | temporary virtual environment **outside** the repository | Optional check (`audit`) of the evaluation DXFs. The DXFs are written without dependencies |

## 2. Conventions

- **Robot axes** (three.js): Y up, +Z forward, pivot on the floor at the center of the footprint.
- **T4 axes:** the floor plan uses (x east, y south) in meters; the 3D scene uses (x, height, y). Plans are drawn with north up; the ceiling plan is reflected (seen from below, oriented like the plan).
- **Blender:** Z up. The glTF importer converts Y-up to Z-up; the conversion is recorded when comparing envelopes.
- **Units:** **mm** in the robot drawings and **m** in the architectural ones, stated in the title block.
- **Projection:** ISO 5456-2, first-angle (European).
- **Sheets:**
  - A3 landscape (420 × 297 mm) with ISO 5457 frame, ISO 7200 title block and ISO 128-2 line types. Standard: [`validation/TPL-000-plantilla.pdf`](validation/TPL-000-plantilla.pdf).
  - Verified printed scale: the calibration square measures **100.03 mm** in the PDF rasterized at 11.8 pixels/mm.
  - The MediaBox written by Chrome is 1191.12 × 841.92 pt (420.20 × 297.01 mm), because of rounding to CSS pixels. The content is not scaled.
- **Identifiers:** `ROB-0xx` (robot), `T4-0xx` (terminal), `TPL-000` (template). Revisions start at A.
- **T4 sheets:** mandatory label «Reconstrucción didáctica propia · no es un plano oficial de Aena · commit 7976663» ("Own didactic reconstruction · not an official Aena drawing · commit …") and notes to the left of the title block. One scale bar for each scale on the sheet; the printed-scale check measures all of them.

## 3. Formats

| Resource | Formats | Notes |
|---|---|---|
| Technical sheets | **SVG** (vector source in mm), **A3 PDF**, PNG (preview only) | The revision date is part of the metadata, not the generation time |
| Editable drawings (evaluation) | DXF R12 (`$INSUNITS` = mm), layers VISIBLE, OCULTA (hidden), FANTASMA (phantom) and COTA (dimension) | Does not block the main formats |
| 3D models | **GLB** (binary glTF 2.0) per state; geometry-only GLB; `.blend` | They are editable mesh models, not manufacturing CAD. The textured T4 models and the T4 `.blend` are in a private release (§5) |
| Renders | PNG or JPEG (WebGL and Cycles) | Visual reproducibility |
| Data | JSON, CSV, Markdown | Envelopes, dimensions, coverage, manifest |
| Diagrams | Mermaid in Markdown; SVG inside the sheets | |

## 4. Reproducibility

Each generated resource is recorded in [`validation/manifest.json`](validation/manifest.json) with:
- path, format and size;
- SHA-256 of the output, and the inputs with their SHA-256;
- full source commit and tools commit, with the tree state;
- command, versions, units, axes, state or variant, parameters, date and limitations.

Reproducibility classes:
- **`geometric`**: data JSON, geometry-only SVG and GLB. The **same hash** is required on regeneration.
- **`visual`**: PDF (embedded fonts), PNG, WebGL and Cycles renders, GLB with canvas textures (system fonts rasterize differently on each machine). Binary equality is not required; it is checked with geometric tolerances: envelopes, silhouette IoU and measurements on the PDF.
- **`documentary`**: hand-written indexes and reports.

**Checking the manifest in a fresh clone or an audit copy (F.2, F-REP01).** `tools/docs/validation/manifest-check.ts` checks every output and every input it can reach. Three kinds of input live outside Git, and the check never treats their absence as a pass:
- **Private release** (`tools/docs/.cache/release/`): `gh release download docs-t4-models-c1 --dir tools/docs/.cache/release`. Until then, the check counts the three assets and their inputs as «not downloaded» and does not verify them.
- **Production build of `7976663`** (`tools/docs/.cache/final-dist/`, input of the 8 interface captures made in phase D). It cannot be rebuilt byte for byte: the frozen `vite.config.ts` stamps the build time (`builtAtUtc`) into the bundle, so a new `vite build` of the tag gives a different `index-*.js`. The exact build is the one of the delivery (`dist/` of the reference copy of `7976663`, SHA-256 of `assets/index-DWjMSljD.js` = `ca505511…5b47f39`). Copy it to `tools/docs/.cache/final-dist/` to verify those 8 entries. Without it, the check reports them as «INPUT absent» and fails.
- **Historical trees** (`{path, ref}` inputs): checked with `git cat-file` and resolved in any clone with the full history.

An audit copy without `.git` or without these folders cannot run the full check. It must say which inputs it could not verify, and why, instead of reporting the manifest as checked.

**Metadata of the PNG renders (F.3).** Blender writes into every PNG it renders the date and time, the render time, the frame, the camera, the scene and the path of the `.blend`, which includes the local user folder. So the bytes change on every run, while the pixels do not.
- `validation/blender-inspect.ts` turns that metadata off in Blender (`blender/inspect_blend.py`). Its PNGs are byte-identical from one run to the next.
- The masks of `robot/blender.ts` and `t4/blender.ts` are normalized after rendering: `node --no-warnings tools/docs/validation/png-metadata.ts --normalize <png…>`. Run it after those two generators. It removes only the text chunks, requires the decoded pixels to be identical (`lib/png.ts`), and records the step in the manifest entry, whose generator and inputs are kept.
- Without arguments, the tool checks that no tracked PNG keeps Blender metadata or a local path (`validation/png-metadata.json`).

## 5. Storage

- **Indicative budget:** 25 MB of new content in Git for all the documentation (Work, review of `6f84474`). Drawings, sources, scripts and compact models go into Git as long as they fit.
- **Measures to keep within it:** renders in JPEG, compressed `.blend`, 2000 px PNG previews, vector PDFs and hatching drawn as lines (a pattern fill made Chrome rasterize the sheet: T4-001 went from 536 to 167 KB).
- **Release assets.** The heavy T4 models (textured GLBs of the two scenarios and `terminal_t4.blend`) do not go into Git: they are published as assets of the release `docs-t4-models-c1` of the repository (own work; the repository was private when they were published), with their size and SHA-256 in [`models/t4/release.json`](models/t4/release.json) and in the manifest (`release` field). They are prepared in `tools/docs/.cache/release/` (ignored by Git) and downloaded with `node --no-warnings tools/docs/t4/release.ts --download`. `manifest-check.ts` checks their hashes when they have been downloaded and counts them as «sin descargar» ("not downloaded") when they have not. No Git LFS.

## 6. Risks

- **Hidden lines:** they are computed with a software z-buffer (0.5 mm per pixel for the robot; 0.01–0.06 m for the terminal). Nearly tangent edges may be misclassified over a short stretch; they are reviewed visually and recorded. In phase C a bug in polyline chaining that lost edges was fixed (see `docs/phases/DOCS_PHASE_C_REPORT.md`).
- **Fonts:** the canvas textures use system fonts; on another machine the screen texts may rasterize differently. The geometry does not change.
- **Blender:** the glTF importer may reorganize the hierarchy (empty nodes) and converts the materials to Principled BSDF. Envelopes are compared piece by piece; the Cycles look is not the WebGL look.
- **GPU:** the WebGL renders depend on the machine (MacBook Air M2, Chrome 158).

## 7. Running

```bash
node --no-warnings tools/docs/lib/invariants.ts           # the functional version remains intact
node --no-warnings tools/docs/audit/verify-audit.ts       # phase A: verified diagnosis
node --no-warnings tools/docs/sheet/template.ts           # phase A: TPL-000 template (SVG, PDF, PNG)
node --no-warnings tools/docs/traceability/build-coverage.ts  # coverage matrix (computed status)
```

Phase B (robot): see [robot/README.md](robot/README.md#regenerate). Blender in headless mode: `node --no-warnings tools/docs/robot/blender.ts [--samples 128] [--gpu]`. By default Cycles uses the **CPU**: on this Mac (M2, Blender 5.3.1, headless), the Metal device hung waiting for kernel compilation; the CPU render takes about 340 s for the `.blend`, the silhouettes and 5 renders.

Phase C (terminal): see [t4/README.md](t4/README.md#how-it-is-regenerated). The documentation page `tools/docs/web/terminal.html` mounts the actual `<Terminal>` component on the Vite server of `tools/docs/web/vite.config.ts` (port 5199, with React); the application is built unchanged in `tools/docs/.cache/app-dist` for the screenshots. Validation: `node --no-warnings tools/docs/validation/t4-compare.ts` and `node --no-warnings tools/docs/validation/robot-pdf-scale.ts --sheets <svg,…> --out <json>`. Full determinism: `node --no-warnings tools/docs/validation/determinism.ts --with-blender --with-browser`.

Phase D:

```bash
node --no-warnings tools/docs/validation/t4-compare.ts                              # unique identifiers, absences and correspondence
node --no-warnings tools/docs/validation/tests/t4-integrity.regression.ts            # 10 alterations of the GLB and of Blender detected
node --no-warnings tools/docs/t4/blender.ts --bboxes-only                            # Blender boxes and objects only (does not touch the release)
node --no-warnings tools/docs/apps/captures.ts                                       # interface screenshots (dist of 7976663, Chrome)
node --no-warnings tools/docs/diagrams/embed-architecture.ts                         # ARQ-*.mmd → docs/ARCHITECTURE.md
node --no-warnings tools/docs/diagrams/render-mermaid.ts docs/technical/diagrams/architecture/ARQ-*.mmd
node --no-warnings tools/docs/diagrams/verify-architecture.ts                        # diagrams and ARCHITECTURE.md against the code
node --no-warnings tools/docs/validation/tests/architecture-diagrams.regression.ts   # 16 introduced errors: all detected
node --no-warnings tools/docs/audit/floorplan-previews.ts                            # PNGs of docs/floorplans against their SVG
node --no-warnings tools/docs/validation/references.ts                               # links, anchors and #Lnn lines of all the Markdown
```

D6: the `t4-integrity` and `architecture-diagrams` regressions also run each new case with the tool as it was at the end of D5 (`8b4ef35`). To do so, they extract that tree with `git archive` into `tools/docs/.cache/before-8b4ef35/` (`tools/docs/lib/before.ts`) and record whether the defect passed before.

The commands of phases E and F will be added to this document and to `tools/docs/README.md` when they exist. The single command `npm run docs:build` arrives in phase F. The Blender steps are documented separately because they need the application installed.
