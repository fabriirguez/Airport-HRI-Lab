# Phase C report (engineering documentation) — Terminal T4

Date: 2026-12-12 · Status: **under review after C8** (Codex review and Work's adjustments applied; human review gate before phase D) · Branch `docs/presentacion-ingenieria` (PR #21, draft) · Source geometry: `final-2026-12-11` (`7976663`), unchanged.

## 1. Objectives and acceptance criteria

| ID | Criterion (Work, review of `6f84474`, and approved plan) | Result | Evidence |
|---|---|---|---|
| C-1 | Drawings and models of the terminal **from the simulator's actual geometry** | met: the unchanged `<Terminal>` component is mounted on a documentation page and exported to GLB; the sheets are hidden-line-removed views of those meshes, and the dimensions are measured on them | `tools/docs/web/terminal.tsx`, `tools/docs/t4/browser.ts`, `t4/sheets/` |
| C-2 | Navigation differences between A/B and check-in | met: grids and A* routes of both scenarios computed with the simulator's code; check-in adds 7 furniture obstacles (+336 cells in the robot grid) | T4-008, T4-009, `t4/NAVIGATION.md` |
| C-3 | Estimated measurements made visible and identification as a didactic reconstruction | met: mandatory label on all 11 sheets; each dimension carries its class (documented, inferred, didactic, assumption, implemented) and its reference range | `t4/DIMENSIONS.md`, notes on each sheet |
| C-4 | Robot OBS-1, OBS-2 and OBS-3 preserved, without altering the robot | met: neither the robot nor its observation documents change | `robot/OBSERVATIONS.md` |
| C-5 | Drawings, sources, scripts and compact models in Git; heavy models in a private release with version, hashes and a link from the manifest; no Git LFS; tag not moved | met; Work accepts the total of 28.6 MB with the current previews and their quality (C8, §3c) | release `docs-t4-models-c1`, `models/t4/release.json`, `release` field of the manifest |
| C-6 | Simulator / drawing / Blender comparison | met: 7/7 checks; since C8 with complete glTF validation, elements checked one by one and complete correspondence with Blender (64/64 groups, including the 9 unnamed ones) | `validation/t4/comparison.json`, T4-007, T4-010 |
| C-7 | Coverage matrix: the 61 terminal elements and the passenger avatar | met: 86 of 94 elements «cubierto» ("covered"); the 8 HTML interface elements remain (phase D) | `validation/COVERAGE.md` |
| C-8 | Invariants: `src/`, `tests/` and configuration identical to the tag; `typecheck` and tests green | met | §3 |
| C-9 | Draft PR and stop for review | met | PR #21 |

## 2. Changes made

Only new or regenerated files in `docs/technical/`, `tools/docs/` and `docs/phases/`. `src/`, `tests/`, `floorplans/`, `package.json` and the configuration do not change. Commits C1 to C7, and C8 with the Codex review and Work's adjustments.

**Tools** (`tools/docs/`):
- `web/terminal.{html,tsx}` and `web/vite.config.ts` (React only for the documentation page): they mount `<Terminal>` and the passenger avatar.
- `t4/`: `browser.ts` (exports in Chrome), `scene.ts` (GLB → meshes in world coordinates), `data.ts` (navigation and our own measurements in meters), `common.ts` and `sheets.ts` (sheets), `blender.ts` (Blender), `release.ts` (private release) and `docs-md.ts` (generated documents).
- `blender/build_t4_blend.py`, `lib/raster.ts`, `validation/t4-compare.ts`.
- Modified: `lib/hlr.ts` (chaining fix and cutting planes, §5), `sheet/sheet.ts` (notes to the left of the title block), `sheet/draw.ts` (cutting lines), `validation/robot-pdf-scale.ts` (all scale bars of each sheet), `validation/pdf-scale.ts` and `lib/raster.ts` (they delete their temporary BMPs), `validation/robot-compare.ts` (flat parts seen edge-on, §5), `validation/glb.ts`, `validation/manifest-check.ts` and `lib/manifest.ts` (release files), `validation/determinism.ts` (T4 steps, `--with-browser` option), `robot/sheets.ts` (VAL-ROB-001 shows both figures).

**Documentation** (`docs/technical/`):
- `t4/`: README, DIMENSIONS, NAVIGATION, OBSERVATIONS, SOURCES, `data/` and sheets T4-001 to T4-011 (SVG, PDF and PNG).
- `models/t4/`: geometric GLBs of A/B and of check-in, passenger avatar and `release.json`.
- `renders/webgl/t4_*` (8), `renders/cycles/t4_*` (2), `renders/app/app_passenger_*` (2), `validation/t4/` (silhouettes, grids, Blender boxes, comparison and printed scale).
- Regenerated because of the hidden-line engine fix: ROB-001, ROB-002 (and its DXF), ROB-005, ROB-006, ROB-009, ROB-010 and VAL-ROB-001.
- Updated: `README.md`, `TOOLS.md`, `models/README.md`, `renders/README.md`, `tools/docs/README.md`, coverage matrix, manifest and determinism.

**C8:**
- tools: `validation/glb.ts` (complete validation; top-level groups with a stable identifier), `validation/t4-compare.ts`, `validation/robot-compare.ts`, `robot/sheets.ts` (VAL-ROB-001), `t4/sheets.ts` (T4-004), `t4/docs-md.ts`;
- new regressions `validation/tests/{gltf-validation,t4-blender,hlr-chain}.regression.ts`;
- documentation: `t4/T4-OBS-3_NOTA.md`, T4-004 and VAL-ROB-001 regenerated, `comparison.json` of the robot and of the T4.

**Private release** `docs-t4-models-c1` (prerelease, private repository): `terminal_ab_textured.glb` (1.43 MB), `terminal_facturacion_textured.glb` (2.81 MB) and `terminal_t4.blend` (3.01 MB).

## 3. Checks run (actual output)

```
$ node --no-warnings tools/docs/t4/data.ts
ab: robot 94308/184320 bloqueadas · pasajero 92692/184320 · CK-A robot 35.87 m pasajero 38.37 m · CK-B robot 35.95 m pasajero 38.43 m
facturacion: robot 94644/184320 bloqueadas · pasajero 92926/184320 · ZM2041 robot 35.87 m pasajero 38.77 m · ZM2043 robot 35.87 m pasajero 38.77 m · ZK1187 robot 35.95 m pasajero 38.43 m · DESK-785 robot 14.59 m pasajero 17.08 m
referencia A/B: CK-A 35.87/35.87 38.37/38.37 · CK-B 35.95/35.95 38.43/38.43

$ node --no-warnings tools/docs/validation/t4-compare.ts                       (C8)
glTF terminal_ab_geometry.glb: informe completo · 0 errores, 0 avisos, 171 informativos
glTF terminal_facturacion_geometry.glb: informe completo · 0 errores, 0 avisos, 207 informativos
glTF passenger_avatar.glb: informe completo · 0 errores, 0 avisos, 3 informativos
plano ↔ escena: 62/62 elementos, uno a uno, desviación máx. 0 m
escena ↔ Blender ab: 33/33 grupos esperados emparejados (28 con nombre, 5 sin nombre por Node_<índice>)
escena ↔ Blender facturacion: 31/31 grupos esperados emparejados (27 con nombre, 4 sin nombre por Node_<índice>)
siluetas ab: IoU WebGL/Blender 0.9994 · obstáculos macizos cubiertos 1 (0 de 463312 px sin cubrir) · todos los obstáculos 0.9895 · excluidos: S-1 0, S-2 0, S-3 0, S-4 0, S-5 0
siluetas facturacion: IoU WebGL/Blender 0.9924 · obstáculos macizos cubiertos 0.999974 (12 de 463420 px sin cubrir) · todos los obstáculos 0.9894 · excluidos: S-1 0, S-2 0, S-3 0, S-4 0, S-5 0, QB-CK-A-0 0.5, QB-CK-A-1 0.5, QB-CK-B-0 0.5, QB-CK-B-1 0.5
rejillas: {"now":94308,"audit":94308} {"now":94644,"audit":94644} · rutas: CK-A 35.87/35.87 38.37/38.37 · CK-B 35.95/35.95 38.43/38.43
{"gltfCompleteNoErrors":true,"planInScene":true,"sceneVsBlenderComplete":true,"iouWebglBlender":true,"solidObstaclesCovered":true,"gridsAsAudit":true,"routesAsReference":true} APROBADO

$ node --no-warnings tools/docs/validation/tests/t4-blender.regression.ts      (C8)
sin cubierta: código 1 (esperado 1) · escena ↔ Blender ab: 32/33 … · FALTAN: roof
sin un grupo sin nombre (Node_198): código 1 (esperado 1) · escena ↔ Blender ab: 32/33 … · FALTAN: Node_198
archivo publicado: código 0 (esperado 0) · escena ↔ Blender ab: 33/33 grupos esperados emparejados
REGRESIÓN OK

$ node --no-warnings tools/docs/validation/tests/gltf-validation.regression.ts (C8)
límite anterior (50): 0 errores notificados · informe truncado true · rechazado ahora true
sin límite: 3 errores (ACCESSOR_INVALID_FLOAT /accessors/0; ACCESSOR_MIN_MISMATCH /accessors/0/min/0; ACCESSOR_MAX_MISMATCH /accessors/0/max/0)
positiva (terminal_ab_geometry.glb): 0 errores, 0 avisos, 171 informativos
REGRESIÓN OK

$ node --no-warnings tools/docs/validation/tests/hlr-chain.regression.ts       (C8)
A→B, B→A y después B→C, C→D: 4/4 aristas conservadas (antes 2/4) OK
vuelta atrás en mitad de una cadena: E→D, D→A, A→B, B→A, A→D: 5/5 aristas conservadas (antes 3/5) OK
control: el mismo cuadrado recorrido dos veces en el mismo sentido (sin vuelta atrás): 8/8 aristas conservadas (antes 8/8) OK
control: tramo colineal hacia delante (se sigue simplificando a dos puntos): 2/2 aristas conservadas (antes 2/2) OK
caja 14 × 1,1 × 36,5 m vista desde arriba (isla): cuatro aristas superiores: 4/4 aristas conservadas OK
REGRESIÓN OK

$ node --no-warnings tools/docs/validation/robot-pdf-scale.ts --sheets <T4-001…T4-011 salvo T4-007, sin escala> --out docs/technical/validation/t4/pdf-scale.json
16 escalas gráficas (1:1000, 1:500, 1:250, 1:200, 1:100 y 1:50), todas OK · error máximo 0,064 mm (tolerancia ±0,085 mm)

$ node --no-warnings tools/docs/validation/robot-compare.ts          (robot, tras la corrección del motor; C8)
front    IoU 0.9995 · líneas del plano sobre la geometría: todas 100.00 % · sin piezas planas de canto 100.00 % (ninguna; sin explicar 0) · contorno dibujado 100.00 %
leftSide IoU 0.9993 · líneas del plano sobre la geometría: todas 93.14 % · sin piezas planas de canto 100.00 % (frontScreen 202, rearDisplay 210, helpLabel 46; sin explicar 0) · contorno dibujado 100.00 %
top      IoU 0.9984 · líneas del plano sobre la geometría: todas 98.96 % · sin piezas planas de canto 100.00 % (frontScreen 48; sin explicar 0) · contorno dibujado 100.00 %
24/24 comprobaciones dentro de umbral   (13 GLB del robot: informe glTF completo, 0 errores, 0 avisos)

$ node --no-warnings tools/docs/validation/robot-pdf-scale.ts      (PDF regenerados del robot)
ROB-001, ROB-002, ROB-005, ROB-009: escala gráfica 50.048 mm (nominal 50, error 0.048, ±0.085) OK
$ node --no-warnings tools/docs/validation/tests/pdf-scale.regression.ts
negativa → código 1 · positiva (ROB-001) → código 0 · REGRESIÓN OK

$ ezdxf 1.4.5 (entorno temporal fuera del repositorio): recover.readfile(ROB-002.dxf)
dxfversion AC1009 errors 0 fixes 0 · 934 líneas VISIBLE, 470 OCULTA, 258 FANTASMA, 8 textos   (B: 875 / 442 / 216)

$ node --no-warnings tools/docs/validation/determinism.ts --with-blender --with-browser   (C7)
47/47 recursos geométricos regenerados e idénticos · 0 no regenerados
$ node --no-warnings tools/docs/validation/determinism.ts                                  (C8, sin navegador ni Blender: C8 no cambia esos pasos)
40/40 recursos geométricos regenerados e idénticos · 9 no regenerados
  (5 de tools/docs/t4/browser.ts y 2 de Blender, idénticos en la ejecución completa de C7; las regresiones
   gltf-regression.json y hlr-chain-regression.json, ejecutadas aparte dos veces con salida idéntica)

$ node --no-warnings tools/docs/traceability/build-coverage.ts
94 elementos · cubierto 86 · pendiente D 8

$ node --no-warnings tools/docs/validation/manifest-check.ts
209 salidas (3 en release privada, 0 sin descargar) · 1285 entradas con hash · 4 entradas por ref git · 0 discrepancias   (C8)

$ gh release download docs-t4-models-c1 → los 3 archivos con el SHA-256 de models/t4/release.json

$ node --no-warnings tools/docs/lib/invariants.ts
OK tag final-2026-12-11 → 7976663 · OK diff de src, tests y configuración vacío · OK assets/reference-private sin archivos versionados
$ npm run typecheck → sin errores · $ npm test → Test Files 22 passed (22) · Tests 252 passed (252)
```

Determinism is stated as in B: **«47/47 recursos geométricos regenerados idénticos»** ("… geometric resources regenerated identical") (data JSON, SVGs without embedded images, geometry-only GLBs, DXF and Blender boxes). It does not extend to PDFs, PNGs, renders, textured GLBs or `.blend` files, which fall under visual reproducibility. The textured GLBs do **not** come out byte-for-byte identical between runs (browser canvas textures); their geometry does.

The E2E tests were not run: the application code is identical to the tag. They will be run in phase F.

## 3b. Codex review (`codex review` on C1–C7)

Codex (`codex-cli 0.174.0`; base `8616631`, i.e., only the phase C commits) returned **two P2 findings**. Both were confirmed in the code before being fixed in C8:

| Finding | Verification | Fix (C8) |
|---|---|---|
| The glTF validation accepted a truncated report. The two terminal GLBs filled the 50-message limit with informational `UNUSED_OBJECT` messages and the validator stopped checking the buffers | Confirmed: both reports came out truncated. Validated without a limit: 0 errors, 0 warnings (171 and 207 informational). Codex showed that a NaN in a position passed with 0 errors; reproduced in the regression: 0 errors with the limit of 50, 3 without a limit | `validation/glb.ts` validates **without a limit** and **throws an error** if the report comes out truncated. That way no check, whether of the robot or of the terminal, can accept it. Regression `tests/gltf-validation.regression.ts` |
| The scene ↔ Blender correspondence omitted the groups missing in Blender. It also did not compare the unnamed groups (wait-zone rings and hanging signs) | Confirmed in the code. With the roof removed from the Blender data, the check still passed | Each top-level group of the GLB has a stable identifier: its name, or `Node_<índice glTF>` if it has none, which is the name the Blender importer gives it (checked: the 9 unnamed groups match index by index). It fails if any group is missing or extra. Regression `tests/t4-blender.regression.ts`: removing the roof and removing `Node_198`, exit code 1 and the group named; with the published file, exit code 0 |

**The earlier count "55/55" only counted the matched named groups.** The complete count is **64/64**: 33 in A/B (28 named and 5 unnamed) and 31 in check-in (27 and 4).

## 3c. Work's adjustments applied in C8

1. **Complete glTF validation**, enforced in the utility shared by the robot and the terminal, with its regression (§3b).
2. **Complete correspondence with Blender** through stable node identifiers, without resorting to envelopes, with regressions removing the roof and an unnamed group. Updated count: 64/64 (§3b).
3. **Metrics:**
   - **Floor plan ↔ scene, element by element.** Up to C7 the kiosks and queue belts were checked with a joint envelope (the 3 kiosks together; the two barrier rows of each block together), which does not prove that all of them are present. Now each kiosk (KIOSK-1 to 3) and each barrier row (QB-CK-A-0/1, QB-CK-B-0/1) is checked separately, including its three posts. The glass panes S-1 to S-5 were already checked one by one. Result: 62/62 elements with 0 m deviation.
   - **Floor plan coverage in the T4.** Both figures are kept: with all obstacles, 0.9895 in A/B and 0.9894 in check-in (first formulation, below the threshold); with the solid obstacles, 1 (0 px uncovered) and 0.999974 (12 of 463,420 px, kiosk edges). The excluded elements are identified with their own figure: S-1 to S-5 give 0 and each QB-* row gives 0.5. **The figure with exclusions is not total coverage**; the change of criterion, made after the first result, is explained in `comparison.json` (`coverageHistory`) and in §4.
   - **Robot.** The parts seen edge-on are identified in each view: in the side view, `frontScreen` (202 samples), `rearDisplay` (210) and `helpLabel` (46); in the plan, `frontScreen` (48); none in the elevation; 0 unexplained samples outside the silhouette. VAL-ROB-001 first shows the figure with all lines (100%, 93.14%, 98.96%) and then the filtered one (100% in all three views), flagged as not total. The 100% of phase B is explained as an effect of the chaining bug.
   - **Chaining regression** (`tests/hlr-chain.regression.ts`): it keeps the edges of the A → B → A paths and of the ones that follow, where the previous algorithm lost 2 of 4 and 2 of 5. The two control cases do not change and the island seen from above keeps its four edges.
   - The PR description no longer presents the historical "100%" without its limitation.
4. **Layout of T4-004:**
   - the title, the destinations table and the scale bar now occupy separate bands;
   - the four callouts on the left (queue belts, counter 785, departures board and kiosks) are placed in the margin, outside the plan, and their details move to note 4;
   - printed scale checked: 99.936 mm for 100 mm.
5. **Decisions:**
   - the current 28.6 MB are accepted, keeping the previews and their quality;
   - the private release is kept for the heavy models;
   - Git LFS is not configured.
6. **Note on T4-OBS-3** for Claude Desktop and for the check-in screenshots: [`docs/technical/t4/T4-OBS-3_NOTA.md`](../technical/t4/T4-OBS-3_NOTA.md), with a copy `NOTA_T4-OBS-3.md` next to the screenshots in `medios-7976663-facturacion`. Contents:
   - affected versions: from `d63cb71` to `7976663`, only in the check-in scenario; it does not affect `8a91a40`;
   - what is actually visible and the possible effect on wayfinding, with no data measuring it;
   - screenshots in which it appears: F03 and F06 (visual identification);
   - wording recommendation.

   Neither the original academic report nor the simulator is modified.

## 4. Decisions adopted (documentation conventions, with no entries in `DECISIONS.md`)

- **Plans:** horizontal cut at 1.50 m (islands, counters and queue belts lie below it and are seen; spines, pillars, glass and walls are cut). North up. The ceiling plan is reflected: seen from below and oriented like the plan.
- **Scales:** 1:1000, 1:500, 1:200, 1:100 and 1:50 from ISO 5455, and 1:250 in section A-A so that the island is legible (a common architectural scale; stated on the sheet). One scale bar per scale.
- **Elevations and sections:** visible lines only. Glass and railings, translucent in the simulator, are drawn as surfaces.
- **Dimensions:** measured on the GLB meshes, not copied from the floor plan JSON; the floor plan ↔ scene comparison (0 m deviation) proves that they match.
- **Silhouettes for comparison:** without the roof and **without the floor plane**. With the floor, the plan silhouette comes out entirely black and is useless.
- **"Floor plan covered by WebGL" check:**
  - it applies to the obstacles whose body fills their plan shape;
  - the glass panes (0.05 m inside a 0.40 m navigation rectangle) and the barrier rows (0.02 m inside 0.10 m) are thinner than a 0.1 m pixel. They are checked one by one in the box comparison and reported here with their own figure;
  - **the first formulation included them and gave 0.9895, below the 0.99 threshold.** It was changed after seeing that result; that is why both figures are recorded and the figure with exclusions is not presented as total coverage (C8).
- **Passenger avatar:** documented in T4-011 (views at 1:50), which is where the passenger waits, instead of opening one more sheet.
- **Release:** name `docs-t4-models-c1`, prerelease, documentation branch as target. The files are prepared in a folder ignored by Git and recorded in the manifest with their hash before being published.
- **Visual binaries without content changes:** during revalidation, PDFs, PNGs, Blender silhouettes and the robot's `companero.blend` were regenerated without any change in content (PDF dates, rasterization noise, save metadata). The versioned copies are restored and the manifest points to them, as in B7. Only the sheets whose SVG changed are versioned again.

## 5. Findings

**Hidden-line engine bug that affected phase B (fixed).**
- **Cause:** in `chain()` of `lib/hlr.ts`, when joining segments into polylines, a backtrack (A → B → A) was treated as a collinear point and removed. This happens, for example, with the top and bottom edges of a box seen from above, which coincide in projection. The polyline collapsed and all the following edges were lost.
- **How it was found:** the island edges were missing in the check-in plan.
- **Fix:** a point is removed only if the stroke continues in the same direction.
- **Effect on the robot sheets**, as coverage of 0.1 mm cells (lines are only added; none disappears):

  | Sheet | Visible | Hidden | Dash-double-dot |
  |---|---|---|---|
  | ROB-001 | +6.1% | +4.2% | +59% |
  | ROB-002 | +3.5% | +6.6% | +61% |
  | ROB-005 | +8.1% | +7.5% | +286% |
  | ROB-006 | +1.0% | 0% | +111% |
  | ROB-009 | +9.3% | +5.8% | — |
  | ROB-010 | +22.1% | +11.7% | +111% |
  | VAL-ROB-001 | +2.4% | 0% | +204% |

  In ROB-005, for example, the pennant now appears in the plan. ROB-003, ROB-004, ROB-007 and ROB-008 do not change.
- **Why B's validation did not detect it:** its metrics looked at the outer contour and at whether the drawn lines fell on the silhouette; the missing lines failed neither of the two.

**Robot metric corrected.**
- After the fix, the visible lines on the silhouette drop to 93.14% in the side view and to 98.96% in the top view.
- All samples outside the silhouette are edges of flat parts seen exactly edge-on:
  - side: `frontScreen` 202, `rearDisplay` 210 and `helpLabel` 46;
  - plan: `frontScreen` 48;
  - 0 unexplained samples outside the silhouette.

  A flat plate seen edge-on is drawn as a line, but WebGL does not rasterize it.
- B's 100% was partly an effect of the bug: precisely those A → B → A edges were the ones being lost.
- Both figures are kept: with all lines (100%, 93.14%, 98.96%) and without the flat parts seen edge-on (100% in all three views). **The latter is filtered, not total coverage**, and is shown as such in `comparison.json` and in VAL-ROB-001.
- The drawn contour of the elevation goes from 99.26% (B) to 100%.

**Four new simulator observations**, measured on the geometry and not fixed (`t4/OBSERVATIONS.md`):
- **T4-OBS-1:** the arms of PY-1 and PY-5 extend beyond the sector (up to x = −3.12 m and 147.14 m). The arm of PY-5 lies outside the roof.
- **T4-OBS-2:** each facade pane has a constant height (roof at its west end − 1 m) while the roof undulates above it. Gaps of up to 2.97 m remain and the glass protrudes up to 0.40 m above the roof.
- **T4-OBS-3:** the overhead signs of blocks 796–799 and 840–843 appear **blank**. Their two textured faces (z = 14.850 and 43.650) lie inside the frame's box (14.830–14.870 and 43.630–43.670). It looks the same in WebGL with the actual component and in Cycles.
- **T4-OBS-4:** the passenger avatar's capsule starts 0.08 m above the floor. It is only visible in the observation and researcher views.

**Comparison with our own T-12 measurements** (T4-010):
- All model measurements fall within the reading range; the length of the section, which only has a scale-based range, falls within it.
- The island width (14.00 versus 13.68–13.88) and the south clearance (9.50 versus 8.82–8.95) fall outside the scale-based range. This corresponds to what was approved in D-021: width rounded to 14 m and south clearance adjusted so that the depth adds up to 57 m.
- The sector's four accesses match the measured AC-1 to AC-4, with edge offsets of 0.05 to 0.44 m (reading ±0.54 m).

**Other modeling differences**, documented in `t4/DIMENSIONS.md`:
- a row of 5 pillars every 36 m, as they appear drawn, versus the 9 × 18 m grid of T-13;
- a roof that varies only with x, versus the gull-wing beams of T-13;
- facade mullions every ≈ 3 m, versus the 9 m module of T-13;
- pillar color gradient limited to the sector.

**Incident during the phase.**
- `pdf-scale.ts` and the silhouette reader left a ≈ 52 MB BMP per measurement in the system's temporary folder. ≈ 9 GB (143 folders) had accumulated over the validations of this branch and the disk filled up.
- Only those temporary folders were deleted (`hri-pdf-*`, `hri-mask-*`).
- Both functions now delete their BMP after reading it, and the rasterization of each PDF is reused within a run.

## 6. Limitations and risks

**Storage: above the indicative budget, accepted by Work in C8.**
- The documentation in Git totals **28.6 MB** for phases A + B + C, versus 25 MB. The heavy models are already outside it (7.26 MB in the release).
- Phase C adds 12.9 MB of new files:
  - T4 sheets: 7.0 MB (SVG 2.2, PDF 2.3, PNG 2.5);
  - renders and screenshots: 2.7 MB;
  - geometric GLBs: 2.5 MB;
  - validation: 0.4 MB.
- Regenerating the robot sheets also adds 3.7 MB to the history (versioned files that change).
- The excess comes from the drawings and the renders.
- **Work's decision (C8):** the current size is accepted, keeping the previews and their quality, together with the private release for the heavy models, without Git LFS.

**Other limitations:**
- **Lines of the T4 sheets:** they have no "lines on the geometry" metric like the robot. With the floor and the roof, the whole plan is geometry and the metric does not discriminate. They are validated by the floor plan ↔ scene box comparison, the WebGL/Blender IoU, the visual comparison of T4-007 and the regression of the fix on the robot.
- **Textures:** the sheets do not draw textures (counter numbers, departures board, signs). They are in the textured GLBs of the release, in the renders and in the application screenshots.
- **Release:** downloading it requires access to the private repository. Without it, `manifest-check` counts those files as «sin descargar» ("not downloaded") and does not fail.
- **Export in the browser:** `browser.ts` needs a visible Chrome with a GPU. The WebGL renders and the textures may vary on another machine. The exported geometry has come out identical in five runs.
- **Lighting in Cycles:** three suns with the direction of the scene lights and a warm sky. Hemisphere and ambient lights do not exist in glTF. They are presentation renders, not measurements.

## 7. Questions for the review

Resolved by Work in C8 (§3c):
- the size is accepted;
- the reformulated metrics are kept, preserving the original figures, with the excluded elements identified and without presenting the filtered figure as total coverage;
- T4-OBS-3 is documented in a note for the academic report and the screenshots, without modifying the academic report or the simulator now.

No open questions remain from phase C.

## 8. Next phase

**D — Architecture diagrams and outdated documents**, after the review of C: software architecture diagrams (Mermaid), documentation of the HTML interface (the 8 pending elements of the matrix) and update of the documents that need it, without deleting the historical documentation.
