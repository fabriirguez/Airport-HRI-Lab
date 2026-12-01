# Propuesta de interfaz — Airport HRI Lab (Fase 0)

Objetivo: una interfaz de **instrumento de investigación**, inspirada en herramientas de robótica y simulación (RViz/Foxglove por paneles acoplables y consola de mensajes; Webots/Gazebo por árbol de escena + viewport + controles de simulación; CARLA/Isaac Sim por "modos" y HUD de telemetría), no en videojuegos. Sin puntuaciones, sin efectos, sin gamificación.

## 1. Principios
1. **Viewport 3D central y paneles laterales acoplables**; el participante solo ve lo necesario (modo kiosco), el investigador ve todo.
2. **Todo lo que ocurre es un evento visible y exportable** (consola de eventos siempre accesible en Researcher/Control Room).
3. **Estado del robot explícito** (badge de estado FSM + parámetros) en cualquier vista de investigador.
4. **Etiqueta permanente** "Representación esquemática. No corresponde al diseño del robot real." en el pie de la interfaz.
5. **Accesibilidad**: navegación por teclado, contraste AA, objetivos táctiles ≥ 44 px en la pantalla kiosco, i18n desde el inicio.
6. **Neutralidad experimental**: la UI del participante no sugiere éxito/fracaso; los mensajes se definen en el guion de la condición.

## 2. Sistema visual
- Tema oscuro neutro para investigador (gris azulado 900–700, acento azul 500 para selección, ámbar para alertas, rojo solo para emergencia/patrulla). Tema claro para la pantalla kiosco del robot (fondo blanco, tipografía grande).
- Tipografía: Inter (UI) + JetBrains Mono (telemetría, IDs, tiempos).
- Densidad: compacta en paneles de investigador (tipo Foxglove), amplia en kiosco.
- Color de estado del robot: idle gris · approach azul claro · interact azul · guide verde · patrol rojo · return ámbar · error magenta.

## 3. Layout por modo

### Researcher Mode (vista por defecto en desarrollo)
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
Panel WoZ: botones de respuestas predefinidas (por idioma), campo libre, "forzar estado", "disparar emergencia", "robot: parar / continuar".

### Passenger Mode
Pantalla completa, dos capas:
- Vista 3D en primera persona o seguimiento (controles: WASD/flechas o clic en suelo; opción "auto-seguir al robot" para participantes sin experiencia).
- **Pantalla del robot** espejada como panel kiosco (esquina inferior derecha, o a pantalla completa al interactuar): selector de idioma, "¿A dónde quieres ir?" (lista de destinos con iconos), consultas frecuentes (por guion), botón "Guíame" / "Parar", progreso del guiado (distancia restante; sin tiempo si el protocolo lo prohíbe).
- Sin HUD técnico; solo la instrucción de tarea del investigador en una banda superior neutra ("Tarea 2 de 5: llega al mostrador 850").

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

## 4. Componentes a diseñar en Fases 1–3
`ModeBar`, `DockPanel`, `SceneTree`, `Inspector`, `EventConsole`, `TaskCard`, `WozPanel`, `KioskScreen`, `LanguagePicker`, `DestinationList`, `GuidanceProgress`, `FleetTable`, `MiniMap`, `EmergencyControl`, `SchematicDisclaimer`.

## 5. Referencias de diseño (herramientas, no fuentes académicas)
Foxglove (paneles acoplables, consola, timeline) · RViz (árbol de displays + viewport) · Webots / Gazebo (árbol de escena + consola + controles ⏯ ×1 ×2) · CARLA / Isaac Sim (modos y HUD de telemetría). Solo como inspiración de patrones; no se copia ningún recurso.

## 6. Validación prevista
- Evaluación heurística sobre prototipos en Fases 3 y 4.
- Prueba de lectura del kiosco con participantes piloto internos (Fase 6).
