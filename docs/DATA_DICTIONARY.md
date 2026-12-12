# Diccionario de datos · Airport HRI Lab

Versión del esquema: **`airport-hri-lab/session@0.2`** (bloque 6, 2026-12-08; ampliado en el bloque 7 con las condiciones de seguimiento y colisiones). Cubre la exportación JSON de una sesión y las tres tablas CSV (eventos, poses e intentos). Una prueba (`tests/unit/dataDictionary.test.ts`) falla si el simulador exporta un campo, una columna o un tipo de evento que no esté en este documento.

Convenciones:
- **Unidades:** metros (`m`), radianes (`rad`, 0 = este, π/2 = sur del plano), milisegundos (`ms`). En el CSV, la unidad va en el nombre de la columna (`_m`, `_rad`, `_ms`, `_iso`, `_utc`).
- **Relojes:** `t_elapsed` es el reloj de simulación, `t_real` el tiempo real monotónico desde el inicio de la sesión y `t_wall` la hora de pared ISO, solo informativa. Ver `meta.timeModel` y D-019.
- **Origen del dato:** cada fila de CSV lleva `origin`, que distingue los datos del participante de las métricas internas de simulación:

| Valor de `origin` | Significado |
|---|---|
| `participant` | Acción del participante |
| `robot` | Comportamiento del robot simulado |
| `moderator` | Acción del moderador desde la vista del investigador |
| `system` | Registro técnico de la aplicación |
| `sim` | Medida de la simulación (poses) |
| `derived` | Calculado a partir del registro de eventos (resumen por intento) |

- **Desconocido:** `unknown` significa que el archivo de origen no contiene ese dato, como ocurre con los campos nuevos al convertir un archivo `session@0.1`. Nunca se rellena con un valor supuesto.

## 1. JSON de sesión

### 1.1 Raíz
| Campo | Tipo | Descripción |
|---|---|---|
| `schema` | texto | Identificador y versión del esquema: `airport-hri-lab/session@0.2` |
| `meta` | objeto | Metadatos de la sesión (§1.2) |
| `params` | objeto | Parámetros efectivos de la misión (§1.4) |
| `robotHome` | objeto | Posición y rumbo de espera del robot (§1.5) |
| `attempts` | lista | Estado final de cada intento (§1.6) |
| `events` | lista | Registro de eventos en orden (§1.7) |
| `poses` | lista | Posiciones de robot y pasajero a intervalo fijo (§1.8) |
| `exportedAt.t_elapsed` | ms (simulación) | **Instante de corte** de esta exportación (revisión de `4b041ce`). Las esperas y bloqueos aún abiertos se miden hasta él en el resumen; el intento no se cierra |
| `exportedAt.t_real` | ms (real) | Instante de corte en tiempo real |
| `exportedAt.t_wall` | texto ISO | Instante de corte en hora de pared (informativo) |

### 1.2 `meta`
| Campo | Tipo | Descripción |
|---|---|---|
| `meta.sessionId` | texto | Identificador único de la sesión (una vida de la pestaña del pasajero) |
| `meta.appVersion` | texto | Etiqueta legible de la versión: `0.4.0-b9` desde el bloque 9 (`0.3.0-b8` en el bloque 8; antes `0.2.3-rehearsal.1`; la versión académica `8a91a40` exporta `0.2.2-b2`). **No identifica el código**: ver `meta.build` |
| `meta.scenarioId` | texto | Escenario usado (`t4-p2-checkin-mission-ab`, `t4-p2-facturacion`) |
| `meta.floorplanId` | texto | Plano usado |
| `meta.floorplanHash` | texto | SHA-256 del plano compilado (se conserva en la raíz de `meta` por compatibilidad con 0.1) |
| `meta.sessionType` | texto | `demo`, `pilot` o `study` (R13); una velocidad distinta de ×1 fuerza `demo` |
| `meta.automatedTest` | — | `true` en sesiones generadas por pruebas automáticas (`?test=automated`; fuerza `sessionType=demo`). **No son datos de participantes.** Bloque 9 |
| `meta.participantCode` | texto | Código del participante; nunca un nombre (R11) |
| `meta.condition` | texto | Condición experimental: `screen-only` en la misión por pantalla y `wizard-oral-request-written-response` en C09 (bloque 9). *Corregido en la fase D de documentación; antes solo citaba `screen-only`* |
| `meta.seed` | número | Semilla; hoy no hay azar y vale 0 (F1-12) |
| `meta.simSpeed` | número | Multiplicador del reloj de simulación (1 en sesiones reales) |
| `meta.createdAt` | texto ISO | Hora de pared de creación de la sesión |
| `meta.timeModel` | texto | Definición de los tres relojes |
| `meta.build` | objeto | Compilación que produjo la sesión (§1.3) |
| `meta.config` | objeto | Configuración efectiva de la sesión (§1.3) |
| `meta.conditions.following` | texto | Condición de seguimiento (bloque 7): `fixed` (guiado fijo, comportamiento histórico y por defecto) o `adaptive` (el robot espera si el pasajero se queda atrás). Copia de `params.following.mode` |
| `meta.input.singleKeyShortcuts` | texto | Atajos de una tecla de la vista del pasajero (W/A/S/D, Q/E, F, V) **al empezar la sesión** (bloque 8): `on` (por defecto) u `off` (`?shortcuts=off` o la casilla «Atajos de una tecla»). Los cambios posteriores son eventos `participant.shortcuts_changed`. Es un ajuste de interfaz, no un parámetro de simulación: no entra en los hashes de `meta.config` |
| `meta.conditions.collisions` | texto | Condición de colisiones (bloque 7): `off` (por defecto, las huellas pueden solaparse) u `on` (sin solapamiento; el robot se detiene ante el pasajero). Copia de `params.collisions.mode` |
| `meta.conditions.control` | texto | Control del diálogo del robot (bloque 9, D-033): `scripted` (pantalla, por defecto) o `wizard` (C09, Mago de Oz: un operador oculto elige respuestas de un guion cerrado) |
| `meta.conditions.channel` | texto | Canal de la interacción: `screen` (por defecto) u `oral_request_written_response` (C09: **interacción mixta**; la petición es oral y la escucha el operador, la respuesta es escrita en la pantalla del robot). Sin reconocimiento de voz ni LLM: la comprensión de la voz es **simulada** por el operador (R12) |

