# Bloque 8 — Recorrido por teclado, revisión de accesibilidad acotada, catálogo de estados y modo de inspección (D-032)

Fecha: 2026-12-08/09 · Estado: **cerrado: visto bueno técnico de Work; PR #17 fusionada en `656b20d` (cabeza `14855a7`)**. VoiceOver sigue pendiente de una comprobación manual de Fabricio antes de la defensa (§4.2) · Rama `fase2/b8-teclado-accesibilidad` desde `f8b3ee5` (PR #16 fusionada) · PR #17, fusionada en `656b20d`.

**Versiones.** La versión académica sigue siendo **`8a91a40`** (`appVersion` `0.2.2-b2`, plano v2, misión A/B con guiado fijo). Este bloque no la modifica. Todos los resultados de este informe corresponden al código nuevo, identificado por el commit del build (§6), y se guardan en archivos propios: capturas `b8-*` y `st-*`, resultados de axe en `test-results/a11y/` las comprobaciones funcionales del ensayo y las mediciones de rendimiento en archivos separados: `bench/results/…-b8-functional.json` y `…-b8-perf-ab.json` / `…-b8-perf-checkin.json` (§6). Desde la revisión, las sesiones nuevas llevan además la etiqueta `appVersion` `0.3.0-b8`, aprobada por Work.

## 1. Encargo y resultado
| Punto (autorización de Work, 2026-12-08) | Resultado | Evidencia |
|---|---|---|
| 1. Fusionar la PR #16 comprobando que su cabeza sigue en `ed2e313`; D-031 aceptada | Hecho | `gh pr merge 16 --match-head-commit ed2e313…` → `f8b3ee5`, padres `46b0fee` y `ed2e313`. D-031 marcada como aceptada |
| 2. Recorrido completo por teclado | Hecho | `tests/e2e/keyboard.spec.ts`: tres recorridos sin ratón (§3) |
| 2. Revisión de accesibilidad acotada | Hecho, acotada | §4: criterios examinados, método y resultado. Tres fallos de contraste y dos de diseño corregidos; uno no corregido (2.1.4) que requiere decisión |
| 2. Catálogo de estados | Hecho | `docs/STATE_CATALOGUE.md`, generado desde `src/apps/inspect/stateCatalogue.ts` (23 fichas); `tests/unit/stateCatalogue.test.ts` |
| 2. Modo de inspección | Hecho | `?view=inspect`; `tests/e2e/inspect.spec.ts`; capturas `docs/screenshots/st-01.png` … `st-23.png` |
| 3. Recorridos de A/B y facturación: selección, confirmación, detener, reanudar, espera y recuperación | Hecho | §3. Commit, condiciones y criterios examinados en §3, §4 y §6 |
| 3. Sin afirmar conformidad WCAG completa | Respetado | §4 declara qué se examinó y qué no |
| 4. Versión académica `8a91a40` identificada; resultados nuevos separados | Hecho | Encabezado de este informe; archivos propios |
| 5. El ensayo guarda el desenlace exacto de cada intento desde `system.attempt_closed` | Hecho | `tools/bench/defense-rehearsal.ts` (`dwellChecks[].closed` y `verification.outcomes`); comprobado en el ensayo de §6 |

## 2. Cambios realizados
**Panel del pasajero** (`src/apps/shared/kioskModel.ts`, `src/apps/passenger/PassengerApp.tsx`):
- El panel se dibuja desde un modelo puro con el título, los textos y los botones de cada pantalla. Lo usan el componente y el catálogo. Los textos y los `data-testid` no cambian.
- **Foco:** tras un cambio de pantalla, si el foco se perdió con los botones anteriores o ya estaba en el panel, pasa al **panel** (`tabindex="-1"`, sin anillo). El siguiente Tab llega a su primer botón. Nunca se quita el foco a otro control.
  - **Por qué no al primer botón:** lo probé primero así y, con ratón, el primer destino aparecía resaltado tras pulsar «Pedir ayuda». En T-A ese destino es «Mostrador A», la respuesta correcta. Enfocar el panel no resalta nada, con ratón ni con teclado.
- El título y el mensaje visibles del panel forman una región de estado (`role="status"`, `aria-atomic="true"`). La distancia restante queda fuera de ella (§9).
- Los elementos superpuestos van en un contenedor `.hud` en orden de lectura: tarea, controles, panel de facturación, panel del robot.

**Estilos** (`src/styles.css`):
- Indicador de foco de dos colores en botones, enlaces y campos.
- Tres correcciones de contraste (§4).
- La tarjeta de la tarea queda por encima del panel del robot.
- Reglas para anchos de 640 px o menos: columna desplazable y aviso superior opaco.
- Estilos del modo de inspección.

**Catálogo e inspección:**
- `src/apps/inspect/stateCatalogue.ts`: 23 fichas, cada una construida con la misión real.
- `src/apps/inspect/InspectApp.tsx`: índice y vista de cada estado.
- `tools/catalogue/catalogueDoc.ts`: genera `docs/STATE_CATALOGUE.md`; script `npm run catalogue`.
- `src/sim/mission/mission.ts`: listas exhaustivas `ROBOT_STATES` y `KIOSK_SCREENS`, que sustituyen a los tipos unión sin cambiar sus valores.
- `src/apps/shared/kioskCopy.ts`: textos del aviso de segunda ventana, compartidos con el catálogo.

**Ensayo:** `tools/bench/defense-rehearsal.ts` guarda el cierre de cada intento (`outcome`, errores, ayudas, tiempo en tarea, último destino pedido) y cuenta los desenlaces en `verification.outcomes`.

