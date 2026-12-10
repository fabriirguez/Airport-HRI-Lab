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

## Arranque
Requisitos: Node ≥ 23.6 y Google Chrome (las pruebas E2E usan el Chrome del sistema; no descargan navegadores).
```
npm install --legacy-peer-deps   # npm 11.4 falla al resolver peers de vitest 5 sin esta opción
npm run dev                      # http://localhost:5173  → vista del pasajero
                                 # http://localhost:5173/?view=researcher → vista del investigador (otra ventana)
```
Para la sesión, abre las dos vistas en **ventanas distintas** del mismo navegador: la del pasajero ejecuta la simulación y la del investigador la observa mediante un canal local (`BroadcastChannel`, sin red). Solo puede haber **una** ventana de pasajero activa; una segunda muestra un aviso. Recargar la del pasajero empieza una sesión nueva: el investigador se vincula a ella y guarda la anterior en «Sesiones anteriores» (descargable). Si la ventana del pasajero se cierra, el investigador ofrece «Descargar la última sesión». Los tiempos exportados distinguen simulación (`t_elapsed`) y tiempo real (`t_real`); ver D-019.

**Pasajero:** pulsa «Empezar» (hasta entonces no se puede caminar; regla del protocolo desde `0.3.0-b8`, la versión académica `8a91a40` lo permitía), acércate al robot (ya está a 2,5 m), usa su pantalla: «Pedir ayuda» → «Mostrador A» → «Guíame», y síguelo. Cuando el robot llega muestra «Mostrador A · Te espero aquí»; «Has llegado ✓» solo aparece cuando el pasajero pasa 3 s en la zona de espera (D-019, D-025). Controles: W/S o ↑/↓ avanzar, A/D o ←/→ girar, Q/E o Mayús + ←/→ paso lateral, V para observar al robot sin moverte (vuelve con V). La pantalla del robot solo responde a menos de 4 m.
**Robot (D-024, D-025):** la misión usa el diseño propio B «Compañero». El explorador `http://localhost:5173/?view=robot-concepts` muestra sus seis aspectos junto a la propuesta A, y `&board=A|B` muestra las láminas.
**Facturación realista (D-028):** `http://localhost:5173/?scenario=facturacion` abre la primera versión jugable: tarjeta de embarque simulada (vuelos ficticios ZM 2041 a Londres, ZM 2043 a París, que comparte cola, y ZK 1187 a Lisboa), panel de facturación en la boca de AC-2 (tecla **F** para leerlo), carteles de isla y de bloque con los rangos, números en todos los puestos y Compañero, que confirma el vuelo y guía a la entrada de la cola de sus mostradores. Tareas: `&task=T-ZM2041` (bloque 796–799, R3), `&task=T-ZK1187` (bloque 840–843, R4) y `&task=T-D785` (un puesto concreto). Sin `scenario` se abre el escenario A/B de la defensa. Vuelos, compañías y numeración: `src/data/checkin/t4-p2.checkin.json` (numeración didáctica, ver `docs/research/T4_CHECKIN_NUMBERING.md`).
**Investigador:** estado del intento, posiciones separadas de robot y pasajero (isométrica y mapa 2D), eventos, y botones «Marcar ayuda», «Marcar abandono», «Reiniciar intento», «Exportar JSON» y «CSV: eventos · poses · intentos». Muestra la compilación (commit, fecha UTC, estado del árbol) y el hash de la configuración efectiva de la sesión.

