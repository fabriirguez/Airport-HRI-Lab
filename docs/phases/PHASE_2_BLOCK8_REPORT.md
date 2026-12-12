# Block 8 — Keyboard walkthrough, scoped accessibility review, state catalog and inspection mode (D-032)

Date: 2026-12-08/09 · Status: **closed: technical approval from Work; PR #17 merged in `656b20d` (head `14855a7`)**. VoiceOver remains pending a manual check by Fabricio before the defense (§4.2) · Branch `fase2/b8-teclado-accesibilidad` from `f8b3ee5` (PR #16 merged) · PR #17, merged in `656b20d`.

**Versions.** The academic version is still **`8a91a40`** (`appVersion` `0.2.2-b2`, floor plan v2, A/B mission with fixed guiding). This block does not modify it. All the results in this report correspond to the new code, identified by the build commit (§6), and are stored in their own files: `b8-*` and `st-*` screenshots, axe results in `test-results/a11y/` the functional checks of the rehearsal and the performance measurements in separate files: `bench/results/…-b8-functional.json` and `…-b8-perf-ab.json` / `…-b8-perf-checkin.json` (§6). Since the review, new sessions also carry the `appVersion` label `0.3.0-b8`, approved by Work.

## 1. Assignment and result
| Item (Work's authorization, 2026-12-08) | Result | Evidence |
|---|---|---|
| 1. Merge PR #16 after checking that its head is still at `ed2e313`; D-031 accepted | Done | `gh pr merge 16 --match-head-commit ed2e313…` → `f8b3ee5`, parents `46b0fee` and `ed2e313`. D-031 marked as accepted |
| 2. Full keyboard walkthrough | Done | `tests/e2e/keyboard.spec.ts`: three walkthroughs without a mouse (§3) |
| 2. Scoped accessibility review | Done, scoped | §4: criteria examined, method and result. Three contrast failures and two design failures fixed; one not fixed (2.1.4) that requires a decision |
| 2. State catalog | Done | `docs/STATE_CATALOGUE.md`, generated from `src/apps/inspect/stateCatalogue.ts` (23 entries); `tests/unit/stateCatalogue.test.ts` |
| 2. Inspection mode | Done | `?view=inspect`; `tests/e2e/inspect.spec.ts`; screenshots `docs/screenshots/st-01.png` … `st-23.png` |
| 3. A/B and check-in walkthroughs: selection, confirmation, stop, resume, wait and recovery | Done | §3. Commit, conditions and criteria examined in §3, §4 and §6 |
| 3. Without claiming full WCAG conformance | Respected | §4 states what was examined and what was not |
| 4. Academic version `8a91a40` identified; new results kept separate | Done | Header of this report; own files |
| 5. The rehearsal stores the exact outcome of each attempt from `system.attempt_closed` | Done | `tools/bench/defense-rehearsal.ts` (`dwellChecks[].closed` and `verification.outcomes`); checked in the rehearsal of §6 |

## 2. Changes made
**Passenger panel** (`src/apps/shared/kioskModel.ts`, `src/apps/passenger/PassengerApp.tsx`):
- The panel is drawn from a pure model with the title, the texts and the buttons of each screen. Both the component and the catalog use it. The texts and the `data-testid` values do not change.
- **Focus:** after a screen change, if focus was lost along with the previous buttons or was already on the panel, it moves to the **panel** (`tabindex="-1"`, no ring). The next Tab reaches its first button. Focus is never taken away from another control.
  - **Why not the first button:** I tried it that way first and, with a mouse, the first destination appeared highlighted after pressing «Pedir ayuda» ("Ask for help"). In T-A that destination is «Mostrador A» ("Counter A"), the correct answer. Focusing the panel highlights nothing, with either mouse or keyboard.
- The panel's visible title and message form a status region (`role="status"`, `aria-atomic="true"`). The remaining distance is left outside it (§9).
- The overlaid elements go in a `.hud` container in reading order: task, controls, check-in panel, robot panel.

**Styles** (`src/styles.css`):
- Two-color focus indicator on buttons, links and fields.
- Three contrast fixes (§4).
- The task card sits above the robot panel.
- Rules for widths of 640 px or less: scrollable column and opaque top notice.
- Inspection mode styles.

**Catalog and inspection:**
- `src/apps/inspect/stateCatalogue.ts`: 23 entries, each built with the real mission.
- `src/apps/inspect/InspectApp.tsx`: index and view of each state.
- `tools/catalogue/catalogueDoc.ts`: generates `docs/STATE_CATALOGUE.md`; script `npm run catalogue`.
- `src/sim/mission/mission.ts`: exhaustive lists `ROBOT_STATES` and `KIOSK_SCREENS`, which replace the union types without changing their values.
- `src/apps/shared/kioskCopy.ts`: texts of the second-window notice, shared with the catalog.

**Rehearsal:** `tools/bench/defense-rehearsal.ts` stores the closure of each attempt (`outcome`, errors, help count, time on task, last destination requested) and counts the outcomes in `verification.outcomes`.

**New tests:**
- `tests/unit/stateCatalogue.test.ts` (27 tests).
- `tests/e2e/keyboard.spec.ts` (3).
- `tests/e2e/inspect.spec.ts` (26).
- `tests/e2e/reflow.spec.ts` (4).
- Shared helpers: `tests/e2e/a11yHelpers.ts`.

**Development dependency:** `@axe-core/playwright` 4.14.1 (MPL-2.0). It is used only in the tests and is not included in the build.

**No changes** to the simulation, the parameters, the `session@0.2` schema or the academic mission. The review of §9 adds a session field, an event and a CSV column for the shortcuts, and the `0.3.0-b8` label.

## 3. Keyboard walkthroughs
All of them use only the keyboard: Tab to reach a control, Enter or Space to press it and W/A/S/D to walk. On each focused control the test checks:
- that it is the expected button and shows the focus indicator (`:focus-visible`, 2 px ring and 3 px halo);
- that it is within the viewport and not covered by another layer (visible point with `elementFromPoint`).

An axe-core scan is also run on each screen.

| Walkthrough | Scenario and conditions | Keyboard steps | Result |
|---|---|---|---|
| R1 | A/B · fixed guiding · no collisions (default) | «Empezar» ("Start") → «Pedir ayuda» → «Mostrador B» ("Counter B") → «Cambiar» ("Change") → «Mostrador A» → «Guíame» ("Guide me") → «Detener» ("Stop") → «Reanudar» ("Resume") → follow → 3 s in the zone | `success_independent`, 0 errors |
| R2 | A/B · adaptive following | … «Guíame» → the passenger falls behind → wait. Between 3 and 4 m only «Cambiar destino» ("Change destination") is offered. At 2.4 m or less it recovers → «Reanudar» → follow → success | `success_independent`, 0 errors |
| R3 | Check-in · adaptive · collisions | F opens the check-in panel, Esc closes it, as does its button → «Pedir ayuda» → «ZM 2041 · Londres» (Londres = London) (the confirmation adds the block) → «Guíame» → «Detener» → «Reanudar» → wait → recovery → «Reanudar» → success. Then, in the researcher view, Tab to «Exportar JSON» ("Export JSON") and Enter | `success_independent`, 0 errors. The downloaded JSON carries `meta.conditions = {adaptive, on}`, the check-in configuration, the build commit and the loss, recovery, resumption and panel-lookup events |

- **Focus order:** from the panel, the first Tab reaches its first button. Walkthrough R1 also checks that Tab leaves the panel, passes through «Observar al robot (V)» ("Watch the robot (V)") and comes back: there is no keyboard trap.
- **No highlighted option:** after «Pedir ayuda», focus is on the panel and its computed outline is `none`.
- **Commit and conditions:** R1 and R3 check that `meta.build.commit` is `git rev-parse HEAD` of the tested tree (§6).

Focus screenshots:
- `docs/screenshots/b8-teclado-elegir.png` («Mostrador B» focused);
- `b8-teclado-detener.png`;
- `b8-teclado-reanudar-espera.png`;
- `b8-teclado-panel-facturacion.png`.

## 4. Scoped accessibility review
**Scope:**
- Passenger view: task card, robot panel, check-in panel, controls and notices.
- Inspection mode.
- Researcher view: only keyboard operation, contrast and reflow.

**Methods:**
- Keyboard walkthroughs (§3).
- axe-core 4.14.1 with the tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` and `wcag22aa` on each screen of the walkthroughs, on the 23 entries and on the index.
- Contrast calculation with the WCAG formula.
- Reflow tests at 320 px width.
- Code inspection.

axe-core only covers the automatable part: a scan without violations **does not demonstrate** conformance. **This review does not claim conformance with WCAG 2.2 AA.**

| Criterion (level) | How it was examined | Result in what was examined |
|---|---|---|
| 2.1.1 Keyboard (A) | Walkthroughs R1–R3; inspection index | Met: the whole task, the check-in panel and the researcher export work with the keyboard |
| 2.1.2 No Keyboard Trap (A) | Tab cycle in R1 | Met. The task card deliberately retains focus while it is a modal dialog, and it is exited with «Empezar» |
| 2.1.4 Character Key Shortcuts (A) | `tests/e2e/shortcuts.spec.ts` | Met after the review (§9.3). A checkbox, or `?shortcuts=off`, disables W/A/S/D, Q/E, F and V. Each action keeps an alternative: arrows, Shift + ←/→, buttons with Tab and Enter, and Esc |
| 2.4.3 Focus Order (A) | Element order and walkthroughs | Met: the tab order matches the visual order on wide and narrow screens. **Fixed in the review:** from «Empezar», Tab reached «Observar al robot» behind the card (§9.1) |
| 2.4.7 Focus Visible (AA) | Computed style of each focused control in R1–R3 | Met. The robot panel deliberately receives focus without a ring: it is not a control and must not highlight any option |
| 2.4.11 Focus Not Obscured (Minimum) (AA, new in 2.2) | `elementFromPoint` on each focused control, at 1440 × 900 and at 320 px | Met in what was examined. **Fixed:** at 320 px the robot panel covered the task card and its focused «Empezar» button |
| 1.4.1 Use of Color (A) | Catalog test (each robot appearance has distinct texts) and «sin color» ("no color") view | Met: the states are distinguished by text. From behind, the manual pause and the block both say «Parado» ("Stopped"); the front distinguishes them |
| 1.4.3 Contrast (Minimum) (AA) | axe-core, calculation and measurement of the rendered result | Met in what was examined after four fixes (following tables). The nodes that axe cannot decide are detailed in §4.1 |
| 1.4.10 Reflow (AA) | 320 × 568 and 320 × 256 in A/B and check-in. Researcher with a real session, opened at 320 px and narrowed from 1280 px | Met in the panels, with no horizontal scrolling or overlaps. **Fixed in the review:** the researcher panel measured 840 px after narrowing the window (§9.2). The 3D scene requires a two-dimensional layout (exception in the criterion) |
| 1.4.11 Non-text Contrast (AA) | Calculation of the focus indicator | Met: halo and ring 10.8:1 against each other; ring 18.2:1 on white and 3.8:1 on the blue button |
| 4.1.2 Name, Role, Value (A) | axe-core rules (button names, table and region roles, `aria-pressed`) | No automated violations |
| 4.1.3 Status Messages (AA) | `tests/e2e/screenreader.spec.ts`: accessibility tree and log of each change of the status region | **Status region updated and verified automatically**, also when «Reanudar» becomes available or stops being available (§9.6). **Message heard with VoiceOver: not checked**, pending for Fabricio before the defense (§4.2) |

**Contrasts fixed:**

| Element | Before | After |
|---|---|---|
| Boarding-pass card header (white at 85% on `#0d7c86`) | 4.03:1 | 4.95:1 (opaque white) |
| `system` events in the researcher view (`#2e9d57` on white) | 3.46:1 | 5.35:1 (`#1f7a43`) |
| «Velocidad de simulación» ("Simulation speed") notice (white on `#e0663a`) | 3.43:1 | 5.55:1 (`#b4441c`) |
| Buttons on robot B's 3D screens (white on coral, measured on screen) | 2.83:1 with the design colors; 3.75:1 rendered with `#c23f25` before removing tone mapping | 5.17:1 rendered (`#c23f25`, approved by Work; §9.4) |

**Contrasts checked without change** (worst case in the scene):

| Element | Contrast |
|---|---|
| Top notice | 9.9:1 |
| Task strip | 12.0:1 |
| Control hints | 10.2:1 |
| Dimmed panel text | 5.7:1 |
| Primary button | 4.75:1 |
| Flight label | 4.95:1 |

**Robot B's 3D screens.**
- **They are within scope.** The front and rear screens show text drawn as an image in the 3D scene, and the contrast criteria also apply to images of text. Being in the scene does not exclude them. The version delivered in `9266fc0` said the opposite: that was an error.
- **What was examined:** the **rendered** contrast of the front screen in close-up, in six states:
  - with buttons: welcome, choose counter and choose flight;
  - with large destination lettering: guiding, pause and recovered wait.
  - The test is `tests/e2e/robotScreen.spec.ts`; the values are in §9.4.
- **What was not examined:**
  - the rear screen, which uses the same palette but has not been measured as rendered;
  - the apparent size of the text at the following distance: at 2–3 m it is small on screen and depends on the resolution;
  - the flag and the light band, which are lit.
- **Alternatives:**
  - The texts and buttons of the front screen are also in the passenger panel, which is HTML with accessible names. It is the only means of interaction.
  - What the rear screen says («Sígueme» ("Follow me"), destination, «Parado», «Te espero aquí» ("I'll wait for you here")) is in the title and the destination of the panel.
  - The state catalog lists the texts of both screens in each state.
  - The 3D screens **have no direct alternative for screen readers**: their information arrives through the panel.

**Not examined:**
- The text alternative of the 3D scene (1.1.1): the scene is the orientation task itself (§4.2).
- Screen readers, beyond the automated check of the accessibility tree (§4.2).
- Timing Adjustable (2.2.1): the times of 3 s, 2 s and 1 s are part of the protocol.
- Pointer and gestures (2.5.x).
- Language of Parts (3.1.2).
- Touch devices.
- Browser zoom other than the tested widths.
- The robot proposals view.

### 4.1 axe-core "incomplete" results
In the final run (`834d7a4`, 40 scans), axe-core left **38 "incomplete" results, grouping 117 nodes**, all from the `color-contrast` rule. In the previous delivery there were 38 results with 126 nodes; the difference comes from the changes to the card and to the controls.
- **Reason:** axe could not determine the background color:
  - in 75 nodes, because the 3D canvas is behind them («contains an image node»);
  - in 42, because another layer overlaps them («overlapped by another element»).
- **Manual check covering each group:** the worst possible background in the scene (black under the light layers, white under the dark ones), blended with the opacity of each layer:

| Nodes | Element | Manual check | Contrast |
|---|---|---|---|
| 37 | Top notice `.disclaimer` (white on `#1f2b3a` at 88%; opaque on narrow screens) | Worst case: white scene underneath | 9.9:1 |
| 30 | Task strip `.task-strip` (ink `#1f2b3a` on white at 92%) | Worst case: black scene underneath | 12.0:1 |
| 36 | Control hints `.controls-help > span` (ink on white at 85%) | Worst case: black scene underneath | 10.2:1 |
| 12 | «Atajos de una tecla» ("Single-key shortcuts") checkbox (`label`, same background as the hints) | Worst case: black scene underneath | 10.2:1 |
| 2 | Texts of the researcher's 2D map (`svg text`) | Map background color `#f6f7f8` | «START-1» 19.6:1. The destination label, green `#2e9d57`, gave **3.22:1**: **fixed** to `#1f7a43`, 4.99:1 |

- The label of the strip's flight chip (white on the airline color) gives 4.95:1 with the lightest color, `#0d7c86`.
- With these checks, **no incomplete node is left uncovered**. The only failure found was the map label, already fixed.

### 4.2 Screen readers and VoiceOver
| Level of checking | Status | How |
|---|---|---|
| **Status region updated and verified automatically** | Checked | `tests/e2e/screenreader.spec.ts` in the final run. Chrome accessibility tree and log of each change of the region |
| **Message heard with VoiceOver** | **Not checked** | Pending a manual check by Fabricio before the defense, with the protocol in this section |

The first row does not imply the second: the fact that the region changes and is correctly marked up does not guarantee that VoiceOver reads it on time, completely or without interrupting another reading. This report **does not declare accessibility conformance**, full or partial, with WCAG 2.2.

**What has been checked** (`tests/e2e/screenreader.spec.ts`, A/B with adaptive following):
- The **accessibility tree** that Chrome exposes, at each step: task, selection, confirmation, wait, recovery, withdrawn recovery and success. On macOS, VoiceOver reads from that tree through the system.
- Each change of the panel's **status region**, logged in order with a `MutationObserver`.

**Result:**
- The task card is a modal dialog named «Tarea · intento 1» (Tarea · intento = "Task · attempt") followed by the instruction. It has the «Empezar» button.
- The panel is a region named «Pantalla del robot» ("Robot screen"). Its title and its message form a polite, atomic status region.
- The buttons have names. At the end, the «Tarea finalizada» ("Task finished") strip is another status region.
- The following are announced, in order:
  - the welcome;
  - «¿A qué mostrador vas?» ("Which counter are you going to?");
  - the confirmation;
  - «Sígueme. Mostrador A» ("Follow me. Counter A");
  - «Te espero aquí. Te has quedado atrás. Acércate para continuar.» ("I'll wait for you here. You have fallen behind. Come closer to continue.");
  - «Te espero aquí. Ya estás cerca. Pulsa «Reanudar» para seguir.» ("I'll wait for you here. You are close now. Press 'Resume' to continue.");
  - again «Te has quedado atrás…» when the recovery is withdrawn, and once more «Ya estás cerca…»;
  - the robot's arrival;
  - «Has llegado ✓ Mostrador A» ("You have arrived ✓ Counter A").
- The remaining distance is not announced, to avoid overloading. The walkthrough produced 14 distinct contents of the status region, including the initial one.
- **«Reanudar»:** its availability changes without the title changing («Te espero aquí.»). In `9266fc0` it was not announced, because the live region was only the title. Now the message is part of the region and the change is announced once.

**VoiceOver has not been run** (Work's decision: it remains pending a manual check by Fabricio before the defense).
- Checking it automatically requires enabling VoiceOver control via AppleScript on this Mac and granting automation permissions. These are the user's system settings and they ask for on-screen confirmations; with the session unattended I was not able to do it.
- The check of the tree and of the announcements verifies **what information is offered**, not **how VoiceOver says it**.
- A manual session of about 10 minutes remains pending, with this protocol:
  1. Turn on VoiceOver (Cmd+F5) in Safari or Chrome and open `/?following=adaptive`. It must read the dialog «Tarea · intento 1 Llega al Mostrador A con ayuda del robot.» ("… Reach Counter A with the robot's help.") and the «Empezar» button.
  2. Press Enter. Check that «Hola. Puedo acompañarte a tu mostrador.» ("Hello. I can accompany you to your counter.") is announced.
  3. Tab to «Pedir ayuda» and Enter. «¿A qué mostrador vas?» is announced.
  4. Choose «Mostrador A» and then «Guíame». The confirmation and «Sígueme. Mostrador A» are announced.
  5. Stand still until the robot waits. Approach with ↑ to about 3.5 m: «Te has quedado atrás…» is announced.
  6. Approach to less than 3 m: «Ya estás cerca. Pulsa «Reanudar» para seguir.» is announced and the button appears. Step back with ↓: «Te has quedado atrás…» is announced again.
  7. Approach again, Tab to «Reanudar», follow the robot and wait 3 s in the zone. «Has llegado ✓ Mostrador A» is announced.

**Limits of 3D orientation for people who use a screen reader:**
- The 3D scene (the terminal, the robot, one's own position, the signs, the queue) **has no text alternative**.
- With a screen reader, the participant cannot know where they are, which way they are facing or where the robot is. They only receive what the panel says: the destination, that it is out of reach, that it is waiting, that someone is in front.
- Following the robot and finding the wait zone requires seeing the scene. The orientation task **is not accessible without vision** in this version, and this review does not aim to make it so.
- An alternative (description of the position, distance and direction cues, or spatial audio) would change the task and is a methodological decision.

## 5. State catalog and inspection mode
**Catalog:** `docs/STATE_CATALOGUE.md` has 23 entries (`ST-01`…`ST-23`; the prefix `S-` already identifies sources).
- They cover the 7 robot states (`ROBOT_STATES`) and the 7 panel screens (`KIOSK_SCREENS`), plus "out of reach", "success" and "waiting".
- They include the two scenarios, the two conditions of block 7 and the two recorded errors (wrong destination requested and wrong counter reached).
- Also the check-in panel, legible and far away, and the second-window notice.
- Each entry states how it is reached in a real session, the state of the robot and of the attempt, the passenger panel (title, texts and buttons) and the robot's front and rear screens. It ends with a table of appearances without color.

**The catalog test checks:**
- that each entry reaches, with the real mission, the state it declares;
- that no state or screen is missing;
- that each robot appearance has distinct texts;
- that the document matches the generated one.

**Inspection mode** (`?view=inspect`):
- Index with one link per entry, and a view of each state with the 3D scene and robot B.
- Previous and next navigation, observation view and «Ver sin color» ("View without color"), which applies grayscale to the scene and to the panel.
- **It is not a session:** it does not advance the simulation, does not take the window lock and does not open the channel with the researcher; the test checks that the researcher does not connect. The panel buttons do not act, so the state remains the cataloged one.
- Screenshots: `docs/screenshots/st-01.png` … `st-23.png` (inspection sheet) and `st-10-sin-color.png`, `st-12-sin-color.png`, `st-15-sin-color.png`.

## 6. Tests, measured commit and rehearsal
**Measured commits:**
- **`834d7a4`** (clean tree): all the corrections from the review.
- **`a229608`**: changes only the color of the destination label on the researcher map (§4.1).

| Command | Commit | Result |
|---|---|---|
| `npm run typecheck` | both | No errors |
| `npm test` | both | **200/200**: 192 earlier ones and 8 from `block8.review.test.ts` |
| `npm run e2e` full | `834d7a4` | **84/84** in one run (17.0 min, system with a load average of 3.7 at the start) |
| Specs that render the researcher view: `checkin`, `researcher-m7`, `reflow`, `mission` | `a229608` | **29/29** |
| axe-core | `834d7a4` | 40 scans, **0 violations**; 38 incomplete results with 117 nodes (§4.1) |
| Rendered contrast of the robot screen | `834d7a4` | 6/6 (§9.4) |

**Commit and conditions in the exported JSONs** (`834d7a4`):

| Walkthrough | `meta.build.commit` | `treeClean` | `meta.conditions` | `meta.input` |
|---|---|---|---|---|
| R1 (A/B, keyboard) | `834d7a4…` | yes | fixed / no collisions | shortcuts on |
| R3 (check-in, JSON downloaded via keyboard) | `834d7a4…` | yes | adaptive / collisions | shortcuts on |
| Shortcuts (`shortcuts.spec.ts`) | `834d7a4…` | yes | fixed / no collisions | `off` at the start, or `on` with two changes recorded |

**Discarded runs:**
- An overnight full run on `64595eb` gave 56/84. The system clock jumped from 01:15 to 10:23, so the machine went to sleep during the run, and almost all the failures were timeouts of 15 to 30 minutes.
- The fast failures, of a few seconds, were real: the old tests look for the task dialog by the name «Tarea» ("Task"), which the change to `aria-labelledby` had removed. Fixed in `834d7a4`.
- A later partial rerun, with a load average of 12 and on battery, timed out in two tests that later passed.
- **The cause of those timeouts is not isolated:** they coincide with the sleep and with the load.

**Performance measurements: two-minute rehearsal on mains power** (2026-12-09, 15:04–15:21):
- Measured on `309d754`, with the same code as `a229608`, a clean tree and a load average of 3.75 at the start.
- **Conditions: fixed guiding and collisions off** (the defaults), checked in `meta.conditions` of the 16 exported sessions. These measurements are **not** valid for adaptive following or for collisions on: the rehearsal with those conditions is the block 7 one on `75cd71b`.
- Passenger and researcher in separate windows, `caffeinate`.
- Two runs of each configuration in each scenario.

| Scenario and conditions | Configuration | Run | Passenger: FPS · p95 · max. | Researcher: FPS · p95 · max. | Calls |
|---|---|---|---|---|---|
| A/B · fixed guiding · collisions off | 1920 × 1080 · DPR 1 | 1 | 60 · 17.5 ms · 50 ms | 60 · 17.5 ms · 67 ms | 28 / 29 |
| A/B · fixed guiding · collisions off | 1920 × 1080 · DPR 1 | 2 | 60 · 17.6 ms · 50 ms | 59.9 · 17.6 ms · 67 ms | 28 / 29 |
| A/B · fixed guiding · collisions off | Native · DPR 2 | 1 | 59.8 · 17.6 ms · 133 ms | 59.8 · 17.6 ms · 133 ms | 28 / 29 |
| A/B · fixed guiding · collisions off | Native · DPR 2 | 2 | 60 · 17.6 ms · 33 ms | 60 · 17.6 ms · 33 ms | 28 / 29 |
| Check-in · fixed guiding · collisions off | 1920 × 1080 · DPR 1 | 1 | 60 · 17.6 ms · 18 ms | 60 · 17.6 ms · 18 ms | 36 / 47 |
| Check-in · fixed guiding · collisions off | 1920 × 1080 · DPR 1 | 2 | 60 · 17.6 ms · 50 ms | 60 · 17.6 ms · 66 ms | 36 / 47 |
| Check-in · fixed guiding · collisions off | Native · DPR 2 | 1 | 59.9 · 17.6 ms · 100 ms | 59.9 · 17.6 ms · 100 ms | 36 / 47 |
| Check-in · fixed guiding · collisions off | Native · DPR 2 | 2 | 60 · 17.6 ms · 49 ms | 60 · 17.6 ms · 49 ms | 36 / 47 |

- **M-9 is met** in all 16 measurements: p95 between 17.5 and 17.6 ms.
- **So is M-7:** 28 / 29 and 36 / 47 calls, against the limit of 60.
- Isolated spikes of up to 133 ms, which do not move the p95.
- Passenger JS memory between 38.7 and 56.8 MB.
- Files: `bench/results/2026-12-09-defense-rehearsal-m2-b8-perf-ab.json` and `…-b8-perf-checkin.json`.

**Functional check of those rehearsals** (separate from the measurements):

| Scenario | Exported sessions | Commit in the JSONs | Clean tree | Conditions | Outcomes (`system.attempt_closed`) | 3 s wait shown to the researcher |
|---|---|---|---|---|---|---|
| A/B | 8 | `309d7548…` = HEAD | yes | fixed / no collisions, 8 of 8 | `success_independent` × 8 | 8 of 8, between 5 and 105 ms after entering the zone |
| Check-in | 8 | `309d7548…` = HEAD | yes | fixed / no collisions, 8 of 8 | `success_independent` × 8 | 8 of 8, between 5 and 86 ms |

The earlier functional check, done on battery on `c3346df` (`…-b8-functional.json`), is **not** a performance measurement and is not mixed with this table.


**Previous delivery** (`c3346df`, reviewed by Work in `9266fc0`):
- **Tests:** 192/192 unit and 72/72 E2E.
- **axe-core:** 40 scans without violations.
- **Rehearsal:** a functional check on battery, not a performance measurement.
- **Incident:**
  - An earlier full run, on the uncommitted tree, gave 71/72: the browser stopped responding for about 18 minutes in the test «rectification at B».
  - When the spec was rerun, Chrome did not start within 3 minutes.
  - Both things **coincided with a high system load**: load average of 11, `mobileassetd` at 114% CPU, cache purge with 2 GB free, an installer and a Time Machine backup.
  - With the load below 5, the spec passed 7/7 and the full suite 72/72.
  - **The cause is not isolated:** the coincidence with the load does not prove that it was the cause.
  - Trace in `.local/e2e-traces/2026-12-08-b8/`.

## 7. Questions for Work
Resolved in the review of `9266fc0`:
1. Single-key shortcuts: an option to disable them (§9.3).
2. Robot screen buttons: `#c23f25` (§9.4).
3. Label `0.3.0-b8` (§9.5).
4. Screen reader check included in this block (§4.2, §9.6).

Resolved in the review of PR #17:
1. **VoiceOver:** remains pending a manual check by Fabricio before the defense (§4.2).
2. **Robot B screens without tone mapping:** accepted.
3. **No movement before «Empezar»:** accepted as a rule of the current protocol (§9.8).

No open questions remain in this block.

## 8. Limits
- The review is scoped (§4) and relies on automated tests and calculation. There are no tests with users of assistive technologies.
- The 3D orientation task is not accessible without vision (§4.2).
- Focus moves to the panel only when what the panel offers changes. If the participant has focus on another control, for example on «Observar al robot», it stays there.
- The inspection view freezes the state. Transitions are checked in the walkthroughs and in the unit tests, not in the inspection.
- When the check-in panel is open, it covers the task strip on wide screens. This already happened before the block, and the panel closes with F or Esc.

## 9. Corrections after Work's review of `9266fc0`
### 9.1 Initial card as a modal dialog
- **Problem:** from «Empezar», Tab reached «Observar al robot», behind the modal layer.
- **Fix:**
  - The card is a dialog with `aria-modal="true"`, named by «Tarea · intento N» ("Task · attempt N") and the instruction.
  - Tab and Shift+Tab cycle only through its controls; currently only «Empezar».
  - The controls, the robot panel and the check-in panel carry `inert` while it is open.
  - Esc does not close it: the task starts only with «Empezar».
  - **In addition**, while it is open neither the shortcuts (V, F) nor movement have any effect. This is a behavior change with respect to earlier versions (§9.8). In `8a91a40` and up to `0.2.3-rehearsal.1` the passenger could walk behind the card, so the attempt could start from a position different from the starting point; since `0.3.0-b8` it always starts at the starting point.
  - In inspection mode, the ST-01 card does not retain focus, so that the inspection bar remains accessible.
- **Tests:** `keyboard.spec.ts`, one per scenario (A/B and check-in). They check Tab, Tab, Shift+Tab, Shift+Tab and Tab, always on «Empezar». They also check the `inert` attribute, that V, F, W and ↑ have no effect and generate no events, and that after «Empezar» everything is active again.

### 9.2 Researcher at 320 px
- **Cause:** reproduced by opening the view at 1280 px and narrowing it to 320 px, which is the same as what happens when zooming to 400%. The 3D canvas kept the previous 840 px (1280 − 440), and the grid's `1fr` column could not shrink below its content. When opened directly at 320 px it did not happen.
- **Fix:**
  - Columns and rows with `minmax(0, …)`.
  - `min-width: 0` and `overflow: hidden` on the 3D view.
  - Moderator buttons distributed across the row.
- **Tests:** `reflow.spec.ts`, in both cases (opened at 320 px and narrowed from 1280 px). Each one connects a real passenger session and checks that there are events in the list and that no element exceeds 320 px. Then it reaches «Exportar JSON» with Tab, presses it with Enter and validates the downloaded JSON.
- Screenshots: `b8-investigador-320-abierto.png` and `b8-investigador-320-estrechado.png`.

### 9.3 Single-key shortcuts (2.1.4)
- **Option:** checkbox «Atajos de una tecla (W/A/S/D, Q/E, F, V)» in the controls, or `?shortcuts=off` to start without them. By default they are on, as until now.
- **Keyboard alternatives** for all actions:

| Action | With shortcuts | Alternative |
|---|---|---|
| Move forward | W/S | ↑/↓ |
| Turn | A/D | ←/→ |
| Sidestep | Q/E | Shift + ←/→ (new) |
| Check-in panel | F | Its button (Tab and Enter); Esc closes it |
| Camera | V | Its button |

- Without shortcuts, the help texts and the buttons no longer mention the letters.
- **Recording:**
  - `meta.input.singleKeyShortcuts` (`on`/`off`) stores the value at the start.
  - Each change generates a `participant.shortcuts_changed` event.
  - The CSV column `single_key_shortcuts` holds the initial value; it is `unknown` in earlier files.
  - The researcher view shows the current value and, if it changed, the initial one.
  - It is an interface setting and is not included in the configuration hashes.
  - The field is additive: the schema is still `session@0.2`.
  - Documented in `docs/DATA_DICTIONARY.md`.
- **Tests:** `tests/unit/block8.review.test.ts` (4) and `tests/e2e/shortcuts.spec.ts` (2). With the option off, the letters do not move, do not turn, do not open the panel and do not change the camera; the alternatives do work. When the checkbox is toggled with Space, the events are recorded, the researcher view shows it and the JSON captures it.

### 9.4 Contrast of the robot buttons
- `#c23f25` is applied as the background of the buttons on B's screens; the rest of the palette does not change.
- **Measurement of the rendered result** (`tests/e2e/robotScreen.spec.ts`), with the front screen in close-up from the new «Pantalla del robot de cerca» ("Robot screen close-up") view of inspection mode:
  - With the scene's default ACES tone mapping, the button came out as (209, 57, 33) and the white text as (226, 226, 226): **3.75:1**, below 4.5:1 even with the approved color.
  - The terminal signs were already drawn without tone mapping. Robot B's screens and printed label now are too: a screen emits its own colors.
  - **Result:**

| State | Background | Element | Contrast |
|---|---|---|---|
| Welcome, choose counter, choose flight | (29, 31, 37) | Button (195, 63, 37) with text (255, 255, 255) | **5.17:1** |
| Guiding | (29, 31, 37) | Coral lettering (255, 107, 77) | 5.85:1 |
| Pause, recovered wait | (29, 31, 37) | Amber (243, 177, 53) | 8.75:1 |
| All | (29, 31, 37) | White title | ≥ 13:1 |

- The claim that the 3D screens fell outside WCAG because they are in the scene was incorrect. It has been corrected in §4, which delimits what was examined and its alternatives.
- Screenshots: `docs/screenshots/b8-pantalla-robot-02.png`, `-03`, `-04`, `-07`, `-10` and `-15`.

### 9.5 Version
- `meta.appVersion` = **`0.3.0-b8`**.
- Identification by commit (`meta.build`) and by configuration (`meta.config`) does not change.
- The schema is still `session@0.2`, and the readers of earlier files do not change.

### 9.6 Screen reader
- Automated check of the accessibility tree and of the announcements: §4.2.
- **Change:** the status region goes from being only the title to being the title and the message, and it is atomic. This way the change in the availability of «Reanudar» is announced, and it is read only once.
- **Real VoiceOver has not been run** (§4.2, §7).

### 9.7 Clarifications to the report
- **axe:** the "38 incomplete elements" were 38 results grouping 126 nodes. I checked this in the saved copy of the run prior to `c3346df`, with the same 40 scans; the files of the run on `c3346df` were overwritten afterwards. The details of the final delivery are in §4.1.
- **Hang:** it is described as coinciding with high load, with the cause not isolated (§6).

### 9.8 Review of PR #17
**Overlap between the controls and the robot panel.**
- **Problem (Work):** in check-in, at 1280 × 720 and after «Empezar», the robot panel covered part of the «Atajos de una tecla…» checkbox.
- **Measurement:** the controls occupied a single row from the left edge and extended under the panel at these widths:

| Scenario | Widths with overlap (height 720 px) |
|---|---|
| Check-in | 641, 800, 1,024, 1,280 and 1,440 px |
| A/B | 641, 800 and 1,024 px |

- Below 641 px the single-column layout is already used (§4).
- **Fix:** the controls end before the panel. Their right edge leaves room for the panel's width, `min(330px, 100% − 32px)`, plus the margins, and whatever does not fit moves to another row that grows upward.
- **Test** (`tests/e2e/layout.spec.ts`, 13 cases). For A/B and check-in, at 641, 800, 1,024, 1,280, 1,440 and 1,920 px wide and 720 high, on the welcome screen and on the destination list, it checks:
  - that each control, the task strip and the robot panel are inside the window;
  - that they do not overlap each other;
  - that at four interior points (8 px from each corner) and at the center the visible element is the element itself.
  - There is one more case at 1,280 × 720 with the shortcuts off.
- **Check of the test:** with the previous styles, 9 of the 13 cases fail, including Work's («covered … by SECTION.kiosk»). With the fix, all 13 pass.
- **Screenshot:** `docs/screenshots/b8-controles-1280x720-facturacion.png`.

**Rule of the current protocol: no movement before «Empezar».**
- Accepted by Work. While the task card is open, the passenger does not move and neither V nor F has any effect.
- The poses prior to `participant.task_accepted` stay at the starting point.
- It applies from `0.3.0-b8` onward.
- **The academic reference `8a91a40` does not change.** In `8a91a40` and up to `0.2.3-rehearsal.1` the passenger could walk behind the card, so the attempt could start from a position different from the starting point; since `0.3.0-b8` it always starts at the starting point. The data of each version are interpreted with its own rule.
- Recorded in D-032, in `docs/DATA_DICTIONARY.md` (poses) and in the README.

**Other decisions by Work:**
- Robot B screens without tone mapping: accepted.
- VoiceOver: pending a manual check by Fabricio before the defense (§4.2).
- Rehearsal results with their conditions made explicit: §6.

**Tests in this round** (`90d3769`, clean tree): `npm run typecheck` with no errors; `npm test` 200/200; `npm run e2e` **97/97** in one full run (19.4 min), including the 13 from `layout.spec.ts`. The JSONs of the keyboard walkthroughs carry `90d3769` and their conditions: fixed / no collisions (R1) and adaptive / collisions (R3).

