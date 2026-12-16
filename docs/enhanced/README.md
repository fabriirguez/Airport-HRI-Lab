# Enhanced Edition

Visual upgrade of the interactive simulator (Blender → glTF → three.js), developed on `enhanced/photorealistic-simulation`
and not merged into `main` before G.7 (D-036, D-046). The Academic Edition stays reproducible from its tags.

| Document | Content |
|---|---|
| [MASTER_PLAN.md](MASTER_PLAN.md) | Master Plan v1.0 (approved 2026-12-16): architecture, pipeline, profiles, budgets, acceptance criteria, roadmap G.0–G.7 |
| [CODEX_REVIEW_MASTER_PLAN_v0.2.md](CODEX_REVIEW_MASTER_PLAN_v0.2.md) | The single read-only Codex review of the plan (findings F-1…F-5, resolved in v0.3) |
| [PERCEPTUAL_CHANGES.md](PERCEPTUAL_CHANGES.md) | Register of perceptual changes (D-044) |
| [g1/](g1/) | G.1 evidence: pipeline report, Blender and browser captures of the Hello Module, baseline benchmarks |
| [../phases/ENHANCED_G1_REPORT.md](../phases/ENHANCED_G1_REPORT.md) | Report of phase G.1 |

Try it: `npm ci && npm run build && npx vite preview --port 4173`, then open `http://127.0.0.1:4173/?view=enhanced-hello`.
Graphics profile: `?gfx=legacy|performance|balanced|cinematic` (G.1: only `legacy` is implemented; the others say so).
