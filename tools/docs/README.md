# tools/docs — generators of the engineering documentation

Scripts of the documentation branch (`docs/presentacion-ingenieria`). They **read** the simulator's real code and data
(`src/`, tagged `final-2026-12-11` = `7976663`) and write into `docs/technical/`. They never modify `src/`, `tests/`,
`floorplans/` or the root `package.json`; `lib/invariants.ts` checks it.

| Path | Purpose |
|---|---|
| `lib/env.ts` | Repo paths, git helpers, SHA-256, code-line lookup, tool versions |
| `lib/invariants.ts` | The functional version is untouched (tag, frozen paths, private references) — `node --no-warnings tools/docs/lib/invariants.ts` |
| `lib/manifest.ts` | Generation manifest `docs/technical/validation/manifest.json` |
| `lib/sources.ts` | Loads the real plan, check-in configuration and scenarios through the simulator's own schemas |
| `audit/verify-audit.ts` | Phase A: re-verifies every figure of the approved diagnosis |
| `traceability/inventory.ts`, `traceability/build-coverage.ts`, `traceability/links.json` | Documentation coverage matrix; status is computed from existing files |
| `sheet/sheet.ts`, `sheet/export.ts`, `sheet/template.ts` | A3 sheet standard (ISO 5457 / 7200 / 128-2), SVG → PDF/PNG, template TPL-000 |
| `validation/pdf-scale.ts` | Printed-scale check of a PDF (rasterised with macOS `sips`) |

Run with Node ≥ 23.6 from the repo root, e.g. `node --no-warnings tools/docs/audit/verify-audit.ts`. See
`docs/technical/TOOLS.md` for tools, versions, formats and reproducibility classes.
