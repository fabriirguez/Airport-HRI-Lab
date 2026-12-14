# Phase D report (engineering documentation): architecture, interfaces and consistency

**Date:** 2026-12-12.

**Status:** submitted for review after **D6**, which fixes the 28 findings of an independent review (§8). Phase E does not start without authorization.

**Branch and PR:** `docs/presentacion-ingenieria`, PR #21 as a draft.

**Documented version:** `7976663`, tag `final-2026-12-11`. The tag has not been moved, and `src/` and `tests/` are identical to it.

## 1. Objectives and acceptance criteria

| ID | Criterion (phase D authorization) | Result | Evidence |
|---|---|---|---|
| D.1 | Explicit checks for duplicate identifiers in the GLB and in the correspondence with Blender, without the normalization hiding duplicates or producing ambiguous matches | met. The top-level groups of the GLB, the Blender objects (with their original name and the name normalized without `.NNN`) and the mesh names of the robot GLBs are checked. Result: unique identifiers and one-to-one matching, 33/33 in A/B and 31/31 in check-in | `validation/t4/comparison.json` (`uniqueIdentifiers`, `identity`) · `validation/robot/comparison.json` (38/38) |
| D.1 | Negative regressions for duplicates and absences: glass, panes, barrier rows, posts, kiosks and complete disappearance of the merged meshes | met: the 10 cases are detected with exit code 1 and a structured row; the control with the published files gives exit code 0 | `validation/t4/integrity-regression.json` |
| D.1 | Replace uncontrolled exceptions with structured results (identified element, `ok: false`, unsuccessful exit) | met. There are no longer any `[0]!` or `.at(-1)!` accesses to meshes that may be missing: each absence is a row with its element and its problem | `tools/docs/validation/t4-compare.ts` |
| D.1 | Keep the previous regressions and metrics | met. The C8 metrics do not change. **One C8 regression had to be adapted** (§4.2) | §3 |
| D.2 | `ARCHITECTURE.md` consistent with `7976663`, with Mermaid and SVG diagrams of the 13 requested topics, derived from the actual code | met: v1.0 has 13 diagrams ARQ-01…ARQ-13; v0.1 is preserved in `technical/history/` | `docs/ARCHITECTURE.md` · `technical/diagrams/architecture/` |
| D.2 | No nonexistent components, capabilities, transitions or algorithms | met and **checked automatically** (166/166). The state machines are compared with the transitions observed when running the real mission, and a regression with 16 deliberately introduced errors detects all of them | `validation/architecture-verification.json` · `validation/architecture-regression.json` |
| D.3 | Document the 8 pending interface elements: purpose, file, operation, relation to the experimentation and evidence | met. There are 15 screenshots of the final version: 7 reused from the media package of `7976663` and 8 new ones, taken with the `dist` of `7976663` with a clean tree | `technical/interfaces/README.md` · `technical/interfaces/captures/` |
| D.3 | 94/94 with valid evidence, without generic links, unjustified exclusions or artificial reclassifications | met: **94/94**. Each element links to its own section, with the anchor checked, and to its screenshots. Only the model column changes to «no aplica» ("not applicable"), because they are HTML interfaces without a 3D model. No element has been excluded or reclassified | `validation/COVERAGE.md` |
| D.4 | Update what is obsolete in `ROBOT_SPECIFICATION.md` and in the audit documents, preserving the history and distinguishing initial specification, effective implementation and limitations | met (§2) | §2 |
| D.4 | Do not modify the academic report; separate notes for Claude Desktop | met | `docs/academic/NOTAS_FASE_D_PARA_CLAUDE_DESKTOP.md` |
| D.4 | Keep T4-OBS-3 and the distinction between `8a91a40` and `7976663` | met. The note is made more precise: the C01, C09 and C10 views do not exist in `8a91a40`; this is checked with Git | `technical/t4/T4-OBS-3_NOTA.md` · ARQ-13 (C-2, C-3) |
| D.4 | Do not present sensors, speech recognition or capabilities that are not implemented | met. `ARCHITECTURE.md` §15 and `ROBOT_SPECIFICATION.md` §5.3 list them as nonexistent, and the verifier requires every named symbol to exist in the code | — |
| D.5 | Validations, references, diagrams, coverage, manifest, `typecheck`, tests and invariants | met (§3) | §3 |
| D.5 | Private release and models unchanged; draft PR; tag intact; no E2E because the simulator does not change | met. The release hashes do not change (`--bboxes-only` does not touch the `.blend`) | `technical/models/t4/release.json` |