**Pruebas nuevas:**
- `tests/unit/stateCatalogue.test.ts` (27 pruebas).
- `tests/e2e/keyboard.spec.ts` (3).
- `tests/e2e/inspect.spec.ts` (26).
- `tests/e2e/reflow.spec.ts` (4).
- Ayudas comunes: `tests/e2e/a11yHelpers.ts`.

**Dependencia de desarrollo:** `@axe-core/playwright` 4.14.1 (MPL-2.0). Solo se usa en las pruebas y no entra en el build.

**Sin cambios** en la simulación, los parámetros, el esquema `session@0.2` ni la misión académica. La revisión de §9 añade un campo de sesión, un evento y una columna CSV para los atajos, y la etiqueta `0.3.0-b8`.

## 3. Recorridos por teclado
Todos usan solo teclado: Tab para llegar a un control, Intro o Espacio para pulsarlo y W/A/S/D para caminar. En cada control enfocado la prueba comprueba:
- que es el botón esperado y muestra el indicador de foco (`:focus-visible`, anillo de 2 px y halo de 3 px);
- que está dentro de la vista y no lo tapa otra capa (punto visible con `elementFromPoint`).

En cada pantalla se ejecuta además un análisis de axe-core.

| Recorrido | Escenario y condiciones | Pasos con teclado | Resultado |
|---|---|---|---|
| R1 | A/B · guiado fijo · sin colisiones (por defecto) | «Empezar» → «Pedir ayuda» → «Mostrador B» → «Cambiar» → «Mostrador A» → «Guíame» → «Detener» → «Reanudar» → seguir → 3 s en la zona | `success_independent`, 0 errores |
| R2 | A/B · seguimiento adaptativo | … «Guíame» → el pasajero se queda atrás → espera. Entre 3 y 4 m solo se ofrece «Cambiar destino». A 2,4 m o menos se recupera → «Reanudar» → seguir → éxito | `success_independent`, 0 errores |
| R3 | Facturación · adaptativo · colisiones | F abre el panel de facturación, Esc lo cierra, también con su botón → «Pedir ayuda» → «ZM 2041 · Londres» (la confirmación añade el bloque) → «Guíame» → «Detener» → «Reanudar» → espera → recuperación → «Reanudar» → éxito. Después, en la vista del investigador, Tab hasta «Exportar JSON» e Intro | `success_independent`, 0 errores. El JSON descargado lleva `meta.conditions = {adaptive, on}`, la configuración de facturación, el commit del build y los eventos de pérdida, recuperación, reanudación y consulta del panel |

- **Orden del foco:** desde el panel, el primer Tab llega a su primer botón. El recorrido R1 comprueba además que Tab sale del panel, pasa por «Observar al robot (V)» y vuelve: no hay trampa de teclado.
- **Sin opción resaltada:** después de «Pedir ayuda», el foco está en el panel y su contorno computado es `none`.
- **Commit y condiciones:** R1 y R3 comprueban que `meta.build.commit` es `git rev-parse HEAD` del árbol probado (§6).

Capturas del foco:
- `docs/screenshots/b8-teclado-elegir.png` («Mostrador B» enfocado);
- `b8-teclado-detener.png`;
- `b8-teclado-reanudar-espera.png`;
- `b8-teclado-panel-facturacion.png`.

## 4. Revisión de accesibilidad acotada
**Alcance:**
- Vista del pasajero: tarjeta de la tarea, panel del robot, panel de facturación, controles y avisos.
- Modo de inspección.
- Vista del investigador: solo la operación por teclado, el contraste y el reflujo.

**Métodos:**
- Recorridos por teclado (§3).
- axe-core 4.14.1 con las etiquetas `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` y `wcag22aa` en cada pantalla de los recorridos, en las 23 fichas y en el índice.
- Cálculo de contrastes con la fórmula de WCAG.
- Pruebas de reflujo a 320 px de ancho.
- Inspección del código.

axe-core solo cubre la parte automatizable: un análisis sin infracciones **no acredita** conformidad. **Esta revisión no afirma conformidad con WCAG 2.2 AA.**