### 1.3 Identidad de compilación y de configuración (nuevo en 0.2)
| Campo | Tipo | Descripción |
|---|---|---|
| `meta.build.commit` | texto | Commit completo de git (40 hex) con el que se construyó el paquete, o `unknown` |
| `meta.build.builtAtUtc` | texto ISO (UTC) | Fecha y hora de la compilación |
| `meta.build.treeClean` | booleano o nulo | `true` si no había cambios sin confirmar al compilar; `false` si el paquete incluye cambios locales; `null` si se desconoce |
| `meta.build.dirtyPaths` | número o nulo | Número de rutas con cambios sin confirmar al compilar |
| `meta.config.scenarioId` | texto | Escenario efectivo |
| `meta.config.scenarioHash` | texto | SHA-256 del JSON canónico del escenario (claves ordenadas) |
| `meta.config.floorplanId` | texto | Plano efectivo |
| `meta.config.floorplanHash` | texto | SHA-256 del plano compilado |
| `meta.config.checkinId` | texto o nulo | Configuración de facturación usada; `null` si el escenario no la usa (misión A/B) |
| `meta.config.checkinHash` | texto o nulo | SHA-256 del JSON canónico de la configuración de facturación; `null` si no se usa |
| `meta.config.paramsHash` | texto | SHA-256 del JSON canónico de `params` |
| `meta.config.wizardScriptId` | texto | Guion C09 usado (`c09-v2`; `c09-v1` en `58df637`, la entrega anterior); `null` fuera del modo Mago de Oz (bloque 9) |
| `meta.config.wizardScriptHash` | texto | SHA-256 del JSON canónico del guion C09; `null` fuera del modo. Entra en `effectiveHash` **solo** en sesiones C09, así que el hash efectivo de las sesiones guionizadas no cambia |
| `meta.config.effectiveHash` | texto | SHA-256 de `{scenarioHash, floorplanHash, checkinHash, paramsHash}`: dos sesiones con el mismo valor usaron la misma configuración efectiva |

### 1.4 `params` (supuestos de simulación, D-005, D-016, D-018)
| Campo | Unidad | Descripción |
|---|---|---|
| `params.robotNav.footprintRadius` | m | Radio de la huella del robot para navegar |
| `params.robotNav.clearance` | m | Holgura añadida a la huella del robot |
| `params.passengerNav.footprintRadius` | m | Radio del pasajero para colisionar con el entorno |
| `params.passengerNav.clearance` | m | Holgura del pasajero |
| `params.robotMotion.cruiseSpeed` | m/s | Velocidad de crucero del robot |
| `params.robotMotion.accel` | m/s² | Aceleración y deceleración del robot. Al llegar, el robot frena con el perfil `√(2 · accel · d)`, es decir, a `accel`. La deceleración nunca supera `2 × accel` (m/s²), un tope que se alcanza al detenerse (pausa o espera) o en un giro cerrado (`src/sim/robot/robotController.ts`). *Historial: la fase D (D4) cambió esta fila para decir que la deceleración era el doble, lo que era incorrecto. D6 restablece el sentido original y precisa el tope* |
| `params.robotMotion.turnRate` | rad/s | Velocidad de giro del robot |
| `params.robotMotion.arriveTolerance` | m | Tolerancia de llegada a la parada |
| `params.passenger.walkSpeed` | m/s | Velocidad de marcha del pasajero |
| `params.passenger.turnRate` | rad/s | Velocidad de giro del pasajero |
| `params.kioskRange` | m | Distancia máxima para usar la pantalla del robot |
| `params.poseIntervalMs` | ms | Intervalo entre muestras de pose |
| `params.following.mode` | — | `fixed` o `adaptive` (bloque 7, D-031) |
| `params.following.lostDistance` | m | Separación, **estrictamente mayor**, entre los centros del robot y del pasajero en el plano a partir de la cual cuenta la pérdida (6) |
| `params.following.lostSeconds` | s | Tiempo **continuo** de separación para que el robot se detenga y espere (2), en reloj de simulación |
| `params.following.recoverDistance` | m | Separación, **igual o menor**, entre centros que cuenta como recuperación (3) |
| `params.following.recoverSeconds` | s | Tiempo **continuo** de recuperación para habilitar «Reanudar» (1); no hay reanudación automática |
| `params.collisions.mode` | — | `off` u `on` (bloque 7, D-031) |
| `params.collisions.frontMargin` | m | Margen sumado a las huellas declaradas (`robotNav.footprintRadius` + `passengerNav.footprintRadius`): el robot no da un paso que le acerque al pasajero por debajo de esa distancia. Se comprueba su **desplazamiento real** antes de aplicarlo, sea cual sea su rumbo (0,3) |
| `params.collisions.releaseMargin` | m | Histéresis: una vez bloqueado, un paso solo vuelve a permitirse si mantiene al menos la distancia de bloqueo más este margen (0,2) |
| `params.control.mode` | — | `wizard`. **El objeto `params.control` no existe** en las sesiones guionizadas (por defecto), de modo que su `paramsHash` no cambia (bloque 9, D-033) |
| `params.control.channel` | — | `oral_request_written_response` |
| `params.control.scriptId` | — | Identificador del guion C09 (`c09-v2`) |

