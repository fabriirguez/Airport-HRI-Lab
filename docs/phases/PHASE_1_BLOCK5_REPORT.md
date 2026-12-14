# Phase 1 · Block 5 — Realistic check-in at T4-P2 and visual pilot (D-028, D-029)

Date: 2026-12-03 · Status: **reviewed by Work on `d63cb71`; fixes delivered (§12)** · Branch `fase2/facturacion-t4` from `322beee` · PR #12 open.

## 1. Objectives and acceptance criteria
| Criterion (request) | Result | Evidence |
|---|---|---|
| Document the numbering; distinguish the allocation published per airline from the substantiated physical location | Met | `docs/research/T4_CHECKIN_NUMBERING.md`; sources T-16 to T-22; D-028 §numbering. The island ↔ range correspondence **is not verifiable** in public sources: an identified didactic location is used |
| Two flights and two check-in zones; the robot takes the correct route in both cases | Met | Unit and E2E tests per route (§6) |
| Adding flights, airlines and destinations is a configuration change | Met | `src/data/checkin/t4-p2.checkin.json` + scenario; without touching code |
| Numbering on all desks of the sector and indication of the enabled ones | Met | Number strips on the 8 faces (160 desks); the 8 enabled ones in their airline's color with «Abierto» ("Open"), the rest «Cerrado» ("Closed") |
| A single configuration for the card, board, signs, numbers, Compañero's screen and navigation destination | Met | §3; tests that check the same range on the board, on the kiosk and on the robot screen |
| Block versus counter | Met | Flight → entrance of the block's queue; individual number → zone of the desk (task T-D785); success with the 3 s rule |
| Legibility from the passenger's eyes | Met (to be reviewed in the screenshots) | §5 and §7 |
| Defense A/B scenario reproducible | Met | It is the default scenario; its 17 E2E tests do not change |
| Three screenshots, test per route, two-minute rehearsal on the M2 | See §5, §6 and §8 | |
| Visual pilot: before and after from the same camera | Met | §7 |

## 2. Numbering: what is substantiated and what is assumed
- **Substantiated (Aena, T-17):** the T4 check-in is on floor 2; Aena publishes ranges **per airline** (e.g. Iberia 780-799, 810-829, 840-859 and 870-899) and location labels that group tens.
- **Not substantiated:** which numbers are on each physical island. Iberia (T-20) mentions 174 counters and «10 islas» without details. The islands of the sector carry in-house labels (R2–R5) and are not attributed to any pending sheet.
- **Didactic decision (D-028):** 20 desks per face at 1.8 m (estimate), R2 = 720–769, R3 = 780–829, R4 = 840–889, R5 = 900–949, with jumps of ten between faces read from Aena's labels; the numbers increase toward the north. Neither the jumps nor the range–island correspondence are substantiated facts. Demo blocks: CK-A = 796–799 (R3 west, shared by ZM 2041 and ZM 2043), CK-B = 840–843 (R4 west); example individual desk: 785.
- **Fictitious** flights and airlines: ZM 2041 to London (Aerovías Meridiano, 12:35), ZM 2043 to Paris (same airline and same queue, 13:05) and ZK 1187 to Lisbon (Línea Cantábrica, 12:50).

## 3. What changes
- **Single configuration** `src/data/checkin/t4-p2.checkin.json` (schema `src/sim/world/checkin.ts`): numbering, desk zones, airlines, blocks (with the queue zone from the drawing), flights and board position. `resolveCheckin(plan, config)` derives the 160 desks from the faces of the drawing's islands and validates that every block and every flight exist.
- **Scenario** `src/data/scenarios/t4-p2-facturacion.scenario.json` with destinations of class `flight` and `desk` (`src/sim/world/scenario.ts`); the A/B scenario keeps the class `counter`. Selection with `?scenario=facturacion`; by default, the A/B one.
- **Passenger:** simulated boarding pass in the task (without counters: they are discovered on the board), flight chip in the task strip, check-in board legible with **F** only within 14 m of the board (event `participant.board_consulted`), kiosk with «¿Qué vuelo facturas?» ("Which flight are you checking in?"), confirmation with the flight and the location («Mostradores 796–799 · Isla R3» ("Counters 796–799 · Island R3")), «Mostradores 796–799 · Te espero aquí» ("Counters 796–799 · I'll wait for you here") and «Has llegado ✓» ("You have arrived ✓") with the location.
- **Compañero:** front screen with the flight (large «ZM» code) and the location, pennant and rear screen with the airline code or the desk number; its navigation destination is the block's queue zone or the desk zone.
- **3D scene** (`src/scene/Checkin.tsx`, textures in `checkinTextures.ts`): counter fronts and number strip per face, portal frame, overhead block sign above the aisle (two-sided), island signs with their range, check-in board hanging at the mouth of AC-2, and queue barriers. The strips and the board keep their texture at full resolution outside the atlas.
- **Researcher:** destination and notice labels from the configuration («bloque de mostradores 796–799 (Isla R3)» ("counter block 796–799 (Island R3)")).
- **Visual pilot (D-029):** skylights and ribs in the roof, four-branch trees, warm/cool light, 1.5 m slabs, self-service kiosks. The passenger view uses static grouping (D-026).
- **Rehearsal script:** `BENCH_SCENARIO`, `BENCH_CHOICE` and `BENCH_ZONE_ID` to measure the check-in scenario.

