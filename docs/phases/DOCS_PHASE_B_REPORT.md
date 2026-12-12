# Phase B report (engineering documentation) — Robot

Date: 2026-12-12 · Status: **under review** (human review gate before phase C) · Branch `docs/presentacion-ingenieria` · Source geometry: `final-2026-12-11` (`7976663`).

## 1. Objectives and acceptance criteria

| ID | Criterion | Result | Evidence |
|---|---|---|---|
| B-1 | Geometry extracted by running the real builders, without redrawing | met: 4 models (Compañero, Faro, provisional `8a91a40`, phase 0 prototype) | `robot/data/*.geometry.json` |
| B-2 | Dimensioned general drawing and six views (front, rear, sides, top and bottom) with hidden lines | met | ROB-001 (1:10), ROB-002 (1:20) |
| B-3 | Exploded view of the parts actually modeled, with a parts list and the line of code of each part | met: 12 parts | ROB-003, `robot/COMPONENTS.md` |
| B-4 | Axonometric view | met | ROB-004 |
| B-5 | Envelope and simulated collision; visible geometry versus collision footprint | met | ROB-005, `robot/DIMENSIONS.md` |
| B-6 | HRI interface and visual states | met: 10 variants read from the materials | ROB-006, ROB-007, `robot/STATES.md` |
| B-7 | Layered functional architecture, without presenting unmodeled components as existing | met | ROB-008, `robot/CAPABILITIES.md` |
| B-8 | GLB per state with textures, `.blend`, WebGL and Cycles renders | met: 13 GLB, `.blend`, 25 WebGL renders (20 per state, 4 in 3/4 view and 1 of Faro), 5 Cycles renders and an app screenshot | `models/robot/`, `renders/` |
| B-9 | Provisional robot: reduced drawings, dimensions and GLB; evolution of the design | met | ROB-009, ROB-010, `provisional_8a91a40.glb` |
| B-10 | Simulator / drawing / Blender comparison | met (§3) | VAL-ROB-001, `validation/robot/comparison.json` |
| B-11 | Defects documented without correcting them | met: OBS-1 to OBS-3, measured | `robot/OBSERVATIONS.md`, ROB-005 |
| B-12 | Robot coverage matrix at 100% | met: 25 of 25 robot elements «cubierto» ("covered") | `validation/COVERAGE.md` |
| B-13 | Invariants: `src/`, `tests/` and configuration identical to the tag; `typecheck` and tests green | met | §3 |
| B-14 | Indicative budget of 12 MB for B | **exceeded**: 14.7 MB (A + B = 15.1 MB; the indicative total is 25 MB) | §6 |

## 2. Changes made

Only new or regenerated files in `docs/technical/`, `tools/docs/` and `docs/phases/`. `src/`, `tests/`, `floorplans/`, `package.json` and the configuration do not change.

- **Tools** (`tools/docs/`):
  - `lib/hlr.ts`: hidden-line removal with a software z-buffer;
  - `robot/`: models, extraction, dimensions, GLB, browser, Blender, sheets, DXF and documents;
  - `web/`: documentation page outside the application;
  - `blender/build_robot_blend.py`;
  - `diagrams/render-mermaid.ts`;
  - `validation/`: GLB, comparison, determinism and printed scale;
  - isolated `package.json`, with `gltf-validator` and `mermaid` as development dependencies.
- **Documentation** (`docs/technical/`):
  - `robot/`: README, COMPONENTS, DIMENSIONS, STATES, CAPABILITIES, OBSERVATIONS, `data/`, `textures/`, `sheets/` (ROB-001 to ROB-010 in SVG, PDF and PNG, and ROB-002 in DXF);
  - `models/robot/`, `renders/{webgl,cycles,app}/`, `diagrams/robot-functional-architecture.{mmd,svg}`, `validation/robot/`.
- **External tool:** Blender 5.3.1, already installed in phase A.

## 3. Checks run (actual output)

