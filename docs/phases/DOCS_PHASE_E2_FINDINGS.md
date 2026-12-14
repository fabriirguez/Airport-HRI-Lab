# Phase E2: matrix of findings, corrections and evidence

**Date:** 2026-12-12. **Base:** `5d02ab8cedb96e9f9e76da7324f2c3f30b81ba59` (end of phase E). **Authorized by:** Fabricio, after the review of the Codex findings (blocks A, B and C approved; items of §5 reserved for phase F).

**Sources of the findings:**
- **Codex:** two passes on the base `b98294b`. The standard review (`codex review --base`) gave C-1 and C-2. The focused review (`codex exec`, read-only, with the six points of the review request) gave C-3 to C-7.
- **Independent review:** ten read-only agents, one per group of documents and one for the two READMEs.

Every finding was checked against the code or the Spanish original before it was corrected. The **Verdict** column says whether it holds.

**Evidence files** (all in [docs/technical/validation/](../technical/validation/README.md)):
- [architecture-verification.json](../technical/validation/architecture-verification.json)
- [architecture-regression.json](../technical/validation/architecture-regression.json)
- [readme-evidence-regression.json](../technical/validation/readme-evidence-regression.json)
- [originals-integrity.json](../technical/validation/originals-integrity.json)
- [readme-check.json](../technical/validation/readme-check.json)
- [readme-preview.json](../technical/validation/readme-preview.json)
- [references.json](../technical/validation/references.json)
- [coverage.json](../technical/validation/coverage.json)
- [determinism.json](../technical/validation/determinism.json)
- [final-validation-regression.json](../technical/validation/final-validation-regression.json) (E3)

## 1. Codex

