# Phase 0 Report — Foundation

Date: 2026-12-01 · Status: **under review** (Phase 1 does not start until the review from the user and from ChatGPT is received).

## 1. Objectives and acceptance criteria
| ID | Criterion | Result | Evidence |
|---|---|---|---|
| F0-1 | Independent repository with the 5 root documents | Met | `git init -b main` in `~/Projects/Airport-HRI-Lab`; `CLAUDE.md`, `PROJECT_SCOPE.md`, `SOURCE_REGISTER.md`, `ROBOT_SPECIFICATION.md`, `DECISIONS.md` |
| F0-2 | Modular architecture and roadmap | Met | `docs/ARCHITECTURE.md`, `docs/ROADMAP.md` |
| F0-3 | Study of 3D models with licenses | Met | `docs/research/ASSETS_3D.md`, `assets/MANIFEST.md` |
| F0-4 | Visual references and public drawings of the T4 | Partial | `docs/research/T4_REFERENCES.md`; CRTM drawing rendered in `assets/reference/`; Aena does not publish drawings; 72 m dimension unverified (T-07) |
| F0-5 | Procedural vs Blender study with a prototype | Met (Blender not verified) | `docs/research/ROBOT_MODELING_STUDY.md`; `tools/robot-proto` generates `robot-proto.glb` and passes 3/3 tests; `tools/blender/robot_procedural.py` only compiled |
| F0-6 | Interface proposal | Met | `docs/design/UI_DESIGN_PROPOSAL.md` |
| F0-7 | Acceptance criteria and tests for all phases | Met | `docs/ROADMAP.md` (Phases 0–6) |
| F0-8 | Final report | Met | this document |

## 2. Decisions adopted (all in *proposed* status, see `DECISIONS.md`)
- D-001 independent repository and phase-based workflow · D-002 stack and versions (React 19, R3F 9, three 0.187, Vite 8, TS 7; to be confirmed in Phase 1) · D-003 no backend · **D-004 scenario: Floor 2 (check-in) of the T4, section ≈ 180 × 72 m, parameterized** · **D-005 robot as a parameterized archetype (0.55 × 1.40 × 0.55 m; 1.0 m/s), never a replica** · D-006 FSM `idle/approach/interact/guide/patrol/return/error` · D-007 scripted dialogue + Wizard of Oz, no LLM · **D-008 mandatory separation `sim.*` / `participant.*` / `researcher.*` with `t_sim` and `t_wall`** · D-009 ES/EN base languages · D-010 grid + in-house A* · D-011 procedural robot in code, Blender optional · D-012 docs in Spanish, code in English.

## 3. Resources located
**Reference system (Incheon 2026).** Verified in the press (S-02 Asia Business Daily 2026-05-18; S-03 Kyunghyang 2026-05-19): 31 robots (10 self check-in, **19 guide/patrol: 9 in T1 and 10 in T2**, 2 educational); guide/patrol robot with LLM, voice, 4 service languages (KO/EN/ZH/JA) and 6 interpretation languages (+FR/ES), escort to the destination, AR/AI photo, switch to patrol mode in emergencies with a relay to the control center; private 5G network and a control platform with a digital twin. **Not published:** manufacturer, model, dimensions, sensors, speed. The official airport.kr press release (S-01) **I have not located myself**: the press board uses encoded URLs and a search by title does not return it; I need ChatGPT to provide the exact URL and the names of the attached photos. AirStar (2018) was retired in 2025 according to S-05; it is not used as the name of the 2026 robot. Conflict recorded: Kyunghyang attributes AirStar's hardware to Pureun Technology + LG CNS, while 2017 press coverage attributed it to LG Electronics; it cannot be resolved without an official source.

**T4 Madrid-Barajas.** Aena only offers an interactive map (Mapbox), with no PDF (T-01). The CRTM zonal drawing (T-02, April 2020) gives the layout of the three floors (P0 arrivals, P1 boarding H/J/K, P2 departures) without dimensions; it is rendered in `assets/reference/crtm_t4_plano_zonal_2020-04.png`. Aena "Conexión de vuelos" (T-03) confirms the vertical organization. Counter ranges (T-04): 810–829, 850–859, 870–884, 900–904. Reliable architectural description in Dezeen/ArchDaily (T-05/T-06): three linear modules, light canyons, Y-shaped pillars with a blue→yellow→red gradient, bamboo ceiling. Hall width of 72 m only in a Structurae excerpt (403 on direct access).

**3D assets.** Kenney Furniture Kit (CC0, 140 assets), Quaternius (furniture and background figures, CC0 declared per pack), Poly Haven (CC0 props: sofas, chairs, plants, wet-floor sign). Sketchfab: mostly CC-BY, no useful airport guide robots. Conclusion: terminal and robot **procedural**; optional CC0 furniture from Phase 3.