## 2. Changes made

Only files in `docs/`, `tools/docs/` and root documents change. `src/`, `tests/`, `floorplans/`, `package.json` and the configuration do not change. The invariants hold (§3).

### D.1 · T4 validation

**`validation/glb.ts`:**
- `glbTopGroups()` returns the groups and the identifier problems: missing or repeated root, names of the form `Node_<índice>` and duplicates, which are withdrawn from the matching;
- the new function `glbMeshNameIssues()` detects meshes without a name or with a repeated name.

**Blender (`blender/build_t4_blend.py` and `t4/blender.ts`):**
- the top-level objects of each import are recorded (`topObjects`), with their original and normalized names;
- the `--bboxes-only` mode writes only `blender_bboxes.json`. This yields the boxes without regenerating either the `.blend` or the release.

**`validation/t4-compare.ts`:**
- **Matching with Blender.** It is done by normalized name and only when that name is unique. The other cases produce an explicit problem: missing in Blender, ambiguous match, extra in Blender or different box.
- **Floor plan elements.** The glass pane, the merged meshes of the kiosk bodies and of the queue belts of each block, each barrier row and each post are identified by their geometry. When they are missing, a structured row is generated.
- **Posts.** They are required to reach above 0.94 m, so that the belt ends, at 0.925 m, do not hide a missing post.
- **New check** `uniqueIdentifiers`.

**`validation/robot-compare.ts`:** unique mesh names are added for each robot GLB, as well as the check that no Blender part has been renamed as a duplicate.

**New regression:** `validation/tests/t4-integrity.regression.ts`.

### D.2 · Architecture

**Document.** `docs/ARCHITECTURE.md` moves to v1.0: 17 sections, transition and message tables, and links to code lines with the identifier checked. v0.1 is preserved verbatim in `technical/history/ARCHITECTURE_v0.1.md`.

**Diagrams** (`technical/diagrams/architecture/ARQ-01…13`, `.mmd` and `.svg`):
- general architecture, layers, information flow and windows;
- robot state machine, panel screens and A* navigation;
- kinematics and following, session lifecycle, and events and export;
- C09 sequence, C10 replay and cases C01–C10.

**Tools:**
- `diagrams/explore-mission.ts` runs the real mission with a fixed seed in six configurations. In `ui` mode it only presses the buttons the panel shows; in `api` mode it calls the methods in any state. It records each transition with the methods and events that produce it.
- `diagrams/verify-architecture.ts` performs 166 checks; `diagrams/embed-architecture.ts` embeds the diagrams in the document.
- Regression `validation/tests/architecture-diagrams.regression.ts`.
- `lib/markdown.ts` gathers the checks of links, anchors and `#Lnn`; the coverage matrix also uses it.

### D.3 · Interfaces

**Documentation and screenshots:**
- `technical/interfaces/README.md`: one fact sheet per element (UI.kiosk, UI.taskCard, UI.disclaimer, UI.controls, UI.researcher, UI.operator, UI.replay and UI.inspect);
- `technical/interfaces/captures/`: 15 JPEGs, 2.2 MiB in total.

**Tool.** `apps/captures.ts`:
- verifies the `dist` stamp: commit `79766630…`, `treeClean`;
- reuses the valid screenshots;
- takes the new ones with Playwright, following the steps of the E2E tests: C09 with the operator, the passenger and the researcher in the same context; the replay with the sample session; and the inspection.

**Coverage.** `traceability/links.json` is updated, and `build-coverage.ts` shows «no aplica» in the model column and checks the anchors.

### D.4 · Consistency

**`ROBOT_SPECIFICATION.md` §5:**
- §5.1 keeps the initial specification unchanged, with a note;
- §5.2 records the effective implementation, with where it is in the code and its decision: envelope, speed, acceleration and deceleration, footprint, social distance (not implemented), screen, states, patrol (not implemented), languages, responses and parameter logging;
- §5.3 lists the limitations.

**`docs/TRACEABILITY.md`:**
- the second section "4" becomes 5;
- the note in §3 clarifies that patrol is neither in the catalogue of 32 states nor in the code;
- the correspondence of `sim.pose` and `sim.follow.lost` with the actual names is explained;
- no status changes.