| Criterio (nivel) | Cómo se examinó | Resultado en lo examinado |
|---|---|---|
| 2.1.1 Teclado (A) | Recorridos R1–R3; índice de inspección | Se cumple: toda la tarea, el panel de facturación y la exportación del investigador funcionan con teclado |
| 2.1.2 Sin trampas para el foco (A) | Ciclo de Tab en R1 | Se cumple. La tarjeta de la tarea retiene el foco a propósito mientras es un diálogo modal y se sale con «Empezar» |
| 2.1.4 Atajos de una sola tecla (A) | `tests/e2e/shortcuts.spec.ts` | Se cumple tras la revisión (§9.3). Una casilla, o `?shortcuts=off`, desactiva W/A/S/D, Q/E, F y V. Cada acción conserva una alternativa: flechas, Mayús + ←/→, botones con Tab e Intro, y Esc |
| 2.4.3 Orden del foco (A) | Orden de los elementos y recorridos | Se cumple: el orden de tabulación coincide con el visual en pantallas anchas y estrechas. **Corregido en la revisión:** desde «Empezar», Tab llegaba a «Observar al robot» detrás de la tarjeta (§9.1) |
| 2.4.7 Foco visible (AA) | Estilo computado de cada control enfocado en R1–R3 | Se cumple. El panel del robot recibe el foco sin anillo a propósito: no es un control y no debe resaltar ninguna opción |
| 2.4.11 Foco no oculto, mínimo (AA, nuevo en 2.2) | `elementFromPoint` en cada control enfocado, a 1440 × 900 y a 320 px | Se cumple en lo examinado. **Corregido:** a 320 px el panel del robot tapaba la tarjeta de la tarea y su botón «Empezar» enfocado |
| 1.4.1 Uso del color (A) | Prueba del catálogo (cada aspecto del robot tiene textos distintos) y vista «sin color» | Se cumple: los estados se distinguen por el texto. Desde detrás, la pausa manual y el bloqueo dicen los dos «Parado»; el frontal los distingue |
| 1.4.3 Contraste mínimo (AA) | axe-core, cálculo y medición del resultado renderizado | Se cumple en lo examinado tras cuatro correcciones (tablas siguientes). Los nodos que axe no puede decidir se detallan en §4.1 |
| 1.4.10 Reflujo (AA) | 320 × 568 y 320 × 256 en A/B y facturación. Investigador con una sesión real, abierto a 320 px y estrechado desde 1280 px | Se cumple en los paneles, sin desplazamiento horizontal ni solapamientos. **Corregido en la revisión:** el panel del investigador medía 840 px tras estrechar la ventana (§9.2). La escena 3D necesita una disposición bidimensional (excepción del criterio) |
| 1.4.11 Contraste no textual (AA) | Cálculo del indicador de foco | Se cumple: halo y anillo 10,8:1 entre sí; anillo 18,2:1 sobre blanco y 3,8:1 sobre el botón azul |
| 4.1.2 Nombre, función y valor (A) | Reglas de axe-core (nombres de botón, roles de tabla y región, `aria-pressed`) | Sin infracciones automáticas |
| 4.1.3 Mensajes de estado (AA) | `tests/e2e/screenreader.spec.ts`: árbol de accesibilidad y registro de cada cambio de la región de estado | **Región de estado actualizada y verificada automáticamente**, también cuando «Reanudar» pasa a estar disponible o deja de estarlo (§9.6). **Mensaje escuchado con VoiceOver: no comprobado**, pendiente de Fabricio antes de la defensa (§4.2) |

**Contrastes corregidos:**

| Elemento | Antes | Después |
|---|---|---|
| Cabecera de la tarjeta de embarque (blanco al 85 % sobre `#0d7c86`) | 4,03:1 | 4,95:1 (blanco opaco) |
| Eventos `system` en la vista del investigador (`#2e9d57` sobre blanco) | 3,46:1 | 5,35:1 (`#1f7a43`) |
| Aviso «Velocidad de simulación» (blanco sobre `#e0663a`) | 3,43:1 | 5,55:1 (`#b4441c`) |
| Botones de las pantallas 3D del robot B (blanco sobre coral, medido en pantalla) | 2,83:1 de diseño; 3,75:1 renderizado con `#c23f25` antes de quitar el mapeo tonal | 5,17:1 renderizado (`#c23f25`, aprobado por Work; §9.4) |

**Contrastes comprobados sin cambio** (caso más desfavorable de la escena):

| Elemento | Contraste |
|---|---|
| Aviso superior | 9,9:1 |
| Tira de la tarea | 12,0:1 |
| Ayudas de control | 10,2:1 |
| Texto atenuado del panel | 5,7:1 |
| Botón principal | 4,75:1 |
| Etiqueta de vuelo | 4,95:1 |

**Pantallas del robot B en 3D.**
- **Están dentro del alcance.** Las pantallas frontal y trasera muestran texto dibujado como imagen en la escena 3D, y los criterios de contraste también se aplican a las imágenes de texto. Estar en la escena no las excluye. La versión entregada en `9266fc0` decía lo contrario: era un error.
- **Qué se examinó:** el contraste **renderizado** de la pantalla frontal en primer plano, en seis estados:
  - con botones: bienvenida, elegir mostrador y elegir vuelo;
  - con letra grande de destino: guiando, pausa y espera recuperada.
  - La prueba es `tests/e2e/robotScreen.spec.ts`; los valores están en §9.4.
- **Qué no se examinó:**
  - la pantalla trasera, que usa la misma paleta pero no se ha medido renderizada;
  - el tamaño aparente del texto a la distancia de seguimiento: a 2–3 m es pequeño en pantalla y depende de la resolución;
  - la bandera y la banda luminosa, que llevan iluminación.
- **Alternativas:**
  - Los textos y botones de la pantalla frontal están también en el panel del pasajero, que es HTML con nombres accesibles. Es el único medio de interacción.
  - Lo que dice la pantalla trasera («Sígueme», destino, «Parado», «Te espero aquí») está en el título y el destino del panel.
  - El catálogo de estados enumera los textos de ambas pantallas en cada estado.
  - Las pantallas 3D **no tienen alternativa directa para lectores de pantalla**: su información llega por el panel.

**No examinado:**
- La alternativa textual de la escena 3D (1.1.1): la escena es la propia tarea de orientación (§4.2).
- Lectores de pantalla distintos de la comprobación automática del árbol de accesibilidad (§4.2).
- Tiempos ajustables (2.2.1): los tiempos de 3 s, 2 s y 1 s son parte del protocolo.
- Puntero y gestos (2.5.x).
- Idioma de partes (3.1.2).
- Dispositivos táctiles.
- Ampliación del navegador distinta de las anchuras probadas.
- La vista de propuestas de robot.

