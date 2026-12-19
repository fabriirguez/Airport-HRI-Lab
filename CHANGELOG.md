# Changelog

All notable changes of Airport HRI Lab. The Academic Edition stays reproducible from its tags; the Enhanced Edition is a
visual upgrade of the same simulator, in the same build (D-036, D-046).

## Enhanced Edition v1.0 — 2026-12-19 (tag `enhanced-edition-v1.0`)

Integration branch `enhanced/photorealistic-simulation`; phase reports G.0–G.7 in [docs/phases/](docs/phases/); plan in
[docs/enhanced/MASTER_PLAN.md](docs/enhanced/MASTER_PLAN.md). Release notes: [docs/enhanced/RELEASE_NOTES_v1.0.md](docs/enhanced/RELEASE_NOTES_v1.0.md).

### Added
- **Graphics profiles** chosen once per page (`?gfx=` or `VITE_HRI_GFX`; default `legacy`): `balanced` (Enhanced scene for
  studies), `cinematic` (demonstrations and recordings), `legacy` (the Academic Edition scene, unchanged). `performance` is
  disabled in this release (D-050).
- **Enhanced terminal** built from an own kit of 15 Blender modules (Y-trees, roof bays, facades, check-in islands, desks,
  gantries, floor) placed from the floor plan and the check-in configuration, 0.8 MB of meshopt-compressed glTF verified by
  SHA-256 before drawing (G.1–G.4, D-041, D-043).
- **Lighting and materials** on top of the v1.0 light rig: generated hall environment, floor occlusion from the plan, contact
  shadows of the actors, actor shadows in Cinematic, physical glass, abstract exterior (G.3).
- **Compañero industrial finish** on the v1.0 geometry: K6 materials, seams, mast collar, bumper, rear grille (G.5, G.6;
  D-051).
- **Graphics identity of every session** (P-4, D-049): `session@0.3` records the profile selected and effective, its
  version, the SHA-256 of every Enhanced file loaded, the render conditions and every fallback with its moment; CSV
  `graphics_*` columns; researcher coherence check; Replay renders the recorded profile and declares its fidelity.
- Tools: `tools/enhanced/build-assets.ts` (reproducible kit build), `capture-pilot.ts`, `capture-mission.ts`,
  `hri-invariance.ts`, `counters.ts`.

### Changed (Enhanced profiles only; `legacy` keeps v1.0)
- Perceptual changes, each recorded in [docs/enhanced/PERCEPTUAL_CHANGES.md](docs/enhanced/PERCEPTUAL_CHANGES.md):
  block-sign faces visible (T4-OBS-3) with corrected typography, DPR caps, actor shadows, arrival arc in front of the robot
  (OBS-2), Compañero finish.
- Fixed only in the Enhanced scene (D-044): Y-tree arms clipped at the ends (T4-OBS-1), facade tops follow the roof
  (T4-OBS-2), avatar on the floor (T4-OBS-4), mast collar (OBS-1).

### Data
- Exported sessions move from `session@0.2` to `session@0.3` (additive: `meta.graphics`, `meta.conditions.graphics`, three
  `system.graphics_*` events, four CSV columns). Files 0.1 and 0.2 stay readable: graphics `unknown` in the CSV, the v1.0
  scene in Replay ([docs/DATA_DICTIONARY.md](docs/DATA_DICTIONARY.md) §1.10, §3).

## Academic Edition v1.0 — `academic-edition-v1.0` (`ef7134b`), development closed at `final-2026-12-11` (`7976663`)

The simulator, documentation and validation of the course «Robótica de Servicio»: phase reports in
[docs/phases/](docs/phases/), release [academic-edition-v1.0](https://github.com/fabriirguez/Airport-HRI-Lab/releases/tag/academic-edition-v1.0)
with the demonstration video.
