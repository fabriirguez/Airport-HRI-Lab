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
| `meta.appVersion` | texto | Etiqueta legible de la versión: `0.3.0-b8` desde el bloque 8 (antes `0.2.3-rehearsal.1`; la versión académica `8a91a40` exporta `0.2.2-b2`). **No identifica el código**: ver `meta.build` |
| `meta.scenarioId` | texto | Escenario usado (`t4-p2-checkin-mission-ab`, `t4-p2-facturacion`) |
| `meta.floorplanId` | texto | Plano usado |
| `meta.floorplanHash` | texto | SHA-256 del plano compilado (se conserva en la raíz de `meta` por compatibilidad con 0.1) |
| `meta.sessionType` | texto | `demo`, `pilot` o `study` (R13); una velocidad distinta de ×1 fuerza `demo` |
| `meta.participantCode` | texto | Código del participante; nunca un nombre (R11) |
| `meta.condition` | texto | Condición experimental (`screen-only` en la misión actual) |
| `meta.seed` | número | Semilla; hoy no hay azar y vale 0 (F1-12) |
| `meta.simSpeed` | número | Multiplicador del reloj de simulación (1 en sesiones reales) |
| `meta.createdAt` | texto ISO | Hora de pared de creación de la sesión |
| `meta.timeModel` | texto | Definición de los tres relojes |
| `meta.build` | objeto | Compilación que produjo la sesión (§1.3) |
| `meta.config` | objeto | Configuración efectiva de la sesión (§1.3) |
| `meta.conditions.following` | texto | Condición de seguimiento (bloque 7): `fixed` (guiado fijo, comportamiento histórico y por defecto) o `adaptive` (el robot espera si el pasajero se queda atrás). Copia de `params.following.mode` |
| `meta.input.singleKeyShortcuts` | texto | Atajos de una tecla de la vista del pasajero (W/A/S/D, Q/E, F, V) **al empezar la sesión** (bloque 8): `on` (por defecto) u `off` (`?shortcuts=off` o la casilla «Atajos de una tecla»). Los cambios posteriores son eventos `participant.shortcuts_changed`. Es un ajuste de interfaz, no un parámetro de simulación: no entra en los hashes de `meta.config` |
| `meta.conditions.collisions` | texto | Condición de colisiones (bloque 7): `off` (por defecto, las huellas pueden solaparse) u `on` (sin solapamiento; el robot se detiene ante el pasajero). Copia de `params.collisions.mode` |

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
| `meta.config.effectiveHash` | texto | SHA-256 de `{scenarioHash, floorplanHash, checkinHash, paramsHash}`: dos sesiones con el mismo valor usaron la misma configuración efectiva |

### 1.4 `params` (supuestos de simulación, D-005, D-016, D-018)
| Campo | Unidad | Descripción |
|---|---|---|
| `params.robotNav.footprintRadius` | m | Radio de la huella del robot para navegar |
| `params.robotNav.clearance` | m | Holgura añadida a la huella del robot |
| `params.passengerNav.footprintRadius` | m | Radio del pasajero para colisionar con el entorno |
| `params.passengerNav.clearance` | m | Holgura del pasajero |
| `params.robotMotion.cruiseSpeed` | m/s | Velocidad de crucero del robot |
| `params.robotMotion.accel` | m/s² | Aceleración y deceleración |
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
| `events[].actor` | texto | `participant`, `robot`, `moderator` o `system`; coincide con el prefijo del tipo |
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
| `participant.error` | `kind` (`wrong_destination_requested` o `wrong_counter_reached`), `counterId`, `targetCounterId` | Destino incorrecto pedido, o 3 s en una zona que no es la objetivo |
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

## 2. CSV
Tres archivos por sesión, separados por comas, codificación UTF-8, fin de línea CRLF (RFC 4180). Desde la vista del investigador: botones «CSV: eventos · poses · intentos». Para archivos JSON ya exportados, incluidos los `session@0.1`:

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
| `origin` | — | `events[].actor`: `participant`, `robot`, `moderator` o `system` |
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

## 3. Compatibilidad con `session@0.1`
| Aspecto | `session@0.1` | `session@0.2` |
|---|---|---|
| `schema` | `airport-hri-lab/session@0.1` | `airport-hri-lab/session@0.2` |
| `meta.build` | No existe: compilación **desconocida** (`unknown`) | Commit completo, fecha UTC y estado del árbol |
| `meta.config` | No existe: hashes **desconocidos**, salvo el del plano (`meta.floorplanHash`) | Hashes de escenario, plano, facturación y parámetros, y el efectivo |
| `meta.conditions`, `params.following`, `params.collisions` | No existen: condiciones **desconocidas** (`unknown`). Esas versiones solo tenían guiado fijo sin colisiones, pero el archivo no lo registra | Condiciones de la sesión (bloque 7) |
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