### 1.5 `robotHome`
| Campo | Unidad | Descripción |
|---|---|---|
| `robotHome.position.x` | m | Posición de espera del robot (x del plano) |
| `robotHome.position.y` | m | Posición de espera del robot (y del plano, hacia el sur) |
| `robotHome.heading` | rad | Rumbo inicial del robot |

### 1.6 `attempts[]` (estado final de cada intento)
| Campo | Tipo | Descripción |
|---|---|---|
| `attempts[].attempt` | número | Número de intento (1, 2, …) |
| `attempts[].status` | texto | `not_started`, `open` o `closed` |
| `attempts[].taskId` | texto o nulo | Tarea aceptada |
| `attempts[].targetCounterId` | texto o nulo | Destino objetivo de la tarea: mostrador (`CK-A`), vuelo (`ZM2041`) o puesto (`DESK-785`) |
| `attempts[].acceptedAt` | ms (simulación) | Instante de aceptación de la tarea |
| `attempts[].closedAt` | ms (simulación) | Instante de cierre |
| `attempts[].acceptedAtReal` | ms (real) | Aceptación en tiempo real |
| `attempts[].closedAtReal` | ms (real) | Cierre en tiempo real |
| `attempts[].outcome` | texto o nulo | Valor de cierre: `success_independent`, `success_assisted` o `abandoned`; `null` si sigue abierto. Pedir un destino incorrecto **no cierra** el intento: es un error (`errors`) |
| `attempts[].selectedCounterId` | texto o nulo | Último destino seleccionado en la pantalla |
| `attempts[].guideRequestedFor` | texto o nulo | Último destino pedido al robot (el que cuenta para el éxito, D-019) |
| `attempts[].guideRequestedAt` | ms (simulación) | Instante de la última petición de guía |
| `attempts[].helps` | número | Ayudas marcadas por el moderador |
| `attempts[].errors` | número | Errores del participante (destino incorrecto pedido, 3 s en una zona equivocada) |

### 1.7 `events[]`
| Campo | Tipo | Descripción |
|---|---|---|
| `events[].seq` | número | Orden del evento en la sesión (1, 2, …) |
| `events[].attempt` | número | Intento visible cuando se registró |
| `events[].t_elapsed` | ms (simulación) | Reloj de simulación |
| `events[].t_real` | ms (real) | Tiempo real desde el inicio de la sesión |
| `events[].t_wall` | texto ISO | Hora de pared (informativa) |
| `events[].actor` | texto | `participant`, `robot`, `moderator`, `operator` (operador del Mago de Oz, C09, bloque 9) o `system`; coincide con el prefijo del tipo |
| `events[].type` | texto | Tipo de evento (§1.9) |
| `events[].data` | objeto | Datos del evento, según el tipo (§1.9) |

### 1.8 `poses[]`
| Campo | Unidad | Descripción |
|---|---|---|
| `poses[].t` | ms (simulación) | Instante de la muestra |
| `poses[].attempt` | — | Intento vigente **en el momento de capturar** la muestra (nuevo en 0.2). Un reinicio posterior, aunque ocurra en el mismo instante de simulación, no lo cambia |
| `poses[].robot.x` | m | Posición del robot |
| `poses[].robot.y` | m | Posición del robot |
| `poses[].robot.h` | rad | Rumbo del robot |
| `poses[].passenger.x` | m | Posición del pasajero |
| `poses[].passenger.y` | m | Posición del pasajero |
| `poses[].passenger.h` | rad | Rumbo del pasajero |

