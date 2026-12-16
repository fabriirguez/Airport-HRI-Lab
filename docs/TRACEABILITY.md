# TRACEABILITY — Techniques, cases, experimental requirements and simulator

Version 0.1 · 2026-12-01 · Source of the cases and technique sheets: `docs/academic/Airport_HRI_Lab_Maestro_v1.md` (§4–§6). Source of R1–R15: `docs/academic/AIRPORT_HRI_LAB_CONTEXTO.md` §6. IDs F01–F29 / R01–R04: the research team's Excel file (`docs/academic/Registro_de_fuentes_Airport_HRI_Lab.xlsx`). IDs S-/T-/A-/D-/M-/F1-…: technical documents of this repository.

> **Annotations from documentation phase D (2026-12-12).** Only editorial corrections and corrections of facts checked in the code; no status is changed:
> - the second section "4" becomes 5;
> - note on patrol in §3;
> - correspondence of event names in §5.
>
> The status changes proposed to Work are in the report `docs/phases/DOCS_PHASE_D_REPORT.md` and are not applied here.

Rule (Context §1): **every function of the simulator must serve a specific technique**. A row without a technique or a case is not implemented.

## 1. Part 2 cases → what the simulator needs → where it is delivered
| Case · sheet | Technique | Simulator support (Maestro §6) | Requirements (Context §6) | Technical criteria | Phase |
|---|---|---|---|---|---|
| C01 · 01 | Heuristic evaluation | State catalog with direct access (normal, pause, loss, recovery, error); inspection sheet outside the app; states distinguishable without color | R10, R9 | M-13, F2-2, F2-3, F2-8 | 2 |
| C02 · 02 | Cognitive walkthrough | Kiosk in Spanish: select → confirm → start guidance; first use with keyboard or mouse; each step identifiable | R1, R10 | M-11, F1-4, F1-6 | **1** |
| C03 · 04 | Standards inspection | Keyboard path and visible focus in selection, confirmation and recovery; icons with text; states not dependent on color | R10 | F2-8 (keyboard operation of the kiosk already in F1-4) | 2 |
| C04 · 07 | Interview | Separate researcher view; open the timestamp that prompts the question; JSON export | R3, R5, R9 | M-11, F1-9, F2-4 | **1** (export) / 2 (jump to mark) |
| C05 · 09 | Questionnaires (SUS) | Session/participant ID and condition to link an external questionnaire | R2, R11, R13 | F1-8 | **1** |
| C06 · 11 | Performance test | **Phase 1:** complete A/B mission; time on task, errors and help given (marked by the moderator); four outcomes; summary recomputable from the export. **Phase 3:** operator latency and mistakes, only once the Wizard of Oz mode exists | R1–R5, R7, R14 | Phase 1: M-11, M-12, M-13, F1-9, F1-10 · Phase 3: F3-2 | **1** (measures) / 3 (operator latency) |
| C07 · 12 | Think-aloud | Touch/click mission with voice command disabled by configuration; timestamped observer notes | R2, R9 | F2-5 | 2 |
| C08 · 13 | Co-discovery | One device; "identified controller" field in the session; pause and resume of guiding | R2, R9 | F2-6 | 2 |
| C09 · 14 | Wizard of Oz | Separate operator view; closed responses; start/end-of-turn mark; log of input, decision and presented response; "simulated voice" label | R6, R12 | F3-1…F3-3 | 3 |
| C10 · 15 | Retrospective test | Local replay from events and positions; pause and jump to an instant with the same message and kiosk state | R8, R7 | F3-4, F3-5 | 3 |
| Enhanced visual environment (D-037) | Supports C01, C03, C06, C10 | Recognisable, legible environment and robot (Maestro §6 «Demo · P2 environment»): own Blender kit placed from the plan, graphics profiles with `legacy` as the academic reference, HRI signals compared one by one with `legacy`, no change to behaviour, data or navigation | R7, R8, R10, R15 | EG-1 … EG-12 of `docs/enhanced/MASTER_PLAN.md` | Enhanced G.1–G.7 |