### 4.1 Resultados «incompletos» de axe-core
En la ejecución final (`834d7a4`, 40 análisis), axe-core dejó **38 resultados «incompletos», que agrupan 117 nodos**, todos de la regla `color-contrast`. En la entrega anterior eran 38 resultados con 126 nodos; la diferencia viene de los cambios de la tarjeta y de los controles.
- **Motivo:** axe no pudo determinar el color de fondo:
  - en 75 nodos, porque detrás está el lienzo 3D («contains an image node»);
  - en 42, porque otra capa se superpone («overlapped by another element»).
- **Comprobación manual que cubre cada grupo:** el fondo más desfavorable posible de la escena (negro bajo las capas claras, blanco bajo las oscuras), mezclado con la opacidad de cada capa:

| Nodos | Elemento | Comprobación manual | Contraste |
|---|---|---|---|
| 37 | Aviso superior `.disclaimer` (blanco sobre `#1f2b3a` al 88 %; opaco en pantallas estrechas) | Peor caso: escena blanca debajo | 9,9:1 |
| 30 | Tira de la tarea `.task-strip` (tinta `#1f2b3a` sobre blanco al 92 %) | Peor caso: escena negra debajo | 12,0:1 |
| 36 | Ayudas de control `.controls-help > span` (tinta sobre blanco al 85 %) | Peor caso: escena negra debajo | 10,2:1 |
| 12 | Casilla «Atajos de una tecla» (`label`, mismo fondo que las ayudas) | Peor caso: escena negra debajo | 10,2:1 |
| 2 | Textos del mapa 2D del investigador (`svg text`) | Color de fondo del mapa `#f6f7f8` | «START-1» 19,6:1. La etiqueta del destino, verde `#2e9d57`, daba **3,22:1**: **corregida** a `#1f7a43`, 4,99:1 |

- La etiqueta del chip de vuelo de la tira (blanco sobre el color de la compañía) da 4,95:1 con el color más claro, `#0d7c86`.
- Con estas comprobaciones, **ningún nodo incompleto queda sin cubrir**. El único fallo encontrado ha sido la etiqueta del mapa, ya corregida.

### 4.2 Lectores de pantalla y VoiceOver
| Nivel de comprobación | Estado | Cómo |
|---|---|---|
| **Región de estado actualizada y verificada automáticamente** | Comprobado | `tests/e2e/screenreader.spec.ts` en la ejecución final. Árbol de accesibilidad de Chrome y registro de cada cambio de la región |
| **Mensaje escuchado con VoiceOver** | **No comprobado** | Pendiente de una comprobación manual de Fabricio antes de la defensa, con el protocolo de esta sección |

La primera fila no implica la segunda: que la región cambie y esté bien marcada no garantiza que VoiceOver la lea a tiempo, completa o sin interrumpir otra lectura. Este informe **no declara conformidad de accesibilidad**, completa ni parcial, con WCAG 2.2.

**Qué se ha comprobado** (`tests/e2e/screenreader.spec.ts`, A/B con seguimiento adaptativo):
- El **árbol de accesibilidad** que Chrome expone, en cada paso: tarea, selección, confirmación, espera, recuperación, recuperación retirada y éxito. En macOS, VoiceOver lee de ese árbol a través del sistema.
- Cada cambio de la **región de estado** del panel, registrado en orden con un `MutationObserver`.

**Resultado:**
- La tarjeta de la tarea es un diálogo modal con nombre «Tarea · intento 1» seguido de la instrucción. Tiene el botón «Empezar».
- El panel es una región llamada «Pantalla del robot». Su título y su mensaje forman una región de estado cortés y atómica.
- Los botones tienen nombre. Al terminar, la tira «Tarea finalizada» es otra región de estado.
- Se anuncian, en orden:
  - la bienvenida;
  - «¿A qué mostrador vas?»;
  - la confirmación;
  - «Sígueme. Mostrador A»;
  - «Te espero aquí. Te has quedado atrás. Acércate para continuar.»;
  - «Te espero aquí. Ya estás cerca. Pulsa «Reanudar» para seguir.»;
  - de nuevo «Te has quedado atrás…» al retirarse la recuperación, y otra vez «Ya estás cerca…»;
  - la llegada del robot;
  - «Has llegado ✓ Mostrador A».
- La distancia restante no se anuncia, para no saturar. El recorrido produjo 14 contenidos distintos de la región de estado, incluido el inicial.
- **«Reanudar»:** su disponibilidad cambia sin que cambie el título («Te espero aquí.»). En `9266fc0` no se anunciaba, porque la región viva era solo el título. Ahora el mensaje forma parte de la región y el cambio se anuncia una vez.

**VoiceOver no se ha ejecutado** (decisión de Work: queda pendiente de una comprobación manual de Fabricio antes de la defensa).
- Comprobarlo de forma automática exige activar en este Mac el control de VoiceOver por AppleScript y conceder permisos de automatización. Son ajustes del sistema del usuario y piden confirmaciones en pantalla; con la sesión desatendida no he podido hacerlo.
- La comprobación del árbol y de los anuncios verifica **qué información se ofrece**, no **cómo la dice VoiceOver**.
- Queda pendiente una sesión manual de unos 10 minutos, con este protocolo:
  1. Activar VoiceOver (Cmd+F5) en Safari o Chrome y abrir `/?following=adaptive`. Debe leer el diálogo «Tarea · intento 1 Llega al Mostrador A con ayuda del robot.» y el botón «Empezar».
  2. Pulsar Intro. Comprobar que se anuncia «Hola. Puedo acompañarte a tu mostrador.».
  3. Tab hasta «Pedir ayuda» e Intro. Se anuncia «¿A qué mostrador vas?».
  4. Elegir «Mostrador A» y luego «Guíame». Se anuncian la confirmación y «Sígueme. Mostrador A».
  5. Quedarse quieto hasta que el robot espere. Acercarse con ↑ a unos 3,5 m: se anuncia «Te has quedado atrás…».
  6. Acercarse a menos de 3 m: se anuncia «Ya estás cerca. Pulsa «Reanudar» para seguir.» y aparece el botón. Retroceder con ↓: se anuncia otra vez «Te has quedado atrás…».
  7. Volver a acercarse, Tab hasta «Reanudar», seguir al robot y esperar 3 s en la zona. Se anuncia «Has llegado ✓ Mostrador A».

