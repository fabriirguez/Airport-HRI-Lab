# Airport HRI Lab

Human-Robot Interaction & Usability Research Environment. Simulador web 3D para evaluar la interacción entre pasajeros y un robot de servicio aeroportuario, usando como sistema de referencia el robot autónomo de guía y patrulla desplegado en el Aeropuerto Internacional de Incheon en mayo de 2026 y como escenario una sección esquemática de una planta de la Terminal 4 de Adolfo Suárez Madrid-Barajas.

## Documentos clave
| Documento | Contenido |
|---|---|
| [CLAUDE.md](CLAUDE.md) | Reglas de desarrollo, rigor académico y trazabilidad |
| [PROJECT_SCOPE.md](PROJECT_SCOPE.md) | Alcance, modos, objetivos, no-objetivos |
| [SOURCE_REGISTER.md](SOURCE_REGISTER.md) | Registro de fuentes con estado de verificación |
| [ROBOT_SPECIFICATION.md](ROBOT_SPECIFICATION.md) | Hechos documentados vs supuestos de simulación |
| [DECISIONS.md](DECISIONS.md) | Registro de decisiones (ADR) |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Arquitectura modular |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Fases, criterios de aceptación y pruebas |
| [docs/phases/](docs/phases/) | Informes de fase |
| [docs/research/](docs/research/) | Estudios de recursos 3D, T4 y modelado del robot |
| [docs/design/UI_DESIGN_PROPOSAL.md](docs/design/UI_DESIGN_PROPOSAL.md) | Propuesta de interfaz |
| [docs/research/MODELING_PIPELINE_PROPOSAL.md](docs/research/MODELING_PIPELINE_PROPOSAL.md) | Propuesta de pipeline de modelado 3D (SVG→JSON, Blender, GLB, cámaras, benchmark) |
| [docs/academic/](docs/academic/) | Contexto académico, registro de fuentes del equipo de investigación y plantilla de fichas |

## Uso (bloque 1 de la Fase 1)
```
npm install --legacy-peer-deps   # npm 11.4 falla al resolver peers de vitest 5 sin esta opción
npm run floorplan:build          # SVG -> JSON + inventario + plano SVG
npm run typecheck && npm test    # tsc strict + vitest (20 pruebas)
```
Fuente geométrica única: `floorplans/t4-p2-checkin.svg` (elaboración propia) → `src/data/floorplans/t4-p2-checkin.json` → escena, grid de navegación (`src/sim/nav`) y plano 2D (`docs/floorplans/`). Ejes: x este, y sur (hacia el vial); 1 unidad = 1 m.

## Estado
Fase 0 cerrada (PR #1). Fase 1 · bloque 1 (sector P2 y navegación) entregado para revisión visual: [docs/phases/PHASE_1_BLOCK1_REPORT.md](docs/phases/PHASE_1_BLOCK1_REPORT.md).
