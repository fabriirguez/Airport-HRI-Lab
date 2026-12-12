# Diagramas

Fuentes Mermaid (`.mmd`), que GitHub dibuja directamente, y su versión SVG generada con `tools/docs/diagrams/render-mermaid.ts`.

## Arquitectura de software (fase D, versión `7976663`)

Los trece diagramas están en [architecture/](architecture/) y se explican en [docs/ARCHITECTURE.md](../../ARCHITECTURE.md), donde aparecen incrustados.

**Cómo se verifican.** `tools/docs/diagrams/verify-architecture.ts` los comprueba contra el código y ejecuta la misión real para las máquinas de estados. Escribe el resultado en [validation/architecture-verification.json](../validation/architecture-verification.json). La regresión negativa que demuestra que detecta errores está en [validation/architecture-regression.json](../validation/architecture-regression.json).

| ID | Diagrama | Fuente | SVG |
|---|---|---|---|
| ARQ-01 | Arquitectura general | [mmd](architecture/ARQ-01-general.mmd) | [svg](architecture/ARQ-01-general.svg) |
| ARQ-02 | Capas y dependencias reales | [mmd](architecture/ARQ-02-layers.mmd) | [svg](architecture/ARQ-02-layers.svg) |
| ARQ-03 | Flujo de información | [mmd](architecture/ARQ-03-information-flow.mmd) | [svg](architecture/ARQ-03-information-flow.svg) |
| ARQ-04 | Comunicación entre ventanas | [mmd](architecture/ARQ-04-windows.mmd) | [svg](architecture/ARQ-04-windows.svg) |
| ARQ-05 | Máquina de estados del robot | [mmd](architecture/ARQ-05-robot-fsm.mmd) | [svg](architecture/ARQ-05-robot-fsm.svg) |
| ARQ-06 | Pantallas del panel del pasajero | [mmd](architecture/ARQ-06-panel-fsm.mmd) | [svg](architecture/ARQ-06-panel-fsm.svg) |
| ARQ-07 | Navegación A* y entorno | [mmd](architecture/ARQ-07-navigation.mmd) | [svg](architecture/ARQ-07-navigation.svg) |
| ARQ-08 | Cinemática y seguimiento adaptativo | [mmd](architecture/ARQ-08-kinematics-following.mmd) | [svg](architecture/ARQ-08-kinematics-following.svg) |
| ARQ-09 | Ciclo de vida de la sesión | [mmd](architecture/ARQ-09-session-lifecycle.mmd) | [svg](architecture/ARQ-09-session-lifecycle.svg) |
| ARQ-10 | Eventos, métricas y exportación | [mmd](architecture/ARQ-10-events-export.mmd) | [svg](architecture/ARQ-10-events-export.svg) |
| ARQ-11 | Secuencia C09 «Mago de Oz» | [mmd](architecture/ARQ-11-c09-sequence.mmd) | [svg](architecture/ARQ-11-c09-sequence.svg) |
| ARQ-12 | Reproducción C10 | [mmd](architecture/ARQ-12-c10-replay.mmd) | [svg](architecture/ARQ-12-c10-replay.svg) |
| ARQ-13 | Casos C01–C10 e implementación | [mmd](architecture/ARQ-13-cases.mmd) | [svg](architecture/ARQ-13-cases.svg) |

## Robot

[robot-functional-architecture.mmd](robot-functional-architecture.mmd) contiene la arquitectura funcional del robot, en capas: lo implementado, lo no modelado, lo documentado del robot de Incheon y las propuestas. Se dibuja en la lámina ROB-008 (fase B).
