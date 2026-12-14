# Phase F.2 report (engineering documentation): consolidated audit corrections

**Date:** 2026-12-13.

**Status:** submitted for review. F.3 (final validation and closure) and G (improved Blender models in the simulator) have not started.

**Branch and PR:** `docs/presentacion-ingenieria`, PR #21 as a draft, not merged. The repository stays private.

**Base:** `bfbf928`, the closure of phase E approved by Fabricio.

**Documented version:** `7976663`, tag `final-2026-12-11`. `src/` and `tests/` are identical to it.

**Matrix of every finding:** [DOCS_PHASE_F2_FINDINGS.md](DOCS_PHASE_F2_FINDINGS.md).

## 1. Scope

Fabricio authorized F.2 after the independent audit of ChatGPT on the evidence package of `bfbf928` (phase F.1). The scope:

- **F.2.1:** contrast every finding of the audit against the code and the original files, and correct only what holds;
- **F.2.2:** the visual and documentary findings F-V01…F-V05, F-H01, F-H02, F-R01, F-E01…F-E04, F-D01 and F-REP01, a review of the 22 sheets as a whole, and F-UI01 as an optional improvement;
- **F.2.3:** E-F1;
- **F.2.4:** the statuses of the decisions and of R9, with closure annotations and no new feature;
- **F.2.5:** the original `.blend` files opened directly, and the full T4 comparison;
- **F.2.6:** the real presentation on GitHub, and the academic report if available;
- **F.2.7:** validations, matrix, reports and PR.

The generators were corrected, never the derived files by hand. Nothing in `src/`, `tests/`, the frozen configuration, the tag, the private release, the academic report or the Spanish originals changed.

## 2. Contrast of the audit

Every finding was checked before acting. The result for each one is in the matrix:

- **Confirmed as stated:** 12 findings, F-V01, F-V02, F-V03, F-V05, F-H01, F-H02, F-R01, F-E01…F-E04 and F-REP01.
- **Confirmed with nuance:** 2 findings.
  - **F-V04:** for ROB-008, the diagram is limited by its width. Its text is 2.05 mm, and the other layouts, rendered and measured, give smaller text. It was kept.
  - **F-D01:** D-030's figure of 23 event types could not be reproduced. It is kept as written, with the counts that were measured.
- **Evaluated without change:** F-UI01. GitHub already links every README image to its full-size file.
- **Found during F.2:**
  - X-1 (spelling in T4-009);
  - X-2 (a sentence of `ARCHITECTURE.md` about the academic report);
  - X-3 (status of D-022, not changed);
  - X-4 (title-block cells were not measured before).

The independent measurements of the audit were reproduced where they could be: routes, T4 comparison, inventories and coverage. They agree (§6).

## 3. Corrections

### 3.1 Sheets (F-V01…F-V04, X-1)

**A layout check of all 23 sheets.** `tools/docs/validation/sheet-layout.ts` renders every SVG in Chrome and reports:
- text outside the page or the frame;
- overlaps between texts;
- title-block texts that cross a cell divider;
- texts that run out of their box;
- the effective height of every text, embedded diagrams included.

Since the Codex review of F.2 (F2R-6, §11), the other checks cover the text of embedded diagrams too. A synthetic sheet is also measured first, as a self-test.

At `bfbf928` it found exactly the problems of the audit, in ROB-005 and T4-011, and a smallest text of 1.8 mm on every sheet.

**Corrections, all made in the generators:**
- **Title block (`sheet/sheet.ts`).** Captions and provenance go from 1.8–1.9 mm to 2.2 mm. A value too long for its cell keeps its main part in bold and its parenthesized qualifier in regular 2.2 mm text.
- **ROB-005.** The «OBS-1» label sits outside the dashed envelope, with a leader.
- **T4-011.** The 1:50 scale bar moves 6 mm down, out of the «Ø0.44» dimension.
- **T4 sheets.** Drawing and table texts of 1.8–1.95 mm go to 2.0 mm. The numbering notes of T4-004 and T4-011 now say: didactic numbering, fictitious airlines and flights. T4-009 says «8-neighbor».
- **Revisions.** Every sheet goes to revision B, ROB-008 to C, dated 2026-12-13. The history is in `docs/technical/robot/README.md` and `docs/technical/t4/README.md`.
- **ROB-008.** Its diagram keeps the horizontal layout. Rendered and measured, the vertical layouts give 1.11 mm text against 2.05 mm.