**`docs/ROADMAP.md`:** notes on F1-1, F1-4, F1-5, F1-8 and F1-9, whose initial wording does not match the implementation. The statuses do not change.

**`docs/DATA_DICTIONARY.md`:** three rows corrected:
- the values of `meta.condition`;
- the deceleration. *D6: this D4 correction was wrong: it said that the deceleration was twice `accel`. On arrival, the robot brakes at `accel`, and twice that value is only a cap. D6 redoes it (§8, H01);*
- the fifth C09 category, `off_task`.

The `dataDictionary.test.ts` test is still green.

**Audit:**
- `technical/AUDIT.md` carries annotations of what has been corrected;
- in `audit/verify-audit.ts`, check D-1 now reports the correction; before, it still returned «desactualizado» ("outdated").

**`docs/floorplans/README.md`.** It documents the provenance of the figures. The new `audit/floorplan-previews.ts` checks, without regenerating them, that each PNG corresponds to its SVG: ink IoU between 0.982 and 0.999.

**Other documents:**
- `technical/t4/T4-OBS-3_NOTA.md`: clarification about the versions;
- `docs/academic/NOTAS_FASE_D_PARA_CLAUDE_DESKTOP.md`: new notes for Claude Desktop.

### D.5 · Delivery

- **Indexes:** `technical/README.md` (phase table and annotated documentation), `TOOLS.md`, `validation/README.md`, `diagrams/README.md` and `tools/docs/README.md`.
- **New tool:** `validation/references.ts`, which checks the links of all the Markdown.
- **Determinism:** `validation/determinism.ts` now includes the architecture verification, its regression and the reference (link) check.
- **Size.** Phase D (D1–D5) adds **3.46 MiB** to the versioned tree: 15 JPEG screenshots (2.2 MiB), 13 diagram SVGs (0.9 MiB) and validation JSON.
  - On top of the final tag, the total goes from 28.5 MiB (phases A–C, size accepted by Work in C8) to **31.9 MiB**.
  - *D6: these figures were previously published with the unit "MB", but they were MiB (H14). The definitive value after D6 is in §8.*
  - LFS has not been configured and the private release has not been touched. This is submitted to Work.

## 3. Tests run

| Test | Result |
|---|---|
| `node --no-warnings tools/docs/lib/invariants.ts` | tag → `79766630b437…`; `git diff final-2026-12-11 -- src tests package.json … floorplans` **empty**; `assets/reference-private` without versioned files |
| `npm run typecheck` | no errors |
| `npx vitest run` | **22 files, 252/252 tests** (including `dataDictionary` and `stateCatalogue`) |
| `validation/t4-compare.ts` | complete glTF, 0 errors and 0 warnings in the 3 GLBs · unique identifiers · floor plan ↔ scene 62/62 · scene ↔ Blender 33/33 and 31/31 · IoU 0.9994 and 0.9924 · solid obstacles covered · grids and routes equal to the reference: **APROBADO (8/8)** ("passed") |
| `validation/robot-compare.ts` | **38/38** (14 new unique-name checks; the C8 metrics do not change: IoU 0.9995, 0.9993 and 0.9984) |
| `tests/t4-integrity.regression.ts` | **REGRESIÓN OK** ("regression OK"): 10 alterations detected with a structured row and exit code 1, and the control gives exit code 0. The same utility detects the duplicated name `plinth` in the robot |
| `tests/t4-blender.regression.ts` | **REGRESIÓN OK** after adapting it (§4.2): without the roof → «FALTAN: roof» ("MISSING: roof"); without `Node_198` → «FALTAN: Node_198»; published file → exit code 0 |
| `tests/gltf-validation`, `hlr-chain` and `pdf-scale` | **REGRESIÓN OK** all three |
| `diagrams/verify-architecture.ts` | **166/166**: 45 event types, 9 messages and 7 operator operations. Transitions that only the API allows: `choose→guiding` and `confirm→guiding` with `resumeRobot` (ARQ-OBS-1) |
| `tests/architecture-diagrams.regression.ts` | **REGRESIÓN OK**: 16 errors introduced, all detected by the expected check; the control gives exit code 0 |
| `traceability/build-coverage.ts` | **94 elements · 94 covered** (previously 86 + 8 «pendiente D» ("pending D")) |
| `audit/verify-audit.ts` | 28 checks · 0 discrepancies |
| `audit/floorplan-previews.ts` | 4 PNGs: ink IoU 0.9989, 0.9823, 0.9976 and 0.9830; mean difference 0.02–0.14/255 |
| `validation/determinism.ts` (without browser or Blender) | **43/43** geometric resources regenerated and **identical**. The 9 from the browser and Blender are not regenerated, by design, as in C8 |
| `validation/references.ts` (final run) | 77 files · 1128 links · **0 broken** |
| `validation/manifest-check.ts` | 242 outputs (3 in the private release) · 1349 hashed entries · 29 entries by Git reference · **0 discrepancies** |

