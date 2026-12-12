# ARCHITECTURE — Arquitectura del simulador

**Versión 1.1 · 2026-12-12 · describe la versión efectiva `7976663`** (etiqueta `final-2026-12-11`).

> **Correcciones de la v1.1 (D6).** Una revisión independiente de la fase D encontró errores en la v1.0, que se corrigen aquí:
> - la inspección sí ejecuta pasos de simulación;
> - tras un bloqueo, el robot sí reanuda solo;
> - el frenado de llegada es de 0,5 m/s² (1,0 m/s² es solo el tope);
> - el Web Lock hace 9 intentos;
> - la reproducción acepta cualquier versión del esquema;
> - el operador no exporta;
> - las vistas C01, C09 y C10 son de los bloques 8–10, no exclusivas de `7976663`;
> - faltaban dos transiciones en ARQ-OBS-1.
>
> El detalle está en la matriz D6 de `docs/phases/DOCS_PHASE_D_REPORT.md`; la v1.0 queda en el historial de Git (`8b4ef35`).

Este documento sustituye a la propuesta v0.1 de la Fase 0. Esa propuesta se conserva sin cambios en [technical/history/ARCHITECTURE_v0.1.md](technical/history/ARCHITECTURE_v0.1.md).

Todo lo que aparece aquí se ha comprobado contra el código con `tools/docs/diagrams/verify-architecture.ts` (§17). Los trece diagramas son Mermaid, que GitHub dibuja directamente; cada uno tiene además su SVG en [technical/diagrams/architecture/](technical/diagrams/architecture/).

> **Alcance.** Este documento cubre la arquitectura de software del prototipo. No describe el robot real de Incheon ([ROBOT_SPECIFICATION.md](../ROBOT_SPECIFICATION.md)) ni la terminal T4 ([technical/t4/](technical/t4/README.md)). El robot del simulador no tiene sensores, ruedas, motores ni reconocimiento de voz: su percepción es un oráculo de distancias exactas entre centros del plano.

## 1. Cambios respecto a la propuesta v0.1

