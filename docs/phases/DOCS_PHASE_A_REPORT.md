# Phase A report (engineering documentation) — Structure and audit

Date: 2026-12-12 · Status: under review · Branch `docs/presentacion-ingenieria`, created from `final-2026-12-11` (`7976663`).

## 1. Objectives and acceptance criteria

| ID | Criterion | Result | Evidence |
|---|---|---|---|
| A-1 | Documentation branch created from the tag, without moving the tag | met | `git rev-parse final-2026-12-11^{commit}` = `79766630…` |
| A-2 | Diagnosis published and **checked again** against the code | met: 28 checks, 0 discrepancies, 1 correction (N-4) | [`docs/technical/AUDIT.md`](../technical/AUDIT.md), [`audit-verification.json`](../technical/validation/audit-verification.json) |
| A-3 | `docs/technical/` structure and index without moving or deleting anything | met | [`docs/technical/README.md`](../technical/README.md) |
| A-4 | Tools, versions, formats, conventions, risks and storage | met | [`docs/technical/TOOLS.md`](../technical/TOOLS.md) |
| A-5 | A3 sheet standard with a verifiable printed scale | met: 100 mm calibration measured at **100.03 mm** (resolution 0.085 mm) | [`TPL-000-plantilla.pdf`](../technical/validation/TPL-000-plantilla.pdf), [`TPL-000-scale-check.json`](../technical/validation/TPL-000-scale-check.json) |
| A-6 | Generation manifest | met | [`manifest.json`](../technical/validation/manifest.json) |
| A-7 | Coverage matrix with computed status | met: 94 elements (26 pending for B, 60 for C, 8 for D) | [`COVERAGE.md`](../technical/validation/COVERAGE.md) |
| A-8 | Invariants: `src/`, `tests/`, `floorplans/`, `package.json` and configuration identical to the tag | met | `tools/docs/lib/invariants.ts` |

## 2. Changes made

New files only:
- `docs/technical/`:
  - `README.md`, `AUDIT.md`, `TOOLS.md`;
  - the folders `robot/`, `t4/`, `models/`, `renders/`, `diagrams/` and `results/`, with their scope;
  - `validation/`: manifest, coverage, audit verification and the TPL-000 template.
- `docs/assets/readme/README.md`: placeholder for phase E.
- `tools/docs/`: `lib/` (environment, invariants, manifest, sources), `audit/verify-audit.ts`, `coverage/`, `sheet/` (A3 standard, export to PDF and PNG, template) and `validation/pdf-scale.ts`.
- `docs/phases/DOCS_PHASE_A_REPORT.md`: this report.

External tool installed: **Blender 5.3.1** (`brew install --cask blender`), outside the project.

## 3. Tests and checks run

```
$ node --no-warnings tools/docs/audit/verify-audit.ts
28 comprobaciones · 0 discrepancias → docs/technical/validation/audit-verification.json (215a0896c833)
$ node --no-warnings tools/docs/sheet/template.ts
docs/technical/validation/TPL-000-plantilla.svg · MediaBox [0,0,1191.12,841.91998] · calibración 100.032 mm (±0.085)
$ node --no-warnings tools/docs/traceability/build-coverage.ts
94 elementos · pendiente B 26 · pendiente C 60 · pendiente D 8
$ node --no-warnings tools/docs/lib/invariants.ts
OK tag final-2026-12-11 → 7976663
OK git diff final-2026-12-11 -- src tests package.json package-lock.json vite.config.ts index.html tsconfig.json playwright.config.ts vitest.config.ts floorplans · vacío
OK assets/reference-private sin archivos versionados · ninguno
```

**Determinism:** two runs of `verify-audit.ts` gave the same SHA-256 (`215a0896c833…`).

`typecheck`, `test` and `e2e` were not run: the simulator code and its tests are byte for byte those of the tag. They will be run when B is closed and in F.

## 4. Decisions adopted

No decisions are added to `DECISIONS.md`. Conventions of this documentation, all in `TOOLS.md`:
- first-angle projection;
- mm for the robot and m for the terminal;
- reproducibility classes `geometric`, `visual` and `documentary`;
- fixed revision date in the metadata of each sheet.

## 5. Sources added

None.

## 6. Limitations and risks

- **The PDF written by Chrome measures 420.20 × 297.01 mm**, because of rounding to CSS pixels. The scale of the content is exact (measured).
- **The manifest resources of this phase were generated before the first commit of the branch:** they record `toolsCommit` = `7976663` with a modified working tree (`toolsTreeClean: false`). They will be regenerated with a clean tree when B is closed.
- **The coverage matrix enumerates the React scene by hand**, from `Terminal.tsx`, `Checkin.tsx` and `Actors.tsx`, with checked code references. The automatic enumeration of those meshes in the browser will be done in phase C.

## 7. Open questions

None blocking phase B.

## 8. Next phase

**B — Robot:**
- sheets ROB-001 to ROB-010;
- GLB per state and `.blend`;
- WebGL and Cycles renders;
- provisional robot `8a91a40` and evolution of the design;
- comparison between simulator, sheet and Blender;
- robot coverage matrix at 100%.
