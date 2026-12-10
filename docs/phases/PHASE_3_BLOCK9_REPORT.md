# Bloque 9 — Mago de Oz (C09; F3-1…F3-3; D-033)

Fecha: 2026-12-10 · Estado: **corregido tras las revisiones de Work sobre `58df637` (§9) y `32121b4` (§9.8); entregado para nueva revisión** · Rama `fase3/b9-mago-de-oz` desde `d25836e` (PR #18 fusionada) · PR independiente, abierta.

**Versiones.**
- La referencia académica sigue siendo **`8a91a40`**.
- La misión por defecto, guionizada por pantalla, no cambia: mismo comportamiento y mismos `params`, y por tanto mismos `paramsHash` y `effectiveHash` que antes del bloque.
- El modo C09 solo existe si se pide con `?mode=wizard`.
- `meta.appVersion` pasa a `0.4.0-b9` (aprobado por Work). El código se identifica por `meta.build.commit`.

## 1. Encargo y resultado
| Punto (Work, 2026-12-10) | Resultado | Evidencia |
|---|---|---|
| Modo C09 opcional: A/B, T-A, guiado fijo, colisiones desactivadas; predeterminado y `8a91a40` intactos | Hecho | `wizardConfigProblem` y aviso «Configuración no válida para el modo C09». Prueba de la misión por defecto sin cambios (`wizard.spec.ts`) |
| Canal: petición oral escuchada por el operador y respuesta escrita en la pantalla; registrado como interacción mixta; sin ASR, LLM ni servicios externos | Hecho | `meta.conditions.channel = oral_request_written_response`; `params.control`; D-033 |
| Consigna y tarjeta separada «Mostrador A» | Hecho | Guion `c09-v1`; tarjeta y etiqueta en la vista del pasajero (capturas §5) |
| Vista del operador en otra ventana: anotar lo escuchado, clasificar y elegir solo respuestas del guion; texto libre solo para transcripciones y notas | Hecho | `?view=operator` (`src/apps/operator/OperatorApp.tsx`) |
| Al tramitar un destino, la confirmación existente; «Guíame» es del participante | Hecho | La vista del operador no tiene «Guíame». Pruebas unitarias y E2E |
| Cuatro ramas del guion | Hecho | §2; `wizard.test.ts` y `wizard.spec.ts` |
| Separar petición transcrita, decisión del operador y respuesta presentada; turnos, tiempos, aclaraciones y errores del operador aparte de los del participante | Hecho | Actor `operator`; tres registros (§3) |
| Límites del turno manuales, declarados | Hecho | `boundary: manual` en eventos y CSV; avisos en la vista del operador y en el diccionario |
| Rechazar órdenes duplicadas o dirigidas a otra sesión o intento | Hecho | `applyWizardCommand`; `operator.command_rejected` (§4) |
| Modo, canal y guion en la identidad de la configuración; JSON, CSV y diccionario actualizados con compatibilidad | Hecho | `params.control`, `meta.config.wizardScript*`, `meta.conditions.control/channel`; `…_turnos.csv`; `docs/DATA_DICTIONARY.md` §1, §2.5, §3 y §5 |
| Comprobar las cuatro ramas, la confirmación, el aislamiento y las exportaciones | Hecho | §6 |
| Capturas de las dos vistas, sesión de prueba exportada | Hecho | §5; `docs/samples/c09/` |
| Explicación final al participante (C09) | Hecho, texto aprobado por Work (§9) | La muestra el operador con el intento cerrado |
| Datos de pruebas automáticas identificados como pruebas | Hecho | `?test=automated` → `meta.automatedTest = true`, `sessionType = demo`; participante `PRUEBA-AUTOMATICA` |

## 2. Guion y ramas
**Consigna:** «Tienes que facturar. Pídele al robot de viva voz que te ayude a llegar a tu mostrador.» **Tarjeta:** «Mostrador A».

| Clasificación del operador | Respuesta del guion | En la pantalla del robot |
|---|---|---|
| Petición clara de A | Tramitar A | Confirmación existente «¿Te acompaño a este mostrador? · Mostrador A», con «Guíame» y «Cambiar» |
| Petición clara de B | Tramitar B, sin corregir hacia A | Confirmación de B. Se registra `system.request_target_discrepancy` (B pedido, A en la tarea). Si el participante pulsa «Guíame», el error de destino es suyo (`participant.error`), como en la misión por defecto |
| Ambigua (1.ª) | «¿A qué mostrador quieres ir?» | Texto, sin botones |
| Ambigua (2.ª) | «Dime la letra de tu mostrador» | Texto, sin botones |
| Ambigua (3.ª y siguientes) | **Salida en pantalla** «Puedes elegir tu mostrador en la pantalla» | Texto y lista «Mostrador A» / «Mostrador B». El participante elige tocando: flujo existente. No cuenta como aclaración (§9.5) |
| Fuera del catálogo | «En esta prueba puedo acompañarte al mostrador A o al B. ¿A cuál quieres ir?» | Texto; después siguen las ramas |
| Ajena a la tarea (no pide un mostrador) | «Puedo ayudarte a llegar a un mostrador. ¿A qué mostrador quieres ir?» | Texto, registrado aparte. No es un error del participante (§9) |

- **Ciclo de aclaración** (Work): dos aclaraciones y después la salida en pantalla, que se mantiene. El contador se conserva aunque se intercalen peticiones fuera del catálogo o ajenas a la tarea, y vuelve a 0 al tramitar un destino.
- **Bienvenida C09:** el título de siempre («Hola. Puedo acompañarte a tu mostrador.») **sin el botón «Pedir ayuda»**, porque la petición es oral. La pantalla 3D del robot tampoco lo muestra, y su etiqueta impresa dice «Pide ayuda hablando» solo en C09. La tarjeta inicial pide acercarse y hablar; no invita a tocar la pantalla.

## 3. Operador, registro y datos
**Pasos en la vista del operador:**
1. «Inicio de turno» y «Fin de turno»: marcas manuales.
2. Transcripción («Lo que has oído»).
3. Clasificación.
4. Respuesta: la del guion aparece destacada. Una distinta exige un segundo clic y queda como error del operador.
5. Notas.
6. Explicación final.

La vista muestra también lo que ve el participante en la pantalla del robot y el registro del intento. Cada paso es una orden que valida la simulación del pasajero; la vista muestra si se aplicó o el motivo del rechazo.

| Registro | Evento | Actor |
|---|---|---|
| Petición transcrita a mano | `operator.request_transcribed` (`origin: manual_transcription`, revisiones) | `operator` |
| Decisión del operador | `operator.request_classified`, `operator.response_selected` (respuesta prescrita, elegida y si sigue el guion) | `operator` |
| Decisión aplicada a la pantalla | `operator.response_selected` lleva también qué se aplica (`kind`, texto o destino, pantalla) y la latencia **hasta la decisión** | `operator` |
| Respuesta confirmada en pantalla | `robot.response_presented`: la **vista del pasajero** confirma que su panel está pintado con la respuesta, con la latencia hasta esa confirmación (§9.3) | `robot` |
| Turnos | `operator.turn_started` / `turn_ended` (`boundary: manual`) | `operator` |
| Errores del operador | `operator.error` (`script_deviation`) | `operator` |
| Órdenes rechazadas | `operator.command_rejected` | `operator` |
| Notas y explicación final | `operator.note`, `operator.debrief_shown` | `operator` |
| Acciones del participante en la pantalla | `participant.guide_requested`, `participant.destination_selected`… | `participant` |

**Resumen por intento** (CSV de intentos): turnos, aclaraciones, salidas en pantalla, informaciones de fuera del catálogo, redirecciones de peticiones ajenas, turnos posteriores a una aclaración, errores del operador, discrepancias, errores del participante posteriores a una desviación del operador, respuestas aplicadas y confirmadas, y las medianas de las dos latencias. Valen `na` en sesiones guionizadas y `unknown` en archivos anteriores.

**Tabla nueva `…_turnos.csv`:** una fila por turno con marcas, transcripción, clasificación final y sus revisiones, respuesta prescrita y elegida, lo aplicado, si el pintado se confirmó y las dos latencias.

## 4. Aislamiento
Cada orden lleva sesión, intento, turno e identificador único. La simulación del pasajero rechaza y registra:
- la orden para **otra sesión**, también la de una pestaña de pasajero recargada;
- el **identificador repetido**: la orden se aplica una sola vez;
- la orden para **otro intento**, por ejemplo tras «Reiniciar intento», o para un **turno anterior**, incluidas las notas (§9.1);
- el **paso imposible** en ese momento: responder sin marcar el fin del turno o sin clasificar, responder dos veces, tramitar después de «Guíame» o mostrar la explicación con el intento abierto.

La vista del operador se vincula a la sesión del pasajero con la misma regla que la del investigador.

## 5. Capturas y sesión de prueba
**Pasajero:**
- `b9-pasajero-1-peticion-oral.png`: tarea, tarjeta y pantalla sin botones.
- `b9-pasajero-2-aclaracion.png`.
- `b9-pasajero-3-confirmacion.png`.
- `b9-pasajero-4-explicacion-final.png`.

**Operador:**
- `b9-operador-1-tramitado.png`.
- `b9-operador-2-registro.png`.

**Investigador:** `b9-investigador.png` (condición «Mago de Oz (C09) · voz simulada» y «prueba automática»).

**Catálogo:** fichas ST-24…ST-31, con capturas `st-24.png`…`st-31.png` en el modo de inspección.

**Sesión de prueba** (`docs/samples/c09/`): JSON y los cuatro CSV de una sesión completa generada por la E2E. El recorrido es petición ajena a la tarea, fuera del catálogo, dos aclaraciones, A, «Guíame», éxito y explicación final. Está marcada como prueba automática (`LEEME.md`).

## 6. Pruebas
**Commit medido:** `58df637` (árbol limpio).

| Comando | Resultado |
|---|---|
| `npm run typecheck` | Sin errores |
| `npm test` | **227/227**. Nuevas: `wizard.test.ts` (18) y la sesión C09 del diccionario de datos; catálogo con 31 fichas |
| `npm run e2e` | **117/117** en una ejecución completa (21,3 min, carga media de 4,9 al empezar). Nuevas: `wizard.spec.ts` (12) y las ocho fichas C09 del modo de inspección |

**Qué comprueba `wizard.spec.ts`**, con dos ventanas reales y los controles de la vista del operador:
- **Sesión completa:**
  - destino fuera del catálogo, dos aclaraciones y petición clara de A;
  - confirmación en la pantalla, sin «Guíame» en la vista del operador;
  - «Guíame» del participante, seguimiento y éxito;
  - explicación final;
  - descarga del JSON y de los cuatro CSV desde el investigador.
- **Rama B:** tramitada sin corrección, con la discrepancia registrada; «Guíame» hacia B es un error del participante.
- **Tres peticiones ambiguas:** la lista en pantalla y la elección del participante tocando.
- **Desviación del guion:** necesita un segundo clic y queda como error del operador, no del participante.
- **Aislamiento:** orden duplicada, otra sesión, otro intento y pasajero recargado.
- **La vista del participante no delata al operador:** no aparecen «operador», «Mago de Oz», «voz simulada», la transcripción ni las notas.
- **Configuraciones no válidas:** facturación, seguimiento adaptativo, colisiones activadas y otra tarea se rechazan sin crear sesión.
- **Misión por defecto intacta:** «Pedir ayuda», condiciones `scripted/screen` y la vista del operador que avisa de que no hay modo C09.
- **Accesibilidad:** axe-core sin infracciones en la vista del operador y en la respuesta C09; «Inicio de turno» se alcanza y se pulsa con teclado.

**Sesión de prueba exportada** (`docs/samples/c09/`):
- `meta.build.commit = 58df637…`, `treeClean = true`;
- `meta.automatedTest = true`, `sessionType = demo`, participante `PRUEBA-AUTOMATICA`;
- condiciones `fixed / off / wizard / oral_request_written_response`; guion `c09-v1`;
- cierre `success_independent` sin errores; cuatro turnos en `…_turnos.csv`.

## 7. Preguntas para Work
Las cinco de la entrega anterior quedaron resueltas en la auditoría (§9). No hay preguntas nuevas.

## 8. Límites
- **La voz es simulada:** no hay audio, grabación ni reconocimiento. La transcripción es la del operador y puede contener sus errores.
- **Los límites del turno los marca el operador a mano:** sus duraciones y la latencia dependen de su reacción, no son tiempos de habla.
- Hay dos latencias en reloj real desde la marca de fin del turno: hasta la decisión del operador, que incluye el viaje de la orden por el canal local, y hasta la confirmación de pintado del panel del pasajero. Ninguna demuestra que el participante haya leído la respuesta, y la pantalla 3D del robot no se mide.
- **El operador debe estar en la misma sala** y su ventana no debe verla el participante. El simulador no lo garantiza: es una condición del protocolo.
- El modo C09 solo cubre la misión A/B con la tarea T-A. Facturación, seguimiento adaptativo y colisiones quedan fuera, como pidió Work.
- La explicación final se muestra en la pantalla. La explicación oral del moderador queda fuera del simulador.
- No hay reproducción de sesiones ni acabado visual final: corresponden al bloque siguiente.

## 9. Correcciones tras la auditoría de Work sobre `58df637`
Los cuatro fallos de datos se reprodujeron antes de corregirlos, en una prueba temporal sobre `58df637`:

| Fallo | Reproducción |
|---|---|
| Nota atrasada | Turno 1 terminado, turno 2 abierto, nota dirigida al turno 1: aceptada y guardada en el turno 2 |
| Dos peticiones claras de B | Una sola discrepancia |
| B corregida a A antes de responder | Una discrepancia contada |
| Decisión y presentación | Mismo `t_real` en `operator.response_selected` y `robot.response_presented` |
| A pedida, B tramitada por error, «Guíame» | Error del operador y error del participante sin distinguir |

### 9.1 Nota en el turno equivocado
- La nota lleva su turno (0 antes del primero). La orden atrasada para un turno anterior se rechaza con `stale_turn` y queda en `operator.command_rejected`.
- **Regresiones:** unitaria (la nota atrasada no se guarda y ninguna nota cambia de turno; nota antes del primer turno) y E2E con una orden atrasada enviada por el canal.

### 9.2 Discrepancias por turno y por clasificación final
- La discrepancia se decide al responder el turno, con la **clasificación final** (la última), y se registra una vez por turno respondido (`basis: final_classification_of_turn`).
- Todas las revisiones quedan en `operator.request_classified` (`reclassified`), y la tabla de turnos lleva `classification_revisions`.
- **Regresiones:** dos turnos B → dos discrepancias; B corregida a A → ninguna, con las dos revisiones en el historial; A corregida a B → una.

### 9.3 Decisión y presentación separadas
- `operator.response_selected` registra la **decisión y su aplicación** al estado de la pantalla, en el mismo instante dentro del simulador, con `decisionLatencyFromTurnEnd*`.
- `robot.response_presented` lo emite ahora la **vista del pasajero**: cuando el DOM de su panel (`data-testid="kiosk"`, la pantalla HTML del robot) muestra la pantalla esperada y el texto de la respuesta, envía la confirmación después del fotograma que la pinta (doble `requestAnimationFrame`). Lleva `confirmedBy: passenger_panel` y las latencias desde la decisión y desde el fin del turno.
- **Qué pantalla confirma:** el panel del pasajero. **Límites:** no se mide la pantalla 3D del robot, que se actualiza en el mismo fotograma pero no se comprueba; y la confirmación no demuestra que el participante haya leído la respuesta.
- Una respuesta se confirma una sola vez. La confirmación nombra **intento**, turno y respuesta (§9.8). Los duplicados, las de otro intento, las de otra respuesta y las posteriores a un cambio de pantalla se rechazan y registran (`robot.presentation_confirmation_rejected`). Una respuesta sustituida por otra, cuya pantalla cambió antes de confirmarse o cuyo intento se reinició queda como `robot.presentation_unconfirmed`.
- El resumen separa `decision_latency_median_real_ms` y `presentation_latency_median_real_ms`, y cuenta `responses_applied` y `responses_presented`.
- **Regresiones:** unitarias con actualización retrasada (la confirmación llega 300 ms de simulación después y conserva su tiempo), duplicados y respuestas sin confirmar; E2E con el participante fuera de alcance: la respuesta se decide, queda pendiente y se confirma una sola vez cuando el participante vuelve y el panel la pinta, con más de un segundo de diferencia entre decisión y presentación.
- En la sesión de muestra, las cinco respuestas llevan su decisión y su confirmación posterior, sin rechazos.

### 9.4 Procedencia del error del participante
- En C09, `participant.error` lleva `provenance`: `participant_choice`, `operator_route` u `operator_route_after_deviation`, y `operatorTurn`.
- La acción de confirmar B se conserva como acción del participante. Con `operator_route_after_deviation` no se registra discrepancia, porque el participante no pidió B, y el resumen la cuenta en `errors_after_operator_deviation`.
- La misión guionizada no añade estas claves.
- **Regresiones:** los tres casos de procedencia y la forma de los datos de la misión guionizada.

### 9.5 Nombres y recuentos
- La salida en pantalla pasa a ser `kind: screen_choice` (`offer_screen_choice`) y se cuenta en `wizard_screen_choice_offers`, no como aclaración.
- `turns_after_clarification` sustituye a «reformulaciones»: turnos abiertos tras una respuesta que no fue una tramitación. El diccionario advierte de que no demuestra una reformulación.
- Se cuentan aparte las informaciones de fuera del catálogo y las redirecciones de peticiones ajenas.

### 9.6 Decisiones de Work aplicadas
- **Explicación final:** texto aprobado, con la retirada de datos. Guion `c09-v2`; el hash del guion cambia y con él la identidad de las sesiones C09.
- **Bienvenida sin botón:** aceptada. Etiqueta impresa del robot B «Pide ayuda hablando» solo en C09 (prueba unitaria) y tarjeta inicial sin invitación a tocar la pantalla (prueba E2E).
- **Ciclo de aclaración:** se conserva con peticiones fuera del catálogo o ajenas intercaladas y se reinicia al tramitar un destino. Documentado así en D-033 y en el diccionario.
- **Peticiones ajenas a la tarea:** categoría `off_task` y respuesta `redirect_to_task`, registrada aparte; ni sin respuesta ni error del participante. Ficha ST-32 del catálogo.
- **Versión:** `0.4.0-b9`.

### 9.7 Pruebas de la ronda anterior (`9c7f8e6`)
- `npm run typecheck` sin errores; `npm test` 240/240.
- `npm run e2e` completa: **118/120** (25,5 min), con una carga media del sistema de 17 durante parte de la ejecución. Los dos fallos, descritos por separado:
  - **`checkin.spec.ts`, «asking for the other flight…»:** agotó el tiempo de 120 s al pulsar «Detener». La traza muestra el botón inestable y después desaparecido; la captura final, el robot ya en destino y el pasajero fuera del alcance de la pantalla. La prueba corría a ×8 y dependía de que el clic llegara antes de que el robot saliera de los 4 m. **Causa en la prueba**, corregida en §9.8.
  - **`screenreader.spec.ts`:** **no fue un timeout**, sino una aserción sobre el contenido del árbol de accesibilidad: el árbol se tomaba al cerrar el intento, antes de que el panel se redibujara con el éxito (≤ 100 ms). La prueba espera ahora al panel de éxito (`32121b4`).
- Repetidas aisladas pasaron (13/13), pero una repetición aislada no sustituye a la ejecución completa; la carga alta es una circunstancia observada, no una causa demostrada.

### 9.8 Revisión de Work sobre `32121b4`
**Confirmación de pantalla vinculada al intento.**
- **Caso reproducido por Work:** intento 1, turno 1, `route_CK-A` pendiente de confirmación; reinicio; intento 2, turno 1, `route_CK-A`; llega la confirmación atrasada del intento 1 y se aceptaba en el intento 2.
- **Corrección:** la confirmación lleva el intento (`confirmResponsePresented(attempt, turn, responseId)`), la clave de seguimiento es intento/turno/respuesta y la simulación rechaza con `other_attempt` la que no es del intento actual. Al reiniciar, una presentación pendiente queda como `robot.presentation_unconfirmed` (`attempt_reset`) en el intento antiguo. En la vista del pasajero, la clave del callback incluye el intento, el `requestAnimationFrame` pendiente se cancela cuando cambia la respuesta pendiente y el callback vuelve a comprobar intento, turno y respuesta antes de confirmar.
- **Regresión** (`wizard.test.ts`): el caso exacto de Work; la confirmación antigua se rechaza, la nueva se confirma una vez y la segunda es `duplicate`; los resúmenes de los dos intentos quedan 1 aplicada / 0 confirmadas y 1 / 1.

**Prueba de facturación del vuelo equivocado.**
- Corre a **×1**. Tras «Guíame», el participante camina hacia el robot mientras pulsa «Detener» cuando lo tiene al alcance, como haría una persona; el robot es más lento que el pasajero, así que la parada no depende de la velocidad del clic. Las comprobaciones son las mismas: un error por pedir Lisboa, cambio a Londres, ruta hasta la parada de A y un solo error.
- **Tiempo límite de la prueba:** pasó de 120 a 180 s porque el recorrido a ×1 dura más que a ×8. Lo que estabiliza la prueba es el recorrido, no el margen; el comentario de la PR que decía «no se amplió el timeout» era incorrecto (corrección documental aceptada por Work, sin repetir pruebas; los resultados de `1cad7be` se conservan).

**Pruebas de esta ronda:** (`1cad7be`, árbol limpio)

| Comando | Resultado |
|---|---|
| `npm run typecheck` | Sin errores |
| `npm test` | **241/241** (nueva: el caso exacto de Work sobre el intento) |
| `npm run e2e` completa | **120/120** (23,9 min; carga media de 5,0 al empezar), sin repeticiones aisladas |

Sesión de prueba (`docs/samples/c09/`) regenerada en esa ejecución sobre `1cad7be`.
