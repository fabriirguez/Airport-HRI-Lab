# Airport HRI Lab · Master requirements document

> **English translation (D-035).** The approved text is the Spanish original, kept verbatim in [docs/history/es/docs/academic/Airport_HRI_Lab_Maestro_v1.md](../history/es/docs/academic/Airport_HRI_Lab_Maestro_v1.md). If the two differ, the Spanish original prevails.

**Version 1.0 · approved academic and functional scope · 1 December 2026**  
**Recipients:** Fabricio, Claude Desktop (academic report and bibliography) and Claude Code in TRAE (simulator).  
**Fabricio's agreement.** Madrid-Barajas T4, P2 check-in; Incheon 2026 guide/patrol robot; fifteen technique sheets and ten cases according to the tables of this document; academic report, slides and functional demonstration. Two counters are the initial minimum. The catalogue will allow multiple destinations. Work consolidates decisions, audits evidence and records approvals. Desktop researches and drafts; Code presents its technical proposal to Work. Authorization for implementation remains pending the audit and Fabricio's decision.

## 1. What Fabricio must be able to defend

Given the same situation —a passenger asks for help to reach a counter— Fabricio must be able to explain what difficulty an evaluator anticipates, what behavior would be observed when performing the task and what question would help to understand the passenger's experience. The quality of the project will be judged first by the correspondence between **question, technique and expected information**.

| Obligation according to the assignment provided by Fabricio | Project decision | Delivery check |
|---|---|---|
| Technique sheets, one per technique; Inspection, Inquiry and Testing families; bibliography with pages. | Academic report in PDF with 15 technique sheets, a number chosen by the team. Rubin and Chisnell is the recommended reading. | Each technique sheet includes the twelve fields, references to the edition consulted and pages that Fabricio can explain. |
| Choose ten techniques and describe one case per technique, with context, rationale and expected information. | Ten distinct cases on the guide robot. They share a scenario and some share a session. | Each case has an associated technique sheet, question, profile, task or stimulus, procedure, data and limit. A proposed case is written in the conditional. |
| Presentation on the last day of class. | Slides with the ten cases; live mission focused on C02, C06 and C04. | A complete rehearsal on the defense laptop. Date and duration of the presentation pending confirmation. |

**Twelve fields, in the professor's order.** 1) Category; 2) what it consists of; 3) what it is generally used for; 4) usefulness in the stages of user-centered design; 5) materials; 6) number of users; 7) time; 8) method of execution; 9) qualitative, quantitative or both kinds of information; 10) advantages; 11) drawbacks and risks of materials or method; 12) bibliographic references with pages. In 6, distinguish users, experts and moderator; in 7, separate preparation, session and analysis. Identify the team's own estimates. The HRI particularity can be added as an optional field. The assignment requires describing the ten cases. A real pilot is an extension and its observations must carry their provenance.

## 2. Spatial decision · P1 boarding versus P2 check-in

