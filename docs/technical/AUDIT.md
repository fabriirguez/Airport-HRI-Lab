# Baseline technical audit

Date: 2026-12-12 · Phase A of the engineering documentation · Audited version: tag `final-2026-12-11`, commit `79766630b437dded764d1add1495de146f78c172`.

This document records the diagnosis approved by Fabricio before the engineering documentation began, **checked again against the actual code and data**. The check is performed by `tools/docs/audit/verify-audit.ts`, which builds the robot and the floor plan with the simulator's own functions (without modifying them). Result: **28 checks, 0 discrepancies** with what was stated. There is one clarification that corrects the diagnosis (§4, N-4). Full data: [`validation/audit-verification.json`](validation/audit-verification.json).

## 1. Starting version and invariants

- The tag `final-2026-12-11` points to `7976663` and does not move.
- The branch `docs/presentacion-ingenieria` starts exactly from that commit.
- Throughout the phase, `git diff final-2026-12-11 --` over `src/`, `tests/`, `floorplans/`, `package.json`, `package-lock.json` and the build and test configuration files must be empty. `tools/docs/lib/invariants.ts` checks this on every generation.
- `assets/reference-private/` (third-party material) remains outside Git.

## 2. Existing documentation

| Area | Starting status |
|---|---|
| Decisions, sources, specification | `DECISIONS.md` (D-001 to D-034), `SOURCE_REGISTER.md`, `ROBOT_SPECIFICATION.md`, `PROJECT_SCOPE.md` |
| Methodology | `docs/TRACEABILITY.md` (C01–C10, R1–R15), `docs/ROADMAP.md`, `docs/LIMITATIONS.md`, `docs/academic/*` |
| Data | `docs/DATA_DICTIONARY.md` (checked by a test), `docs/samples/c09`, `docs/samples/c10` |
| States | `docs/STATE_CATALOGUE.md` (32 states, generated and checked by a test) |
| Reports | `docs/phases/PHASE_*` (blocks 1–10 and performance rehearsals) |
| Figures | 123 PNG screenshots in `docs/screenshots/` (33 MB). The floor plan figures (`docs/floorplans/`) are our own drawings: none of them embeds third-party images |
| Results | 19 files in `bench/results/`. The citable ones at closure are `2026-12-11-defense-rehearsal-m2-b10-final-{ab,checkin}.json` |

**What is missing or outdated:**
- The README has 55 lines, with no images or diagrams. Its «Estado» ("Status") section was left at block 3, gives 246 tests instead of 252 and does not mention the final tag.
- There is no Mermaid block in the repository. *Corrected in phase D: 13 diagrams in `docs/ARCHITECTURE.md`.*
- `docs/ARCHITECTURE.md` is v0.1 from phase 0 and cites folders that do not exist. *Corrected in phase D: v1.0 with 13 verified diagrams; v0.1 is preserved in `docs/technical/history/`.*
- `ROBOT_SPECIFICATION.md` §5 (lines 73 and 76) states a 0.35 m footprint and old states. The code uses 0.275 m and other states (see §5). *Corrected in phase D: the initial text is preserved in §5.1 and §5.2 describes the effective implementation.*
- There is no LICENSE or CITATION.
- The PNGs in `docs/floorplans/` were generated outside the repository without recording the step. *Phase D: it has been measured that each PNG matches its SVG (`docs/technical/validation/floorplan-previews.json`), without regenerating them.*
- D-001 to D-012 are still "proposed". D-015 is listed as "open" in `DECISIONS.md` and "applied" in `assets/MANIFEST.md`. `docs/TRACEABILITY.md` has two sections numbered "4" *(renumbered in phase D; the statuses in `DECISIONS.md` are proposed to Work)*.

These corrections belong to phases D and E. Status changes in `DECISIONS.md` are proposed to Work; they are not applied without review.

## 3. T4 scenario: geometric sources and permissions

| File | Verified content | Nature |
|---|---|---|
| `floorplans/t4-p2-checkin.svg` | Sole geometric source (D-013). Semantic SVG; 1 unit = 1 m | Own |
| `src/data/floorplans/t4-p2-checkin.json` | 144 × 80 m, 0.25 m cell, **32 elements**: 5 bands, 5 pillars, 3 counter markers, 1 outline, 5 glass elements, 4 islands, 2 points of interest, 1 exit, 3 wait zones, 3 walls. `floorplanHash` `1c6707e1db…` reproduced as the SHA-256 of the JSON body | Own |
| `src/data/checkin/t4-p2.checkin.json` + `src/sim/world/checkin.ts` | 160 counters (1.8 m pitch), blocks 796–799 and 840–843, fictitious flights ZM2041, ZM2043 and ZK1187, 10 m board at a height of 2.5 m, 3 kiosks | Own; didactic decision (D-028) |
| `src/scene/Terminal.tsx`, `Checkin.tsx`, `textures.ts` | Heights and 3D pieces. Roof `13 + 1.4·cos(2π(x − 6)/18)` m; Y-shaped trees; islands; signs; glass; lights | Simulation assumptions (D-018, D-029) |
| `docs/floorplans/comparison/t12-p14-measurements.json`, `t4-p2-scale.json` | Own pixel readings and estimated scale | Own |

