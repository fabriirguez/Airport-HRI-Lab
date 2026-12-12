# ROBOT_SPECIFICATION — Functional reference (Incheon, 2026) and Airport HRI Lab's own robot

Version 0.2 (2026-12-02, D-024). Sources: IDs from `SOURCE_REGISTER.md`. Decisions: IDs from `DECISIONS.md`.

## 0. Scope after D-024
- **Functional reference:** the Incheon guide and patrol robot (§1–§2). The **functions** that the study simulates are taken from it, not its form or its interface.
- **Simulator robot:** **own** industrial design and interface (§3–§4). Proposal **B · «Compañero»** was chosen (D-024); proposal A is kept as a record (`docs/design/ROBOT_CONCEPTS.md`).
- No trade name, logos or visual identity of Incheon or of any manufacturer are used.

## 1. Documented facts (real system)

| Attribute | Value | Source |
|---|---|---|
| Name in the press | "안내·순찰 로봇" / "guide and patrol robot" | S-02, S-03 |
| Operator | Incheon International Airport Corporation (IIAC) | S-02 |
| Deployment | May 2026 (announced 2026-05-18); earlier plan: from April 2026 | S-02, S-05 |
| Units | 19 (9 in Terminal 1, 10 in Terminal 2) | S-03 |
| Total new fleet | 31 robots: 10 self check-in, 19 guide/patrol, 2 teaching | S-02, S-03 |
| Service languages | Korean, English, Chinese, Japanese | S-02, S-03 |
| Interpretation languages | The 4 above + French and Spanish | S-02 |
| Interaction | Natural voice conversation based on generative AI (LLM) | S-02 |
| Functions in normal mode | Escorting/guiding to a destination; AR/AI souvenir photo | S-02 |
| Patrol mode | Activated in an emergency; moves to the location and streams real-time video to the control center | S-02, S-03 |
| Infrastructure | Low-latency private 5G network; integrated control platform based on a digital twin (position, status and terminal congestion) | S-02 |
| Unit cost (press) | ≈ 95 M KRW | S-03 |
| Predecessor | AirStar (2018–2025, 14 units); press release S-01 cites it as a guide robot commercialized in 2018 | S-05, S-01, S-10 |

## 2. Data NOT published (do not invent)
Manufacturer, trade name/model, dimensions, mass, maximum speed, sensor suite, battery life, drive type, screen size/orientation, payload capacity, level of navigation autonomy, safety standards applied.

**Open action (research team):** extract from the official photographs attached to press release S-01 a verifiable qualitative description (silhouette, screen, approximate height relative to people, color) and add it here as a "photographic observation" with the image reference.

## 2b. Photographic observation (record; **the form is not reproduced**, D-024) · S-01 attachment 1, official IIAC photo 6000×4002; same image published by Hankyung, S-08
Qualitative description made by Claude Code from the photograph; it **provides no dimensions** (perspective and framing prevent it) and must be confirmed by a member of the team.
- Matte white body, one piece, with a rounded, truncated-cone profile (wider at the base), without edges.
- Large vertical touch screen on the front, in the mid-to-lower area of the body; it shows a list interface with a microphone and text in Korean.
- Gray band around the perimeter acting as a "neck" between body and head.
- White dome-shaped head with a dark, glossy face panel, tilted forward, showing two chevron-shaped "eyes".
- No logos visible in the photo; no airport text on the robot.
- Height: apparently below the stature of the adults around it; **not quantified**.
- Details visible in the high-resolution photo: dot grille (speaker/ventilation) on the side of the body and on the neck band; inside the face panel, optical elements (cameras/sensors) can be distinguished in addition to the two chevrons; dark horizontal slot at the front of the base; the screen shows a facility search with distances in meters, microphone and home icons, and a «지도 보기» ("view map") button. This real interface **is not copied** (Maestro §2: own interface).
- Additional functions documented in S-10 slide 12: Guide Mode (interactive multilingual voice guidance; "from airport arrival to escort") and Patrol Mode (real-time video during incidents, emergency alerts).
- Photo of the self check-in robot (S-09, S-01 attachment 2): another design family (white kiosk with a tilted upper panel, red button and a "SELF CHECK-IN" sign); it is not the robot under study.

## 3. Functions of the reference and how the simulator treats them
| Documented function of the reference | Source | In Airport HRI Lab |
|---|---|---|
| Escorting to a destination | S-02, S-10 | **Implemented**: A/B mission with guiding, stop and resume |
| Multilingual service | S-02, S-08 | Interface in Spanish; English planned (D-009) |
| Voice conversation with generative AI | S-02 | **Not implemented**; voice simulated through Wizard of Oz (D-007, C09) |
| Patrol mode and streaming to the control center | S-02, S-10 | Postponed (optional Phase 4) |
| Augmented reality photo | S-01, S-08 | Out of scope: it serves no technique of the study |

