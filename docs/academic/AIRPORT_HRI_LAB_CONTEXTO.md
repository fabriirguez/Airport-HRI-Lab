# Airport HRI Lab: academic context and experimental requirements

Context document for Claude Code (development in TRAE). Date: 1 December 2026.

This document explains what the simulator is for within a university project and what it must fulfill so that the project can use it. It contains no architecture or technology decisions: those are yours and the team's.

## 1. Why the simulator exists

Airport HRI Lab is the prototype that accompanies the final project of the course Service Robotics. The project has two mandatory parts:

1. Technique sheets for usability techniques (inspection, inquiry and test), with bibliographic references and pages.
2. Ten usability evaluation cases applied to a robot, justifying each technique by the information it is expected to yield.

The simulator is not the objective of the project. It is the instrument on which several of those ten cases are run or demonstrated during the defense. What is valued is that it supports good evaluation, not that it is eye-catching.

From this comes the rule that governs everything else: **each function of the simulator must serve a specific evaluation technique**. Whatever serves none is superfluous.

## 2. Division of roles

| Who | What they decide or deliver |
|---|---|
| ChatGPT | Technical direction, planning, methodology, experimental design and review |
| Claude Chat | Academic research, bibliographic validation, PDF analysis and usability technique sheets |
| Claude Code (you) | Complete development of the simulator: 3D modeling, navigation, interfaces and tests |

If a requirement of this document clashes with an experimental design decision, ask the user before resolving it on your own. The decisions that remain open are in section 8.

## 3. Three things that must not be mixed

The project is defended before a professor who has warned that they will check the sources. These three layers must always be distinguished, in the interface, in the texts and in the data.

**The real robot.** It is the new-generation guide and patrol robot of Incheon International Airport, in service since May 2026. Only what is in section 4 is attributed to it.

**The scenario.** It is a representative three-dimensional reconstruction of a section of Terminal 4 at Madrid-Barajas. The real robot does not operate in Barajas, so the scenario is hypothetical and this must be stated. "Representative" means that it evokes the type of space, not that it is faithful or to scale. Any real data about the terminal that is used (distances, gate numbering, layout) needs a source; if there is none, it is marked as an assumption.

**The academic prototype.** Everything you design: screens, dialogs, voice, appearance and behavior of the simulated robot. It is the team's own design, not a replica of the real interface.

Practical consequences:

- The application permanently shows a notice equivalent to «Prototipo académico. No es la interfaz real del robot de Incheon. Escenario hipotético» ("Academic prototype. This is not the real interface of the Incheon robot. Hypothetical scenario").
- No logos, brands or visual identity of Incheon airport, of Aena or of manufacturers are used.
- The robot is not given a commercial model name. The sources give no verified one; the press still uses «AirStar» for the guide robots, and that is explained in the project, not in the interface.

## 4. What is documented about the real robot

These data come from the airport operator's press release of 18 May 2026, as reported by the press, and from a presentation by the operator itself. The original release has not yet been located.

| Data item | Source |
|---|---|
| 31 robots of three types (self check-in, guide and patrol, teaching), in service since May 2026 | https://www.asiae.co.kr/en/article/2026051811105138352 |
| 19 guide and patrol units: 9 in Terminal 1 and 10 in Terminal 2 | https://m.news.nate.com/view/20260518n34038 |
| Voice conversation with generative AI (language model) | https://www.asiae.co.kr/en/article/2026051811105138352 |
| Information on facilities, flights and crowding, with buttons in Korean, English, Chinese and Japanese; by voice, French and Spanish are added | https://www.hankyung.com/article/2026051969971 |
| It escorts the passenger to their destination | https://www.asiae.co.kr/en/article/2026051811105138352 |
| Souvenir photo with augmented reality and download via QR code | https://www.hankyung.com/article/2026051969971 |
| In an emergency it switches to patrol mode and streams the scene to the control room | https://www.asiae.co.kr/en/article/2026051811105138352 |
| The fleet runs on a private 5G network and a control platform with a digital twin | https://www.viva100.com/article/20260518500831 |

**Not published**, as far as has been found so far: manufacturer, sensors, dimensions, speed, language model, battery autonomy and exact appearance of the screens.

Rule for everything unpublished: if the simulator needs a value (travel speed, distance at which it stops, response time), that value is a **configurable parameter labeled as an assumption**, never a specification of the robot.

## 5. Techniques the simulator must be able to support

The final list of the ten cases is closed by the team with ChatGPT. These are the techniques that are expected to go through the simulator and what each one requires of it.

| Technique | What it needs from the simulator |
|---|---|
| Performance test | Tasks with a defined success criterion and recording of times, errors and interventions |
| Wizard of Oz | A mode in which a hidden person decides the robot's responses without the participant noticing |
| Co-discovery | Two participants being able to solve the task together in the same session |
| Retrospective test | Replaying an already recorded session to discuss it with the participant |
| Post-task questionnaires | Linking the questionnaire responses to the session through the participant code |
| Heuristic evaluation | Direct access to all screens and states, without having to complete tasks to reach them |
| Cognitive walkthrough | Advancing step by step through the correct sequence of a task, with each state identifiable |
| Comparison of modalities | The same task by voice, by touch screen or with both, chosen by configuration |

