# Compañero · estados visuales

Generada a partir de [data/companero.states.json](data/companero.states.json): para cada variante se llama al `setState()` real de `buildConceptB` (destino «A», opciones «Mostrador A» y «Mostrador B») y se leen los materiales y los textos de las pantallas. Lámina: [ROB-007](sheets/ROB-007.pdf). Correspondencia con la simulación: `robotLookFor` en `src/apps/shared/robotLook.ts`.

| Variante | Descripción | Anillo (emisión × intensidad) | Asidero | Banderín | Arco | Pantalla frontal | Pantalla trasera | Rótulo | Evidencia |
|---|---|---|---|---|---|---|---|---|---|
| `idle` | En espera (pantalla con «Pedir ayuda») | #ffe0d6 × 0.25 | 1.2 | — | — | Hola. ¿Te acompaño? · [Pedir ayuda] | Asistente de guía · Airport HRI Lab | Pedir ayuda | [frente](../renders/webgl/companero_idle_front.jpg) · [espalda](../renders/webgl/companero_idle_back.jpg) · [GLB](../models/robot/companero_idle.glb) |
| `idle-oral` | En espera · C09 petición oral | #ffe0d6 × 0.25 | 1.2 | — | — | Hola. ¿Te acompaño? | Asistente de guía · Airport HRI Lab | Pide ayuda hablando | [frente](../renders/webgl/companero_idle-oral_front.jpg) · [espalda](../renders/webgl/companero_idle-oral_back.jpg) · [GLB](../models/robot/companero_idle-oral.glb) |
| `help` | Pedir ayuda · elegir destino | #ff6a4d × 0.9 | 1.2 | — | — | ¿A qué mostrador vas? · [Mostrador A] [Mostrador B] | Atendiendo · Un momento | Pedir ayuda | [frente](../renders/webgl/companero_help_front.jpg) · [espalda](../renders/webgl/companero_help_back.jpg) · [GLB](../models/robot/companero_help.glb) |
| `help-confirm` | Pedir ayuda · confirmar destino | #ff6a4d × 0.9 | 1.2 | — | — | ¿Te acompaño a este mostrador? · A · Mostrador A · pulsa «Guíame» | Atendiendo · Un momento | Pedir ayuda | [frente](../renders/webgl/companero_help-confirm_front.jpg) · [espalda](../renders/webgl/companero_help-confirm_back.jpg) · [GLB](../models/robot/companero_help-confirm.glb) |
| `guiding` | guiding | #ff6a4d × 1.2 | 0.15 | «A» #ff6a4d | — | Vamos al Mostrador A · Pulsa «Detener» en la pantalla | Sígueme · A · Mostrador A | Pedir ayuda | [frente](../renders/webgl/companero_guiding_front.jpg) · [espalda](../renders/webgl/companero_guiding_back.jpg) · [GLB](../models/robot/companero_guiding.glb) |
| `paused` | paused | #f2b134 × 1.2 | 0.15 | «A» #ff6a4d | — | Me he detenido · Pulsa «Reanudar» para seguir | Parado · A · Mostrador A | Pedir ayuda | [frente](../renders/webgl/companero_paused_front.jpg) · [espalda](../renders/webgl/companero_paused_back.jpg) · [GLB](../models/robot/companero_paused.glb) |
| `follow_wait` | follow_wait | #f2b134 × 1.2 | 0.15 | «A» #ff6a4d | — | Te espero aquí · A · Acércate para continuar | Te espero aquí · A · Mostrador A | Pedir ayuda | [frente](../renders/webgl/companero_follow_wait_front.jpg) · [espalda](../renders/webgl/companero_follow_wait_back.jpg) · [GLB](../models/robot/companero_follow_wait.glb) |
| `blocked` | blocked | #f2b134 × 1.2 | 0.15 | «A» #ff6a4d | — | Hay alguien delante · Me detengo hasta que quede libre | Parado · A · Mostrador A | Pedir ayuda | [frente](../renders/webgl/companero_blocked_front.jpg) · [espalda](../renders/webgl/companero_blocked_back.jpg) · [GLB](../models/robot/companero_blocked.glb) |
| `waiting` | waiting | #ff6a4d × 1.2 | 0.15 | «A» #ff6a4d | #ff6a4d | Mostrador A · Te espero aquí · A | Mostrador A · Te espero aquí · A | Pedir ayuda | [frente](../renders/webgl/companero_waiting_front.jpg) · [espalda](../renders/webgl/companero_waiting_back.jpg) · [GLB](../models/robot/companero_waiting.glb) |
| `arrived` | arrived | #3bb273 × 1.2 | 0.15 | «✓» #3bb273 | #3bb273 | Has llegado ✓ · Mostrador A | Has llegado ✓ · Mostrador A | Pedir ayuda | [frente](../renders/webgl/companero_arrived_front.jpg) · [espalda](../renders/webgl/companero_arrived_back.jpg) · [GLB](../models/robot/companero_arrived.glb) |

## Correspondencia misión → aspecto (`robotLookFor`)

| Estado de la simulación | Variante |
|---|---|
| Intento abierto, robot `idle` | `idle` |
| Panel en «choose» o «confirm», o robot `interact` | `help` (`help-confirm` al confirmar) |
| Robot `guide` | `guiding` |
| Robot `paused` | `paused` |
| Robot `waiting_passenger` (seguimiento adaptativo, opcional) | `follow_wait` |
| Robot `blocked` (colisiones, opcional) | `blocked` |
| Robot `arrived` (ha llegado; el pasajero aún no ha cumplido los 3 s) | `waiting` |
| Intento cerrado con éxito | `arrived` |
| Sesión C09 (`control = wizard`) | variante oral (`idle-oral`); la respuesta del guion se muestra en `help` |

Durante una rectificación (el pasajero vuelve a elegir con una ruta activa), la pantalla frontal sigue al panel (`help`) mientras la trasera, el banderín, el anillo y el arco mantienen la ruta activa (D-025).
