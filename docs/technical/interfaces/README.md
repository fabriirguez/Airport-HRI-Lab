# Interfaces HTML · documentación funcional

Los ocho elementos de la interfaz HTML del simulador en la versión final `7976663` (`final-2026-12-11`). No tienen modelo 3D: son páginas o paneles HTML que React dibuja sobre la escena o en vistas separadas. Por eso, en la matriz de cobertura, su modelo exportado figura como **«no aplica»**.

Cada ficha recoge:
- **finalidad**;
- **archivo de origen**, con la línea del commit `7976663`;
- **funcionamiento**: qué muestra, qué acciones tiene y qué registra;
- **relación con la experimentación**: casos C01–C10 de [`docs/TRACEABILITY.md`](../../TRACEABILITY.md) y requisitos R1–R15 de [`docs/academic/AIRPORT_HRI_LAB_CONTEXTO.md`](../../academic/AIRPORT_HRI_LAB_CONTEXTO.md);
- **evidencia visual.**

**Origen de las capturas** ([`captures/`](captures/)):
- **reutilizadas:** el paquete de medios del 11 de diciembre, compilado desde `7976663` con el árbol limpio;
- **nuevas:** solo las que faltaban, hechas con el mismo `dist` final (sello `79766630…`, árbol limpio) servido en local y manejado con Playwright con los mismos pasos que las pruebas E2E.

El script es `tools/docs/apps/captures.ts` y la procedencia de cada imagen está en el manifiesto. Todas las sesiones de las capturas son **pruebas automáticas** (`test=automated`), no datos de participantes.

**Comunicación entre ventanas:**
- Las vistas del pasajero, del investigador y del operador se comunican por un `BroadcastChannel` del navegador llamado `airport-hri-lab/v2` (`src/apps/shared/channel.ts:18`). Solo puede haber una ventana de pasajero, que reserva el bloqueo web `airport-hri-lab/passenger-session` (`channel.ts:19`).
- No hay servidor, red ni almacenamiento persistente. La sesión vive en la memoria de la pestaña del pasajero y se exporta como archivo.
- El reproductor y el modo de inspección no abren el canal.