The E2E battery is not repeated: the simulator does not change. The new screenshots were taken with the `dist` of `7976663`, without building anything new.

## 4. Findings and implementation decisions

1. **ARQ-OBS-1 · Transitions that the API allows but the panel does not.**
   - **What was observed.** Running `MissionSim` with direct calls, `resumeRobot()` leads from `choose` or from `confirm` to `guiding` when the robot is paused, or waiting with the distance recovered.
   - **Why it does not happen in the application.** The panel does not offer «Reanudar» ("Resume") on those screens, so the participant cannot produce them.
   - **Treatment.** It is documented in `ARCHITECTURE.md` §7 without fixing it, because `src/` is frozen. The diagrams show what the application allows.

2. **C8 regression made outdated by D.1.** When the matching with Blender moved to `topObjects` (D.1), the C8 `t4-blender` regression still removed the group only from the `groups` field, which is no longer used for matching. It stopped failing with the group missing.
   - **How it was detected.** When all the regressions were run again in D.5.
   - **Fix.** The regression now removes the group from both fields, as a real import without that group would, and detects it again.
   - **The comparator was correct:** with the group missing from `topObjects` it detects «falta en la importación» ("missing in the import").

3. **Anchors of headings with links.** The anchor calculation used the raw Markdown text. GitHub uses the already rendered text, so a heading with a link gave a different anchor, and two correct anchors of `models/README.md` appeared broken. This is fixed in `lib/markdown.ts`, which also ignores `#` lines inside code blocks.

4. **Layout of the state diagrams.** They are drawn top to bottom, because left to right they were more than 2900 px wide. An attempt was made to force the C01–C10 order in ARQ-13 with invisible links, but it made the layout worse and was discarded.

5. **Visual binaries.** The determinism run regenerates the PDFs and PNGs of the sheets. The 30 whose SVG did not change (29 of the sheets and VAL-ROB-001) are restored to the versioned copy and the manifest points to it, as in B7 and C8. No sheet has changed content in phase D.

6. **Provenance in the manifest.** The generators that change in phase D are recorded as entries by Git reference, with the version that produced each resource, and not with their current hash. This is done only when the recorded hash is exactly that of that version, without regenerating anything:
   - `blender/build_t4_blend.py` and `t4/blender.ts` (changed in D1) → `c1c5c6e`, for the masks, the Cycles renders and the `.blend` of the release. Running Blender again would change the release.
   - `apps/captures.ts` → D3 (`5963548`), for the 15 screenshots. The media package file, which is outside the repository, moves from `sources` to `params.externalSource`, with its SHA-256.

7. **What has not been touched.**
   - `DECISIONS.md` and the statuses in TRACEABILITY and ROADMAP: the changes are proposed in §5.
   - The academic report.
   - The README, which belongs to phase E.
   - The contradictory comments in `conceptB.ts`: they are in `src/` and are already listed as OBS-3 in `robot/OBSERVATIONS.md`.

## 5. Proposals for Work (not applied)

