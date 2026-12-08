# Bloque 8 — Recorrido por teclado, revisión de accesibilidad acotada, catálogo de estados y modo de inspección (D-032)

Fecha: 2026-12-08/09 · Estado: **entregado para revisión de Work** · Rama `fase2/b8-teclado-accesibilidad` desde `f8b3ee5` (PR #16 fusionada) · PR independiente, abierta.

**Versiones.** La versión académica sigue siendo **`8a91a40`** (`appVersion` `0.2.2-b2`, plano v2, misión A/B con guiado fijo). Este bloque no la modifica. Todos los resultados de este informe corresponden al código nuevo, identificado por el commit del build (§6), y se guardan en archivos propios: capturas `b8-*` y `st-*`, resultados de axe en `test-results/a11y/` y la comprobación funcional del ensayo en `bench/results/2026-12-09-…-b8-functional.json`.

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
- El título del panel es una región `aria-live="polite"`.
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

**Sin cambios** en la simulación, los eventos, el esquema `session@0.2`, los parámetros ni la misión académica.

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
| 2.1.2 Sin trampas para el foco (A) | Ciclo de Tab en R1 | Se cumple |
| 2.1.4 Atajos de una sola tecla (A) | Inspección del código | **No se cumple.** W/A/S/D, Q/E, F y V actúan en toda la página y no se pueden desactivar ni reasignar. Puede afectar a quien usa control por voz. No se ha cambiado porque los controles forman parte del protocolo: es una decisión de Work (§7) |
| 2.4.3 Orden del foco (A) | Orden de los elementos y recorridos | Se cumple: el orden de tabulación coincide con el visual en pantallas anchas y estrechas |
| 2.4.7 Foco visible (AA) | Estilo computado de cada control enfocado en R1–R3 | Se cumple. El panel del robot recibe el foco sin anillo a propósito: no es un control y no debe resaltar ninguna opción |
| 2.4.11 Foco no oculto, mínimo (AA, nuevo en 2.2) | `elementFromPoint` en cada control enfocado, a 1440 × 900 y a 320 px | Se cumple en lo examinado. **Corregido:** a 320 px el panel del robot tapaba la tarjeta de la tarea y su botón «Empezar» enfocado |
| 1.4.1 Uso del color (A) | Prueba del catálogo (cada aspecto del robot tiene textos distintos) y vista «sin color» | Se cumple: los estados se distinguen por el texto. Desde detrás, la pausa manual y el bloqueo dicen los dos «Parado»; el frontal los distingue |
| 1.4.3 Contraste mínimo (AA) | axe-core más cálculo | Se cumple tras tres correcciones (tabla siguiente). Los elementos que axe deja como «incompletos» están sobre la escena 3D; con el fondo más desfavorable siguen por encima de 4,5:1 |
| 1.4.10 Reflujo (AA) | 320 × 568 y 320 × 256 en A/B y facturación; investigador a 320 px | Se cumple en los paneles, sin desplazamiento horizontal ni solapamientos. La escena 3D necesita una disposición bidimensional (excepción del criterio) |
| 1.4.11 Contraste no textual (AA) | Cálculo del indicador de foco | Se cumple: halo y anillo 10,8:1 entre sí; anillo 18,2:1 sobre blanco y 3,8:1 sobre el botón azul |
| 4.1.2 Nombre, función y valor (A) | Reglas de axe-core (nombres de botón, roles de tabla y región, `aria-pressed`) | Sin infracciones automáticas |
| 4.1.3 Mensajes de estado (AA) | Inspección del código | Implementado (`aria-live="polite"` en el título del panel). **No verificado** con un lector de pantalla |

**Contrastes corregidos:**

| Elemento | Antes | Después |
|---|---|---|
| Cabecera de la tarjeta de embarque (blanco al 85 % sobre `#0d7c86`) | 4,03:1 | 4,95:1 (blanco opaco) |
| Eventos `system` en la vista del investigador (`#2e9d57` sobre blanco) | 3,46:1 | 5,35:1 (`#1f7a43`) |
| Aviso «Velocidad de simulación» (blanco sobre `#e0663a`) | 3,43:1 | 5,55:1 (`#b4441c`) |

**Contrastes comprobados sin cambio** (caso más desfavorable de la escena):

| Elemento | Contraste |
|---|---|
| Aviso superior | 9,9:1 |
| Tira de la tarea | 12,0:1 |
| Ayudas de control | 10,2:1 |
| Texto atenuado del panel | 5,7:1 |
| Botón principal | 4,75:1 |
| Etiqueta de vuelo | 4,95:1 |

**Pantallas del robot B en 3D** (informativo):
- No son contenido web, sino la pantalla simulada de un objeto de la escena; su equivalente accesible es el panel del pasajero.
- Texto blanco sobre fondo oscuro: 16,5:1.
- Letra grande de destino: 5,8:1 en coral, 8,7:1 en ámbar y 6,1:1 en verde.
- **Texto blanco de sus botones sobre coral: 2,83:1.** No lo he cambiado porque el diseño del robot está aprobado (D-025). Queda como propuesta (§7).

**No examinado:**
- Lectores de pantalla y la alternativa textual de la escena 3D (1.1.1): la escena es la propia tarea de orientación.
- Tiempos ajustables (2.2.1): los tiempos de 3 s, 2 s y 1 s son parte del protocolo.
- Puntero y gestos (2.5.x).
- Idioma de partes (3.1.2).
- Dispositivos táctiles.
- Ampliación del navegador distinta de las anchuras probadas.
- La vista de propuestas de robot.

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
**Commit medido:** `c3346dfc0fb288fc11edb0476ed474a65cfe609b`, con el árbol limpio. Las E2E construyen la versión de producción al empezar. Los recorridos R1 y R3 comprueban que el JSON exportado lleva ese commit (`git rev-parse HEAD`) y las condiciones de cada recorrido:

| Recorrido | `meta.build.commit` | `treeClean` | `meta.conditions` |
|---|---|---|---|
| R1 (A/B) | `c3346df…` | sí | fijo / sin colisiones |
| R3 (facturación, JSON descargado por teclado) | `c3346df…` | sí | adaptativo / colisiones |

| Comando | Resultado |
|---|---|
| `npm run typecheck` | Sin errores |
| `npm test` | **192/192** (165 anteriores y 27 del catálogo) |
| `npm run e2e` | **72/72** en una ejecución completa sobre `c3346df` (15,7 min): 39 anteriores y 33 nuevas |
| axe-core en las E2E | 40 análisis, **0 infracciones**. 38 elementos «incompletos», todos de `color-contrast` sobre la escena 3D, comprobados a mano (§4) |

**Incidencia durante la verificación:**
- Una ejecución completa anterior, sobre el árbol sin confirmar, dio 71/72. La prueba «rectification at B» de `robot-b.spec.ts` se quedó sin respuesta del navegador durante unos 18 minutos.
- Al repetir esa spec, Chrome no llegó a arrancar en 3 minutos. En ese momento el sistema tenía una carga media de 11: `mobileassetd` al 114 % de CPU, purga de caché por el disco casi lleno (2 GB libres), un instalador del sistema y una copia de Time Machine.
- Con la carga por debajo de 5, la spec pasó **7/7**, y la ejecución completa sobre `c3346df` pasó 72/72. Atribuyo el fallo a la carga del sistema, no al código.
- La traza se guarda en `.local/e2e-traces/2026-12-08-b8/`.

**Ensayo:**
- **No he repetido el ensayo de rendimiento de dos minutos.** Al terminar las pruebas el equipo funcionaba con batería, y el protocolo exige corriente.
- Sí hice una **comprobación funcional** del cambio pedido en el punto 5, que **no es una medida de rendimiento**: una ejecución a 1920 × 1080, sobre `c3346df` con el árbol limpio y condiciones por defecto.
- El archivo guarda el cierre de cada intento desde `system.attempt_closed`:

| Intento | `outcome` | Errores | Ayudas | Tiempo en tarea | Último destino |
|---|---|---|---|---|---|
| 1 | `success_independent` | 0 | 0 | 43.700 ms | `CK-A` |
| 2 | `success_independent` | 0 | 0 | 43.450 ms | `CK-A` |

- `verification.outcomes = {success_independent: 2}`; commit y condiciones coinciden.
- Archivo: `bench/results/2026-12-09-defense-rehearsal-m2-b8-functional.json`.
- El ensayo completo con corriente queda pendiente. El bloque cambia la capa HTML, no la escena 3D.

## 7. Preguntas para Work
1. **Atajos de una tecla (2.1.4):** ¿se añade un ajuste para desactivar o reasignar W/A/S/D, Q/E, F y V, por ejemplo activándolos solo con el foco en la escena? Cambia la forma de controlar la tarea, así que afecta al protocolo.
2. **Botones de las pantallas del robot en 3D** (blanco sobre coral, 2,83:1): ¿se oscurece el coral de los botones (`#d94a2e` da 4,23:1, por debajo de 4,5:1; `#c23f25` da 5,21:1) o se mantiene el diseño aprobado?
3. **Etiqueta legible de versión:** `meta.appVersion` sigue siendo `0.2.3-rehearsal.1` desde antes del bloque 6. El código lo identifica `meta.build.commit`. ¿Se cambia la etiqueta (por ejemplo, `0.3.0-b8`) para separar a simple vista las sesiones nuevas de las del ensayo y de la versión académica?
4. **Lector de pantalla:** ¿se incluye una comprobación con VoiceOver del panel y de los avisos en un bloque posterior?

## 8. Límites
- La revisión es acotada (§4) y se apoya en pruebas automáticas y cálculo. No hay pruebas con personas usuarias de tecnologías de apoyo.
- El foco pasa al panel solo cuando cambia lo que el panel ofrece. Si el participante tiene el foco en otro control, por ejemplo en «Observar al robot», se queda allí.
- La vista de inspección congela el estado. Las transiciones se comprueban en los recorridos y en las pruebas unitarias, no en la inspección.
- Con el panel de facturación abierto, este tapa la tira de la tarea en pantallas anchas. Ya ocurría antes del bloque, y el panel se cierra con F o Esc.