**Result:**
- **Layout:** 23/23 sheets without problems; smallest text 2.0 mm (5.7 pt).
- **Drawing:** the drawn elements are identical on 20 sheets. The three exceptions are the OBS-1 leader, the moved scale bar and the taller notes box of ROB-008.
- **Texts:** the only texts that change are the revision, the date and the corrected notes; no dimension changes.
- **Printed scale:** 20/20 bars within ±0.085 mm, A3 page.
- **Physical print:** none was made.

### 3.2 Checks of the READMEs and harness (F-E01…F-E04)

- **F-E01.** `readme/claims.ts` reports a YAML construction error, such as an alias without its anchor, as an explicit YAML error. It used to throw an exception.
- **F-E02.** A code fence is only a fence that opens a line, and its lines are kept. A code span of any length keeps its text.
- **F-E03.** Consecutive quote lines form one paragraph.
- **F-E04.** `lib/before.ts` also recognizes an uncaught exception without a stack trace (`throw "boom"`). The reader of the old README checker requires the exit code to agree with its report.
- **Regression.** `final-validation.regression.ts` adds 7 cases, 54 in total.
  - **Five F-E cases**, each also run with the `claims.ts` of `bfbf928`. That version threw an exception on the unresolved alias, let the inline span and the fenced block through, and rejected the wrapped approved statement. The wrapped misreading is a control that both versions detect.
  - **Two self-tests of the harness:** a fresh passing report followed by `throw "boom"`, and a passing report with exit code 1. Both are classified as «error».

### 3.3 Documentation

- **F-V05.** `docs/technical/t4/DIMENSIONS.md` gets a section, written by its generator, on the two box conventions: the inventory box against the vertex box.
- **F-H01 and F-H02.** A traceability section is appended to the proposal C inventory, and a note is added under D-022. The historical heading, figure and figures are not changed.
- **F-R01.** R9 becomes **Partial** in `docs/TRACEABILITY.md`.
- **F-D01.** Every header of `DECISIONS.md` keeps its original status and adds «→ new status (F.2 closure)», with an annotation that cites the evidence (§5).
- **F-REP01.** `docs/technical/TOOLS.md` §4 explains how to restore the inputs outside Git (private release, build of `7976663`, historical trees), and how an audit copy must state what it could not check. The message of `manifest-check.ts` says where a cache input comes from, and an absent input is still a discrepancy.
- **X-2.** `docs/ARCHITECTURE.md` and the comment of ARQ-13 now say that the academic report *describes* `8a91a40`. Before, they said it used its screenshots, but the PDF has none.

## 4. E-F1

`tools/docs/validation/ef1-routes.ts` runs the proposal tool of `33b6186`, the commit that recorded proposal C, twice on the same plan: as it was, and with only `src/sim/nav/astar.ts` of `8a91a40` (D-022). It checks, 6/6:

- the first run reproduces the recorded figures and the second gives those of `navigation.json`;
- both runs use the same plan and the same cells, and only `astar.ts` changed between them;
- every final length is the cell-center path plus the two segments to the exact origin and goal, 0.1768 m each;
- the proposal C plan and the active plan v2 have the same geometry; they differ only in id, version, title and description, which is why their hashes differ.

| Route | Recorded (2026-12-02) | Final |
|---|---:|---:|
| Robot to A | 35.51 m | 35.87 m |
| Robot to B | 35.60 m | 35.95 m |
| Passenger to A | 38.01 m | 38.37 m |
| Passenger to B | 38.08 m | 38.43 m |

The historical figures are kept as recorded. The conclusion of the audit, that the difference comes from the segments between the exact positions and the cell centers introduced by D-022, is confirmed.

## 5. Decisions and R9

The statuses were changed only where the evidence suffices. The table with the evidence of each decision is in the matrix, §2.

