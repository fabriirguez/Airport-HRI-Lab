# Bloque 10 — Reproductor de sesiones, acabado visual acotado y cierre (C10; F3-4, F3-5; F5; D-034)

Fecha: 2026-12-11 · Estado: **cerrado: visto bueno técnico de Work sobre `2b70b6c`** · Rama `fase3/b10-reproductor-acabado` desde `8feea4f` (PR #19 fusionada) · PR independiente, abierta, con commits separados por parte.

**Versiones.** La referencia académica sigue siendo **`8a91a40`**. La misión predeterminada (A/B, guiado fijo, sin colisiones, control guionizado) no cambia. `appVersion` sigue en `0.4.0-b9`. Los resultados de este informe se identifican por el commit del build (§6).

## 1. Encargo y resultado
| Punto (Work, 2026-12-10) | Resultado | Evidencia |
|---|---|---|
| Cierre de la PR #19 | Hecho | Explicación del timeout corregida; D-033 aceptada; fusionada en `8feea4f` con cabeza `cdbe5e5` |
| Reproductor: cargar una sesión, reproducir, pausar, saltar a un instante | Hecho | `?view=replay`; `src/sim/replay/replay.ts`; `tests/unit/replay.test.ts`; `tests/e2e/replay.spec.ts` |
| Qué estados y mensajes reconstruye fielmente; límites documentados | Hecho | §2, §3 y D-034; fidelidad declarada por dato en la propia vista |
| Acabado visual: materiales, iluminación y señalización; referencias contrastadas; capturas comparables; elementos estimados identificados | Hecho, acotado | §4; `docs/screenshots/visual-before/` y `visual-after/` con la misma cámara |
| Documentación de cierre: roadmap, trazabilidad, arranque, limitaciones, resumen para Claude Desktop | Hecho | `docs/ROADMAP.md` y `docs/TRACEABILITY.md` (secciones de cierre), `README.md`, `docs/LIMITATIONS.md`, `docs/academic/RESUMEN_PARA_CLAUDE_DESKTOP.md` |
| Validación: pruebas durante el desarrollo, batería completa, ensayo de rendimiento y sin internet | Hecho | §8 (validación definitiva); §6 es la validación histórica de la entrega inicial |
| Commits y PR diferenciados, sin fusionar; referencia académica y condiciones predeterminadas intactas | Hecho | Tres commits en la PR: reproductor, acabado visual, documentación |

## 2. Reproductor de sesiones (C10, R8)
**Qué hace.** Carga en el navegador un JSON exportado (`session@0.1` o `0.2`) y, para cualquier instante del reloj de simulación, muestra la escena 3D (isométrica o desde los ojos del pasajero), el panel del robot con su pantalla y su mensaje, las pantallas 3D del robot B, el intento, el mapa 2D y la lista de eventos. Controles: «Reproducir» / «Pausa» en reloj real por una velocidad (×0,5 a ×4), barra de instante, salto al evento anterior o siguiente y clic en cualquier evento.

**Cómo reconstruye.** No vuelve a simular. Pliega los eventos hasta el instante pedido y lee las poses a 5 Hz. El panel y las pantallas del robot se dibujan con el **mismo código** que la vista en vivo (`kioskModel`, `robotLookFor`) sobre el estado reconstruido.

| Dato | Fidelidad | Fuente |
|---|---|---|
| Pantalla del panel (qué pantalla) y sus botones | **Exacta** en cada instante | `robot.screen_changed`, destinos elegidos y pedidos, respuestas C09 |
| Título y texto del panel y de las pantallas del robot | **Exactos solo en archivos de `0.3.0-b8` y `0.4.0-b9`** (mismo código de textos). En versiones anteriores, incluida `8a91a40`, se muestran los textos actuales con una advertencia: no son evidencia histórica | `kioskModel` / `robotLookFor` sobre el estado reconstruido |
| Estado del robot (idle, interact, guide, paused, arrived, waiting_passenger, blocked) | **Exacta** | `robot.state_changed` |
| Intento: estado, destino elegido y pedido, errores, ayudas, desenlace | **Exacta** | eventos del participante, moderador y sistema |
| «Reanudar» disponible en la espera adaptativa | **Exacta** | `follow_recovered`, `follow_recovery_revoked`, `follow_resumed` |
| Respuestas del operador (C09), confirmación tramitada, explicación final | **Exacta** | `operator.response_selected`, `operator.debrief_shown` |
| Posiciones y rumbos | **Exactas** en cada muestra (cada 200 ms); **interpoladas** linealmente entre dos muestras del mismo intento; **mantenidas** tras la última. En archivos sin `poses[].attempt` el intento de cada muestra se reconstruye desde los reinicios; la muestra del instante de un reinicio no se usa | `poses[]`, `moderator.attempt_reset` |
| Tras un reinicio | **Exacta** en el instante del reinicio (salida del robot y del pasajero); **mantenida** hasta la primera muestra del intento nuevo, porque el participante puede haber empezado a moverse | `moderator.attempt_reset`, `robotHome`, `plan.start` |
| Zona del pasajero (colas compartidas) | **Exacta**: misma regla que la simulación (objetivo, último pedido, otro coincidente) | poses y destinos |
| Distancia restante («Quedan N m») | **Estimada**: línea recta hasta la parada del destino pedido | no está en el archivo |
| Ruta planificada, temporizador de espera de 3 s, aviso del investigador, cámara del participante, pulsaciones | **No registrados** | — |

Cada dato lleva su etiqueta en la vista («exacto», «interpolado entre muestras», «estimado», «no registrado»), y la fila «Textos del panel» dice si son los de la versión del archivo. La configuración del archivo se comprueba **por hash** (plano, escenario, facturación y guion C09, con el mismo cálculo que las exportaciones): si difiere, aunque el identificador coincida, se rechaza con el motivo; si falta, se declara no verificada. Un archivo de una versión con otros textos se carga con la advertencia visible.

## 3. Comparación original / reconstruido (F3-5)
**Unitarias** (`tests/unit/replay.test.ts`): cuatro sesiones simuladas paso a paso, con el pasajero caminando con la entrada normal (sin teletransportes): A/B con destino incorrecto, pausa, reanudación, reinicio y éxito; seguimiento adaptativo con espera, recuperación retirada y reanudación; facturación; y C09. En **todos los pasos de 50 ms** coinciden pantalla, estado del robot, intento, «Reanudar», título y botones del panel y aspecto del robot. Las posiciones son exactas en cada muestra y se desvían como máximo 0,15 m entre muestras (interpolación a 200 ms con ≤ 1,4 m/s).

**E2E** (`tests/e2e/replay.spec.ts`): una sesión A/B en vivo a ×1 con investigador, ocho momentos capturados (bienvenida, elegir, confirmar, guiando, pausa, robot en destino, en la zona, éxito), el JSON descargado desde el investigador y los mismos instantes en el reproductor. Resultado en `docs/samples/c10/comparacion-original-reconstruido.json`:

| Momento | t (ms) | Pantalla original → reconstruida | Robot original → reconstruido | Desviación robot (m) | Desviación pasajero (m) | Poses |
|---|---|---|---|---|---|---|
| bienvenida | 4350 | welcome → welcome | idle → idle | 0.000 | 0.000 | interpolated |
| elegir | 4800 | choose → choose | interact → interact | 0.000 | 0.000 | exact |
| confirmar | 5150 | confirm → confirm | interact → interact | 0.000 | 0.000 | interpolated |
| guiando | 6500 | guiding → guiding | guide → guide | 0.024 | 0.000 | interpolated |
| pausa | 6900 | paused → paused | paused → paused | 0.010 | 0.000 | interpolated |
| robot en destino | 45300 | arrived → arrived | arrived → arrived | 0.000 | 0.000 | interpolated |
| en la zona | 46700 | arrived → arrived | arrived → arrived | 0.000 | 0.070 | interpolated |
| éxito | 50700 | arrived → arrived | arrived → arrived | 0.000 | 0.000 | interpolated |

En los ocho momentos coinciden pantalla, vista del panel, título, estado del robot y datos del intento; la desviación máxima de posición es la que muestra la tabla. Los instantes capturados caen entre muestras de pose, de ahí la etiqueta «interpolado».

**Límites de la comparación:** el instante original se toma del estado publicado por la vista del pasajero (cada 100 ms); las desviaciones de posición proceden de la interpolación entre muestras. Lo no registrado (ruta, temporizador) no puede compararse.

## 4. Acabado visual acotado
**Alcance:** materiales, iluminación y señalización sobre la terminal y Compañero actuales, sin cambiar geometría, navegación, rutas ni presupuesto de dibujo. Sin mapas de sombras.

| Elemento | Antes | Después | Base |
|---|---|---|---|
| Suelo | Beige cálido casi uniforme, junta débil, rugosidad 0,35 | Piedra gris más fría, junta de 3 px y veteado leve, rugosidad 0,5 | Estimación (D-029); el suelo pulido de las fotografías del robot de Incheon solo como pista general |
| Luz | Ambiente 0,3; hemisférica 1,5; principal 1,3; relleno frío 0,55 | Ambiente 0,12; hemisférica 1,15; principal cálida 1,7; relleno frío 0,75; contra 0,35 | Estimación: luz cálida rebotada de la cubierta de bambú y luz fría de la fachada (D-029) |
| Islas | Caja clara mate con remate gris | Cuerpo más claro, remate oscuro satinado | Estimación |
| Compañero | Carcasa rugosidad 0,5; plinto mate | Carcasa 0,28 (brillo), plinto y bisel satinados | Acabado solo; diseño y cotas de D-024/D-025 intactos |
| Señalización | Sin cambios: contrastes comprobados en el bloque 8 | — | — |

- **Prueba descartada:** una primera versión con el suelo muy brillante (rugosidad 0,22) producía un reflejo quemado de la luz principal en primer plano; se retiró.
- **Capturas comparables** (misma cámara, mismo rasterizador): `docs/screenshots/visual-before/` y `visual-after/`: `ac2-ab.png`, `ac2-facturacion.png` (desde START-1 hacia el norte, `tools/pilot/capture-ac2.ts`), `robot-guiding.png`, `robot-closeup.png`, `checkin-guiding.png` y `researcher-iso.png`.
- **Elementos estimados:** todo el acabado (D-018, D-029, D-034). Las referencias disponibles son textos y planos; no hay fotografías de la T4 inspeccionadas en pantalla, y las fotografías de prensa del robot de Incheon (`assets/reference-private`, no publicadas) no se reproducen (D-024).
- **Presupuesto:** `researcher-m7.spec.ts` y `robotScreen.spec.ts` pasan tras el cambio (llamadas de dibujo dentro de M-7; contraste de las pantallas del robot sin cambio: no llevan mapeo tonal). El ensayo de dos minutos se repite en §6.

## 5. Documentación de cierre
- `docs/ROADMAP.md` y `docs/TRACEABILITY.md`: sección «Estado al cierre» con cada criterio y requisito.
- `README.md`: arranque, vistas y parámetros, incluido el reproductor.
- `docs/LIMITATIONS.md`: lista única de limitaciones y pendientes.
- `docs/academic/RESUMEN_PARA_CLAUDE_DESKTOP.md`: versión final, funciones, cambios respecto a `8a91a40`, datos y lo que la memoria no debe afirmar.
- `docs/ARCHITECTURE.md`: módulos `sim/replay` y `apps/replay`.
- `DECISIONS.md`: D-033 con su fusión; D-034.

## 6. Validación histórica (entrega inicial, `b37fcab`)
Esta sección conserva la validación de la entrega inicial. **La validación definitiva del código final es la de §8**, porque las dos revisiones de Work cambiaron el reproductor y sus pruebas después de `b37fcab`.

**Commit medido entonces:** `b37fcab` (árbol limpio): tres commits separados sobre `8feea4f`: `16f146e` (reproductor), `bd60856` (acabado visual) y `b37fcab` (documentación).

| Comando | Resultado |
|---|---|
| `npm run typecheck` | Sin errores |
| `npm test` | **246/246** (nuevas: 5 de `replay.test.ts`) |
| `npm run e2e` completa | **122/122** sobre `b37fcab` (25,3 min; carga media 4,5 al empezar). Incluye las dos del reproductor, las dos sin red (`offline.spec.ts`), el presupuesto M-7 (`researcher-m7.spec.ts`) y el contraste renderizado de las pantallas del robot tras el acabado |
| `tests/e2e/researcher-m7.spec.ts`, `robotScreen.spec.ts`, `concepts.spec.ts` tras el acabado visual | 11/11 (ejecución específica durante el desarrollo), repetidas dentro de la batería completa |

**Pruebas específicas durante el desarrollo** (antes de la batería): `replay.spec.ts` se corrigió cuatro veces por fallos del propio test, no del reproductor: contraste de la lista de eventos (filas atenuadas con opacidad; ahora fondo blanco y borde), lectura del DOM del panel antes de que se redibujara con la instantánea (≤ 100 ms; ahora espera), lectura del instante antes de que React confirmara el salto (ahora `expect.poll`), y un salto «anterior» desde la primera marca, que no existe. Un fallo intermedio con `robot en destino` fue la misma carrera del DOM.

**Sesiones de ejemplo:** las de esta entrega inicial se regeneraron después; las que están en el repositorio proceden de la batería definitiva sobre `bee9bbb` (§8).

**Ensayo de rendimiento de dos minutos:** el definitivo está en §8, sobre `4a850bf` con el árbol limpio y corriente; el código es el mismo que el de `bee9bbb`.

## 7. Pendientes (lista única)
Ver `docs/LIMITATIONS.md`. Los que dependen de personas: la comprobación manual con VoiceOver (Fabricio, antes de la defensa), la auditoría final de Work y la aprobación de las decisiones que siguen como propuestas (D-026 a D-029 y D-034).

## 8. Correcciones tras las revisiones de Work de la PR #20 y validación definitiva
1. **Reinicios y archivos antiguos.** Sin `poses[].attempt`, tras el primer reinicio la reproducción se quedaba en la salida. Ahora el intento de cada muestra se reconstruye desde los reinicios (una muestra estrictamente posterior a un reinicio pertenece al intento que abrió; la tomada en el mismo instante es ambigua y no se usa), nunca se interpola entre intentos y la posición de salida solo es «exacta» en el instante del reinicio: después queda «mantenida» hasta la primera muestra. **Regresión:** archivo sin `poses[].attempt` ni `exportedAt` con movimiento en el segundo intento, comparado paso a paso con la sesión en vivo.
2. **Colas compartidas.** Caso de Work reproducido (tarea T-ZM2043, petición ZM2041, pasajero en la cola compartida: la simulación da ZM2043 y el reproductor daba ZM2041). Ahora aplica la misma prioridad que `MissionSim.zoneOf`: objetivo de la tarea, último destino pedido y después otro destino coincidente. **Regresión:** ese caso y el de destino pedido frente a otro coincidente, comparados con la simulación en todos los pasos.
3. **Compatibilidad.** El hash del plano no bastaba. El reproductor declara ahora qué permite reconstruir fielmente: pantallas, estados, intento y posiciones se leen del archivo en cualquier versión; los **textos** solo son los que vio el participante en `0.3.0-b8` y `0.4.0-b9`, cuyo código de textos es el actual. Con otra versión, incluida `8a91a40`, se carga con una advertencia visible y la fila «Textos del panel» lo indica. Una configuración de facturación distinta se rechaza. **Regresiones:** unitaria (clasificación de versiones) y E2E (archivo con `appVersion` `0.2.2-b2` y sin `poses[].attempt`: advertencia y etiqueta).
4. **Documentación.** La tabla de fidelidad (§2) distingue pantalla de textos y la salida tras un reinicio; `docs/LIMITATIONS.md` y D-034 lo recogen; el resumen para Claude Desktop sustituye «conserva el comportamiento de la referencia» por la lista de cambios documentados, incluido impedir el movimiento antes de «Empezar».

5. **Compatibilidad por hash (revisión de `e468fe5`).** Comparar `checkinId` no bastaba: Work reprodujo una sesión con el mismo identificador y otra configuración («ZM 2043 · Roma» en la sesión, «París» en el reproductor, mostrado como exacto). Ahora el reproductor compara `scenarioHash`, `checkinHash` (cuando el escenario usa facturación) y `wizardScriptHash` (cuando la sesión es C09) con los hashes de esta versión, calculados con el **mismo `hashOf`** que las exportaciones, además del plano. Si difieren, **rechaza** la reproducción con el motivo; si el archivo no los lleva (anterior al bloque 6), carga, **declara que no se ha podido verificar** y no da los textos por exactos. Los textos solo se dan por exactos con la versión de textos actual **y** la configuración verificada. **Regresiones:** unitarias con el mismo id y contenido distinto para facturación (Roma/París), escenario y guion C09; archivo sin hashes; archivo manipulado; E2E con un hash de escenario alterado (rechazo) y sin hashes (aviso).

**Pruebas de esta ronda:** (`bee9bbb`, árbol limpio; `git diff b37fcab..bee9bbb -- src tests` solo toca el reproductor, sus pruebas y las regresiones)

| Comando | Resultado |
|---|---|
| `npm run typecheck` | Sin errores |
| `npm test` | **252/252** (nuevas: 6 regresiones de la revisión en `replay.test.ts`) |
| `npm run e2e` completa | **122/122** sobre `bee9bbb` (23,6 min; 10:27–10:51, con corriente, carga media 4,6 al empezar) |

**Ejecución fallida conservada:** una batería lanzada a las 00:37 en batería terminó a las 06:43 con 21 pruebas agotadas por tiempo a partir de la mitad (de 1 a 24 minutos cada una), el patrón de un equipo suspendido o saturado. Registro y trazas en `.local/e2e-traces/2026-12-11-b10-night/`. No se toma como resultado; la causa (suspensión, carga) no está aislada.

**Sesiones de ejemplo (las del repositorio):** regeneradas en la ejecución completa sobre `bee9bbb` (`meta.build.commit = bee9bbb…`, árbol limpio, `automatedTest = true`).

**Ensayo de rendimiento (preliminar, no definitivo; sustituido por el definitivo de abajo):** se ejecutó justo después de la batería, sobre la build de `bee9bbb` con el árbol **sucio solo en `docs/samples/`** (las sesiones de ejemplo que la batería acababa de regenerar), de modo que `meta.build.treeClean` es `false` aunque el código fuera el de `bee9bbb`; además el equipo pasó a batería durante el ensayo de facturación. Archivos `bench/results/2026-12-11-defense-rehearsal-m2-b10-prelim-*.json`. Valores: p95 17,6–17,8 ms en las 16 medidas; 29 / 30 llamadas en A/B y 38 / 49 en facturación; 16 sesiones `success_independent`; espera de 3 s mostrada en todas. **Se repite con el árbol limpio y corriente: hecho el 2026-12-11 (13:26–13:43), con corriente durante todo el ensayo y carga media de 4,0 al empezar.**

**Código medido:** `4a850bf`, árbol limpio. Respecto a `bee9bbb` (la batería E2E) solo cambian `docs/samples/`, `bench/results/` y este informe: `git diff bee9bbb..4a850bf -- src tests` está vacío. Las 16 exportaciones del ensayo (una por intento: 16 intentos cerrados en 8 sesiones, dos por ejecución) llevan `meta.build.commit = 4a850bf…`, `treeClean = true`, condiciones guiado fijo / colisiones desactivadas y cierre `success_independent`.

| Escenario y condiciones | Configuración | Ejecución | Pasajero: FPS · p95 · máx. | Investigador: FPS · p95 · máx. | Llamadas |
|---|---|---|---|---|---|
| A/B · guiado fijo · colisiones desactivadas | 1920 × 1080 · DPR 1 | 1 | 59,8 · 17,6 ms · 350 ms | 59,7 · 17,6 ms · 384 ms | 29 / 30 |
| A/B · guiado fijo · colisiones desactivadas | 1920 × 1080 · DPR 1 | 2 | 59,9 · 17,6 ms · 67 ms | 59,9 · 17,6 ms · 67 ms | 29 / 30 |
| A/B · guiado fijo · colisiones desactivadas | Nativa · DPR 2 | 1 | 60 · 17,6 ms · 33 ms | 60 · 17,6 ms · 33 ms | 29 / 30 |
| A/B · guiado fijo · colisiones desactivadas | Nativa · DPR 2 | 2 | 59,9 · 17,7 ms · 83 ms | 59,9 · 17,7 ms · 83 ms | 29 / 30 |
| Facturación · guiado fijo · colisiones desactivadas | 1920 × 1080 · DPR 1 | 1 | 59,9 · 17,6 ms · 50 ms | 59,9 · 17,6 ms · 51 ms | 38 / 49 |
| Facturación · guiado fijo · colisiones desactivadas | 1920 × 1080 · DPR 1 | 2 | 60 · 17,6 ms · 34 ms | 60 · 17,6 ms · 34 ms | 38 / 49 |
| Facturación · guiado fijo · colisiones desactivadas | Nativa · DPR 2 | 1 | 60 · 17,7 ms · 33 ms | 60 · 17,7 ms · 51 ms | 38 / 49 |
| Facturación · guiado fijo · colisiones desactivadas | Nativa · DPR 2 | 2 | 59,9 · 17,6 ms · 83 ms | 59,9 · 17,6 ms · 99 ms | 38 / 49 |

- **M-9 se cumple** en las 16 medidas (p95 17,6–17,7 ms). **M-7 también:** 29 / 30 y 38 / 49 llamadas, frente al límite de 60. Respecto a las cifras del bloque 9, tras el acabado visual hay una llamada más por vista en A/B (28 / 29 → 29 / 30) y dos más por vista en facturación (36 / 47 → 38 / 49); sigue dentro del presupuesto.
- Un pico aislado de 350–384 ms en la primera ejecución A/B, que no mueve el p95; causa sin aislar, como en ensayos anteriores.
- **Espera de 3 s mostrada al investigador** en los 16 intentos, entre 22 y 105 ms tras entrar en la zona.
- Archivos: `bench/results/2026-12-11-defense-rehearsal-m2-b10-final-ab.json` y `…-b10-final-checkin.json`. El ensayo preliminar (`…-b10-prelim-*.json`) queda solo como registro.**

