# Limitations and pending items at closure (block 10, 2026-12-11)

Single list. Each item states what is missing, why, and where it is documented. References to blocks point to `docs/phases/`.

## Pending items for people
| Pending item | Who | Where |
|---|---|---|
| Manual check with VoiceOver of the panels and notices (task, selection, confirmation, waiting, recovery, success; especially the announcement of «Reanudar» ("Resume")) | Fabricio, before the defense | Protocol of about 10 minutes in `PHASE_2_BLOCK8_REPORT.md` §4.2 |

## Scope not built (agreed or postponed)
- **Specific functions for pairs** (C08, F2-6: `controller` field, pair sheet) and **crowding with extras** (F2-7): they were not built. Co-discovery remains possible with two people, a controller identified by the moderator and external recording of the conversation.
- **Modality condition for think-aloud** (C07, F2-5): the touch/click condition with voice command disabled does not exist; there is only the screen (by default) and, in C09, an oral request with a written response. Nor is language a condition.
- **Moderator notes with timestamps and jump to a mark** (F2-4): the moderator has help, abandonment, restart and export.
- **Patrol and supervision** (Phase 4): postponed by the Maestro.
- **Moderator and operator instructions as a standalone document** (F5-2): the README and the views carry the instructions, but there is no separate manual.

## Limits of the simulator
- **Voice:** there is no audio, recording or recognition. In C09 the operator listens to and simulates the voice; the transcriptions are the operator's and the turn marks are manual, not speech times.
- **C09 latencies:** the decision latency and the presentation latency are measured in wall-clock time from the manual end-of-turn mark. The presentation confirmation is given by the passenger's HTML panel; the robot's 3D screen is not measured, and there is no proof that the participant read the response.
- **Player:** it does not re-simulate. Between pose samples (200 ms) it interpolates in a straight line; the planned route, the 3 s wait timer, the participant's camera and the key presses are not in the file and are not reconstructed; the remaining distance is estimated in a straight line. **Texts:** only in files from versions `0.3.0-b8` and `0.4.0-b9` are they the ones the participant saw; with earlier files (including the reference `8a91a40`, which shares the floor plan but has a different interface) the player warns about it and shows the current texts, which are not historical evidence. **Files without `poses[].attempt`** (prior to block 6): the attempt of each pose is reconstructed from the restarts; the sample taken at the instant of a restart is not used. The file's configuration (scenario, check-in, C09 script) is checked by hash: a different configuration with the same identifier is rejected; a file without hashes (prior to block 6) is loaded with a statement that it could not be verified.
- **Restart and poses:** the file samples poses every 200 ms and not at the instant of the restart; the player places the robot and the passenger at the start point: exact at the instant of the restart and only "held" until the first sample of the new attempt, because the participant may have started to move.
- **Movement before «Empezar» ("Start"):** since `0.3.0-b8` the passenger does not move until «Empezar» is pressed. In the academic reference `8a91a40` and up to `0.2.3-rehearsal.1` the passenger could walk behind the card, so the attempt could start from another position.
- **Adaptive following and collisions:** configurable assumptions (6 m / 2 s, 3 m / 1 s, footprints of 0.275 m and 0.25 m), not specifications of the real robot.
- **Performance trial:** it measures the cost of the conditions, not the waiting cycle; its follower does not fall behind.
- **Accessibility:** review limited to declared criteria; no conformance with WCAG 2.2 is claimed. The 3D orientation task is not accessible without vision.
- **Visual finish:** procedural and estimated (D-018, D-029, D-034). T4 is recognized by its grammar (Y-shaped pillars, undulating bamboo roof, glazed facade), not by a measured reconstruction. The press photographs of the Incheon robot only guided the general finish; the robot's form is our own (D-024).
- **Robot 3D screens:** their information reaches screen readers only through the HTML panel.

## Data
- Automated test sessions carry `meta.automatedTest = true` and participant `PRUEBA-AUTOMATICA`: they are not participant data.
- Files prior to each block do not record the new fields; the CSV files give them as `unknown` (documented in `docs/DATA_DICTIONARY.md` §3).
- `meta.appVersion` is a label; the code is identified by `meta.build.commit` and the configuration by `meta.config`.

## Test environment
- The complete E2E suites have failed on timeouts when the machine was heavily loaded or went to sleep midway; the cause has not been isolated. The results reported are those of complete runs identified by commit; isolated reruns are noted as such.
- The performance trial requires mains power and `caffeinate`.
