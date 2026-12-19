# Enhanced Edition

Visual upgrade of the interactive simulator (Blender → glTF → three.js), developed on `enhanced/photorealistic-simulation`
and merged into `main` on 2026-12-19 after the G.6 validation (PR #31, tag `enhanced-edition-v1.0`; D-036, D-046). The Academic Edition stays reproducible from its tags.

| Document | Content |
|---|---|
| [MASTER_PLAN.md](MASTER_PLAN.md) | Master Plan v1.0 (approved 2026-12-16): architecture, pipeline, profiles, budgets, acceptance criteria, roadmap G.0–G.7 |
| [CODEX_REVIEW_MASTER_PLAN_v0.2.md](CODEX_REVIEW_MASTER_PLAN_v0.2.md) | The single read-only Codex review of the plan (findings F-1…F-5, resolved in v0.3) |
| [PERCEPTUAL_CHANGES.md](PERCEPTUAL_CHANGES.md) | Register of perceptual changes (D-044) |
| [RELEASE_NOTES_v1.0.md](RELEASE_NOTES_v1.0.md) | Release notes of the Enhanced Edition v1.0 (tag `enhanced-edition-v1.0`, 2026-12-19) |
| [g1/](g1/) … [g5/](g5/), [g6/](g6/) | Evidence of each phase: pipeline reports, captures, HRI invariance, counters, validation |
| [release/](release/) | Real captures of the Enhanced Edition v1.0 (the frozen candidate `9adac1d`, unchanged in the release) |
| Phase reports | [G.1](../phases/ENHANCED_G1_REPORT.md) · [G.2](../phases/ENHANCED_G2_PILOT_REPORT.md) · [G.3](../phases/ENHANCED_G3_REPORT.md) · [G.4](../phases/ENHANCED_G4_REPORT.md) · [G.5](../phases/ENHANCED_G5_REPORT.md) · [G.6 final validation](../phases/ENHANCED_G6_REPORT.md) · [G.7](../phases/ENHANCED_G7_REPORT.md) |

Try it: `npm ci && npm run build && npx vite preview --port 4173`, then open `http://127.0.0.1:4173/?gfx=balanced` (passenger) and
`http://127.0.0.1:4173/?view=researcher&gfx=balanced` (researcher, same profile). Profiles: `balanced` (studies), `cinematic`
(demonstrations), `legacy` (default, the Academic Edition scene); `performance` is disabled in v1.0 (D-050). Development views:
`?view=enhanced-pilot&tier=balanced&scope=terminal` (fixed stations, Legacy/Enhanced), `?view=enhanced-hello` (G.1).