| ID | Severity | Finding | Verdict | Correction | Files | Evidence |
|---|---|---|---|---|---|---|
| C-1 | P2 | `facts.ts` ignored the exit status of Vitest and could reuse a cached report (`--skip-tests`) | holds | Vitest always runs now. A figure counts only if this run exited 0, wrote a fresh report (removed before the run) and every test passed; `--skip-tests` is gone | `tools/docs/readme/evidence.ts` (new), `tools/docs/readme/facts.ts` | `readme-evidence-regression.json`: 8 C-1 cases. Detected: failed run, cached report, no report, `success = false`, a skipped test, a real Vitest run on a missing file (exit 1). Pass: valid report, real suite 252/252. The logic of `5d02ab8` accepted the four defective reports |
| C-2 | P2 | `playwright test --list` also ran the JSON reporter of `playwright.config.ts` and rewrote `test-results/e2e-report.json` | holds | The listing runs with the list reporter only (`--reporter=list`), and the state of the report (absent, or SHA-256, size and mtime) must be the same afterwards. **Previous overwrite, documented:** the local file (ignored by Git) was rewritten on 2026-12-12 at 23:13:59 by a `--list` run during the review of phase E. It now holds a listing without results (`expected 0`, `skipped 122`); `test-results/.last-run.json` (2026-12-11 10:51) still says `passed`. The report of the last full run (`bee9bbb`, block 10) cannot be recovered locally and was **not** reconstructed: the evidence of 122/122 is [PHASE_3_BLOCK10_REPORT.md](PHASE_3_BLOCK10_REPORT.md) §8 | `tools/docs/readme/evidence.ts`, `facts.ts` | 3 C-2 cases, run in a sandbox with the tag's tests and configuration. The old command is detected. The corrected one lists 122 tests in 16 files and leaves the report intact. In the repository the report keeps SHA-256 `de6d7f22…` before and after `facts.ts` |
| C-3 | medium | ARQ-03 and ARQ-04 said that snapshots are published «at least every 100 ms», and the verifier of `5d02ab8` required that text. `publish()` drops an unforced snapshot sent less than 100 ms after the previous one (`PassengerApp.tsx:327`), and `act()` forces one after each action | holds (error of the translation in E: the original said «cada 100 ms como mínimo») | Both diagrams now say «at most once every 100 ms, or forced after an action». The verifier checks the throttle and the forced publication in the code, and fails if the reversed bound appears anywhere in the diagram | `ARQ-03-information-flow.mmd`/`.svg`, `ARQ-04-windows.mmd`/`.svg`, `docs/ARCHITECTURE.md` (embedded), `tools/docs/diagrams/verify-architecture.ts`, `tests/architecture-diagrams.regression.ts` | 188/188. Two new regression cases (`reversed-snapshot-bound`, `reversed-snapshot-bound-added`) fail on F-1. REGRESSION OK, 34 cases |
| C-4 | medium | `retext-json.ts` compared the non-text fields of each JSON with a copy of themselves, so the comparison was true by construction | holds | The other fields are compared with `git show b98294b:<path>`. Checked separately: the three committed files were already equal to `b98294b` in those fields, so the data did not change | `tools/docs/i18n/retext-json.ts` | 5 C-4 cases. Pass: the 3 committed files. Detected by the new comparison: floor width changed from 144 to 999, and a changed top-level field. The old comparison accepted both. *E3:* those cases called the comparison function, not the write path; they now run `retextFile()`, the real write path, with 10 cases (§6, E3-2) |
| C-5 | medium | «At most 49 draw calls» read as a peak over two minutes. In fact it is the maximum of 16 readings of the last frame (`defense-rehearsal.ts`, `RenderInfoProbe`) | holds | Both READMEs and the results page say how the calls were read; `facts.json` carries `callsReading` | `README.md`, `README.es.md`, `docs/technical/results/README.md`, `facts.ts`, `check-readme.ts` | `readme-check.json`: F-2 requires the qualified wording («at most 49 draw calls in the last frame of each run» and its Spanish form). *Corrected in E3:* this cell said that F-5 rejected the old wording, but in E2 F-5 had no rule on the draw calls (§6, E3-4). Since E3, F-5 requires every mention of the 49 draw calls in both READMEs to carry the qualifier, and rejects any sentence that reads 49 as a peak over the two minutes, the whole rehearsal or every frame. `final-validation-regression.json`: 6 such alterations detected; the check of `bad4ddf` let 5 of them through |
| C-6 | low | The READMEs said that the form of the Incheon robot is not published, but `ROBOT_SPECIFICATION.md` §2b describes it from an official photograph (S-01) | holds | The form is visible in official photographs and deliberately not reproduced (D-024); manufacturer, model, sensors and dimensions are not published | `README.md`, `README.es.md` | F-5 |
| C-7 | low | The archived Spanish original of the phase D report had 14 lines added in phase E (§8.5, «Limitación registrada») | holds | The archive is restored to the exact text of `b98294b`. The 14 lines are kept verbatim, with origin and date, in `DOCS_PHASE_D_REPORT.addendum-E.md`. The English report marks §8.5 as added in phase E | `docs/history/es/docs/phases/DOCS_PHASE_D_REPORT.md`, `…addendum-E.md` (new), `docs/history/README.md`, `docs/phases/DOCS_PHASE_D_REPORT.md`, `check-translation.ts` (`addedSpan`), `tools/docs/i18n/check-originals.ts` (new) | `originals-integrity.json`: 74/74 originals byte-identical to `b98294b`; the addendum keeps the 14 lines in order. *E3:* that count only covered the files present; the check now uses the inventory derived from `b98294b` (§6, E3-1) |

## 2. Translations (E2.1)

| ID | Severity | File and line | Finding | Verdict | Correction |
|---|---|---|---|---|---|
| T-01 | high | `docs/TRACEABILITY.md`:22 (C06), `docs/ROADMAP.md`:21 (F1-10) | «ayudas» became "help requests"; the measure is the help that the moderator gives and marks (`attempts[].helps`, `moderator.help_given`) | holds | "help given (marked by the moderator)" / "help given by the moderator" |
| T-02 | medium | `ROBOT_SPECIFICATION.md`:6 | "What the study simulates is taken from its functions" widened the original | holds | "The functions that the study simulates are taken from it, not its form or its interface" |
| T-03 | medium | `docs/phases/DOCS_PHASE_D_REPORT.md`:119 | "references regression", which does not exist; `determinism.ts` runs the link check `references.ts` | holds | "the reference (link) check" |
| T-04 | medium | `docs/academic/Airport_HRI_Lab_Maestro_v1.md`:80 | «eventual estudio» became "eventual study" (false friend) | holds | "a possible future study" |
| T-05 | medium | `docs/academic/Plantilla_ficha_tecnica_usabilidad.md`:50 | "these are replaced by those" could reverse the rule | holds | "the ISO names are replaced by the slides' names" |
| T-06 | medium | `docs/academic/NOTAS_FASE_D_PARA_CLAUDE_DESKTOP.md`:69 | "The ROADMAP said so" named the wrong document as holding the error | holds | "The ROADMAP also called it monotonic" |
| T-07 | medium/low | `docs/TRACEABILITY.md`:54; the same phrase in the Maestro (defense sequence) | «segunda planta» (an additional floor) became "second floor" | holds | "an additional floor" |
| T-08 | low | `docs/research/T4_CHECKIN_NUMBERING.md`:63, 81, 83 | The spelling pass of E changed three literal quotations of English sources | holds | Restored as the sources spell them: «coloured…», «colour spectrum», «variously coloured…» |
| T-09 | low | `tools/docs/t4/docs-md.ts` | The spelling pass of E missed multi-line template literals; the generated T4 documents kept "colour", "centre", "neighbour", "modelling" | holds | Prose of the generator in American spelling (identifiers unchanged); `DIMENSIONS.md`, `NAVIGATION.md`, `OBSERVATIONS.md` regenerated; no quotation altered |
| T-10 | low | `docs/technical/history/ARCHITECTURE_v0.1.md`:53 | «lee» left in Spanish | holds | "reads" |