## 4. Design requirements of the own robot (D-024)
These are team requirements, not data of the reference:
- **RD-1 · Ask for help:** the way to ask for help (screen and a physical control) is visible from the front from the start zone and sits at hand height.
- **RD-2 · Identify it during the route:** whoever follows the robot identifies it from behind and above other people, through a tall element and the destination shown on the back.
- **RD-3 · Recognize the arrival:** the arrival is signaled through more than one channel (light, screen and a mark on the floor) and does not depend on color alone: it includes text or a symbol (✓).
- **RD-4 · Outline:** the whole body fits within the circular navigation footprint of 0.275 m radius (D-005). A vertex-by-vertex unit test checks it.
- **RD-5 · Render cost:** the model uses at most about 15 draw calls and 20,000 triangles, so as not to compromise M-7 in the researcher view (D-023). With the terminal batched, that view issues 28 draw calls in total, robot included (D-026).
- **RD-6 · Identity:** no logos, brands or face. States are communicated with light and screen. It is a design decision of the proposals, open to revision when choosing.

## 5. Provisional archetype of the mission (SIMULATION ASSUMPTIONS)

> **Note from documentation phase D (2026-12-12).** This section distinguishes three things:
> - the initial specification of Phase 0 (§5.1), kept unchanged as a record;
> - the effective implementation of the final version `7976663` (§5.2), checked in the code;
> - the limitations (§5.3).
>
> If §5.1 and §5.2 do not match, §5.2 prevails. No value in this section is a fact about the real Incheon robot.

### 5.1 Initial specification (Phase 0, preserved)

Initial parameters of the simulated robot. All of them can be adjusted from Researcher Mode and are recorded in every exported session (`sim.robot.params`). They do not represent the real robot.

*(Original Phase 0 text. Neither adjustment from Researcher Mode nor the `sim.robot.params` field exists in the final version: see §5.2.)*

| Parameter | Initial value | Rationale | Decision |
|---|---|---|---|
| Envelope (width × height × depth) | 0.55 × 1.40 × 0.55 m | Order of magnitude of commercial guide robots of the same category (S-06: 0.51 × 1.50 × 0.51 m); initial value, not a fact about the real robot | D-005 |
| Mass (informative only) | not modeled in Phases 1–2 | No rigid-body physics (non-goal) | D-005 |
| Cruise speed | 1.0 m/s (configurable range 0.5–1.5) | Experimental parameter; the research team sets values per condition | D-005 |
| Acceleration / deceleration | 0.5 m/s² | Trajectory smoothness for visual evaluation; parameter | D-005 |
| Turning radius / navigation footprint | 0.35 m | Derived from the envelope | D-005 |
| Social approach distance | 1.2 m (configurable) | Classic experimental variable in HRI (proxemics); the value per condition is set by the protocol | D-005 |
| Screen | Front, vertical, large, in the mid-to-lower area of the body (morphology according to §2b); the specific height remains an assumption | Photographic observation S-08 for the form; D-005 for the dimension | D-005 |
| States | idle, approach, interact, guide, patrol, return, error | Derived from the documented functions (guiding, patrol, conversation) + states needed for experimentation | D-006 |
| Guide → patrol transition | Triggered by an "emergency" event from the Control Room or a script | Functionally documented (S-02); the real mechanism is unknown | D-006 |
| Simulated languages | ES, EN (base); KO, ZH, JA, FR as an extension | Phase 3; see D-009 | D-009 |
| Responses | Script (dialogue tree) or Wizard of Oz | No real LLM (non-goal) | D-007 |

### 5.2 Effective implementation in `7976663` (`final-2026-12-11`)

Checked in the code of the tagged version. The diagrams and the automatic verification are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md); the dimensions of the visual model, in [docs/technical/robot/DIMENSIONS.md](docs/technical/robot/DIMENSIONS.md). Everything remains a **simulation assumption**.

