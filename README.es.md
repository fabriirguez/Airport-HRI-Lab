<p align="center">
  <img src="docs/assets/branding/branding.png" alt="Airport HRI Lab: ilustración conceptual de marca con el robot Compañero en una terminal aeroportuaria (no es una captura del simulador)" width="320">
</p>
<p align="center"><sub>Ilustración conceptual de marca, no una captura del simulador · <a href="docs/assets/branding/README.md">Procedencia</a></sub></p>

<p align="center"><a href="README.md">English</a> · <b>Español</b></p>

<p align="center">
  <img src="docs/assets/readme/badges/es/version.svg" alt="versión final: final-2026-12-11 · 7976663">
  <img src="docs/assets/readme/badges/es/unit-tests.svg" alt="pruebas unitarias: 252/252 superadas">
  <img src="docs/assets/readme/badges/es/e2e-tests.svg" alt="pruebas de extremo a extremo: 122/122 superadas · bee9bbb">
  <img src="docs/assets/readme/badges/es/performance.svg" alt="p95 por fotograma · M2: 17,6–17,7 ms">
  <br>
  <img src="docs/assets/readme/badges/es/doc-coverage.svg" alt="cobertura documental: 94/94 elementos visibles">
  <img src="docs/assets/readme/badges/es/architecture.svg" alt="comprobaciones de arquitectura: 188/188">
  <img src="docs/assets/readme/badges/es/sheets.svg" alt="planos técnicos: 22 láminas A3">
  <img src="docs/assets/readme/badges/es/participants.svg" alt="estudio HRI con participantes: no realizado">
  <a href="LICENSE"><img src="docs/assets/readme/badges/es/license.svg" alt="licencia: todos los derechos reservados"></a>
</p>

<p align="center">
  <img src="docs/technical/renders/app/app_passenger_facturacion_start.jpg" alt="Vista del pasajero de la versión final en el escenario de facturación: el robot Compañero delante del pasajero, el panel de salidas con tres vuelos ficticios y el panel de la pantalla del robot" width="100%">
</p>
<p align="center"><sub>Captura real de la versión final (<code>7976663</code>), escenario de facturación: la vista del pasajero con el robot «Compañero», el panel de facturación y el panel HTML de la pantalla del robot. Como indica su franja superior, es un prototipo académico en un escenario hipotético, no la interfaz del robot de Incheon.</sub></p>

<p align="center"><a href="https://github.com/fabriirguez/Airport-HRI-Lab/releases/tag/academic-edition-v1.0"><b>▶ Vídeo de demostración</b></a> · 1 min 58 s: demostración técnica de la versión final, grabada en el simulador real (release <code>academic-edition-v1.0</code>)</p>

**Airport HRI Lab** es un simulador web 3D para estudiar cómo interactúan los pasajeros con un robot de servicio aeroportuario que los guía hasta su mostrador de facturación. Es un instrumento académico, no un videojuego ni una demo visual. Da soporte a técnicas de usabilidad como la evaluación heurística, el test de rendimiento, el Mago de Oz y el test retrospectivo, y cada sesión puede exportarse como datos trazables.