**External references and permissions:**
- **T-12** (Aena / Exterior Plus, p. 14) is the reference for the plan layout. **It is not reproduced**: Aena's legal notice (T-11) forbids it without written authorization.
- **T-14** (350 × 57 m, 174 counters) and **T-13** (9 × 18 m grid) are cited as data.
- **T-15** remains inaccessible.
- **T-02, T-19, T-21 and T-05** contribute only architectural language, without dimensions.

The existing comparison (`docs/floorplans/comparison/t4-p2-comparison.*`) was made against floor plan v1 and has to be redone against v2 (phase C). The 3D heights are assumptions: the elevations and sections will be exact with respect to the model, not to the real terminal.

## 4. Navigation (correction of the diagnosis)

- **Robot grid:** 576 × 320 cells of 0.25 m.
- **Inflation:** 0.6018 m = 0.275 (footprint) + 0.15 (clearance) + 0.1768 (half the cell diagonal).
- **Passenger grid:** 0.25 m footprint without clearance.

**N-4 corrects the diagnosis.** The diagnosis presented the map with furniture as an additional analysis. It is not: `src/sim/mission/mission.ts` (line 196) builds the grids with `planWithFurniture` when the scenario declares `checkinId`. Therefore:
- the **A/B mission** (default) navigates **without** furniture: 94,308 blocked cells;
- the **check-in scenario** navigates **with** the 7 pieces of furniture (queue belts and kiosks): 94,644 blocked cells.

Both grids are implemented and will be documented as such in phase C.

## 5. Robot Compañero

- **Construction:** `buildConceptB()` (`src/scene/robot/concepts/conceptB.ts`) is a pure function that returns a `THREE.Group`.
- **12 verified meshes:**
  - at the root: `plinth`, `body`, `band`, `helpGrip`, `helpLabel`, `rearDisplay`, `pole` and `arrivalArc`;
  - in the panel group, which has no name: `bezel` and `frontScreen`;
  - in the `flag` group: `flagBack` and `flagFront`.
- **Effective envelope** with all pieces visible: x ±0.240 m, y 0 to 1.950 m, z −0.210 to +0.240 m, that is, **480 × 450 × 1950 mm**. With the arrival arc (on the floor, only while waiting and on arrival): x ±0.499 m, z down to −0.560 m. The final dimensions, piece by piece, are phase B work.
- **States:**
  - visual: `MISSION_LOOKS` = idle, help, guiding, paused, follow_wait, blocked, waiting, arrived, plus the oral variant of C09;
  - mission: `ROBOT_STATES` = idle, interact, guide, paused, arrived, waiting_passenger, blocked;
  - panel screens: `KIOSK_SCREENS` = welcome, choose, confirm, guiding, paused, arrived, follow_wait, wizard_reply.
- **Kinematics** (`robotController.ts`, `mission.ts`): 1.0 m/s, 0.5 m/s² (braking at double; *corrected in D6: on arrival it brakes at 0.5 m/s²; the double, 1.0 m/s², is only the cap on speed reduction, which is reached when stopping or in a sharp turn*), π/2 rad/s, arrival tolerance 0.2 m, panel range 4 m center to center. Following: 6 m / 2 s and 3 m / 1 s. Collisions: 0.3 m margin and release at 0.2 m.
- **Not modeled:** no sensor (lidar, camera, microphone, ultrasound), nor wheels, motors, battery, chassis or internal structure. Distances are computed between centers (oracle). The C09 voice is simulated by a human operator. The 3D screens display information; what can be pressed is the HTML panel.

**Verified technical observations** (documented without correction; the delivered version does not change):

| ID | Observation | Measurement |
|---|---|---|
| OBS-1 | Gap between the mast and the shell | The body ends at y = 1.220 m and the mast starts at y = 1.240 m. The actual gap over the rounded corner is measured by raycast in phase B |
| OBS-2 | The arrival arc lies **behind** the robot | z from −0.560 to −0.204 m; the code and the documentation say "in front" |
| OBS-3 | The front panel is vertical | Rotation (0, 0, 0); the comment on line 40 says «slightly tilted» |

## 6. Provisional robot and evolution

| Version | Source | Use |
|---|---|---|
| Phase 0 prototype | `tools/robot-proto/` (pure geometry in Node; GLB already in the repository) | Evolution |
| Provisional robot | `git show 8a91a40:src/scene/robot/buildRobot.ts` and `8a91a40:src/data/robot/robot-params.json` (0.55 × 1.40 × 0.55 m) | Cases of the academic report |
| Concept A «Faro» | `src/scene/robot/concepts/conceptA.ts` (record only) | Evolution |
| Concept B «Compañero» | `src/scene/robot/concepts/conceptB.ts` | Final version |