| Parameter | Initial specification (§5.1) | Effective implementation | Where | Decision |
|---|---|---|---|---|
| Envelope | 0.55 × 1.40 × 0.55 m | Robot B «Compañero»: 480 mm wide × 450 mm deep (grip included) × 1950 mm high (mast and pennant included). The arrival arc on the floor extends beyond that envelope | `B_DIMENSIONS` in `src/scene/robot/concepts/conceptB.ts`; DIMENSIONS.md | D-024, D-025 |
| Mass | not modeled | Not modeled: the model is kinematic, without dynamics | `src/sim/robot/robotController.ts` | D-005 |
| Cruise speed | 1.0 m/s (configurable range 0.5–1.5) | 1.0 m/s, with no control to change it in the application. `?speed=` speeds up the simulation clock, not the robot | `DEFAULT_ROBOT_MOTION` | D-005 |
| Acceleration / deceleration | 0.5 m/s² | Accelerates at 0.5 m/s². On arrival it brakes with the profile `√(2 · 0,5 · d)`, that is, also at **0.5 m/s²**. Speed drops by at most 1.0 m/s² (`2 × accel`): this is a cap, reached when stopping with «Detener» ("Stop") or when waiting for the passenger, and in a tight turn. With collisions on, a rejected displacement leaves the speed at 0 in that step. *Corrected in D6: the previous version said it braked at 1.0 m/s²* | `src/sim/robot/robotController.ts` (measured in `validation/architecture-verification.json`) | D-005 |
| Navigation footprint | 0.35 m | Radius of 0.275 m plus 0.15 m of clearance. The grid is inflated by 0.602 m because it adds half the diagonal of the 0.25 m cell | `DEFAULT_NAV_PARAMS` in `src/sim/nav/grid.ts` | D-005, D-010 |
| Social approach distance | 1.2 m (configurable) | **Not implemented**: the robot does not approach the passenger. The distances that do exist are: panel reach, 4 m; optional adaptive following, 6 m and 3 m; blocking distance with optional collisions, 0.825 m | `DEFAULT_MISSION_PARAMS` in `src/sim/mission/mission.ts` | D-018, D-031 |
| Screen | Front, vertical, large | **Landscape** front screen of 280 × 200 mm, centered at 1.03 m, and rear screen centered at 1.0 m. Both are informative: what can be pressed is the HTML panel «Pantalla del robot» ("Robot screen") | `conceptB.ts`; `src/apps/shared/kioskModel.ts` | D-024, D-025 |
| States | idle, approach, interact, guide, patrol, return, error | idle, interact, guide, paused, arrived, waiting_passenger, blocked. approach, patrol, return and error do not exist | `ROBOT_STATES` in `src/sim/mission/mission.ts`; [ARCHITECTURE.md §6](docs/ARCHITECTURE.md#6-robot-state-machine) | D-006 (initial); D-031 (`paused`, `waiting_passenger`, `blocked`). *Corrected in D6: it previously cited D-019, which deals with guided success and does not define states* |
| Guide → patrol transition | Triggered by an «emergencia» ("emergency") event | **Not implemented.** There is no patrol mode and no control room | — | [TRACEABILITY §3](docs/TRACEABILITY.md#3-functions-planned-in-phase-0-that-the-maestro-postpones) |
| Simulated languages | ES and EN as the base | The interface is only in Spanish. The JSON files carry English texts that the interface does not use | `src/apps/shared/kioskCopy.ts` | D-009 |
| Responses | Script (dialogue tree) or Wizard of Oz | Fixed flow of panel screens. In C09, a human operator presents written responses from a closed script (`c09-v2`). No language model and no speech recognition | `kioskModel.ts`; `src/data/wizard/c09.script.json` | D-007, D-033 |
| Adjustment and recording of parameters | Adjustable from Researcher Mode; `sim.robot.params` | They are not adjusted from the researcher view. Conditions are chosen in the URL: `following`, `collisions` and `mode=wizard`. Parameters are exported in `params` of the session JSON and their hash in `meta.config.paramsHash` | `src/apps/passenger/PassengerApp.tsx`; `src/sim/mission/mission.ts` | D-030, D-031 |

### 5.3 Limitations of the simulated robot

**Perception.** The robot has no physical or simulated sensors: no lidar, no cameras, no microphones, no ultrasound. Its "perception" is an oracle of exact distances between the centers of the robot and the passenger on the plane. Nor does it recognize speech: the voice in C09 is heard by a person.

**Motion.** It does not model wheels, motors, battery, mass or friction. Speed does not adapt to the passenger's distance. The route is computed only when «Guíame» ("Guide me") is pressed, without replanning. There are no other agents and no crowd.

**Visual model.** The model is an own design (D-024), not the Incheon robot. Its measured defects are documented, uncorrected, in [docs/technical/robot/OBSERVATIONS.md](docs/technical/robot/OBSERVATIONS.md):
- gap between the mast and the shell;
- arrival arc behind the robot;
- front panel without tilt despite what the code comment says.

The full list of what does not exist is in [ARCHITECTURE.md §15](docs/ARCHITECTURE.md#15-what-does-not-exist-in-the-code).

## 6. Visual representation
- **In the mission:** B «Compañero» (`src/scene/robot/concepts/conceptB.ts`), integrated into both views (D-025). The correspondence between the mission and the robot's appearance is in D-025.
- **Proposals:** A «Faro» and B «Compañero» (`src/scene/robot/concepts/`, page `?view=robot-concepts`, sheets in `docs/design/robot-concepts/`). A is kept as a record.
- The procedural archetype of Phase 0 was removed from the mission; its tool (`tools/robot-proto/`) remains as a record.
- Permanent notice in the interface: «Prototipo académico · no es la interfaz real del robot de Incheon» ("Academic prototype · not the real interface of the Incheon robot").
