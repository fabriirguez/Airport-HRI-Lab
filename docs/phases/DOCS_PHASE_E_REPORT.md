# Phase E report (engineering documentation): visual identity and presentation of the research repository

**Date:** 2026-12-12.

**Status:** submitted for review. Phase F (independent audit by Work and Fabricio) has not started, and neither has phase G (improved Blender models in the simulator).

**Branch and PR:** `docs/presentacion-ingenieria`, PR #21 as a draft, not merged. The repository stays private.

**Documented version:** `7976663`, tag `final-2026-12-11`. The tag has not been moved, and `src/` and `tests/` are identical to it (`tools/docs/lib/invariants.ts`).

## 1. Objectives and acceptance criteria

| ID | Criterion | Result | Evidence |
|---|---|---|---|
| E.1 | Original identity: vector logo, palette, typography, cover with the real Compañero in T4, local badges, one style, light and dark themes; study of awesome-readme, readme-ai, readme.so and shields.io without a generic template | met | §2.2; [docs/assets/readme/](../assets/readme/README.md) |
| E.2 | Best real images of phases B–D, traceable, without fictitious images, altered geometry or hidden defects | met | §2.3 (table of the selected resources) |
| E.3 | `README.md` in English and `README.es.md` complete in Spanish, language selector, the 12 sections, metrics of documentation separated from HRI results, no invented capabilities | met | [README.md](../../README.md) · [README.es.md](../../README.es.md); §2.3 |
| E.4 | Navigation to sheets, models, release, diagrams, interfaces, cases, validation, sources, decisions and limitations; `CITATION.cff` without an open license; visibility unchanged; reproduction restrictions respected | met; CFF validation by `cffconvert` not run (§6) | §2.4 |
| E.5 | GitHub rendering, desktop and mobile, light and dark, links, correspondence of languages, images and captions, sizes, duplicates, figures, manifest | met (local rendering through the GitHub Markdown API; §6 states what was not seen on github.com) | §3; [readme-check.json](../technical/validation/readme-check.json), [readme-preview.json](../technical/validation/readme-preview.json) |
| E.6 | Report with commits, resources, design decisions, verifications and screenshots; stop before F | met | this report; §9 |
| E-lang | Repository in English except what is frozen; Spanish originals kept; Spanish README kept; sheets regenerated in English (Fabricio, 2026-12-12) | met | §2.1; D-035 |

## 2. Changes made

### 2.1 Repository in English (D-035)

Fabricio asked, during the phase, for the whole repository to be in English. The scope Fabricio approved was everything except what is frozen, with the originals kept and the sheets regenerated; `README.es.md` stays as the Spanish entry point.

- **Originals kept:** the 74 Markdown documents written in Spanish were copied verbatim to [`docs/history/es/`](../history/README.md) before being translated (`tools/docs/i18n/preserve-es.ts`). The copies are not edited and the link check skips them.
- **Translation:** the documents were translated in place by parallel agents with a common brief (`tools/docs/i18n/TRANSLATION_BRIEF.md`: structure, links, inline code, IDs and figures unchanged; UI strings of the simulator kept in «…» with an English gloss; a fixed glossary). `tools/docs/i18n/check-translation.ts` compares every translation with its original: headings per level, table rows, list items, code blocks, link and image targets, inline code, numbers and Spanish residue. Result: **74/74 without structural failures**. Nine deliberate differences, of six kinds, are listed with their reason in the checker (`EXCEPTIONS`): the convention line of `CLAUDE.md`, the ARQ-02 labels quoted by `ARCHITECTURE.md`, the reference strings kept verbatim in the source register export, the Spanish screen texts of `robot/STATES.md`, the sections appended in phase E (D-035, validation outputs) and the three documents rewritten in phase E (README, README assets, results).
- **Anchors:** the slugs of the translated headings changed, so 39 links were remapped by pairing each heading of the original with the heading at the same position of its translation (`tools/docs/i18n/remap-anchors.ts`; 0 stale, 0 unresolved).
- **Diagrams:** the 13 architecture diagrams and the robot's functional diagram were translated, and the architecture verifier, the audit verifier and the regressions were updated to the English wording in the same step. Their verdicts did not change: the same checks pass (186/186 before the two README checks of §2.3, 188/188 after) and the regressions fail on the same checks. In ARQ-08 the phrase «1,0 m/s² por segundo» became «1.0 m/s in each second (1.0 m/s²)», which corrects the unit.
- **Tools:** the user-facing text of `tools/docs` (sheet title blocks and notes, generated documents, validation messages and JSON notes, manifest descriptions) is English, with decimal points. Spelling is American (a pass over prose, comments and string literals; identifiers such as `discretisationMargin` and data keys such as `centre` and `metres` are unchanged).
- **Regenerated in English:** the robot sheets ROB-001…ROB-010 and VAL-ROB-001, the terminal sheets T4-001…T4-011, the template TPL-000, the ROB-002 DXF, the 14 Mermaid SVGs, the generated documents of robot and T4, the coverage matrix, the validation JSON, and the floor-plan figures (plan, routes, comparison). Their PNG previews are now rasterized from the SVG by a recorded step (`floorplan-previews.ts --write`); until now they came from an unrecorded step outside the repository. Geometry and every number of the floor-plan figures were checked to be identical to the Spanish versions.
- **What stays in Spanish, and why** (D-035):
  - the frozen simulator and what it produces: user interface, data labels, `docs/STATE_CATALOGUE.md`, `docs/samples/`, `bench/results/`, screenshots;
  - the Excel source register, titles of works and literal quotations;
  - internal names in binary models that were not rebuilt: the collections, cameras and lights of `companero.blend` and of the T4 `.blend` of the private release. The Blender scripts keep those names, so each script still matches its file;
  - three JSON outputs of the browser generators had Spanish descriptive fields. Those generators also rewrite GLBs, renders and the release staging, and open a visible Chrome window, so they were not re-run. `tools/docs/i18n/retext-json.ts` rewrote only those fields with the generator's current English text, and checked that every other field is unchanged;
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

