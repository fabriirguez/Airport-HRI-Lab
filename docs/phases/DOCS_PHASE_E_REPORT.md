# Phase E report (engineering documentation): visual identity and presentation of the research repository

**Date:** 2026-12-12.

**Status:** submitted for review, then corrected in **E2** (§11), as Fabricio authorized after the Codex review of phase E, hardened in **E3** (§12) after the Codex review of E2, and closed in **E4** (§13) after the Codex review of E3. Phase F (independent audit by Work and Fabricio) has not started, and neither has phase G (improved Blender models in the simulator).

**Branch and PR:** `docs/presentacion-ingenieria`, PR #21 as a draft, not merged. The repository stays private.

**Documented version:** `7976663`, tag `final-2026-12-11`. The tag has not been moved, and `src/` and `tests/` are identical to it (`tools/docs/lib/invariants.ts`).

## 1. Objectives and acceptance criteria

| ID | Criterion | Result | Evidence |
|---|---|---|---|
| E.1 | Original identity: vector logo, palette, typography, cover with the real Compañero in T4, local badges, one style, light and dark themes; study of awesome-readme, readme-ai, readme.so and shields.io without a generic template | met | §2.2; [docs/assets/readme/](../assets/readme/README.md) |
| E.2 | Best real images of phases B–D, traceable, without fictitious images, altered geometry or hidden defects | met | §2.3 (table of the selected resources) |
| E.3 | `README.md` in English and `README.es.md` complete in Spanish, language selector, the 12 sections, metrics of documentation separated from HRI results, no invented capabilities | met | [README.md](../../README.md) · [README.es.md](../../README.es.md); §2.3 |
| E.4 | Navigation to sheets, models, release, diagrams, interfaces, cases, validation, sources, decisions and limitations; `CITATION.cff` without an open license; visibility unchanged; reproduction restrictions respected | met; `CITATION.cff` validated in E2 with cffconvert 2.0.0 against schema 1.2.0 (§11) | §2.4 |
| E.5 | GitHub rendering, desktop and mobile, light and dark, links, correspondence of languages, images and captions, sizes, duplicates, figures, manifest | met (local rendering through the GitHub Markdown API; §6 states what was not seen on github.com) | §3; [readme-check.json](../technical/validation/readme-check.json), [readme-preview.json](../technical/validation/readme-preview.json) |
| E.6 | Report with commits, resources, design decisions, verifications and screenshots; stop before F | met | this report; §9 |
| E-lang | Repository in English except what is frozen; Spanish originals kept; Spanish README kept; sheets regenerated in English (Fabricio, 2026-12-12) | met | §2.1; D-035 |

## 2. Changes made

### 2.1 Repository in English (D-035)

Fabricio asked, during the phase, for the whole repository to be in English. The scope Fabricio approved was everything except what is frozen, with the originals kept and the sheets regenerated; `README.es.md` stays as the Spanish entry point.

- **Originals kept:** the 74 Markdown documents written in Spanish were copied verbatim to [`docs/history/es/`](../history/README.md) before being translated (`tools/docs/i18n/preserve-es.ts`). The copies are not edited and the link check skips them. *E2 (C-7):* the copy of the phase D report carried 14 lines written in Spanish during phase E; it is now the exact text of `b98294b`, those lines are kept in an addendum, and `tools/docs/i18n/check-originals.ts` checks the 74 copies against `b98294b`.
- **Translation:** the documents were translated in place by parallel agents with a common brief (`tools/docs/i18n/TRANSLATION_BRIEF.md`: structure, links, inline code, IDs and figures unchanged; UI strings of the simulator kept in «…» with an English gloss; a fixed glossary). `tools/docs/i18n/check-translation.ts` compares every translation with its original: headings per level, table rows, list items, code blocks, link and image targets, inline code, numbers and Spanish residue. Result: **74/74 without structural failures**. Nine deliberate differences, of six kinds, are listed with their reason in the checker (`EXCEPTIONS`): the convention line of `CLAUDE.md`, the ARQ-02 labels quoted by `ARCHITECTURE.md`, the reference strings kept verbatim in the source register export, the Spanish screen texts of `robot/STATES.md`, the sections appended in phase E (D-035, validation outputs) and the three documents rewritten in phase E (README, README assets, results).
- **Anchors:** the slugs of the translated headings changed, so 39 links were remapped by pairing each heading of the original with the heading at the same position of its translation (`tools/docs/i18n/remap-anchors.ts`; 0 stale, 0 unresolved).
- **Diagrams:** the 13 architecture diagrams and the robot's functional diagram were translated, and the architecture verifier, the audit verifier and the regressions were updated to the English wording in the same step. Their verdicts did not change: the same checks pass (186/186 before the two README checks of §2.3, 188/188 after) and the regressions fail on the same checks. In ARQ-08 the phrase «1,0 m/s² por segundo» became «1.0 m/s in each second (1.0 m/s²)», which corrects the unit.
- **Tools:** the user-facing text of `tools/docs` (sheet title blocks and notes, generated documents, validation messages and JSON notes, manifest descriptions) is English, with decimal points. Spelling is American (a pass over prose, comments and string literals; identifiers such as `discretisationMargin` and data keys such as `centre` and `metres` are unchanged). *E2:* the pass had missed the multi-line template literals of `tools/docs/t4/docs-md.ts` and had changed three literal quotations of English sources; both are corrected (T-08, T-09 of the [E2 matrix](DOCS_PHASE_E2_FINDINGS.md)).
- **Regenerated in English:** the robot sheets ROB-001…ROB-010 and VAL-ROB-001, the terminal sheets T4-001…T4-011, the template TPL-000, the ROB-002 DXF, the 14 Mermaid SVGs, the generated documents of robot and T4, the coverage matrix, the validation JSON, and the floor-plan figures (plan, routes, comparison). Their PNG previews are now rasterized from the SVG by a recorded step (`floorplan-previews.ts --write`); until now they came from an unrecorded step outside the repository. Geometry and every number of the floor-plan figures were checked to be identical to the Spanish versions.
- **What stays in Spanish, and why** (D-035):
  - the frozen simulator and what it produces: user interface, data labels, `docs/STATE_CATALOGUE.md`, `docs/samples/`, `bench/results/`, screenshots;
  - the Excel source register, titles of works and literal quotations;
  - internal names in binary models that were not rebuilt: the collections, cameras and lights of `companero.blend` and of the T4 `.blend` of the private release. The Blender scripts keep those names, so each script still matches its file;
  - three JSON outputs of the browser generators had Spanish descriptive fields. Those generators also rewrite GLBs, renders and the release staging, and open a visible Chrome window, so they were not re-run. `tools/docs/i18n/retext-json.ts` rewrote only those fields with the generator's current English text, and checked that every other field is unchanged. *E2 (C-4):* that check compared the fields with a copy of themselves; it now compares them with `git show b98294b:<path>`, and they are equal;
  - `tools/floorplan/compile.ts`, `tools/bench` and `tools/catalogue`, which write frozen data or simulator outputs;
  - the **proposal C** figure and its compiled JSON (D-021, 2026-12-02): regenerating them would change their routes, not only their language (§6, finding E-F1).
