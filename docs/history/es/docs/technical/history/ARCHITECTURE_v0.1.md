> **Documento histórico.** Copia literal de `docs/ARCHITECTURE.md` en la etiqueta `final-2026-12-11` (`7976663`): la propuesta de la Fase 0 (v0.1), con los añadidos que se le hicieron durante el desarrollo (§3b, §3c y las carpetas `operator`, `replay`, `inspect` y `shared`). No describe la implementación efectiva: varias carpetas, almacenes, estados e interfaces que propone no existen. La arquitectura vigente es [`docs/ARCHITECTURE.md`](../../ARCHITECTURE.md) v1.0.

# ARCHITECTURE — Arquitectura modular

Versión 0.1 (Fase 0, propuesta). Principio rector: **la simulación es un núcleo puro y testeable; React y Three.js son capas de presentación.**

## 1. Capas

```
┌─────────────────────────────────────────────────────────────────┐
│ apps (UI por modo)                                              │
│  passenger/   researcher/   control-room/   shell (layout, i18n)│
├─────────────────────────────────────────────────────────────────┤
│ scene (Three.js / R3F)                                          │
│  terminal/ (geometría esquemática T4)  robot/ (modelo procedural)│
│  cameras/  overlays/ (HUD, etiquetas, rutas)                    │
├─────────────────────────────────────────────────────────────────┤
│ state (Zustand)                                                 │
│  sessionStore  simStore  uiStore  experimentStore               │
├─────────────────────────────────────────────────────────────────┤
│ sim (TypeScript puro, sin DOM/Three)                            │
│  clock/  world/ (mapa, POIs)  nav/ (grid, A*)  robot/ (FSM,     │
│  locomoción)  dialogue/ (árbol, WoZ)  events/ (log, esquema)    │
│  experiment/ (condiciones, tareas)  export/ (CSV/JSON)          │
├─────────────────────────────────────────────────────────────────┤
│ data (estático, JSON)                                           │
│  floorplans/t4-p2-schematic.json  dialogues/*.json  i18n/*.json │
└─────────────────────────────────────────────────────────────────┘
```

Reglas de dependencia (se harán cumplir con ESLint `import/no-restricted-paths` en Fase 1):
- `sim/` no importa de `scene/`, `state/`, `apps/` ni de `three`/`react`.
- `scene/` importa de `sim/` y `state/`, nunca de `apps/`.
- `apps/` importa de todo lo anterior.
- `data/` solo contiene JSON validados con esquemas (zod) en `sim/schemas/`.

## 2. Estructura de carpetas propuesta (Fase 1)

```
src/
  main.tsx, App.tsx
  apps/
    shell/            Layout de paneles, barra de modo, i18n provider
    passenger/        Pantalla del robot (kiosco), selector de destino, consultas
    researcher/       Configurador de experimento, panel WoZ, log, exportación
    operator/         Vista del operador del Mago de Oz (C09, bloque 9): marcas de turno, transcripción, clasificación y respuestas del guion
    replay/           Reproductor de sesiones (C10, bloque 10): carga un JSON exportado, reproduce, pausa y salta a un instante; no es una simulación
    inspect/          Modo de inspección y catálogo de estados (bloque 8, F2-2/F2-3): reutiliza los componentes del pasajero; no es una sesión
    shared/           Modelo del panel del pasajero (kioskModel), textos, aspecto del robot, canal local
    control-room/     Mapa 2D/3D de estado del robot, alertas, modo guía/patrulla
  scene/
    terminal/         FloorPlan.tsx, Columns.tsx, CheckInIsland.tsx, Signage.tsx
    robot/            ProceduralRobot.tsx (lee RobotParams)
    cameras/          OrbitResearch, FollowRobot, FirstPersonPassenger
    overlays/         PathLine, SocialZone, Labels
  state/
    sessionStore.ts   simStore.ts  uiStore.ts  experimentStore.ts
  sim/
    clock/            SimClock (fixed timestep, pausable, seedable)
    world/            FloorPlan model, POIs, occupancy grid builder
    nav/              astar.ts, grid.ts, pathSmoothing.ts
    robot/            robotFsm.ts, locomotion.ts, RobotParams
    dialogue/         dialogueTree.ts, wizardOfOz.ts
    events/           eventLog.ts, schema.ts (sim.* / participant.* / researcher.*)
    experiment/       conditions.ts, tasks.ts, session.ts
    export/           toCsv.ts, toJson.ts
    schemas/          zod schemas for data/*.json
  data/
    floorplans/       t4-p2-schematic.json
    dialogues/        guide-basic.es.json, guide-basic.en.json
    i18n/             es.json, en.json
tests/
  unit/   (Vitest, espejo de src/sim)
  e2e/    (Playwright: flujos por modo)
tools/
  robot-proto/        Prototipo Node del robot procedural (Fase 0)
  blender/            Script Blender opcional (no verificado en Fase 0)
docs/, assets/
```

