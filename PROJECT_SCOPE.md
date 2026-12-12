# PROJECT_SCOPE — Airport HRI Lab

Version: 0.2 (2026-12-01). Aligned with `docs/academic/Airport_HRI_Lab_Maestro_v1.md` (scenario and cases approved by Fabricio). Academic purpose: a prototype that accompanies the final project of the Service Robotics course (15 usability technique sheets and 10 cases applied to the guide robot); the defense demo focuses on C02, C06 and C04.

## 1. Purpose
Build a three-dimensional web environment that makes it possible to **simulate and measure** the interaction between passengers and an airport service robot, as an instrument for academic evaluation (usability, HRI, workload, trust). The simulator is an **instrument**, not an entertainment product: every function must be justified by its usefulness for an experimental protocol.

## 2. Reference system
New-generation autonomous guide and patrol robot of Incheon International Airport (deployed in May 2026, 19 units: 9 in T1 and 10 in T2). What is known and what is not known about it is in `ROBOT_SPECIFICATION.md`. Constraints:
- Do not use "AirStar" as the name of the 2026 model (AirStar is the 2018 guide robot, retired in 2025 according to the press; see S-05).
- Do not invent the manufacturer, sensors, dimensions or unpublished specifications. The simulated robot is a **representative archetype** with adjustable parameters, labeled as such in the interface and in the exported data.

## 3. Simulated environment
**Approved (D-014):** Madrid-Barajas T4, **P2 check-in area**, a single floor and a single main mission. A **representative and schematic** reconstruction, not a digital twin; a **hypothetical scenario** (the real robot operates at Incheon, not at Barajas) with a permanent notice «Prototipo académico · escenario hipotético T4-P2» ("Academic prototype · hypothetical scenario T4-P2"). At least two didactic counters `CK-A`/`CK-B`, an extensible destination catalog, a start zone and a visible landmark. Documented relative position (T-12, T-02) kept separate from didactic dimensions and locations (assumptions).

## 4. Operating modes
| Mode | User | Function | Data it generates |
|---|---|---|---|
| Passenger Mode | Participant | Multilingual interaction with the robot: destination selection, queries, following the guidance in 3D | `participant.*` (actions, task times, task errors) + `sim.*` (trajectories, events) |
| Researcher Mode | Researcher | Experiment configuration (conditions, tasks, language), Wizard of Oz (manual control of the robot's responses/state), logging of times, errors and tasks, CSV/JSON export | Session configuration, event log, exports |
| Control Room Mode | Researcher / demonstration | **Postponed** (Maestro §6: patrol and the control room are not needed for the defense). The minimap is kept as support for replay (C10). | — |

## 5. Technical objectives (summary)
1. Schematic 3D scene of T4 at real metric scale (1 unit = 1 m), navigable by grid and A*.
2. Archetype robot with a state machine (idle, approach, interact, guide, patrol, return) and deterministic locomotion.
3. Professional three-mode interface, multilingual (ES/EN at minimum; KO/ZH/JA as an optional extension, see D-009).
4. Event log with simulation clock and wall clock, exportable to CSV/JSON, with `sim.*` / `participant.*` separation.
5. Reproducibility: seeds, serializable session configuration, unit tests (Vitest) and E2E tests (Playwright).

## 6. Non-goals (at least until Phase 6)
- Backend, database, authentication, external services, ROS 2, a real LLM in the robot (responses are simulated by script or by WoZ).
- Exact architectural fidelity to T4, physically simulated large-scale crowds, full rigid-body physics.
- Real speech recognition (simulated with text input / buttons; voice is a future extension).
- Any synthetically generated "participant" result. The simulator never produces participant data; it only records it.

## 7. Deliverables per phase
See `docs/ROADMAP.md`. Each phase closes with a report in `docs/phases/`.

## 8. Risks identified in Phase 0
| Risk | Mitigation |
|---|---|
| Lack of public specifications of the robot | Parameterizable archetype; facts/assumptions table; review against official photographs by the research team |
| Lack of public scaled drawings of T4 | Metric schema derived from secondary sources + CRTM drawing; qualitative validation with photographs |
| Drift toward a "video game" | Every function tied to an experimental requirement in `docs/ROADMAP.md`; no scores or gamification |
| Confusion between simulation metrics and human data | Data schema with mandatory prefixes and a `source` column |
| Asset licenses | `assets/MANIFEST.md` mandatory; preference for in-house procedural geometry |