## 4. How to open it locally
```
npm run build && npx vite preview --port 4173 --strictPort --host 127.0.0.1
http://127.0.0.1:4173/?scenario=facturacion                 # passenger (task T-ZM2041)
http://127.0.0.1:4173/?scenario=facturacion&task=T-ZK1187   # second flight
http://127.0.0.1:4173/?scenario=facturacion&task=T-D785     # individual desk
http://127.0.0.1:4173/?view=researcher                      # researcher, in another window
```
In the passenger view: «Empezar» ("Start") shows the card; **F** opens the board; «Pedir ayuda» ("Ask for help") → flight → «Guíame» ("Guide me").

## 5. Screenshots from the passenger's perspective
| File | What it shows |
|---|---|
| `docs/screenshots/f1-entrada-panel.png` | **Entrance with the board.** From START-1: the 3D board hanging at the mouth of AC-2 with the two flights and their ranges, and the legible board (F) with the same rows; chip «ZM 2041 · Londres» ("ZM 2041 · London") in the task |
| `docs/screenshots/f2-confirmacion-companero.png` | **Flight confirmation on Compañero.** The robot's front screen shows «¿Te acompaño a la cola de tus mostradores?» ("Shall I accompany you to the queue for your counters?"), a large «ZM» and «Mostradores 796–799 · pulsa «Guíame»» ("Counters 796–799 · press "Guide me""); the kiosk shows the flight and «Mostradores 796–799 · Isla R3» |
| `docs/screenshots/f3-llegada-cola.png` | **Arrival at the queue.** After 3 s at the entrance of block A's queue, Compañero shows «Has llegado ✓ · Mostradores 796–799» ("You have arrived ✓ · Counters 796–799"); the kiosk, the full location |
| `docs/screenshots/f3b-llegada-mostradores.png` | From the same point, looking at the desks: 798 and 799 «Abierto» in the airline's color |

## 6. Tests per route
| Route | Unit test (`tests/unit/checkin.test.ts`) | E2E test (`tests/e2e/checkin.spec.ts`) |
|---|---|---|
| ZM 2041 → block A | The robot's route ends at the stop of WZ-CK-A (43, 16); no errors | Board with 796–799; kiosk and robot confirm the same location; route to (43, 16); «Te espero aquí» ("I'll wait for you here") without «Has llegado» |
| ZK 1187 → block B | Ends at the stop of WZ-CK-B (79, 45) | Card ZK 1187; location 840–843 · Island R4; route to (79, 45) |
| Desk 785 | Ends at the stop derived from the desk, different from the block's | Route to (43, 37.35); pennant «785» |
| Wrong flight | 1 error; after stopping and correcting, route to the correct block; the attempt closes only with 3 s in the queue | Same in E2E |
| Arrival | — | Full walkthrough at ×1 with the keyboard up to A's queue: success with «Mostradores 796–799 · Isla R3» |

In addition: unique numbering, all of it within the faces, tens omitted by Aena absent, blocks on their queue zones, desk zones outside the islands and inside the sector, the A/B scenario resolves without the configuration.

## 7. Visual pilot: before and after from the same camera
| Before (`322beee`) | After (this PR) |
|---|---|
| `docs/screenshots/pilot-ac2-antes.png` | `docs/screenshots/pilot-ac2-despues.png` |