1. **Statuses of D-001 to D-012.** They remain "proposed". This is what the repository at `7976663` shows. Work decides the status of each one.

   | Decision | What is observed | Status that could apply |
   |---|---|---|
   | D-001 Repository and phases | own repository, reports per phase | applied |
   | D-002 Stack and versions | React 19, R3F 9, three 0.187, Vite 8, Zustand 5, Vitest 5 and Playwright 1.65. TypeScript is **5.9**, not 7; the decision itself anticipated downgrading one major version | applied with TypeScript 5 |
   | D-003 No backend, local persistence | no backend and with client-side export, but **without IndexedDB or localStorage**: the session lives in memory and is downloaded | partly applied |
   | D-004 Scenario of about 180 × 72 m | 144 × 80 m sector after D-014, D-017 and D-021 | superseded |
   | D-005 Parameterized archetype | parameters exported in `params`; values different from the initial ones (`ROBOT_SPECIFICATION.md` §5.2) | applied with other values |
   | D-006 States and patrol | other states and no patrol (D-031). *D6: it previously also cited D-019, which does not define states* | superseded |
   | D-007 Script and Wizard of Oz | fixed screen flow and Wizard of Oz with a closed script (D-033); no multilingual dialogue tree | partly applied |
   | D-008 `sim.*` / `participant.*` | actors without `sim.*`; `t_elapsed` instead of `t_sim`; `origin` column | superseded by the actor model |
   | D-009 Languages | Spanish only in the interface | not applied |
   | D-010 Grid and A* | own deterministic A*, with a **0.25 m** cell instead of 0.5 m | applied with another cell size |
   | D-011 Procedural robot | procedural robot in code; design B (D-024, D-025) | applied (design superseded) |
   | D-012 Documentation language | documentation in Spanish and code in English | applied |
2. **D-015.** It appears as "open" in `DECISIONS.md` and as "applied" in `assets/MANIFEST.md`. The decision is Fabricio's.
3. **Errata or addenda:**
   - D-033 says "four categories", but the `c09-v2` script has five;
   - D-030 cites 23 event types and D-032 23 catalogue entries, which were the figures of their block; today there are 45 types and 32 entries.
4. **R9** (moderator controls). `TRACEABILITY.md` §5 considers it "Implemented", but its criterion F2-4 is "Partial" in the ROADMAP because the timestamped notes and the jump to a mark are missing. "Partial" is proposed.

## 6. Limitations

- **Coverage of the state machines.** They are checked by random exploration with a fixed seed: 54,000 actions per mode. This is strong evidence that no reachable transitions are missing, but not an exhaustive proof. Reading the code agrees with what was observed.
- **`robot.no_route`.** It does not appear in the exploration: with the real data there is always a route. It is documented from the code.
- **Diagram SVGs.** They are generated by Mermaid in Chrome and depend on the browser fonts (class `visual`). GitHub draws the Mermaid source with its own style.
- **Interface screenshots.** The new ones were taken with a visible Chrome on this Mac. The reused ones come from a package external to the repository, whose hash is recorded in the manifest.
- **Previews in `docs/floorplans/`.** It has been measured that they correspond to their SVG, but the tool and fonts with which they were rasterized remain unknown.

## 7. Next steps

- **Phase E**, pending authorization: visual identity, professional presentation of the repository and bilingual README. The current README still shows the status of block 3, as the audit pointed out.
- Work's decision on the proposals in §5.

## 8. D6 · Fixes from the independent review

**Origin.** Codex could not review phase D because its usage quota had run out. At Fabricio's request, Claude Code carried out an independent review with three separate reviewers (T4 validation, architecture and documentation facts), and checked each finding in the code.

**What it found.** 28 real problems:
- 15 of content: false or imprecise statements;
- 9 gaps in the T4 validation (D1);
- 4 gaps in the architecture verifier (D2).

Fabricio approved fixing all of them in D6.

**How each fix is demonstrated.**
1. The regressions add one case per gap.
2. Each new case is also run with the tool as it was at the end of D5 (`8b4ef35`), on the diagrams or inputs of that version with the same defect (`tools/docs/lib/before.ts`).
3. This records that the defect used to pass, that it now fails for the expected reason and that the valid case still passes.

No tolerance or criterion has been adjusted to obtain results. The only new tolerance is the one for the measured deceleration, ±0.05 m/s², set before measuring; the one for the wait rings goes from 10 mm to 1 mm, the tolerance of all the other elements.

### 8.1 D6 matrix