**Límites de la orientación en 3D para personas que usan lector de pantalla:**
- La escena 3D (la terminal, el robot, la propia posición, los carteles, la cola) **no tiene alternativa textual**.
- El participante no puede saber con un lector de pantalla dónde está, hacia dónde mira ni dónde está el robot. Solo recibe lo que dice el panel: el destino, que está fuera de alcance, que espera, que hay alguien delante.
- Seguir al robot y encontrar la zona de espera exige ver la escena. La tarea de orientación **no es accesible sin visión** en esta versión, y esta revisión no lo pretende.
- Una alternativa (descripción de la posición, avisos de distancia y dirección o audio espacial) cambiaría la tarea y es una decisión metodológica.

## 5. Catálogo de estados y modo de inspección
**Catálogo:** `docs/STATE_CATALOGUE.md` tiene 23 fichas (`ST-01`…`ST-23`; el prefijo `S-` ya identifica fuentes).
- Cubren los 7 estados del robot (`ROBOT_STATES`) y las 7 pantallas del panel (`KIOSK_SCREENS`), más «fuera de alcance», «éxito» y «en espera».
- Incluyen los dos escenarios, las dos condiciones del bloque 7 y los dos errores registrados (destino incorrecto pedido y mostrador incorrecto alcanzado).
- También el panel de facturación, legible y lejano, y el aviso de segunda ventana.
- Cada ficha indica cómo se llega en una sesión real, el estado del robot y del intento, el panel del pasajero (título, textos y botones) y las pantallas frontal y trasera del robot. Termina con una tabla de aspectos sin color.

**La prueba del catálogo comprueba:**
- que cada ficha llega con la misión real al estado que declara;
- que no falta ningún estado ni pantalla;
- que cada aspecto del robot tiene textos distintos;
- que el documento coincide con el generado.

**Modo de inspección** (`?view=inspect`):
- Índice con un enlace por ficha y vista de cada estado con la escena 3D y el robot B.
- Navegación anterior y siguiente, vista de observación y «Ver sin color», que aplica escala de grises a la escena y al panel.
- **No es una sesión:** no avanza la simulación, no toma el bloqueo de ventana y no abre el canal con el investigador; la prueba comprueba que el investigador no se conecta. Los botones del panel no actúan, así que el estado sigue siendo el catalogado.
- Capturas: `docs/screenshots/st-01.png` … `st-23.png` (hoja de inspección) y `st-10-sin-color.png`, `st-12-sin-color.png`, `st-15-sin-color.png`.

## 6. Pruebas, commit medido y ensayo
**Commits medidos:**
- **`834d7a4`** (árbol limpio): todas las correcciones de la revisión.
- **`a229608`**: cambia solo el color de la etiqueta del destino en el mapa del investigador (§4.1).

| Comando | Commit | Resultado |
|---|---|---|
| `npm run typecheck` | ambos | Sin errores |
| `npm test` | ambos | **200/200**: 192 anteriores y 8 de `block8.review.test.ts` |
| `npm run e2e` completa | `834d7a4` | **84/84** en una ejecución (17,0 min, sistema con carga media de 3,7 al empezar) |
| Specs que dibujan la vista del investigador: `checkin`, `researcher-m7`, `reflow`, `mission` | `a229608` | **29/29** |
| axe-core | `834d7a4` | 40 análisis, **0 infracciones**; 38 resultados incompletos con 117 nodos (§4.1) |
| Contraste renderizado de la pantalla del robot | `834d7a4` | 6/6 (§9.4) |

**Commit y condiciones en los JSON exportados** (`834d7a4`):

| Recorrido | `meta.build.commit` | `treeClean` | `meta.conditions` | `meta.input` |
|---|---|---|---|---|
| R1 (A/B, teclado) | `834d7a4…` | sí | fijo / sin colisiones | atajos activados |
| R3 (facturación, JSON descargado por teclado) | `834d7a4…` | sí | adaptativo / colisiones | atajos activados |
| Atajos (`shortcuts.spec.ts`) | `834d7a4…` | sí | fijo / sin colisiones | `off` al empezar, o `on` con dos cambios registrados |

**Ejecuciones descartadas:**
- Una ejecución completa nocturna sobre `64595eb` dio 56/84. El reloj del sistema saltó de 01:15 a 10:23, así que el equipo se suspendió durante la ejecución, y casi todos los fallos fueron tiempos agotados de 15 a 30 minutos.
- Los fallos rápidos, de pocos segundos, sí eran reales: las pruebas antiguas buscan el diálogo de la tarea por el nombre «Tarea», que el cambio a `aria-labelledby` había quitado. Corregido en `834d7a4`.
- Una repetición parcial posterior, con carga media de 12 y batería, agotó el tiempo en dos pruebas que después pasaron.
- **La causa de esos tiempos agotados no está aislada:** coinciden con la suspensión y con la carga.

