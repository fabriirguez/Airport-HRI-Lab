# Phase F.3 report (engineering documentation): final validation and reproducibility

**Date:** 2026-12-13 to 2026-12-14 (F.3.1: 2026-12-14).

**Status:** submitted for review, then corrected in **F.3.1 — Final Validation Corrections** (§11) after the Codex review of F.3. F.4 (closure and academic delivery) and G have not started; the PR is not merged.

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
| F.3.1 (corrections) | The 17 findings of the Codex review of F.3: P1 statements corrected, P2 checks strengthened, regressions, affected checks run again | met | §11 |

## 2. Pending items (step F.3.1 of the F.3 plan)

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

**The items requested, and the evidence that ran them.**
- **Assignment (F.3.1, F3R-1):** each of the 122 tests of the definitive run is assigned explicitly to the items it really checks, with its reason ([`f3/e2e-by-item.json`](../technical/validation/f3/e2e-by-item.json), from the Playwright report [`f3/e2e-report.json`](../technical/validation/f3/e2e-report.json); rules in `tools/docs/validation/f3-e2e-map.ts`). A test counts for an item only if it exercises it.
- **Outside the requested items:** 2 tests, the robot proposals view (`concepts.spec.ts:3`) and a pure helper (`robot-b.spec.ts:72`).
- **What the functional rehearsal (§6.1) adds:** headed Chrome with the real GPU, as at the defense. It does not repeat every item: what it does not do is covered only by the end-to-end suite.

| Item requested | End-to-end tests that check it (definitive run) | Functional rehearsal |
|---|---|---|
| Production server (every test: build + vite preview) | 122/122 | yes: both runs on `vite preview` of the clean clone |
| Interface · passenger | 73/73 | yes: the main mission |
| Interface · researcher | 15/15 | yes: attempt, metrics, build identity, export |
| Interface · operator (C09) | 9/9 | recognized by its heading and its notice (F.3.1); no C09 session |
| Interface · replay (C10) | 2/2 | yes: the exported file replayed; controls (F.3.1) |
| Interface · inspection (C01) | 41/41 | index with its 32 links, and the state ST-07 by URL (F.3.1) |
| Navigation · A/B scenario | 16/16 | yes: the main mission at ×1 |
| Navigation · check-in scenario | 10/10 | start only: its destinations, apart from A/B (F.3.1); no guided route |
| Adaptive following of the passenger | 5/5 | the wait, by behavior (F.3.1); not the recovery and «Reanudar» cycle |
| Export of JSON sessions | 11/11 | yes: the backup session, checked field by field (F.3.1) |
| Wizard of Oz (C09) | 14/14 | only `?mode=wizard` (control «wizard») and its refusal of another configuration (F.3.1); no C09 session |
| Replay of sessions (C10) | 2/2 | yes: 8 moments rebuilt, the whole attempt compared (F.3.1) |

The first version of this table (`8685d1c`) counted by keywords. It counted the collision test and the fixed-guiding test as adaptive following, missed the two adaptive keyboard tests, and missed a JSON download (§11).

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
| Links | `validation/references.ts` | 88 files · 1353 links · **0 broken** (after F.3.1) |
| Manifest | `validation/manifest-check.ts` | 316 outputs (3 in the private release) · 1563 inputs with a hash · 168 by git reference · **0 discrepancies** (after F.3.1) |

## 5. Reproducibility (F.3.3)

`tools/docs/validation/reproducibility.ts` produces again the resources of the manifest with the documented commands, in an isolated worktree of a commit, and compares each output with the committed file. It ran twice.
- **First run:** on `3d0af8b`, with the rules of F.3. It is kept as [`f3/reproducibility-8685d1c.json`](../technical/validation/f3/reproducibility-8685d1c.json).
- **Second run:** on `a049a08`, with the rules corrected in F.3.1 (F3R-11…F3R-14). It is the current [`reproducibility.json`](../technical/validation/reproducibility.json).

**What the tool writes, and what it does not:**
- **Worktree:** the regenerated outputs stay in `tools/docs/.cache/repro.noindex/tree`, ignored by Git; it was removed after each comparison.
- **Main tree:** the tool writes only `reproducibility.json` and its own entry of the manifest (field `mainTreeWrites` of the result). No committed resource was replaced by a regenerated one.
- **«not regenerated»:** not rewritten during the run, because it is the output of a run outside the generators (the F.3 evidence of the clean clones) or of a generator absent from the commands.

