# Compañero · visual states

Generated from [data/companero.states.json](data/companero.states.json): for each variant the real `setState()` of `buildConceptB` is called (destination «A», options «Mostrador A» ("Counter A") and «Mostrador B» ("Counter B")) and the materials and the screen texts are read. The screen texts and the label are those of the simulator, which is in Spanish. Sheet: [ROB-007](sheets/ROB-007.pdf). Mapping to the simulation: `robotLookFor` in `src/apps/shared/robotLook.ts`.

| Variant | Description | Ring (emission × intensity) | Grip | Pennant | Arc | Front screen | Rear screen | Label | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| `idle` | Idle (screen with «Pedir ayuda» ("Ask for help")) | #ffe0d6 × 0.25 | 1.2 | — | — | Hola. ¿Te acompaño? · [Pedir ayuda] | Asistente de guía · Airport HRI Lab | Pedir ayuda | [front](../renders/webgl/companero_idle_front.jpg) · [back](../renders/webgl/companero_idle_back.jpg) · [GLB](../models/robot/companero_idle.glb) |
| `idle-oral` | Idle · C09 oral request | #ffe0d6 × 0.25 | 1.2 | — | — | Hola. ¿Te acompaño? | Asistente de guía · Airport HRI Lab | Pide ayuda hablando | [front](../renders/webgl/companero_idle-oral_front.jpg) · [back](../renders/webgl/companero_idle-oral_back.jpg) · [GLB](../models/robot/companero_idle-oral.glb) |
| `help` | Ask for help · choose destination | #ff6a4d × 0.9 | 1.2 | — | — | ¿A qué mostrador vas? · [Mostrador A] [Mostrador B] | Atendiendo · Un momento | Pedir ayuda | [front](../renders/webgl/companero_help_front.jpg) · [back](../renders/webgl/companero_help_back.jpg) · [GLB](../models/robot/companero_help.glb) |
| `help-confirm` | Ask for help · confirm destination | #ff6a4d × 0.9 | 1.2 | — | — | ¿Te acompaño a este mostrador? · A · Mostrador A · pulsa «Guíame» | Atendiendo · Un momento | Pedir ayuda | [front](../renders/webgl/companero_help-confirm_front.jpg) · [back](../renders/webgl/companero_help-confirm_back.jpg) · [GLB](../models/robot/companero_help-confirm.glb) |
| `guiding` | guiding | #ff6a4d × 1.2 | 0.15 | «A» #ff6a4d | — | Vamos al Mostrador A · Pulsa «Detener» en la pantalla | Sígueme · A · Mostrador A | Pedir ayuda | [front](../renders/webgl/companero_guiding_front.jpg) · [back](../renders/webgl/companero_guiding_back.jpg) · [GLB](../models/robot/companero_guiding.glb) |
| `paused` | paused | #f2b134 × 1.2 | 0.15 | «A» #ff6a4d | — | Me he detenido · Pulsa «Reanudar» para seguir | Parado · A · Mostrador A | Pedir ayuda | [front](../renders/webgl/companero_paused_front.jpg) · [back](../renders/webgl/companero_paused_back.jpg) · [GLB](../models/robot/companero_paused.glb) |
| `follow_wait` | follow_wait | #f2b134 × 1.2 | 0.15 | «A» #ff6a4d | — | Te espero aquí · A · Acércate para continuar | Te espero aquí · A · Mostrador A | Pedir ayuda | [front](../renders/webgl/companero_follow_wait_front.jpg) · [back](../renders/webgl/companero_follow_wait_back.jpg) · [GLB](../models/robot/companero_follow_wait.glb) |
| `blocked` | blocked | #f2b134 × 1.2 | 0.15 | «A» #ff6a4d | — | Hay alguien delante · Me detengo hasta que quede libre | Parado · A · Mostrador A | Pedir ayuda | [front](../renders/webgl/companero_blocked_front.jpg) · [back](../renders/webgl/companero_blocked_back.jpg) · [GLB](../models/robot/companero_blocked.glb) |
| `waiting` | waiting | #ff6a4d × 1.2 | 0.15 | «A» #ff6a4d | #ff6a4d | Mostrador A · Te espero aquí · A | Mostrador A · Te espero aquí · A | Pedir ayuda | [front](../renders/webgl/companero_waiting_front.jpg) · [back](../renders/webgl/companero_waiting_back.jpg) · [GLB](../models/robot/companero_waiting.glb) |
| `arrived` | arrived | #3bb273 × 1.2 | 0.15 | «✓» #3bb273 | #3bb273 | Has llegado ✓ · Mostrador A | Has llegado ✓ · Mostrador A | Pedir ayuda | [front](../renders/webgl/companero_arrived_front.jpg) · [back](../renders/webgl/companero_arrived_back.jpg) · [GLB](../models/robot/companero_arrived.glb) |

## Mission → appearance mapping (`robotLookFor`)

| Simulation state | Variant |
|---|---|
| Attempt open, robot `idle` | `idle` |
| Panel in «choose» or «confirm», or robot `interact` | `help` (`help-confirm` when confirming) |
| Robot `guide` | `guiding` |
| Robot `paused` | `paused` |
| Robot `waiting_passenger` (adaptive following, optional) | `follow_wait` |
| Robot `blocked` (collisions, optional) | `blocked` |
| Robot `arrived` (it has arrived; the passenger has not yet completed the 3 s) | `waiting` |
| Attempt closed successfully | `arrived` |
| C09 session (`control = wizard`) | oral variant (`idle-oral`); the scripted reply is shown in `help` |

During a correction (the passenger chooses again with an active route), the front screen follows the panel (`help`) while the rear screen, the pennant, the ring and the arc keep the active route (D-025).