Parámetros de URL de la vista del pasajero: `task=T-A|T-B`, `participant=P-01`, `type=demo|pilot|study`, `speed=1..16` (solo pruebas: queda registrado y fuerza `sessionType=demo`) y `shortcuts=off` (empieza sin atajos de una tecla; bloque 8).
**Condiciones del bloque 7 (D-031):** `following=adaptive` (el robot espera si el pasajero se queda a más de 6 m durante 2 s; «Reanudar» tras volver a 3 m o menos durante 1 s) y `collisions=on` (sin solapamiento; el robot se detiene ante el pasajero). Por defecto: guiado fijo y sin colisiones, como en la misión histórica. La vista del investigador muestra las condiciones de la sesión.
Las sesiones exportadas (`airport-hri-lab/session@0.2`, bloque 6) llevan la **compilación** (`meta.build`: commit completo, fecha UTC, árbol limpio o con cambios) y la **configuración efectiva** (`meta.config`: hashes SHA-256 de escenario, plano, facturación y parámetros). `meta.appVersion` (`0.4.0-b9` desde el bloque 9; `0.3.0-b8` en el bloque 8; antes `0.2.3-rehearsal.1`) queda como etiqueta legible. Campos y columnas: `docs/DATA_DICTIONARY.md`. Para convertir archivos JSON ya exportados, también `session@0.1`, a CSV: `node --no-warnings tools/export/session-to-csv.ts <sesión.json> [--out <carpeta>]`. La versión medida en el ensayo de la defensa está etiquetada como `defense-rehearsal-2026-12-03` (D-027).
**Teclado y accesibilidad (bloque 8, D-032):** todo el recorrido funciona con teclado: Tab para llegar a un botón, Intro o Espacio para pulsarlo, W/A/S/D para caminar, F para el panel de facturación y Esc para cerrarlo. Tras cada cambio de pantalla el foco queda en el panel del robot y el siguiente Tab llega a su primer botón. Los atajos de una tecla (W/A/S/D, Q/E, F, V) se pueden desactivar con la casilla de los controles o con `?shortcuts=off`; quedan las flechas, Mayús + ←/→ para el paso lateral y los botones. La revisión de accesibilidad es **acotada**: declara qué criterios de WCAG 2.2 se examinaron y no afirma conformidad (`docs/phases/PHASE_2_BLOCK8_REPORT.md`).
**Mago de Oz, C09 (bloque 9, D-033):** abre la vista del pasajero con `?mode=wizard` (solo misión A/B, tarea T-A, guiado fijo y colisiones desactivadas) y, en **otra ventana que el participante no vea**, `?view=operator`. El participante pide ayuda de viva voz; el operador la escucha en la sala, marca a mano el inicio y el fin del turno, transcribe, clasifica y elige una respuesta del guion cerrado (`src/data/wizard/c09.script.json`, `c09-v2`), que aparece escrita en la pantalla del robot; la vista del pasajero confirma cuándo queda pintada en su panel. «Guíame» lo pulsa siempre el participante. Sin reconocimiento de voz ni LLM: la voz es simulada. `test=automated` marca las sesiones de pruebas automáticas. Sesión de ejemplo: `docs/samples/c09/`.
**Reproducción de sesiones, C10 (bloque 10, D-034):** `?view=replay` carga un JSON exportado (0.1 o 0.2) y lo reproduce: «Reproducir» / «Pausa», velocidad, barra de instante, salto al evento anterior o siguiente y lista de eventos. Reconstruye en cada instante la pantalla del robot con su mensaje, el estado del robot, el intento y las poses (exactas en cada muestra de 200 ms, interpoladas entre muestras). Lo que el archivo no registra se declara: la ruta planificada, el temporizador de espera y la distancia restante exacta (estimada en línea recta). Es local: el archivo no sale del navegador. Sesiones de ejemplo: `docs/samples/c09/` y `docs/samples/c10/`.
**Modo de inspección (bloque 8):** `?view=inspect` abre el índice del catálogo de estados y `?view=inspect&state=ST-07` abre un estado concreto, con la escena 3D, el robot B y la vista «sin color». No es una sesión: no registra datos ni se comunica con el investigador. El catálogo `docs/STATE_CATALOGUE.md` se genera con `npm run catalogue`.
La vista del investigador agrupa la terminal en pocas llamadas de dibujo (D-026). `?view=researcher&batch=off` la dibuja sin agrupar, solo para la prueba de paridad.

```
npm run build && npm run preview # versión estática, sin red, como en el aula
npm run typecheck && npm test    # tsc strict + vitest (246 pruebas)
npm run e2e                      # Playwright sobre la build de producción (122 pruebas, capturas en docs/screenshots/)
npm run floorplan:build          # SVG → JSON + inventario + plano 2D + figura de rutas
node --no-warnings tools/bench/defense-rehearsal.ts http://127.0.0.1:4173 2   # ensayo de defensa con GPU real (Chrome visible; requiere preview)
```
Fuente geométrica única: `floorplans/t4-p2-checkin.svg` → `src/data/floorplans/t4-p2-checkin.json` → escena 3D, navegación y mapa 2D. Ejes del plano: x este, y sur; en 3D, y del plano → z.

## Estado
Fase 0 y bloques 1–2 de la Fase 1 cerrados (PR #1–#3). Comparación visual y escala documental cerradas (PR #4, D-021). Bloque 3 (activación del plano v2) en revisión: [docs/phases/PHASE_1_BLOCK3_REPORT.md](docs/phases/PHASE_1_BLOCK3_REPORT.md).
