# ROADMAP — Fases, criterios de aceptación y pruebas

Regla: ninguna fase se inicia sin revisión del informe de la anterior. Cada criterio debe ser comprobable (comando, test o artefacto).

## Fase 0 — Fundación (ejecutada 2026-12-01)
Objetivo: validar arquitectura, recursos y fidelidad representativa antes de escribir la simulación.
| ID | Criterio de aceptación | Verificación |
|---|---|---|
| F0-1 | Repositorio git independiente con `CLAUDE.md`, `PROJECT_SCOPE.md`, `SOURCE_REGISTER.md`, `ROBOT_SPECIFICATION.md`, `DECISIONS.md` | `git status`, archivos presentes |
| F0-2 | Arquitectura modular y roadmap documentados | `docs/ARCHITECTURE.md`, `docs/ROADMAP.md` |
| F0-3 | Estudio de modelos 3D reutilizables con licencias | `docs/research/ASSETS_3D.md` |
| F0-4 | Referencias visuales y planos públicos de la T4 recopilados y evaluados | `docs/research/T4_REFERENCES.md`, `assets/reference/` |
| F0-5 | Estudio procedural vs Blender para el robot, con prototipo ejecutable | `docs/research/ROBOT_MODELING_STUDY.md`, `tools/robot-proto` genera GLB |
| F0-6 | Propuesta de interfaz profesional | `docs/design/UI_DESIGN_PROPOSAL.md` |
| F0-7 | Criterios de aceptación y pruebas definidos para todas las fases | este documento |
| F0-8 | Informe de fase con decisiones, recursos, estructura, limitaciones y propuesta de Fase 1 | `docs/phases/PHASE_0_REPORT.md` |

## Fase 1 — Esqueleto de aplicación y escenario esquemático
Objetivo: proyecto Vite/React/TS con infraestructura de pruebas, núcleo `sim/` mínimo y escena estática de la Planta 2 esquemática.
| ID | Criterio | Verificación |
|---|---|---|
| F1-1 | `npm run dev`, `npm run build`, `npm run typecheck`, `npm run lint`, `npm run test`, `npm run e2e` existen y pasan | salida de comandos en el informe |
| F1-2 | Reglas de dependencia entre capas aplicadas por ESLint (`sim/` sin React/Three) | lint falla con import prohibido (test de regresión) |
| F1-3 | `data/floorplans/t4-p2-schematic.json` validado con esquema zod; dimensiones parametrizadas (`width`, `length`, `cellSize`) | test unitario de esquema |
| F1-4 | Escena 3D renderiza suelo, islas de facturación (mostradores numerados 800–900), pilares en Y con gradiente de color, zona comercial, puntos de información, acceso a seguridad y núcleos verticales, a escala métrica | captura Playwright + test de presencia de objetos |
| F1-5 | Grid de ocupación generado desde el floorplan y A* con tests (ruta óptima, obstáculos, sin ruta) | Vitest |
| F1-6 | Cámara de investigación (órbita) y cámara cenital; HUD con etiqueta "representación esquemática" | E2E |
| F1-7 | Rendimiento ≥ 50 fps en portátil de desarrollo con la escena base | medición con stats, registrada en el informe |
| F1-8 | `SimClock` de paso fijo con pausa y velocidad; eventos `sim.clock.*` en el log | Vitest |

## Fase 2 — Robot arquetipo, locomoción y máquina de estados
| ID | Criterio | Verificación |
|---|---|---|
| F2-1 | Robot procedural en escena, construido desde `RobotParams`; cambiar parámetros cambia la geometría | test de componente + E2E |
| F2-2 | FSM `idle/approach/interact/guide/patrol/return/error` con transiciones válidas documentadas y testeadas | Vitest |
| F2-3 | Locomoción sobre ruta A*: velocidad ≤ `cruiseSpeed`, aceleración acotada, llegada con tolerancia 0,2 m | Vitest determinista |
| F2-4 | Evento `sim.robot.state_changed` y `sim.robot.pose` (muestreo configurable, p. ej. 5 Hz) en el log | Vitest |
| F2-5 | Zona social (radio `socialDistance`) visible como overlay y respetada al aproximarse a un pasajero | E2E + test |
| F2-6 | Transición guía → patrulla por evento de emergencia y retorno | Vitest + E2E |

## Fase 3 — Passenger Mode
| ID | Criterio | Verificación |
|---|---|---|
| F3-1 | Interfaz de kiosco en la pantalla del robot (y en panel 2D espejo): selección de idioma (ES/EN), destinos (POIs), consultas por guion | E2E |
| F3-2 | i18n por JSON; sin cadenas hardcodeadas en componentes (lint rule o test) | test |
| F3-3 | Flujo completo: elegir destino → robot guía → llegada → confirmación; eventos `participant.*` registrados con `t_sim` y `t_wall` | E2E |
| F3-4 | Cámara en primera persona / seguimiento para el participante, con controles mínimos y accesibles por teclado | E2E |
| F3-5 | Tareas definidas por el investigador aparecen al participante como instrucciones neutrales (sin puntuación ni gamificación) | revisión + E2E |

## Fase 4 — Researcher Mode
| ID | Criterio | Verificación |
|---|---|---|
| F4-1 | Configuración de sesión: ID de participante (anónimo), condición, idioma, parámetros del robot, lista de tareas; serializable a JSON | Vitest + E2E |
| F4-2 | Panel Wizard of Oz: enviar respuestas predefinidas o libres, forzar estados del robot, disparar emergencia; cada acción registrada como `researcher.*` | E2E |
| F4-3 | Registro de tiempos de tarea (inicio/fin/éxito/error) marcados por el investigador o por el sistema, distinguidos en el log | Vitest |
| F4-4 | Exportación CSV y JSON con columna `source`; CSV validado (escapes, cabecera estable) | Vitest + E2E de descarga |
| F4-5 | Reproducibilidad: misma semilla + misma configuración ⇒ mismas trayectorias del robot | Vitest |
| F4-6 | Diccionario de datos `docs/DATA_DICTIONARY.md` generado/actualizado | revisión |

## Fase 5 — Control Room Mode
| ID | Criterio | Verificación |
|---|---|---|
| F5-1 | Vista de supervisión: mapa 2D con posición/estado del robot, lista de eventos, indicador guía/patrulla | E2E |
| F5-2 | Botón de emergencia simulada → robot a patrulla → "retransmisión" representada como vista de cámara del robot (render secundario) | E2E |
| F5-3 | Todo registrado como `sim.*` / `researcher.*` | Vitest |

## Fase 6 — Validación, piloto técnico y empaquetado
| ID | Criterio | Verificación |
|---|---|---|
| F6-1 | Suite E2E cubre los tres modos; `npm run build` produce despliegue estático | CI local |
| F6-2 | Guía del investigador (`docs/RESEARCHER_GUIDE.md`) y protocolo de sesión de ejemplo | revisión |
| F6-3 | Piloto técnico interno (no participantes reales) documentado con incidencias | informe |
| F6-4 | Revisión Codex del código completo y hallazgos cerrados o registrados | informe |

## Extensiones (fuera de roadmap hasta decisión)
Voz (Web Speech API), pasajeros de fondo con comportamiento, exportación a formatos de análisis estadístico (long format), más idiomas, navmesh.