- **D-001…D-012:**
  - applied: D-001; D-002 with TypeScript 5; D-005 with other values; D-010 with 0.25 m cells; D-011 with its design superseded; D-012 historically;
  - partly applied: D-003, D-007;
  - superseded: D-004, D-006, D-008;
  - not applied: D-009.
- **D-015 → applied.** The rule is recorded as applied in `assets/MANIFEST.md`, enforced by `.gitignore` and the invariants, and kept by Fabricio as a standing instruction.
- **D-030, D-032 and D-033 keep «accepted»** and get annotations:
  - D-030: its 23 types could not be reproduced (25 in the code and 24 in the dictionary at `46b0fee`; 45 final);
  - D-032: 23 entries at its block, 32 final;
  - D-033: erratum, because the accepted script c09-v2 has five categories.
- **R9 → Partial.** The moderator can mark help and abandonment, restart and export. It cannot add a time-stamped note, start the task or jump to a mark. No feature was added.
- **X-3.** D-022 still says «proposed (block 3)». It is not in the authorized list, so it was not changed.

## 6. Blender and the full T4 comparison

**Inspection.** `tools/docs/validation/blender-inspect.ts`, with `tools/docs/blender/inspect_blend.py`, opens copies of `companero.blend` and `terminal_t4.blend` in Blender 5.3.1. It reports what the files hold, independently of the scripts that built them: collections, objects, meshes, materials, images, cameras and lights. 9/9 checks:

- **Robot:**
  - the 12 meshes of «Original», with boxes equal to those recorded when the file was built (0 m) and to the real builder (≤ 0.036 mm, float32);
  - envelope without the arrival arc 480 × 1950 × 450 mm.
- **T4:**
  - 33 + 31 groups and top-level objects equal to the build record (0 m);
  - 169 and 205 mesh objects, as many as the release GLBs;
  - scene box equal to the GLB (≤ 0.015 mm).
- **Images:** 22 of 24 and 45 of 47 are packed; the other two are Blender's «Render Result» and «Viewer Node».
- **Originals:** unchanged (SHA-256 before and after).

New orthographic Workbench views: robot front, side and top; T4 plan without roof and south view of each scenario. They are in `docs/technical/validation/blender-inspection/`.

**Full T4 comparison.** `t4-compare.ts` PASSED, 8/8, and its result is identical to the committed `comparison.json`. It was run again with the boxes measured now from the `.blend` (`t4/comparison-from-blend.json`): PASSED, 8/8.

| Measure | This run | Audit (independent) |
|---|---|---|
| Plan ↔ scene | 64/64, deviation 0 at the tool's precision | 64/64, max 0.003052 mm |
| Scene ↔ Blender | 33/33 and 31/31 groups | 33/33 and 31/31, max 0.012213 mm |
| IoU WebGL / Blender | 0.9994 / 0.9924 | 99.9353 % / 99.2446 % |
| Coverage, every obstacle | 0.9895 / 0.9894 | 98.9459 % / 98.9369 % |
| Coverage, filtered | 1 / 0.999974 | 100 % / 99.9974 % |
| Grids and routes | as the audit of phase A | 4/4 grids, 12/12 routes |

The maquettes were not redesigned and the materials were not improved (G).

## 7. GitHub and the academic report

**GitHub.** GitHub's server rendering of both READMEs on the PR branch was fetched with the authenticated API; this is the HTML that github.com shows.
- **What it contains:**
  - the 23 index links resolve, including the accented Spanish anchors;
  - the 73 relative targets exist on the branch;
  - the external links are only the repository and the private release, which has its 3 assets;
  - the Mermaid block is present;
  - every image is wrapped by GitHub in a link to its full-size file.
- **Light and dark, desktop and mobile:** the local preview of E2 (8/8) stands, because the READMEs have not changed since.
- **«Cite this repository»:** GitHub's documentation says it appears only when `CITATION.cff` is on the default branch. The file is on the PR branch, not on `main`, so it cannot be seen before a merge, which is not authorized.
- **Not seen:** the page in a browser session on github.com (the Mermaid viewer and the mobile app). This repository is private, and no session was used.

