# Matriz de cobertura documental

Cada elemento visible del simulador (versión `7976663`) con su fuente, su plano, su modelo exportado y la evidencia. Generada por `tools/docs/traceability/build-coverage.ts`; **el estado se calcula**: «cubierto» solo si existen en el repositorio el plano, el modelo (cuando procede) y la evidencia enlazados. Las mallas del robot, los elementos del plano y el mobiliario se enumeran desde los objetos y datos reales; las piezas procedurales de la escena React y la interfaz HTML, desde un inventario con referencia a código que se comprueba en cada generación. Datos: [coverage.json](coverage.json) · [coverage.csv](coverage.csv).

## Resumen

| Estado | Elementos |
|---|---|
| pendiente B | 26 |
| pendiente C | 60 |
| pendiente D | 8 |

| Capa | Elementos | Cubiertos |
|---|---|---|
| robot | 15 | 0 |
| robot-estado | 10 | 0 |
| pasajero | 1 | 0 |
| terminal | 47 | 0 |
| mobiliario | 12 | 0 |
| luz | 1 | 0 |
| interfaz-html | 8 | 0 |

## Matriz

| ID semántico | Elemento visible | Archivo fuente | Escenario | Plano / vista | Modelo exportado | Estado | Evidencia | Limitación |
|---|---|---|---|---|---|---|---|---|
| `ROB-B.plinth` | Zócalo oscuro | [src/scene/robot/concepts/conceptB.ts:31](../../../src/scene/robot/concepts/conceptB.ts) | ambos | — | — | **pendiente B** | — | — |
| `ROB-B.body` | Cuerpo (carcasa) | [src/scene/robot/concepts/conceptB.ts:32](../../../src/scene/robot/concepts/conceptB.ts) | ambos | — | — | **pendiente B** | — | — |
| `ROB-B.band` | Anillo luminoso 360° | [src/scene/robot/concepts/conceptB.ts:39](../../../src/scene/robot/concepts/conceptB.ts) | ambos | — | — | **pendiente B** | — | — |
| `ROB-B.bezel` | Marco de la pantalla frontal | [src/scene/robot/concepts/conceptB.ts:43](../../../src/scene/robot/concepts/conceptB.ts) | ambos | — | — | **pendiente B** | — | — |
| `ROB-B.frontScreen` | Pantalla frontal | [src/scene/robot/concepts/conceptB.ts:44](../../../src/scene/robot/concepts/conceptB.ts) | ambos | — | — | **pendiente B** | — | — |
| `ROB-B.helpGrip` | Asidero «Pedir ayuda» (luminoso) | [src/scene/robot/concepts/conceptB.ts:45](../../../src/scene/robot/concepts/conceptB.ts) | ambos | — | — | **pendiente B** | — | — |
| `ROB-B.helpLabel` | Rótulo impreso «Pedir ayuda» / «Pide ayuda hablando» | [src/scene/robot/concepts/conceptB.ts:47](../../../src/scene/robot/concepts/conceptB.ts) | ambos | — | — | **pendiente B** | — | — |
| `ROB-B.rearDisplay` | Pantalla trasera | [src/scene/robot/concepts/conceptB.ts:51](../../../src/scene/robot/concepts/conceptB.ts) | ambos | — | — | **pendiente B** | — | — |
| `ROB-B.pole` | Mástil del banderín | [src/scene/robot/concepts/conceptB.ts:53](../../../src/scene/robot/concepts/conceptB.ts) | ambos | — | — | **pendiente B** | — | — |
| `ROB-B.flagBack` | Banderín · cara trasera | [src/scene/robot/concepts/conceptB.ts:66](../../../src/scene/robot/concepts/conceptB.ts) | ambos | — | — | **pendiente B** | — | — |
| `ROB-B.flagFront` | Banderín · cara delantera | [src/scene/robot/concepts/conceptB.ts:67](../../../src/scene/robot/concepts/conceptB.ts) | ambos | — | — | **pendiente B** | — | — |
| `ROB-B.arrivalArc` | Arco luminoso en el suelo (espera / llegada) | [src/scene/robot/concepts/conceptB.ts:70](../../../src/scene/robot/concepts/conceptB.ts) | ambos | — | — | **pendiente B** | — | — |
| `ROB-B.panel` | Grupo del panel frontal (marco + pantalla), sin rotación | [src/scene/robot/concepts/conceptB.ts:42](../../../src/scene/robot/concepts/conceptB.ts) | ambos | — | — | **pendiente B** | — | — |
| `ROB-B.flag` | Grupo del banderín (visible según estado) | [src/scene/robot/concepts/conceptB.ts:64](../../../src/scene/robot/concepts/conceptB.ts) | ambos | — | — | **pendiente B** | — | — |
| `ROB-B.pose` | Colocación del robot en la escena (posición y rumbo) | [src/scene/Actors.tsx:10](../../../src/scene/Actors.tsx) | ambos | — | — | **pendiente B** | — | — |
| `ROB-B.estado.idle` | Aspecto visual en el estado «idle» (anillo, asidero, banderín, arco, pantallas) | [src/scene/robot/concepts/conceptB.ts:83](../../../src/scene/robot/concepts/conceptB.ts) | ambos | — | — | **pendiente B** | — | — |
| `ROB-B.estado.help` | Aspecto visual en el estado «help» (anillo, asidero, banderín, arco, pantallas) | [src/scene/robot/concepts/conceptB.ts:83](../../../src/scene/robot/concepts/conceptB.ts) | ambos | — | — | **pendiente B** | — | — |
| `ROB-B.estado.guiding` | Aspecto visual en el estado «guiding» (anillo, asidero, banderín, arco, pantallas) | [src/scene/robot/concepts/conceptB.ts:83](../../../src/scene/robot/concepts/conceptB.ts) | ambos | — | — | **pendiente B** | — | — |
| `ROB-B.estado.paused` | Aspecto visual en el estado «paused» (anillo, asidero, banderín, arco, pantallas) | [src/scene/robot/concepts/conceptB.ts:83](../../../src/scene/robot/concepts/conceptB.ts) | ambos | — | — | **pendiente B** | — | — |
| `ROB-B.estado.follow_wait` | Aspecto visual en el estado «follow_wait» (anillo, asidero, banderín, arco, pantallas) | [src/scene/robot/concepts/conceptB.ts:83](../../../src/scene/robot/concepts/conceptB.ts) | ambos | — | — | **pendiente B** | — | — |
| `ROB-B.estado.blocked` | Aspecto visual en el estado «blocked» (anillo, asidero, banderín, arco, pantallas) | [src/scene/robot/concepts/conceptB.ts:83](../../../src/scene/robot/concepts/conceptB.ts) | ambos | — | — | **pendiente B** | — | — |
| `ROB-B.estado.waiting` | Aspecto visual en el estado «waiting» (anillo, asidero, banderín, arco, pantallas) | [src/scene/robot/concepts/conceptB.ts:83](../../../src/scene/robot/concepts/conceptB.ts) | ambos | — | — | **pendiente B** | — | — |
| `ROB-B.estado.arrived` | Aspecto visual en el estado «arrived» (anillo, asidero, banderín, arco, pantallas) | [src/scene/robot/concepts/conceptB.ts:83](../../../src/scene/robot/concepts/conceptB.ts) | ambos | — | — | **pendiente B** | — | — |
| `ROB-B.estado.c09-oral` | Variante C09: rótulo «Pide ayuda hablando», pantalla sin botón | [src/scene/robot/concepts/conceptB.ts:86](../../../src/scene/robot/concepts/conceptB.ts) | ambos | — | — | **pendiente B** | — | — |
| `ROB-B.texturas` | Texturas canvas de pantallas, rótulo y banderín | [src/scene/robot/concepts/common.ts:29](../../../src/scene/robot/concepts/common.ts) | ambos | — | — | **pendiente B** | — | — |
| `PAX.avatar` | Avatar del pasajero (cápsula, cabeza, nariz) en vistas de observación e investigador | [src/scene/Actors.tsx:22](../../../src/scene/Actors.tsx) | ambos | — | — | **pendiente B** | — | — |
| `T4.BAND-1` | blocked: Banda de huecos (sur) | [floorplans/t4-p2-checkin.svg:52](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `T4.BAND-2` | blocked: Banda de huecos (sur) | [floorplans/t4-p2-checkin.svg:53](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `T4.BAND-3` | blocked: Banda de huecos (sur) | [floorplans/t4-p2-checkin.svg:54](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `T4.BAND-4` | blocked: Banda de huecos (sur) | [floorplans/t4-p2-checkin.svg:55](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `T4.BAND-5` | blocked: Banda de huecos (sur) | [floorplans/t4-p2-checkin.svg:56](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `T4.PY-1` | column: Pilar en Y (dibujado) | [floorplans/t4-p2-checkin.svg:29](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `T4.PY-2` | column: Pilar en Y (dibujado) | [floorplans/t4-p2-checkin.svg:30](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `T4.PY-3` | column: Pilar en Y (dibujado) | [floorplans/t4-p2-checkin.svg:31](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `T4.PY-4` | column: Pilar en Y (dibujado) | [floorplans/t4-p2-checkin.svg:32](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `T4.PY-5` | column: Pilar en Y (dibujado) | [floorplans/t4-p2-checkin.svg:33](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `T4.CK-A` | counter: Mostrador A | [floorplans/t4-p2-checkin.svg:42](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `T4.CK-B` | counter: Mostrador B | [floorplans/t4-p2-checkin.svg:43](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `T4.CK-C` | counter: Mostrador C | [floorplans/t4-p2-checkin.svg:44](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `T4.SECTOR` | footprint: Vestíbulo de facturación (R2–R5) y paso de acceso AC-2 | [floorplans/t4-p2-checkin.svg:14](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `T4.S-1` | glass: Muro sur del vestíbulo | [floorplans/t4-p2-checkin.svg:22](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `T4.S-2` | glass: Muro sur del vestíbulo | [floorplans/t4-p2-checkin.svg:23](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `T4.S-3` | glass: Muro sur del vestíbulo | [floorplans/t4-p2-checkin.svg:24](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `T4.S-4` | glass: Muro sur del vestíbulo | [floorplans/t4-p2-checkin.svg:25](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `T4.S-5` | glass: Muro sur del vestíbulo | [floorplans/t4-p2-checkin.svg:26](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `T4.I1` | island: Isla 1 | [floorplans/t4-p2-checkin.svg:36](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `T4.I2` | island: Isla 2 | [floorplans/t4-p2-checkin.svg:37](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `T4.I3` | island: Isla 3 | [floorplans/t4-p2-checkin.svg:38](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `T4.I4` | island: Isla 4 | [floorplans/t4-p2-checkin.svg:39](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `T4.POI-INFO-1` | poi: Punto de información (hito aproximado, según T-02) | [floorplans/t4-p2-checkin.svg:59](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `T4.POI-SECURITY-1` | poi: Control de seguridad (referencia central al fondo) | [floorplans/t4-p2-checkin.svg:60](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `T4.START-1` | start: Inicio (boca del acceso AC-2) | [floorplans/t4-p2-checkin.svg:63](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `T4.WZ-CK-A` | waitZone: WZ-CK-A | [floorplans/t4-p2-checkin.svg:47](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `T4.WZ-CK-B` | waitZone: WZ-CK-B | [floorplans/t4-p2-checkin.svg:48](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `T4.WZ-CK-C` | waitZone: WZ-CK-C | [floorplans/t4-p2-checkin.svg:49](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `T4.W-EAST` | wall: Corte de la sección (eje del pasillo R5/R6, centro del vestíbulo) | [floorplans/t4-p2-checkin.svg:19](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `T4.W-NORTH` | wall: Muro norte (huecos hacia el control de seguridad) | [floorplans/t4-p2-checkin.svg:17](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `T4.W-WEST` | wall: Corte de la sección (eje del pasillo R1/R2) | [floorplans/t4-p2-checkin.svg:18](../../../floorplans/t4-p2-checkin.svg) | ambos | — | — | **pendiente C** | — | — |
| `CK.desks.R2-west` | Frente de 20 mostradores, pórtico y tira de números (isla R2-west) | [src/scene/Checkin.tsx:15](../../../src/scene/Checkin.tsx) | facturacion | — | — | **pendiente C** | — | — |
| `CK.desks.R2-east` | Frente de 20 mostradores, pórtico y tira de números (isla R2-east) | [src/scene/Checkin.tsx:15](../../../src/scene/Checkin.tsx) | facturacion | — | — | **pendiente C** | — | — |
| `CK.desks.R3-west` | Frente de 20 mostradores, pórtico y tira de números (isla R3-west) | [src/scene/Checkin.tsx:15](../../../src/scene/Checkin.tsx) | facturacion | — | — | **pendiente C** | — | — |
| `CK.desks.R3-east` | Frente de 20 mostradores, pórtico y tira de números (isla R3-east) | [src/scene/Checkin.tsx:15](../../../src/scene/Checkin.tsx) | facturacion | — | — | **pendiente C** | — | — |
| `CK.desks.R4-west` | Frente de 20 mostradores, pórtico y tira de números (isla R4-west) | [src/scene/Checkin.tsx:15](../../../src/scene/Checkin.tsx) | facturacion | — | — | **pendiente C** | — | — |
| `CK.desks.R4-east` | Frente de 20 mostradores, pórtico y tira de números (isla R4-east) | [src/scene/Checkin.tsx:15](../../../src/scene/Checkin.tsx) | facturacion | — | — | **pendiente C** | — | — |
| `CK.desks.R5-west` | Frente de 20 mostradores, pórtico y tira de números (isla R5-west) | [src/scene/Checkin.tsx:15](../../../src/scene/Checkin.tsx) | facturacion | — | — | **pendiente C** | — | — |
| `CK.desks.R5-east` | Frente de 20 mostradores, pórtico y tira de números (isla R5-east) | [src/scene/Checkin.tsx:15](../../../src/scene/Checkin.tsx) | facturacion | — | — | **pendiente C** | — | — |
| `CK.block.CK-A` | Rótulo elevado y cintas del bloque 796–799 | [src/scene/Checkin.tsx:52](../../../src/scene/Checkin.tsx) | facturacion | — | — | **pendiente C** | — | — |
| `CK.block.CK-B` | Rótulo elevado y cintas del bloque 840–843 | [src/scene/Checkin.tsx:52](../../../src/scene/Checkin.tsx) | facturacion | — | — | **pendiente C** | — | — |
| `CK.board` | Panel de salidas / facturación (FIDS) en la boca de AC-2 | [src/scene/Checkin.tsx:79](../../../src/scene/Checkin.tsx) | facturacion | — | — | **pendiente C** | — | — |
| `CK.kiosks` | Quioscos de autofacturación (3) | [src/scene/Terminal.tsx:243](../../../src/scene/Terminal.tsx) | facturacion | — | — | **pendiente C** | — | — |
| `T4.scene.floor` | Suelo de losas (textura) | [src/scene/Terminal.tsx:31](../../../src/scene/Terminal.tsx) | ambos | — | — | **pendiente C** | — | — |
| `T4.scene.roof` | Cubierta ondulada de bambú (13 ± 1,4 m, periodo 18 m) | [src/scene/Terminal.tsx:47](../../../src/scene/Terminal.tsx) | ambos | — | — | **pendiente C** | — | — |
| `T4.scene.skylights` | Lucernarios en las crestas de la cubierta | [src/scene/Terminal.tsx:58](../../../src/scene/Terminal.tsx) | ambos | — | — | **pendiente C** | — | — |
| `T4.scene.ribs` | Costillas de acero bajo la cubierta | [src/scene/Terminal.tsx:63](../../../src/scene/Terminal.tsx) | ambos | — | — | **pendiente C** | — | — |
| `T4.scene.lightStrips` | Bandas de luz bajo la cubierta | [src/scene/Terminal.tsx:41](../../../src/scene/Terminal.tsx) | ambos | — | — | **pendiente C** | — | — |
| `T4.scene.column` | Árbol en Y (zócalo, fuste, nudo y cuatro brazos) en cada pilar | [src/scene/Terminal.tsx:87](../../../src/scene/Terminal.tsx) | ambos | — | — | **pendiente C** | — | — |
| `T4.scene.island` | Isla de facturación (cuerpo, remate, espina central, rótulos de cabecera) | [src/scene/Terminal.tsx:111](../../../src/scene/Terminal.tsx) | ambos | — | — | **pendiente C** | — | — |
| `T4.scene.counterMarker` | Marcador de mostrador A/B/C (panel azul, poste y rótulo) | [src/scene/Terminal.tsx:127](../../../src/scene/Terminal.tsx) | ab | — | — | **pendiente C** | — | — |
| `T4.scene.waitZoneMark` | Marca de zona de espera en el suelo (anillo y rótulo) | [src/scene/Terminal.tsx:142](../../../src/scene/Terminal.tsx) | ambos | — | — | **pendiente C** | — | — |
| `T4.scene.band` | Banda de huecos: suelo oscuro y barandilla de vidrio | [src/scene/Terminal.tsx:153](../../../src/scene/Terminal.tsx) | ambos | — | — | **pendiente C** | — | — |
| `T4.scene.glass` | Fachada acristalada con montantes (altura = cubierta − 1 m) | [src/scene/Terminal.tsx:197](../../../src/scene/Terminal.tsx) | ambos | — | — | **pendiente C** | — | — |
| `T4.scene.wall` | Tabique translúcido de corte de la sección / muro norte | [src/scene/Terminal.tsx:212](../../../src/scene/Terminal.tsx) | ambos | — | — | **pendiente C** | — | — |
| `T4.scene.poiInfo` | Punto de información (mostrador cilíndrico y rótulo «i») | [src/scene/Terminal.tsx:227](../../../src/scene/Terminal.tsx) | ambos | — | — | **pendiente C** | — | — |
| `T4.scene.securitySign` | Rótulo colgado «Control de seguridad» | [src/scene/Terminal.tsx:229](../../../src/scene/Terminal.tsx) | ambos | — | — | **pendiente C** | — | — |
| `T4.scene.fallbackSign` | Rótulo «Facturación · Check-in · Mostradores A · B · C» | [src/scene/Terminal.tsx:282](../../../src/scene/Terminal.tsx) | ab | — | — | **pendiente C** | — | — |
| `T4.scene.lights` | Iluminación: hemisférica, tres direccionales y ambiental (sin sombras) | [src/scene/Terminal.tsx:261](../../../src/scene/Terminal.tsx) | ambos | — | — | **pendiente C** | — | — |
| `UI.kiosk` | Panel HTML de la pantalla del robot (lo pulsable) | [src/apps/passenger/PassengerApp.tsx:131](../../../src/apps/passenger/PassengerApp.tsx) | ambos | — | — | **pendiente D** | — | — |
| `UI.taskCard` | Tarjeta de tarea / tarjeta de embarque (diálogo modal) | [src/apps/passenger/PassengerApp.tsx:233](../../../src/apps/passenger/PassengerApp.tsx) | ambos | — | — | **pendiente D** | — | — |
| `UI.disclaimer` | Franja «Prototipo académico · escenario hipotético…» | [src/apps/passenger/PassengerApp.tsx:428](../../../src/apps/passenger/PassengerApp.tsx) | ambos | — | — | **pendiente D** | — | — |
| `UI.controls` | Ayuda de controles, «Observar al robot», atajos de una tecla | [src/apps/passenger/PassengerApp.tsx:433](../../../src/apps/passenger/PassengerApp.tsx) | ambos | — | — | **pendiente D** | — | — |
| `UI.researcher` | Vista del investigador (isométrica, mapa 2D, estado, eventos, exportación) | [src/apps/researcher/ResearcherApp.tsx:55](../../../src/apps/researcher/ResearcherApp.tsx) | ambos | — | — | **pendiente D** | — | — |
| `UI.operator` | Vista del operador C09 (Mago de Oz) | [src/apps/operator/OperatorApp.tsx:24](../../../src/apps/operator/OperatorApp.tsx) | ambos | — | — | **pendiente D** | — | — |
| `UI.replay` | Reproductor de sesiones | [src/apps/replay/ReplayApp.tsx:35](../../../src/apps/replay/ReplayApp.tsx) | ambos | — | — | **pendiente D** | — | — |
| `UI.inspect` | Modo de inspección del catálogo de estados | [src/apps/inspect/InspectApp.tsx:88](../../../src/apps/inspect/InspectApp.tsx) | ambos | — | — | **pendiente D** | — | — |