**Mediciones de rendimiento: ensayo de dos minutos con corriente** (2026-12-09, 15:04–15:21):
- Medido sobre `309d754`, con el mismo código que `a229608`, el árbol limpio y carga media de 3,75 al empezar.
- **Condiciones: guiado fijo y colisiones desactivadas** (las de por defecto), comprobadas en `meta.conditions` de las 16 sesiones exportadas. Estas medidas **no** valen para el seguimiento adaptativo ni para las colisiones activadas: el ensayo con esas condiciones es el del bloque 7 sobre `75cd71b`.
- Pasajero e investigador en ventanas separadas, `caffeinate`.
- Dos ejecuciones de cada configuración en cada escenario.

| Escenario y condiciones | Configuración | Ejecución | Pasajero: FPS · p95 · máx. | Investigador: FPS · p95 · máx. | Llamadas |
|---|---|---|---|---|---|
| A/B · guiado fijo · colisiones desactivadas | 1920 × 1080 · DPR 1 | 1 | 60 · 17,5 ms · 50 ms | 60 · 17,5 ms · 67 ms | 28 / 29 |
| A/B · guiado fijo · colisiones desactivadas | 1920 × 1080 · DPR 1 | 2 | 60 · 17,6 ms · 50 ms | 59,9 · 17,6 ms · 67 ms | 28 / 29 |
| A/B · guiado fijo · colisiones desactivadas | Nativa · DPR 2 | 1 | 59,8 · 17,6 ms · 133 ms | 59,8 · 17,6 ms · 133 ms | 28 / 29 |
| A/B · guiado fijo · colisiones desactivadas | Nativa · DPR 2 | 2 | 60 · 17,6 ms · 33 ms | 60 · 17,6 ms · 33 ms | 28 / 29 |
| Facturación · guiado fijo · colisiones desactivadas | 1920 × 1080 · DPR 1 | 1 | 60 · 17,6 ms · 18 ms | 60 · 17,6 ms · 18 ms | 36 / 47 |
| Facturación · guiado fijo · colisiones desactivadas | 1920 × 1080 · DPR 1 | 2 | 60 · 17,6 ms · 50 ms | 60 · 17,6 ms · 66 ms | 36 / 47 |
| Facturación · guiado fijo · colisiones desactivadas | Nativa · DPR 2 | 1 | 59,9 · 17,6 ms · 100 ms | 59,9 · 17,6 ms · 100 ms | 36 / 47 |
| Facturación · guiado fijo · colisiones desactivadas | Nativa · DPR 2 | 2 | 60 · 17,6 ms · 49 ms | 60 · 17,6 ms · 49 ms | 36 / 47 |

- **M-9 se cumple** en las 16 medidas: p95 entre 17,5 y 17,6 ms.
- **M-7 también:** 28 / 29 y 36 / 47 llamadas, frente al límite de 60.
- Picos aislados de hasta 133 ms, que no mueven el p95.
- Memoria JS del pasajero entre 38,7 y 56,8 MB.
- Archivos: `bench/results/2026-12-09-defense-rehearsal-m2-b8-perf-ab.json` y `…-b8-perf-checkin.json`.

**Comprobación funcional de esos ensayos** (separada de las medidas):

| Escenario | Sesiones exportadas | Commit en los JSON | Árbol limpio | Condiciones | Desenlaces (`system.attempt_closed`) | Espera de 3 s mostrada al investigador |
|---|---|---|---|---|---|---|
| A/B | 8 | `309d7548…` = HEAD | sí | fijo / sin colisiones, 8 de 8 | `success_independent` × 8 | 8 de 8, entre 5 y 105 ms tras entrar en la zona |
| Facturación | 8 | `309d7548…` = HEAD | sí | fijo / sin colisiones, 8 de 8 | `success_independent` × 8 | 8 de 8, entre 5 y 86 ms |

La comprobación funcional anterior, hecha con batería sobre `c3346df` (`…-b8-functional.json`), **no** es una medida de rendimiento y no se mezcla con esta tabla.


**Entrega anterior** (`c3346df`, revisada por Work en `9266fc0`):
- **Pruebas:** 192/192 unitarias y 72/72 E2E.
- **axe-core:** 40 análisis sin infracciones.
- **Ensayo:** una comprobación funcional con batería, no una medida de rendimiento.
- **Incidencia:**
  - Una ejecución completa previa, sobre el árbol sin confirmar, dio 71/72: el navegador dejó de responder durante unos 18 minutos en la prueba «rectification at B».
  - Al repetir la spec, Chrome no arrancó en 3 minutos.
  - Las dos cosas **coincidieron con una carga alta del sistema**: carga media de 11, `mobileassetd` al 114 % de CPU, purga de caché con 2 GB libres, un instalador y una copia de Time Machine.
  - Con la carga por debajo de 5, la spec pasó 7/7 y la suite completa 72/72.
  - **La causa no está aislada:** la coincidencia con la carga no demuestra que fuera la causa.
  - Traza en `.local/e2e-traces/2026-12-08-b8/`.

## 7. Preguntas para Work
Resueltas en la revisión de `9266fc0`:
1. Atajos de una tecla: opción para desactivarlos (§9.3).
2. Botones de las pantallas del robot: `#c23f25` (§9.4).
3. Etiqueta `0.3.0-b8` (§9.5).
4. Comprobación de lector de pantalla incluida en este bloque (§4.2, §9.6).

Resueltas en la revisión de la PR #17:
1. **VoiceOver:** queda pendiente de una comprobación manual de Fabricio antes de la defensa (§4.2).
2. **Pantallas del robot B sin mapeo tonal:** aceptado.
3. **Sin movimiento antes de «Empezar»:** aceptado como regla del protocolo actual (§9.8).