**Academic report.** The final report (`Memoria_final_Airport_HRI_Lab.pdf`, 120 pages, SHA-256 `fe903d8c…`) was contrasted read-only and was not modified.
- **What it describes:** `8a91a40`; it was written on 2026-12-03, before blocks 6–10.
- **It claims no more than the repository:**
  - «AirStar» is used only for the predecessor;
  - no WCAG conformance, no moderator notes, no speech recognition or LLM, no participant data.
- **Where it is outdated against the final version:**
  - the C09 operator view, C10 replay and adaptive following;
  - the text «Hemos llegado.», which the final version separates into «Te espero aquí» and «Has llegado ✓»;
  - four C09 request categories, where c09-v2 has five.
- **Sources:**
  - F08, F10 and F12 are cited with located pages, while the register export marks them Index or Pending;
  - about 15 cited sources are not in the export.
- **Decision:** these points are for Fabricio and Claude Desktop.
- **Repository side:** the only fix is X-2.

## 8. Checks run

| Check | Command | Result |
|---|---|---|
| Frozen version | `tools/docs/lib/invariants.ts` | OK: the tag resolves to `7976663`; `git diff final-2026-12-11` over `src`, `tests`, the package files, `vite.config.ts` and `index.html` is empty; `assets/reference-private` has no tracked files |
| Typecheck | `npm run typecheck` | no errors |
| Unit tests | `npm test` · and inside `facts.ts` | **252/252** in 22 files |
| Sheets | `validation/sheet-layout.ts` | **23/23** without problems, the 27 texts of the ROB-008 diagram included; self-test OK; smallest text 2.0 mm |
| Printed scale | `validation/robot-pdf-scale.ts` (robot and T4) · `tests/pdf-scale.regression.ts` | robot 4/4 bars, T4 16/16 bars, error ≤ 0.064 mm (±0.085) · REGRESSION OK |
| Architecture | `verify-architecture.ts` · `tests/architecture-diagrams.regression.ts` | **188/188** · REGRESSION OK, 34 cases (run again after F2R-4) |
| Regression E3/E4/F.2 | `tests/final-validation.regression.ts` | REGRESSION OK, **61** cases: 54 after the audit corrections, plus 7 from the Codex review (§11) |
| Translations | `i18n/check-translation.ts` | **74/74** without structural failures |
| Originals | `i18n/check-originals.ts` | **74/74** expected originals identical to `b98294b`; 75 files in the archive; 0 missing, modified, unexpected or untranslated |
| READMEs | `readme/check-readme.ts` | **25/25** |
| E-F1 | `validation/ef1-routes.ts` | 6/6, with the exact «only astar.ts» check (F2R-7) |
| Blender | `validation/blender-inspect.ts` | 9/9, with the mesh counts required to agree (F2R-8) |
| T4 | `validation/t4-compare.ts` (twice) | PASSED 8/8; PASSED 8/8 with the Blender boxes measured in F.2 |
| Citation | `cffconvert` 2.0.0 | valid against schema 1.2.0; `CITATION.cff` unchanged |
| Links | `validation/references.ts` | 85 files · 1323 links · **0 broken** |
| Determinism | `validation/determinism.ts` | **43/43** identical hashes; 38 resources not regenerated (run without Blender and without the browser) |
| Manifest | `validation/manifest-check.ts` | 300 outputs (3 in the private release, 0 not downloaded) · 1545 inputs with a hash · 139 inputs by git reference · **0 discrepancies** |
| T4 integrity | `tests/t4-integrity.regression.ts` | REGRESSION OK (run again after F2R-4) |
| Not run | — | end-to-end tests (the simulator does not change); the browser and Cycles generators of models and renders (nothing changes in them). After the Codex review, unit tests, printed scale, originals, T4 comparison, citation and determinism were not run again: nothing they read changed |

## 9. Still open

- **GitHub in a browser session** (F-G01), and «Cite this repository», which needs `CITATION.cff` on `main`.
- **D-022** (X-3).
- **The academic report against the final version** (F-M01).
- **VoiceOver and participants:** not done, and not claimed.
- **Printing on paper.**
- **Metadata of the Blender renders:** Blender writes the render date and time and the path of the copied `.blend` into each PNG of `blender-inspection/`. That path includes the local user folder, so each run changes the bytes but not the pixels. Turning it off is for F.3.

