# Enhanced Edition · Phase G.4 report — Whole terminal

Date: 2026-12-17 · Branch `enhanced/g4-full-terminal` (stacked on G.3, PR #28) · Plan: [MASTER_PLAN.md](../enhanced/MASTER_PLAN.md) §10 (G.4) · Validation: accelerated strategy (2026-12-17); exhaustive validation in G.6

## Try it
`/?scenario=facturacion&gfx=balanced` (or `cinematic`, `performance`), `/?view=researcher&gfx=balanced`, `/?view=replay&gfx=balanced`, `/?view=inspect&gfx=balanced`; development view of the whole terminal: `/?view=enhanced-pilot&scope=terminal&tier=balanced&station=G-4`.

## What changed
| Item | Result |
|---|---|
| **Whole terminal** | the Enhanced profiles draw the whole sector with the proper modules: 9 roof bays, 5 trees, 4 islands with 160 desks and 8 gantries, 5 facades, the whole floor (14 modules, 15 GLBs in the kit, all built and checked by the pipeline; G.1 base byte-identical). The G.2 section stays available as `?enhanced=pilot`, the cost proxy as `?enhanced=sector` |
| **New modules** | `ytree_upper_py1`, `ytree_upper_py5` (their own phase of the wave; **T4-OBS-1**: the arm that would leave the sector is removed), `facade_s1`, `facade_s4`, `facade_s5` (**T4-OBS-2**: trimmed to the roof), `floor_terminal` (144 × 56.8 m) |
| **All views** | passenger, researcher (CS-7), replay and inspection draw the Enhanced scene with an Enhanced profile (same-line changes; the operator has no 3D scene) |
| **Exterior** | abstract sky gradient and neutral ground beyond the facade (category F: no buildings, aircraft or branding) |
| **T4-OBS-4** | the passenger avatar stands on the floor (was 0.08 m above; not seen by the participant) |
| LOD | not implemented: the whole terminal stays within Balanced and Cinematic without it (see below) |

## Checks (short)
| Check | Result |
|---|---|
| Typecheck · unit | OK · **292/292** |
| E2E Enhanced (G.1, G.2, G.4 specs) | **8/8**; G.4: Balanced in context, 14 modules verified, researcher **43** calls at rest (≤ 60), offline |
| Pipeline | 15 modules, glTF-Validator 0 errors / 0 warnings, kit checks by category, privacy check of every `.blend` |
| Renderer counters, check-in escort, both windows (`docs/enhanced/g4/short-counters.json`; headless Chrome, no timings) | Balanced: calls 42 / 46, programs 24, triangles 184 k, textures 126 MB, geometry 12 MB, heap 57 MB — **within the Balanced budgets** (researcher 46 of 60: margin 23 %); Cinematic: calls 53 / 46, programs 30, triangles 189 k — within its budgets |
| **Budget findings (open, G.6)** | **Performance** exceeds three budgets: programs 24 > 20, triangles 184 k > 150 k, textures 126 MB > 48 MB (`legacy` itself: 83 MB with this estimator). Options for decision: Performance = v1.0 geometry with Enhanced materials (§5.2), LOD for the roof bays, and/or recalibrating the texture estimator/budget. Budgets not changed |
| HRI invariance | the robot and its signal materials are unchanged since G.3 (measured there, ΔE ≤ 0.5; the environment change of G.3 touches no signal material); not repeated — full suite in G.6 |
| Not repeated | full E2E suite, benchmark protocol, scene-ready cold/warm (G.6) |

## Captures
`docs/enhanced/g4/`: whole terminal `pilot-G-3-*`, `pilot-G-4-*`, stations `pilot-CS-1-*`, `pilot-CS-6-*`, `pilot-G-1-*` (legacy and Balanced), mission in context `mission-*-balanced.jpg`.

![The whole terminal towards the facade, Balanced](../enhanced/g4/pilot-G-4-balanced.jpg)
![Along the terminal from the west, Balanced](../enhanced/g4/pilot-G-3-balanced.jpg)