**What each result means:**

| Result | Meaning |
|---|---|
| binary | same SHA-256 |
| metadata | identical once **only** the generation metadata is blanked: in a PDF, `/CreationDate` and `/ModDate` of the `/Info` dictionary and the trailer `/ID`, with the same number of pages; in JSON, `generatedAt` and `builtAtUtc` |
| pixels | same resolved RGBA pixels (PNG; JPEG and single-page PDF rasterized by `sips`) |
| geometric | GLB whose mesh nodes pair one to one by name and world box (≤ 1e-6 m, duplicates kept), or a `.blend` whose native inspection of the regenerated file equals the committed one |
| differs | none of the above; explained below |
| not regenerated | see above |

**Results:**

| | First run (`3d0af8b`, F.3 rules) | Second run (`a049a08`, F.3.1 rules) |
|---|---|---|
| Commands | 61, all with exit 0, about 20 min | **62**: the 61 and `determinism.ts` (F3R-5); 61 with exit 0, `determinism.ts` exit 1 (below); about 27 min |
| Outputs compared | 311 | 315 |
| binary | 235 | **235** |
| metadata | 23 PDF | **23 PDF**, page counts equal (1) |
| geometric | 3: the two textured GLBs, `terminal_t4.blend` through its box file | **3**: textured GLB of check-in (205 nodes, none duplicated); `companero.blend` and `terminal_t4.blend` **through the native inspection of the regenerated files**; the A/B GLB is binary-identical this time |
| differs | 39 | **40** |
| not regenerated | 11 | **14**: the 13 files of `f3/` and `f3-tools-regression.json` |
| By class: geometric · visual · documentary | 81 · **214** · **16** (§11: the first version of this report said 215 · 15) | 81 · 214 · 20 |

**Class `geometric` (81 outputs), second run: 77 binary-identical.** The other 4 differ only in values that are not geometry:
- **`blender-inspection.json`:** only the SHA-256 of the two `.blend` files it inspected, which in the worktree are the regenerated ones.
- **`readme-check.json`:** only the byte size of the README previews, visual JPEGs rendered again.
- **`robot/blender_bboxes.json`:** only the label «metres» / «meters». The file was produced by the generator of `b98294b`, as the manifest records; phase E changed the spelling in the generator.
- **`ROB-008.svg`** (new in this run, F31-4):
  - The sheet embeds the Mermaid diagram of the robot architecture, whose rendering is not deterministic (random identifier, curve coordinates).
  - In this run `determinism.ts` produced the sheet again after the diagram had been rendered again, so the sheet changed with it.
  - What it draws is the same diagram; its content is checked by `verify-architecture.ts`.
  - This is also why `determinism.ts` exits 1 (42 of 43 identical, the other one being ROB-008).

**Class `visual`, second run: 157 binary-identical**, among them every Cycles and WebGL render and the per-state GLBs; 23 PDFs same once blanked; 3 geometrically equivalent. The 31 that differ:
- **14 Mermaid diagrams:** random identifier and curve coordinates, as in the first run.
- **11 sheet previews (PNG):** ROB-003, 004, 009, VAL-ROB-001, T4-001, 005, 006, 007, 008, 010 and 011.
  - 0.004–0.4 % of the samples differ, by up to 88/255.
  - The set changes from run to run (9 sheets in the first run), while their SVG sources are byte-identical and their PDFs the same: the rasterization of the preview in Chrome varies.
- **Screenshots of the running application:** 2 interface captures and 3 README previews (JPEG).
- **`floorplan-previews.json`:** only the `lastCommit` field, left by the phase-E translation.

**Class `documentary`:** 1 binary, 14 not regenerated, and 5 with values of the run:
- the hashes of the release assets rendered again (`release.json`);
- a path and modification times (`final-validation-regression.json`, `readme-evidence-regression.json`);
- the list of the last normalization (`png-metadata.json`);
- the result of the determinism check (`determinism.json`, ROB-008 above).

**Reading:**
- The class `geometric` reproduces what it promises, except the dependence of ROB-008 on a non-deterministic diagram (F31-4, a limitation).
- Every Cycles render, WebGL render and per-state GLB reproduces byte for byte.
- The two `.blend` files are proven equivalent by opening the regenerated files themselves.
- What varies is the presentation: Chrome's rasterization of previews and screenshots, Mermaid's identifiers and curves, compressed `.blend` bytes, and PDF generation dates.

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