Think-aloud clashes with a robot that listens for voice commands. That is why the project prefers co-discovery and retrospective review, and that is why session replay matters.

## 6. Experimental requirements

Each requirement is written so that it can be checked. Where a value is missing, the team decides it (section 8).

**R1. Tasks defined by configuration.** Each task has an identifier, an initial state, an instruction for the participant and a success criterion that the system can evaluate without human intervention. Adding or changing a task does not require touching the logic.

**R2. Explicit experimental conditions.** Each session declares its conditions at the start: modality (voice, touch or both), language, robot control mode (scripted or Wizard of Oz) and crowding level of the terminal. The order of tasks and conditions is read from the configuration, so that it can be counterbalanced. It is not randomized covertly.

**R3. Time-stamped event log.** At a minimum: session start and end, start and end of each task, each participant action with its modality, each robot response, each error, each help request, each moderator intervention and each abandonment. What counts as an error is defined per task and is written down.

**R4. Metrics derivable from the log.** From the log, and without manual work, it must be possible to compute task success, time on task, number of errors and number of interventions.

**R5. Open export.** Each session is exported in a tabular or structured text format, with a data dictionary that explains each field.

**R6. Wizard of Oz mode.** The operator's view and the participant's view are separate, and the participant's view does not give away the operator. The operator chooses from a closed set of responses and does not type free text, unless the team decides otherwise. The chosen response, the time the operator takes and the operator's mistakes are recorded.

**R7. Reproducibility.** The same configuration produces the same initial conditions. The log stores the simulator version, the configuration used and the seed of any random element.

**R8. Session replay.** A session can be viewed again from its log, with pause, for the retrospective review.

**R9. Moderator controls.** The moderator can start and stop tasks, mark an intervention and add a time-stamped note, without this being confused with participant actions.

**R10. Inspectable states.** There is a mode that gives access to any screen or state of the robot and a catalogue that lists them, for heuristic evaluation and cognitive walkthrough.

**R11. Privacy.** Participants are identified only by a code. No audio or video is recorded, and no data leaves over the network, unless the team activates it expressly and with informed consent.

**R12. Honesty about voice and intelligence.** Neither real speech recognition nor a real language model is required. If the voice is simulated (for example, with the Wizard of Oz operator), the project will say so. If any generative component is used, its responses are recorded verbatim and identified as such.

**R13. Separate pilot data.** Each session is marked as a pilot or as a study session. Pilot data are not mixed with the rest.

**R14. Robot movement.** When the robot escorts the participant, the position of both and the moments when the participant stops following it are recorded at regular intervals. The movement parameters are configurable assumptions (section 4).

**R15. Classroom use.** The simulator runs on an ordinary laptop, without an internet connection and without a complex installation, because it will be used in the defense.

## 7. Validity limits that must be respected

An on-screen simulation does not allow any conclusion about the physical presence of the robot, the distance at which it approaches a real person, the noise of a terminal or the behavior of a real crowd. The project will say so, and the simulator must not suggest otherwise.

What is measured with classmates is a pilot of the evaluation method. It is not a result about the Incheon robot or about real passengers.

The difference between real and simulated interaction has located bibliographic support: Bartneck et al. (2024), section 10.6.2, p. 183, and section 10.6.1 on the Wizard of Oz, p. 182. These are pages located in the open PDF of the second edition, pending reading by a person on the team.

## 8. Open decisions

These decisions belong to the team and to ChatGPT. Do not close them on your own; if one blocks you, propose an option and mark it as provisional.

- Final list of tasks and their success criteria.
- Independent and dependent variables of each case.
- Number of participants and session duration.
- Which questionnaires are administered and whether they are shown inside the simulator or on paper.
- Working languages of the study.
- Which section of the terminal is reconstructed and at what level of detail.
- Whether the Wizard of Oz operator can type free text.

## 9. What not to do

- Do not develop a physical robot, do not use ROS 2 and do not train models.
- Do not invent technical characteristics of the real robot or of the terminal.
- Do not present simulated or pilot data as experimental results.
- Do not add functions that serve none of the techniques in section 5.
- Do not copy the appearance of real interfaces or brands.

## 10. What the academic project needs from you

In addition to the simulator, the project document needs these materials:

1. Brief description of the architecture, in plain language.
2. Data dictionary of the event log.
3. Catalogue of screens and states of the simulated robot.
4. List of parameters marked as assumptions, with the value used.
5. Instructions for the moderator and for the Wizard of Oz operator.
6. List of known limitations.
7. Screenshots of each mode.

## 11. Sources and verification status

The project's source register is the Excel `docs/academic/Registro_de_fuentes_Airport_HRI_Lab.xlsx` of this repository (Markdown export: `Registro_de_fuentes_export.md`). Each reference has a status: Read, Located, Index, Pending or Web without pages. Only pages with status Read may be cited in the final project.

Two references directly condition the simulator and remain unread:

- Riek (2012), on how to document Wizard of Oz studies. Affects R6.
- Steinfeld et al. (2006), on common metrics in human-robot interaction. Affects R3 and R4.

When the team reads them, these requirements may change.
