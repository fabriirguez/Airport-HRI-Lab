# Interface proposal — Airport HRI Lab (Phase 0)

Objective: a **research instrument** interface, inspired by robotics and simulation tools (RViz/Foxglove for dockable panels and a message console; Webots/Gazebo for scene tree + viewport + simulation controls; CARLA/Isaac Sim for "modes" and a telemetry HUD), not by video games. No scores, no effects, no gamification.

## 1. Principles
1. **Central 3D viewport and dockable side panels**; the participant sees only what is necessary (kiosk mode), the researcher sees everything.
2. **Everything that happens is a visible and exportable event** (event console always accessible in Researcher/Control Room).
3. **Explicit robot state** (FSM state badge + parameters) in any researcher view.
4. **Permanent label** "Representación esquemática. No corresponde al diseño del robot real." ("Schematic representation. It does not correspond to the design of the real robot.") in the footer of the interface.
5. **Accessibility**: keyboard navigation, AA contrast, touch targets ≥ 44 px on the kiosk screen, i18n from the start.
6. **Experimental neutrality**: the participant UI does not suggest success/failure; the messages are defined in the condition's script.

## 2. Visual system
- Neutral dark theme for the researcher (bluish gray 900–700, blue 500 accent for selection, amber for alerts, red only for emergency/patrol). Light theme for the robot's kiosk screen (white background, large type).
- Typography: Inter (UI) + JetBrains Mono (telemetry, IDs, times).
- Density: compact in researcher panels (Foxglove style), spacious in the kiosk.
- Robot state color: idle gray · approach light blue · interact blue · guide green · patrol red · return amber · error magenta.

## 3. Layout per mode

### Researcher Mode (default view in development)
```
┌ Barra: [Modo ▾] [Sesión: P-013 · C2 · ES] [⏯ ×1 ×2] [t_sim 00:04:12.350] [● REC] [Exportar ▾] ┐
├────────────┬───────────────────────────────────────────────┬──────────────────────┤
│ Escena     │                                               │ Inspector            │
│ ▸ Terminal │                Viewport 3D                    │ Robot                │
│ ▸ Robot    │   (órbita / cenital / seguir robot)           │  estado: GUIDE       │
│ ▸ POIs     │                                               │  v 0.98 m/s          │
│ ▸ Cámaras  │                                               │  params… [editar]    │
│            │                                               │ Tarea actual         │
│ Experimento│                                               │  T2 "Ir a 850"       │
│  condición │                                               │  ⏱ 00:00:41          │
│  tareas    │                                               │  [✔ éxito] [✖ error] │
│  WoZ ▸     │                                               │ WoZ                  │
├────────────┴───────────────────────────────────────────────┴──────────────────────┤
│ Consola de eventos (filtro: sim | participant | researcher)   [buscar] [pausar]    │
│ 00:04:11.200 sim.robot.state_changed  guide→guide  …                               │
└────────────────────────────────────────────────────────────────────────────────────┘
```
WoZ panel: buttons with predefined responses (per language), free-text field, "forzar estado" ("force state"), "disparar emergencia" ("trigger emergency"), "robot: parar / continuar" ("robot: stop / continue").

### Passenger Mode
Full screen, two layers:
- First-person or following 3D view (controls: WASD/arrows or click on the floor; "auto-seguir al robot" ("auto-follow the robot") option for participants without experience).
- **Robot screen** mirrored as a kiosk panel (lower right corner, or full screen when interacting): language selector, "¿A dónde quieres ir?" ("Where do you want to go?") (list of destinations with icons), frequent queries (from the script), "Guíame" ("Guide me") / "Parar" ("Stop") button, guidance progress (remaining distance; no time if the protocol forbids it).
- No technical HUD; only the researcher's task instruction in a neutral top band ("Tarea 2 de 5: llega al mostrador 850" ("Task 2 of 5: get to counter 850")).

### Control Room Mode
```
┌ Barra: [Modo ▾] [Sala de control · conceptual] [t_sim] ──────────────────────────┐
├──────────────────────────────┬────────────────────────────────────────────────────┤
│ Mapa 2D de planta            │ Estado de flota (1 robot en Fase 5)                │
│  ● robot (color de estado)   │  ID · estado · batería (simulada) · tarea          │
│  ─ ruta actual               │ [⚠ Simular emergencia en POI ▾]  [Volver a guía]   │
│  ▲ POIs, zona de emergencia  ├────────────────────────────────────────────────────┤
│                              │ "Retransmisión" (render de la cámara del robot)     │
├──────────────────────────────┴────────────────────────────────────────────────────┤
│ Registro de transiciones guía ↔ patrulla y alertas                                 │
└────────────────────────────────────────────────────────────────────────────────────┘
```

## 4. Components to design in Phases 1–3
`ModeBar`, `DockPanel`, `SceneTree`, `Inspector`, `EventConsole`, `TaskCard`, `WozPanel`, `KioskScreen`, `LanguagePicker`, `DestinationList`, `GuidanceProgress`, `FleetTable`, `MiniMap`, `EmergencyControl`, `SchematicDisclaimer`.

## 5. Design references (tools, not academic sources)
Foxglove (dockable panels, console, timeline) · RViz (display tree + viewport) · Webots / Gazebo (scene tree + console + ⏯ ×1 ×2 controls) · CARLA / Isaac Sim (modes and telemetry HUD). Only as inspiration for patterns; no resource is copied.

## 6. Planned validation
- Heuristic evaluation of prototypes in Phases 3 and 4.
- Kiosk reading test with internal pilot participants (Phase 6).