| ID | Elemento | Vista | Captura principal |
|---|---|---|---|
| [`UI.kiosk`](#uikiosk--pantalla-del-robot-panel-html) | Pantalla del robot (panel HTML) | pasajero | [bienvenida](captures/ui_kiosk_welcome.jpg) · [confirmación](captures/ui_kiosk_confirm.jpg) |
| [`UI.taskCard`](#uitaskcard--tarjeta-de-tarea) | Tarjeta de tarea | pasajero | [A/B](captures/ui_taskcard_ab.jpg) · [facturación](captures/ui_taskcard_facturacion_boarding.jpg) |
| [`UI.disclaimer`](#uidisclaimer--franja-de-aviso) | Franja de aviso | pasajero, inspección | [A/B](captures/ui_taskcard_ab.jpg) |
| [`UI.controls`](#uicontrols--controles-del-pasajero) | Controles del pasajero | pasajero | [panel F](captures/ui_controls_board_overlay.jpg) · [observar V](captures/ui_controls_observe_mode.jpg) |
| [`UI.researcher`](#uiresearcher--vista-del-investigador) | Vista del investigador | `?view=researcher` | [facturación](captures/ui_researcher_attempt_closed.jpg) · [C09](captures/ui_researcher_c09.jpg) |
| [`UI.operator`](#uioperator--vista-del-operador-c09) | Vista del operador C09 | `?view=operator` | [operador](captures/ui_operator_c09.jpg) · [pasajero C09](captures/ui_passenger_c09_confirm.jpg) |
| [`UI.replay`](#uireplay--reproductor-de-sesiones-c10) | Reproductor de sesiones C10 | `?view=replay` | [isométrica](captures/ui_replay_isometric.jpg) |
| [`UI.inspect`](#uiinspect--modo-de-inspección-c01) | Modo de inspección C01 | `?view=inspect` | [índice](captures/ui_inspect_index.jpg) · [ST-29](captures/ui_inspect_st29.jpg) |

---

## UI.kiosk · Pantalla del robot (panel HTML)

**Finalidad:** es la superficie de interacción del participante con el robot. Es lo que se pulsa, mientras que la pantalla 3D del robot solo lo refleja (ROB-006). Está presente en todos los casos de uso con participante.

**Origen:**
- `src/apps/passenger/PassengerApp.tsx:131` (`Kiosk`), con `<section aria-label="Pantalla del robot">`;
- contenido por pantalla: `src/apps/shared/kioskModel.ts:16-62`;
- textos: `src/apps/shared/kioskCopy.ts:3-15`;
- acciones: `kioskModel.ts:70-78`.

**Funcionamiento:**
- **Qué muestra.** La pantalla de la misión (`KIOSK_SCREENS`, `src/sim/mission/mission.ts:28`), salvo tres vistas de presentación que tienen prioridad, en este orden (`kioskModel.ts:22-30`):
  - `success`: «Has llegado ✓»;
  - `standby`: «Pantalla en espera.» mientras el intento no está abierto;
  - `out_of_range`: «Acércate al robot para usar su pantalla.» a más de 4 m (`kioskRange`, `mission.ts:67`, `:240`).
- **Pantallas y botones:**

  | Pantalla | Título | Botones |
  |---|---|---|
  | `welcome` | «Hola. Puedo acompañarte a tu mostrador.» | «Pedir ayuda» (ninguno en C09) |
  | `choose` | «¿A qué mostrador vas?» o «¿Qué vuelo facturas?» | uno por destino |
  | `confirm` | «¿Te acompaño a este mostrador?» o «…a la cola de tus mostradores?» | «Guíame», «Cambiar» |
  | `guiding` | «Sígueme.», con «Quedan N m», o «Hay alguien delante: me detengo hasta que quede libre.» si hay bloqueo | «Detener» |
  | `paused` | «Me he detenido.» | «Reanudar», «Cambiar destino» |
  | `arrived` | «<lugar> · Te espero aquí» | «Elegir otro mostrador» |
  | `follow_wait` | «Te espero aquí.» | «Cambiar destino»; «Reanudar» cuando el pasajero vuelve a estar cerca |
  | `wizard_reply` (C09) | el texto del guion que elige el operador | ninguno |

- **Acciones.** Cada botón llama directamente a la simulación de la pestaña (`runKioskAction` → `openDestinations`, `selectDestination`, `requestGuide`, `stopRobot` o `resumeRobot`). Las demás ventanas las ven por instantáneas y eventos.
- **Eventos que registra:**
  - `participant.kiosk_destinations_opened`, `destination_selected`, `guide_requested`, `robot_stop_requested` y `robot_resume_requested`;
  - del lado del robot, `robot.screen_changed` y `robot.state_changed`.

**Relación con la experimentación:**
- **C02 (recorrido cognitivo):** la secuencia «Pedir ayuda» → elegir → «Guíame».
- **C03 (inspección de estándares):** foco del panel, región `role="status"` (`PassengerApp.tsx:147`, `:151`).
- **C06 (test con medidas):** errores y tiempos salen de estas acciones.
- **C09:** respuestas del operador en `wizard_reply`.
- **Requisitos:** R3 (eventos) y R12 (en C09 la pantalla no ofrece «Pedir ayuda»; la petición es oral).

**Evidencia:** [bienvenida](captures/ui_kiosk_welcome.jpg), [confirmación](captures/ui_kiosk_confirm.jpg), [confirmación en C09](captures/ui_passenger_c09_confirm.jpg) y [pausa en el reproductor](captures/ui_replay_isometric.jpg). Capturas de la fase C: [A/B tras «Empezar»](../renders/app/app_passenger_ab_start.jpg) y [facturación tras «Empezar»](../renders/app/app_passenger_facturacion_start.jpg).

## UI.taskCard · Tarjeta de tarea

**Finalidad:** presenta la tarea al participante y marca el inicio medible del intento.

**Origen:**
- `src/apps/passenger/PassengerApp.tsx:233` (`TaskCard`);
- tarjeta de embarque: `PassengerApp.tsx:167-182` (`BoardingCard`);
- inicio del intento: `MissionSim.acceptTask`, `src/sim/mission/mission.ts:231-238`.

**Funcionamiento:**
- **Cuándo aparece.** Es un diálogo modal (`role="dialog"`, `aria-modal`). Se muestra mientras el intento está en `not_started`: al empezar la sesión y después de «Reiniciar intento».
- **Contenido:**
  - «Tarea · intento N» y la instrucción de la tarea;
  - una línea de ayuda con los controles;
  - el botón «Empezar», con el foco puesto.
- **Variantes por escenario:**
  - En **facturación**, la tarea va acompañada de una **tarjeta de embarque simulada**: compañía, vuelo, destino, salida, asiento y código del participante. No indica mostradores; eso lo da el panel de salidas.
  - En **C09**, la instrucción sale del guion y una ficha aparte dice «Mostrador A».
- **Mientras está abierta:**
  - el resto de la interfaz queda inerte (`PassengerApp.tsx:389`, `:433`, `:441-442`): las teclas no actúan (`:373`) y no se puede andar (`:79-81`);
  - el tabulador no sale de la tarjeta y Escape no la cierra.
- **Al pulsar «Empezar».** Se registra `participant.task_accepted` y empieza el tiempo en tarea. Después queda una franja «Tarea: …». Al cerrar el intento aparece «Tarea finalizada · Espera las indicaciones de la persona que modera la sesión.»

**Relación con la experimentación:**
- **C06:** el tiempo en tarea se mide desde `task_accepted` hasta `system.attempt_closed`.
- **R1:** las tareas se definen por configuración.
- **C09:** instrucción de petición oral.
- **Cambio de comportamiento desde `0.3.0-b8`:** ya no se puede andar antes de «Empezar». En `8a91a40` sí se podía (`docs/LIMITATIONS.md:22`).

**Evidencia:** [A/B antes de «Empezar»](captures/ui_taskcard_ab.jpg), [facturación con tarjeta de embarque](captures/ui_taskcard_facturacion_boarding.jpg) y [C09, petición oral](captures/ui_passenger_c09_oral_request.jpg).

## UI.disclaimer · Franja de aviso

**Finalidad:** honestidad hacia el participante. Deja claro que es un prototipo académico, que el escenario es hipotético y que no es la interfaz real del robot de referencia.

**Origen:** `src/apps/passenger/PassengerApp.tsx:428`. También aparece en el modo de inspección (`src/apps/inspect/InspectApp.tsx:75`).

**Funcionamiento:** franja fija en la parte superior de la vista del pasajero. No tiene acciones ni registra eventos. Texto exacto: «Prototipo académico · escenario hipotético T4-P2 · no es la interfaz real del robot de Incheon».

**Relación con la experimentación:**
- **R12** (honestidad sobre la voz y la IA, junto con los avisos de «voz simulada» de las vistas del operador y del investigador);
- ética de la sesión;
- aparece en la vista del pasajero, en el modo de inspección y en la página de propuestas de robot; la vista del investigador no la muestra.

*Corregido en D6:* la versión anterior afirmaba algo sobre las capturas de la memoria que no se había comprobado.

**Evidencia:** visible arriba en [A/B](captures/ui_taskcard_ab.jpg), en [C09](captures/ui_passenger_c09_confirm.jpg) y en [inspección](captures/ui_inspect_st29.jpg).

## UI.controls · Controles del pasajero

**Finalidad:** mover al pasajero, cambiar de cámara, consultar el panel de salidas en facturación y desactivar los atajos de una tecla, por accesibilidad.

**Origen:** `src/apps/passenger/PassengerApp.tsx:433-440` (ayuda y botones); teclado en `:371-383` (asignación `:76-85`); cámara en `:104-117`; panel de salidas en `:186-210`.

**Funcionamiento:**
- **Movimiento:**
  - W/↑ y S/↓ para avanzar y retroceder;
  - A/D o ←/→ para girar;
  - Q/E o Mayús+←/→ para desplazarse de lado.
- **«Observar al robot (V)»** pasa a una cámara 4,2 m por detrás del robot. La posición del pasajero no cambia y aparece el aviso «Observando al robot · tu posición no cambia».
- **«Panel de facturación (F)»** solo existe en facturación. Abre el panel de salidas, legible a menos de 14 m.
- **«Atajos de una tecla (W/A/S/D, Q/E, F, V)»** es una casilla que desactiva las letras. También se desactivan con `?shortcuts=off`.
- **Cámara del pasajero:** ojo a 1,60 m, campo de visión de 70°.
- **Eventos que registra:** `participant.camera_changed`, `participant.board_consulted` y `participant.shortcuts_changed`.

**Relación con la experimentación:**
- **C03:** atajos de una tecla desactivables, criterio WCAG 2.1.4. No se afirma conformidad con WCAG 2.2 (`docs/LIMITATIONS.md:25`).
- **C06:** la consulta del panel en facturación.
- **R3:** eventos.

**Evidencia:** [panel de facturación abierto](captures/ui_controls_board_overlay.jpg), [modo observar](captures/ui_controls_observe_mode.jpg) y la barra inferior de [A/B](captures/ui_taskcard_ab.jpg).

## UI.researcher · Vista del investigador

**Finalidad:** moderar la sesión y exportar los datos desde otra ventana, que no ve el participante.

**Origen:**
- `src/apps/researcher/ResearcherApp.tsx:55` (`?view=researcher`, `src/main.tsx:12`);
- órdenes: `src/apps/shared/session.ts:32-43`;
- vinculación con la sesión: `session.ts:15-25`;
- exportación CSV: `src/sim/export/csv.ts:140-145`.

**Funcionamiento:**
- **Escena 3D.** Isométrica, sin cubierta, con robot, pasajero, ruta y punto de inicio. Aviso «Vista del investigador · no mostrar al participante · isométrica».
- **Tabla de estado del intento:**
  - estado, tiempo en tarea, último destino, errores y ayudas;
  - robot (estado, velocidad, distancia restante, pantalla);
  - condiciones;
  - control: «guionizado por pantalla» o «Mago de Oz (C09)…», con « · prueba automática» añadido si la sesión procede de una prueba automática (`ResearcherApp.tsx:164`);
  - atajos;
  - distancias robot–pasajero y pasajero–zona objetivo.
- **Botones:**
  - «Marcar ayuda», «Marcar abandono» y «Reiniciar intento», que generan eventos `moderator.*`;
  - «Exportar JSON» y CSV de eventos, poses, intentos y, en C09, turnos.
- **Además:** minimapa 2D, lista de los últimos 60 eventos, sello de compilación y configuración, y sesiones anteriores para descargar.
- **Conexión.** Se conecta con `hello` y queda vinculada a la sesión que emite. Si no recibe una instantánea en 3 s, la sesión cuenta como «sin señal».

**Relación con la experimentación:**
- **R9:** controles del moderador separados del participante.
- **C04 y C05:** la exportación aporta el material para la entrevista y el cuestionario.
- **C06:** métricas en vivo y exportación.
- **C09:** fila «Control» y CSV de turnos.
- **R5, R7 y R13:** exportación abierta, identidad de compilación y configuración, sesiones de prueba marcadas.

**Evidencia:** [facturación antes de empezar](captures/ui_researcher_facturacion_start.jpg), [intento cerrado con éxito](captures/ui_researcher_attempt_closed.jpg) y [sesión C09](captures/ui_researcher_c09.jpg). Esta última muestra «Compilación 79766630b437 · árbol limpio».

## UI.operator · Vista del operador C09

**Finalidad:** el Mago de Oz de C09. Una persona escucha en la sala la petición oral del participante y elige la respuesta escrita del robot dentro de un guion cerrado.

**Origen:**
- `src/apps/operator/OperatorApp.tsx:24` (`?view=operator`);
- guion: `src/data/wizard/c09.script.json` (`c09-v2`);
- órdenes: `src/apps/shared/session.ts:51-67`;
- simulación: `src/sim/mission/mission.ts:349-482`;
- condiciones obligatorias: `mission.ts:712-721` y `PassengerApp.tsx:51-59`.

**Funcionamiento:**
- **Configuración obligatoria del pasajero:**
  - abierto con `?mode=wizard`, en la misión A/B, tarea T-A;
  - seguimiento fijo y colisiones desactivadas.
  - Si no se cumple, la vista del pasajero muestra «Configuración no válida para el modo C09».
- **Qué ve el operador:**
  - el aviso «Voz simulada… No hay reconocimiento de voz»;
  - lo que el participante ve en la pantalla del robot.
- **Controles:**
  - marcas manuales de inicio y fin de turno;
  - transcripción (el participante no la ve);
  - clasificación en una de las 5 categorías del guion: petición clara A o B, ambigua, fuera del catálogo, ajena a la tarea;
  - respuesta: la prevista va marcada «según guion»; apartarse del guion pide un segundo clic y queda registrado como error del operador;
  - notas y la explicación final cuando se cierra el intento.
- **Qué no decide el operador.** «Guíame» sigue siendo una acción del participante: el operador solo puede llevar la pantalla a la confirmación.
- **Confirmación de presentación.** La pantalla del pasajero confirma que ha pintado cada respuesta (`robot.response_presented`). Eso no demuestra que el participante la haya leído.

**Relación con la experimentación:**
- **C09 (Mago de Oz):** técnica 14 (Maestro §5).
- **R6:** WoZ con vistas separadas y respuestas cerradas.
- **R12:** honestidad sobre la voz.
- **Métricas del operador** en el resumen y en el CSV de turnos.
- **Versiones:** solo existe en `7976663`, no en `8a91a40` (`8a91a40:src/main.tsx:6-8`).

**Evidencia:** [vista del operador tras un turno](captures/ui_operator_c09.jpg), [pasajero en C09: petición oral](captures/ui_passenger_c09_oral_request.jpg) y [pasajero en C09: confirmación](captures/ui_passenger_c09_confirm.jpg).

## UI.replay · Reproductor de sesiones C10

**Finalidad:** el test retrospectivo. Se vuelve a ver una sesión exportada para comentarla con el participante.

**Origen:** `src/apps/replay/ReplayApp.tsx:35` (`?view=replay`) y `src/sim/replay/replay.ts` (`SessionReplay`).

**Funcionamiento:**
- **Carga.** Se carga un archivo de sesión JSON (`airport-hri-lab/session@…`) desde un selector de archivo. No hay carga automática de muestras.
- **Comprobación de compatibilidad.** Se verifican los hashes del plano, del escenario, de la configuración de facturación y del guion C09; si no coinciden, rechaza el archivo. Los textos se presentan como exactos solo para las versiones `0.3.0-b8` y `0.4.0-b9`.
- **Controles:** «Reproducir»/«Pausa», evento anterior y siguiente, velocidad ×0,5 a ×4, deslizador de instante y cambio a la vista del pasajero.
- **Panel «Instante reconstruido».** Muestra la fidelidad de cada dato: exacto, interpolado, mantenido, estimado o no registrado. La ruta planificada y el temporizador de espera se marcan «no registrado».
- **Qué no hace:** no vuelve a simular; reconstruye a partir de los eventos y de las poses a 5 Hz.

**Relación con la experimentación:**
- **C10 (test retrospectivo):** técnica 15.
- **R8:** reproducción de sesiones.
- **Pérdida de seguimiento.** Solo aparece en sesiones grabadas con `?following=adaptive`.
- **Archivos de `8a91a40`:** se pueden abrir, pero el reproductor advierte que los textos son los actuales y no evidencia histórica (`docs/LIMITATIONS.md:20`).

**Evidencia:** [sesión de muestra A/B, vista isométrica, en la pausa](captures/ui_replay_isometric.jpg), con la muestra [`docs/samples/c10/sesion-ab-prueba-automatica.json`](../../samples/c10/sesion-ab-prueba-automatica.json).

## UI.inspect · Modo de inspección C01

**Finalidad:** la evaluación heurística. Se accede directamente a cada estado del sistema sin ejecutar una sesión.

**Origen:**
- `src/apps/inspect/InspectApp.tsx:88` (`?view=inspect`, `&state=ST-xx`);
- catálogo: `src/apps/inspect/stateCatalogue.ts:65-179`, 32 entradas;
- documento generado: [`docs/STATE_CATALOGUE.md`](../../STATE_CATALOGUE.md), comprobado por `tests/unit/stateCatalogue.test.ts`.

**Funcionamiento:**
- **Índice** de los 32 estados en 9 grupos.
- **Cada estado** se reconstruye con la simulación real (`MissionSim`, sesión `INSPECT-ST-xx`). Reutiliza la misma escena, tarjeta, panel de salidas y pantalla que la vista del pasajero, con los botones sin efecto.
- **Botones:**
  - «Observar al robot» / «Vista del pasajero»;
  - «Pantalla del robot de cerca»;
  - «Ver sin color» (escala de grises).
- **Qué no hace:** no es una sesión; no registra datos ni abre el canal.

**Relación con la experimentación:**
- **C01 (evaluación heurística):** técnica 01.
- **R10:** estados inspeccionables con catálogo.
- **C02:** cada paso del recorrido tiene su ficha (ST-02, ST-03, ST-05).
- **Versiones:** no existe en `8a91a40`.

**Evidencia:** [índice](captures/ui_inspect_index.jpg) y [ST-29, confirmación tramitada en C09](captures/ui_inspect_st29.jpg). Las 32 fichas, con sus imágenes `st-*.png` en `docs/screenshots/`, son de la generación de las pruebas E2E. Como esas imágenes se hicieron antes del último cambio de `src/` (`bee9bbb`), aquí no se presentan como capturas de la versión final.