No quedan preguntas abiertas en este bloque.

## 8. Límites
- La revisión es acotada (§4) y se apoya en pruebas automáticas y cálculo. No hay pruebas con personas usuarias de tecnologías de apoyo.
- La tarea de orientación en 3D no es accesible sin visión (§4.2).
- El foco pasa al panel solo cuando cambia lo que el panel ofrece. Si el participante tiene el foco en otro control, por ejemplo en «Observar al robot», se queda allí.
- La vista de inspección congela el estado. Las transiciones se comprueban en los recorridos y en las pruebas unitarias, no en la inspección.
- Con el panel de facturación abierto, este tapa la tira de la tarea en pantallas anchas. Ya ocurría antes del bloque, y el panel se cierra con F o Esc.

## 9. Correcciones tras la revisión de Work de `9266fc0`
### 9.1 Tarjeta inicial como diálogo modal
- **Problema:** desde «Empezar», Tab llegaba a «Observar al robot», detrás de la capa modal.
- **Corrección:**
  - La tarjeta es un diálogo con `aria-modal="true"`, nombrado por «Tarea · intento N» y la instrucción.
  - Tab y Mayús+Tab recorren solo sus controles; hoy solo «Empezar».
  - Los controles, el panel del robot y el panel de facturación llevan `inert` mientras está abierta.
  - Esc no la cierra: la tarea empieza solo con «Empezar».
  - **Además**, mientras está abierta no actúan los atajos (V, F) ni el movimiento. Es un cambio de comportamiento respecto a las versiones anteriores (§9.8). En `8a91a40` y hasta `0.2.3-rehearsal.1` el pasajero podía caminar detrás de la tarjeta, así que el intento podía empezar desde una posición distinta del punto de salida; desde `0.3.0-b8` siempre empieza en el punto de salida.
  - En el modo de inspección, la tarjeta de ST-01 no retiene el foco, para que la barra de inspección siga siendo accesible.
- **Pruebas:** `keyboard.spec.ts`, una por escenario (A/B y facturación). Comprueban Tab, Tab, Mayús+Tab, Mayús+Tab y Tab, siempre en «Empezar». Comprueban también el atributo `inert`, que V, F, W y ↑ no tienen efecto ni generan eventos, y que tras «Empezar» todo vuelve a estar activo.

### 9.2 Investigador a 320 px
- **Causa:** reproducida abriendo la vista a 1280 px y estrechándola a 320 px, lo mismo que ocurre al ampliar al 400 %. El lienzo 3D conservaba los 840 px anteriores (1280 − 440), y la columna `1fr` de la rejilla no podía estrecharse por debajo de su contenido. Abierta directamente a 320 px no ocurría.
- **Corrección:**
  - Columnas y filas con `minmax(0, …)`.
  - `min-width: 0` y `overflow: hidden` en la vista 3D.
  - Botones del moderador repartidos en la fila.
- **Pruebas:** `reflow.spec.ts`, en los dos casos (abierta a 320 px y estrechada desde 1280 px). Cada una conecta una sesión real de pasajero y comprueba que hay eventos en la lista y que ningún elemento supera los 320 px. Después llega a «Exportar JSON» con Tab, lo pulsa con Intro y valida el JSON descargado.
- Capturas: `b8-investigador-320-abierto.png` y `b8-investigador-320-estrechado.png`.

### 9.3 Atajos de una tecla (2.1.4)
- **Opción:** casilla «Atajos de una tecla (W/A/S/D, Q/E, F, V)» en los controles, o `?shortcuts=off` para empezar sin ellos. Por defecto están activados, como hasta ahora.
- **Alternativas de teclado** para todas las acciones:

| Acción | Con atajos | Alternativa |
|---|---|---|
| Avanzar | W/S | ↑/↓ |
| Girar | A/D | ←/→ |
| Paso lateral | Q/E | Mayús + ←/→ (nuevo) |
| Panel de facturación | F | Su botón (Tab e Intro); Esc lo cierra |
| Cámara | V | Su botón |

- Sin atajos, los textos de ayuda y los botones dejan de mencionar las letras.
- **Registro:**
  - `meta.input.singleKeyShortcuts` (`on`/`off`) guarda el valor al empezar.
  - Cada cambio genera un evento `participant.shortcuts_changed`.
  - La columna CSV `single_key_shortcuts` recoge el valor inicial; vale `unknown` en archivos anteriores.
  - La vista del investigador muestra el valor actual y, si cambió, el inicial.
  - Es un ajuste de interfaz y no entra en los hashes de configuración.
  - El campo es aditivo: el esquema sigue siendo `session@0.2`.
  - Documentado en `docs/DATA_DICTIONARY.md`.
- **Pruebas:** `tests/unit/block8.review.test.ts` (4) y `tests/e2e/shortcuts.spec.ts` (2). Con la opción desactivada, las letras no mueven, no giran, no abren el panel y no cambian la cámara; las alternativas sí funcionan. Al cambiar la casilla con Espacio se registran los eventos, el investigador lo muestra y el JSON lo recoge.