```
$ node --no-warnings tools/docs/validation/robot-compare.ts
front    IoU 0.9995 · líneas del plano sobre la geometría 100.00 % · contorno dibujado 99.26 %
leftSide IoU 0.9993 · líneas del plano sobre la geometría 100.00 % · contorno dibujado 99.53 %
top      IoU 0.9984 · líneas del plano sobre la geometría 100.00 % · contorno dibujado 100.00 %
envolventes: GLB máx. 0.036 mm · Blender máx. 0.036 mm (tolerancia 0.1 mm)
24/24 comprobaciones dentro de umbral          (B7: los umbrales se aplican; código de salida 1 si alguno falla)
prueba negativa (copia temporal con tolerancia 0,001 mm): código de salida 1 ·
  «FALLA envolventes GLB (máx. mm): 0.0363… (umbral ≤ 0.001)»

gltf-validator 2.0.0-dev.3.10 sobre los 13 GLB: 0 errores, 0 avisos
  (notas informativas: UNUSED_OBJECT e IMAGE_NPOT_DIMENSIONS, texturas de 512 × 352 px)

$ ezdxf 1.4.5 (entorno temporal): recover.readfile(ROB-002.dxf)
dxfversion AC1009 errors 0 fixes 0 · 875 líneas VISIBLE, 442 OCULTA, 216 FANTASMA, 8 textos

$ node --no-warnings tools/docs/validation/robot-pdf-scale.ts
ROB-001 1:10: escala gráfica 50.048 mm (nominal 50, error 0.048, ±0.085) OK
ROB-002 1:20: escala gráfica 50.048 mm (nominal 50, error 0.048, ±0.085) OK
ROB-005 1:10: escala gráfica 50.048 mm (nominal 50, error 0.048, ±0.085) OK
ROB-009 1:10: escala gráfica 50.048 mm (nominal 50, error 0.048, ±0.085) OK

$ node --no-warnings tools/docs/validation/determinism.ts --with-blender      (B7, tras la revisión de Codex)
27/27 recursos geométricos regenerados idénticos · 0 no regenerados
$ node --no-warnings tools/docs/validation/determinism.ts                     (sin Blender)
NO REGENERADO docs/technical/validation/robot/blender_bboxes.json (tools/docs/robot/blender.ts)
26/26 recursos geométricos regenerados e idénticos · 1 no regenerados

$ node --no-warnings tools/docs/traceability/build-coverage.ts
94 elementos · cubierto 25 · pendiente C 61 · pendiente D 8

$ node --no-warnings tools/docs/lib/invariants.ts
OK tag final-2026-12-11 → 7976663
OK git diff final-2026-12-11 -- src tests package.json package-lock.json vite.config.ts index.html tsconfig.json playwright.config.ts vitest.config.ts floorplans · vacío
OK assets/reference-private sin archivos versionados · ninguno

$ npm run typecheck   → sin errores (el tsconfig del proyecto incluye tools/, así que también comprueba los scripts nuevos)
$ npm test            → Test Files 22 passed (22) · Tests 252 passed (252)
```

**How the correspondence is measured:**
- **IoU:** compares the orthographic silhouettes at 1 px = 1 mm from WebGL (application settings) and from Blender (Workbench on the GLB).
- **Drawing lines on the geometry:** percentage of samples of visible drawing lines that fall on the rendered silhouette (≤ 1 px).
- **Drawn outline:** percentage of pixels of the rendered outline covered by a drawing line (≤ 2 px).

The E2E tests were not run: the application code is identical to the tag. They will be run in phase F.

## 3b. Codex review (codex review --base main)

Codex (`codex-cli 0.174.0`, model `gpt-6.1-sol`, read-only sandbox) returned **two P2 findings**, both confirmed in the code and corrected in B7:

| Finding | Verification | Correction |
|---|---|---|
| `robot-compare.ts` recorded the thresholds but did not apply them: an out-of-tolerance regeneration would have ended successfully | Confirmed: there was no exit check | Each threshold is evaluated (envelopes ≤ 0.1 mm, IoU ≥ 0.98, lines ≥ 99%, outline ≥ 98%, glTF with 0 errors and 0 warnings), stored in `checks` and `passed` of `comparison.json`, and the script exits with code 1 if any of them fails. Demonstrated with a negative test |
| `determinism.ts` counted `blender_bboxes.json` as identical without regenerating it (it needs Blender) | Confirmed: the figure "27/27" in the first report was inaccurate (it was 26/26 plus 1 not regenerated) | Only the resources whose generator has been run and whose file has been rewritten are counted; the others are listed as not regenerated. New option `--with-blender`: 27/27 geometric resources regenerated identical |

Codex did not flag problems in the drawings, the geometry, the dimensions or the documents. It confirmed that `typecheck` passes and that the simulator code does not change.

**Regenerated visual files that are not versioned again.** When the validations were repeated, the PDF, PNG, `.blend` and Blender silhouette files, which have visual reproducibility, were regenerated. Those copies are not uploaded, so as not to add about 4 MB of history without any content change; the manifest points to the versioned files (0 hash discrepancies). The tolerance checks (24/24 and printed scale) were run on the regenerated copies. The Cycles renders and `blender_bboxes.json` came out byte-for-byte identical.

## 3c. Work's review of `6f84474` (B8)

| Adjustment requested | Done | Evidence |
|---|---|---|
| `robot-pdf-scale.ts` must exit with an error if any row has `ok: false`, with a negative regression that checks the exit code | The check exits with code 1 if a sheet is out of tolerance, has no scale bar, or its bar continues beyond the nominal length. It accepts `--sheets` and `--out`. The regression `tools/docs/validation/tests/pdf-scale.regression.ts` generates, with the real standard, a sheet whose bar measures 10% more than it declares, and requires code 1; with the published ROB-001 it requires code 0 | `validation/robot/pdf-scale-regression.json`: negative → 1, positive → 0, `passed: true` |
| Validate the published PDFs (ROB-001, ROB-002, ROB-005, ROB-009) and update the input hashes of the manifest, checking inputs and outputs | `pdf-scale.json` was generated again on the versioned PDFs (without regenerating them): 50.048 mm for 50 mm in the four sheets. The new `tools/docs/validation/manifest-check.ts` compares the SHA-256 of each output and of each hashed input, and the git references | `133 salidas · 593 entradas con hash · 4 entradas por ref git · 0 discrepancias` (before: 4 discrepancies, the inputs of `pdf-scale.json`) |
| GLB per state | The ten are kept | — |
| Wording of the determinism claim | **"27/27 geometric resources regenerated identical"** (with `--with-blender`). It covers only the `geometric` class: it does not extend to PDF, PNG, renders or the Blender files (`.blend` and silhouettes), which have visual reproducibility | `validation/determinism.json` |