## 3. Modelo de datos de eventos (D-008)

```ts
type EventSource = 'sim' | 'participant' | 'researcher';
interface SimEvent {
  id: string;            // ulid
  sessionId: string;
  source: EventSource;
  type: string;          // 'sim.robot.state_changed' | 'participant.task_started' | 'researcher.woz_response' …
  t_sim: number;         // ms de reloj de simulación
  t_wall: string;        // ISO 8601
  payload: Record<string, unknown>;
}
```
Convención de tipos: prefijo = `source`. Exportación CSV: una fila por evento, `payload` aplanado con prefijo `p_`. Exportación JSON: sesión completa (config, params del robot, floorplan id, eventos).

## 3b. Convención de ejes del floorplan
El SVG y el JSON usan x hacia el este e y hacia el sur (vial/fachada), origen en la esquina noroeste del sector, 1 unidad = 1 m. En la escena Three.js (Y arriba) se mapea `x → x`, `y_plan → z`. El grid de navegación y el minimapa usan las coordenadas del plano sin transformar.

## 3c. Configuración de facturación (D-028)
`src/data/checkin/t4-p2.checkin.json` → `src/sim/world/checkin.ts` (`resolveCheckin(plan, config)`): deriva los puestos numerados de las caras de las islas del plano, los bloques (subconjuntos de puestos con la zona de cola del plano), los vuelos ficticios y las filas del panel. Los escenarios (`src/sim/world/scenario.ts`) admiten destinos de tres clases: `counter` (mostrador del plano), `flight` (vuelo → cola de su bloque) y `desk` (puesto individual → zona derivada). La misma configuración alimenta la tarjeta, el panel (3D y HTML), la cartelería (`src/scene/Checkin.tsx`), las pantallas del robot (`robotLook.ts`) y el destino de navegación. Los escenarios se eligen con `?scenario=` (`src/data/mission.ts`).

## 4. Bucle de simulación
- `SimClock` con paso fijo (p. ej. 50 ms) desacoplado del render; `useFrame` de R3F solo interpola.
- Determinismo: RNG con semilla (`seedrandom` o implementación propia) para cualquier aleatoriedad (p. ej. pasajeros de fondo).
- Pausa/reanudación y velocidad ×1/×2 desde Researcher Mode; cada cambio se registra como evento `researcher.*`.

## 5. Interfaces clave

```ts
interface RobotParams { width: number; height: number; depth: number; cruiseSpeed: number; accel: number; socialDistance: number; screenHeight: number; }
type RobotState = 'idle' | 'approach' | 'interact' | 'guide' | 'patrol' | 'return' | 'error';
interface FloorPlan { id: string; width: number; length: number; cellSize: number; obstacles: Polygon[]; pois: Poi[]; spawn: Vec2; }
interface Poi { id: string; kind: 'checkin' | 'info' | 'security' | 'shop' | 'elevator' | 'restroom' | 'gate_access'; label: Record<string, string>; position: Vec2; }
```

## 6. Pruebas
- Unitarias (Vitest): A* (optimalidad en grids pequeños, obstáculos, sin ruta), FSM (transiciones válidas/invalidas), locomoción (velocidad ≤ cruise, llegada), esquema de eventos, exportación CSV (escapes, columnas), esquemas JSON de datos.
- Componentes: render smoke de cada modo.
- E2E (Playwright): flujo pasajero completo (elegir destino → guiado → llegada), flujo investigador (configurar → WoZ → exportar), flujo control room (cambio guía → patrulla).

## 7. Rendimiento objetivo
60 fps en portátil integrado con escena esquemática (< 150k triángulos, instancing para pilares/asientos). Presupuesto verificado en Fase 1 con `stats.js`.