**Repeated in F.3.1 with the corrected checks** (2026-12-14 16:52–16:55 UTC, battery, load average 5.6 at the start): **12/12** ([`f3/rehearsal-f3.1.json`](../technical/validation/f3/rehearsal-f3.1.json); the F.3 run stays in `rehearsal.json`).
- **Stricter checks:**
  - the export carries `meta.automatedTest = true`, the session schema and attempt 1 closed without errors or helps;
  - the replayed attempt equals the live one field by field in the 8 moments;
  - each interface is recognized by an element of its own: the operator heading and its notice, the 32 links of the inspection index, the replay controls, the outcome in the researcher view;
  - the check-in destinations (flights ZM 2041, ZM 2043, ZK 1187, desk 785) are its own, and the A/B ones (CK-A, CK-B) stay apart.
- **14 URLs: the 13 forms of the guide's links and parameters, and the wrong form it used to give**, each opened and its effect read from the application:
  - conditions, scenario and view;
  - `?` and `&` combinations;
  - `?mode=wizard` (control «wizard»), and its refusal of `&following=adaptive`;
  - `/&following=adaptive` opens the mission with fixed guiding, because it is a path, not a query.
- **Adaptive following, by behavior:** after «Guíame» the passenger stays still.
  - With `?following=adaptive`, the robot stops in `waiting_passenger` with the «Te espero aquí» panel (`follow_wait`) at 7.97 m, about 7.9 s later.
  - With fixed guiding it goes on without waiting, to 20.3 m in 20 s.
- **Defects of the rehearsal script found while repeating it, and corrected:** the runs they affected were set aside, not kept as evidence.
  - the play check of the replay had a fixed upper bound of 2.2 s that ignored the latency of the clicks (2217 ms played; now it is compared with the real time measured between the clicks, as `replay.spec.ts` does);
  - the adaptive check read the robot panel before its redraw (≤ 100 ms after the state change; now it waits for it, as the end-to-end suite does);
  - the first version waited 30 s for each absent element of a page; it was stopped and corrected.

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
- **F31-4:** `ROB-008.svg` depends on a non-deterministic Mermaid render. Its bytes change if the diagram is rendered again before the sheet; it is a limitation.
- **F31-5:** `f3-tools-regression.json` is not among the commands of the reproducibility check; it is a limitation.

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
- **F.3.1:** 23 files changed, 7 of them new; +344.8 KiB in the tree and about 160 KiB of compressed blobs, mostly the evidence of the second rehearsal and the first reproducibility check kept in `f3/`.

## 10. Commits

| Commit | Content |
|---|---|
| `066f939` | `docs(F.3): normalize Blender PNG metadata, annotate D-022, final-validation tools` — F.3.1, `lib/png.ts`, `png-metadata.ts`, `f3-rehearsal.ts`, `reproducibility.ts` |
| `3d0af8b` | `docs(F.3): functional validation, defense rehearsal, guide and evidence` — F.3.2, F.3.4, `f3/`, `DEFENSE_GUIDE.md`, matrix §7, first version of this report |
| `8685d1c` | `docs(F.3): reproducibility, final report and matrix` — §5, `reproducibility.json`, X-6, size and commits |
| `a049a08` | `docs(F.3.1): corrections of the Codex review of F.3 (tools, regression, rehearsal, guide)` — F3R-1…F3R-17 in the tools, the regression, the second rehearsal and the guide |
| `2ea9866` | `docs(F.3.1): second reproducibility check, report and matrix` — §5, §11, matrix §8 |
| this commit | `docs(F.3.1): complete F3R-11 and F3R-15 after the focused review` — `/Info` read only in the trailer, export check with the closed attempt and its events, 3 regression cases, URL count wording |

- Each commit leaves the manifest consistent (`manifest-check.ts`: 0 discrepancies), except `a049a08`, explained below.
- The first reproducibility check ran on `3d0af8b`, the second on `a049a08`. The commits that follow each check add only documents, its result, and the outputs the link count feeds (`references.json`, `facts.json`).
- `a049a08` leaves 2 discrepancies, the two inputs of `reproducibility.json` that it changed; the next commit regenerates that file.

## 11. F.3.1 — Final Validation Corrections

Codex reviewed F.3 (`5968f7a..8685d1c`) and found 17 problems, 6 P1 and 11 P2. Fabricio approved correcting all of them as **F.3.1 — Final Validation Corrections**, which is not to be confused with step F.3.1 of the F.3 plan (§2).