Work's decision for C: drawings, sources, scripts and compact models in Git as long as the set fits within the indicative budget of 25 MB. Heavy models that exceed it would go to a release of the private repository, with version, hashes and links from the manifest. No Git LFS and no moving of the tag.

## 4. Decisions adopted (documentation conventions, with no entries in `DECISIONS.md`)

**Sheets:**
- **Drawn state variants:** the pennant and the floor arc are drawn with a dash–double-dot line (ISO 128) because they depend on the state. They are drawn whole and do not hide other lines.
- **Side views:** they are named by the observer's position relative to the elevation (ISO convention). The robot faces +Z.
- **ROB-001:** the top view is placed outside its projection position and is identified with reference arrow B (ISO 128-30).

**Data and models:**
- **Names of the provisional robot:** they are the variable identifiers of its code. In `8a91a40` only `screen` had a name; the rest are assigned in order of creation, and the type of each geometry is checked.
- **GLB per state:** they contain only the parts visible in that state, as in the simulator. The complete geometric reference is `companero_geometry.glb`.

**Blender:**
- **Cycles on CPU** by default: the Metal device hung in headless mode.
- **Color transform** *Khronos PBR Neutral*.
- **Exploded view** raised 0.55 m in Blender so that nothing ends up below the studio floor. It is an illustrative offset and it is recorded.

## 5. Findings

- **OBS-1 measured:**
  - the gap between the mast and the shell is **24.4 to 32.8 mm**, not 2 cm as the diagnosis said;
  - the difference is due to the rounded corner of the shell right below the mast.
- **OBS-2 confirmed** in three places:
  - the geometry (z from −560 to −204 mm);
  - the renders (`waiting`, back);
  - the proposal B card inside the application itself, which also says «delante del robot» ("in front of the robot").
- **Differences from the design constants:**
  - the effective depth is 450 mm (the constant says 420);
  - the shell reaches 1220 mm (the constant says 1240).
  - Both are documented in DIMENSIONS and OBSERVATIONS.
- **Phase 0 prototype:** it includes a `sensorBand` that its own code describes as a generic marker, *«not a claim about the real robot»*. It is recorded as such in CAPABILITIES and in ROB-010, and it is not presented as a sensor.

## 6. Limitations and risks

- **Storage:** A + B add up to **15.1 MB**: GLB 5.3 MB, PNG 3.1 MB, PDF 2.3 MB, JPG 1.5 MB, SVG 1.4 MB, `.blend` 0.6 MB and JSON 0.4 MB. About ≈ 10 MB of the indicative total remain for phases C to F. The largest item is the 10 GLB per state (about 0.49 MB each, because each one repeats the geometry). Options, to be decided in this review:
  - **(a)** keep them;
  - **(b)** keep 5 representative ones (idle, idle-oral, guiding, waiting, arrived), which saves about 2.4 MB;
  - **(c)** for the phase C terminal, decide beforehand whether its `.blend` and its GLB go to the repository, to a private *release* or to Git LFS. I will not configure any of that without approval.
- **Visual reproducibility:** the PDFs, PNGs, renders and textured GLBs depend on the system fonts, on the GPU and on Cycles. They are validated with tolerances, not by binary equality.
- **Hidden lines:** the software z-buffer works at 0.5 mm per pixel. 0.7% of the outline in the elevation and 0.5% in the side view remain undrawn: they are edge pixels of flat parts seen edge-on.
- **Application screenshot:** it was taken on a build of `src/` identical to the tag, made from this branch. Its build identifier would be that of the branch, but that view does not show it.
- **Delivery folder moved:** `~/Projects/Airport-HRI-Lab-entrega/` is now on the Desktop. The worktree record `ref-7976663` was marked as *prunable*. It has not been touched; it can be cleaned up with `git worktree prune` when so decided.

## 7. Questions for the review

Resolved by Work (§3c): the ten GLB per state are kept; for C, heavy models that exceed the budget will go to a private release.

## 8. Next phase

**C — T4 terminal**, after the review of B:
- sheets T4-0xx;
- implemented navigation grids: A/B without furniture and check-in with furniture;
- dimensional comparison against v2 with our own measurements;
- dimensions table with their provenance;
- GLB and `.blend` of the scene according to the storage decision;
- coverage of the 61 elements of the scene.