**Candidate bibliography (pending verification by the team).** SPENCER/Schiphol (Joosse & Evers HRI'17; Triebel et al. FSR 2015), Godspeed (Bartneck 2009), RoSAS (Carpinella 2017), SUS (Brooke 1996), NASA-TLX (Hart & Staveland 1988), HRI Scale Database (GMU). The full texts have not been read; do not cite until DOI and pages are confirmed.

## 4. Repository structure
```
Airport-HRI-Lab/
  CLAUDE.md  PROJECT_SCOPE.md  SOURCE_REGISTER.md  ROBOT_SPECIFICATION.md  DECISIONS.md  README.md  .gitignore
  assets/MANIFEST.md  assets/reference/crtm_t4_plano_zonal_2020-04.png
  docs/ARCHITECTURE.md  docs/ROADMAP.md
  docs/phases/PHASE_0_REPORT.md
  docs/research/ASSETS_3D.md  T4_REFERENCES.md  ROBOT_MODELING_STUDY.md
  docs/design/UI_DESIGN_PROPOSAL.md
  docs/templates/PHASE_REPORT_TEMPLATE.md
  tools/robot-proto/   (package.json, robot-params.json, robot-geometry.mjs, build-robot.mjs, robot-geometry.test.mjs, robot-proto.glb)
  tools/blender/robot_procedural.py
```
There is **no** `src/` or root `package.json` yet: the Vite/React skeleton is created in Phase 1, as requested.

## 5. Tests and checks executed
| Check | Command | Result |
|---|---|---|
| Environment | `node -v`, `git --version`, `python3 --version`, `which blender` | Node 23.7.0, npm 11.4.2, git 2.39.5, Python 3.13.1, Codex CLI 0.157.1; **Blender not installed** |
| npm versions of the stack | `npm view <pkg> version` | react 19.3.1, vite 8.4.0, typescript 7.0.2, three 0.187.0, @react-three/fiber 9.8.2, drei 10.7.9, zustand 5.1.0, vitest 5.1.2, playwright 1.65.1 |
| Robot prototype | `npm run build` in `tools/robot-proto` | Valid GLB (header `glTF`), bbox 0.55 × 1.40 × 0.55 m, min Y = 0, 9 meshes, 3,068 triangles, 94,936 bytes |
| Prototype tests | `npm test` (Node test runner) | 3/3 OK after fixing two defects: bumper and marker outside the footprint (1st iteration) and a wrongly formulated test invariant (2nd) |
| Blender script | `python3 -m py_compile` + module import | Syntax OK, parameters loaded; **not run in Blender** |
| CRTM PDF | render with `sips` and visual reading | Content confirmed (access drawing + floor layout) |

## 6. Limitations
1. No official press release (S-01) or photographs: the morphology of the archetype is an assumption and is labeled as such.
2. No dimensioned drawings of the T4: the section is schematic and the 72 m width is unverified; everything is parametric.
3. Blender script not run (no Blender).
4. Compatibility of the stack versions (React 19 + R3F 9 + Vite 8 + TS 7) not tested until Phase 1.
5. Bibliographic references are only candidates.
6. The reference-verification MCP server (research-desk) did not connect in this session (429); bibliographic verification is pending from the team or a later session.

## 7. Open questions for the research team (they block parts of Phases 1–2)
1. Exact URL of press release S-01 and a verifiable description of the robot photos (silhouette, screen, relative height, color).
2. Confirm the scenario: Floor 2 (check-in) versus Floor 1 (boarding H/J/K).
3. Which experimental variables are priorities (speed, social distance, height, language, WoZ mode vs script)? This determines which parameters to expose first in Researcher Mode.
4. Minimum participant languages: is ES/EN enough for the first protocol?
5. Which instruments (SUS, Godspeed, RoSAS, NASA-TLX) will be administered outside the simulator? This affects the design of the export (compatible session/participant IDs).

## 8. Proposal for Phase 1 — Application skeleton and schematic scenario
Scope (criteria F1-1…F1-8 in `docs/ROADMAP.md`):
1. Create the Vite + React 19 + TypeScript project with ESLint (layer rules), Vitest, Playwright and the scripts `dev/build/typecheck/lint/test/e2e`; confirm or downgrade versions (D-002).
2. Core `src/sim/`: fixed-step `SimClock`, `FloorPlan` model + zod schema, occupancy grid generator, A* with tests.
3. `data/floorplans/t4-p2-schematic.json` with the parameterized section (180 × 72 m, islands 800–920, POIs, vertical cores, access to security).
4. Static R3F scene: floor, check-in islands with numbered signs, instanced Y-shaped pillars with a color gradient, simplified wavy roof, retail area, basic signage; orbit and top-down cameras; "schematic representation" label.
5. Event log `sim.clock.*` and performance measurement (target ≥ 50 fps).
6. Report `docs/phases/PHASE_1_REPORT.md` and Codex review at closure.
Estimate: 1 work phase with 2 checkpoints (after the skeleton with tests, and after the scene).
