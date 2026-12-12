# Airport HRI Lab: summary of the final version for Claude Desktop

Date: 11 December 2026. Prepared by Claude Code, which develops the simulator. It is the handover to the academic research team (Claude Desktop) at the close of block 10. Everything it states is in the repository; nothing refers to the real Incheon robot except what `SOURCE_REGISTER.md` records.

## 1. What it is and what it is not
- A 3D web simulator (React, TypeScript, Three.js) of a passenger who asks a service robot to escort them to a check-in counter, in a didactic section of T4 at Madrid-Barajas (hypothetical scenario). An academic instrument for the usability techniques of the academic report, not a video game or a demo.
- The robot is an **original design** («Compañero», D-024, D-025). The 2026 Incheon robot is the functional reference; its shape is not reproduced and it is not given a commercial name.
- No network, no servers, no speech recognition and no language models. The voice, when it exists (C09), is simulated by a human operator, and this is declared.

## 2. Versions
| Commit | What it is | `appVersion` |
|---|---|---|
| `8a91a40` (2026-12-02) | **Academic reference**: drawing v2, A/B mission with fixed guiding, provisional robot | `0.2.2-b2` |
| `322beee` / `9a9b1ec` | Rehearsal of the defense of 2026-12-03 | `0.2.3-rehearsal.1` / `0.2.2-b2` |
| Final version (block 10) | Everything described here | `0.4.0-b9` |

The `appVersion` label is readable but **does not identify the code**: each exported session carries the exact commit of the build (`meta.build.commit`), whether the tree was clean, and the hashes of its configuration (`meta.config`). To cite a version in the academic report, cite the commit.

## 3. Available functions (final version)
| Function | How it is opened | Case / requirement |
|---|---|---|
| A/B mission (defense): the passenger asks for counter A or B and follows the robot; success by correct requested destination and 3 s in its zone (D-019) | `/` | C02, C06; R1, R3–R5 |
| Realistic check-in: fictitious boarding pass, flight board, numbered islands, the robot guides to the queue of the flight's block (D-028) | `/?scenario=facturacion` | C06 |
| Researcher view: status, positions, events, help, abandonment, restart, JSON and CSV export | `/?view=researcher` in another window | R3–R5, R9 |
| Optional conditions: adaptive following (the robot waits if the passenger falls behind) and collisions (D-031) | `&following=adaptive`, `&collisions=on` | R2, R14 |
| Build and configuration identity in each export; data dictionary (D-030) | automatic | R7, R5 |
| Full keyboard walkthrough, shortcuts that can be disabled, scoped accessibility review (D-032) | automatic; `&shortcuts=off` | C03 |
| Catalogue of 32 states and inspection mode (D-032) | `/?view=inspect`, `&state=ST-07` | C01, R10 |
| Wizard of Oz (C09): operator view in another window, closed script, mixed interaction (oral request, written response), separate operator record (D-033) | `/?mode=wizard` + `/?view=operator` | C09; R6, R12 |
| Session player: loads an exported JSON, plays, pauses, jumps to an instant; fidelity declared per data item (D-034) | `/?view=replay` | C10; R8 |
| Two-minute performance rehearsal and offline tests | `tools/bench/defense-rehearsal.ts`, `tests/e2e/offline.spec.ts` | F1-14, R11, R15 |

## 4. Changes with respect to `8a91a40`
1. **Robot B «Compañero»** integrated into the mission, with three screens (front, rear and flag) and per-state appearances (block 4).
2. **Realistic check-in**, static grouping of the scene for the draw-call budget, and visual pilot of T4 (block 5).
3. **Build and configuration identity**, CSV and data dictionary; poses with their attempt (block 6).
4. **Adaptive following and collisions** as optional conditions; by default, fixed guiding and no collisions, as in the reference (block 7).
5. **Keyboard and accessibility**: managed focus, initial modal dialog, shortcuts that can be disabled, corrected contrast; state catalogue and inspection mode (block 8). **New protocol rule:** walking is not possible before «Empezar» ("Start"); in `8a91a40` it was.
6. **Wizard of Oz (C09)** with operator, script `c09-v2`, on-screen presentation confirmation separate from the operator's decision, provenance of the participant's errors, and approved final explanation (block 9).
7. **Session player** and scoped visual finish (block 10).

The default A/B mission **keeps the success rules** of the reference (correct requested destination and 3 s in its zone, D-019) and its default conditions (fixed guiding, no collisions, screen control). **It is not identical to `8a91a40`:** there are documented changes that affect what the participant sees and does: robot B with its screens (D-025), the initial card as a modal dialog that **prevents moving before «Empezar»** (D-032; in `8a91a40` one could walk behind the card and the attempt could start from another position), the managed focus and the shortcuts that can be disabled, the revised panel and robot texts, the new parameters in `params` (which change the configuration hashes, D-031) and the visual finish. The data of `8a91a40` and those of the final version are each interpreted with their own rules.

## 5. Data it produces
- **JSON** `airport-hri-lab/session@0.2`: `meta` (session, conditions, build, configuration), `params`, `attempts`, `events` (with actor `participant`, `robot`, `moderator`, `operator` or `system`), `poses` at 5 Hz and `exportedAt`.
- **CSV**: events, poses, attempts and, in C09, turns. Each row carries the session identity and the origin of the data.
- **Mandatory separation**: internal simulation metrics and participant data are never mixed without an origin column. Sessions from automated tests are flagged (`meta.automatedTest`).
- Dictionary: `docs/DATA_DICTIONARY.md`. Sample sessions: `docs/samples/c09/` and `docs/samples/c10/` (generated by automated tests).

## 6. What the academic report must not claim
- That the simulator recognizes speech or uses artificial intelligence: it does not.
- That the simulated robot is the Incheon robot or reproduces its dimensions: it is an original design; the documented facts about the real robot are in `ROBOT_SPECIFICATION.md` with their sources.
- That T4 is reconstructed with measurements: it is a procedural didactic section with estimated dimensions (D-018, D-029).
- WCAG conformance: the review is scoped and VoiceOver is still pending a manual check.
- That the C09 latencies are speech times: the turn marks are manual.

## 7. Where to look
| Document | Content |
|---|---|
| `README.md` | Startup, views and URL parameters |
| `DECISIONS.md` | Decisions D-001 to D-034 with status |
| `docs/LIMITATIONS.md` | Single list of limitations and pending items |
| `docs/ROADMAP.md` and `docs/TRACEABILITY.md` | Status of each criterion and requirement at closure |
| `docs/phases/PHASE_*_REPORT.md` | Report of each block with tests and reviews |
| `docs/STATE_CATALOGUE.md` | State catalogue generated from the code |
| `docs/screenshots/` | Screenshots by block and by mode; `visual-before/` and `visual-after/` for the visual finish |
