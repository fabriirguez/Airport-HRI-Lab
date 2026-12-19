# Enhanced Edition · Phase G.3 report — Lighting and materials

Date: 2026-12-17 · Branch `enhanced/g3-lighting-materials` (from the integration branch at `6fe1b19`) · Plan: [MASTER_PLAN.md](../enhanced/MASTER_PLAN.md) §5.2–5.6, §10 · Validation: **accelerated strategy** approved by Fabricio on 2026-12-17 (typecheck, related unit tests, short functional checks, invariance of the affected signals, short benchmark; exhaustive validation in G.6)

## Try it
`npx vite build && npx vite preview --port 4173 --host 127.0.0.1`, then `/?scenario=facturacion&gfx=balanced` (or `performance`, `cinematic`); `/?view=researcher&gfx=balanced`; `/?view=enhanced-pilot&tier=balanced` (development view, stations and Legacy/Enhanced). Without `gfx`, the Academic Edition (`legacy`), unchanged.

## What changed
| Item | Result |
|---|---|
| **Profiles** | `performance`, `balanced`, `cinematic` now draw the Enhanced scene (the G.2 section; the whole terminal in G.4) as **development profiles**: a notice says they are not for study sessions, because the profile is not yet recorded in the exported data (P-4, §5.10) — that recording is a **blocking item of G.6**. DPR caps 1 / 1.5 / 2 (PC-G3-2, H-13). `legacy` stays the default and the reference |
| **Lighting** | the v1.0 light rig is kept (the robot's lit signals are calibrated against it); added: a richer environment of the hall generated in code (Balanced, Cinematic) for the reflections; floor occlusion generated from the plan (islands, trees, kiosks, info desk); contact shadows under the robot and the avatar; Cinematic: real-time shadow of the actors only. The architecture never casts (a first version with hall-wide shadows of the low v1.0 key light drew 38 m stripes across the floor, against the art direction of §4.3 — removed) |
| **Materials** | glass (Balanced, Cinematic): physical material reflecting the hall, light blue-green tint; floor, metal and stone reflect the generated hall environment |
| **T4-OBS-3** | block-sign faces moved out of their frame: «A · Mostradores 796–799» readable from the aisle (PC-G3-1, H-8, P-8) |
| **Tone mapping** | unchanged (ACES Filmic, fixed exposure, as v1.0): no H-1 change |

## Checks (short, per the accelerated strategy)
| Check | Result |
|---|---|
| Typecheck · unit | OK · **289/289** (a first run under a system load of 33 on battery failed 9 academic tests by timeouts; re-run at lower load: all pass) |
| E2E Enhanced (G.1 + G.2 specs) | **7/7** (profile selection and notice, release, mission in context, researcher ≤ 60 calls, sector proxy) |
| HRI invariance (§14.3) Balanced and Cinematic | 45 signal measurements each, robot signals **ΔE2000 ≤ 0.5**, every contrast and state-separation criterion met, noise floor 0; one **intended** change (block sign, PC-G3-1) — `docs/enhanced/g3/hri-invariance-{balanced,cinematic}.json` |
| Release | development view legacy ↔ pilot: back to 91 geometries / 21 textures |
| Short benchmark (`docs/enhanced/g3/short-bench.json`; 10 s of the check-in escort, both windows, **battery**, load 3.7–4.3; not the §8.3 protocol) | passenger / researcher max calls: legacy 44 / 49 · Performance 53 / 55 · Balanced 53 / 55 · Cinematic 64 / 55 (budgets 60 · 150 · 300 / 60); triangles ≤ 77 k; **programs** legacy 11 · Performance **26** · Balanced **26** · Cinematic **33** (budgets **20** · 30 · 45); textures (estimate) legacy 83 MB · Enhanced 126 MB (budgets **48** · 192 · 384). GPU times of this session are not reliable (legacy itself 8.3 ms p95 against 2.2 ms under the protocol) |
| **Budget findings (open, for G.6)** | **Performance does not meet its budgets**: programs 26 > 20 and textures 126 MB > 48 MB; with this estimator `legacy` itself measures 83 MB, so the 48 MB budget cannot be met even by v1.0 — a decision is needed (Performance = v1.0 geometry with Enhanced materials, as §5.2 allowed, and/or recalibration by decision). Budgets are not changed here |
| Fixed during G.3 | a first Balanced/Cinematic build reached 41 / 52 programs (an environment captured from the scene compiles a second variant of every material; enabling shadows after the first frame recompiles all): replaced by a richer generated environment and a shadow map created with the canvas |
| Not repeated | full E2E suite and the full benchmark protocol (G.6) |

## Captures
In context, check-in mission (`tools/enhanced/capture-mission.ts`): `docs/enhanced/g3/mission-*-{balanced,cinematic}.jpg`; stations: `docs/enhanced/g3/pilot-*-{legacy,balanced,cinematic}.jpg`.

![Balanced, general view of island I2](../enhanced/g3/pilot-G-2-balanced.jpg)
![Cinematic, chase camera with the robot's shadow](../enhanced/g3/pilot-CS-4-cinematic.jpg)
![Cinematic, the robot waiting at block 796–799](../enhanced/g3/mission-4-at-block-chase-cinematic.jpg)

## Observations
- The v1.0 block-sign texture, visible for the first time, overlaps two text lines (airline and island); the v1.0 code is not changed.
- Pending for G.6: P-4 recording of the profile in sessions (blocking before any study use), the full HRI suite across all states and profiles in CI, the full benchmark protocol.