| Propuesta v0.1 (Fase 0) | Implementación efectiva en `7976663` |
|---|---|
| Capas `apps` · `scene` · `state` · `sim` · `data` | Se mantienen. Dos matices: `scene` importa una utilidad de `apps` (§3) y no hay ESLint que imponga las reglas de dependencia; las comprueba el verificador (§17) |
| Almacenes `sessionStore`, `simStore`, `uiStore`, `experimentStore` | Hay un solo almacén, `useMissionUi`, con la última instantánea, los eventos recientes y la cámara. La simulación no vive en él: vive en la pestaña del pasajero |
| `sim/clock` con `SimClock` pausable y con semilla | No existe. El paso fijo de 0,05 s lo marca `makeStepper()` en la vista del pasajero. La simulación no usa aleatoriedad (`meta.seed` vale siempre 0) y no se puede pausar |
| `sim/robot/robotFsm.ts` y `locomotion` | La máquina de estados está dentro de `MissionSim`, con siete estados (§6). La cinemática está en `RobotController` (§9) |
| Estados `approach`, `patrol`, `return`, `error` | No existen. Los estados reales se describen en §6 |
| `sim/dialogue`, `data/dialogues`, `i18n` en español e inglés | No existen. Los textos del panel, solo en español, están en `src/apps/shared/kioskCopy.ts`. En C09 hay un guion cerrado (`src/data/wizard/c09.script.json`) |
| `control-room` (sala de control) | No existe; está pospuesta ([TRACEABILITY.md §3](TRACEABILITY.md#3-funciones-previstas-en-fase-0-que-el-maestro-pospone)) |
| Eventos `sim.*`, `participant.*` y `researcher.*` con campo `source` | Los actores son `participant`, `robot`, `moderator`, `operator` y `system`, y el tipo empieza por el actor. No existe el espacio `sim.*`. En los CSV, las poses llevan `origin = sim` (§11) |
| `RobotParams` con `socialDistance` y `screenHeight` | No existen como parámetros: los parámetros reales están en `DEFAULT_MISSION_PARAMS` (§9) |
| Velocidad ×1/×2 y pausa desde la vista del investigador | La velocidad solo se elige en la URL (`?speed=`, de 1 a 16). Una sesión que no va a ×1 se registra como `demo`. No hay pausa |

## 2. Arquitectura general

La aplicación se compila con `vite build` a archivos estáticos y no tiene servidor. Cada vista se abre en su propia pestaña, y [src/main.tsx:12](../src/main.tsx#L12) elige cuál mostrar según el parámetro `?view=`.

Solo la pestaña del pasajero ejecuta la misión. Para que haya una única pestaña de pasajero, el acceso se controla con un Web Lock. Las demás vistas reciben el estado por un `BroadcastChannel` local, sin red. Hay dos vistas que no forman parte de ninguna sesión:
- la inspección, que construye cada estado del catálogo ejecutando la misión real (sus acciones públicas y pasos de 0,05 s con [`step`](../src/apps/inspect/stateCatalogue.ts#L32), en `stateCatalogue.ts`). La vista no hace avanzar el tiempo después, no usa el canal y no es una sesión;
- la reproducción, que lee un archivo exportado.

<!-- ARQ-01 -->
```mermaid
%% ARQ-01 · Arquitectura general · versión efectiva 7976663 (final-2026-12-11). Derivado de src/main.tsx y de las vistas en src/apps.
flowchart TB
  subgraph NAV["Navegador · archivos estáticos de vite build · sin servidor, sin red y sin almacenamiento (R11)"]
    direction TB
    URL["src/main.tsx · elige la vista por ?view="]
    subgraph VIS["Vistas (cada una en su pestaña)"]
      direction LR
      PAS["Pasajero (sin ?view)<br/>PassengerGate → PassengerApp<br/>única dueña de la simulación"]
      INV["?view=researcher<br/>ResearcherApp"]
      OPE["?view=operator<br/>OperatorApp · C09"]
      REP["?view=replay<br/>ReplayApp · C10"]
      INS["?view=inspect<br/>InspectApp · C01"]
      CON["?view=robot-concepts<br/>RobotConceptsApp · D-024"]
    end
    URL --> PAS & INV & OPE & REP & INS & CON
    BC[("BroadcastChannel<br/>airport-hri-lab/v2")]
    LOCK[("Web Lock<br/>airport-hri-lab/passenger-session")]
    PAS -->|"una sola pestaña de pasajero"| LOCK
    PAS <-->|"publica el estado, aplica órdenes"| BC
    INV <-->|"observa, ordena, exporta"| BC
    OPE <-->|"órdenes C09"| BC
  end
  DATA["src/data · JSON validados con zod<br/>plano · escenarios A/B y facturación · facturación · guion C09"]
  SIM["src/sim · TypeScript puro<br/>MissionSim · RobotController · PassengerController<br/>buildGrid() · findPath() · EventLog · SessionReplay"]
  SCN["src/scene · Three.js + React Three Fiber<br/>Terminal · CheckinFurniture · RobotActor · PassengerAvatar"]
  FIL["Archivos que descarga el investigador<br/>JSON de sesión · CSV"]
  DATA --> SIM
  PAS -->|"step() · acciones del panel"| SIM
  INS -->|"recetas del catálogo: acciones y step()"| SIM
  REP -->|"at(t)"| SIM
  VIS -->|"todas las vistas salvo OperatorApp"| SCN
  INV --> FIL
  FIL -->|"carga local"| REP
```

[SVG](technical/diagrams/architecture/ARQ-01-general.svg)

| Vista | Componente | Ejecuta `MissionSim` | Usa el canal | Casos |
|---|---|---|---|---|
| Pasajero (sin `?view`) | [`PassengerGate`](../src/apps/passenger/PassengerApp.tsx#L279) → `PassengerApp` | sí, es la dueña de la sesión | emite el estado y aplica las órdenes | C02, C06, C07 |
| `?view=researcher` | [`ResearcherApp`](../src/apps/researcher/ResearcherApp.tsx#L55) | no | recibe el estado, envía órdenes y exporta | C04, C05, C06 |
| `?view=operator` | [`OperatorApp`](../src/apps/operator/OperatorApp.tsx#L24) | no | envía órdenes C09 | C09 |
| `?view=replay` | [`ReplayApp`](../src/apps/replay/ReplayApp.tsx#L35) | no (usa `SessionReplay`) | no | C10 |
| `?view=inspect` | [`InspectApp`](../src/apps/inspect/InspectApp.tsx#L88) | sí, solo para construir cada estado | no | C01, C03 |
| `?view=robot-concepts` | `RobotConceptsApp` | no | no | propuestas de robot (D-024) |

## 3. Capas y dependencias

Las cifras de las aristas son sentencias `import` reales entre carpetas de `src/` (`valor` = importa código, `tipo` = `import type`). El verificador las recalcula en cada ejecución.

<!-- ARQ-02 -->
```mermaid
%% ARQ-02 · Capas y dependencias reales entre carpetas de src/ (sentencias import de 7976663; «tipo» = import type).
%% Las aristas internas de cada capa no se dibujan. La verificación recalcula estas cifras con tools/docs/diagrams/verify-architecture.ts.
%% ext X_react = react
%% ext X_dom = react-dom
%% ext X_three = three
%% ext X_fiber = @react-three/fiber
%% ext X_drei = @react-three/drei
%% ext X_zustand = zustand
%% ext X_zod = zod
flowchart TB
  main["main.tsx<br/>encaminado por ?view="]
  apps["src/apps<br/>passenger · researcher · operator · replay · inspect · concepts · shared"]
  scene["src/scene<br/>Terminal · Checkin · Actors · StaticBatch · robot/concepts"]
  state["src/state<br/>missionStore (useMissionUi)"]
  data["src/data<br/>mission.ts + JSON"]
  sim["src/sim<br/>mission · robot · passenger · nav · world · events · export · replay · wizard · build"]
  main -->|"6 valor · 0 tipo"| apps
  apps -->|"17 valor · 1 tipo"| scene
  apps -->|"3 valor · 0 tipo"| state
  apps -->|"6 valor · 0 tipo"| data
  apps -->|"9 valor · 18 tipo"| sim
  scene -->|"2 valor · 5 tipo"| sim
  scene -->|"1 valor · 0 tipo"| apps
  state -->|"0 valor · 2 tipo"| sim
  data -->|"4 valor · 0 tipo"| sim
  X_react(["react"])
  X_dom(["react-dom"])
  X_three(["three"])
  X_fiber(["@react-three/fiber"])
  X_drei(["@react-three/drei"])
  X_zustand(["zustand"])
  X_zod(["zod"])
  main -.->|"1"| X_react
  main -.->|"1"| X_dom
  apps -.->|"6"| X_react
  apps -.->|"5"| X_fiber
  apps -.->|"3"| X_drei
  apps -.->|"1"| X_three
  scene -.->|"5"| X_react
  scene -.->|"2"| X_fiber
  scene -.->|"14"| X_three
  state -.->|"1"| X_zustand
  sim -.->|"4"| X_zod
```

[SVG](technical/diagrams/architecture/ARQ-02-layers.svg)

- **`src/sim` es TypeScript puro.** Solo depende de `zod`: no importa React, Three.js ni ninguna otra capa. Por eso las pruebas unitarias y las herramientas de documentación lo ejecutan en Node.
- **`src/state` solo importa tipos de `sim`.** El almacén guarda instantáneas; no conoce la simulación.
- **`src/data` valida los JSON con los esquemas de `sim`** al cargarlos ([`PLAN`](../src/data/mission.ts#L12)).
- **Inversión documentada.** `src/scene/Actors.tsx` importa [`lookKey`](../src/scene/Actors.tsx#L6) y el tipo `RobotLook` de `src/apps/shared/robotLook.ts`. Es la única dependencia de `scene` hacia `apps`. Se describe tal cual, sin corregirla, porque `src/` está congelado.

## 4. Flujo de información

<!-- ARQ-03 -->
```mermaid
%% ARQ-03 · Flujo de información en una sesión (7976663). Derivado de src/data/mission.ts, src/apps/passenger/PassengerApp.tsx y src/apps/researcher/ResearcherApp.tsx.
flowchart TB
  J["src/data/**/*.json"] -->|"zod parse()"| D["src/data/mission.ts<br/>PLAN · CHECKIN · SCENARIOS · C09_SCRIPT"]
  D --> MS["MissionSim (pestaña del pasajero)<br/>buildGrid() ×2 · resolveDestinations() · configIdentity()"]
  KB["Teclado: W/S, A/D, Q/E, flechas"] -->|"setPassengerInput()"| MS
  BT["Botones del panel"] -->|"runKioskAction()"| MS
  CLK["makeStepper()<br/>acumulador de tiempo real × velocidad<br/>useFrame y temporizador de 100 ms"] -->|"step(0,05 s)"| MS
  MS -->|"snapshot() cada 100 ms como mínimo"| ST["useMissionUi (zustand)"]
  ST --> UI["React: Kiosk · TaskCard · FidsPanel"]
  ST -->|"robotLookFor()"| R3F["R3F: RobotActor · PassengerAvatar · CameraRig"]
  MS -->|"posición y rumbo leídos en cada fotograma"| R3F
  MS -->|"«snapshot» · «events» en lotes de 100 ms"| BC[("BroadcastChannel")]
  BC --> RV["ResearcherApp"]
  BC --> OV["OperatorApp · C09"]
  RV -->|"«command»"| BC
  OV -->|"«wizard»"| BC
  BC -->|"applyCommand() · applyWizardCommand()"| MS
  MS -->|"exportSession()"| EX["ExportedSession"]
  EX -->|"«export» · «bye»"| RV
  RV -->|"downloadJson() · sessionCsvFiles()"| F["JSON · CSV"]
  F -->|"SessionReplay.at(t)"| RP["ReplayApp"]
```

[SVG](technical/diagrams/architecture/ARQ-03-information-flow.svg)

**Modelo de tiempo** ([`TIME_MODEL`](../src/sim/mission/mission.ts#L99)). La simulación avanza en pasos fijos de [`DT`](../src/apps/passenger/PassengerApp.tsx#L23) = 0,05 s.

[`makeStepper()`](../src/apps/passenger/PassengerApp.tsx#L70) acumula el tiempo real multiplicado por la velocidad y lo convierte en pasos. Se llama desde cada fotograma y, como respaldo, desde un temporizador de 100 ms, porque el navegador detiene `requestAnimationFrame` en las pestañas ocultas. Así, el tiempo simulado sigue al real:
- un hueco de más de 1,5 s se registra como `system.time_gap`;
- de un hueco de más de 600 s solo se simulan 600 s, y el resto se marca como recortado.

Cada evento lleva tres relojes:
- `t_elapsed`: reloj de la simulación;
- `t_real`: tiempo real monótono desde que empezó la sesión;
- `t_wall`: hora del sistema, solo informativa.

[`publish()`](../src/apps/passenger/PassengerApp.tsx#L325) envía una instantánea como mucho cada 100 ms, salvo que se fuerce tras una acción. La escena 3D no espera a las instantáneas: lee la pose del robot y del pasajero en cada fotograma.

## 5. Comunicación entre ventanas

<!-- ARQ-04 -->
```mermaid
%% ARQ-04 · Comunicación entre ventanas (7976663). Derivado de src/apps/shared/channel.ts, src/apps/shared/session.ts y de las vistas.
%% Entre «» van los nueve tipos de mensaje de ChannelMsg. No hay red: BroadcastChannel solo une pestañas del mismo origen y perfil.
sequenceDiagram
  autonumber
  participant P as Pasajero · PassengerApp
  participant L as Web Lock
  participant C as BroadcastChannel airport-hri-lab/v2
  participant I as Investigador · ResearcherApp
  participant O as Operador · OperatorApp
  P->>L: navigator.locks.request(passenger-session, ifAvailable)
  alt cerrojo concedido
    L-->>P: crea MissionSim con un sessionId nuevo
  else ocupado tras 9 intentos (8 reintentos cada 250 ms)
    L-->>P: BusyNotice · esta pestaña ni simula ni emite
  end
  P->>C: «events» con todo el registro y «snapshot»
  I->>C: «hello» (también OperatorApp al abrirse)
  C->>P: «hello»
  P->>C: «events» con todo el registro y «snapshot»
  loop mientras la sesión vive
    P->>C: «snapshot» (sessionId, snap, sentAt) cada 100 ms como mínimo
    P->>C: «events» en lotes de 100 ms
  end
  Note over C,O: bindingReducer() vincula cada vista a UNA sesión<br/>y cambia si esta envía «bye» o calla más de STALE_MS = 3000 ms
  I->>C: «command» (cmd help, abandon, reset o export · sessionId · attempt)
  C->>P: «command»
  P->>P: applyCommand() comprueba sesión e intento
  P->>C: «command_result» (applied o rejected con reason)
  opt cmd export
    P->>C: «export» con exportSession()
    C->>I: «export» → descarga JSON o un CSV
  end
  O->>C: «wizard» (op, sessionId, attempt, turn, commandId)
  C->>P: «wizard» (solo una sesión C09 lo atiende)
  P->>P: applyWizardCommand() comprueba sesión, id repetido, intento y turno
  P->>C: «wizard_result» (applied o rejected con reason)
  P->>C: «bye» en pagehide (cierre o recarga) con exportSession()
  C->>I: «bye» → la sesión queda archivada y descargable
```

[SVG](technical/diagrams/architecture/ARQ-04-windows.svg)

Los mensajes están definidos en [`ChannelMsg`](../src/apps/shared/channel.ts#L6) y viajan por el canal [`CHANNEL_NAME`](../src/apps/shared/channel.ts#L18). La pestaña del pasajero se protege con el cerrojo [`PASSENGER_LOCK`](../src/apps/shared/channel.ts#L19).

| Mensaje | Lo envía | Lo atiende | Contenido |
|---|---|---|---|
| `hello` | investigador, operador | pasajero | pide el registro completo y una instantánea |
| `snapshot` | pasajero | investigador, operador | `sessionId`, `Snapshot`, `sentAt` |
| `events` | pasajero | investigador, operador | lote de eventos (sin duplicados por `seq`) |
| `bye` | pasajero, al cerrar o recargar | investigador, operador | `ExportedSession` completa |
| `command` | investigador | pasajero, [`applyCommand()`](../src/apps/shared/session.ts#L32) | `help`, `abandon`, `reset` o `export`, con sesión e intento |
| `command_result` | pasajero | investigador | `applied` o `rejected` con el motivo |
| `export` | pasajero | investigador | `ExportedSession` |
| `wizard` | operador | pasajero, [`applyWizardCommand()`](../src/apps/shared/session.ts#L51) | operación C09, con sesión, intento, turno e identificador de orden |
| `wizard_result` | pasajero | operador | `applied` o `rejected` con el motivo |

Cada vista de control se vincula a una sola sesión mediante [`bindingReducer()`](../src/apps/shared/session.ts#L15). La vista cambia de sesión cuando la vinculada envía `bye` o lleva callada más de [`STALE_MS`](../src/apps/shared/session.ts#L10) (3000 ms). Una orden solo se aplica a su sesión y al intento que se veía al pulsarla. Las órdenes rechazadas se registran como datos del moderador o del operador, nunca como datos del participante.

## 6. Máquina de estados del robot

Los estados están en [`ROBOT_STATES`](../src/sim/mission/mission.ts#L31). Las aristas se han **observado ejecutando la misión real**, pulsando solo los botones que ofrece el panel (§17), y coinciden con las del diagrama.

**Tipos de transición** (columna «Tipo» de las tablas):
- **interfaz:** la produce una acción disponible en la aplicación: un botón del panel o de la tarjeta de tarea, una orden del moderador desde la vista del investigador o una orden del operador C09;
- **automática:** la hace el motor por sí mismo dentro de `step()`, sin que nadie actúe;
- **solo API:** la acepta `MissionSim` si se le llama directamente, pero ninguna vista la ofrece (ARQ-OBS-1, §7).

<!-- ARQ-05 -->
```mermaid
%% ARQ-05 · Máquina de estados del robot (MissionSim, ROBOT_STATES). Aristas observadas al ejecutar la misión real con los botones
%% del panel (tools/docs/diagrams/explore-mission.ts) y comprobadas contra este archivo por verify-architecture.ts.
%% «automática» = la hace el motor en step(), sin acción de nadie; el resto, una acción de la interfaz (panel, moderador u operador).
stateDiagram-v2
  direction TB
  [*] --> idle : MissionSim() · system.session_created
  idle --> interact : openDestinations() «Pedir ayuda» · C09 wizardRespond()
  interact --> guide : requestGuide() «Guíame» · robot.guide_started
  guide --> paused : stopRobot() «Detener»
  paused --> guide : resumeRobot() «Reanudar» · requestGuide() tras «Cambiar destino»
  guide --> waiting_passenger : automática · step() · robot.follow_lost
  waiting_passenger --> guide : resumeRobot() «Reanudar» · robot.follow_resumed · requestGuide() tras «Cambiar destino»
  guide --> blocked : automática · step() · robot.blocked
  blocked --> guide : automática · step() · robot.unblocked
  blocked --> paused : stopRobot() «Detener» · robot.unblocked
  guide --> arrived : automática · step() · robot.arrived
  arrived --> guide : requestGuide() tras «Elegir otro mostrador»
  note right of waiting_passenger : Solo con seguimiento adaptativo. «Reanudar» aparece tras robot.follow_recovered (3 m durante 1 s)
  note right of blocked : Solo con colisiones activadas. Se reanuda sola cuando el paso queda libre. Sin replanificación
  note left of idle : resetAttempt() devuelve cualquier estado a idle sin robot.state_changed
```

[SVG](technical/diagrams/architecture/ARQ-05-robot-fsm.svg)

| Transición | La produce | Tipo | Condición |
|---|---|---|---|
| `idle` → `interact` | [`openDestinations()`](../src/sim/mission/mission.ts#L242) | interfaz (en C09, solo API) | intento abierto y pasajero a 4 m o menos |
| `idle` → `interact` | [`wizardRespond()`](../src/sim/mission/mission.ts#L406) (C09) | interfaz (operador) | intento abierto, turno cerrado y clasificado, y ningún «Guíame» previo en el intento |
| `interact`, `paused`, `waiting_passenger`, `arrived` → `guide` | [`requestGuide()`](../src/sim/mission/mission.ts#L259) | interfaz | intento abierto, pasajero a 4 m o menos, pantalla `confirm` con un destino y ruta A* encontrada |
| `paused` → `guide` | [`resumeRobot()`](../src/sim/mission/mission.ts#L293) | interfaz | pausa manual |
| `waiting_passenger` → `guide` | `resumeRobot()` | interfaz | solo tras `robot.follow_recovered` |
| `guide`, `blocked` → `paused` | [`stopRobot()`](../src/sim/mission/mission.ts#L284) | interfaz | «Detener»; si estaba bloqueado registra `robot.unblocked` con motivo `manual_pause` |
| `guide` → `waiting_passenger` | [`updateFollowing()`](../src/sim/mission/mission.ts#L511) dentro de `step()` | automática | seguimiento adaptativo; separación mayor que 6 m durante 2 s |
| `guide` → `blocked` | [`updateCollisionAfterStep()`](../src/sim/mission/mission.ts#L545) dentro de `step()` | automática | colisiones activadas y desplazamiento rechazado por `canMove` |
| `blocked` → `guide` | `updateCollisionAfterStep()` dentro de `step()` | **automática** | el paso vuelve a quedar libre, con histéresis de 0,2 m: el robot **reanuda solo** (`robot.unblocked`, motivo `passenger_clear`) |
| `guide` → `arrived` | [`step()`](../src/sim/mission/mission.ts#L485) | automática | `RobotController` llega al último punto de la ruta (`robot.arrived`) |
| cualquiera → `idle` | [`resetAttempt()`](../src/sim/mission/mission.ts#L335) | interfaz (moderador) | reinicio, por asignación directa y sin `robot.state_changed` |

**Lo que no existe:**
- la salida automática de `arrived`;
- la reanudación automática tras una **espera por distancia**: tras `robot.follow_recovered` hay que pulsar «Reanudar». En cambio, tras un **bloqueo** el robot sí reanuda solo cuando el paso queda libre;
- la replanificación ante un bloqueo: el robot espera y sigue la misma ruta;
- los estados de patrulla, retorno o error.

Cerrar el intento no detiene al robot: si estaba guiando, sigue hasta llegar.

## 7. Panel del pasajero

Las pantallas están en [`KIOSK_SCREENS`](../src/sim/mission/mission.ts#L28). Lo que ve el participante lo decide [`kioskModel()`](../src/apps/shared/kioskModel.ts#L16), que aplica esta precedencia ([`success`](../src/apps/shared/kioskModel.ts#L28)):
1. intento cerrado con éxito;
2. intento no abierto (en espera);
3. pasajero a más de 4 m del robot (fuera de alcance);
4. la pantalla de la misión.

Los botones solo ejecutan [`runKioskAction()`](../src/apps/shared/kioskModel.ts#L70).

<!-- ARQ-06 -->
```mermaid
%% ARQ-06 · Pantallas del panel del pasajero (MissionSim, KIOSK_SCREENS) con los botones que muestra kioskModel.
%% Aristas observadas con los botones reales del panel y las órdenes del operador C09; comprobadas por verify-architecture.ts.
%% «automática» = la hace el motor en step(); route, screen_choice, clarification, information y redirect = tipo de respuesta C09.
stateDiagram-v2
  direction TB
  [*] --> welcome
  welcome --> choose : openDestinations() «Pedir ayuda»
  choose --> confirm : selectDestination()
  confirm --> choose : openDestinations() «Cambiar»
  confirm --> guiding : requestGuide() «Guíame»
  guiding --> paused : stopRobot() «Detener»
  paused --> guiding : resumeRobot() «Reanudar»
  paused --> choose : openDestinations() «Cambiar destino»
  guiding --> follow_wait : automática · step() · robot.follow_lost
  follow_wait --> guiding : resumeRobot() «Reanudar» · robot.follow_resumed
  follow_wait --> choose : openDestinations() «Cambiar destino»
  guiding --> arrived : automática · step() · robot.arrived
  arrived --> choose : openDestinations() «Elegir otro mostrador»
  welcome --> confirm : C09 wizardRespond() route
  welcome --> wizard_reply : C09 wizardRespond() clarification, information o redirect
  welcome --> choose : C09 wizardRespond() screen_choice
  choose --> confirm : C09 wizardRespond() route
  choose --> wizard_reply : C09 wizardRespond() clarification, information o redirect
  confirm --> choose : C09 wizardRespond() screen_choice
  confirm --> wizard_reply : C09 wizardRespond() clarification, information o redirect
  wizard_reply --> confirm : C09 wizardRespond() route
  wizard_reply --> choose : C09 wizardRespond() screen_choice
  note right of welcome : En C09 la bienvenida no tiene botón. resetAttempt() vuelve a welcome sin robot.screen_changed
  note right of guiding : Vista del panel (kioskModel) por precedencia success, standby, out_of_range (más de 4 m), pantalla
```

[SVG](technical/diagrams/architecture/ARQ-06-panel-fsm.svg)

| Pantalla | Botones (acción) |
|---|---|
| `welcome` | «Pedir ayuda» (`openDestinations`). En C09 no hay botón: la petición es oral |
| `choose` | un botón por destino (`selectDestination`) |
| `confirm` | «Guíame» (`requestGuide`) · «Cambiar» (`openDestinations`) |
| `guiding` | «Detener» (`stopRobot`). Si el robot está bloqueado se lee «Hay alguien delante…» |
| `paused` | «Reanudar» (`resumeRobot`) · «Cambiar destino» (`openDestinations`) |
| `follow_wait` | «Cambiar destino»; «Reanudar» solo cuando se ha recuperado la distancia |
| `arrived` | «Elegir otro mostrador» (`openDestinations`) |
| `wizard_reply` | ninguno: muestra el texto de la respuesta del operador (C09) |

**ARQ-OBS-1 · Transiciones que admite la API pero no la interfaz.** Se obtienen comparando, **configuración por configuración**, las transiciones que acepta `MissionSim` con llamadas directas (modo `api` del explorador, §17) con las que se producen pulsando solo lo que muestra la interfaz (modo `ui`). Las configuraciones en que se observó cada una están en `validation/architecture-verification.json`.

| Transición | Método | Condición en el código | ¿Por qué no desde la interfaz? |
|---|---|---|---|
| `choose` → `guiding` | `resumeRobot()` | robot en pausa, o esperando con la distancia recuperada, con el panel en `choose` | la pantalla `choose` no ofrece «Reanudar» |
| `confirm` → `guiding` | `resumeRobot()` | lo mismo, con el panel en `confirm` | la pantalla `confirm` solo ofrece «Guíame» y «Cambiar» |
| `welcome` → `choose` (C09) | `openDestinations()` | sesión C09 con el panel en `welcome`: `openDestinations()` no comprueba el modo de control | en C09 la bienvenida no muestra «Pedir ayuda»: la petición es oral |
| `idle` → `interact` (C09) | `openDestinations()` | la misma llamada, con el robot en `idle` | ídem |

Se documentan tal cual y no se corrigen, porque `src/` está congelado. Ni el participante ni el operador pueden producir estas transiciones. Solo podría hacerlo un código que llamara a `MissionSim` directamente, y ninguna vista lo hace.

## 8. Navegación A* y representación del entorno

<!-- ARQ-07 -->
```mermaid
%% ARQ-07 · Representación del entorno y navegación A* (src/sim/nav/grid.ts, src/sim/nav/astar.ts, src/sim/world/checkin.ts).
%% Las rejillas se construyen una vez, en el constructor de MissionSim; la ruta se calcula solo en requestGuide().
flowchart TB
  P["Plano src/data/floorplans/t4-p2-checkin.json<br/>144 × 80 m · 32 elementos · celda 0,25 m"]
  Q{"¿el escenario declara checkinId?"}
  P --> Q
  Q -->|"sí · facturación"| PF["planWithFurniture()<br/>cintas y quioscos pasan a ser obstáculos"]
  Q -->|"no · misión A/B"| G
  PF --> G["buildGrid() · 576 × 320 celdas<br/>celda bloqueada fuera de la huella del sector<br/>o con su centro a menos de inflation de un obstáculo"]
  G --> GR["Rejilla del robot · inflation 0,602 m<br/>huella 0,275 + holgura 0,15 + media diagonal 0,177"]
  G --> GP["Rejilla del pasajero · inflation 0,427 m<br/>huella 0,25 + holgura 0 + media diagonal 0,177"]
  GR --> RQ["requestGuide() con la pantalla en confirm"]
  RQ --> FP["findPath() desde la posición del robot<br/>hasta robotStop de la zona de espera del destino"]
  FP --> AS["findPathCells() · A* de 8 vecinos<br/>coste 1 o √2 · heurística octil<br/>sin cortar esquinas · desempate por índice de celda"]
  AS -->|"camino de celdas"| SM["smoothPath() con lineOfSight()<br/>solo tramos con visibilidad completa: conservan la holgura"]
  SM --> EP["extremos exactos: posición del robot y robotStop"]
  EP --> RC["RobotController.setPath()<br/>robot.guide_started"]
  AS -->|"sin camino"| NR["robot.no_route · la pantalla sigue en confirm"]
  GP --> PC["PassengerController.step()<br/>avanza si la celda de destino está libre<br/>o se desliza por un eje"]
```

[SVG](technical/diagrams/architecture/ARQ-07-navigation.svg)

- [`buildGrid()`](../src/sim/nav/grid.ts#L26) se llama dos veces, en el constructor de `MissionSim`: una rejilla para el robot y otra para el pasajero.
  - Una celda libre garantiza la holgura en todos sus puntos, no solo en el centro: se infla con la huella más la holgura más la media diagonal de la celda.
  - En el escenario de facturación, las cintas y los quioscos son obstáculos de las dos rejillas.
- [`findPathCells()`](../src/sim/nav/astar.ts#L13) es determinista: a igual coste desempata por índice de celda ([`less`](../src/sim/nav/astar.ts#L124)).
  - [`smoothPath()`](../src/sim/nav/astar.ts#L76) solo une puntos con visibilidad completa ([`lineOfSight()`](../src/sim/nav/astar.ts#L56)), así que conserva la holgura.
  - [`findPath()`](../src/sim/nav/astar.ts#L88) termina la ruta en el origen y el destino exactos.
- **Lo que no existe:** la planificación fuera de `requestGuide()`, la replanificación, los obstáculos dinámicos en la rejilla y otros agentes o multitud. El pasajero solo bloquea al robot mediante `canMove`, con las colisiones activadas.
- Datos y rutas de los dos escenarios: [technical/t4/NAVIGATION.md](technical/t4/NAVIGATION.md).

## 9. Cinemática y seguimiento adaptativo

<!-- ARQ-08 -->
```mermaid
%% ARQ-08 · Paso de simulación, cinemática del robot y seguimiento adaptativo (src/sim/mission/mission.ts, src/sim/robot/robotController.ts).
%% Valores por defecto de DEFAULT_MISSION_PARAMS; todos son supuestos de simulación (D-005, D-018, D-031).
flowchart TB
  subgraph STEP["MissionSim.step(0,05 s) · orden fijo de cada paso"]
    direction TB
    S1["1 · PassengerController.step()<br/>1,4 m/s · giro 1,6 rad/s"] --> S2["2 · updateFollowing()<br/>solo seguimiento adaptativo"]
    S2 --> S3["3 · RobotController.step()"] --> S4["4 · updateCollisionAfterStep()<br/>solo colisiones activadas"]
    S4 --> S5["5 · llegada: arrived · robot.arrived<br/>el robot gira hacia la zona de espera"] --> S6["6 · updateZones()<br/>zonas de espera, permanencia, cierre del intento"]
    S6 --> S7["7 · samplePose() cada 200 ms"]
  end
  subgraph KIN["RobotController.step() · modelo cinemático, sin dinámica ni ruedas"]
    direction TB
    K1["gira hacia el siguiente waypoint · como máximo π/2 rad/s"]
    K2["velocidad objetivo = mínimo de 1,0 m/s × turnFactor y brake<br/>turnFactor = cos(min(abs(err), π/2)), nunca menor que 0,2<br/>brake = raíz de 2 × 0,5 × (distancia restante − 0,1)"]
    K3["acelera a 0,5 m/s² · al llegar frena con el perfil brake: 0,5 m/s²<br/>la velocidad baja como mucho 1,0 m/s² por segundo:<br/>tope que se alcanza al detenerse (pausa o espera) o en un giro cerrado"]
    K4["canMove() antes de cada desplazamiento, solo con colisiones:<br/>no se acerca al pasajero a menos de 0,825 m<br/>o de 1,025 m si ya está bloqueado<br/>si lo rechaza, la velocidad pasa a 0 en ese paso"]
    K5["avanza en línea recta hacia el waypoint<br/>llega al alcanzar el último o a 0,2 m por debajo de 0,05 m/s"]
    K1 --> K2 --> K3 --> K4 --> K5
  end
  subgraph FOL["updateFollowing() · ?following=adaptive"]
    direction TB
    F1["guide: separación mayor que 6 m durante 2 s<br/>→ waiting_passenger · robot.follow_lost"]
    F2["waiting_passenger: 3 m o menos durante 1 s<br/>→ robot.follow_recovered · aparece «Reanudar»"]
    F3["se aleja de nuevo de 3 m<br/>→ robot.follow_recovery_revoked"]
    F4["la reanudación es siempre manual: resumeRobot()"]
    F1 --> F2 --> F4
    F2 --> F3 --> F2
  end
  S2 -.-> FOL
  S3 -.-> KIN
```

[SVG](technical/diagrams/architecture/ARQ-08-kinematics-following.svg)

Los parámetros están en [`DEFAULT_MISSION_PARAMS`](../src/sim/mission/mission.ts#L65), [`DEFAULT_ROBOT_MOTION`](../src/sim/robot/robotController.ts#L10), [`DEFAULT_PASSENGER`](../src/sim/passenger/passengerController.ts#L10) y [`DEFAULT_NAV_PARAMS`](../src/sim/nav/grid.ts#L7). Todos son **supuestos de simulación** (D-005, D-018, D-031); ninguno es una especificación del robot real.

El modelo es cinemático ([`RobotController.step()`](../src/sim/robot/robotController.ts#L43)):
- avanza en línea recta hacia el siguiente punto de la ruta mientras gira;
- reduce la velocidad en los giros cerrados;
- frena para llegar siguiendo el perfil `brake = √(2 · 0,5 · d)`, es decir, a **0,5 m/s²**;
- la velocidad baja **como mucho 1,0 m/s²** (`2 × accel`). Ese tope se alcanza al detenerse con «Detener» o al esperar al pasajero, y cuando un giro cerrado baja de golpe la velocidad objetivo;
- con colisiones activadas, si `canMove` rechaza el desplazamiento, la velocidad pasa a 0 en ese paso.

No modela masa, ruedas ni fricción. La velocidad no se adapta a la distancia del pasajero. El seguimiento adaptativo solo detiene al robot y lo deja esperando, y la reanudación es siempre manual.

## 10. Ciclo de vida de la sesión experimental

<!-- ARQ-09 -->
```mermaid
%% ARQ-09 · Ciclo de vida de la sesión experimental y de cada intento (PassengerApp.tsx, mission.ts, session.ts).
%% Estados del intento: AttemptStatus not_started · open · closed. Aristas observadas y comprobadas por verify-architecture.ts.
%% «automática» = el motor cierra el intento en step(); el resto, acciones de la interfaz (tarjeta de tarea, moderador).
stateDiagram-v2
  direction TB
  state "PassengerGate" as gate
  state "Aviso de segunda ventana" as busy
  state "Configuración C09 no válida" as cfgerr
  [*] --> gate
  gate --> cfgerr : mode=wizard fuera de A/B, T-A, guiado fijo y colisiones off
  gate --> busy : Web Lock ocupado
  gate --> not_started : Web Lock concedido · MissionSim() · system.session_created
  not_started --> open : acceptTask() «Empezar» · participant.task_accepted
  open --> closed : automática · step() · success_independent o success_assisted · system.attempt_closed
  open --> closed : abandon() «Marcar abandono» · resetAttempt() con el intento abierto · abandoned · moderator.abandon_marked · system.attempt_closed
  closed --> not_started : resetAttempt() «Reiniciar intento» · moderator.attempt_reset
  not_started --> not_started : resetAttempt() · moderator.attempt_reset
  note right of open : Éxito si el pasajero permanece 3 s en la zona de la tarea y el último «Guíame» pidió ese destino. success_assisted si hubo markHelp()
  note right of closed : El cierre no detiene al robot. Cada reinicio crea el intento siguiente en not_started y conserva el registro
  note left of gate : En cualquier estado, pagehide envía «bye» con exportSession() y «export» la entrega bajo demanda
```

[SVG](technical/diagrams/architecture/ARQ-09-session-lifecycle.svg)

**Antes de crear la sesión.** [`PassengerGate`](../src/apps/passenger/PassengerApp.tsx#L279) hace dos comprobaciones:
- que haya una sola pestaña de pasajero, con el Web Lock;
- en C09, que la configuración sea la aprobada: misión A/B, tarea T-A, guiado fijo y colisiones desactivadas ([`wizardProblemOf()`](../src/apps/passenger/PassengerApp.tsx#L51) y [`wizardConfigProblem()`](../src/sim/mission/mission.ts#L712)).

**Al crear la sesión.** La sesión registra `system.session_created` con `meta`, que incluye:
- `build`: el commit compilado y el estado del árbol, inyectados por `vite.config.ts` como `__HRI_BUILD__`;
- `config`: los hashes de la configuración efectiva, calculados con [`configIdentity()`](../src/sim/mission/mission.ts#L686);
- `conditions`, `input` y `automatedTest`.

**Durante el intento.**
- [`acceptTask()`](../src/sim/mission/mission.ts#L231) abre el intento.
- El éxito lo decide [`updateZones()`](../src/sim/mission/mission.ts#L558): el pasajero debe permanecer 3 s en la zona de la tarea y el último «Guíame» debe haber pedido ese destino (D-019).
- [`close()`](../src/sim/mission/mission.ts#L585) registra `system.attempt_closed` con los dos relojes.
- [`markHelp()`](../src/sim/mission/mission.ts#L322) convierte el éxito en `success_assisted`.
- [`abandon()`](../src/sim/mission/mission.ts#L328) y el reinicio con el intento abierto lo cierran como `abandoned`.

**Al cerrar la pestaña.** La sesión se entrega al investigador con `bye` ([`pagehide`](../src/apps/passenger/PassengerApp.tsx#L368)).

## 11. Registro de eventos, métricas y exportación JSON

<!-- ARQ-10 -->
```mermaid
%% ARQ-10 · Registro de eventos, métricas y exportación (src/sim/events/eventLog.ts, mission.ts, summary.ts, src/sim/export/csv.ts).
%% Recuentos de tipos de evento por actor calculados del código por verify-architecture.ts.
flowchart LR
  subgraph ACT["Actor = prefijo del tipo de evento"]
    direction TB
    PA["participant · 13 tipos"]
    RO["robot · 14 tipos"]
    MO["moderator · 4 tipos"]
    OP["operator · 9 tipos"]
    SY["system · 5 tipos"]
  end
  PA & RO & MO & OP & SY --> LOG["EventLog.push()<br/>rechaza un tipo que no empiece por su actor<br/>seq · attempt · t_elapsed · t_real · t_wall · actor · type · data"]
  POSE["samplePose() cada 200 ms (5 Hz)<br/>attempt · robot x, y, h · pasajero x, y, h"]
  LOG --> EX["exportSession()<br/>airport-hri-lab/session@0.2<br/>schema · meta · params · robotHome · attempts · events · poses · exportedAt"]
  POSE --> EX
  EX --> JS["JSON de sesión<br/>downloadJson()"]
  EX --> SUM["summarize()<br/>métricas por intento recalculadas de los eventos:<br/>tiempo en tarea con los dos relojes, errores, ayudas,<br/>esperas, bloqueos y métricas C09"]
  EX --> CSV["sessionCsvFiles()"]
  SUM --> CSV
  CSV --> C1["_eventos.csv · origin = actor"]
  CSV --> C2["_poses.csv · origin = sim"]
  CSV --> C3["_intentos.csv · origin = derived"]
  CSV --> C4["_turnos.csv · origin = operator · solo C09"]
```

[SVG](technical/diagrams/architecture/ARQ-10-events-export.svg)

**Registro de eventos.** [`EventLog.push()`](../src/sim/events/eventLog.ts#L30) rechaza un tipo que no empiece por su actor, así que cada dato declara su origen. Los eventos `participant.*` solo se registran en respuesta a una acción del participante. Las acciones del moderador, del operador y del sistema van con su propio actor.

**Exportación.** [`exportSession()`](../src/sim/mission/mission.ts#L629) produce el JSON de sesión. De él salen:
- [`summarize()`](../src/sim/mission/summary.ts#L33), que recalcula las métricas solo a partir de los eventos (R4);
- [`sessionCsvFiles()`](../src/sim/export/csv.ts#L140), que genera los CSV.

**Separación entre datos de simulación y del participante.** En los CSV, la columna `origin` separa:
- las poses, internas de la simulación (`sim`);
- las métricas derivadas (`derived`);
- los turnos del operador (`operator`);
- los eventos, según su actor.

El esquema completo está en [DATA_DICTIONARY.md](DATA_DICTIONARY.md#19-tipos-de-evento-y-sus-datos).

## 12. Secuencia C09 «Mago de Oz»

<!-- ARQ-11 -->
```mermaid
%% ARQ-11 · Secuencia de un turno C09 «Mago de Oz» (bloque 9, D-033). Derivado de OperatorApp.tsx, session.ts, mission.ts y PassengerApp.tsx.
%% No hay reconocimiento de voz, modelo de lenguaje ni servicio externo: una persona escucha la petición en la sala.
sequenceDiagram
  autonumber
  actor Pa as Participante
  actor Op as Operador humano
  participant OV as OperatorApp
  participant CH as BroadcastChannel
  participant SIM as MissionSim · pestaña del pasajero
  participant PV as Panel del pasajero
  Pa->>Op: petición oral en la sala
  Op->>OV: marca el inicio del turno
  OV->>CH: «wizard» op=turn_start
  CH->>SIM: applyWizardCommand() → wizardTurnStart() · operator.turn_started
  Op->>OV: marca el fin del turno
  OV->>CH: «wizard» op=turn_end
  CH->>SIM: wizardTurnEnd() · operator.turn_ended
  Op->>OV: transcribe lo oído y elige categoría (clear_A, clear_B, ambiguous, out_of_catalogue, off_task)
  OV->>CH: «wizard» op=transcribe y op=classify
  CH->>SIM: wizardTranscribe() · operator.request_transcribed · wizardClassify() · operator.request_classified
  Op->>OV: elige una respuesta del guion c09-v2 (apartarse de la prevista pide un segundo clic)
  OV->>CH: «wizard» op=respond
  CH->>SIM: wizardRespond() · operator.response_selected y operator.error si se aparta del guion
  SIM-->>OV: «wizard_result» applied o rejected, por el canal
  SIM->>PV: snapshot() con la pantalla confirm, choose o wizard_reply
  PV->>SIM: confirmResponsePresented() tras pintarla · robot.response_presented
  alt respuesta route
    Pa->>PV: pulsa «Guíame» · la guía sigue siendo acción del participante
    PV->>SIM: requestGuide() · participant.guide_requested
  end
  Note over SIM: tras «Guíame» wizardRespond() se rechaza (guidance_already_requested)
  Op->>OV: notas del turno (op=note) · operator.note
  Op->>OV: con el intento cerrado, explicación final
  OV->>CH: «wizard» op=debrief
  CH->>SIM: wizardDebrief() · operator.debrief_shown
```

[SVG](technical/diagrams/architecture/ARQ-11-c09-sequence.svg)

**Cómo funciona el turno.** El canal es «petición oral, respuesta escrita» ([`WIZARD_CHANNEL`](../src/sim/wizard/script.ts#L7)). Una persona escucha al participante en la sala; **no hay reconocimiento de voz, modelo de lenguaje ni servicio externo**.
- Las marcas de turno las pone el operador a mano y se registran como tales (`boundary: manual`).
- El operador solo puede presentar respuestas del guion. [`expectedResponse()`](../src/sim/wizard/script.ts#L48) indica la prevista; cualquier otra se presenta igualmente, pero se registra como `operator.error` (`script_deviation`).
- «Guíame» sigue siendo una acción del participante.

**Confirmación de la presentación.** [`confirmResponsePresented()`](../src/sim/mission/mission.ts#L447) solo confirma que la respuesta está pintada en el panel HTML del pasajero ([`confirming`](../src/apps/passenger/PassengerApp.tsx#L395)). No confirma que el participante la leyera.

**Métricas por turno.** Las latencias de decisión y de presentación se calculan con el reloj real.

## 13. Reproducción de sesiones C10

<!-- ARQ-12 -->
```mermaid
%% ARQ-12 · Reproducción de sesiones C10 (bloque 10, D-034). Derivado de src/sim/replay/replay.ts y src/apps/replay/ReplayApp.tsx.
%% No es una simulación: no se vuelve a ejecutar MissionSim; solo se lee el archivo exportado.
flowchart TB
  F["Archivo exportado<br/>schema airport-hri-lab/session@…"] --> LD["ReplayApp · load()<br/>exige que schema empiece por airport-hri-lab/session@<br/>y un escenario conocido"]
  LD --> SR["SessionReplay()<br/>compara por hash plano, escenario, facturación y guion C09<br/>un hash distinto con el mismo identificador → archivo rechazado"]
  SR --> CP["compat<br/>textos fieles solo para 0.3.0-b8 y 0.4.0-b9 con la configuración verificada<br/>intento de cada pose registrado o reconstruido por los reinicios"]
  SR --> MK["marks · eventos con etiqueta: Empezar, Guíame, Robot en destino…"]
  CT["Controles: Reproducir o Pausa · velocidad ×0,5 ×1 ×2 ×4<br/>marca anterior o siguiente · deslizador de tiempo"] --> AT
  MK --> CT
  SR --> AT["at(t)"]
  AT --> FO["pliega los eventos con t_elapsed hasta t<br/>intento · estado del robot · pantalla · estado C09"]
  AT --> IP["poses exactas en cada muestra, interpoladas entre dos muestras<br/>del mismo intento y mantenidas tras la última"]
  FO & IP --> FR["ReplayFrame<br/>snapshot + fidelidad de cada dato:<br/>exact · interpolated · held · estimated · missing"]
  FR --> UI["useMissionUi.setSnap() → Kiosk · TaskCard · RobotActor · MiniMap"]
  NO["No se reconstruye: ruta planificada, temporizadores de permanencia y de seguimiento,<br/>cámara del participante · distancia restante estimada en línea recta"] -.- FR
```

[SVG](technical/diagrams/architecture/ARQ-12-c10-replay.svg)

**Qué archivos acepta.** `load()` solo exige que `schema` empiece por `airport-hri-lab/session@` y que el escenario sea conocido; no restringe la versión. Las que existen son la 0.1 y la 0.2, y para la 0.1 el intento de cada pose se reconstruye.

**Cómo reconstruye.** [`SessionReplay`](../src/sim/replay/replay.ts#L61) no vuelve a ejecutar la simulación. Para cualquier instante, [`at()`](../src/sim/replay/replay.ts#L128) pliega los eventos y las poses del archivo, y declara la fidelidad de cada dato.

**Cuándo rechaza un archivo.** Si un hash del archivo no coincide con el de esta versión aunque el identificador sea el mismo, el archivo se rechaza.

**Textos fieles.** Los textos del panel solo son fieles para las versiones de [`FAITHFUL_TEXT_VERSIONS`](../src/sim/replay/replay.ts#L44) y con la configuración verificada.

## 14. Correspondencia de los casos C01–C10

<!-- ARQ-13 -->
```mermaid
%% ARQ-13 · Correspondencia de los casos C01–C10 con la implementación de 7976663 (estado al cierre de docs/TRACEABILITY.md §5).
%% «no en 8a91a40, desde el bloque N»: la vista no existe en 8a91a40 (versión de las capturas de la memoria) y se añadió en el bloque N,
%% antes de la versión final 7976663 (comprobado con git por verify-architecture.ts).
flowchart LR
  subgraph CASOS["Casos de la Parte 2"]
    direction TB
    C01["C01 · Evaluación heurística"]
    C02["C02 · Recorrido cognitivo"]
    C03["C03 · Inspección de estándares"]
    C04["C04 · Entrevista"]
    C05["C05 · Cuestionarios SUS"]
    C06["C06 · Rendimiento"]
    C07["C07 · Pensamiento en voz alta"]
    C08["C08 · Co-descubrimiento"]
    C09["C09 · Mago de Oz"]
    C10["C10 · Test retrospectivo"]
  end
  subgraph IMPL["Implementación"]
    direction TB
    INS["InspectApp + stateCatalogue<br/>32 estados · ?view=inspect"]
    KIO["Panel del pasajero · kioskModel<br/>Pedir ayuda, elegir, confirmar, Guíame"]
    ACC["Teclado, foco, role=status<br/>atajos de una tecla desactivables"]
    RES["ResearcherApp<br/>sesión, participante, condiciones, exportación"]
    MET["summarize() · métricas por intento<br/>tiempo, errores, ayudas, desenlace"]
    OPE["OperatorApp + guion c09-v2<br/>?view=operator"]
    REP["ReplayApp + SessionReplay<br/>?view=replay"]
    FUE["Fuera del simulador<br/>cuestionarios, entrevista, conversación"]
  end
  C01 -->|"Implementado · no en 8a91a40, desde el bloque 8"| INS
  C02 -->|"Implementado"| KIO
  C03 -->|"Implementado · revisión de accesibilidad acotada"| ACC
  C04 -->|"Fuera del simulador · aporta el registro"| RES
  C05 -->|"Fuera del simulador · identificadores para asociarlo"| RES
  C06 -->|"Implementado"| MET
  C06 -->|"latencias y equivocaciones del operador"| OPE
  C07 -->|"Parcial · sin condición táctil ni notas con marca temporal"| KIO
  C08 -->|"Sin funciones específicas para parejas"| FUE
  C09 -->|"Implementado · no en 8a91a40, desde el bloque 9"| OPE
  C10 -->|"Implementado · no en 8a91a40, desde el bloque 10"| REP
  C04 & C05 -.-> FUE
```

[SVG](technical/diagrams/architecture/ARQ-13-cases.svg)

El estado de cada caso es el de [TRACEABILITY.md §5 «Estado al cierre»](TRACEABILITY.md#5-estado-al-cierre-bloque-10-2026-12-11).

**Distinción de versiones.** La memoria usa capturas de `8a91a40`, versión que solo tiene las vistas de pasajero e investigador. La inspección (C01), el operador (C09) y la reproducción (C10) **no existen en `8a91a40`**: se añadieron en los bloques 8, 9 y 10 (`c3346df`, `58df637`, `16f146e`) y están en la versión final `7976663`. El verificador comprueba con Git las dos cosas: que la vista no está en `git show 8a91a40:src/main.tsx` y el bloque del commit que añadió su componente.

## 15. Lo que no existe en el código

**Percepción, voz y entorno:**
- sensores de ningún tipo, mapeo o localización (SLAM) y odometría;
- reconocimiento automático de voz, síntesis de voz y modelos de lenguaje;
- otros agentes, multitud o figurantes móviles.

**Simulación:**
- física, dinámica, ruedas o motores;
- aleatoriedad (solo los identificadores de sesión y de orden usan `crypto.randomUUID`);
- replanificación de rutas;
- modulación de la velocidad por distancia;
- modo patrulla.

**Aplicación:**
- red, servidor y almacenamiento persistente;
- sala de control;
- segundo idioma: los JSON traen textos en inglés, pero la interfaz solo usa los de español;
- eventos `sim.*`.

## 16. Convenciones que se mantienen

**Ejes del plano.** El plano usa x hacia el este e y hacia el sur, con el origen en la esquina noroeste del sector y 1 unidad = 1 m. En la escena Three.js, con Y hacia arriba, se aplica `x → x` e `y_plan → z`. La rejilla de navegación y el minimapa usan las coordenadas del plano.

**Configuración de facturación (D-028).** `src/data/checkin/t4-p2.checkin.json` se resuelve con `resolveCheckin()` en `src/sim/world/checkin.ts`, que obtiene:
- los puestos numerados de las islas;
- los bloques con su zona de cola;
- los vuelos ficticios;
- las filas del panel.

Los destinos pueden ser de tres clases: `counter`, `flight` y `desk`. La misma configuración alimenta la tarjeta de embarque, el panel de vuelos (3D y HTML), la cartelería (`src/scene/Checkin.tsx`), las pantallas del robot (`src/apps/shared/robotLook.ts`) y el destino de navegación.

## 17. Verificación

```bash
node --no-warnings tools/docs/diagrams/embed-architecture.ts       # copia cada ARQ-xx.mmd en su bloque de este documento
node --no-warnings tools/docs/diagrams/render-mermaid.ts docs/technical/diagrams/architecture/ARQ-*.mmd   # SVG
node --no-warnings tools/docs/diagrams/verify-architecture.ts      # comprobaciones contra el código (salida 1 si alguna falla)
node --no-warnings tools/docs/validation/tests/architecture-diagrams.regression.ts   # 16 errores introducidos a propósito: todos detectados
```

El verificador escribe [validation/architecture-verification.json](technical/validation/architecture-verification.json) y la regresión, [validation/architecture-regression.json](technical/validation/architecture-regression.json). El verificador comprueba lo siguiente.

**Capas (ARQ-02).** Las aristas entre capas y las dependencias externas coinciden con las sentencias `import` de todos los archivos de `src/`.

**Máquinas de estados (ARQ-05, ARQ-06, ARQ-09).** [explore-mission.ts](../tools/docs/diagrams/explore-mission.ts) ejecuta la misión real con una semilla fija, en seis configuraciones:
- A/B con guiado fijo o adaptativo y con colisiones o sin ellas;
- facturación;
- C09.

Las acciones se hacen con la tarjeta de tarea y los botones que muestra el panel, las órdenes reales del moderador y del operador, y pasos de 0,05 s. Cada evento se atribuye a la función del código que lo emitió: la más interna de `mission.ts` o `session.ts` en la pila de llamadas, como `updateFollowing` para `robot.follow_lost`. A partir de eso se exige:
- que las aristas observadas sean exactamente las del diagrama;
- **en cada línea de etiqueta por separado:**
  - que cada método nombrado haya producido esa arista;
  - que cada evento nombrado lo haya emitido el mismo camino del código en el mismo instante;
  - que cada calificador (tipo de respuesta C09, desenlace del intento) se haya observado con esos métodos;
- que las etiquetas nombren todos los métodos que producen la arista;
- que las transiciones de `step()` se marquen «automática» y las demás no.

El modo `api` llama a los métodos en cualquier estado. Las diferencias con el modo de interfaz, configuración por configuración, deben coincidir exactamente con las filas de ARQ-OBS-1.

**Nombres y cifras.** Deben existir en el código:
- los tipos de evento, los mensajes del canal y las operaciones del operador;
- los valores de `?view=`, los símbolos llamados y los nombres de componentes, funciones y variables escritos sin paréntesis;
- las rutas `src/…`; una ruta con comodines debe corresponder al menos a un archivo.

Además, cada cifra impresa en un diagrama se recalcula a partir del código o de los datos.

**Casos (ARQ-13).** Los estados coinciden con TRACEABILITY §5. Cada «no en 8a91a40, desde el bloque N» se comprueba con Git: la vista no está en `8a91a40` y el commit que añadió su componente es el del bloque N.

**Evidencia antes/después (D6).** Las regresiones ejecutan además cada caso nuevo con la herramienta tal como estaba al final de D5 (`8b4ef35`). Así queda registrado que el defecto pasaba antes y falla ahora.

**Este documento.** Los bloques Mermaid son idénticos a los `.mmd`, y los enlaces, anclas y líneas `#Lnn` resuelven. En un enlace de línea, el identificador del texto debe aparecer en esa línea.