### Minor findings, checked one by one

| ID | File and line | Finding | Verdict | Correction |
|---|---|---|---|---|
| m-01 | `DECISIONS.md`:22 | «lucernarios tipo "cañón"» → "'cannon'-type skylights" | holds | the source's term kept: skylights of the "cañón" type |
| m-02 | `DECISIONS.md`:23 | «"destino" terminal» → "a terminal 'destination'" | holds | "a final 'destination'" |
| m-03 | `DECISIONS.md`:70 | «controles» → "security checks" (narrower) | holds | "checkpoints" |
| m-04 | `DECISIONS.md`:350 | which texts are exact read as "limited to what the participant saw" | holds | "the ones the participant saw only in files from `0.3.0-b8` and `0.4.0-b9`" |
| m-05 | `docs/technical/robot/CAPABILITIES.md`:95 | «autonomía, tracción» → "autonomy, traction"; `ROBOT_SPECIFICATION.md` §2 says "battery life", "drive type" | holds | "battery life, drive type"; the same label in the functional diagram of ROB-008 («tracción (§2)») corrected too |
| m-06 | `docs/technical/robot/STATES.md`:3 | an added sentence: the screen texts are those of the simulator, in Spanish | does not hold as an error: it is accurate and is the D-035 convention for UI strings (also recorded in `EXCEPTIONS`) | kept |
| m-07 | `docs/technical/robot/OBSERVATIONS.md`:7 | «carcasa» → "housing"; the other documents say "shell" | holds | "shell" (also in `AUDIT.md`:86) |
| m-08 | `docs/technical/t4/SOURCES.md`:17 | the class is named «supuesto», but the English `DIMENSIONS.md` writes "assumption" | holds | "assumption" |
| m-09 | `docs/technical/validation/README.md`:16 | «filas» → "barrier rows"; the regression calls them queue-belt rows | holds | "queue-belt rows" |
| m-10 | `COVERAGE.md`:83–90 (generated) | «pórtico» → "portal"; `DIMENSIONS.md` says "gantry" | holds | "gantry" in `tools/docs/traceability/inventory.ts`; coverage regenerated |
| m-11 | `AUDIT.md`:80, `COVERAGE.md`:29 and 111 | «lo pulsable» → "what is pressed" | holds | "what can be pressed", in every occurrence: `AUDIT.md`, `ROBOT_SPECIFICATION.md`:104, `NOTAS_FASE_D…`:45, `inventory.ts`, `links.json`, the functional diagram (ROB-008) |
| m-12 | `COVERAGE.md`:114 (generated) | «Observar al robot» glossed "Watch the robot"; the interfaces sheet says "Observe the robot" | holds | "Observe the robot" in `inventory.ts` |
| m-13 | `docs/technical/AUDIT.md`:44 | decimal comma in the roof formula (`1,4`) | holds | `13 + 1.4·cos(2π(x − 6)/18)` (exception recorded in `check-translation.ts`) |
| m-14 | `docs/research/T4_CHECKIN_NUMBERING.md`:46 | «se deduce» → "suggests" (weaker) | holds | "one infers that" |
| m-15 | `docs/floorplans/t4-p2-checkin-inventory.md`, «Label» column | glosses presented as if they were the recorded labels; only Counter A/B/C have `data-label-en` | holds | a note says that the column gives the Spanish labels (`data-label-es`) in English and that only «Counter A/B/C» are data |
| m-16 | `docs/floorplans/comparison/t4-p2-proposal-C-inventory.md` | the same as m-15 | holds | the same note; the historical header is not touched (§5) |
| m-17 | `docs/phases/PHASE_1_BLOCK1_REPORT.md`:37 | "in one direction and … the other" does not say which | holds | "from origin to destination … on the way back" |
| m-18 | `docs/phases/PHASE_1_BLOCK4_REPORT.md`:84 | "waiting or arriving" (motion) instead of the robot's look | holds | "in the waiting or arrival look" |
| m-19 | `docs/phases/PHASE_1_BLOCK5_REPORT.md`:62 | "unique numbering within the faces" (two checks read as one) | holds | "unique numbering, all of it within the faces" |
| m-20 | `docs/phases/PHASE_1_BLOCK5_REPORT.md`:105 | "along with the distance tolerance" (two changes read as one) | holds | "and the distance tolerance of the screenshot was widened" |
| m-21 | `docs/phases/PERF_M2_DEFENSE_REHEARSAL.md`:14 | "the panel's resolution" (panel = researcher panel elsewhere) | holds | "the native resolution of the display" |
| m-22 | `docs/phases/PERF_M2_DEFENSE_REHEARSAL.md`:65 | «la carga de la batería» settled as "battery charging" | holds | "the battery charge (its level or its charging)", the ambiguity of the original kept |
| m-23 | `docs/phases/PHASE_2_BLOCK8_REPORT.md`:115 | «de diseño» → "by design" (read as "intentionally") | holds | "with the design colors" |
| m-24 | `docs/phases/PHASE_2_BLOCK8_REPORT.md`:216 | «no lo pretende» → "does not claim it is" | holds | "does not aim to make it so" |
| m-25 | `docs/phases/PHASE_2_BLOCK7_REPORT.md`:9 | «rechazo previo» → "earlier rejection" | holds | "rejection before recovery" |
| m-26 | `docs/academic/Airport_HRI_Lab_Maestro_v1.md`:47 | "leave as standalone cases" | holds | "are dropped as standalone cases" |
| m-27 | `docs/academic/Registro_de_fuentes_export.md`:9 | «índice» → "table of contents", while the status label says "Index" | holds | "the index («índice»)" |
| m-28 | `docs/academic/RESUMEN_PARA_CLAUDE_DESKTOP.md`:27 | "walkthrough" names an evaluation method | holds | "Complete keyboard path" |
| m-29 | `docs/academic/RESUMEN_ESTADO_PARA_CHATGPT.md`:17 | «abuso de IA» → "misuse of AI" | holds | "the excessive use of AI" |

