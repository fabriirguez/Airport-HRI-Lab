# Enhanced Edition · Phase G.5 report — Compañero Enhanced

Date: 2026-12-18 · Branch `enhanced/g5-companero` (stacked on G.4, PR #29) · Plan: [MASTER_PLAN.md](../enhanced/MASTER_PLAN.md) §4.5, §7.3, §10 (G.5) · Validation: accelerated strategy (2026-12-17)

## What changed
| Item | Result |
|---|---|
| **Industrial finish** (`src/scene/enhanced/companion.ts`) | panel seams on the shell, mast collar where the pole meets the shell (**OBS-1**), rubber bumper around the plinth, rear ventilation grille — one extra mesh (one draw call), dark satin; the K6 materials (clear-coated shell and bezel, satin plinth, anodised pole) stay |
| **OBS-2** | the arrival arc is in front of the robot (perceptual change PC-G5-1, P-8) |
| Unchanged | geometry, dimensions and every signal part and material of the v1.0 robot (band, grip, screens, label, pennant, arc material); the robot never receives shadows |
| Not done | a refined shell modelled in Blender (the v1.0 code-built shell is kept, finished as above): left for a later decision |

## Checks (short)
| Check | Result |
|---|---|
| §7.3 invariants (unit, `tests/unit/enhanced/companion.test.ts`) | every detail vertex inside the 0.275 m footprint and below 1.95 m; signal parts at the same positions with the same material objects; one extra mesh; envelope without the arc unchanged (± 3 mm); arc mirrored to the front, restored on removal |
| Unit · typecheck | **294/294** · OK |
| E2E Enhanced | G.2 + G.4 specs **5/5** (mission in context with the robot, release, researcher within M-7, whole terminal) |
| HRI invariance, Balanced (`docs/enhanced/g5/hri-invariance-balanced.json`) | 42 signal measurements, **ΔE2000 ≤ 0.05**, every contrast and state-separation criterion met (robot/background 1.39 ≥ `legacy` 1.29); intended changes: the arc (PC-G5-1) and the block sign (PC-G3-1) |
| Not repeated | full suite and protocol (G.6); silhouette comparison with ROB-001 (G.6) |

## Captures
![Compañero, three-quarter front, Balanced](../enhanced/g5/pilot-R-1-balanced.jpg)
![Compañero, three-quarter rear, Balanced](../enhanced/g5/pilot-R-2-balanced.jpg)