| ID | Finding | Affected files | Fix | Evidence | Status |
|---|---|---|---|---|---|
| H01 | The robot "brakes at 1.0 m/s²": false. On arrival it brakes at 0.5 m/s² (profile `√(2·a·d)`); 1.0 m/s² is only the cap | `ROBOT_SPECIFICATION.md` §5.2, `DATA_DICTIONARY.md`, notes for Claude Desktop, ARQ-08, `ARCHITECTURE.md` §9, `AUDIT.md`; from phase B: `robot/CAPABILITIES.md`, `robot-functional-architecture.mmd` and ROB-008 (rev. B) | text corrected in all of them, with a note of the change; ROB-008 moves to revision B | deceleration **measured** with `RobotController` in the verifier: arrival median 0.512 m/s², max. 0.617; pause 1.0. Case `old-deceleration`: passed before, now F-1 | fixed |
| H02 | "There is no automatic resumption after a blockage": false | `ARCHITECTURE.md` §6 | `blocked → guide` documented as automatic; «Tipo» ("Type") column | `mission.ts:551-552`; edge «automática · step() · robot.unblocked» ("automatic · step() · robot.unblocked") verified by R-3 | fixed |
| H03 | "Inspection does not run steps": false | `ARCHITECTURE.md` §2, ARQ-01 | the recipes run `step()` | `stateCatalogue.ts:32-33`, link `#L32` verified (M-3) | fixed |
| H04 | "Only in `7976663`" for C01, C09 and C10: inaccurate | ARQ-13, `ARCHITECTURE.md` §14, notes for Claude Desktop, `T4-OBS-3_NOTA.md` | "not in `8a91a40`, since block N" | C-2 checks with Git the commit that added each view (`c3346df`, `58df637`, `16f146e`); C-4 forbids «solo 7976663» ("only …"). Cases `wrong-block` and `solo-7976663`: passed before | fixed |
| H05 | The interfaces README claimed something unverified about the screenshots in the academic report | `interfaces/README.md` | removed; it now states in which views the disclaimer strip appears | `className="disclaimer"` in PassengerApp, InspectApp and RobotConceptsApp, not in ResearcherApp | fixed |
| H06 | Web Lock: "8 attempts" | ARQ-04 | 9 attempts (8 retries every 250 ms) | F-1 computes N + 1 from `tryAcquire(N)`. Case `old-web-lock`: passed before | fixed |
| H07 | Replay: "requires session@0.1 or @0.2"; the check read a comment | ARQ-12, `ARCHITECTURE.md` §13 | it only requires the prefix `airport-hri-lab/session@` | F-1 against the code (`s.schema.startsWith`). Case `old-replay-schema`: passed before | fixed |
| H08 | ARQ-03 implied that the operator exports | ARQ-03; verifier | separate nodes; new check P-5 of the sender and receiver of each message | P-5 cross-checks 28 pairs with `post({ kind` and `m.kind ===`. Case `operator-receives-export`: passed before | fixed |
| H09 | ARQ-09 note: "the restart opens the attempt" | ARQ-09 | "creates the next attempt in `not_started`" | edge `closed → not_started` observed (A-2) | fixed |
| H10 | For the states, D-019 was cited, which does not define them | `ROBOT_SPECIFICATION.md` §5.2, report §5 | D-006 (initial) and D-031 | `DECISIONS.md` L229-247: D-031 names `paused`, `waiting_passenger` and `blocked` | fixed |
| H11 | Inaccurate description of the researcher's «Control» row | `interfaces/README.md` | exact text | `ResearcherApp.tsx:164` | fixed |
| H12 | Incomplete line reference (task card) | `interfaces/README.md` | `:389`, `:433`, `:441-442`, `:373` and `:79-81` | reading of `PassengerApp.tsx` | fixed |
| H13 | The matrix gave the operator «ambos» ("both") scenarios | `traceability/inventory.ts` → `COVERAGE.md` | `ab` | `wizardConfigProblem` (`mission.ts:717`) | fixed |
| H14 | Sizes in MiB labeled as "MB" | report, PR | MiB units and definitive value (§8.3) | `git ls-tree -l` | fixed |
| H15 | «Vertical» with two meanings in the notes for Claude Desktop | notes for Claude Desktop §2 and §6 | the landscape format and «sin inclinar» ("untilted") are distinguished | `conceptB.ts:41-44` | fixed |
| H16 | A barrier row without its belt passed | `t4-compare.ts` | the box of each row's belt is checked (x0…x1, 0.875–0.925 m) | case «cinta ausente con postes y bases» ("belt missing, with posts and bases"): passed before, now «cinta ausente» ("belt missing") | fixed |
| H17 | A duplicated element under an unnamed group was not detected; a `.NNN` name in the GLB could be confused after normalization | `glb.ts` (`glbNameIssues`, `.NNN` suffix), `t4-compare.ts` | unique names at any depth; explicit reason for `.NNN` | duplicate case: passed before. `.NNN` case: previously detected by another route (the duplication in Blender), now with its own reason | fixed |
| H18 | The floor was only checked in A/B, and only its presence | `t4-compare.ts` | floor in both scenarios, with its exact rectangle | cases «suelo ausente (facturación)» ("floor missing (check-in)") and «suelo alterado (A/B)» ("floor altered (A/B)"): passed before. The floor plan goes from 62 to 64 rows | fixed |
| H19 | A corrupt GLB ended in an exception or in invalid geometry | `t4-compare.ts` | it is validated before being read; a rejected file is a structured failure and is not read | truncated-file case: before, an exception. Corrupt-accessor case: before, it read invalid geometry and gave misleading reasons (kiosk mesh missing) | fixed |
| H20 | The wait rings accepted 10 mm with a hard-coded `ok: true` | `t4-compare.ts` | the same 1 mm tolerance as the rest | case «anillo desplazado 5 mm» ("ring displaced"): passed before, now «desviación 0.005 m» ("deviation") | fixed |
| H21 | The `Node_<índice>` case did not test its own check | integrity regression | name without collision; it requires the `Node_` reason and no «duplicado» ("duplicate") | regression | fixed |
| H22 | The description of the missing-post case was wrong (it also moved the belt) | integrity regression | only the post head is moved; «cinta» ("belt") is required not to appear | regression | fixed |
| H23 | The number of meshes of each group was not compared with Blender | `glb.ts` (`meshNodes`), `t4-compare.ts` | exact GLB/Blender comparison; today they match in all groups | case «una malla menos con la misma caja» ("one mesh fewer with the same box"): passed before | fixed |
| H24 | An empty Blender object was labeled «emparejamiento ambiguo» ("ambiguous match") | `t4-compare.ts` | «objeto de Blender sin geometría» ("Blender object without geometry") | case: before, «emparejamiento ambiguo» | fixed |
| H25 | The diagram labels accepted events from another path, swapped qualifiers and changed outcomes | `explore-mission.ts`, `verify-architecture.ts`, ARQ-05, ARQ-06 and ARQ-09 | each event is attributed to the function that emits it; it is checked line by line with qualifiers; «automática» marks the `step()` transitions | cases `event-other-path` ×2, `swapped-c09-qualifiers` and `swapped-outcomes`: passed before. `automatic-not-marked` is a new requirement | fixed |
| H26 | The edge `not_started → open` was added without being observed | `explore-mission.ts` | «Empezar» ("Start") is an observed action | before, a fixed "×1"; now 1492 observations across the 6 configurations | fixed |
| H27 | ARQ-OBS-1 was incomplete and its check was weak | `verify-architecture.ts` (X-1), `ARCHITECTURE.md` §7 | comparison per configuration; the rows must match exactly; two new C09 rows (`openDestinations()`) | cases `api-only-rows-missing` and `api-only-wrong-row`: passed before | fixed |
| H28 | Names without parentheses and paths with wildcards were not checked | `verify-architecture.ts` (N-6, N-7), ARQ-03 | N-7 checks the component names; N-6 requires a path with wildcards to correspond to some file | cases `bare-name-missing` and `glob-path-no-match`: passed before; ARQ-03 corrected to `src/data/**/*.json` | fixed |

