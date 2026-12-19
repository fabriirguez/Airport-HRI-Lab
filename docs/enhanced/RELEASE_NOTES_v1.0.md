# Airport HRI Lab · Enhanced Edition v1.0 — release notes

Status: **published on 2026-12-19** with Fabricio's authorisation (D-046, D-052): PR #31 merged into `main` with a merge commit, tag `enhanced-edition-v1.0` on that commit, [release](https://github.com/fabriirguez/Airport-HRI-Lab/releases/tag/enhanced-edition-v1.0). The code is the frozen candidate `9adac1d` plus documentation. The Academic Edition stays intact and reproducible from its tags (`academic-edition-v1.0`, `final-2026-12-11`).

The Enhanced Edition is a visual upgrade of the same simulator, in the same build: same floor plan, check-in configuration,
mission, navigation, robot behaviour and HRI signals. The terminal is a **didactic reconstruction inspired by T4, not an
official replica**; airlines and flights are fictitious; the robot «Compañero» is an own design, not the Incheon robot.

## Profiles

| Profile (`?gfx=`) | Use | Scene | Status in v1.0 |
|---|---|---|---|
| `legacy` (default) | academic reference, every Academic result | v1.0 procedural scene, unchanged | reference |
| `balanced` | new controlled studies, as an explicit and recorded graphics condition (D-052) | Enhanced kit, generated hall environment, floor occlusion, contact shadows, DPR ≤ 1.5 | `available`. Approval means that the profile may be used as a study condition: it does **not** mean validation with participants nor a demonstrated experimental equivalence with `legacy` |
| `cinematic` | demonstrations and recordings only (the page says so) | as Balanced, plus real-time shadows of the actors, DPR ≤ 2 | `demo` |
| `performance` | — | — | `disabled` (D-050): it did not meet its §8.2 budgets; a request for it draws `legacy` and says so |

The profile is chosen once per page and cannot change during a session. Open the researcher window with the same profile as
the passenger window (`/?view=researcher&gfx=balanced`); it warns if they differ.

## What is new
- **Enhanced terminal:** an own kit of 15 Blender modules (Y-trees, roof bays, facades, check-in islands, desks, gantries,
  floor), 0.8 MB of meshopt-compressed glTF in the repository, verified by SHA-256 before drawing, placed from the floor plan
  and the check-in configuration (no coordinate lives in a model).
- **Lighting and materials:** the v1.0 light rig is kept (the robot's signals are calibrated against it), with a generated
  hall environment, floor occlusion, contact shadows, physical glass and an abstract exterior.
- **Compañero:** v1.0 geometry and signals with an industrial finish (materials, seams, mast collar, bumper, rear grille).
- **Documented fixes, Enhanced only (D-044):** T4-OBS-1 (end trees), T4-OBS-2 (facades under the roof), T4-OBS-3 (block
  signs visible, with corrected typography), T4-OBS-4 (avatar on the floor), OBS-1 (mast collar), OBS-2 (arrival arc in
  front of the robot). `legacy` keeps v1.0, defects included, as the parity reference.
- **Graphics identity of every session (P-4, D-049):** see *Data* below.

## Perceptual changes
Every change that may alter how a participant perceives a robot or wayfinding signal is recorded, with its evidence, in
[PERCEPTUAL_CHANGES.md](PERCEPTUAL_CHANGES.md): PC-G3-1 and PC-G6-1 (block signs), PC-G3-2 (DPR caps), PC-G3-3 (actor
shadows), PC-G5-1 (arrival arc), PC-G5-2 and PC-G6-2 (Compañero finish). **Sessions recorded with `legacy` and with an
Enhanced profile belong to different visual conditions** and must not be pooled without that variable.

## Data
- Exported sessions: `airport-hri-lab/session@0.3`. `meta.graphics` records the profile selected and effective, its version,
  the SHA-256 of the resource manifest and of every Enhanced file loaded, the render conditions and every fallback with its
  moment; CSV columns `graphics_profile`, `graphics_effective`, `graphics_profile_version`, `graphics_manifest_sha256`;
  events `system.graphics_identity`, `system.graphics_fallback`, `system.graphics_change_rejected`
  ([DATA_DICTIONARY.md](../DATA_DICTIONARY.md) §1.10).
- Files `session@0.1` and `0.2` (Academic Edition) stay readable: graphics `unknown` in the CSV, the v1.0 scene in Replay.
- Replay renders a session with its recorded profile, reproduces a recorded fallback from its moment and says whether the
  visual condition is reproduced exactly (`exacto`), approximately (`aproximado`, naming the differing versions or files)
  or with the Academic scene (`legacy`).

## Install and run
Requirements: Node ≥ 23.6 and Google Chrome. Everything runs offline after `npm install`.

```
npm install --legacy-peer-deps
npm run build && npm run preview     # http://localhost:4173
# passenger: /?gfx=balanced          researcher: /?view=researcher&gfx=balanced
```

## Validation
Final validation of the frozen candidate `9adac1d` ([ENHANCED_G6_REPORT.md](../phases/ENHANCED_G6_REPORT.md)): unit 308/308 ·
E2E 132/132 accumulated over the initial full run (94 passed before the machine slept) and selective repetitions of the remaining 38 after five expectations were updated for `conditions.graphics` (one spec passed on an individual repetition; no single uninterrupted run of the whole suite) · HRI signals of Balanced and Cinematic within ΔE2000 0.05 of `legacy`, every contrast and state separation met ·
Compañero silhouette within 3 mm of ROB-001 · §8.2 budgets met by Balanced and Cinematic in both scenarios (check-in headed;
A/B headless, presentation interval not used) · GPU memory released over 10 cycles, heap +1.1 MB · kit rebuilt byte for byte ·
no network request · Academic sessions replay identically in both editions. The §8.3 benchmark protocol was run with the documented reductions (§2.3: A/B scenario and scene ready headless, route R-A only, `legacy` reference from G.2), accepted as such (D-052): it is not an integral execution of the original protocol. GN-1: shader programs at 25 of 30 (17 % margin), accepted with the original budgets kept (D-052).

## Known limitations
- `performance` is disabled (D-050). Reopening it needs a recalibrated texture budget or a validated signage change.
- Compañero keeps the v1.0 geometry; the Blender-modelled shell was left out of v1.0 (D-051).
- No study with human participants has been run with either edition.
- The interface and the texts the simulator generates are in Spanish (D-035).
