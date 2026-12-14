# Phase F.3 report (engineering documentation): final validation and reproducibility

**Date:** 2026-12-13 to 2026-12-14.

**Status:** submitted for review. F.4 (closure and academic delivery) and G have not started; the PR is not merged.

**Branch and PR:** `docs/presentacion-ingenieria`, PR #21 as a draft. The repository stays private.

**Base:** `5968f7a`, the closure of F.2 approved by Fabricio, with the eight corrections of the Codex review.

**Documented version:** `7976663`, tag `final-2026-12-11`. `src/` and `tests/` are identical to it (`tools/docs/lib/invariants.ts`).

## 1. Scope and acceptance criteria

| ID | Criterion | Result | Evidence |
|---|---|---|---|
| F.3.1 | Pending items: PNG metadata normalized without changing pixels, reproducible on two consecutive generations; D-022 annotated with its history kept; note for Claude Desktop; VoiceOver and participants not claimed; final state of X-1…X-5 | met | §2 |
| F.3.2 | Functional validation on a clean, isolated environment from the reference commit and its locked dependencies: install, typecheck, 252 unit tests, 122 end-to-end tests, production build and server, the five interfaces, A/B and check-in navigation, adaptive following, JSON export, Wizard of Oz, replay; original reports kept | met: 122/122 in the definitive run, after two runs under load with timing failures, documented | §3 |
| F.3.3 | Geometric and documentary validation, every check run again; full reproducibility with binary, pixel and geometric equality told apart; no valid resource overwritten without reason | met (§4); reproducibility in §5 | §4, §5 |
| F.3.4 | Defense rehearsal on the frozen version; performance rehearsal repeated on the same MacBook Air M2; guide; backup session | met; the performance rehearsal on battery, by decision, recorded as a different condition | §6 |
| F.3.5 | Evidence package on the desktop | met | §7 |
| F.3.6 | Restrictions kept; matrix, manifest and PR updated; human checks left pending | met | §8–§10 |

## 2. Pending items (F.3.1)

### 2.1 Metadata of the Blender PNG files

**Finding.** Blender writes text chunks into every PNG it renders. 12 committed PNG files carried them:
- the 7 Workbench views of `blender-inspection/`, with the path of the copied `.blend`, which includes the local user folder;
- the 5 silhouette masks of the robot and the T4, with `File=<untitled>`.

All 12 carried the render date and time, the render time, the frame, the camera and the scene. The bytes changed on every run; the pixels did not.

**Correction.**
- **The 7 inspection views:** `inspect_blend.py` turns Blender's stamps off (`use_stamp_*`), so the source writes no metadata. `blender-inspect.ts` now checks it (10/10 checks).
- **The 5 masks:** their generators (`robot/blender.ts`, `t4/blender.ts`) render Cycles too. Changing them would have invalidated the manifest of the `.blend` files and the renders, and forced them to be produced again. So they were not changed. The new `validation/png-metadata.ts --normalize` removes only the text chunks, checks the decoded pixels and amends the manifest entry: the generator and inputs are kept, the tool is added as an input, and a limitation says what was removed. `TOOLS.md` §4 documents running it after those two generators.
- **New library `lib/png.ts`:** it hashes the **decoded** pixels (IDAT inflated and unfiltered), so «same pixels» does not depend on the encoder. Check: a sheet re-encoded with `sips` has different bytes and the same pixel hash.

**Verification.**
- **Pixels:** identical before and after in the 12 files; same size, color type and bit depth (`png-metadata.json`, and the comparison of the 7 views with `5968f7a`).
- **Two consecutive generations** of the inspection: the 7 PNG files, `blender-inspection.json` and `t4/blender_bboxes_from_blend.json` are byte-identical. A third run, after the last change of the library, gives the same bytes.
- **Scan of the 200 PNG files tracked by Git:** none has a text chunk, Blender metadata or a local path.
- **Manifest:** updated; the T4 comparisons that read the masks were run again (§4).