### 8.2 Results after D6

The D5 results are kept (§3). Changes in the figures:

| Test | D5 | D6 |
|---|---|---|
| `t4-compare.ts` | 62/62 floor plan rows; 8/8 | **64/64** (the floor of each scenario is added), with the belts checked; same number of meshes as Blender in the 64 groups; **8/8** |
| `t4-integrity.regression.ts` | 10 cases | **20 cases and the control**: 2 corrected and 10 new; with the previous tool, 6 passed, 1 ended in an exception and 3 failed for another reason |
| `verify-architecture.ts` | 166/166 | **186/186**: per-line check, «automática», API per configuration, P-5, N-7, C-4 and measured deceleration |
| `architecture-diagrams.regression.ts` | 16 errors and the control | **31 errors and the control**, plus the H26 evidence. Of the 15 D6 cases, 14 passed with the previous verifier and 1 is a new requirement |
| Coverage | 94/94 | **94/94** (the operator now appears in scenario «ab») |

### 8.3 Definitive size

**Total.** D6 adds **0.18 MiB** (192,469 bytes). The versioned tree takes up 69.06 MiB, versus 36.93 MiB at the final tag. What phases A–D6 have added totals **32.13 MiB**:
- 28.5 MiB from phases A–C;
- 3.46 MiB from D1–D5;
- 0.18 MiB from D6.