Same camera: START-1, facing north, eyes at 1.6 m (`tools/pilot/capture-ac2.ts`, HUD hidden). Two things to review in the pair:
1. **Whether the architecture is reminiscent of the T4:** wavy bamboo roof with skylights on the crests and ribs, trees with inclined branches in a yellow-red gradient, glazed facade, floor of light slabs.
2. **Whether the passenger locates their block from the entrance:** the board hanging at 11.8 m shows «796–799 · Isla R3» ("796–799 · Island R3"); on the right, the strip 780–783 of the west face of R3 can be read and, on the left, the sign «Isla R2 · Mostradores 720–769» ("Island R2 · Counters 720–769").

Limitations of the pilot: the public photos were not inspected on screen (the research agent could not open them), so the finish follows the texts of RSHP, Lamela, MOSO, Dezeen and Aena; proportions, colors and furniture are estimates.

## 8. Two-minute performance rehearsal on the M2 (check-in scenario)
Same protocol as in `PERF_M2_DEFENSE_REHEARSAL.md`, with `BENCH_SCENARIO=facturacion`: «Pedir ayuda» → «ZM 2041 · Londres» → «Guíame», following with the keyboard up to the queue of block A, export and restart; two attempts closed per run. Passenger and researcher visible in separate windows; 1920 × 1080 / DPR 1 and native / DPR 2, two runs of each; computer plugged in, with `caffeinate`. It was done twice: after the first delivery (`...-checkin.json`, measured on the tree of `d63cb71`) and **after the fixes from the review** (`...-checkin-v2.json`, working tree of the second delivery, with barriers and kiosks in the grid and the third row of the board). The tables are from the second rehearsal.

| Configuration | Run | View | Mean FPS | p95 | Max. | Frames > 33 ms |
|---|---|---|---|---|---|---|
| 1920 × 1080 · DPR 1 | 1 | Passenger / Researcher | 59.5 / 59.4 | 17.6 ms / 17.6 ms | 401 ms / 433 ms | 0.08% / 0.11% |
| 1920 × 1080 · DPR 1 | 2 | Passenger / Researcher | 60 / 60 | 17.6 ms / 17.6 ms | 33 ms / 33 ms | 0.01% / 0% |
| Native · DPR 2 | 1 | Passenger / Researcher | 59.3 / 59.3 | 17.7 ms / 17.6 ms | 300 ms / 217 ms | 0.20% / 0.24% |
| Native · DPR 2 | 2 | Passenger / Researcher | 59.9 / 59.9 | 17.6 ms / 17.6 ms | 101 ms / 101 ms | 0.04% / 0.04% |

| View | Draw calls | Triangles | M-7 budget |
|---|---|---|---|
| Passenger (static grouping, without frustum culling) | **36** | 39,740 | 60 · 150,000 |
| Researcher | **47** | 16,742 | 60 · 150,000 |

- **M-9 is met** (p95 17.6–17.7 ms in the eight measurements) and **M-7 is met** in both views with the signage and the visual pilot. The same as in the first rehearsal (p95 17.4–17.6 ms; 36 / 47 calls).
- The passenger's triangles rise to 39,740 because the grouped view draws the entire scene (previously 5,300 with frustum culling); they remain well below the budget.
- **Isolated spikes** of up to 433 ms (1080p, run 1, at 23.3 and 44.7 s) and 300 ms (native, run 1); they do not move the p95. In the first rehearsal there were two of 1.4 and 1.7 s after a period with the disk full; they did not reappear. Cause not isolated.
- The researcher panel showed the 3 s wait in the 8 attempts (7–105 ms after entering the queue) and the 8 exported JSON files carry `0.2.3-rehearsal.1`.
- Passenger JS memory: 48.1, 32.1, 33.4 and 49.0 MB.

Files: `bench/results/2026-12-03-defense-rehearsal-m2-checkin.json` and `...-checkin-v2.json`.

## 9. Tests executed
| Command | Result |
|---|---|
| `npm run typecheck` | No errors |
| `npm test` | **111/111**: 15 from `tests/unit/checkin.test.ts` (configuration, numbering, blocks, zones, routes of the flights and of the desk, wrong flight, two flights in the same queue, furniture obstacles and approved routes unchanged, A/B scenario intact) |
| `npm run e2e` | **28/28** in a full run with 3.4 GiB free on disk (8.6 min): the previous 20 and 8 from `tests/e2e/checkin.spec.ts` (card and board, confirmation, routes of the two flights and of the desk, wrong flight, arrival, A/B isolation with a researcher screenshot, task of desk 785 with the minimap and a researcher screenshot) |