## 2. Experimental requirements R1–R15 → roadmap
| Req. | Summary | Roadmap criterion/criteria | Phase | Status |
|---|---|---|---|---|
| R1 | Tasks through configuration with an evaluable success criterion | F1-3 (tasks and destinations in JSON), F1-15 (sector coverage), M-14 (third destination), M-15 (wait zone) | 1 | proposed |
| R2 | Explicit conditions: modality, language, control, crowding; order read from configuration | F1-8 (session), F2-5 (modality), F2-7 (static crowding) | 1–2 | proposed |
| R3 | Timestamped event log (session, task, action, response, error, help, intervention, abandonment) | F1-9, D-008 | 1 | proposed |
| R4 | Metrics derivable without manual work | F1-10 (summary recomputed from the export) | 1 | proposed |
| R5 | Open export with a data dictionary | F1-9, F1-11 (`docs/DATA_DICTIONARY.md`) | 1 | proposed |
| R6 | Wizard of Oz with separate views and closed responses | F3-1…F3-3 | 3 | proposed (free text: open decision, D-007) |
| R7 | Reproducibility: version, configuration, seed | F1-8, F1-12 | 1 | proposed |
| R8 | Session replay | F3-4, F3-5 | 3 | proposed |
| R9 | Moderator controls separated from the participant's actions | F1-9 (actor), F2-4 | 1–2 | proposed |
| R10 | Inspectable states and catalog | F2-2, F2-3 (`docs/STATE_CATALOGUE.md`) | 2 | proposed |
| R11 | Privacy: code only; no audio/video; no network | F1-8, F1-13 (no network requests in E2E) | 1 | proposed |
| R12 | Honesty about voice and intelligence | F3-3 ("simulated voice" label), permanent notice F1-6 | 1, 3 | proposed |
| R13 | Separate demo / pilot / study sessions | F1-8 (`sessionType` field) | 1 | proposed |
| R14 | Passenger and robot position at intervals; loss of following | F1-9 (`sim.pose` 5 Hz), F2-1 (`sim.follow.lost`) | 1–2 | proposed |
| R15 | Classroom use: laptop, no internet, no complex installation | F1-13, M-7, M-9 | 1 | proposed |

## 3. Functions planned in Phase 0 that the Maestro postpones
| Function | Decision of the Maestro (§6 "Defense sequence") | Treatment |
|---|---|---|
| Control Room Mode (fleet control room) | "can wait" | Optional Phase 4; the minimap is kept as support for C10 |
| Robot patrol mode | "can wait" | Remains in the state catalog as a documented state (S-01, S-10) but is not implemented until Phase 4. *Note D (2026-12-12): the catalog of the final version (`docs/STATE_CATALOGUE.md`, 32 states) does not include patrol, and the code does not have that state. Patrol appears only as a function of the real robot, in the sources this row cites* |
| Speech recognition / LLM | out of scope (R12) | Not implemented; voice = WoZ operator (C09) |
| Dynamic crowd | "can wait" | Static extras per crowding level (R2) in Phase 2; separate load test |
| An additional floor | "can wait" | No |

## 4. Academic sources ↔ technical sources (same work, two registers)
| Academic ID (Excel) | Technical ID (SOURCE_REGISTER) | Note |
|---|---|---|
| R01 IIAC press release 2026-05-18 | **S-01** (located, with attachments) + S-02 (Asiae) | Work asks to register Asiae separately: it already is (S-02). Nate/Hankyung/Viva100: S-03 (Khan), S-08 (Hankyung), S-04 (aggregate); Nate not verified by Code. |
| R02 IIAC presentation (Seo, 2026) | **S-10** | Slides 11–12 (pp. 20–21 of the PDF). |
| R03 Kyunghyang AirStar | S-05 | — |
| R04 ZDNet Korea / Selvas AI | S-11 | Code has not verified the text; it is registered as pending. |
| F26 Joosse & Evers 2017 | B-01 | — |
| F27 Triebel et al. | B-03 | The Excel file gives 2016 (Springer chapter); the repo said FSR 2015: corrected to "FSR 2015 / Springer 2016". |
| F16 Godspeed · F17 RoSAS · F15 SUS · F18 NASA-TLX · F07 Steinfeld · F08 Riek · F05 Bartneck 2024 | B-04 · B-05 · B-06 · B-07 · B-09 · B-10 · B-11 | The academic report always uses the Excel ID; the B-* ID is internal only. |
The T-* sources (T4), A-* (assets) and the remaining S-* have no academic equivalent and are not cited in the academic report, except T-02/T-12 as a reference for the scenario.