**What D6 contributes:**
- `architecture-verification.json`, which now records the methods, events and qualifiers of each edge (+63 KiB);
- the two regressions and their results (+45 KiB);
- sheet ROB-008, revision B (+12 KiB in the PNG).

**Relative to what Work accepted.** It exceeds by 0.2 MiB the "approximately 31.9 MiB" that Work accepted. Work is informed of this.
- No LFS.
- The private release has not been touched.
- The previews keep their quality.

### 8.4 Final D6 validations

| Test | Result |
|---|---|
| `lib/invariants.ts` | tag → `79766630b437…`; `git diff final-2026-12-11 -- src tests package.json … floorplans` **empty**; no private references versioned |
| `npm run typecheck` · `npx vitest run` | no errors · **22 files, 252/252** |
| B, C and D regressions | `gltf-validation`, `hlr-chain`, `pdf-scale`, `t4-blender`, `t4-integrity` and `architecture-diagrams`: **REGRESIÓN OK** all six |
| `t4-compare.ts` | complete glTF (0 errors, 0 warnings) · unique identifiers at any depth · floor plan ↔ scene **64/64** · scene ↔ Blender **33/33 and 31/31**, with the same number of meshes · IoU 0.9994 / 0.9924 · grids and routes as the reference: **APROBADO (8/8)** |
| `robot-compare.ts` | **38/38**, unchanged |
| Printed scales | `pdf-scale` regression OK. ROB-008, the only sheet with new content, is «sin escala» ("not to scale"); the sheets with a scale do not change |
| `verify-architecture.ts` | **186/186** |
| `build-coverage.ts` | **94/94** |
| `references.ts` | 77 files · 1129 links · **0 broken** |
| `verify-audit.ts` | 28 checks · 0 discrepancies (D-1 reports the correction) |
| `determinism.ts` (without browser or Blender) | **43/43** identical; 9 not regenerated, by design |
| `manifest-check.ts` | 242 outputs (3 in the private release) · 1339 hashed entries · 44 by Git reference · **0 discrepancies** |

**Git references in the manifest.** Three generators changed in D6, or earlier, remain as entries by reference, provided that the recorded hash is exactly that of that version:
- `robot/sheets.ts` (D6, revision B of ROB-008): `8b4ef35` for the sheets that do not change;
- `blender/build_t4_blend.py` and `t4/blender.ts`: `c1c5c6e`;
- `apps/captures.ts`: `5963548`.

**E2E.** The battery is not repeated: the simulator does not change.

### 8.5 Closure of phase D (added in phase E, 2026-12-12)

This subsection and the «Recorded limitation» paragraph below were written in phase E, after the approval of `b98294b`. They are not part of the report as approved; their Spanish text is kept apart in [DOCS_PHASE_D_REPORT.addendum-E.md](../history/es/docs/phases/DOCS_PHASE_D_REPORT.addendum-E.md).

**Approval.** Fabricio formally approved the closure of phase D, including D6, in commit `b98294b` (2026-12-12).
- He accepts the **32.13 MiB** of accumulated documentation.
- The decisions on visual quality, the private release and the absence of LFS are maintained.

**Codex review of D6.** Result: "No actionable regressions found". It successfully ran:
- the `typecheck`;
- the mission explorer;
- the architecture verifier (186/186);
- the manifest check.

**Recorded limitation.** Codex **could not independently run the complete T4 comparison** (`t4-compare.ts`), because its read-only environment did not allow creating the temporary mask files. That comparison has only been run by Claude Code (APROBADO 8/8). **It will be included in the final audit of phase F.**

## Commits

| Commit | Content |
|---|---|
| D1 | T4 validation: unique identifiers, structured absences and integrity regression; correspondence with Blender by object |
| D2 | Architecture v1.0: 13 diagrams, mission explorer, verifier and regression |
| D3 | HTML interfaces: fact sheets, screenshots of the final version and 94/94 coverage |
| D4 | Consistency: `ROBOT_SPECIFICATION.md` §5, TRACEABILITY, ROADMAP, DATA_DICTIONARY, audit, floor plan figures and notes for Claude Desktop |
| D5 | Indexes, references, adaptation of the C8 regression, manifest, determinism and this report |
| D6 | Fix of the 28 findings of the independent review, before/after regressions, ROB-008 rev. B and D6 matrix (§8) |