All files: `check-translation.ts` gives 74/74 without structural failures, and `check-originals.ts` gives 74/74 originals identical to `b98294b`.

## 3. READMEs (E2.2)

Every correction is made in both languages. `check-readme.ts` gives 25/25: the 21 checks of E plus C-1 (citation built from `CITATION.cff`) and F-5 (no corrected claim comes back), one per language. `preview.ts` gives 8/8.

| ID | Finding | Verdict | Correction |
|---|---|---|---|
| R-1 | "Proposal C of the floor plan (D-021) is still pending" | holds: D-021 is accepted and proposal C is the active floor plan v2 | Accepted and active. The only open point is E-F1, with a link to §6 of the phase E report |
| R-2 | the counter numbering called fictitious | holds (D-028) | Airlines and flights are fictitious; the numbering is didactic, built from the ranges on Aena's location tags |
| R-3 | "Each case uses specific functions" | holds: C04 and C05 are outside the simulator, and C08 has no specific functions | Every function serves at least one case; not every case has functions of its own |
| R-4 | C03 without the pending VoiceOver check | holds (TRACEABILITY §5) | "the VoiceOver check is pending" |
| R-5 | the APA citation put UCJC where APA puts the publisher; «Cite this repository» asserted without checking | holds | Citation built from the metadata of `CITATION.cff`, ending with `repository-code`; check C-1. The GitHub view is left for phase F |
| R-6 | "without a server"; "its own tab" against the "windows" of `USAGE.md` | holds | Served by a local Vite server, no backend, no network; each view in its own window. For coherence, the ARQ-01 label (embedded in the READMEs) and §1 of `ARCHITECTURE.md` now say «no backend» and «own tab or window»; the original said «sin servidor» and «su propia pestaña» |
| R-7 | the English Maestro linked as the approved document | holds (D-035) | The README links the approved Spanish original and the translation. The English Maestro says at its top that it is a translation and that the original prevails. The register export is also marked as a translation |
| M4 | the filtered figures did not say that the criterion was reformulated after the first results | holds (`robot/comparison.json` `silhouettes.note`; `t4/comparison.json` `coverageHistory`) | Robot: unfiltered 93.14 % (side) and 98.96 % (top) against 0.99; the criterion was reformulated in phase C to leave out flat parts seen edge-on (front screen, rear screen, help label). Terminal: 0.9895 / 0.9894 with every obstacle; glass panes S-1…S-5 and queue-belt rows QB-* left out and checked one by one. Both are called filtered, not total coverages, and the unfiltered figures are kept. Also in `docs/technical/results/README.md` |
| L1 | heading «Experimental results» could suggest a study with participants | holds | «Verification results» / «Resultados de verificación» (anchors of `preview.ts` updated) |
| L2 | "13 diagrams" listed 12; "recomputes them" | holds | general architecture added; "checks them against the code"; two of the 188 checks are the README copies of ARQ-01 |
| L3 | "CAPABILITIES.md separates three things" | holds: it says five, plus marked proposals | the five things and the proposals |
| L4 | the DXF without its «evaluation» label | holds | "as an evaluation export" |
| L5 | alt text of `ui_operator_c09.jpg` mentions a log | holds (the capture was looked at: no log is visible) | "what the participant sees, transcript, category and scripted response" |
| L6 | the performance line without its commit | holds | `4a850bf`, whose code equals the tag |
| L7 | the sources line does not cover the unit, E2E and performance figures; `USAGE.md` missing from the table | holds | sources per figure; table row for `docs/USAGE.md` |
| L8 | the sheets' «Human review: pending» not mentioned | holds | stated for the robot and terminal sheets |
| L9 | "it exports every session" (export is a researcher action) | holds | "every session can be exported" |
| L10 | "drawn, modeled and validated from the same JSON floor plan" | holds: heights, roof and furniture come from the scene (`Terminal.tsx`, `Checkin.tsx`) | the JSON floor plan and the 3D scene built on it, whose additions are simulation assumptions |
| L11 | language asymmetries (one caption sentence, the documentation-language notes) | does not hold as an error: no contradiction | kept |

