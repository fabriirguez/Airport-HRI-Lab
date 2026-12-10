# Bloque 9 — Mago de Oz (C09; F3-1…F3-3; D-033)

Fecha: 2026-12-10 · Estado: **entregado para auditoría de Work** · Rama `fase3/b9-mago-de-oz` desde `d25836e` (PR #18 fusionada) · PR independiente, abierta.

**Versiones.**
- La referencia académica sigue siendo **`8a91a40`**.
- La misión por defecto, guionizada por pantalla, no cambia: mismo comportamiento y mismos `params`, y por tanto mismos `paramsHash` y `effectiveHash` que antes del bloque.
- El modo C09 solo existe si se pide con `?mode=wizard`.
- `meta.appVersion` sigue siendo `0.3.0-b8`. El código se identifica por `meta.build.commit` (§7, pregunta 5).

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
| Explicación final al participante (C09) | Hecho, **texto propuesto** | La muestra el operador con el intento cerrado (§7, pregunta 1) |
| Datos de pruebas automáticas identificados como pruebas | Hecho | `?test=automated` → `meta.automatedTest = true`, `sessionType = demo`; participante `PRUEBA-AUTOMATICA` |

## 2. Guion y ramas
**Consigna:** «Tienes que facturar. Pídele al robot de viva voz que te ayude a llegar a tu mostrador.» **Tarjeta:** «Mostrador A».

| Clasificación del operador | Respuesta del guion | En la pantalla del robot |
|---|---|---|
| Petición clara de A | Tramitar A | Confirmación existente «¿Te acompaño a este mostrador? · Mostrador A», con «Guíame» y «Cambiar» |
| Petición clara de B | Tramitar B, sin corregir hacia A | Confirmación de B. Se registra `system.request_target_discrepancy` (B pedido, A en la tarea). Si el participante pulsa «Guíame», el error de destino es suyo (`participant.error`), como en la misión por defecto |
| Ambigua (1.ª) | «¿A qué mostrador quieres ir?» | Texto, sin botones |
| Ambigua (2.ª) | «Dime la letra de tu mostrador» | Texto, sin botones |
| Ambigua (3.ª y siguientes) | «Puedes elegir tu mostrador en la pantalla» | Texto y lista «Mostrador A» / «Mostrador B». El participante elige tocando: flujo existente |
| Fuera del catálogo | «En esta prueba puedo acompañarte al mostrador A o al B. ¿A cuál quieres ir?» | Texto; después siguen las ramas |

- **Escalera de aclaraciones:** se cuenta por intento hasta que se tramita un destino. Una petición fuera del catálogo intercalada no la reinicia. Es un supuesto de protocolo (D-033, §7, pregunta 3).
- **Bienvenida C09:** el título de siempre («Hola. Puedo acompañarte a tu mostrador.») **sin el botón «Pedir ayuda»**, porque la petición es oral. La pantalla 3D del robot tampoco lo muestra.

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
| Respuesta efectivamente presentada | `robot.response_presented` (texto o destino, pantalla, latencia desde el fin del turno en reloj real y de simulación) | `robot` |
| Turnos | `operator.turn_started` / `turn_ended` (`boundary: manual`) | `operator` |
| Errores del operador | `operator.error` (`script_deviation`) | `operator` |
| Órdenes rechazadas | `operator.command_rejected` | `operator` |
| Notas y explicación final | `operator.note`, `operator.debrief_shown` | `operator` |
| Acciones del participante en la pantalla | `participant.guide_requested`, `participant.destination_selected`… | `participant` |

**Resumen por intento** (CSV de intentos): turnos, aclaraciones, reformulaciones (turnos que siguen a una aclaración o a la información de fuera del catálogo), errores del operador, discrepancias y mediana de la latencia del operador. Valen `na` en sesiones guionizadas y `unknown` en archivos anteriores.

**Tabla nueva `…_turnos.csv`:** una fila por turno con marcas, transcripción, clasificación, respuesta prescrita, elegida y presentada, y latencia.

## 4. Aislamiento
Cada orden lleva sesión, intento, turno e identificador único. La simulación del pasajero rechaza y registra:
- la orden para **otra sesión**, también la de una pestaña de pasajero recargada;
- el **identificador repetido**: la orden se aplica una sola vez;
- la orden para **otro intento**, por ejemplo tras «Reiniciar intento», o para un **turno anterior**;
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

**Sesión de prueba** (`docs/samples/c09/`): JSON y los cuatro CSV de una sesión completa generada por la E2E. El recorrido es fuera del catálogo, dos aclaraciones, A, «Guíame», éxito y explicación final. Está marcada como prueba automática (`LEEME.md`).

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
1. **Texto de la explicación final** (propuesto): «Gracias por tu participación. En esta prueba, una persona del equipo escuchaba lo que le decías al robot y elegía su respuesta entre frases preparadas de antemano. El robot no entendía la voz por sí mismo ni usaba inteligencia artificial. Si tienes alguna pregunta, puedes hacerla ahora.» ¿Se aprueba o se sustituye?
2. **Bienvenida sin «Pedir ayuda» en C09:** ¿correcta? La pantalla conserva el saludo. La etiqueta impresa «PEDIR AYUDA» bajo el asidero del robot B sigue visible en la escena 3D, aunque no es interactiva.
3. **Escalera de aclaraciones:** ¿se cuenta por intento sin reiniciar con una petición fuera del catálogo, como ahora, o se reinicia?
4. **Peticiones que no encajan en ninguna categoría** (por ejemplo, una pregunta sobre otra cosa): el operador puede anotarlas y cerrar el turno sin respuesta, pero el guion no tiene una respuesta para ellas. ¿Se añade una?
5. **Etiqueta de versión:** ¿se cambia `appVersion` (por ejemplo, a `0.4.0-b9`)?

## 8. Límites
- **La voz es simulada:** no hay audio, grabación ni reconocimiento. La transcripción es la del operador y puede contener sus errores.
- **Los límites del turno los marca el operador a mano:** sus duraciones y la latencia dependen de su reacción, no son tiempos de habla.
- La latencia se mide en reloj real desde la marca de fin del turno hasta que la respuesta se presenta. Incluye el tiempo que tarda la orden en llegar por el canal local, del orden de milisegundos.
- **El operador debe estar en la misma sala** y su ventana no debe verla el participante. El simulador no lo garantiza: es una condición del protocolo.
- El modo C09 solo cubre la misión A/B con la tarea T-A. Facturación, seguimiento adaptativo y colisiones quedan fuera, como pidió Work.
- La explicación final se muestra en la pantalla. La explicación oral del moderador queda fuera del simulador.
- No hay reproducción de sesiones ni acabado visual final: corresponden al bloque siguiente.