**Limitation.** The earlier versions of those 12 files, with the local path, stay in the Git history of the private repository (commits up to `5968f7a`). Rewriting the history is outside this phase.

### 2.2 D-022

The heading now reads «proposed (block 3) → **accepted; incorporated into the active floor plan v2** (F.3 annotation, 2026-12-13)». A dated note gives the evidence:
- `8a91a40` activated the plan (version 2, hash `1c6707e1dba8…`) and the exact endpoints; neither file changed again up to `7976663`;
- D-024 and D-025, both accepted, keep «the approved map and routes (D-021, D-022)»;
- the geometry of the active plan equals that of proposal C (E-F1).

The original status and the F.2 note are kept. The annotation is written without inline code, like the F.2 ones, so that the translation check still passes (74/74).

### 2.3 Note for Claude Desktop

A separate note, in Spanish, documents the discrepancies between the academic report, the source register and the final version. It is in the evidence package (`11_nota_Claude_Desktop.zip`). It only documents: the academic report and the register were opened read-only and not modified.

- **Versions identified:**
  - report `Memoria_final_Airport_HRI_Lab.pdf`: 120 pages, SHA-256 `fe903d8c…`, 2026-12-03; it says it describes `8a91a40`;
  - register: `Registro_de_fuentes_Airport_HRI_Lab.xlsx` (SHA-256 `26717ba1…`, `d5b5a46`, 33 IDs), its export and `SOURCE_REGISTER.md`;
  - final version: `7976663`; the citations point to `5968f7a`.
- **Content:**
  - 14 differences between the report and the final version (M-01…M-14), e.g. the C09 and C10 views, adaptive following, «Hemos llegado.», the first button «Elegir mostrador», four C09 categories against five;
  - 13 between the report and the register (M-15…M-27), e.g. F08, F10 and F12 cited with pages while the register has them Index or Pending; 19 cited IDs that are not in the register (A01–A17, N01, N02);
  - 4 between the two registers (M-28…M-31);
  - 7 points that could not be verified (NV-1…NV-7).
- **Sample re-checked before delivery:** M-03 (first button at `8a91a40`), M-11 (`c09-v2` has five categories) and the quotes of pages 4 and 97, read again from the PDF.

### 2.4 VoiceOver and participants

Not done, and not claimed. `docs/LIMITATIONS.md` and the READMEs say so; the defense guide repeats it.

### 2.5 Findings X-1…X-5

