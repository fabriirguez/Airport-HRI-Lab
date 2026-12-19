# Enhanced Edition · G.7 — release preparation and final pull request

Date: 2026-12-19 · Branch `enhanced/g6-validation` (contains the integration branch `enhanced/photorealistic-simulation`, fast-forwarded to the same head) · Candidate frozen at `9adac1d` ([G.6 report](ENHANCED_G6_REPORT.md)) · Status: **authorised on 2026-12-19 (D-052)**; publication steps and final checks in §6.

## 1. Scope

G.7 packages the validated candidate for publication without changing it: documentation for both editions, release notes, changelog, resource and licence inventory, and the final pull request. No simulator code changed after `9adac1d` except the E2E expectations (`4f7c993`) and the documentation. Nothing of the Academic Edition moved: `main` is `f6c7a3d`, the tags `final-2026-12-11` (`7976663`) and `academic-edition-v1.0` (`ef7134b`) and the two releases are unchanged; `git diff academic-edition-v1.0 -- src/data` is empty and the v1.0 scene files are identical to the tag (G.6 §2.1, EG-1).

## 2. Deliverables

| Deliverable | Where | State |
|---|---|---|
| Editions section, comparison table, install and run, real captures | `README.md` §Editions, `README.es.md` §Ediciones | done (G.6 commit `5d02bbb`); README checks 25/25 |
| Changelog | [`CHANGELOG.md`](../../CHANGELOG.md) | done |
| Release notes | [`docs/enhanced/RELEASE_NOTES_v1.0.md`](../enhanced/RELEASE_NOTES_v1.0.md) | done (candidate, «not published») |
| Resource and licence inventory | [`assets/MANIFEST.md`](../../assets/MANIFEST.md) (EG-9: own resources only; third-party software recorded) | done |
| Perceptual changes register | [`docs/enhanced/PERCEPTUAL_CHANGES.md`](../enhanced/PERCEPTUAL_CHANGES.md) | done |
| Validation report | [`ENHANCED_G6_REPORT.md`](ENHANCED_G6_REPORT.md) and the evidence in `docs/enhanced/g6/`, `bench/results/2026-12-1{8,9}-enhanced-g6-*.json` | done |
| Final pull request | **PR #31** `enhanced/g6-validation` → `main`, draft | open, mergeable, not merged |
| Release `enhanced-edition-v1.0` | — | **not created** (after the merge, with Fabricio's approval) |

## 3. Closing checks (2026-12-19, on `4fa7cd0` plus the two fixes below; bounded, nothing long re-run)

The G.6 validation of `9adac1d` is not repeated: typecheck, build, unit 308/308, E2E 132/132 (accumulated over the initial run and selective repetitions), HRI invariance, silhouette, counters, lifecycle, reproducible kit, offline and cross-version Replay stand as recorded in the G.6 report. Only the documentation checks that the G.7 texts touch were run again:

| Check | Result |
|---|---|
| `npm run typecheck` | 0 errors |
| `tools/docs/validation/references.ts` | **1 broken link found and fixed**: `docs/ARCHITECTURE.md` cited `sessionCsvFiles()` at `src/sim/export/csv.ts#L140`; the P-4 CSV columns moved it to line 148 (the only anchor of the architecture document displaced by G.6). Now 0 broken of 1 516 links in 108 files |
| `tools/docs/i18n/check-translation.ts` | **1 structural failure found and resolved**: `docs/DATA_DICTIONARY.md` gained the `session@0.3` material of P-4 (meta row, three system events, §1.10, four CSV columns, compatibility row and note) after its Spanish original; recorded as added spans in the checker's exception table (the checker now accepts several spans per file). 74/74 |
| `tools/docs/readme/check-readme.ts` | 25/25 (the READMEs now cite the Enhanced version from `CITATION.cff` and keep the Academic citation below it) |
| `tools/docs/validation/tests/final-validation.regression.ts` | REGRESSION OK after one fixture fix: the «second author» case ran the old checker of `bad4ddf` against the current `CITATION.cff`, whose version the old README cannot match; the synthetic author is now added to the old tree's own `CITATION.cff` |
| `tools/docs/diagrams/verify-architecture.ts` | **2 stale facts found and fixed**: ARQ-10 (events and export) still said `session@0.2` and «system · 5 types»; P-4 made it `session@0.3` and 8 system types. The `.mmd` text was updated, the SVG re-rendered and the block re-embedded in `docs/ARCHITECTURE.md`. Now 188/188 (48 event types) |
| `tools/docs/validation/manifest-check.ts` | 0 live discrepancies · 19 frozen divergences, the Academic evidence listed in `manifest-frozen.json` (§3.1) |

### 3.1 Frozen Academic evidence and live records (EN-OBS-7, resolved by D-052)

The manifest of the Academic documentation records the inputs of every generated academic file. On this branch those inputs differ by design: the two READMEs (Editions section), `src/sim/mission/mission.ts` and `src/apps/passenger/PassengerApp.tsx` (P-4 and the probe), `DECISIONS.md` and `docs/TRACEABILITY.md` (Enhanced decisions). At Fabricio's request the manifest now tells the two kinds apart, without deleting or hiding anything. **Frozen evidence** (`docs/technical/validation/manifest-frozen.json`, 16 entries with their reasons: `facts.json`, the two academic captures, the T4-008/T4-009 sheets, `navigation.json`, the four grid comparisons, the audit and architecture regressions) was generated at `7976663` or from academic-only inputs; `manifest-check.ts` prints their divergences under «frozen» (19 on this branch), keeps them and does not fail. **Live records** (README check and previews, references, architecture verification, GitHub presentation, final regression) describe the current documentation and were regenerated on this branch: 0 live discrepancies. The split is documented in `docs/technical/validation/README.md`. Proposal for after the merge: regenerate on `main`, in a documentation pull request, only the records that describe the live READMEs (README check and previews, references, GitHub presentation), and keep the frozen-tag evidence (captures at `7976663`, `facts.json`) with this note.

## 4. Decisions (resolved on 2026-12-19, D-052)

Fabricio's authorisation resolved the four items below as follows: `balanced` approved for new controlled studies as an explicit, recorded graphics condition, without participant validation or demonstrated equivalence with `legacy`; GN-1 margin accepted with the original budgets; `cinematic` for demonstrations only, `performance` disabled; the §8.3 reductions accepted as documented, not as an integral run of the protocol.

- **Balanced for studies:** the code marks it `available`; not to be used for studies until Fabricio accepts the G.6 validation.
- **GN-1 margin:** shader programs at 17 % of margin (25 of 30), within budget.
- **Performance:** disabled in v1.0 (D-050), by decision; its budgets are not met.
- **Merge into `main`** (merge commit) and **release `enhanced-edition-v1.0`** (notes from `docs/enhanced/RELEASE_NOTES_v1.0.md`; heavy resources, if any, as release assets per P-7): after Fabricio's review of PR #31.

## 5. Pending validations recorded honestly

- The §8.3 benchmark ran headless for the A/B scenario and for scene ready (presentation interval not comparable with headed runs), at Fabricio's request of no visible windows (G.6 §2.3).
- A single clean run of the whole E2E suite in one go was not repeated after the machine slept during the first (G.6 §2.1); the second run passed 132/132.
- No study with participants has been run with either edition.