The initial conversation chose a section of **P1**. Decision D-004 of the repository is listed as a **P2 proposal**, and the Claude Desktop context still leaves the section open. These are three different moments of the planning. Aena places check-in and boarding on different floors. There are visual references for both; the P2 signage PDF makes it possible to cross-check the general layout. [Aena flight connections](https://www.aena.es/es/adolfo-suarez-madrid-barajas/servicios-del-aeropuerto/conexion-de-vuelos.html) · [P2 check-in plan hosted by Aena](https://www.aena.es/sites/Satellite?blobcol=urldata&blobkey=id&blobtable=MungoBlobs&blobwhere=1576873758687&ssbinary=true#page=14)

| Criterion | P1 · boarding | P2 · check-in |
|---|---|---|
| Natural question | Does the passenger find their gate and understand how to follow the robot in the boarding area? Especially suitable if orientation between gates is of interest. | Do they discover how to ask for guidance, distinguish their counter and complete the first escort? It fits the first-use mission already agreed for the defense. |
| Experimental control | A fictitious gate, route and distance can be fixed. A gate change or the urgency of boarding would add variables. | Two islands with fictitious identifiers make it possible to vary the destination and keep operations constant. Fix lighting, crowding and route length across conditions. |
| Technical feasibility | A stretch with two gates can be implemented on one floor and at a cost comparable to two counters. It requires preparing its own gate data, signage and script. | It reuses the P2 design, the points of interest and the existing reference work. The saving is in preparation; the complete scene remains pending in both options. |
| Success criterion | Reaching the zone of the correct gate with the avatar. | Reaching the requested counter with the avatar. It can also be checked whether only the robot arrived, whether there was help or whether the passenger abandoned. |
| Interpretation risk | Confusing a simulation with real flight information or mixing up T4 and T4S. | Confusing the guide robot with Incheon's self check-in robot. The simulated Spanish guide only escorts to the counter. |

**Approved decision: P2, a single floor and a single main mission.** Both scenarios make it possible to study guiding. For this defense, P2 keeps the task, the first-use cases and the existing technical documentation aligned. P1 would be preferable if the question were changed to gate search or reorientation after a boarding change. In P2, two didactic counters A/B, a start zone and a visible landmark will be used. Dimensions, speeds and distances will be kept as configurable assumptions. There is no need to simulate check-in, flights, security checks or movement between floors.

**Reference robot.** Working name: Incheon guide/patrol robot of the generation announced in May 2026. The mission demonstrates its escorting function through an interface of our own. Identify on the cover, demo and export «Prototipo académico · escenario hipotético T4-P2» ("Academic prototype · hypothetical scenario T4-P2"). The primary source is listed in R01 of the annex.

## 3. Reconciliation of the inventories

| Recovered initial plan | Claude Desktop's written inventory | Reasoned decision |
|---|---|---|
| Consistency inspection as its own technique sheet and case | Technique sheet 03 pluralistic walkthrough | Adopt 03 from the Excel; it makes it possible to study how passenger, designer and evaluator differ when interpreting the same screen. Include label consistency as a criterion of technique sheet 01. Sheet 03 is kept in Part 1. |
| Standards inspection | Technique sheet 04 standards and guidelines inspection | Keep it and apply it in C03. Identify requirement, version, evaluated state and evidence. |
| A single contextual observation technique sheet | Technique sheets 05 field observation and 06 contextual inquiry | Keep two technique sheets only because their procedure differs: in 05, behaviors are recorded in context; in 06, observation is combined with questions to the actor while they work in order to reconstruct their practice. Both are Inquiry. |
| Semi-structured interview | Technique sheet 07 interview | Keep the general name in Part 1 and specify the semi-structured variant in C04. |
| A/B testing as a separate technique sheet | The Techniques sheet keeps performance, verbalization, co-discovery, Wizard of Oz and retrospective | Include in C06 an optional comparative design between two modalities. A/B is defensible as a technique in another syllabus; here it duplicated the task and the performance measures. An individual demo only illustrates the procedure. |

**Balance.** Inspection 4→4, Inquiry 5→6, Testing 6→5. The professor defines families by activity, without imposing quotas. In questionnaires, the user reports on their experience even when it produces a score. In Wizard of Oz, the user tries to solve a task through a response controlled by an operator. For the pluralistic technique sheet, the exception to the summary "experts inspect" will have to be explained: it is a guided inspection of the interface with the participation of representative users and development. [UXPA, pluralistic walkthrough](https://www.usabilitybok.org/pluralistic-walkthrough/) · [Ivory and Hearst, table II, p. 476](https://bailando.berkeley.edu/papers/p470-ivory.pdf#page=7)

**Change in the ten cases.** Heuristic evaluation, cognitive walkthrough, interview, questionnaires, performance, co-discovery and Wizard of Oz are kept. Consistency, contextual observation and discussion group are dropped as standalone cases. Standards inspection, concurrent verbalization and retrospective come in. The resulting selection makes it possible to study, with the same scenario, checkable requirements, interpretation during the task and later recall. The discussion group is kept in Part 1, and promising access to a real environment of passengers or employees for the applied cases is avoided.

## 4. Exact inventory of the fifteen technique sheets

The technique sheet number follows the Excel. The bibliographic identifiers F01–F29 and R01–R04 are reserved for sources. The page numbers are starting points for reading; see the individual status in the annex.

| Sheet | Technique | Family | Available evidence and pending check | Part 2 |
|---|---|---|---|---|
| 01 | Heuristic evaluation | Inspection | F02 pp. 7–8, 33–38; F10 for the origin and F06 for HRI. Cite the version of the heuristics applied. | C01 |
| 02 | Cognitive walkthrough | Inspection | F02 pp. 39–46 and F12. Choose the chapter or the technical report of F12 before paginating. | C02 |
| 03 | Pluralistic walkthrough | Inspection | F13 and F04 p. 476. Collate F02 p. 46 with Bias before attributing the same procedure to it. | — |
| 04 | Standards and guidelines inspection | Inspection | F02 p. 50 and F04 p. 476. A specialized chapter and the normative source of the applied criterion are pending. | C03 |
| 05 | Field observation | Inquiry | F05 pp. 170–173; F03 p. 65 and F04 p. 476 as leads. Verify the boundaries with respect to contextual inquiry. | — |
| 06 | Contextual inquiry | Inquiry | F03 pp. 65–66 and F14. Collate year and procedure with the copy used. | — |
| 07 | Interview | Inquiry | F03 p. 67; chapter by Bethel et al. in F24, pp. 145–174. Locate passages and complete with a general handbook. | C04 |
| 08 | Discussion group (focus group) | Inquiry | F03 p. 74; F01 is an index lead. Reinforce moderation, sampling and analysis with a specific handbook. | — |
| 09 | Questionnaires | Inquiry | F03 pp. 68–74; F15–F18 depending on the construct. For SUS in Spanish, verify translation, version and scoring. | C05 |
| 10 | Diary study | Inquiry | F21 and F01 p. 313 (index). F03 pp. 75–76 covers logs. Verify periodicity and unit of analysis. | — |
| 11 | Performance test | Testing | F03 pp. 81–88, F01 and F07. Distinguish interface measures from navigation measures. | C06 |
| 12 | Think-aloud | Testing | F03 p. 44 and F19. Specify the instruction and the level of intervention allowed. | C07 |
| 13 | Co-discovery | Testing | F03 pp. 59–60 and F04 p. 476. F20 is a precedent of constructive interaction. | C08 |
| 14 | Wizard of Oz | Testing | F05 p. 182, F08, F09 and F22. Verify in F08 how to document the operator's role. | C09 |
| 15 | Retrospective test | Testing | F04 p. 476; F01 pp. 302–309 pending reading. The complementary study by Van den Haak et al. makes it possible to ground the retrospection. | C10 |

## 5. Ten cases and expected evidence

| Case · sheet | Context and planned procedure | Why it is chosen and what information it would provide | Support |
|---|---|---|---|
| C01 · 01 | Evaluators inspect destination selection, start, pause, loss and arrival. They first record problems separately. | Detect visibility and recovery problems before the pilot. Output: state, heuristic, observation and reasoned severity. | State catalogue; inspection sheet. |
| C02 · 02 | An evaluator adopts the profile of a first-time traveler and walks through the sequence to request an escort. | Anticipate at which step intention, visibility, interpretation of the action or understanding of the feedback fail. Output: step and explanation. | **Live:** kiosk and initial sequence. |
| C03 · 04 | A specialist reviews the keyboard path and the visible focus in selection, confirmation and recovery using identified criteria from a guideline or standard. | Verify observable requirements and reproduce each deviation. Output: criterion, version, state, test and result. | Keyboard, states and inspection form. |
| C04 · 07 | After the mission, semi-structured interview with the passenger about the signal they interpreted as the start of guiding. | Explain expectations and reasons that the log does not reveal. Output: themes and an example linked to the observed moment. | **Live:** demonstrate a neutral question; script outside the app. |
| C05 · 09 | After using the system, the participant fills in SUS in a documented Spanish version. | Obtain an overall judgment of perceived usability. Output: score per participant with declared rules and incomplete data identified. | External paper questionnaire and session code. |
| C06 · 11 | A traveler chooses A and follows the robot to A. Comparative variant: equivalent routes, screen or simulated voice, counterbalanced order in a possible future study. | Observe whether they arrive without help, how long it takes and what errors they make. Record help and operator latency separately. | **Live:** one condition, manual guiding and attempt summary. |
| C07 · 12 | A traveler verbalizes what they think while interpreting «Guíame» ("Guide me") in the screen interface. The moderator takes notes. | Identify doubts at the moment they arise. Output: verbalization linked to a state. Treat the time of this trial separately. | Touch or click mission; observer's notes. |
| C08 · 13 | Two travelers agree on a counter and on how to resume guiding after a pause. | Observe disagreements and collaboration strategies. Unit of analysis: pair. Identify who controls the interface. | One device and a pair sheet; command microphone disabled. |
| C09 · 14 | Faced with an ambiguous oral request, the operator chooses a predefined clarification from a separate view. | Evaluate dialog comprehension and recovery before implementing autonomous voice. Output: turns, clarifications, rephrasings and latency. | Closed responses and operator script; explanation afterwards. |
| C10 · 15 | After the attempt, the passenger reviews a pause or loss of following and comments on what they understood. | Obtain a retrospective interpretation with a common stimulus. Output: comment and instant, acknowledging recall bias. | Replay of the state, messages and positions; external notes. |

## 6. Technical, visual and acceptance requirements

**Actual starting point.** The repository at d47255f has a procedural GLB and three geometric tests passed in the audit. The reviewed tree does not contain the integrated application. The following items are proposed requirements. R1–R15 of the original context remain available as an extended specification for the study; this table orders their implementation according to their use in the defense.

| Priority and scope | Implementation | When it is accepted |
|---|---|---|
| Demo · P2 environment | Representative hall with light, Y-shaped pillars, roof rhythm, two didactic counters, start, signage and a robot distinguishable from the background. Local assets with recorded provenance. | From the passenger camera, the robot, A/B and the destination can be distinguished when stopping. One general screenshot and another from the kiosk document scale and legibility. Identify hypothetical measurements. |
| Demo · C02/C06 interaction | Kiosk in Spanish; choose, confirm, request guidance, stop and resume. Independent movement of the passenger; reproducible route without passing through obstacles. | The evaluator demonstrates first use with keyboard or mouse. The robot may arrive while the passenger remains at the start; in that case the system does not declare passenger success. |
| Demo · states and data science | Instruction and task ID, destination, configuration, start and end; normal, pause, loss and recovery states. Monotonic clock, help event, abandonment and attempt closure. | Reproduce independent arrival, assisted arrival, wrong destination and abandonment. Each one has an explicit result and ordered timestamps. Allow correction of the destination without erasing the previous error. |
| Demo · C04/C06 output | Separate researcher view, summary of time, errors and help. Export the session as JSON with a field dictionary. Open the timestamp that motivates the interview question. | Recompute success, time and help from the exported file and obtain the same summary. The moderator distinguishes user action, intervention and technical failure. |
| Demo · presentation | Reset to the initial state, stable configuration and local execution without internet. Passenger interface without telemetry or moderator cues. | Two consecutive runs and a cold start without network on the defense laptop. Local loading of fonts, models and scripts. |
| Support for C01/C03 | Evaluator access to the state catalogue, including errors. Keyboard control, perceptible focus, icons accompanied by text and states distinguishable without relying on color. | Document the state and a screenshot of each finding; validate at actual projection size. Inspection recorded separately from user attempts. |
| Support for C05/C07/C08 | Session and condition ID; allow observation with paper, verbalization with voice command disabled, and pairs with an identified controller. | Link questionnaire or notes to a session by code. It does not require integrated surveys, recording of conversations or multiplayer. |
| Support for C09 | Local operator in a separate view, closed responses and a start and end mark for each turn. | The passenger asks for something ambiguous, receives the clarification, and the log distinguishes input, operator decision and presented response. Label the simulated voice. |
| Support for C10 | Local replay from events and positions; pause and jump to an instant with the same message and kiosk state. | Compare the original moment and the reconstructed one. Identify which visual aspects are approximated. The log does not include audio or video by default. |

**Proposed visual and technical criterion.** Reserve detail for what the passenger needs to distinguish: silhouette and front of the robot, screen, signs and spatial references. Place the camera at a coherent height, avoid persistent occlusions and verify legibility on the classroom projection. Initial smoothness target: 60 fps at 1080p on the defense laptop. As a proposed review threshold, measure the 95th percentile of frame time during a two-minute walk and aim for ≤33 ms; record hardware, resolution and actual result. If it is not reached, reduce shadows or furniture before sacrificing legibility or telemetry. These are our own engineering targets, pending measurement.

**Minimum attempt contract.** Identify app version, scenario, session type (demo/pilot/study), condition, task, destination and attempt. Per event: order, elapsed time, actor, type and data. Include passenger and robot position with a documented interval. Time starts when the instruction is accepted; the passenger entering the zone of the correct destination after requesting guidance ends the attempt with success. Declare dwell radius and duration as assumptions. Also end by abandonment or a preset limit and record the reason. The experiment pause is counted separately from the robot stop requested within the task. Measure at ×1 speed; reserve auto-following for a marked illustrative view. Never present demonstration data as results of a study.

**Defense sequence.** Show the objective and the three families → present P2 and the instruction → inspect the first step (C02) → perform the walk and open the summary (C06) → stop at a moment and ask the neutral question (C04) → show the matrix of ten cases and the inference limit of the simulator. The patrol, the fleet control room, automatic speech recognition, an LLM, a dynamic crowd and an additional floor can wait: none of them is necessary for this sequence.

## 7. Bibliography and evidence threshold

Check of the original spreadsheet against the audited matrix: all cells of the three sheets match. **33 records: 29 bibliographic/methods and 4 about the robot.** F28 groups two standards and R01 mixes institutional attribution with a press link. The count reflects rows, not independent works or 33 direct supports for the technique sheets.

| Status kept by the original | Quantity | What it attests |
|---|---:|---|
| Located | 5 | Passage identified by Claude Desktop; pending reading by the team. |
| Index | 7 | Range or topic located through an index or catalogue; the reading of the passage is missing. |
| Pending | 16 | Page locator not closed. There may be external cross-checking of authorship or metadata. |
| Web without pages | 5 | Original classification of the medium. R02 has numbered slides. |
| Read | 0 | The 33 person-and-date cells are empty. |

**Coverage conclusion:** the 15 techniques have at least one identifiable lead; no technique sheet yet attests, field by field, its twelve contents. Sources R01–R04 support context; F26–F27 provide precedents; a repertoire entry, an HRI review and a method original have different functions. Priorities: complete the specific standards source and the rule inspected in C03, the general interview method, the field/contextual distinction, the Spanish version of SUS and the retrospective procedure. Figures for participants or time require appropriate evidence or an explicit planning estimate. Avoid transferring a figure from one study to all uses of a technique.

**Desktop closure rule.** In a new working version, for each claim record sheet/field, paraphrase, work and edition, printed locator, section or figure, person and date. For the technique sheets the professor asks for pages. For robot data, an institutional HTML note can be cited by subsection. The external checks of the annex update the audit and do not change the reading status of the Excel.

## 8. Division of work

1. **Fabricio** has approved the scenario, the 4/6/5 selection, the ten cases and the deliverable materials. The date/duration of the defense, the projection equipment and whether there will be a voluntary pilot remain to be set.
2. **Claude Desktop** drafts technique sheets 01 and 02 as samples, with specific pages, and delivers the passages pending human reading. After that review, it completes the other thirteen and the ten protocols with their limits.
3. **Claude Code in TRAE**, only after the audit of the report and Fabricio's authorization, will first implement the A/B mission in P2 with a single interactive screen condition, record the four acceptance outcomes and demonstrate restart and export. Here A/B are labels for two counters; an experimental comparison additionally requires two conditions and counterbalancing.
4. **Both teams** cross-check the vocabulary of the academic report against the actual states of the app. Code adds the specific supports in order of need; Desktop indicates which cases are described, which can be demonstrated and which data come from a real session, if there is one.
5. **Fabricio** rehearses the sequence and selects screenshots of the prototype actually built. Planned academic deliverable: academic report as PDF; presentation material: slides and local demo.

## 9. Coordination and academic progress · 1 December

**Work maintains the current version.** Each return from Desktop must identify source, technique sheet, field, new evidence and pending question. Work cross-checks the changes and incorporates them into the record. A proposal from Code is recorded as proposed until Fabricio's decision. The original Excel remains the starting snapshot: 33 rows and zero personal readings noted. New locators are recorded here to avoid repeated searches.

### New evidence for the model technique sheets

| Source and version | Printed page | Claim that can be checked | Use and scope |
|---|---|---|---|
| F10 · Nielsen and Molich (1990), CHI proceedings | 249 | The authors present the inspection of the interface by several evaluators and describe how aggregation improves coverage in the experiments studied. | Technique sheet 01, fields 2, 6, 10 and 11. The range of three to five is presented in its experimental context. [Paginated copy](https://blogs.fu-berlin.de/hci2023/files/2023/06/Nielsen-and-Molich-1990-Heuristic-evaluation-of-user-interfaces.pdf#page=1) |
| F06 · Clarkson and Arkin (2007), FLAIRS | 46, table 1 | The table presents an initial set of HRI heuristics. | Technique sheet 01, adaptation to the robot. Choose and justify which criterion can be observed in the guiding. [AAAI PDF](https://cdn.aaai.org/FLAIRS/2007/FLAIRS07-010.pdf#page=3) |
| F12 · Wharton, Rieman, Lewis and Polson, report CU-ICS-93-07 | 1–3, introduction and table 1 | The guide defines the analysis of learning by exploration and lists profile, task, correct sequence and interface as inputs. | Technique sheet 02, fields 1–3, 5 and 8. [Authors' report](https://www.colorado.edu/ics/sites/default/files/attached-files/93-07.pdf) |
| F12 · same version | 8–9, §2.3 | The evaluator examines goal, visibility, interpretation of the action and understanding of progress. | Technique sheet 02, field 8. Preserve this pagination when citing the technical report. The 1994 chapter has different numbering. |
| F12 · same version | 9–10, §2.4 | The guide details the recording of assumptions about users, required knowledge and possible design changes. | Technique sheet 02, fields 5, 8 and 9. The logistical duration of our case requires a separate estimate. |

**First drafted core, pending personal reading.** Technique sheet 01: in heuristic evaluation, several evaluators examine the interface and document difficulties that can later be consolidated. For Airport HRI Lab, it is proposed to review what signal the passenger receives when the robot stops and whether they understand how to resume guiding. Planned output: interface state, observed problem, principle applied and probable consequence. Technique sheet 02: the cognitive walkthrough studies whether a traveler using the interface for the first time can discover the next action. For "select counter → confirm → start guidance", at each step it will be reasoned what they are trying to do, whether they see the option, what meaning they would attribute to it and what signal would show them that they have progressed. Planned output: problematic step and an explanation based on an explicit assumption about the traveler. The P2 situations are our own elaboration.

### Order of work

1. **Close the two model technique sheets first.** Desktop completes the 12 fields of 01 and 02 making use of the passages above and those already located in F02. Fabricio reads the pages used and checks the paraphrases. Work reviews whether each claim has support and whether it is understandable in a defense.
2. **Resolve the gaps that affect the cases.** For C03, a methodological source and a normative keyboard/focus criterion; C04, pages on the semi-structured interview in the F24 chapter; C05, SUS and a documented Spanish version; C06 and C09, pages of F07/F08 on measures and operator; C10, a specific page for the retrospective review. Record each additional incorporation separately from the 33 initial IDs.
3. **Complete the coverage of the 33 entries and the other 13 technique sheets.** Keep the individual audit of the annex; for each source, classify function, edition, useful passage, access and human reading. If it only provides context, identify the context claim. Complete groups 03–04, 05–10 and 11–15. Record separately any claim that remains supported only by an index, abstract or catalogue.
4. **Move on to the ten cases and the presentation.** For each case, turn the technique sheet into a question, script, expected data and limit. Update the cases linked to the simulator with what can actually be demonstrated after the technical audit.

### Text for Claude Desktop

> Work on the first academic batch of Airport HRI Lab with this master document v1 and the four originals on the desktop. Return two draft technique sheets, 01 Heuristic evaluation and 02 Cognitive walkthrough, with the twelve fields in the professor's order. Reuse the locators of section 9 and of the Excel. Devote the new search to the fields without evidence, especially UCD stages, roles, times and limitations. For each claim, give ID, edition or version, printed page, subsection or table and a brief paraphrase. Keep our own decisions for the T4 example separate. When a figure depends on the project, indicate what will have to be estimated or measured.
>
> Deliver, together with the technique sheets, a table of changes with respect to the Excel containing only new evidence, corrections and blockers, and a short list of pages that Fabricio must read. Use "located by AI" for your checks and reserve "read" for Fabricio's personal confirmation. If a PDF is blocked, identify the source, the affected field and an alternative route. Keep the IDs of the 33 references and distinguish any additional source. Return new working files; keep the originals. The scenario, the classification and the cases are approved. Work coordinates the project and receives this batch for review.

### Pending technical audit

When the TRAE report arrives, Work will review the provenance and scope of the Aena drawings, the scale and assumptions of the digitization, the fidelity that the robot photos allow, the justification of the Blender/Python → GLB → React Three Fiber pipeline, performance, and the usefulness of the three cameras (isometric, passenger and researcher). For navigation, it will ask for evidence that obstacles, floor and destinations share coordinates with the visual scene. **Proposed extensibility test:** add a third destination through configuration and check that it appears in the selector, generates a valid route, allows the passenger's arrival and is identified in the export. The technical choice and the start of implementation require review of the report and subsequent authorization.

## Annex · Status and usefulness of each record

For each ID, the status of the original is kept, followed by the check carried out in the audit, the usefulness and the pending point. The complementary links external to the inventory serve to resolve gaps and do not increase the count of 33.

**F01 · Rubin and Chisnell** — Index in the register. Wiley confirms authors, second edition and ISBN. Pp. 16, 125 and 302–313 of the Excel are index leads. Verify per technique. The handbook describes methods and is not their origin by default. [Cross-check](https://www.wiley.com/en-es/handbook-of-usability-testing-how-to-plan-design-and-conduct-effective-tests-2nd-edition-p-9780470185483)

**F02 · Zapata Lluch** — Located in the register. The indexed copy identifies the PID and the subsection on joint walkthroughs. The UOC link could not be retrieved in this review. Cross-check it against the team's copy, particularly p. 46 and the range 33–38. Keep the year open until the edition is resolved. [Cross-check](https://www.studocu.com/es/document/escuela-de-arte-y-superior-de-diseno-de-pamplona/diseno-basico/evaluacion-de-la-usabilidad-modulo-2/74425360?origin=related-document)

**F03 · Calvo-Fernández et al.** — Located in the register. Paginated copy with the three authors and the correct PID. The description of co-discovery on pp. 59–60 was expressly checked. The UOC server denied direct access. Verify the other passages per field and avoid equating user log and longitudinal diary. [Cross-check](https://usermanual.wiki/m/6e22e3c331068239341dcd47dec277000fa0e1a408b5ad274feeb00cfa9447bd.pdf#page=1)

**F04 · Ivory and Hearst** — Located in the register. Table II, p. 476, includes co-discovery and retrospective review with the user. It is a synthesis of desktop/web interfaces. Useful for a brief definition and classification; it does not attest the complete procedure or a validation with robots. [Cross-check](https://bailando.berkeley.edu/papers/p470-ivory.pdf#page=7)

**F05 · Bartneck et al.** — Located in the register. The authors' PDF of the second edition and p. 183 make it possible to anchor the discussion of simulated interaction. Record pp. 182–183 separately and check the other locators of ch. 10 before using them. Simulation requires making explicit which construct is measured. [Cross-check](https://www.human-robot-interaction.org/wp-content/uploads/2024/08/human-robot-interaction-second-edition-compressed.pdf#page=191)

**F06 · Clarkson and Arkin** — Located in the register. AAAI PDF of FLAIRS 2007 identified. Use the conference version and choose the page of each recommendation. Visually verify the end before turning the deduction from the number of pages into read pagination. [Cross-check](https://cdn.aaai.org/FLAIRS/2007/FLAIRS07-010.pdf#page=1)

**F07 · Steinfeld et al.** — Index in the register. NASA offers the authors' text on metrics for task-oriented HRI. For pp. 33–40, distinguish proceedings and preprint. The identified open version can be used if the course format accepts its locators. Derive the metric from the T4 task. [Cross-check](https://ntrs.nasa.gov/archive/nasa/casi.ntrs.nasa.gov/20060022178.pdf)

**F08 · Riek** — Index in the register. Identity, DOI, volume 1(1) and range 119–136 corroborated. The specific page of the guidelines applied to R6 is missing. Access to the ACM record is not equivalent to having the text. [Cross-check](https://dblp.org/rec/journals/thri/Riek12)

**F09 · Kelley** — Pending in the register. ACM confirms pp. 26–41. It documents a natural language application. Use as a precedent and complete the technique sheet with Riek for the HRI design. [Cross-check](https://doi.org/10.1145/357417.357420)

**F10 · Nielsen and Molich** — Pending in the register. CHI 1990 publication, pp. 249–256. Useful as the original of the method. If a later list of ten heuristics is used, also cite the exact version applied. [Cross-check](https://doi.org/10.1145/97243.97281)

**F11 · Nielsen and Landauer** — Pending in the register. Publisher's range 206–213 located in a bibliography. The discovery model depends on assumptions. Do not transfer a universal number to experts, passengers, comparative samples or pairs. [Cross-check](https://doi.org/10.1145/169059.169166)

**F12 · Wharton et al.** — Pending in the register. The bibliographic catalogue places the chapter on pp. 105–140. The reference of report ICS 93-07 requires its own locators. Choose the version before citing the steps. [Cross-check](https://www.textbookofusability.com/references/wharton1994.html)

**F13 · Bias** — Pending in the register. The professional guide identifies chapter, editors, year and pp. 63–76. It confirms the composition with users, development and usability. The chapter still has to be read to assert its details or its equivalence with F02. [Cross-check](https://www.usabilitybok.org/pluralistic-walkthrough/)

**F14 · Beyer and Holtzblatt** — Pending in the register. The publisher confirms the first edition and a commercial date of December 1997. The register uses 1998, which is usual in references. Resolve with the copyright page/ISBN of the copy consulted. There is evidence of existence independent of OpenAlex. [Cross-check](https://www.educate.elsevier.com/book/details/9780080503042)

**F15 · Brooke** — Index in the register. Identifiable chapter, pp. 189–194 according to records. Cross-check the scoring rule and separately locate the validation of the administered translation. The chapter refers to SUS, not to any questionnaire. [Cross-check](https://doi.org/10.1201/9781498710411-35)

**F16 · Bartneck et al. · Godspeed** — Pending in the register. Springer assigns the work to volume 1 of 2009, pp. 71–81. Use 2009 in the reference of the paginated edition. Choose the subscale based on the question and document the language. [Cross-check](https://link.springer.com/article/10.1007/s12369-008-0001-3)

**F17 · Carpinella et al.** — Index in the register. DOI and proceedings pp. 254–262 corroborated. RoSAS measures social attributions. Define which dimension would answer a prototype decision before adding load to the questionnaire. [Cross-check](https://dblp.org/rec/conf/hri/CarpinellaWPS17.html)

**F18 · Hart and Staveland** — Pending in the register. 1988 chapter, pp. 139–183, identified. Measure of perceived workload. Specify weighted score or unweighted variant and the time of administration. [Cross-check](https://doi.org/10.1016/s0166-4115%2808%2962386-9)

**F19 · Boren and Ramey** — Pending in the register. IEEE confirms 43(3), 261–278. Choose intervention guidelines after reading the relevant passage. Concurrent verbalization may alter task times. [Cross-check](https://ieeexplore.ieee.org/document/867942/)

**F20 · Miyake** — Pending in the register. Wiley confirms a 1986 article, pp. 151–177. It is a precedent of constructive interaction. The attribution of the origin of the co-discovery test remains pending textual proof. [Cross-check](https://onlinelibrary.wiley.com/doi/10.1207/s15516709cog1002_2)

**F21 · Rieman** — Pending in the register. ACM confirms pp. 321–326 and a workplace context. Appropriate to justify diary research. Explain the transfer to airport employees or keep it as a proposed design. [Cross-check](https://doi.org/10.1145/169059.169255)

**F22 · Dahlbäck, Jönsson and Ahrenberg** — Pending in the register. There is an article in Knowledge-Based Systems 6(4), 258–266, DOI 10.1016/0950-7051(93)90017-N, and an IUI 1993 paper, pp. 193–200. Select one version and record its own pages. [Cross-check](https://dblp.org/rec/journals/kbs/DahlbackJA93)

**F23 · Weiss et al.** — Index in the register. A university record of the USUS framework and the bibliographic range 158–165 are located. Use it to differentiate evaluation dimensions. A conceptual framework requires concrete instruments and metrics. [Cross-check](https://research.tue.nl/en/publications/the-usus-evaluation-framework-for-human-robot-interaction/)

**F24 · Jost et al. (eds.)** — Pending in the register. Springer locates the chapter on questionnaires by Rueben, Elprama, Chrysostomou and Jacobs, pp. 125–144, and the one on interviews by Bethel, Cossitt, Henkel and Baugus, pp. 145–174. Record the chapter authors and the page of the passage. [Cross-check](https://link.springer.com/book/10.1007/978-3-030-42307-0)

**F25 · Apraiz et al. · HEUROBOX** — Pending in the register. Correct the authorship to Ainhoa Apraiz, Jose Antonio Mulet Alberola, Ganix Lasa, Maitane Mazmela and Hien Ngoc Nguyen. Vol. 10, art. 1227082. The ending of the title identifies HEUROBOX. Justify the transfer from industry to passengers. [Cross-check](https://pubmed.ncbi.nlm.nih.gov/37720419/)

**F26 · Joosse and Evers** — Index in the register. Institutional copy of the two-page article located. It provides first impressions at an airport. Separate the study's setup and results from those of Incheon and Barajas. [Cross-check](https://research.utwente.nl/files/358375322/3029798.3038389.pdf#page=1)

**F27 · Triebel et al.** — Pending in the register. 2016 edition of the chapter, pp. 607–622. The repo mentions FSR 2015. Identify conference and publication separately. Example of airport guiding for comparing objectives. [Cross-check](https://ndlsearch.ndl.go.jp/books/R100000136-I1361418519469751808)

**F28 · Two ISO standards** — Pending in the register. Separate ISO 9241-210:2019 (process, §§7.2–7.5) and ISO 9241-11:2018 (definitions and concepts, iso.org/standard/63500.html). The table of contents makes it possible to check titles and start pages. The normative text of any cited requirement still has to be read. [Cross-check](https://webstore.ansi.org/preview-pages/ISO/preview_ISO%2B9241-210-2019.pdf#page=3)

**F29 · UXPA · Usability Body of Knowledge** — Web without pages in the register. Professional portal accessible by technique. Replace the home page with the specific entry, with access date. Complementary source for observation and the pluralistic method. [Cross-check](https://www.usabilitybok.org/field-study/)

**R01 · Incheon press release** — Web without pages in the register. The reference mixes institutional author and journalistic link. Primary source already retrieved, subsection ② and infrastructure paragraph. Record the Asia Business Daily news item separately with its own authorship. Also add Nate, Hankyung and Viva100 to the traceability if claims based on them are kept. [Cross-check](https://www.airport.kr/co_ko/664/subview.do?enc=Zm5jdDF8QEB8JTJGYmJzJTJGY29fa28lMkY4NCUyRjEzOTM4MSUyRmFydGNsVmlldy5kbyUzRnBhZ2UlM0QxJTI2ZmluZFR5cGUlM0QlMjZmaW5kV29yZCUzRCUyNmZpbmRDbFNlcSUzRCUyNmZpbmRPcG53cmQlM0QlMjZyZ3NCZ25kZVN0ciUzRCUyNnJnc0VuZGRlU3RyJTNEJTI2cGFzc3dvcmQlM0QlMjZ0ZW1wUm93JTNEJTI2)

**R02 · IIAC presentation** — Web without pages in the register. Author identified on the cover as Eun Jeong SEO, IIAC. Slides labeled 11–12, chapter on the introduction plan. Use PDF + labeled number or title. Change the "Web without pages" label in the next version. [Cross-check](https://thedocs.worldbank.org/en/doc/f286ce927d9766f0be0aeb574298867a-0350012026/original/1-3-Incheon-Airport-Corporation-presentation.pdf#page=21)

**R03 · Kyunghyang Shinmun** — Web without pages in the register. Identifiable article on the withdrawal of AirStar. Separate the 14 previous units, the renewal forecast and the May deployment data. Cite the personal author when available. [Cross-check](https://www.khan.co.kr/en/article/202601091548487/)

**R04 · ZDNet Korea** — Web without pages in the register. Identifiable July article on Selvas AI and the supplier Clobot. There is evidence of the wake word in robots called AirStar by the source. An unambiguous technical correspondence with the May model and fleet is missing. [Cross-check](https://zdnet.co.kr/view/?no=20260720134724)


**Complements already identified.** [Retrospective, Van den Haak et al.](https://www.tandfonline.com/doi/abs/10.1080/0044929031000) · [General interview handbook, Brinkmann and Kvale](https://us2.sagepub.com/en-us/nam/node/57995/print) · [HRI chapter index on Springer](https://link.springer.com/book/10.1007/978-3-030-42307-0).