## 4. Found during E2

| ID | Finding | Correction |
|---|---|---|
| X-1 | ROB-008, «Not published … traction (§2)»: the same term as m-05 | "drive type (§2)". ROB-008 regenerated: everything outside the diagram is identical; in the diagram the 32 boxes, 21 paths and 50 positions are identical, and only the two labels change. Checked on the PNG: the labels fit their boxes |
| X-2 | The phase E report said that the spelling pass covered string literals; it missed the multi-line template literals (T-09) | stated in the report (§2.1 and §11) |

## 5. Reserved for phase F (E2.4, not modified)

- T4-011: «Ø0.44» overlaps the labels of the scale bar.
- ROB-005: the «OBS-1» label runs 5.3 mm out of its box.
- The historical header of the proposal C inventory («no island-to-island correspondence and no scale calibration (D-017)», «not active»).
- E-F1: the historical route distances of proposal C (35.51 / 35.6 m) against the final ones (35.87 / 35.95 m).
- Independent run of the full T4 comparison (`t4-compare.ts`).
- The real view of the repository on GitHub, including «Cite this repository».
- The visual and architectural audit of the models, Blender files, sheets and renders, with any other layout defect.

## 6. E3 (Codex review of E2)

Codex reviewed `bad4ddf`: the standard review of the commit and a focused, read-only review. It found five problems, none high; each was checked in the code before Fabricio approved correcting them in E3. Commit and checks: phase E report §12.