These are for F.3 or for Fabricio's decision.

## 10. Size

Working tree against `bfbf928`, with an estimate of the compressed blobs that Git adds:

| Group | Files | Tree change (MiB) | New blobs, compressed (MiB) |
|---|---|---|---|
| Sheets, 23 × (PDF, PNG) | 46 | −0.40 | 7.61 |
| SVG (23 sheets and ARQ-13) | 24 | +0.00 | 1.36 |
| Blender inspection renders (PNG) | 7 | +0.35 | 0.28 |
| JSON (evidence and manifest) | 11 | +0.15 | 0.07 |
| Text (documents and tools) | 29 | +0.09 | 0.18 |
| **Total** | **117** (18 new) | **+0.19** | **≈ 9.5** |

- The working tree barely grows.
- The history grows by about 9.5 MiB, mostly from the regenerated sheets.
- Each sheet changes in its title block, so all 23 had to be regenerated.
- The corrections of the Codex review (§11) change 25 files: +24.7 KiB in the tree and about 0.4 MiB of compressed blobs. Most of it is the manifest and the 7 Blender PNGs rendered again.

## 11. Codex review of F.2

Codex reviewed `bfbf928..8dc8e4b`: a focused, read-only review of seven areas. It confirmed the frozen paths and the tag, the F-E cases, the sheets whose drawing changed, the historical routes, the manifest, and the decision annotations and R9.

It found **eight P2 problems** in the tools. Each one was reproduced in memory or read in the code before Fabricio approved the corrections. None changes a committed result. Detail: [matrix §6](DOCS_PHASE_F2_FINDINGS.md#6-codex-review-of-f2-f2r).

- **README checks (F2R-1…F2R-3, `readme/claims.ts`):**
  - a code span at the start of a line is no longer taken for a fence (CommonMark rule);
  - text between angle brackets inside code is kept;
  - a fenced block is read as one text, so a sentence wrapped over its lines is read whole.
- **Harness (F2R-4, F2R-5):**
  - a run that exits 0 is never taken for an uncaught exception;
  - a run ended by a signal is an error whatever report it left. The originals reader had the same flaw.
- **Sheets (F2R-6):**
  - every check now covers the 27 texts of the ROB-008 diagram;
  - a synthetic sheet is measured first as a self-test;
  - 23/23 sheets are still without problems.
- **E-F1 (F2R-7):**
  - the check now requires that the two trees that are run differ only in `astar.ts`;
  - it also requires that, in `src/sim/`, the range `33b6186..8a91a40` changes only that file;
  - the full list of files the range changed is recorded.
- **Blender (F2R-8):**
  - the number of meshes must agree with the GLB (169 and 205);
  - the inspection was run again: 9/9, originals unchanged;
  - the PNGs keep the same pixels; only Blender's metadata changes.

**Found while correcting (X-5):**
- `t4/blender_bboxes_from_blend.json` had been derived by hand in F.2 and recorded under a command that did not write it. `blender-inspect.ts` now writes it, with the same content.
- The T4 comparison from those boxes was run again and does not change.
- The extra link of this report raised the link count from 1322 to 1323. So `facts.json` was generated again, and so were the badges that read it; their content does not change.

The regression goes from 54 to 61 cases. The checks run again are those of §8 that mention it, plus the README check (25/25) and the typecheck.

## Commits

| Commit | Content |
|---|---|
| `f8deb33` | `docs(F.2): consolidated audit corrections` — generators, regenerated sheets, tools, evidence, decisions and documents |
| `3026d88` | `docs(F.2): report and consolidated matrix` — this report and `DOCS_PHASE_F2_FINDINGS.md` |
| `8dc8e4b` | `docs(F.2): correct the count of new regression cases` — §3.2 said 9 new cases; there are 7, and the `bfbf928` rules fail on 4 of them |
| this commit | `docs(F.2): corrections of the Codex review of F.2` — F2R-1…F2R-8 (§11): tools, regression, evidence run again, matrix §6 and this report |

- Each commit leaves the manifest consistent: `manifest-check.ts` reported 0 discrepancies on `f8deb33` and on the commit of the Codex review.
- The report and the matrix are not inputs or outputs of the manifest.