`README.md` (English) and `README.es.md` (Spanish) have the same 12 parts: hero (logo, language selector, badges, cover), overview, live simulation, architectural engineering, robot engineering, software architecture, HRI methodology, experimental results, getting started, technical documentation, limitations, citation and references. The detailed run instructions of the previous README moved to [docs/USAGE.md](../USAGE.md), translated, with the current test count.

- **No invented capabilities:** each sentence comes from a document of the repository (source register, robot specification, traceability, limitations, validation reports). The Incheon robot is described only by its documented functions, with S-02 and S-03.
- **Results separated:** «Experimental results» opens with an alert stating that no study with human participants is reported, and that `docs/samples/` holds automated sessions. Then come the engineering checks, each with what it measures and what it does not. The filtered figures (robot lines without flat parts seen edge-on, solid obstacles of the floor plan) are named as filtered, with the unfiltered figure next to them. The end-to-end tests are called automated tests, not users.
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
- **`CITATION.cff`** (CFF 1.2.0): author Fabricio Andree Rodriguez Laura, affiliation «UCJC · Ingeniería en Robótica e IA», version `final-2026-12-11`, commit and date of the tag, course «Robótica de Servicio» in the abstract. There is no `license` field: CFF only accepts SPDX identifiers, and there is no open license. The message says «All rights reserved». The README gives the same citation.
- **Restrictions:** the README states that the Aena drawings and the press photographs are private references (`assets/reference-private/` is not published) and that the drawings are own work. T-12 is cited only as the source of measured proportions.
- **Results page:** the phase A placeholder [docs/technical/results/README.md](../technical/results/README.md) is now the citable summary of results, with commit, environment and protocol.

## 3. Tests run

All run on the final state of the branch (`9a99557` plus this report), in dependency order: generators first, then determinism, then the checks.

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
- **CITATION.cff not validated by a tool:** installing `cffconvert` in a temporary environment was not allowed in this session. The file was checked by hand against CFF 1.2.0 (required keys `cff-version`, `message`, `title`, `authors`; date format; no SPDX license). GitHub's own parser, which shows «Cite this repository», is the next check.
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
    <td width="25%"><img src="../technical/validation/readme-preview/en-mobile-light-results.jpg" alt="README.md on a phone, light theme, experimental results section" width="100%"><br><sub>EN · mobile · results</sub></td>
    <td width="25%"><img src="../technical/validation/readme-preview/en-mobile-dark-top.jpg" alt="README.md on a phone, dark theme, first screen" width="100%"><br><sub>EN · mobile · dark</sub></td>
  </tr>
  <tr>
    <td><img src="../technical/validation/readme-preview/es-mobile-light-top.jpg" alt="README.es.md on a phone, light theme, first screen" width="100%"><br><sub>ES · mobile · light</sub></td>
    <td><img src="../technical/validation/readme-preview/es-mobile-dark-top.jpg" alt="README.es.md on a phone, dark theme, first screen" width="100%"><br><sub>ES · mobile · dark</sub></td>
    <td><img src="../technical/validation/readme-preview/es-mobile-dark-simulation.jpg" alt="README.es.md on a phone, dark theme, live simulation section" width="100%"><br><sub>ES · mobile · simulation</sub></td>
    <td><img src="../technical/validation/readme-preview/es-mobile-dark-results.jpg" alt="README.es.md on a phone, dark theme, experimental results section" width="100%"><br><sub>ES · mobile · results</sub></td>
  </tr>
</table>

Whole page (README.md, desktop, light, reduced): [en-desktop-light-full.jpg](../technical/validation/readme-preview/en-desktop-light-full.jpg).

## 10. Next steps

- **Phase F:** the independent audit by Work and Fabricio. It includes an independent run of `t4-compare.ts`, finding E-F1, the check of «Cite this repository» on GitHub, and the review of the translation of the approved documents.
- **Phase G** (improved Blender models in the simulator) is not started and needs its own authorization.

## Commits

- `9a99557` · docs(E): repository in English (D-035), visual identity, bilingual README and citation. An intermediate commit `fe56462` (E1, the translation) was folded into it before the push, so that the history keeps only the final version of each regenerated sheet.
- The commit that adds this report, with the link check and manifest entries that include it.