### 9.4 Contraste de los botones del robot
- `#c23f25` se aplica como fondo de los botones de las pantallas de B; el resto de la paleta no cambia.
- **Medición del resultado renderizado** (`tests/e2e/robotScreen.spec.ts`), con la pantalla frontal en primer plano desde la nueva vista «Pantalla del robot de cerca» del modo de inspección:
  - Con el mapeo tonal ACES por defecto de la escena, el botón salía (209, 57, 33) y el texto blanco (226, 226, 226): **3,75:1**, por debajo de 4,5:1 aun con el color aprobado.
  - Los carteles de la terminal ya se dibujaban sin mapeo tonal. Las pantallas y la etiqueta impresa del robot B ahora también: una pantalla emite sus propios colores.
  - **Resultado:**

| Estado | Fondo | Elemento | Contraste |
|---|---|---|---|
| Bienvenida, elegir mostrador, elegir vuelo | (29, 31, 37) | Botón (195, 63, 37) con texto (255, 255, 255) | **5,17:1** |
| Guiando | (29, 31, 37) | Letra coral (255, 107, 77) | 5,85:1 |
| Pausa, espera recuperada | (29, 31, 37) | Ámbar (243, 177, 53) | 8,75:1 |
| Todos | (29, 31, 37) | Título blanco | ≥ 13:1 |

- La afirmación de que las pantallas 3D quedaban fuera de WCAG por estar en la escena era incorrecta. Se ha corregido en §4, que delimita lo examinado y sus alternativas.
- Capturas: `docs/screenshots/b8-pantalla-robot-02.png`, `-03`, `-04`, `-07`, `-10` y `-15`.

### 9.5 Versión
- `meta.appVersion` = **`0.3.0-b8`**.
- La identificación por commit (`meta.build`) y por configuración (`meta.config`) no cambia.
- El esquema sigue siendo `session@0.2`, y los lectores de archivos anteriores no cambian.

### 9.6 Lector de pantalla
- Comprobación automática del árbol de accesibilidad y de los anuncios: §4.2.
- **Cambio:** la región de estado pasa de ser solo el título a ser el título y el mensaje, que es atómico. Así se anuncia el cambio de disponibilidad de «Reanudar» y se lee una sola vez.
- **VoiceOver real no se ha ejecutado** (§4.2, §7).

### 9.7 Precisiones del informe
- **axe:** los «38 elementos incompletos» eran 38 resultados que agrupaban 126 nodos. Lo he comprobado en la copia guardada de la ejecución previa a `c3346df`, con los mismos 40 análisis; los archivos de la ejecución sobre `c3346df` se sobrescribieron después. El detalle de la entrega final está en §4.1.
- **Cuelgue:** se describe como coincidente con alta carga, con la causa sin aislar (§6).

### 9.8 Revisión de la PR #17
**Solapamiento de los controles y el panel del robot.**
- **Problema (Work):** en facturación, a 1280 × 720 y después de «Empezar», el panel del robot tapaba parte de la casilla «Atajos de una tecla…».
- **Medición:** los controles ocupaban una sola fila desde el borde izquierdo y llegaban por debajo del panel en estos anchos:

| Escenario | Anchos con solapamiento (alto 720 px) |
|---|---|
| Facturación | 641, 800, 1.024, 1.280 y 1.440 px |
| A/B | 641, 800 y 1.024 px |

- Por debajo de 641 px ya se usa la disposición en una columna (§4).
- **Corrección:** los controles terminan antes del panel. Su borde derecho deja el ancho del panel, `min(330px, 100% − 32px)`, más los márgenes, y lo que no cabe pasa a otra fila que crece hacia arriba.
- **Prueba** (`tests/e2e/layout.spec.ts`, 13 casos). Para A/B y facturación, a 641, 800, 1.024, 1.280, 1.440 y 1.920 px de ancho y 720 de alto, en la bienvenida y en la lista de destinos, comprueba:
  - que cada control, la tira de la tarea y el panel del robot están dentro de la ventana;
  - que no se solapan entre sí;
  - que en cuatro puntos interiores (a 8 px de cada esquina) y en el centro el elemento visible es el propio elemento.
  - Hay un caso más a 1.280 × 720 con los atajos desactivados.
- **Comprobación de la prueba:** con los estilos anteriores fallan 9 de los 13 casos, incluido el de Work («covered … by SECTION.kiosk»). Con la corrección pasan los 13.
- **Captura:** `docs/screenshots/b8-controles-1280x720-facturacion.png`.

**Regla del protocolo actual: sin movimiento antes de «Empezar».**
- Aceptada por Work. Mientras la tarjeta de la tarea está abierta, el pasajero no se mueve y no actúan V ni F.
- Las poses anteriores a `participant.task_accepted` quedan en el punto de salida.
- Rige desde `0.3.0-b8`.
- **La referencia académica `8a91a40` no cambia.** En `8a91a40` y hasta `0.2.3-rehearsal.1` el pasajero podía caminar detrás de la tarjeta, así que el intento podía empezar desde una posición distinta del punto de salida; desde `0.3.0-b8` siempre empieza en el punto de salida. Los datos de cada versión se interpretan con su regla.
- Registrada en D-032, en `docs/DATA_DICTIONARY.md` (poses) y en el README.

**Otras decisiones de Work:**
- Pantallas del robot B sin mapeo tonal: aceptado.
- VoiceOver: pendiente de comprobación manual de Fabricio antes de la defensa (§4.2).
- Resultados del ensayo con sus condiciones explícitas: §6.

**Pruebas de esta ronda** (`90d3769`, árbol limpio): `npm run typecheck` sin errores; `npm test` 200/200; `npm run e2e` **97/97** en una ejecución completa (19,4 min), con las 13 de `layout.spec.ts`. Los JSON de los recorridos por teclado llevan `90d3769` y sus condiciones: fijo / sin colisiones (R1) y adaptativo / colisiones (R3).