Final state in the consolidated matrix, [DOCS_PHASE_F2_FINDINGS.md §7](DOCS_PHASE_F2_FINDINGS.md#7-final-state-after-f3). All five are resolved; X-3 was resolved in F.3. X-6, found in F.3, is open for decision (§8).

## 3. Functional validation (F.3.2)

**Environment.**
- Two clones of the local repository, outside it, each checked out at `7976663`, with a clean tree.
- Node 23.7.0, npm 11.4.2, Google Chrome 158.0.8127.108, macOS 26.5, MacBook Air M2 8 GB.
- One clone serves the build for the rehearsals; the other runs the end-to-end suite, which writes its sample sessions into the tree.

| Step | Command | Result | Raw evidence (package `08`) |
|---|---|---|---|
| Install | `npm ci` | 147 packages from `package-lock.json`, exit 0. Only warning: vitest 5.1.2 declares Node ^22.12 / ^24 / ≥ 26, and Node is 23.7.0, as in the original environment | `01-npm-ci.log` |
| Typecheck | `npm run typecheck` | exit 0 | `02-typecheck.log` |
| Unit tests | `npm test` (Vitest, JSON and JUnit reporters added) | **252/252** in 22 files, 23.4 s | `03-unit-vitest.json`, `03-unit-vitest.junit.xml`, `03-unit.log` |
| Production build | `npm run build` | exit 0, 714 modules | `04-build.log` |
| Build against the delivery | — | `index-*.js` identical to the delivery build except the `builtAtUtc` stamp (and the file name derived from it); CSS identical | [`f3/build-vs-delivery.json`](../technical/validation/f3/build-vs-delivery.json) |
| Production server | `npx vite preview --port 4173` | HTTP 200; serves the build of the rehearsals | `05-preview.log` |
| End-to-end | `npm run e2e` (Playwright, production build served by `vite preview`) | **122/122** in the third, definitive run (23.6 min); see below | `07-`, `09-`, `11-e2e*.log`, Playwright reports |

**End-to-end, three full runs.**
- **Definitive run:** 122/122, with the machine at rest and the code unchanged.
- **The two earlier runs, under heavy load** (load average 9–58: indexing, another project's tests, the editor): **120/122** each, with timing failures between the browser windows.
  - Each failing test passed in the other run or in isolation; no test failed in both.
  - The 3 s wait that the first run failed to sample was shown in all 16 attempts of the performance rehearsal (§6.2).
- Analysis: [f3/e2e-failures-analysis.md](../technical/validation/f3/e2e-failures-analysis.md).

**The items requested, and the evidence that ran them.** The suite ran every item on the production build; the table counts, for each item, the tests that exercised it in the definitive run.

Results of the definitive run ([`f3/e2e-by-item.json`](../technical/validation/f3/e2e-by-item.json), built from the Playwright report [`f3/e2e-report.json`](../technical/validation/f3/e2e-report.json)):

| Item requested | Tests passed in the run |
|---|---|
| Production server (every test: build + vite preview) | 122/122 |
| Interface · passenger | 47/47 |
| Interface · researcher | 13/13 |
| Interface · operator (C09) | 4/4 |
| Interface · replay (C10) | 2/2 |
| Interface · inspection (C01) | 35/35 |
| Navigation · A/B scenario | 10/10 |
| Navigation · check-in scenario | 14/14 |
| Adaptive following of the passenger | 4/4 |
| Export of JSON sessions | 8/8 |
| Wizard of Oz (C09) | 14/14 |
| Replay of sessions (C10) | 2/2 |

The functional rehearsal (§6.1) checks the same items once more in headed Chrome with the real GPU.

## 4. Geometric and documentary validation (F.3.3)

Every check was run again on the main tree, one log each (`registros_F3.3/`).

| Check | Command | Result |
|---|---|---|
| Frozen version | `lib/invariants.ts` | OK: tag → `7976663`; no diff in `src`, `tests`, package files, `vite.config.ts`, `index.html`; no private reference tracked |
| GLB and robot correspondence | `validation/robot-compare.ts` (glTF validator, GLB ↔ builder ↔ Blender, silhouettes, drawing lines) | **38/38** checks; boxes ≤ 0.036 mm |
| Full T4 comparison | `validation/t4-compare.ts`, and again with the boxes measured from the `.blend` | **PASSED 8/8** both: IoU WebGL/Blender 0.9994 (A/B) and 0.9924 (check-in); grids and routes as the audit |
| Native Blender inspection | `validation/blender-inspect.ts` | **10/10**; originals unchanged; outputs identical in three runs |
| A* routes | `validation/ef1-routes.ts` · routes in `t4-compare.ts` | **6/6**; CK-A 35.87 / 38.37 m, CK-B 35.95 / 38.43 m |
| Printed scale | `validation/robot-pdf-scale.ts` (robot; T4 with the 10 sheets that have a scale) | robot **4/4** bars (error ≤ 0.048 mm), T4 **16/16** (≤ 0.064 mm); tolerance ±0.085 mm |
| Layout | `validation/sheet-layout.ts` | **23/23** (22 sheets and TPL-000), self-test OK, smallest text 2.0 mm |
| Architecture | `diagrams/verify-architecture.ts` | **188/188**, 45 event types |
| Documentary regressions | the 8 `validation/tests/*.regression.ts` | all REGRESSION OK: architecture 34 cases, final validation 61, README evidence 21, T4 integrity 20, HLR 5, T4 Blender 3, glTF and PDF scale OK |
| Originals | `i18n/check-originals.ts` | **74/74** identical to `b98294b` |
| Translations | `i18n/check-translation.ts` | **74/74** without structural failures |
| Coverage | `traceability/build-coverage.ts` | **94/94** |
| READMEs | `readme/check-readme.ts` | **25/25** |
| Citation | `cffconvert` 2.0.0 (isolated environment) | valid against schema 1.2.0 |
| PNG metadata | `validation/png-metadata.ts` | 200 PNG, 0 with text chunks |
| Links | `validation/references.ts` | 88 files · 1348 links · **0 broken** |
| Manifest | `validation/manifest-check.ts` | 312 outputs (3 in the private release) · 1560 inputs with a hash · 150 by git reference · **0 discrepancies** |

## 5. Reproducibility (F.3.3)

`tools/docs/validation/reproducibility.ts` produced again **every resource of the manifest**, with the documented commands, in an isolated worktree of `3d0af8b`. Nothing in the main tree was overwritten.
- **Run:** 61 commands, all with exit 0, about 20 min (2026-12-14 13:32–13:52 UTC).
  - The order is the documented one: phases A–F, the Blender masks normalized after their generators, Cycles with the samples of the manifest (robot 128, T4 64).
  - The two clean-clone browser exports and the two Blender generators are included.
- **Comparison:** each output against the committed one. Result: [`reproducibility.json`](../technical/validation/reproducibility.json).

| Result | Meaning | Outputs |
|---|---|---|
| binary | same SHA-256 | **235** |
| metadata | PDF with the same bytes once `/CreationDate`, `/ModDate` and `/ID` are blanked | **23**: the 22 sheets and TPL-000 |
| geometric | GLB with the same nodes and world boxes (deviation 0 m), or `.blend` with identical boxes | **3**: the textured GLBs of A/B (169 nodes) and check-in (205), and `terminal_t4.blend` |
| differs | none of the above; explained below | **39** |
| not regenerated | produced by the F.3 runs, not by a generator | **11**: the 10 files of `f3/` and `determinism.json` |

**By reproducibility class:**
- **`geometric` (81 outputs): 78 binary-identical.** The other 3 differ only in values that are not geometry:
  - `blender-inspection.json`: only the SHA-256 of the two `.blend` files inspected, which in the worktree are the regenerated ones. Boxes, objects and materials are identical, which shows that the regenerated `.blend` files hold the same geometry.
  - `readme-check.json`: only the byte size of the README previews, which are visual JPEGs rendered again.
  - `robot/blender_bboxes.json`: only the label `axes` («metres» against «meters»); the numbers are identical. The committed file was produced by the generator as it was at `b98294b`, and the manifest records that input as `b98294b`. Phase E (D-035) changed the spelling in the generator without running Blender again.
- **`visual` (215 outputs): 156 binary-identical**, among them every Cycles render, every WebGL render and the per-state GLBs; 23 PDFs with the same content; 3 geometrically equivalent. The 32 that differ:
  - **14 Mermaid diagrams:**
    - 9 are identical once the random identifier Mermaid gives each diagram is blanked;
    - 5 (ARQ-02, 05, 06, 09, 11) have the same elements and structure, with other curve coordinates: up to 56 units in the control points of state shapes, and 5 units in ARQ-11.
    - Mermaid's drawing is not deterministic; the content is checked by `verify-architecture.ts` (188/188).
  - **9 sheet previews (PNG):** 0.06–0.42 % of the samples differ, with a largest difference of 88/255; ROB-007 differs by 1/255. Their SVG sources are byte-identical and their PDFs have the same content, so the variation comes from the rasterization in Chrome.
  - **3 interface captures and 4 README previews (JPEG, screenshots of the running application):** 0.006–0.69 % of the samples.
  - **`companero.blend`:** the compressed file differs byte for byte; its geometry is the same (see `blender-inspection.json` and `blender_bboxes.json` above).
  - **`floorplan-previews.json`:** only the `lastCommit` field of two sources. The translation commit of phase E (`9a99557`) touched those SVG files after the previews were checked.
- **`documentary` (15 outputs):** 1 binary; 11 not regenerated; 4 with run-specific values. These are:
  - the hashes of the release assets rendered again (`release.json`);
  - a path and modification times (`final-validation-regression.json`, `readme-evidence-regression.json`);
  - the list of the last normalization (`png-metadata.json`).

**Reading:**
- Everything the class `geometric` promises is reproduced.
- What varies is presentation:
  - the rasterization of images by Chrome, Mermaid's curves and the bytes of a compressed `.blend`;
  - the generation dates of the PDFs;
  - two metadata fields left behind by the translation of phase E.
- No regenerated output was copied into the main tree: the committed resources stay as they were.

## 6. Defense rehearsal (F.3.4)

### 6.1 Functional rehearsal

`tools/docs/validation/f3-rehearsal.ts`. It ran on the production build of the clean clone, served by `vite preview`, in headed Chrome on the real GPU (ANGLE Metal, Apple M2), with the passenger and researcher windows open: **8/8** checks.

- **Main mission:** «Empezar» → «Pedir ayuda» → «Mostrador A» → «Guíame» → «Detener» → «Reanudar» → follow → arrival → zone CK-A → closed `success_independent`, 0 errors, 44.7 s of task time.
- **Robot behavior:** states `idle → interact → guide → paused → guide → arrived`.
- **Researcher metrics:** attempt closed `success_independent`, time on task, errors and helps 0 · 0, robot `arrived`, distance 1.4 m, conditions «seguimiento fijo · colisiones desactivadas», build «79766630b437 · árbol limpio», 22 events.
- **Export:** `session@0.2`, build `7976663…` with a clean tree, `automatedTest = true`, 22 events.
- **Replay:** the 8 live moments rebuilt from the file, with the same screen, view, title, robot state and attempt, and poses within 0.07 m; play at ×1, pause and «next event» work.
- **The other interfaces:** operator and inspection load; the check-in scenario starts with its destinations.
- **Evidence:** `rehearsal.json`, 13 screenshots, the exported session.

### 6.2 Performance rehearsal

`tools/bench/defense-rehearsal.ts` of the frozen version, with the parameters of 2026-12-11:
- headed Chrome on the real GPU, passenger and researcher windows open;
- two configurations, two runs each, two minutes per run;
- A/B with «Mostrador A»; check-in with «ZM 2041 · Londres».

**Conditions:**
- the same MacBook Air M2, macOS 26.5, Chrome 158.0.8127.108, the production build of the clean clone;
- **on battery, by Fabricio's decision**, with Low Power Mode off; the rehearsal of 2026-12-11 was on mains power;
- load average about 5 at the start.

| Scenario | Configuration | Run | Passenger: FPS · p95 · max. | Researcher: FPS · p95 · max. | Calls |
|---|---|---|---|---|---|
| A/B | 1920 × 1080 · DPR 1 | 1 | 59.7 · 17.6 ms · 533 ms | 59.7 · 17.6 ms · 333 ms | 29 / 30 |
| A/B | 1920 × 1080 · DPR 1 | 2 | 60 · 17.5 ms · 18 ms | 60 · 17.5 ms · 33 ms | 29 / 30 |
| A/B | Native · DPR 2 | 1 | 60 · 17.6 ms · 50 ms | 60 · 17.6 ms · 83 ms | 29 / 30 |
| A/B | Native · DPR 2 | 2 | 60 · 18.5 ms · 19 ms | 60 · 18.5 ms · 33 ms | 29 / 30 |
| Check-in | 1920 × 1080 · DPR 1 | 1 | 60 · 18.5 ms · 33 ms | 60 · 18.5 ms · 19 ms | 38 / 49 |
| Check-in | 1920 × 1080 · DPR 1 | 2 | 60 · 18.1 ms · 19 ms | 60 · 18.2 ms · 19 ms | 38 / 49 |
| Check-in | Native · DPR 2 | 1 | 60 · 17.6 ms · 18 ms | 60 · 17.6 ms · 32 ms | 38 / 49 |
| Check-in | Native · DPR 2 | 2 | 60 · 17.6 ms · 18 ms | 60 · 17.6 ms · 33 ms | 38 / 49 |

- **M-9 (p95 ≤ 33 ms) met** in the 16 measurements: p95 17.5–18.5 ms. On 2026-12-11, on mains power, it was 17.6–17.7 ms.
- **M-7 (≤ 60 calls) met:** 29 / 30 in A/B and 38 / 49 in check-in, the same as on 2026-12-11.
- **Spike:** one isolated spike of 533 ms (passenger) and 333 ms (researcher) in the first A/B run. On 2026-12-11 the first A/B run also had one (350–384 ms); the cause is still not isolated.
- **Exports:** 16 attempts in 8 sessions, all `success_independent`, with build `7976663`, clean tree and fixed conditions.
- **3 s wait:** shown to the researcher in **all 16**, 2–87 ms after the passenger entered the zone. This is the notice the first end-to-end run failed to sample under load.
- **Files:** [`f3/defense-rehearsal-m2-f3-ab.json`](../technical/validation/f3/defense-rehearsal-m2-f3-ab.json), [`…-checkin.json`](../technical/validation/f3/defense-rehearsal-m2-f3-checkin.json).

### 6.3 Guide and backup session

- **Guide:** [docs/DEFENSE_GUIDE.md](../DEFENSE_GUIDE.md), with commands, links, controls, procedure and fallback.
- **Backup session:** [docs/technical/validation/f3/defense-backup-session-ab.json](../technical/validation/f3/defense-backup-session-ab.json), the export of §6.1. It was recorded by an automated run, not by a participant, and the file says so (`meta.automatedTest`).

## 7. Evidence package (F.3.5)

Folder `~/Desktop/Airport-HRI-Audit-F-Final`, outside the repository, built like the F.0 package:
- repository files from `git archive` of the closing commit of F.3, each checked against its Git blob;
- the evidence of the runs outside Git copied with its SHA-256;
- one ZIP per category, the index `INDICE_ARCHIVOS.csv` / `.json` with the provenance of each file, `SHA256SUMS.txt`, a `LEEME` and the generator in `_generacion/`.

| ZIP | Content |
|---|---|
| `01_laminas_A3_definitivas` | the 22 sheets and TPL-000, PDF and PNG preview |
| `02_antes_despues_T4-011_ROB-005` | both sheets at `bfbf928` and now (PDF, PNG), and details rasterized from the PDF at 11.8 px/mm (the «Ø0.44» dimension and the scale bar, the OBS-1 label, note 2, the title block) |
| `03_blender_apertura_nativa` | `blender-inspection.json`, the 7 views, the inspection tools, and the two consecutive generations with their comparison |
| `04_mediciones_geometricas` | T4 comparisons (with the archived boxes and with those of the `.blend`), boxes, E-F1 routes, printed scale, layout, reproducibility, PNG metadata, determinism, `DIMENSIONS.md`, `navigation.json`, the F.3.3 logs and those of the full regeneration |
| `05_png_normalizacion_metadatos` | the 12 PNG files before (`5968f7a`) and after, `png-metadata.json` and the tools |
| `06_informe_y_matriz_F2` | F.2 report and consolidated matrix (with §7, the final state) |
| `07_informe_F3` | this report, `DEFENSE_GUIDE.md` and `DECISIONS.md` |
| `08_pruebas_unitarias_E2E` | logs and original reports of the clean clones: `npm ci`, typecheck, Vitest (JSON, JUnit), build, the three end-to-end runs with the Playwright reports and the traces of the failures, the isolated reruns, the analysis and the per-item map |
| `09_ensayo_defensa` | functional rehearsal (checks, 13 screenshots, backup session) and performance rehearsal (JSON, logs, conditions) |
| `10_manifiesto` | `manifest.json` |
| `11_nota_Claude_Desktop` | the note on the academic report (§2.3) |
| `12_README` | `README.md`, `README.es.md`, `CITATION.cff`, `facts.json` and the README previews |
| `13_inventario_cambios_desde_bfbf928` | every file changed since `bfbf928` (CSV and JSON): status, sizes and SHA-256 before and after, last commit, manifest class and command |

Resources identical to the F.0 package are not duplicated. The exceptions are the files the categories above need to be read on their own, such as the sheets, which all changed in F.2.

## 8. Still open (human checks)

- **GitHub in an authenticated browser session:** light and dark, mobile, Mermaid viewer. «Cite this repository» appears only with `CITATION.cff` on `main`, so it waits for the merge.
- **Printing the sheets on paper:** the PDFs were checked by geometry (A3 page, scale bars measured on the raster), not printed.
- **VoiceOver check (C03) and participant pilot:** not done, and not claimed.
- **Academic report:** the discrepancies are documented for Claude Desktop; any change to the report is Fabricio's decision.
- **Git history:** it keeps the earlier PNG files with the local path (§2.1).
- **Local path in two text files of phase E (X-6):**
  - `validation/final-validation-regression.json`, in the error text one harness case captures, written again on every run;
  - `tools/docs/i18n/TRANSLATION_BRIEF.md`, in a usage line.
  - F.3 was authorized for the metadata of the PNG files, so they were not changed. Removing them means editing the brief, and making the harness replace the path before it stores the error text.
- **Raw reports of the clean clones:** the copies in `f3/` have the scratch paths replaced by «<scratch>»; the originals, with the local path, are only in the evidence package.

## 9. Size

Working tree against `5968f7a`, with an estimate of the compressed blobs that Git adds:

| Group | Files | Tree change (KiB) | New blobs, compressed (KiB) |
|---|---|---|---|
| F.3 run evidence (`f3/`) | 10 | +522.4 | 61.3 |
| Other JSON (manifest, evidence) | 7 | +107.8 | 65.2 |
| PNG normalized (12) | 12 | −3.0 | 333.1 |
| Text (documents, tools) | 16 | +90.2 | 90.0 |
| **Total** | **45** (20 new) | **+717.4** | **≈ 550** |

- The history grows by about 0.5 MiB; most of it is the 12 PNG files, whose pixel data is the same but whose files are new blobs.
- The evidence package is not in Git.
- Indicative budget of the documentation (TOOLS.md §5): 25 MB, not reached.

## 10. Commits

| Commit | Content |
|---|---|
| `066f939` | `docs(F.3): normalize Blender PNG metadata, annotate D-022, final-validation tools` — F.3.1, `lib/png.ts`, `png-metadata.ts`, `f3-rehearsal.ts`, `reproducibility.ts` |
| `3d0af8b` | `docs(F.3): functional validation, defense rehearsal, guide and evidence` — F.3.2, F.3.4, `f3/`, `DEFENSE_GUIDE.md`, matrix §7, first version of this report |
| this commit | `docs(F.3): reproducibility, final report and matrix` — §5, `reproducibility.json`, X-6, size and commits |

- Each commit leaves the manifest consistent (`manifest-check.ts`: 0 discrepancies).
- The reproducibility check ran on `3d0af8b`. This commit adds only documents, the result of that check, and the outputs the link count feeds (`references.json`, `facts.json`).
