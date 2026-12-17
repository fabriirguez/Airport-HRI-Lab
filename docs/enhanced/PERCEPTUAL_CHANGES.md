# Enhanced Edition · register of perceptual changes

Required by D-044 (P-8) and EG-12 of the [Master Plan](MASTER_PLAN.md) (§7.4). Every change that may alter how a
participant perceives a robot or wayfinding signal (rows H-1 … H-13 of §7.4) gets an entry **before** it is accepted:
what changes, in which profiles, before/after captures at the fixed stations (§13.5) under matched conditions (§14.4), the
measurements of §14.3, the decision that approved it, and the note that sessions recorded before and after belong to
different visual conditions. `legacy` never changes: it is the Academic Edition scene.

| Entry | H-row | Change | Profiles | Evidence | Decision | Phase |
|---|---|---|---|---|---|---|
| — | — | **None in G.1.** The default profile is `legacy` (the Academic Edition scene, unchanged); `performance`, `balanced` and `cinematic` are declared skeletons that still render the legacy scene; the Hello Module is a development view outside every mission | — | `docs/phases/ENHANCED_G1_REPORT.md` | — | G.1 |
| PC-G2-1 | H-6 | **Compañero finish (K6):** shell, plinth, bezel and pole get Enhanced materials (shell: v1.0 base with a clear coat lit by the direct lights only; plinth satin, bezel clear-coated, pole anodised, these three with the own environment). Geometry, dimensions and every signal material (band, grip, screens, label, pennant, arc) unchanged | pilot only (`?view=enhanced-pilot`, `?enhanced=pilot`: development) | `docs/enhanced/g2/hri-invariance.json` (CS-3, CS-4, six looks, matched 1600 × 1000 @ DPR 1, noise floor ΔE 0): every signal ΔE2000 ≤ 0.57 and luminance within ± 3 %; band/shell contrast ≥ `legacy` − 5 % in every look after calibrating the shell (the first, glossier shell failed it at the rear in `idle` and `paused`); captures `pilot-CS-3-*`, `pilot-CS-4-*`, `mission-*` | **proposed — pending approval** (GN-2 review) | G.2 |
| PC-G2-2 | H-9 | **Environment around the robot and the signs in the pilot section:** roof, PY-2, facades, island I2 with desks and gantries, stone floor (K1–K5). Signs, number strips, board, wait-zone marks and the HTML are the v1.0 ones | pilot only (development) | `hri-invariance.json`: robot shell vs background at CS-4 1.45 against `legacy` 1.29 (higher); board, block sign and number strip at CS-1/CS-2 ΔE2000 ≤ 0.57; captures CS-1…CS-6, G-1, G-2, CS-7 (`mission-researcher-*`) | **proposed — pending approval** (GN-2/GN-5 review) | G.2 |