| ID | Severity | Finding | Verdict | Correction | Files | Evidence |
|---|---|---|---|---|---|---|
| E3-1 | P2 / medium | `check-originals.ts` built its list from the files that existed, so a deleted original passed («73/73») and `check-translation.ts` skips missing archives too | holds | Inventory derived from `b98294b` (74 expected originals). Fails on missing, modified (bytes), without translation, and on any unexpected file of the archive, of any extension, other than the registered addendum | `tools/docs/i18n/check-originals.ts` | `final-validation-regression.json`: 8 E3-1 cases (2 controls, 6 defects detected). The tool of `bad4ddf`, run for real, passed with a missing original and with a non-Markdown file *E4:* the old-tool results were obtained again with a fresh report and exit code required (§7, E4-3); they are unchanged |
| E3-2 | low | The C-4 regression called `otherFieldsEqualBase()` directly; with the guard removed from the write path, the five cases still passed | holds | `retextFile()` is the only write path and checks before writing; the regression runs it on scratch copies, and a copy of the tool without the guard is caught | `tools/docs/i18n/retext-json.ts`, `tests/readme-evidence.regression.ts` | `readme-evidence-regression.json`, 10 C-4 cases. Four altered copies are rejected and left byte-identical. The valid copy is rewritten to the committed file. The copy without the guard writes the altered file and is caught. The committed targets are unchanged |
| E3-3 | low | The C-1 check read only the first author of `CITATION.cff` | holds (one author today, so the citation was right) | `claims.ts` reads every author. The citation and the author line of both READMEs must name each one, with their affiliation | `tools/docs/readme/claims.ts` (new), `check-readme.ts` | 5 E3-3 cases. A synthetic second author and a changed family name are detected. A consistent two-author citation passes. The check of `bad4ddf` passed with the second author *E4:* the E3 reader still skipped authors in YAML flow syntax or after a comment and rejected valid quoted names and entities (§7, E4-1) |
| E3-4 | low | F-5 did not check the draw-call figure, although the C-5 row said it rejected the old wording | holds | F-5 requires the qualifier on every mention of the 49 calls and rejects any reading as a peak over the run; the C-5 row is corrected | `claims.ts`, `check-readme.ts`, this matrix | 8 E3-4 cases (2 controls, 6 alterations in English and Spanish detected). The F-2 and F-5 of `bad4ddf` let 5 of them through *E4:* the E3 rule was a list of misreadings and missed others; it is now an allowlist of approved statements (§7, E4-2) |
| E3-5 | low | §11.5 of the phase E report said 80 changed or new files; E2 changed 81 (74 modified, 7 added) | holds | 81, with the size measured again on the git objects (tree 71.59 → 71.76 MiB; about 1.66 MiB compressed) | `docs/phases/DOCS_PHASE_E_REPORT.md` | `git diff --name-status 5d02ab8 bad4ddf` |

The reserved items of §5 remain for phase F, unchanged.

## 7. E4 (Codex review of E3)

Codex reviewed `aaf1898` with a focused, read-only review of the five E3 corrections. It confirmed E3-1, E3-2 and E3-5 and the frozen paths, and found three problems. Each was reproduced in memory before Fabricio approved correcting them in E4. Commit and checks: phase E report §13.

| ID | Severity | Finding | Verdict | Correction | Files | Evidence |
|---|---|---|---|---|---|---|
| E4-1 | P2 | The hand-written CFF reader skipped valid authors: in YAML flow syntax, or after a column-zero comment. It also failed names in single quotes, and rejected entities («name») as incomplete | holds (reproduced: 1 author read and 0 problems with the unchanged READMEs; 2 false failures with single quotes) | `CITATION.cff` is parsed by the `yaml` package (2.9.1, `tools/docs` devDependency only) and then checked as CFF. The two stages fail separately and explicitly; no author is skipped; every author must be cited, in order | `tools/docs/readme/claims.ts`, `check-readme.ts`, `tools/docs/package.json`, `tools/docs/package-lock.json` | `final-validation-regression.json`, 16 E4-1 cases. Detected: a flow-syntax author, an author after a comment, an entity, a swapped order, three YAML errors (unclosed flow, duplicate key, two documents) and three structure errors. Valid: block, flow, single and double quotes, two persons, a person and an entity. The E3 parser let 5 defects through and failed 3 valid files |
| E4-2 | P2 | The draw-call rule missed misreadings: a peak «over the run», a time phrase before «pico», the figure in Markdown bold | holds (reproduced: the three pass with 0 problems) | An allowlist: every sentence that mentions 49 or «draw calls» / «llamadas de dibujo» must be one of the two approved statements per language, after normalizing the Markdown (emphasis, nested bold, spaces, line breaks), and both must be present. It protects the approved wording; it is not a general semantic check | `claims.ts`, `check-readme.ts` | 8 E4-2 cases. Detected: the three misreadings of Codex, the figure in bold in Spanish, the figure written in words, an approved statement removed. Passing: the approved statements reformatted with bold, double spaces, a soft line break and a non-breaking space. The E3 rule let the 6 defects through |
| E4-3 | P2 | The regression read whatever JSON report was in the old tree, so a crash of an old tool could be recorded as a pass | holds (in the code) | `runOld()`: the report is deleted before the run and must be written by it; the exit code and exceptions are recorded; an error is never a pass. The 21 E3 cases were run again: same results | `tests/final-validation.regression.ts` | 2 E4-3 cases. A crash over a stale, passing report gives «error» (the E3 harness said «passes»). A run that writes no report gives «error» |

The reserved items of §5 remain for phase F, unchanged.
