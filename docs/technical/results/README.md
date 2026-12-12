# Verified results

Citable summary of results that **already exist**, each with its commit, environment and protocol (phase E). None of them is a new measurement of the simulator, and **none comes from a study with human participants**: this repository reports no such study. The figures are computed from the evidence by `tools/docs/readme/facts.ts` and kept in [`docs/assets/readme/facts.json`](../../assets/readme/facts.json), the source of the READMEs and badges.

## Simulator (final version `final-2026-12-11`, `7976663`)

| Result | Commit and environment | Protocol | Evidence |
|---|---|---|---|
| Unit tests 252/252 | `7976663`: block 10 run on `bee9bbb`, and run again in phase E on the documentation branch, whose `src/` and `tests/` equal the tag; Node 23.7, macOS 26.5 | `npm test` (Vitest) | [PHASE_3_BLOCK10_REPORT.md](../../phases/PHASE_3_BLOCK10_REPORT.md) §8; `facts.json` |
| End-to-end tests 122/122 | `bee9bbb`, whose code, tests and configuration equal the tag; clean tree, on mains power, 23.6 min | `npm run e2e` (Playwright on the production build, system Chrome) | [PHASE_3_BLOCK10_REPORT.md](../../phases/PHASE_3_BLOCK10_REPORT.md) §8 |
| Performance: p95 17.6–17.7 ms, at most 49 draw calls (budgets: p95 ≤ 33 ms, ≤ 60 calls) | `4a850bf`, whose code equals the tag; MacBook Air M2, 8 GB, macOS 26.5, Chrome 158, on mains power | Two-minute defense rehearsal, 8 runs × 2 views (A/B and check-in, 1920 × 1080 at DPR 1 and native at DPR 2), automated sessions | [`bench/results/2026-12-11-defense-rehearsal-m2-b10-final-*.json`](../../../bench/results/); [PHASE_3_BLOCK10_REPORT.md](../../phases/PHASE_3_BLOCK10_REPORT.md) |

## Engineering documentation (phases A–E)

| Result | Evidence |
|---|---|
| Documentation coverage 94/94 visible elements (drawing, model when applicable, evidence) | [COVERAGE.md](../validation/COVERAGE.md) |
| Architecture verifier 188/188 checks | [architecture-verification.json](../validation/architecture-verification.json) |
| Robot: simulator ↔ drawing ↔ Blender, 38/38 checks | [robot/comparison.json](../validation/robot/comparison.json), sheet VAL-ROB-001 |
| Terminal: floor plan ↔ scene ↔ Blender, 64/64 element checks | [t4/comparison.json](../validation/t4/comparison.json) |
| Audit of the diagnosis, 28/28 | [audit-verification.json](../validation/audit-verification.json) |
| Links and anchors of the Markdown files, none broken | [references.json](../validation/references.json) |

The filtered figures are stated as such next to the unfiltered ones in the README and in the validation reports: lines of the drawing over the geometry without flat parts seen edge-on, and coverage of the solid obstacles of the floor plan.