- **Sheets:** they keep their revision letter and date, because the translation changes language, not content. The Spanish sheets are those of `b98294b`. This was checked on the 23 sheets against `b98294b`, removing the `<text>` elements and comparing the rest:
  - the drawn elements are identical. The only differences are the height of the notes box, since English wraps into a different number of lines, the `<title>` and the `data-scale` attribute;
  - every number of the texts is still there (decimal comma → point). The only ones missing are the repetitions in the English subtitle that the Spanish title blocks carried under their title («T4 P2 · …», «Plantilla de lámina A3»): the title blocks are now English only;
  - ROB-008 embeds the robot's functional diagram, which was translated, so its Mermaid drawing is laid out again.
- **Manifest:** outputs that were not regenerated (GLBs, WebGL and Cycles renders, `.blend`) keep, as input, the generator as it was when they were produced (`{path, ref: b98294b}`), applied only where the recorded hash is that blob.

### 2.2 Visual identity (E.1)

All generated by `tools/docs/readme/identity.ts`; nothing drawn by hand and nothing from third parties. Description: [docs/assets/readme/README.md](../assets/readme/README.md).

- **Mark:** the robot Compañero in front elevation, drawn from the per-part boxes measured on the real builder (`companero.geometry.json`), so the pictogram keeps its real proportions. Over it, the undulating T4 roof in the colors of the scene's Y-shaped pillars; under it, a guidance path ending in a wait-zone ring.
- **Palette:** ten colors, each read from the code: the robot's palette (`B_PALETTE`), the sheets' ink and title-block rule, the pillar gradient and the wait-zone blue of `Terminal.tsx`. The tool stops if a source changes.
- **Typography:** the system sans-serif stack, as in the app and the sheets; no web font. Texts have a fixed `textLength`, so a different system font cannot overflow them.
- **Badges:** nine local SVG badges in English and in Spanish. Their values come from `docs/assets/readme/facts.json` (`tools/docs/readme/facts.ts`), which computes each figure from its evidence and checks it. One badge says that no HRI study with participants has been conducted.
- **Light and dark:** two versions of the logo (and two more with the Spanish tagline), chosen with `<picture>` and `prefers-color-scheme`. In the dark version the slate parts of the robot get a light outline; the fills keep the real colors.
- **References studied:** awesome-readme, readme-ai, readme.so and shields.io. What was taken from each, and what was not, is in [docs/assets/readme/README.md](../assets/readme/README.md#references-studied-e1). No template was used.

### 2.3 READMEs (E.2, E.3)

`README.md` (English) and `README.es.md` (Spanish) have the same 12 parts: hero (logo, language selector, badges, cover), overview, live simulation, architectural engineering, robot engineering, software architecture, HRI methodology, verification results («experimental results» until E2), getting started, technical documentation, limitations, citation and references. The detailed run instructions of the previous README moved to [docs/USAGE.md](../USAGE.md), translated, with the current test count.

- **No invented capabilities:** each sentence comes from a document of the repository (source register, robot specification, traceability, limitations, validation reports). The Incheon robot is described only by its documented functions, with S-02 and S-03.
- **Results separated:** «Verification results» («Experimental results» until E2) opens with an alert stating that no study with human participants is reported, and that `docs/samples/` holds automated sessions. Then come the engineering checks, each with what it measures and what it does not. The filtered figures (robot lines without flat parts seen edge-on, solid obstacles of the floor plan) are named as filtered, with the unfiltered figure next to them; since E2 they also say that the criterion was reformulated in phase C after the first results, which were below the threshold. The end-to-end tests are called automated tests, not users.
- **Software architecture:** the README embeds ARQ-01 as Mermaid code, so GitHub draws it in the reader's theme. `embed-architecture.ts` fills it from the `.mmd`, and the verifier checks it byte for byte (new check M-6, one per README: 188 checks).

Resources selected (all real, reused at their original path, no copies):

| Section | Resource | Origin | Why |
|---|---|---|---|
| Hero | `renders/app/app_passenger_facturacion_start.jpg` | Capture of the real application (C, `t4/browser.ts`) | Compañero inside T4 in the real app, with its «academic prototype» strip |
| Live simulation | Six captures: robot panel, researcher, operator C09, replay C10, inspection C01, A/B mission | `interfaces/captures/` (D, `apps/captures.ts`) and `renders/app/` | One capture per view and case |
| Architectural engineering | `T4-001.png`, `T4-007.png` | Sheets (C), regenerated in English | Overall diagram and modeled sector; axonometric view with the same camera in WebGL, Cycles and the app; T4-007 shows the documented blank sign (T4-OBS-3) |
| Robot engineering | `companero_states_lineup_cycles.jpg`, `ROB-001.png`, `ROB-010.png` | Cycles render (B), sheets (B) | States, general arrangement, design evolution |
| Software architecture | ARQ-01 (Mermaid) | `diagrams/architecture/ARQ-01-general.mmd` (D) | Native drawing in both themes |

### 2.4 Navigation and citation (E.4)

- **Documentation table** in both READMEs: rules and scope; robot facts against assumptions; robot sheets, models and renders; the 11 terminal sheets, floor plans and the private release `docs-t4-models-c1`; architecture, diagrams and interfaces; data; cases C01–C10 and requirements; validation and coverage; sources and decisions; phase reports; limitations; identity; Spanish originals. All the links are relative except the release.
- **`CITATION.cff`** (CFF 1.2.0): author Fabricio Andree Rodriguez Laura, affiliation «UCJC · Ingeniería en Robótica e IA», version `final-2026-12-11`, commit and date of the tag, course «Robótica de Servicio» in the abstract. There is no `license` field: CFF only accepts SPDX identifiers, and there is no open license. The message says «All rights reserved». The README gives the same citation; since E2 it is built from the file's metadata, ends with its `repository-code`, and `check-readme.ts` checks it (C-1).
- **Restrictions:** the README states that the Aena drawings and the press photographs are private references (`assets/reference-private/` is not published) and that the drawings are own work. T-12 is cited only as the source of measured proportions.
- **Results page:** the phase A placeholder [docs/technical/results/README.md](../technical/results/README.md) is now the citable summary of results, with commit, environment and protocol.

## 3. Tests run

All run on the final state of the branch at the end of phase E (`9a99557` plus this report), in dependency order: generators first, then determinism, then the checks. The run of E2 is in §11.3.

| Check | Command | Result |
|---|---|---|
| Frozen version | `node --no-warnings tools/docs/lib/invariants.ts` | tag → `7976663`; `git diff final-2026-12-11 -- src tests package.json package-lock.json vite.config.ts index.html tsconfig.json playwright.config.ts vitest.config.ts floorplans` empty; no private reference tracked |
| Typecheck | `npm run typecheck` | no errors (it also covers the new `tools/docs/readme/*.ts`) |
| Unit tests | `npx vitest run` (inside `tools/docs/readme/facts.ts`) | **252/252** in 22 files |
| End-to-end tests | not run in phase E | `src/` and `tests/` are unchanged; the last full run is 122/122 on `bee9bbb` (block 10), whose code equals the tag |
| Translation | `tools/docs/i18n/check-translation.ts` · `remap-anchors.ts --check` | 74/74 without structural failures · 0 stale anchors, 0 unresolved |
| Links | `tools/docs/validation/references.ts` | 82 Markdown files, 1,277 links, **0 broken** (`docs/history/` excluded) |
| Architecture | `verify-architecture.ts` · `tests/architecture-diagrams.regression.ts` | **188/188** · REGRESSION OK (32 cases and H26; the D6 cases still pass with the verifier of `8b4ef35`) |
| Audit | `audit/verify-audit.ts` | 28/28, same measured values as before the translation (D-2 now reads the starting state at the tag) |
| Coverage | `traceability/build-coverage.ts` | 94/94 covered |
| Robot | `robot-compare.ts` · `robot-pdf-scale.ts` · `tests/pdf-scale.regression.ts` | 38/38 · 4 sheets at scale (50.048 mm for 50 mm) · REGRESSION OK |
| Terminal | `t4-compare.ts` · `robot-pdf-scale.ts --sheets T4-…` | PASSED (64/64 elements, 33/33 and 31/31 Blender groups) · 16 scale bars within ±0.085 mm |
| Regressions | `t4-integrity`, `t4-blender`, `gltf-validation`, `hlr-chain` | REGRESSION OK, with English messages and the same detections |
| Determinism | `validation/determinism.ts` | **43/43** geometric resources regenerated identical; 35 listed as not regenerated (browser and Blender outputs, regressions, the README check) |
| Manifest | `validation/manifest-check.ts` | 285 outputs, 1,452 inputs with a hash, 128 by git reference, **0 discrepancies** |
| READMEs | `readme/check-readme.ts` | **21/21**: shape and targets of both languages, figures from `facts.json`, case statuses, images and alt texts, captions, links and anchors, sizes, duplicates |
| Rendering | `readme/preview.ts` | 8/8 cases (2 languages × light/dark × 1280/390 px): 22 images loaded, the diagram drawn, the right logo, no horizontal overflow |

## 4. Decisions

- **D-035** (accepted by Fabricio, 2026-12-12; registration by Work pending): repository language English; what stays in Spanish and why. It replaces the language clause of D-012, which keeps its own status.
- Implementation decisions (no product, data or methodology effect):
  - the sheets keep their revision letters (§2.1);
  - the internal names of the `.blend` files are not translated (§2.1);
  - the proposal C figure is not regenerated (§6, E-F1);
  - the floor-plan PNG previews are rewritten from their SVG by a recorded step;
  - the README figures come only from `facts.json`;
  - ARQ-01 is embedded in the READMEs and checked (M-6);
  - no `license` field in `CITATION.cff`.

## 5. Proposals for Work (unchanged)

The proposals of phase D on D-001…D-012, D-015, D-030, D-032, D-033 and R9 remain as they were, pending Work's approval: phase E did not apply or change them, other than translating the text that describes them.

## 6. Findings and what was not verified

- **E-F1 · Proposal C (for phase F):** `docs/floorplans/comparison/t4-p2-proposal-C.compiled.json` (2026-12-02) records robot routes of 35.51 m to A and 35.6 m to B. The final code gives 35.87 m and 35.95 m for the same `ckbTop` = 43 (passenger: 38.01 → 38.37 m and 38.08 → 38.43 m). The file was produced by an earlier navigation and was kept as recorded; its figure stays in Spanish.
- **CITATION.cff not validated by a tool** *(resolved in E2: cffconvert 2.0.0 in an isolated environment, «Citation metadata are valid according to schema version 1.2.0»)*: installing `cffconvert` in a temporary environment was not allowed in this session. The file was checked by hand against CFF 1.2.0 (required keys `cff-version`, `message`, `title`, `authors`; date format; no SPDX license). GitHub's own parser, which shows «Cite this repository», is the next check.
- **GitHub rendering:** the READMEs were rendered with GitHub's Markdown API and github-markdown-css 5.8.1 in Chrome, in light and dark, at 1280 and 390 px. Mermaid was drawn locally with mermaid 12.4.1, because GitHub draws it in its own viewer. After the push, GitHub's own server rendering of both files on the branch was fetched (`gh api repos/fabriirguez/Airport-HRI-Lab/readme?ref=docs/presentacion-ingenieria` and `…/contents/README.es.md?ref=…`, `Accept: application/vnd.github.html`). Both have 22 images, the `<source>` of the dark logo, the «Important» alert, the Mermaid block and 6 tables. All 11 entries of each table of contents point to an existing heading anchor, including the accented Spanish ones. What was not seen is the page of github.com in a browser with a session: the Mermaid viewer, «Cite this repository» and the mobile app.
- **From phase D, for phase F:** Codex could not run the full T4 comparison (`t4-compare.ts`) in its read-only sandbox; an independent run is part of F (DOCS_PHASE_D_REPORT §8.5).
- **The private release** is unchanged: its notes on GitHub are still in Spanish, as instructed in D6 (the release is not modified without need).

## 7. Limitations

- The documentation is a translation of approved Spanish texts. For documents approved by others (Maestro v1, source register export), the Spanish original in `docs/history/es/` remains the approved text.
- Local images and badges depend on the viewer's system fonts. The widths are fixed; the glyph shapes are not.
- The READMEs show 2.72 MiB of images in total: 32 distinct files across both languages, of which 12 are real images of phases B–D, reused at their path, and 20 are the logos and badges of phase E (10 per language).

## 8. Size

| Measure | Value |
|---|---|
| Tree at the tag | 36.93 MiB |
| Tree at `b98294b` (end of D) | 69.06 MiB |
| Tree after phase E | 71.57 MiB (**+2.51 MiB**) |
| of which, new | Spanish originals 0.86 MiB (75 files), README assets 0.04 MiB (26 files), screenshots 1.55 MiB (13 JPEG) |
| History (new blobs of E) | 18.84 MiB raw, **12.55 MiB stored**, mostly the sheets regenerated in English: 23 PDF, 26 PNG and 40 SVG (14.4 MiB raw) |

An intermediate commit (E1) was folded into the content commit before the push, so the history holds only one English version of each sheet.

## 9. Screenshots

Rendered by `tools/docs/readme/preview.ts` (all in [docs/technical/validation/readme-preview/](../technical/validation/readme-preview/)).

<table>
  <tr>
    <td width="50%"><img src="../technical/validation/readme-preview/en-desktop-light-top.jpg" alt="README.md on desktop, light theme: logo, language selector, badges and cover" width="100%"><br><sub>README.md · desktop · light</sub></td>
    <td width="50%"><img src="../technical/validation/readme-preview/en-desktop-dark-top.jpg" alt="README.md on desktop, dark theme: dark logo, badges and cover" width="100%"><br><sub>README.md · desktop · dark</sub></td>
  </tr>
  <tr>
    <td><img src="../technical/validation/readme-preview/es-desktop-light-top.jpg" alt="README.es.md on desktop, light theme" width="100%"><br><sub>README.es.md · desktop · light</sub></td>
    <td><img src="../technical/validation/readme-preview/es-desktop-dark-top.jpg" alt="README.es.md on desktop, dark theme" width="100%"><br><sub>README.es.md · desktop · dark</sub></td>
  </tr>
</table>

<table>
  <tr>
    <td width="25%"><img src="../technical/validation/readme-preview/en-mobile-light-top.jpg" alt="README.md on a phone, light theme, first screen" width="100%"><br><sub>EN · mobile · light</sub></td>
    <td width="25%"><img src="../technical/validation/readme-preview/en-mobile-light-simulation.jpg" alt="README.md on a phone, light theme, live simulation section" width="100%"><br><sub>EN · mobile · simulation</sub></td>
    <td width="25%"><img src="../technical/validation/readme-preview/en-mobile-light-results.jpg" alt="README.md on a phone, light theme, verification results section" width="100%"><br><sub>EN · mobile · results</sub></td>
    <td width="25%"><img src="../technical/validation/readme-preview/en-mobile-dark-top.jpg" alt="README.md on a phone, dark theme, first screen" width="100%"><br><sub>EN · mobile · dark</sub></td>
  </tr>
  <tr>
    <td><img src="../technical/validation/readme-preview/es-mobile-light-top.jpg" alt="README.es.md on a phone, light theme, first screen" width="100%"><br><sub>ES · mobile · light</sub></td>
    <td><img src="../technical/validation/readme-preview/es-mobile-dark-top.jpg" alt="README.es.md on a phone, dark theme, first screen" width="100%"><br><sub>ES · mobile · dark</sub></td>
    <td><img src="../technical/validation/readme-preview/es-mobile-dark-simulation.jpg" alt="README.es.md on a phone, dark theme, live simulation section" width="100%"><br><sub>ES · mobile · simulation</sub></td>
    <td><img src="../technical/validation/readme-preview/es-mobile-dark-results.jpg" alt="README.es.md on a phone, dark theme, verification results section" width="100%"><br><sub>ES · mobile · results</sub></td>
  </tr>
</table>

Whole page (README.md, desktop, light, reduced): [en-desktop-light-full.jpg](../technical/validation/readme-preview/en-desktop-light-full.jpg).

## 10. Next steps

- **Phase F:** the independent audit by Work and Fabricio. It includes the items reserved in E2 (§11.4): an independent run of `t4-compare.ts`, finding E-F1, the T4-011 and ROB-005 layout defects, the historical header of the proposal C inventory, the real view of the repository on GitHub (including «Cite this repository»), and the visual and architectural audit of models, Blender files, sheets and renders.
- **Phase G** (improved Blender models in the simulator) is not started and needs its own authorization.

## 11. Correction E2

**Authorization.** Fabricio authorized the correction after reviewing the findings of the Codex review of phase E (base of the review `b98294b`; base of the correction `5d02ab8`): block A (translations), block B (READMEs) and block C (validation tools), and reserved for phase F the items of §11.4. Every finding is in the [E2 matrix](DOCS_PHASE_E2_FINDINGS.md) with its verdict after checking it against the code or the Spanish original, the correction, the files and the evidence.

### 11.1 What changed

- **Codex (7 findings, all confirmed):**
  - C-1: `facts.ts` always runs Vitest and accepts its figures only from a run that exited 0, wrote a fresh report and passed every test; `--skip-tests` is gone;
  - C-2: the listing of the end-to-end tests uses the list reporter only, and `test-results/e2e-report.json` must keep its state. The earlier overwrite is documented in the matrix (a listing without results written on 2026-12-12 at 23:13:59); the report of the last full run is not recoverable locally and was not reconstructed;
  - C-3: ARQ-03 and ARQ-04 say that snapshots are published at most once every 100 ms, or forced after an action; the verifier checks it in the code and rejects the reversed bound;
  - C-4: `retext-json.ts` compares with `b98294b`, and the data were already equal;
  - C-5, C-6: the README says how the draw calls were read, and that the form of the Incheon robot is visible in official photographs;
  - C-7: the archived Spanish phase D report is again the text of `b98294b`; the 14 lines added in phase E are kept, with their origin and date, in `docs/history/es/docs/phases/DOCS_PHASE_D_REPORT.addendum-E.md`.
- **Translations:**
  - «ayudas» now means the help given and marked by the moderator (C06, F1-10);
  - the six medium findings are corrected;
  - three literal quotations are restored as the sources spell them;
  - the T4 generator is in American spelling (identifiers unchanged), and «lee» is translated;
  - the 29 minor findings were checked one by one: 28 hold and are corrected, and 1 is kept (the sentence of `robot/STATES.md`, which is accurate and follows D-035).
- **READMEs (both languages):**
  - R-1 to R-7, C-5 and C-6 are corrected;
  - the filtered figures now say that the criterion was reformulated in phase C after the first results, which were below 0.99, and keep the unfiltered figures and the excluded elements;
  - 10 of the 11 minor points hold and are corrected; the eleventh (language asymmetries) is not an error;
  - for coherence with R-6, the ARQ-01 label and §1 of `ARCHITECTURE.md` say «no backend» and «own tab or window».
- **Sheets:**
  - only ROB-008 changes, in two labels of the embedded functional diagram («what can be pressed», «drive type (§2)»). Everything outside the diagram is identical, and in the diagram the boxes, paths and positions are identical;
  - the determinism run rewrites the PDF and PNG of the other sheets from the same SVG with different bytes (a visual class, compared by tolerance). Those 26 files and their manifest entries were put back to `5d02ab8`, so that the commit carries no binary without a change.
- **New tools:**
  - `tools/docs/readme/evidence.ts` (C-1, C-2);
  - `tools/docs/i18n/check-originals.ts` (originals against `b98294b`);
  - `tools/docs/validation/tests/readme-evidence.regression.ts` (C-1, C-2, C-4);
  - two C-3 cases in the architecture regression;
  - two checks per language in `check-readme.ts`: C-1, the citation from `CITATION.cff`, and F-5, no corrected claim comes back.

### 11.2 What did not change

- `src/`, `tests/`, the build and test configuration, `floorplans/`, the tag `final-2026-12-11` (`7976663`), the private release and the visibility of the repository. PR #21 stays a draft.
- The Spanish originals in `docs/history/es/`, except the restoration of the phase D report to `b98294b` (C-7).
- The historical values of proposal C, and the proposals of §5 (decisions and R9), still pending approval.
- `CITATION.cff`: no open license was added.

### 11.3 Checks run (E2)

Run on the final state of the correction, generators first:

| Check | Command | Result |
|---|---|---|
| Frozen version | `tools/docs/lib/invariants.ts` | tag → `7976663`; diff of `src`, `tests` and the frozen configuration empty; no private reference tracked |
| Typecheck | `npm run typecheck` | no errors (it covers `tools/docs`) |
| Unit tests | `npm test` · and inside `facts.ts` | **252/252** in 22 files, in both runs |
| End-to-end tests | not run (the simulator does not change) | listing: 122 tests in 16 files; `test-results/e2e-report.json` unchanged (SHA-256 `de6d7f22…` before and after) |
| Translation | `i18n/check-translation.ts` | **74/74** without structural failures |
| Originals | `i18n/check-originals.ts` | **74/74** byte-identical to `b98294b`; the addendum keeps the 14 lines in order |
| Architecture | `verify-architecture.ts` · `tests/architecture-diagrams.regression.ts` | **188/188** · REGRESSION OK (34 cases, with the two of C-3, and H26) |
| Tools | `tests/readme-evidence.regression.ts` | REGRESSION OK, 16 cases: 9 defects detected, 7 valid cases pass; the logic of `5d02ab8` let through the 7 defects that can be expressed with it |
| READMEs | `readme/check-readme.ts` · `readme/preview.ts` | **25/25** · 8/8 (2 languages × light/dark × 1280/390 px, 22 images, no overflow) |
| Coverage | `traceability/build-coverage.ts` | **94/94** |
| Links | `validation/references.ts` | 83 Markdown files, 1,308 links, **0 broken** (`docs/history/` excluded) |
| Sheets | ROB-008 against `5d02ab8` | outside the diagram identical; in the diagram 32 boxes, 21 paths and 50 positions identical; only the two labels change; checked on the PNG |
| Citation | `cffconvert` 2.0.0 (isolated environment, outside the repository) | «Citation metadata are valid according to schema version 1.2.0» |
| Determinism | `validation/determinism.ts` | **43/43** geometric resources regenerated identical; 35 not regenerated (browser and Blender outputs, regressions, the README check). Two earlier runs gave 42/43, both on `references.json` and both because that output was stale against its inputs when the run started: in the first, documents were being written during the run; the second started from a link check written before the links of this section |
| Manifest | `validation/manifest-check.ts` | 287 outputs, 1,458 inputs with a hash, 131 by git reference, **0 discrepancies** |

### 11.4 Reserved for phase F (not modified)

- T4-011: «Ø0.44» over the labels of the scale bar.
- ROB-005: the «OBS-1» label runs out of its box.
- The historical header of the proposal C inventory.
- E-F1: the historical route distances of proposal C against the final ones.
- Independent run of the full T4 comparison.
- The real view of the repository on GitHub, including «Cite this repository».
- The visual and architectural audit of the models, Blender files, sheets and renders, with any other layout defect.

### 11.5 Size

| Measure | Value |
|---|---|
| Tree | **+0.17 MiB** (71.59 → 71.76 MiB) |
| Files | **81** changed or new: 74 modified and 7 new (the matrix, the addendum, three tools, two validation outputs). *E3:* this row said 80 until E3; the 81st file, `tools/docs/README.md`, was edited after the first measurement. The figures of this table were measured again on the git objects of `5d02ab8` and `bad4ddf` |
| History (new blobs) | 3.31 MiB raw, about 1.66 MiB compressed (zlib): mostly the manifest, the five README captures that show the changed sections, and ROB-008 (SVG, PDF, PNG); 7 binary files in all |

## 12. E3 · Final validation hardening

**Authorization.** Fabricio approved the five findings of the Codex review of E2 (standard review of `bad4ddf` and focused review) and authorized E3 on top of `bad4ddf`, without regenerating sheets, models or renders that are not affected, and without repeating the end-to-end tests. Matrix: [E2 matrix §6](DOCS_PHASE_E2_FINDINGS.md#6-e3-codex-review-of-e2).

### 12.1 What changed

| # | Finding (Codex, E2) | Correction |
|---|---|---|
| 1 | `check-originals.ts` checked only the originals that existed: a deleted original passed | The expected originals are derived from `b98294b` (every Markdown file of that commit except the frozen Spanish ones and those already in English: 74). The check fails on an original that is missing, modified or without its English translation, and on any file of the archive, of any extension, that is neither expected nor the registered addendum. The functions are pure and are run with each failure in memory |
| 2 | The C-4 regression called the comparison function, not the guard of the write path | `retext-json.ts` writes through one function, `retextFile()`, which checks everything before writing. The regression runs it on scratch copies: every altered copy is rejected and stays byte-identical (also with its Spanish fields back, so that the tool would rewrite it), and a valid copy is rewritten to the committed file. A copy of the tool without the guard writes the altered file, and the regression catches it. The three committed targets stay untouched |
| 3 | The citation check read only the first author of `CITATION.cff` | `tools/docs/readme/claims.ts` reads every author. The APA citation (APA 7 author list) and the author line («Author»/«Authors», «Autor»/«Autores») of both READMEs must name each of them with their affiliation *E4:* in E3 the reader still skipped an author written in YAML flow syntax or after a comment line, and rejected names in single quotes and authors that are entities; since E4 the file is parsed as YAML and then checked as CFF (§13) |
| 4 | F-5 did not check the draw-call figure, although the matrix said so | In both READMEs, F-5 requires every mention of the 49 draw calls to carry «in the last frame of each run» / «en el último fotograma de cada ensayo». It also rejects any sentence with that figure that reads it as a peak over the two minutes, the whole rehearsal or every frame; the only allowed form is the negation the READMEs use. The C-5 row of the matrix now says exactly what each check does *E4:* that rule listed misreadings and missed others (a peak «over the run», a time phrase before «pico», the figure in bold); since E4 it is an allowlist of approved statements (§13) |
| 5 | §11.5 said 80 files; E2 changed 81 | Corrected, and the size measured again on the git objects (§11.5) |

### 12.2 Checks run (E3)

| Check | Command | Result |
|---|---|---|
| Frozen version | `tools/docs/lib/invariants.ts` | tag → `7976663`; diff of `src`, `tests` and the frozen configuration empty; no private reference tracked |
| Typecheck | `npm run typecheck` | no errors |
| Unit tests | `npm test` · and inside `facts.ts` | **252/252** in 22 files, in both runs |
| Originals | `i18n/check-originals.ts` | **74/74** expected originals identical to `b98294b`; 75 files in the archive (the 74 and the addendum); missing 0, modified 0, unexpected 0, without translation 0; the addendum keeps its 14 lines |
| Translation | `i18n/check-translation.ts` | **74/74** without structural failures |
| READMEs | `readme/check-readme.ts` | **25/25**: C-1 now covers every author of `CITATION.cff`, and F-5 the reading of the draw-call maximum, in both languages. The README texts did not change, so the rendering preview was not repeated |
| Regression E3 | `tests/final-validation.regression.ts` | REGRESSION OK, 21 cases: 14 defects detected and 7 valid cases pass. The tools of `bad4ddf`, run for real on the same alterations in a copy of that tree, let 8 of them through (a missing original, a non-Markdown file in the archive, a second author, five readings of the 49 calls as a peak) and caught 3 *E4:* the harness read whatever report was in the old tree, so a crash could have counted as a pass; the cases were run again in E4 with a fresh report and the exit code required, with the same results (§13) |
| Regression C-1, C-2, C-4 | `tests/readme-evidence.regression.ts` | REGRESSION OK, 21 cases (10 of them C-4 through the real write path, including the copy without the guard) |
| Links | `validation/references.ts` | 83 Markdown files, 1,310 links, **0 broken** |
| Manifest | `validation/manifest-check.ts` | 288 outputs, 1,469 inputs with a hash, 133 by git reference, **0 discrepancies** |
| Not run | — | the end-to-end tests (the simulator does not change); the determinism run and the sheet, model and render generators, because E3 changes none of their inputs (no regenerated binary) |

### 12.3 Size

| Measure | Value |
|---|---|
| Files | 16 changed or new against `bad4ddf`: 13 modified and 3 new (`readme/claims.ts`, `tests/final-validation.regression.ts`, `final-validation-regression.json`) |
| Tree | about +0.06 MiB |
| History (new blobs) | about 0.7 MiB raw, 0.1 MiB compressed; no binary file |

## 13. E4 · Final closure

**Authorization.** Fabricio approved the three findings of the focused Codex review of E3 (`aaf1898`) and the update of this report and of the matrix, as E4 on top of `aaf1898`, without regenerating sheets, models, renders or other binaries. Matrix: [E2 matrix §7](DOCS_PHASE_E2_FINDINGS.md#7-e4-codex-review-of-e3).

### 13.1 What changed

1. **Authors of `CITATION.cff`: a YAML parser, then a CFF check.**
   - No YAML parser was installed: the root lockfile only names `yaml` as an optional peer dependency, not installed. The `yaml` package 2.9.1 (exact version, no dependencies of its own) was added as a devDependency of `tools/docs` only; the root `package.json` and lockfile are unchanged.
   - `claims.ts` reads the file in two stages that are kept apart.
     - **YAML:** YAML 1.2, core schema, unique keys, strict. Block and flow syntax, comments, single and double quotes are read as YAML defines them. A parse error, a warning, or more than one document fails as «CITATION.cff, YAML: …».
     - **CFF structure:** only what the citation uses. `authors` must be a non-empty list, in its order, and each entry a person (`family-names`, optional `given-names`, `name-particle`, `name-suffix`, `affiliation`) or an entity (`name`). Title, version, date-released and repository-code must be present. An entry that is neither, or a field of the wrong type, fails as «CITATION.cff, structure: …».
   - No author is ever skipped. The APA citation and the author line of both READMEs must name every author, in order.
   - The full CFF schema is still validated by cffconvert, not by this check. The authorship of `CITATION.cff` is unchanged.
2. **Draw calls: an allowlist of approved statements.**
   - Every sentence of a README that mentions the figure 49, or the term «draw calls» / «llamadas de dibujo», must be one of two approved statements per language: the 49 calls are the largest of the 16 readings of the last frame (one per run and view), not the peak over the two minutes. Every approved statement must be present.
   - Sentences are compared after normalizing the Markdown: HTML tags, links, code spans, emphasis (also nested bold), non-breaking spaces, runs of spaces and soft line breaks.
   - **Scope:** this protects the approved wording, and it is **not** a general semantic check. A misreading that mentions neither the figure nor the term is outside its reach. Any new sentence about the figure fails until it is reviewed and added to the list in `claims.ts`.
3. **Earlier tools in the regression.**
   - `runOld()` deletes the old tool's report before each run and requires a report written by that run. It records the exit code and any exception, and checks that the report agrees with the exit code.
   - There are three results: «detected» (the checks rejected the defect), «passes» (accepted) and «error» (exception, no fresh report, unreadable or contradictory report). An error is never counted as a pass.
   - The 21 E3 cases were run again this way. Their results are the same as recorded in E3, now with the exit code of each old run.
   - Two cases test the harness itself:
     - a crash of the old README check over a stale, passing report: «error», where the E3 harness said «passes»;
     - a run that writes no report: «error».
4. **This report and the matrix:** the statements of E3 that overstated the coverage carry an «E4» note (§12, matrix §6). E2 and E3 are kept as they were, and E4 is recorded separately here and in matrix §7.

### 13.2 Checks run (E4)

| Check | Command | Result |
|---|---|---|
| Regression E3/E4 | `tests/final-validation.regression.ts` | REGRESSION OK, **47 cases**: 30 defects detected, 15 valid cases pass, and 2 harness self-tests give «error» as required. E4-1 (16 cases): the E3 parser let 5 of the defects through (flow syntax, comment, unclosed flow, two documents, author as a string) and failed 3 valid files (single quotes, a flow-syntax second author, an entity). E4-2 (8 cases): the E3 rule let the 6 defects through |
| READMEs | `readme/check-readme.ts` | **25/25** (C-1 and F-5 with the E4 rules); the README texts did not change, so the rendering preview was not repeated |
| Citation | `cffconvert` 2.0.0 (isolated environment) · `claims.ts` | «Citation metadata are valid according to schema version 1.2.0»; 1 author read, the same citation |
| Frozen version | `tools/docs/lib/invariants.ts` | tag → `7976663`; diff of `src`, `tests` and the frozen configuration empty; no private reference tracked |
| Typecheck | `npm run typecheck` | no errors (`yaml` resolved from `tools/docs`) |
| Unit tests | `npm test` · and inside `facts.ts` | **252/252** in 22 files |
| Links | `validation/references.ts` | 83 Markdown files, 1,311 links, **0 broken** |
| Manifest | `validation/manifest-check.ts` | 288 outputs, 1,470 inputs with a hash, 134 by git reference, **0 discrepancies** |
| Not run | — | `readme-evidence.regression.ts` (none of its inputs changed), the determinism run, the sheet, model and render generators, and the end-to-end tests: E4 changes none of their inputs, and no binary was regenerated |

### 13.3 Size

| Measure | Value |
|---|---|
| Files | 13 changed against `aaf1898`, none new; `tools/docs/node_modules/` is not versioned |
| Tree | about +0.06 MiB |
| History (new blobs) | about 0.8 MiB raw, 0.1 MiB compressed; no binary file |

## Commits

- `9a99557` · docs(E): repository in English (D-035), visual identity, bilingual README and citation. An intermediate commit `fe56462` (E1, the translation) was folded into it before the push, so that the history keeps only the final version of each regenerated sheet.
- `5d02ab8` · docs(E): phase E report, with the link check and manifest entries that include it.
- `bad4ddf` · docs(E2): corrections of the Codex review of phase E (§11).
- `aaf1898` · docs(E3): final validation hardening (§12).
- The E4 commit: the closure of §13, with this updated report.