## 7. Export options (summary; details in [TOOLS.md](TOOLS.md))

- **GLB:** `GLTFExporter` (three 0.187) in Node for the geometry and in the browser for the canvas textures.
- **Drawings:** in-house hidden-line removal on the actual meshes.
- **A3 PDF:** Chrome's print engine. Verified printed scale: the TPL-000 calibration square measures **100.03 mm**.
- **Blender 5.3.1:** external tool, for the `.blend` files and the Cycles renders.
- **Diagrams:** Mermaid.

## 8. Verification table

| ID | Claim in the diagnosis | Verified | Source |
|---|---|---|---|
| V-1 | The tag final-2026-12-11 points to 7976663 | yes | `git` |
| V-inv | The tag has not moved | yes | `git` |
| V-inv | `git diff final-2026-12-11` empty in src, tests, package.json, package-lock.json, configuration and floorplans | yes | `git` |
| V-inv | `assets/reference-private` has no versioned files | yes | `git` |
| T-1 | Floor plan 144 × 80 m, 0.25 m cell, 1 SVG unit = 1 m | yes | `src/data/floorplans/t4-p2-checkin.json` |
| T-2 | The floor plan has 32 elements | yes | `src/data/floorplans/t4-p2-checkin.json` |
| T-3 | floorplanHash 1c6707e1db… (D-022), reproducible as the SHA-256 of the JSON body | yes | `src/data/floorplans/t4-p2-checkin.json` · `tools/floorplan/compile.ts` |
| T-4 | Islands I1–I4 of 14 × 36.5 m | yes | `src/data/floorplans/t4-p2-checkin.json` |
| T-5 | Five pillars r 0.6 m at y = 29, 36 m pitch | yes | `src/data/floorplans/t4-p2-checkin.json` |
| T-6 | START-1 at (44, 54), r 1 | yes | `src/data/floorplans/t4-p2-checkin.json` |
| T-7 | Wait zones r 1.5 m, dwell 3 s | yes | `src/data/floorplans/t4-p2-checkin.json` |
| N-1 | Robot grid of 576 × 320 cells of 0.25 m | yes | `src/sim/nav/grid.ts` |
| N-2 | Inflation ≈ 0.602 m = 0.275 + 0.15 + ½ cell diagonal | yes | `src/sim/nav/grid.ts` (buildGrid) |
| N-3 | Robot navigation 0.275 / 0.15 m and passenger navigation 0.25 / 0 | yes | `src/sim/nav/grid.ts` · `src/sim/mission/mission.ts` |
| N-4 | A/B navigates without furniture; check-in navigates with queue belts and kiosks (both grids are the ones the simulator uses) | yes | `src/sim/mission/mission.ts` L196 |
| C-1 | 160 numbered counters, 1.8 m pitch | yes | `src/data/checkin/t4-p2.checkin.json` |
| C-2 | Blocks 796–799 and 840–843 | yes | `src/data/checkin/t4-p2.checkin.json` |
| C-3 | Fictitious flights ZM2041, ZM2043 and ZK1187; 10 m board; kiosks | yes | `src/data/checkin/t4-p2.checkin.json` |
| S-1 | Roof 13 ± 1.4 m, 18 m period (assumptions) | yes | `src/scene/Terminal.tsx` L16 |
| R-1 | Compañero has 12 meshes | yes | `src/scene/robot/concepts/conceptB.ts` |
| R-2 | Effective envelope without the arc: width 0.48 m, height 1.95 m | yes | `src/scene/robot/concepts/conceptB.ts` |
| R-3 | Visual states (MISSION_LOOKS), mission states (ROBOT_STATES) and screens (KIOSK_SCREENS) | yes | `src/scene/robot/concepts/common.ts` · `src/sim/mission/mission.ts` |
| R-4 | Kinematics 1.0 m/s, 0.5 m/s², π/2 rad/s, tolerance 0.2 m; panel range 4 m | yes | `src/sim/robot/robotController.ts` · `src/sim/mission/mission.ts` |
| R-5 | The body ends at 1.22 m and the mast starts at 1.24 m | yes | `src/scene/robot/concepts/conceptB.ts` |
| R-6 | The arrival arc lies behind the robot (z < 0) | yes | `src/scene/robot/concepts/conceptB.ts` |
| R-7 | The front panel has no rotation (the comment says «slightly tilted») | yes | `src/scene/robot/concepts/conceptB.ts` |
| D-1 | `ROBOT_SPECIFICATION.md` §5 outdated (0.35 m; states approach, patrol, return) | yes | `ROBOT_SPECIFICATION.md` |
| D-2 | Documentation status: 123 screenshots, 19 performance results, 55-line README, 0 Mermaid blocks, no LICENSE or CITATION | yes | `docs/`, `bench/`, root |