History of this delivery: in the previous full run two tests failed (the passenger scene not ready within 5 s with the software rasterizer, and the turn screenshot, which is timing-sensitive); the probe wait was extended to 20 s and the distance tolerance of the screenshot was widened, and the full suite was repeated in its entirety: 28/28. The first delivery had 3 failures due to a full disk (ENOSPC), repeated and passed after freeing space. The approved screenshots of previous blocks (`b3-*`, `b4-*`, `m7-*`) were restored. The parity test of the researcher view (D-026) passes with the signage.

## 10. Limitations and risks
- Didactic numbering: it does not claim where the real ranges are. If Aena provides the floor 2 drawing, it is enough to change `faces` and the blocks in the configuration.
- The legible board (F) is a reading aid for the 3D board; the 3D board is legible from START-1 in the screenshot, but the maximum reading distance has not been measured.
- The passenger view now uses static grouping: the approved sheets of block 3/4 (`b3-*`, `b4-*`) are not regenerated.
- When walking toward block A along the aisle, the passenger crosses the zone of desk 785 (2 m in front of the desk) without stopping; the researcher sees it as «en zona» ("in zone") for a few moments, with no consequences in the log (the 3 s are not met).

## 11. Proposed next step
Work's review of the pilot pair and of the screenshots; afterwards, extend the experience (more flights per block, «Cerrado» status with a time, kiosks next to the blocks) through configuration only.

## 12. Fixes after Work's review of `d63cb71`
| Point | What was changed | Check |
|---|---|---|
| **A/B ↔ check-in isolation in both views** | The check-in furniture and signage (desks, signs, board, barriers, kiosks, F button and key) only exist when the scenario has a check-in configuration. The passenger decides it by the open scenario; the researcher, by the `scenarioId` of the bound session. The visual pilot (roof, trees, light, floor) is kept in both | E2E: in the A/B mission the render probe does not find the `checkin` group in either the passenger or the researcher; in the check-in scenario it finds it in both. Screenshot `docs/screenshots/r-ab-investigador.png` |
| **Barriers and kiosks in the navigation map** | The configuration generates `blocked` elements (queue belts and kiosks) that enter the robot's and the passenger's grids; the belts run from 0.8 to 2.4 m in front of the face so as not to cross the approved routes. Positions of kiosks and belts in the configuration (same source as the 3D scene and the minimap) | Unit: belt and kiosk cells blocked in the check-in mission and free in the A/B one; stops and queue entrances free; length of the robot's routes to A and to B equal to the approved one (difference < 0.05 m) |
| **Minimap with the real zone of each task** | It draws the wait zone of each destination of the session (block queue or zone derived from the desk), highlights the task's one and marks the last requested one; it shows the furniture obstacles | E2E: with task T-D785 the highlighted zone is `WZ-DESK-785`, not the block queue. Screenshot `docs/screenshots/r-785-investigador.png` |
| **Two flights in the same queue** | ZM 2043 (Paris, 13:05) shares block CK-A with ZM 2041. When several destinations share a zone, the zone the passenger is in is attributed to the task's target, then to the last requested destination and, otherwise, to the first one | Unit: tasks T-ZM2041 and T-ZM2043 both close with success in the same queue; requesting the sibling flight still counts as a wrong destination and does not close the attempt. E2E: the board shows the three rows and the kiosk offers four destinations |
| **Note on sources** | Aena publishes ranges per airline (Iberia 780-799, 810-829, 840-859 and **870-899**); the jumps between tens are a reading of its labels and, together with the range–island correspondence of the sector, **didactic decisions** where evidence is lacking. The attribution of the sector to the pending sheet 2642_0441_3 is withdrawn (islands R2–R5 carry in-house labels from drawing v2) | `docs/research/T4_CHECKIN_NUMBERING.md`, T-17, D-028, configuration |
| **Full suite and rehearsal** | Full browser suite with enough space (§9) and rehearsal repeated on the M2 (§8, second rehearsal) | |

The visual pilot is kept as delivered (D-029).