## 5. Status at closure (block 10, 2026-12-11)
*(In the tagged version this section was also numbered "4"; it is renumbered in phase D.)*
The "Status" column of the tables above keeps the value with which each row was proposed. This is the actual status at the closure of the simulator:

| Req. | Status | Evidence |
|---|---|---|
| R1 | Implemented | Tasks and destinations in JSON (A/B and check-in); success according to D-019 |
| R2 | Partial | Conditions declared at the start: following, collisions, control (scripted or Wizard of Oz) and channel. **No** language or crowding as conditions |
| R3 | Implemented | Events with three clocks and an actor; `docs/DATA_DICTIONARY.md` |
| R4 | Implemented | `summarize()` from the export; player that does not re-simulate |
| R5 | Implemented | JSON and CSV (events, poses, attempts, turns) with a dictionary and a coverage test |
| R6 | Implemented (D-033) | Separate operator view, closed responses, turn marks, operator mistakes and latencies |
| R7 | Implemented (D-030) | `meta.build`, `meta.config` (hashes), fixed seed |
| R8 | Implemented (D-034) | Player with pause and jump to an instant; fidelity declared per data item |
| R9 | **Partial** (F.2 closure, 2026-12-13; it said «Implemented») | The `moderator` actor is separate from the participant; the researcher view marks help (intervention) and abandonment, restarts the attempt and exports. Missing: a time-stamped free note, a task start by the moderator (the participant starts with «Empezar») and the jump to a mark (F2-4, Partial). Nothing is added to the frozen simulator |
| R10 | Implemented (D-032) | Catalog of 32 states and inspection mode |
| R11 | Implemented | No network (E2E with external access blocked), no audio or video |
| R12 | Implemented (D-033) | Simulated voice declared in the operator view, the researcher view, the data and the final explanation |
| R13 | Implemented | `sessionType` demo/pilot/study; automated tests flagged (`meta.automatedTest`) |
| R14 | Implemented | Poses at 5 Hz and waiting states |
| R15 | Implemented | Static start without network |

| Case | Status at closure |
|---|---|
| C01 Heuristic evaluation | State catalog and inspection (block 8) |
| C02 Cognitive walkthrough | Kiosk in Spanish, keyboard and mouse (blocks 1–8) |
| C03 Standards inspection | Limited accessibility review (block 8); VoiceOver pending from Fabricio |
| C04 Interview | Outside the simulator; the log provides the material |
| C05 Questionnaires | Outside the simulator |
| C06 Performance | A/B mission, metrics and summary; operator latencies and mistakes in C09 |
| C07 Think-aloud | **Partial**: the screen-based mission lets the participant verbalize while performing it, but the planned condition (touch/click with voice command disabled by configuration, F2-5) does not exist, nor do timestamped observer notes (F2-4). What is verbalized is recorded outside the simulator |
| C08 Co-discovery | **No specific functions for pairs** (`controller` field, pair sheet, F2-6). It can be carried out with two people at one device, one of them as the controller identified by the moderator, and external recording of the conversation; the simulator records only the controller's actions |
| C09 Wizard of Oz | Implemented (block 9) |
| C10 Retrospective | Implemented (block 10): player with pause and jump to an instant; original/reconstructed comparison documented |

**Name correspondence (note D, 2026-12-12).** Table §2 names `sim.pose` and `sim.follow.lost`, but the `sim.*` namespace does not exist in the final version. Their equivalents are:
- the poses: `poses[]` in the JSON, at 5 Hz, with `origin = sim` in the CSV;
- the loss of following: the `robot.follow_lost` event, which only appears with adaptive following.

See [ARCHITECTURE.md §11](ARCHITECTURE.md#11-event-log-metrics-and-json-export).