**Contenido:** [Visión general](#visión-general) · [Simulación en vivo](#simulación-en-vivo) · [Ingeniería arquitectónica](#ingeniería-arquitectónica) · [Ingeniería del robot](#ingeniería-del-robot) · [Arquitectura de software](#arquitectura-de-software) · [Metodología de investigación HRI](#metodología-de-investigación-hri) · [Resultados de verificación](#resultados-de-verificación) · [Ediciones](#ediciones) · [Puesta en marcha](#puesta-en-marcha) · [Documentación técnica](#documentación-técnica) · [Limitaciones](#limitaciones) · [Cita y referencias](#cita-y-referencias)

## Visión general

| | |
|---|---|
| **Sistema de referencia** | Los robots de guía y patrulla del Aeropuerto Internacional de Incheon, desplegados en mayo de 2026: 19 unidades, conversación por voz con IA generativa y cuatro idiomas de servicio (S-02, S-03 en [SOURCE_REGISTER.md](SOURCE_REGISTER.md)). Solo sus **funciones** sirven de referencia. Su forma se ve en fotografías oficiales (S-01), pero deliberadamente no se reproduce (D-024); su fabricante, su modelo, sus sensores y sus dimensiones no están publicados ([ROBOT_SPECIFICATION.md](ROBOT_SPECIFICATION.md) §1–2b). |
| **Robot simulado** | «Compañero», un diseño industrial propio del proyecto (D-024, D-025). Sus dimensiones y su cinemática son **supuestos de simulación**, no especificaciones de un robot real. |
| **Escenario** | El sector de facturación de la planta 2 de la Terminal 4 de Adolfo Suárez Madrid-Barajas: 144 × 80 m con las islas R2–R5. Es una reconstrucción didáctica a partir de referencias públicas, no un plano oficial de Aena (D-021, D-028). Dos escenarios: la misión A/B (mostradores A y B) y una configuración de facturación con compañías y vuelos ficticios y una numeración didáctica de los mostradores (D-028). |
| **Contexto académico** | Asignatura «Robótica de Servicio», UCJC · Ingeniería en Robótica e IA. Los casos C01–C10 proceden del documento maestro aprobado, el Maestro v1 ([original](docs/history/es/docs/academic/Airport_HRI_Lab_Maestro_v1.md) aprobado, en español; [traducción al inglés](docs/academic/Airport_HRI_Lab_Maestro_v1.md)), y los requisitos R1–R15, del [documento de contexto](docs/academic/AIRPORT_HRI_LAB_CONTEXTO.md). |
| **Estado** | Academic Edition: desarrollo cerrado en la etiqueta `final-2026-12-11` (`7976663`); su documentación de ingeniería (fases A–E) no modificó `src/` ni `tests/`. Enhanced Edition v1.0: mejora visual del mismo simulador, publicada el 2026-12-19 en la etiqueta `enhanced-edition-v1.0` ([Ediciones](#ediciones)). |

## Simulación en vivo

<p align="center">
  <a href="https://github.com/fabriirguez/Airport-HRI-Lab/releases/tag/academic-edition-v1.0"><img src="docs/assets/readme/demo-video.jpg" alt="Fotograma del vídeo de demostración: el robot Compañero guía al pasajero hacia el mostrador A, con el título «Guiado» del vídeo" width="100%"></a>
</p>
<p align="center"><sub><b>Vídeo de demostración</b> (MP4, 1920 × 1080, 1 min 58 s, títulos en español), recurso de la release <code>academic-edition-v1.0</code> de este repositorio, publicado cuando el repositorio aún era privado. Es una demostración técnica de la versión final (<code>7976663</code>, build de producción de un clon limpio): el pasajero lo conduce un guion (prueba automática), así que no participa ninguna persona ni se muestran resultados de participantes. Recorre la terminal, el robot Compañero, la selección del mostrador, el guiado, la llegada, el panel del investigador, la exportación JSON y el Replay. La imagen es un fotograma del vídeo, con su título. Cómo se grabó y montó: <a href="docs/technical/video/README.md">docs/technical/video/</a>.</sub></p>

No hay una demo alojada: el simulador se ejecuta en local, servido por un servidor local de Vite, sin backend ni red ([Puesta en marcha](#puesta-en-marcha)). Cada vista se abre en su propia ventana del navegador ([docs/USAGE.md](docs/USAGE.md)), y las vistas se comunican mediante un `BroadcastChannel` local. Todas las capturas son reales, tomadas de la versión final.

<table>
  <tr>
    <td width="50%"><img src="docs/technical/interfaces/captures/ui_kiosk_confirm.jpg" alt="Panel de la pantalla del robot: confirmación del destino con los botones Guíame y Cambiar" width="100%"><br><sub><b>Pasajero</b> (vista por defecto): el panel de la pantalla del robot confirma el destino antes de guiar.</sub></td>
    <td width="50%"><img src="docs/technical/interfaces/captures/ui_researcher_attempt_closed.jpg" alt="Vista del investigador con el intento cerrado como success_independent, el mapa 2D y la lista de eventos" width="100%"><br><sub><b>Investigador</b> (<code>?view=researcher</code>): el estado del intento, las posiciones, los eventos y la exportación.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/technical/interfaces/captures/ui_operator_c09.jpg" alt="Vista del operador de C09 tras un turno: lo que ve el participante, transcripción, categoría y respuesta del guion" width="100%"><br><sub><b>Operador, C09 Mago de Oz</b> (<code>?view=operator</code>): una persona escucha, transcribe y elige una respuesta del guion.</sub></td>
    <td><img src="docs/technical/interfaces/captures/ui_replay_isometric.jpg" alt="Reproductor de sesiones con la sesión de muestra A/B en vista isométrica" width="100%"><br><sub><b>Reproducción, C10</b> (<code>?view=replay</code>): reproduce una sesión exportada sin volver a simularla.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/technical/interfaces/captures/ui_inspect_st29.jpg" alt="Modo de inspección mostrando el estado ST-29 del catálogo de estados" width="100%"><br><sub><b>Inspección, C01</b> (<code>?view=inspect</code>): 32 estados de la interfaz catalogados y reconstruidos con la simulación real.</sub></td>
    <td><img src="docs/technical/renders/app/app_passenger_ab_start.jpg" alt="Vista del pasajero de la misión A/B tras pulsar Empezar" width="100%"><br><sub><b>Misión A/B</b>: el robot empieza a 2,5 m del pasajero, que camina con el teclado.</sub></td>
  </tr>
</table>

Lista completa de vistas y parámetros de URL: [docs/USAGE.md](docs/USAGE.md). Fichas de las ocho interfaces: [docs/technical/interfaces/](docs/technical/interfaces/README.md). La documentación técnica está en inglés; los originales en español se conservan en [docs/history/](docs/history/README.md).

## Ingeniería arquitectónica

El sector de la terminal se dibuja, se modela y se valida a partir de las fuentes del propio simulador: el plano JSON (`src/data/floorplans/t4-p2-checkin.json`, 32 elementos, celdas de 0,25 m) y la escena 3D construida sobre él (`src/scene/Terminal.tsx`, `src/scene/Checkin.tsx`), que añade las alturas, la cubierta y el mobiliario como supuestos de simulación.

<table>
  <tr>
    <td width="50%"><a href="docs/technical/t4/sheets/T4-001.pdf"><img src="docs/technical/t4/sheets/T4-001.png" alt="Lámina T4-001: esquema general del vestíbulo de facturación de la planta 2 y sector modelado" width="100%"></a><br><sub><b>T4-001</b> · esquema general y sector modelado (dibujo propio a partir de proporciones medidas; no se reproduce la imagen de origen).</sub></td>
    <td width="50%"><a href="docs/technical/t4/sheets/T4-007.pdf"><img src="docs/technical/t4/sheets/T4-007.png" alt="Lámina T4-007: axonometría con líneas ocultas eliminadas y renders WebGL y Cycles del escenario de facturación" width="100%"></a><br><sub><b>T4-007</b> · axonometría y la misma cámara en WebGL, Blender Cycles y la aplicación.</sub></td>
  </tr>
</table>

- **11 láminas A3** T4-001…T4-011 (SVG, PDF y PNG): plantas, estructura y cubierta, alzados, secciones, rejillas de ocupación, navegación A*, comparación con las referencias y detalle de los mostradores 796–799. Como indican sus cajetines, ninguna lámina ha tenido aún revisión humana. Índice: [docs/technical/t4/](docs/technical/t4/README.md).
- **Modelos:** los GLB de geometría de ambos escenarios están en Git ([models/t4](docs/technical/models/t4/)). Los GLB texturizados y el archivo `.blend` están en la release [`docs-t4-models-c1`](https://github.com/fabriirguez/Airport-HRI-Lab/releases/tag/docs-t4-models-c1) de este repositorio: obra propia, publicada cuando el repositorio era privado.
- **Validación:** las 64 comprobaciones de elementos del plano (ambos escenarios) encuentran su elemento en la escena exportada, con una desviación máxima de 0 m. La escena y la importación de Blender coinciden una a una, y las rejillas de ocupación y las rutas coinciden con la auditoría ([t4/comparison.json](docs/technical/validation/t4/comparison.json)).
- **Documentado, no corregido:** las observaciones T4-OBS-1 a T4-OBS-4 de la geometría simulada ([t4/OBSERVATIONS.md](docs/technical/t4/OBSERVATIONS.md)).

## Ingeniería del robot

<p align="center"><img src="docs/technical/renders/cycles/companero_states_lineup_cycles.jpg" alt="Render de Blender Cycles de seis robots Compañero que muestran sus estados visuales, de la espera a la llegada" width="100%"></p>
<p align="center"><sub>Render de Blender Cycles de los GLB exportados, uno por estado visual: espera, ayuda, guiado, pausa, espera en el mostrador y llegada. Es un render de presentación; la forma y las dimensiones son las del GLB.</sub></p>

<table>
  <tr>
    <td width="50%"><a href="docs/technical/robot/sheets/ROB-001.pdf"><img src="docs/technical/robot/sheets/ROB-001.png" alt="Lámina ROB-001: plano general acotado de Compañero con alzado, vista lateral y planta" width="100%"></a><br><sub><b>ROB-001</b> · plano general acotado, 1:10, con cotas medidas sobre el constructor 3D real.</sub></td>
    <td width="50%"><a href="docs/technical/robot/sheets/ROB-010.pdf"><img src="docs/technical/robot/sheets/ROB-010.png" alt="Lámina ROB-010: evolución del diseño, del prototipo de la fase 0 a Compañero, a la misma escala" width="100%"></a><br><sub><b>ROB-010</b> · evolución del diseño, del prototipo de la fase 0 a Compañero, a 1:20.</sub></td>
  </tr>
</table>

- **Compañero:** envolvente de 480 × 450 × 1950 mm, 12 mallas, un anillo luminoso de 360°, un asidero, un banderín y un arco de llegada que cambian con el estado ([robot/STATES.md](docs/technical/robot/STATES.md)). Las dimensiones son supuestos de diseño (D-024).
- **10 láminas A3 más una de validación:** ROB-001…ROB-010 recogen el plano general, las vistas ortogonales, el despiece, la axonometría, la envolvente y la colisión, la interfaz, los estados, la arquitectura funcional, el robot provisional y la evolución. VAL-ROB-001 contiene la validación. También hay un DXF de las vistas de ROB-002, como exportación en evaluación. Como indican sus cajetines, ninguna lámina ha tenido aún revisión humana. Índice: [docs/technical/robot/](docs/technical/robot/README.md).
- **Qué se simula y qué no:** [CAPABILITIES.md](docs/technical/robot/CAPABILITIES.md) separa cinco cosas, y marca como tales sus propuestas para una futura implementación física:
  - lo que existe en el código, incluidas la geometría modelada y un oráculo de distancias en lugar de percepción;
  - la cinemática implementada;
  - las capacidades HRI simuladas: el panel HTML y, en C09, el Mago de Oz;
  - lo que **no se modela**: sensores, ruedas, motores, batería y reconocimiento de voz;
  - lo que está documentado del robot de Incheon.
- **Defectos documentados, no corregidos:** OBS-1 a OBS-3 ([OBSERVATIONS.md](docs/technical/robot/OBSERVATIONS.md)), por ejemplo el hueco de 24,4–32,8 mm entre el mástil y la carcasa.

## Arquitectura de software

React, TypeScript, Three.js con React Three Fiber, Zustand y zod, compilado con Vite. Sin backend, sin base de datos y sin red. La simulación (`src/sim`) es TypeScript puro y no depende de React ni de Three.js. El diagrama, como toda la documentación técnica, está en inglés.

<!-- ARQ-01 -->
```mermaid
%% ARQ-01 · General architecture · effective version 7976663 (final-2026-12-11). Derived from src/main.tsx and from the views in src/apps.
flowchart TB
  subgraph NAV["Browser · static files from vite build, served locally · no backend, no network and no storage (R11)"]
    direction TB
    URL["src/main.tsx · chooses the view by ?view="]
    subgraph VIS["Views (each in its own tab or window)"]
      direction LR
      PAS["Passenger (no ?view)<br/>PassengerGate → PassengerApp<br/>sole owner of the simulation"]
      INV["?view=researcher<br/>ResearcherApp"]
      OPE["?view=operator<br/>OperatorApp · C09"]
      REP["?view=replay<br/>ReplayApp · C10"]
      INS["?view=inspect<br/>InspectApp · C01"]
      CON["?view=robot-concepts<br/>RobotConceptsApp · D-024"]
    end
    URL --> PAS & INV & OPE & REP & INS & CON
    BC[("BroadcastChannel<br/>airport-hri-lab/v2")]
    LOCK[("Web Lock<br/>airport-hri-lab/passenger-session")]
    PAS -->|"a single passenger tab"| LOCK
    PAS <-->|"publishes the state, applies commands"| BC
    INV <-->|"observes, commands, exports"| BC
    OPE <-->|"C09 commands"| BC
  end
  DATA["src/data · JSON validated with zod<br/>floor plan · A/B and check-in scenarios · check-in · C09 script"]
  SIM["src/sim · pure TypeScript<br/>MissionSim · RobotController · PassengerController<br/>buildGrid() · findPath() · EventLog · SessionReplay"]
  SCN["src/scene · Three.js + React Three Fiber<br/>Terminal · CheckinFurniture · RobotActor · PassengerAvatar"]
  FIL["Files downloaded by the researcher<br/>session JSON · CSV"]
  DATA --> SIM
  PAS -->|"step() · panel actions"| SIM
  INS -->|"catalogue recipes: actions and step()"| SIM
  REP -->|"at(t)"| SIM
  VIS -->|"every view except OperatorApp"| SCN
  INV --> FIL
  FIL -->|"local load"| REP
```

[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) tiene 13 diagramas: arquitectura general, capas, flujo de información, ventanas, máquinas de estados del robot y del panel, navegación, cinemática, ciclo de vida de la sesión, eventos y exportación, secuencia C09, reproducción C10 y casos. Un verificador los contrasta con el código y supera sus 188 de 188 comprobaciones, dos de las cuales comprueban que el diagrama de arriba es el ARQ-01 publicado ([architecture-verification.json](docs/technical/validation/architecture-verification.json)). Las máquinas de estados se comparan con las transiciones observadas al ejecutar la misión real.

## Metodología de investigación HRI

Los diez casos de la asignatura aplican técnicas de usabilidad al recorrido guiado hasta un mostrador. Toda función del simulador sirve al menos a un caso, pero no todos los casos tienen funciones propias: C04 y C05 se realizan fuera del simulador, y C08 no tiene funciones específicas ([TRACEABILITY.md](docs/TRACEABILITY.md)). Estado al cierre del desarrollo:

| Caso | Técnica | Estado en el simulador |
|---|---|---|
| C01 | Evaluación heurística | Implementado: catálogo de estados y modo de inspección |
| C02 | Recorrido cognitivo | Implementado: pantalla del robot en español, teclado y ratón |
| C03 | Inspección de estándares | Implementado: revisión de accesibilidad acotada; no se afirma conformidad con WCAG; la comprobación con VoiceOver está pendiente |
| C04 | Entrevista | Fuera del simulador: el registro de la sesión aporta el material |
| C05 | Cuestionarios (SUS) | Fuera del simulador |
| C06 | Test de rendimiento | Implementado: misión A/B, métricas por intento, latencias del operador en C09 |
| C07 | Pensamiento en voz alta | **Parcial**: sin condición táctil ni notas del observador con marca temporal |
| C08 | Co-descubrimiento | Sin funciones específicas para parejas |
| C09 | Mago de Oz | Implementado: un operador humano en otra ventana, guion cerrado, voz simulada |
| C10 | Test retrospectivo | Implementado: reproducción con pausa y salto a un instante |

- **Datos:** cada evento lleva tres relojes (`t_elapsed`, `t_real`, `t_wall`) y un actor (`participant`, `robot`, `moderator`, `operator`, `system`). Los CSV llevan una columna `origin` (actor, `sim`, `derived`, `operator`), de modo que los datos de simulación y los datos humanos nunca se mezclan sin su origen. Cada sesión registra su compilación y los hashes de su configuración. Campos: [DATA_DICTIONARY.md](docs/DATA_DICTIONARY.md).
- **Mago de Oz (C09):** no hay reconocimiento de voz ni modelo de lenguaje. Una persona escucha en la sala y elige respuestas escritas de un guion cerrado, y el participante siempre pulsa «Guíame» (D-033).

## Resultados de verificación

> [!IMPORTANT]
> **Este repositorio no recoge ningún estudio con participantes humanos.** Las cifras siguientes son comprobaciones de ingeniería: pruebas automáticas, validación documental y ensayos de rendimiento ejecutados por scripts. Las sesiones de `docs/samples/` son sesiones de pruebas automáticas (`meta.automatedTest = true`, participante `PRUEBA-AUTOMATICA`), no datos de participantes.

- **Pruebas unitarias: 252/252 superadas.** Vitest sobre el código de `7976663` (ejecutadas en la fase E).
- **Pruebas de extremo a extremo: 122/122 superadas.** Playwright sobre la compilación de producción de `bee9bbb`, cuyo código y pruebas son los de la etiqueta (bloque 10). Son pruebas automáticas, no usuarios.
- **Ensayo de rendimiento: p95 de 17,6–17,7 ms; como máximo 49 llamadas de dibujo en el último fotograma de cada ensayo.** Ensayos de dos minutos en un MacBook Air M2 sobre `4a850bf`, cuyo código es el de la etiqueta: 8 ensayos × 2 vistas, 16 mediciones (presupuestos: p95 ≤ 33 ms, ≤ 60 llamadas). El p95 se calcula sobre los fotogramas de cada ensayo; las llamadas de dibujo se leyeron una vez por ensayo y vista, en su último fotograma, así que 49 es el mayor de esas 16 lecturas, no el pico de los dos minutos. Las sesiones son automáticas.
- **Cobertura documental: 94/94 elementos visibles.** Cada elemento visible tiene un plano, un modelo exportado cuando procede y una evidencia. Es cobertura documental, **no** cobertura de pruebas.
- **Verificador de arquitectura: 188/188 comprobaciones.** Los diagramas y ARCHITECTURE.md concuerdan con el código.
- **Robot (simulador ↔ plano ↔ Blender): 38/38 comprobaciones.** IoU de siluetas ≥ 0,98 y envolventes dentro de 0,1 mm. La proporción de líneas del plano que caen sobre la geometría renderizada es una cifra **filtrada**, no una cobertura total: frente al umbral de 0,99, la cifra sin filtrar fue del 93,14 % en la vista lateral y del 98,96 % en la superior, y solo después de ver esos resultados (fase C) se reformuló el criterio para dejar fuera las muestras de piezas planas vistas exactamente de canto (pantalla frontal, pantalla trasera y rótulo de ayuda), que WebGL no dibuja. Las cifras sin filtrar y las muestras excluidas por pieza se conservan en [robot/comparison.json](docs/technical/validation/robot/comparison.json).
- **Terminal (plano ↔ escena ↔ Blender): 64/64 comprobaciones de elementos, desviación de 0 m.** La cobertura de obstáculos también está **filtrada**, no es una cobertura total: con todos los obstáculos fue de 0,9895 (A/B) y 0,9894 (facturación), por debajo del umbral de 0,99, y solo después de ver ese resultado (fase C) se dejaron fuera los elementos más finos que un píxel (vidrios S-1…S-5 y filas de cintas QB-*), que pasan a comprobarse uno a uno. La cifra con todos los obstáculos se conserva junto a la filtrada.

Origen de cada cifra: [docs/assets/readme/facts.json](docs/assets/readme/facts.json), calculado por `tools/docs/readme/facts.ts`; los [informes de validación](docs/technical/validation/README.md) para las cifras de la documentación; [PHASE_3_BLOCK10_REPORT.md](docs/phases/PHASE_3_BLOCK10_REPORT.md) §8 para las pruebas de extremo a extremo; y [bench/results/](bench/results/) para el ensayo de rendimiento.

## Ediciones

El mismo simulador se distribuye en dos ediciones. La **Academic Edition** es el instrumento de la asignatura y la referencia de todos los resultados de arriba; la **Enhanced Edition** es una mejora visual de la misma compilación para nuevos estudios y demostraciones. Ambas dibujan una reconstrucción didáctica inspirada en la T4, no una réplica oficial.

| | Academic Edition v1.0 | Enhanced Edition v1.0 |
|---|---|---|
| Dónde | etiquetas `academic-edition-v1.0` y `final-2026-12-11` | etiqueta `enhanced-edition-v1.0` (fusión de la PR #31 en `main`, 2026-12-19; [release](https://github.com/fabriirguez/Airport-HRI-Lab/releases/tag/enhanced-edition-v1.0)) |
| Escena | escena procedimental v1.0 | kit propio de 15 módulos de Blender colocados desde el mismo plano y la misma configuración de facturación (D-041) |
| Perfil gráfico (`?gfx=`) | — | `legacy` (por defecto: la escena Academic, sin cambios) · `balanced` (aprobado para nuevos estudios controlados como condición gráfica explícita y registrada, D-052: sin validación con participantes ni equivalencia experimental demostrada con `legacy`) · `cinematic` (solo demostraciones y grabaciones); `performance` deshabilitado (D-050) |
| Robot «Compañero» | v1.0 | misma geometría, dimensiones y señales; acabado industrial y cambios perceptivos registrados (D-051) |
| Misión, navegación, señales HRI | v1.0 | sin cambios; señales comparadas una a una con `legacy` |
| Sesiones exportadas | `session@0.2` | `session@0.3`: la identidad gráfica de cada sesión (D-049); los archivos anteriores se siguen leyendo |
| Red | ninguna | ninguna: el kit (0,8 MB) está en el repositorio y se verifica por SHA-256 antes de dibujarlo |

<p align="center">
  <img src="docs/enhanced/release/terminal-cinematic.jpg" alt="Enhanced Edition, perfil Cinematic: captura real del vestíbulo de facturación del simulador con los árboles en Y, la cubierta ondulada, las fachadas y las islas de facturación" width="100%">
</p>
<p align="center">
  <img src="docs/enhanced/release/companero-cinematic.jpg" alt="Enhanced Edition, perfil Cinematic: captura real del robot Compañero guiando en el vestíbulo de facturación, con su pantalla, su banda de luz y su banderín" width="100%">
</p>
<p align="center"><sub>Capturas reales de la Enhanced Edition v1.0 (perfil Cinematic, vista de desarrollo del simulador, Chrome sin interfaz). Reconstrucción didáctica inspirada en la T4, no una réplica oficial; aerolíneas y vuelos ficticios.</sub></p>

Para ejecutarla (la ventana del investigador debe usar el mismo perfil que la del pasajero; si no, lo avisa):

```
npm install --legacy-peer-deps
npm run build && npm run preview  # http://localhost:4173
# pasajero: /?gfx=balanced            investigador: /?view=researcher&gfx=balanced
# demostraciones: &gfx=cinematic      escena Academic: sin parámetro gfx
```

Cambios y validación: [CHANGELOG.md](CHANGELOG.md) · [notas de la versión](docs/enhanced/RELEASE_NOTES_v1.0.md) (en inglés) · [documentos de la Enhanced Edition](docs/enhanced/README.md) · [cambios perceptivos](docs/enhanced/PERCEPTUAL_CHANGES.md).

## Puesta en marcha

Requisitos: Node ≥ 23.6 y Google Chrome.

```
npm install --legacy-peer-deps
npm run dev                       # http://localhost:5173 → vista del pasajero
                                  # http://localhost:5173/?view=researcher → vista del investigador, en otra ventana
npm run typecheck && npm test     # tsc estricto + pruebas unitarias
npm run build && npm run preview  # versión estática, sin red, como en el aula
npm run e2e                       # pruebas de Playwright sobre la compilación de producción
```

El pasajero pulsa «Empezar», camina hasta el robot (W/A/S/D o las flechas), usa su pantalla («Pedir ayuda» → «Mostrador A» → «Guíame») y lo sigue. Escenarios, condiciones, Mago de Oz, reproducción e inspección: [docs/USAGE.md](docs/USAGE.md) (en inglés). Las herramientas de la documentación (láminas, modelos, renders, validaciones) tienen su propia guía: [tools/docs/README.md](tools/docs/README.md).

## Documentación técnica

| Área | Dónde |
|---|---|
| Reglas, alcance, roles | [CLAUDE.md](CLAUDE.md) · [PROJECT_SCOPE.md](PROJECT_SCOPE.md) · [docs/ROADMAP.md](docs/ROADMAP.md) |
| Robot: hechos documentados frente a supuestos | [ROBOT_SPECIFICATION.md](ROBOT_SPECIFICATION.md) · [docs/design/ROBOT_CONCEPTS.md](docs/design/ROBOT_CONCEPTS.md) |
| Ingeniería del robot (láminas, modelos, renders) | [docs/technical/robot/](docs/technical/robot/README.md) · [modelos](docs/technical/models/README.md) · [renders](docs/technical/renders/README.md) |
| Ingeniería de la terminal (11 láminas, modelos) | [docs/technical/t4/](docs/technical/t4/README.md) · [planos](docs/floorplans/README.md) · [release `docs-t4-models-c1`](https://github.com/fabriirguez/Airport-HRI-Lab/releases/tag/docs-t4-models-c1) |
| Arquitectura de software y diagramas | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · [diagramas](docs/technical/diagrams/README.md) · [interfaces](docs/technical/interfaces/README.md) |
| Uso del simulador: vistas, parámetros de URL, escenarios | [docs/USAGE.md](docs/USAGE.md) |
| Datos y exportaciones | [docs/DATA_DICTIONARY.md](docs/DATA_DICTIONARY.md) · [docs/samples/](docs/samples/) |
| Casos C01–C10 y requisitos | [docs/TRACEABILITY.md](docs/TRACEABILITY.md) · [catálogo de estados](docs/STATE_CATALOGUE.md) (generado, en español) |
| Informes de validación y cobertura | [docs/technical/validation/](docs/technical/validation/README.md) · [COVERAGE.md](docs/technical/validation/COVERAGE.md) · [AUDIT.md](docs/technical/AUDIT.md) |
| Fuentes y decisiones | [SOURCE_REGISTER.md](SOURCE_REGISTER.md) · [DECISIONS.md](DECISIONS.md) (D-001…D-035) · [registro académico](docs/academic/Registro_de_fuentes_export.md) (traducción al inglés de la exportación) |
| Informes de fase | [docs/phases/](docs/phases/) (desarrollo: fase 0, bloques 1–10; documentación: fases A–E) |
| Limitaciones | [docs/LIMITATIONS.md](docs/LIMITATIONS.md) |
| Identidad visual de este README | [docs/assets/readme/](docs/assets/readme/README.md) |
| Originales en español de la documentación | [docs/history/](docs/history/README.md) |

## Limitaciones

- **Sin estudio con participantes:** el simulador no se ha evaluado con personas en este repositorio. Queda pendiente la comprobación con VoiceOver, y no se ha decidido si habrá un piloto.
- **Supuestos de simulación:** las dimensiones del robot, sus velocidades, los umbrales de seguimiento y las huellas de colisión son supuestos (D-005, D-018, D-031), no datos del robot de Incheon. Su percepción es un oráculo de distancias exactas.
- **Voz simulada:** C09 no tiene audio ni reconocimiento. Las transcripciones y las marcas de turno del operador son manuales.
- **Terminal didáctica:** la T4 se reconoce por su gramática (pilares en Y, cubierta ondulada de bambú), no por una reconstrucción medida. Las compañías y los vuelos son ficticios; la numeración de los mostradores es didáctica, construida donde faltan datos a partir de los rangos de las etiquetas de localización de Aena (D-028).
- **Accesibilidad acotada:** la revisión se limita a criterios declarados. La tarea de orientación en 3D no es accesible sin visión.
- **Defectos documentados:** los defectos del robot (OBS-1–3) y de la terminal (T4-OBS-1–4) están registrados y no se han corregido. La propuesta C del plano (D-021, aceptada) es el plano activo v2; el único punto abierto es que su figura de comparación del 2026-12-02 conserva las rutas de una navegación anterior, y queda para la fase F (E-F1, [informe de la fase E](docs/phases/DOCS_PHASE_E_REPORT.md) §6).
- **Idioma:** la interfaz del simulador y los textos que genera están en español; la documentación técnica, en inglés (D-035).

Lista completa: [docs/LIMITATIONS.md](docs/LIMITATIONS.md).

## Cita y referencias

Para citar este trabajo, usa [CITATION.cff](CITATION.cff) (validado con cffconvert 2.0.0 frente al esquema CFF 1.2.0; si GitHub lo ofrece en «Cite this repository» se comprueba en la fase F). En estilo APA, a partir de sus metadatos:

> Rodriguez Laura, F. A. (2026). *Airport HRI Lab: a 3D web simulator for passenger–service robot interaction research* (Version enhanced-edition-v1.0) [Computer software]. https://github.com/fabriirguez/Airport-HRI-Lab

Para citar la **Academic Edition**, el instrumento de la asignatura y la fuente de todos los resultados académicos de arriba, usa su propia versión (etiqueta `academic-edition-v1.0`, versión funcional `final-2026-12-11`, `7976663`):

> Rodriguez Laura, F. A. (2026). *Airport HRI Lab: a 3D web simulator for passenger–service robot interaction research* (Version final-2026-12-11) [Computer software]. https://github.com/fabriirguez/Airport-HRI-Lab

**Autor:** Fabricio Andree Rodriguez Laura (UCJC · Ingeniería en Robótica e IA), asignatura «Robótica de Servicio». Las herramientas de IA usadas en el proyecto figuran con sus funciones en [CLAUDE.md](CLAUDE.md); no son autoras.

**Referencias principales** (entradas completas, con lo que cada fuente respalda y lo que no, en [SOURCE_REGISTER.md](SOURCE_REGISTER.md)):

- S-02 · Choi Youngchan, "Incheon Airport Introduces World's First Autonomous Self Check-In Robots…", *The Asia Business Daily*, 2026-05-18.
- S-03 · Park Jun-cheol, "World's first autonomous self check-in robot at Incheon Airport", *The Kyunghyang Shinmun*, 2026-05-19.
- T-12 · Aena / Exterior Plus, «Soportes Aeropuerto Madrid Barajas», p. 14. Solo se usa para proporciones medidas; la imagen no se reproduce.
- T-13 · Lamela, C. (2002). «Nueva área terminal del aeropuerto de Madrid-Barajas». *Informes de la Construcción*, 54(479).
- T-14 · Dragados, «Barajas Airport Terminal», ficha del proyecto.
- Fuentes académicas de las técnicas de usabilidad: F01–F29 y R01–R04 en el registro del equipo de investigación (`docs/academic/Registro_de_fuentes_Airport_HRI_Lab.xlsx`, en español; [traducción al inglés de su exportación](docs/academic/Registro_de_fuentes_export.md)).

**Licencia:** © 2026 Fabricio Andree Rodriguez Laura. Todos los derechos reservados sobre las aportaciones originales de este repositorio; no se concede ninguna licencia de código abierto, salvo GPL-3.0-or-later para los scripts de Blender en Python que enumera la sección 8 de [LICENSE](LICENSE). [LICENSE](LICENSE) indica qué se puede hacer sin pedir permiso (leer, clonar y bifurcar en GitHub, ejecutar en local para estudio, citar) y qué requiere permiso escrito (redistribución, obras derivadas, uso comercial, entrenamiento de modelos de aprendizaje automático). Las dependencias de software conservan sus licencias (MIT y compatibles) y no se redistribuyen. No se incluye material de referencia de terceros: los planos de Aena y las fotografías de prensa solo se citan por URL (`assets/reference-private/` nunca se ha publicado), y los planos y modelos de este repositorio son obra propia.