- **Verification:** each finding was checked in the code or reproduced before correcting it.
- **Effect:** none changes a measured result.
  - The P1 were statements: the E2E table, what the rehearsal covers, the power in the manifest, the class counts, the description of the regeneration, and the URLs of the guide.
  - The P2 were checks weaker than stated.
- **Matrix with the correction and the evidence before and after of each:** [consolidated matrix §8](DOCS_PHASE_F2_FINDINGS.md#8-codex-review-of-f3-f3r-and-f31--final-validation-corrections).

| ID | Sev. | Correction | Before → after |
|---|---|---|---|
| F3R-1 | P1 | E2E tests assigned explicitly to the items they check | Adaptive following 4 tests, 2 of them wrong → 5; export 8 → 11 |
| F3R-2 | P1 | §3 separates what the functional rehearsal checks from what only the E2E suite covers | One sentence → table per item |
| F3R-3 | P1 | Manifest of the performance files: battery | «Mains power» → «battery» |
| F3R-4 | P1 | Class counts of the first reproducibility run | 215 / 15 → 214 / 16 |
| F3R-5 | P1 | `determinism.ts` added to the regeneration; what the tool writes in the main tree is recorded | §5 |
| F3R-6 | P1 | Guide: `?` for the first parameter, `&` for the next; full C09 URL | `/&following=adaptive` (no effect) → `/?following=adaptive`, read from the application with its behavior |
| F3R-7…9 | P2 | PNG pixels resolved to RGBA before hash and difference | Collision, false difference, palette blindness → corrected (regression) |
| F3R-10 | P2 | tEXt / zTXt / iTXt decoded; personal paths for macOS, Linux and Windows; a lone date is not Blender's | 1/5 → 5/5 paths; lone date «Blender» → not |
| F3R-11…14 | P2 | Only generation metadata blanked; pages counted; GLB nodes as a multiset; `.blend` through the native inspection of the regenerated file | Each defect reproduced, then detected (regression); new run §5 |
| F3R-15…17 | P2 | Rehearsal: automated flag and closed attempt, whole replayed attempt, own elements of each interface, check-in apart from A/B | Altered inputs pass → fail (regression); rerun 12/12 |

**Checks of F.3.1:**
- **Regression:** `tests/f3-tools.regression.ts`, **23/23** (20, plus 3 after the focused review). In each case the earlier code fails where it runs on the same input.
- **Functional rehearsal:** **12/12** (§6.1), with the 14 URLs and adaptive following by behavior.
- **Code checks:** typecheck OK; unit tests **252/252**.
- **Inspection and metadata:** Blender inspection 10/10 again, its PNG files byte-identical; PNG scan 200 files, 0 text chunks, and the 5 masks identical to `5968f7a` with the new pixel resolution.
- **Documents:** links 0 broken; READMEs 25/25; translations 74/74.
- **Regeneration and manifest:** the full regeneration and comparison run again (§5); manifest 0 discrepancies.
- **Not repeated:** the 122 end-to-end tests. The simulator is unchanged, and the authentic report of the F.3 run is kept; only its classification changed.
- **Found during F.3.1 and corrected** (matrix §8, F31-1…3):
  - two defects of the rehearsal script, a fixed time bound and a read before the redraw;
  - the user name written in a guard of `f3-collect.ts`.
- **Found during F.3.1 and recorded as limitations** (F31-4, F31-5):
  - `ROB-008.svg` depends on the non-deterministic Mermaid render;
  - the F.3.1 regression is not among the commands of the reproducibility check.

**Focused review of F.3.1** (Codex, read-only, the 17 findings only):
- **Result:** 15 resolved and 2 partly resolved (F3R-11, F3R-15, P2).
- **Completed in the commit that closes F.3.1:**
  - the `/Info` reference of a PDF is read only in its trailer;
  - the export check requires the attempt closed and its events in attempt 1.
- **Wording:** one sentence on the URL count, corrected.
- **The evidence of F.3.1 is not affected:** the backup session is closed with its events in attempt 1, and the repository's PDFs carry `/Info` only in their trailer.
- **Provenance:** the outputs produced before these two changes, the second reproducibility check and the second rehearsal, record `compare.ts` and `f3-checks.ts` as of `a049a08` in the manifest.
- **Detail:** matrix §8.