**Antes de «Empezar»** (regla del protocolo actual, aceptada por Work en la revisión de la PR #17): desde `appVersion` `0.3.0-b8`, mientras la tarjeta de la tarea está abierta el pasajero no se mueve, y las poses anteriores a `participant.task_accepted` quedan en el punto de salida. En la versión académica `8a91a40` y hasta `0.2.3-rehearsal.1` el pasajero podía caminar detrás de la tarjeta: sus poses previas a la aceptación pueden variar y el intento podía empezar desde una posición distinta del punto de salida.

### 1.9 Tipos de evento y sus datos
| Tipo | Datos (`data`) | Cuándo |
|---|---|---|
| `system.session_created` | copia de `meta` (todos los campos de §1.2 y §1.3) | Al crear la sesión |
| `participant.task_accepted` | `attempt`, `taskId`, `targetCounterId` | «Empezar» |
| `participant.kiosk_destinations_opened` | — | «Pedir ayuda» o «Cambiar» |
| `participant.destination_selected` | `counterId`, `correct` | Elección de un destino en la pantalla |
| `participant.guide_requested` | `counterId` | «Guíame» |
| `participant.error` | `kind` (`wrong_destination_requested` o `wrong_counter_reached`), `counterId`, `targetCounterId`; **solo en sesiones C09**, `provenance` y `operatorTurn` | Destino incorrecto pedido, o 3 s en una zona que no es la objetivo. En C09, `provenance` dice de dónde salió el destino confirmado con «Guíame»: `participant_choice` (lo eligió en la pantalla), `operator_route` (lo tramitó el operador siguiendo el guion, p. ej. petición clara de B) u `operator_route_after_deviation` (lo tramitó el operador **contra** el guion: la acción del participante se conserva, pero **no** debe leerse como si hubiera pedido ese destino de viva voz). `operatorTurn` es el turno de esa tramitación, o `null` |
| `participant.robot_stop_requested` | — | «Detener» |
| `participant.robot_resume_requested` | `after` (`manual_pause` o `follow_wait`) | «Reanudar», tras una pausa manual o tras una espera por distancia ya recuperada |
| `participant.camera_changed` | `view` (`firstPerson` u `observeRobot`) | Tecla V o botón |
| `participant.board_consulted` | `open` | Panel de facturación abierto o cerrado (F) |
| `participant.shortcuts_changed` | `singleKeyShortcuts` | Atajos de una tecla activados (`on`) o desactivados (`off`) durante la sesión (bloque 8). Solo se registra cuando cambian |
| `participant.entered_wait_zone` | `counterId` | Entrada en una zona de espera |
| `participant.left_wait_zone` | `counterId` | Salida de una zona de espera |
| `participant.reached_target_unguided` | `counterId`, `lastGuideRequestedFor` | 3 s en la zona objetivo sin haberla pedido al robot |
| `robot.no_route` | `counterId` | El robot no encuentra ruta |
| `robot.guide_started` | `counterId`, `pathLength` (m), `waypoints` | Inicio del guiado |
| `robot.arrived` | `counterId`, `robotToPassenger` (m), `passengerInTargetZone` | El robot llega a su parada |
| `robot.screen_changed` | `screen` | Cambio de pantalla del robot |
| `robot.state_changed` | `from`, `to` | Cambio de estado del robot: `idle`, `interact`, `guide`, `paused` (pausa manual), `arrived`, `waiting_passenger` (espera por distancia, bloque 7) o `blocked` (bloqueo por proximidad, bloque 7) |
| `robot.follow_lost` | `distanceM` (m), `thresholdM` (m), `sustainedMs` (ms, simulación) | Seguimiento adaptativo: separación mayor que el umbral sostenida el tiempo configurado; el robot se detiene y espera |
| `robot.follow_recovered` | `distanceM` (m), `thresholdM` (m), `sustainedMs` (ms), `waitedMs` (ms desde el inicio de la espera) | Separación igual o menor que el umbral de recuperación sostenida el tiempo configurado; se habilita «Reanudar» |
| `robot.follow_recovery_revoked` | `distanceM` (m), `thresholdM` (m), `waitedMs` (ms) | Tras recuperar, el pasajero vuelve a superar el umbral de recuperación: «Reanudar» se deshabilita y el contador vuelve a 0 (revisión de `4b041ce`) |
| `robot.follow_resumed` | `waitedMs` (ms) | El pasajero pulsa «Reanudar» tras recuperar la distancia; el robot sigue guiando |
| `robot.blocked` | `reason` (`passenger_in_path`), `distanceM` (m), `thresholdM` (m) | Colisiones activadas: el siguiente desplazamiento real del robot le acercaría al pasajero por debajo de la distancia de bloqueo; el robot deja de avanzar |
| `robot.unblocked` | `reason` (`passenger_clear` o `manual_pause`), `blockedMs` (ms), `distanceM` (m) | Fin del bloqueo: el pasajero se apartó, o una pausa manual lo sustituye |
| `moderator.help_given` | `note` | «Marcar ayuda» |
| `moderator.abandon_marked` | `reason` | «Marcar abandono» o reinicio con intento abierto |
| `moderator.attempt_reset` | `attempt` | «Reiniciar intento» |
| `system.attempt_closed` | `attempt`, `outcome`, `taskId`, `lastGuideRequestedFor`, `timeOnTaskMs` (ms, simulación), `timeOnTaskRealMs` (ms, real), `errors`, `helps` | Cierre del intento |
| `system.visibility_changed` | `hidden` | La pestaña del pasajero se oculta o vuelve |
| `system.time_gap` | `realGapMs`, `simulatedMs`, `capped` | Hueco largo entre fotogramas (p. ej. reposo) |
| `system.request_target_discrepancy` | `turn`, `requested`, `target`, `basis` | C09: la **clasificación final** de un turno respondido es una petición clara de un destino distinto del de la tarea (p. ej. B con la tarea A). Se registra una vez por turno respondido, al presentar la respuesta, y **no se corrige** (`basis: final_classification_of_turn`). Una clasificación corregida antes de responder no cuenta; todas las revisiones quedan en `operator.request_classified` |
| `operator.turn_started` | `turn`, `boundary` | C09: el operador marca el inicio de un turno del participante. `boundary: manual`: **marca manual, no un tiempo de habla detectado** |
| `operator.turn_ended` | `turn`, `boundary`, `durationMs` (ms, simulación), `durationRealMs` (ms, real) | C09: marca manual del fin del turno |
| `operator.request_transcribed` | `turn`, `text`, `origin`, `revision` | C09: transcripción manual de lo que el operador oyó (`origin: manual_transcription`). Cada guardado es una revisión. **Nunca se muestra al participante** |
| `operator.request_classified` | `turn`, `category`, `destination`, `expectedResponseId`, `reclassified` | C09: clasificación de la petición (`clear_A`, `clear_B`, `ambiguous`, `out_of_catalogue`, `off_task`) y respuesta que prescribe el guion |
| `operator.response_selected` | `turn`, `responseId`, `expectedResponseId`, `followsScript`, `category`, `kind`, `text`, `destination`, `screen`, `decisionLatencyFromTurnEndMs` (ms, simulación), `decisionLatencyFromTurnEndRealMs` (ms, real) | C09: **decisión del operador y su aplicación** al estado de la pantalla, en el mismo instante dentro del simulador. Solo respuestas del guion; `followsScript: false` si no es la prescrita. `kind`: `route` (confirmación del destino), `clarification`, `screen_choice` (lista en pantalla), `information` (fuera del catálogo) o `redirect` (petición ajena a la tarea). La latencia va desde la marca manual del fin del turno hasta esta decisión; **no** hasta su aparición en pantalla |
| `operator.error` | `turn`, `kind`, `expectedResponseId`, `chosenResponseId`, `category` | C09: equivocación del operador (`kind: script_deviation`). Separada de `participant.error` |
| `operator.note` | `turn`, `text` | C09: nota libre del operador; no se muestra al participante |
| `operator.command_rejected` | `op`, `reason`, `commandId`, `commandAttempt`, `commandTurn`, `currentAttempt`, `commandSessionId` | C09: orden del operador rechazada: `other_session`, `duplicate`, `other_attempt`, `stale_turn`, `turn_not_ended`, `not_classified`, `already_responded`, `guidance_already_requested`, etc. No cambia nada |
| `operator.debrief_shown` | `scriptId`, `textStatus` | C09: el operador muestra la explicación final al participante, con el intento cerrado |
| `robot.response_presented` | `turn`, `responseId`, `screen`, `confirmedBy`, `presentationLatencyFromDecisionMs` (ms, simulación), `presentationLatencyFromDecisionRealMs` (ms, real), `presentationLatencyFromTurnEndMs` (ms, simulación), `presentationLatencyFromTurnEndRealMs` (ms, real) | C09: **confirmación de que la respuesta está pintada** en el **panel del pasajero** (la pantalla HTML del robot, `confirmedBy: passenger_panel`; `test` en pruebas unitarias). La vista del pasajero la envía después del fotograma que pinta el panel con la pantalla y el texto esperados. **No demuestra que el participante la haya leído** y no mide la pantalla 3D del robot. Una por respuesta |
| `robot.presentation_confirmation_rejected` | `attempt`, `turn`, `responseId`, `reason`, `confirmedBy` | C09: confirmación de pintado rechazada: `other_attempt` (una confirmación atrasada de un intento anterior, aunque coincidan turno y respuesta), `duplicate`, `nothing_pending`, `other_response` o `screen_changed`. No cambia nada |
| `robot.presentation_unconfirmed` | `turn`, `responseId`, `reason` | C09: una respuesta aplicada quedó sin confirmación de pintado porque otra la sustituyó (`replaced`), la pantalla cambió antes (`screen_changed`, p. ej. el participante pulsó un botón) o el intento se reinició (`attempt_reset`) |

## 2. CSV
Tres archivos por sesión (cuatro en sesiones C09: §2.5), separados por comas, codificación UTF-8, fin de línea CRLF (RFC 4180). Desde la vista del investigador: botones «CSV: eventos · poses · intentos». Para archivos JSON ya exportados, incluidos los `session@0.1`:

```
node --no-warnings tools/export/session-to-csv.ts <sesión.json> [--out <carpeta>]
```

### 2.1 Columnas comunes (en las tres tablas)
| Columna | Descripción |
|---|---|
| `schema` | Esquema del JSON de origen (`session@0.1` o `session@0.2`) |
| `session_id` | `meta.sessionId` |
| `participant_code` | `meta.participantCode` |
| `session_type` | `meta.sessionType` |
| `condition` | `meta.condition` |
| `following` | `meta.conditions.following` (`fixed` o `adaptive`); `unknown` en archivos anteriores al bloque 7 |
| `collisions` | `meta.conditions.collisions` (`off` u `on`); `unknown` en archivos anteriores al bloque 7 |
| `single_key_shortcuts` | `meta.input.singleKeyShortcuts` al empezar la sesión (`on` u `off`); los cambios están en los eventos. `unknown` en archivos anteriores al bloque 8 |
| `automated_test` | `meta.automatedTest` (`true` en pruebas automáticas); `unknown` en archivos anteriores al bloque 9 |
| `control` | `meta.conditions.control` (`scripted` o `wizard`); `unknown` en archivos anteriores al bloque 9, que eran guionizados |
| `channel` | `meta.conditions.channel` (`screen` u `oral_request_written_response`); `unknown` en archivos anteriores al bloque 9 |
| `wizard_script_id` | `meta.config.wizardScriptId`; vacío fuera de C09; `unknown` en archivos anteriores al bloque 9 |
| `wizard_script_hash` | `meta.config.wizardScriptHash`; vacío fuera de C09; `unknown` en archivos anteriores al bloque 9 |
| `exported_at_t_elapsed_ms` | `exportedAt.t_elapsed`: instante de corte de la exportación (ms, simulación); `unknown` en archivos anteriores |
| `app_version` | `meta.appVersion` (etiqueta legible) |
| `build_commit` | `meta.build.commit`; `unknown` en archivos 0.1 |
| `build_built_at_utc` | `meta.build.builtAtUtc`; `unknown` en 0.1 |
| `build_tree_clean` | `meta.build.treeClean`; `unknown` si es nulo o falta |
| `config_effective_hash` | `meta.config.effectiveHash`; `unknown` en 0.1 |
| `scenario_id` | `meta.scenarioId` |
| `scenario_hash` | `meta.config.scenarioHash`; `unknown` en 0.1 |
| `floorplan_hash` | `meta.config.floorplanHash` o, en 0.1, `meta.floorplanHash` |
| `checkin_id` | `meta.config.checkinId`; vacío si no se usó; `unknown` en 0.1 |
| `checkin_hash` | `meta.config.checkinHash`; vacío si no se usó; `unknown` en 0.1 |
| `params_hash` | `meta.config.paramsHash`; `unknown` en 0.1 |

### 2.2 `…_eventos.csv` (una fila por evento)
| Columna | Unidad | Descripción |
|---|---|---|
| `attempt` | — | `events[].attempt` |
| `seq` | — | `events[].seq` |
| `t_elapsed_ms` | ms (simulación) | `events[].t_elapsed` |
| `t_real_ms` | ms (real) | `events[].t_real` |
| `t_wall_iso` | ISO | `events[].t_wall` |
| `origin` | — | `events[].actor`: `participant`, `robot`, `moderator`, `operator` (C09, bloque 9) o `system`. Los datos del operador (turnos, transcripciones, decisiones, errores) nunca llevan `participant` |
| `type` | — | `events[].type` (§1.9) |
| `destination_id` | — | `data.counterId` cuando el evento lo tiene (mostrador, vuelo o `DESK-n`); vacío si no |
| `data_json` | — | `events[].data` completo, en JSON |

### 2.3 `…_poses.csv` (una fila por muestra)
| Columna | Unidad | Descripción |
|---|---|---|
| `attempt` | — | `poses[].attempt` tal como se registró. En archivos sin ese dato (0.1) se reconstruye con la regla de §3.1; `unknown` si no puede resolverse con certeza |
| `attempt_basis` | — | `recorded` (registrado al capturar la muestra), `reconstructed` (reconstruido, §3.1) o `unknown` |
| `t_elapsed_ms` | ms (simulación) | `poses[].t` |
| `origin` | — | Siempre `sim` |
| `robot_x_m` | m | `poses[].robot.x` |
| `robot_y_m` | m | `poses[].robot.y` |
| `robot_heading_rad` | rad | `poses[].robot.h` |
| `passenger_x_m` | m | `poses[].passenger.x` |
| `passenger_y_m` | m | `poses[].passenger.y` |
| `passenger_heading_rad` | rad | `poses[].passenger.h` |

### 2.4 `…_intentos.csv` (una fila por intento iniciado)
| Columna | Unidad | Descripción |
|---|---|---|
| `attempt` | — | Número de intento |
| `origin` | — | Siempre `derived`: calculado con `summarize()` a partir de los eventos (R4) |
| `task_id` | — | Tarea aceptada |
| `target_id` | — | `attempts[].targetCounterId` |
| `status` | — | `open` o `closed` |
| `outcome` | — | `success_independent`, `success_assisted`, `abandoned` u `open` |
| `time_on_task_ms` | ms (simulación) | Del `participant.task_accepted` al `system.attempt_closed`; vacío si sigue abierto |
| `time_on_task_real_ms` | ms (real) | Igual, en tiempo real |
| `errors` | — | Eventos `participant.error` del intento |
| `helps` | — | Eventos `moderator.help_given` del intento |
| `last_guide_requested_for` | — | Destino del último `robot.guide_started` |
| `robot_arrived_before_close` | — | `true` si hubo `robot.arrived` antes del cierre |
| `reached_target_unguided` | — | Veces que el pasajero pasó 3 s en la zona objetivo sin haberla pedido |
| `follow_waits` | — | Esperas por distancia del intento (transiciones a `waiting_passenger`) |
| `follow_wait_ms` | ms (simulación) | Tiempo total en espera por distancia. **No se descuenta** de `time_on_task_ms`. Una espera abierta al cerrar el intento termina con el cierre; una espera abierta en un intento todavía abierto se mide **hasta el instante de corte** (`exportedAt`). En un archivo sin corte esa duración es `unknown` |
| `blocks` | — | Bloqueos por proximidad del intento (transiciones a `blocked`) |
| `blocked_ms` | ms (simulación) | Tiempo total bloqueado por proximidad; tampoco se descuenta del tiempo en tarea. Mismo tratamiento de los bloqueos abiertos que `follow_wait_ms` |
| `wizard_turns` | — | C09: turnos marcados por el operador. `na` en sesiones guionizadas; `unknown` en archivos anteriores al bloque 9 (igual en las cinco columnas siguientes) |
| `wizard_clarifications` | — | C09: respuestas aplicadas de tipo `clarification` (solo las dos aclaraciones del guion) |
| `wizard_screen_choice_offers` | — | C09: veces que se ofreció elegir en la pantalla (`screen_choice`). **No es una aclaración** |
| `wizard_out_of_catalogue_infos` | — | C09: respuestas `information` (destino fuera del catálogo) |
| `wizard_off_task_redirects` | — | C09: respuestas `redirect` (petición ajena a la tarea). No son errores del participante |
| `turns_after_clarification` | — | C09: turnos abiertos después de una respuesta que no fue una tramitación. **No demuestra que el participante reformulara** su petición: eso exige codificar lo dicho |
| `operator_errors` | — | C09: `operator.error` del intento (equivocaciones del operador, separadas de `errors`, que son del participante) |
| `request_discrepancies` | — | C09: turnos respondidos cuya clasificación final es una petición clara de un destino distinto del de la tarea |
| `errors_after_operator_deviation` | — | C09: de los `errors` del participante, los que siguieron a una tramitación del operador contra el guion (`provenance: operator_route_after_deviation`). No deben leerse como peticiones orales equivocadas |
| `responses_applied` | — | C09: respuestas decididas y aplicadas al estado de la pantalla |
| `responses_presented` | — | C09: de ellas, las que la vista del pasajero confirmó pintadas en su panel |
| `decision_latency_median_real_ms` | ms (real) | C09: mediana, desde la marca manual del fin del turno hasta la **decisión/aplicación** del operador; vacío si no hubo respuestas |
| `presentation_latency_median_real_ms` | ms (real) | C09: mediana, desde la marca manual del fin del turno hasta la **confirmación de pintado** en el panel del pasajero; vacío si ninguna se confirmó |

### 2.5 `…_turnos.csv` (una fila por turno C09; bloque 9)
Solo en sesiones C09. Reconstruido de los eventos `operator.*` y `robot.response_presented`. Lleva las columnas comunes de §2.1.
| Columna | Unidad | Descripción |
|---|---|---|
| `turn` | — | Número de turno dentro del intento |
| `boundary` | — | `manual`: los límites del turno los marca el operador a mano; **no son tiempos de habla detectados** |
| `turn_started_t_elapsed_ms` | ms (simulación) | Marca de inicio |
| `turn_ended_t_elapsed_ms` | ms (simulación) | Marca de fin |
| `turn_duration_real_ms` | ms (real) | Entre las dos marcas |
| `transcript` | — | Última transcripción manual (`origin` del evento: `manual_transcription`) |
| `transcript_revisions` | — | Veces que se guardó la transcripción |
| `category` | — | Clasificación **final** del turno (la última; las anteriores están en los eventos) |
| `classification_revisions` | — | Veces que el operador clasificó el turno |
| `expected_response_id` | — | Respuesta que prescribe el guion |
| `chosen_response_id` | — | Respuesta elegida por el operador |
| `follows_script` | — | `true` si coinciden |
| `applied_kind` | — | `route`, `clarification`, `screen_choice`, `information` o `redirect` |
| `applied_text` | — | Texto aplicado (vacío en `route`: se muestra la confirmación existente) |
| `applied_destination` | — | Destino tramitado en `route` |
| `decided_t_elapsed_ms` | ms (simulación) | Instante de la decisión/aplicación |
| `decision_latency_from_turn_end_real_ms` | ms (real) | Desde la marca manual del fin del turno hasta la decisión |
| `presented_confirmed` | — | `true` si la vista del pasajero confirmó el pintado |
| `presented_confirmed_by` | — | `passenger_panel` (o `test`) |
| `presented_t_elapsed_ms` | ms (simulación) | Instante de la confirmación de pintado |
| `presentation_latency_from_turn_end_real_ms` | ms (real) | Desde la marca manual del fin del turno hasta la confirmación de pintado |

## 3. Compatibilidad con `session@0.1`
| Aspecto | `session@0.1` | `session@0.2` |
|---|---|---|
| `schema` | `airport-hri-lab/session@0.1` | `airport-hri-lab/session@0.2` |
| `meta.build` | No existe: compilación **desconocida** (`unknown`) | Commit completo, fecha UTC y estado del árbol |
| `meta.config` | No existe: hashes **desconocidos**, salvo el del plano (`meta.floorplanHash`) | Hashes de escenario, plano, facturación y parámetros, y el efectivo |
| `meta.conditions`, `params.following`, `params.collisions` | No existen: condiciones **desconocidas** (`unknown`). Esas versiones solo tenían guiado fijo sin colisiones, pero el archivo no lo registra | Condiciones de la sesión (bloque 7) |
| `meta.conditions.control`, `meta.conditions.channel`, `meta.automatedTest`, `meta.config.wizardScript*`, `params.control` | No existen: modo y canal **desconocidos** (`unknown`); esas versiones eran guionizadas por pantalla. Campos aditivos de 0.2 (bloque 9): el esquema no cambia | Modo C09 y canal (bloque 9) |
| `meta.input` | No existe: atajos **desconocidos** (`unknown`). Tampoco existe en archivos 0.2 anteriores al bloque 8; el campo es aditivo y no cambia el esquema | Atajos de una tecla al empezar (bloque 8) |
| `meta.appVersion` | Etiqueta manual; **no** distingue compilaciones (p. ej. `8a91a40` y `9a9b1ec` exportan ambos `0.2.2-b2`) | Igual, pero la identidad está en `meta.build` |
| `poses[].attempt` | No existe: se reconstruye (§3.1) o queda `unknown` | Intento vigente al capturar cada muestra |
| Resto de campos | Iguales | Iguales |

- Un lector de `session@0.2` puede leer archivos 0.1 tratando `meta.build` y `meta.config` como ausentes. `tools/export/session-to-csv.ts` y `sessionIds()` (`src/sim/export/csv.ts`) lo hacen y escriben `unknown`.
- `checkin_id` y `checkin_hash` valen `unknown` en archivos 0.1, porque esos archivos no dicen si se usó configuración de facturación. No se interpretan como «no usada».

### 3.1 Reconstrucción del intento de cada pose en archivos sin `poses[].attempt`
Solo los reinicios del moderador (`moderator.attempt_reset`, con el nuevo número de intento en `data.attempt`) cambian el intento. Con los instantes de esos eventos:

| Caso | Intento asignado | `attempt_basis` |
|---|---|---|
| Pose anterior, estrictamente, al primer reinicio | Intento inicial de la sesión (el del evento `system.session_created`) | `reconstructed` |
| Pose estrictamente entre dos instantes de reinicio, o después del último | El intento abierto por el reinicio anterior más reciente | `reconstructed` |
| Pose con el **mismo** instante que uno o varios reinicios | No puede saberse si se capturó antes o después del reinicio | `unknown` (intento `unknown`) |

La regla anterior de este bloque («intento del último evento con `t_elapsed` ≤ instante de la pose») asignaba al intento nuevo una pose capturada en el instante de un reinicio. Por ejemplo, con T-A aceptada, 40 pasos de 0,05 s, reinicio y nueva aceptación sin otro paso, la pose de 2.000 ms del intento 1 salía como intento 2. Por eso el intento se registra ahora al capturar cada pose (revisión de Work sobre `bd24dcd`).

## 4. Supuestos del seguimiento y de las colisiones (bloque 7, D-031)
- **Distancia:** entre los **centros** del robot y del pasajero en el plano, en metros. No modela sensores, oclusiones ni alcance real.
- **Reloj:** el de simulación (`t_elapsed`), en pasos fijos de 50 ms. Los temporizadores se evalúan una vez por paso, después de mover al pasajero y antes de mover al robot. «Continuo» significa que la condición se cumple en cada paso; un solo paso que no la cumple pone el temporizador a 0.
- **Valores por defecto:** pérdida a más de 6 m durante 2 s, recuperación a 3 m o menos durante 1 s, margen de bloqueo 0,3 m, histéresis 0,2 m. Son **supuestos configurables del simulador**, no especificaciones de un robot real.
- **Huellas:** las declaradas en `params.robotNav.footprintRadius` (0,275 m) y `params.passengerNav.footprintRadius` (0,25 m).

### 4.1 Instante de corte y archivos antiguos
- Cada exportación lleva `exportedAt`, su instante de corte. El resumen por intento mide hasta él las esperas y los bloqueos que siguen abiertos en un intento abierto. Exportar **no cierra** el intento.
- Cada exportación recalcula desde los eventos, así que no se acumulan tiempos de exportaciones anteriores. Una espera abierta durante 5 s y exportada vale 5.000 ms; exportada otra vez 3 s después, vale 8.000 ms, no 13.000.
- **Archivos sin `exportedAt`** (anteriores a la revisión de `4b041ce`): las esperas y bloqueos cerrados se suman con normalidad. Si alguno sigue abierto al final de los eventos, su duración es `unknown`, porque el archivo no dice hasta cuándo se exportó. Los archivos anteriores al bloque 7 no tienen esperas ni bloqueos.

## 5. Modo C09 «Mago de Oz» (bloque 9, D-033)
- **Configuración:** solo misión A/B, tarea T-A, guiado fijo y colisiones desactivadas (`?mode=wizard`). Otra combinación se rechaza antes de crear la sesión.
- **Canal (interacción mixta):** el participante pide de viva voz. El operador lo escucha en la sala, sin reconocimiento de voz, y elige una respuesta escrita de un guion cerrado (`src/data/wizard/c09.script.json`) que aparece en la pantalla del robot. **La comprensión de la voz es simulada** (R12).
- **Tres registros distintos:**
  - **Petición transcrita a mano:** `operator.request_transcribed`, con `origin: manual_transcription`.
  - **Decisión del operador:** `operator.request_classified` y `operator.response_selected`.
  - **Respuesta efectivamente presentada:** `robot.response_presented`.
  - Ninguno de los tres es un evento `participant.*`. Lo que el participante hace en la pantalla, como «Guíame», sigue siendo `participant.*`.
- **Límites del turno:** los marca el operador a mano. Las duraciones y latencias se miden entre marcas manuales, **no** son tiempos de habla detectados.
- **Dos tiempos distintos** (revisión de la PR #19):
  - **Latencia de decisión:** desde la marca manual del fin del turno hasta que el operador decide y la respuesta se aplica al estado de la pantalla, dentro del simulador.
  - **Latencia de presentación:** hasta que la **vista del pasajero confirma** que su panel (la pantalla HTML del robot) está pintado con esa respuesta, después del fotograma que lo pinta. La confirmación nombra intento, turno y respuesta, y la simulación la rechaza si no coincide con la pendiente. Límites: no mide la pantalla 3D del robot y no demuestra que el participante la haya leído.
- **Turnos posteriores a una aclaración:** turnos abiertos tras una respuesta que no fue una tramitación. Abrir un turno no demuestra una reformulación; «reformulación» queda reservada a una codificación de lo dicho.
- **Ciclo de aclaración** (Work, 2026-12-10): la n-ésima petición ambigua del ciclo recibe el n-ésimo peldaño de la rama ambigua: dos aclaraciones y después la salida en pantalla, que se mantiene. El contador se conserva aunque se intercalen peticiones fuera del catálogo o ajenas a la tarea, y vuelve a 0 al tramitar un destino.
- **Petición ajena a la tarea:** categoría `off_task` con la respuesta de redirección «Puedo ayudarte a llegar a un mostrador. ¿A qué mostrador quieres ir?», registrada aparte. No es un error del participante.
- **Errores del operador:** presentar una respuesta del guion distinta de la prescrita para su clasificación (`operator.error`, `script_deviation`). Se separan de los errores del participante.
- **Órdenes rechazadas** (`operator.command_rejected`): las dirigidas a otra sesión, las repetidas (mismo identificador), las de otro intento o de un turno anterior, y las imposibles en ese momento.
- **Datos de prueba:** las sesiones de pruebas automáticas llevan `meta.automatedTest = true` y `sessionType = demo`.

