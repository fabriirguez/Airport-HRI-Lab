# Informe de la fase D (documentación de ingeniería): arquitectura, interfaces y coherencia

**Fecha:** 2026-12-12.

**Estado:** entregada para revisión. La fase E no empieza sin autorización.

**Rama y PR:** `docs/presentacion-ingenieria`, PR #21 en borrador.

**Versión documentada:** `7976663`, etiqueta `final-2026-12-11`. La etiqueta no se ha movido y `src/` y `tests/` son idénticos a ella.

## 1. Objetivos y criterios de aceptación

| ID | Criterio (autorización de la fase D) | Resultado | Evidencia |
|---|---|---|---|
| D.1 | Comprobaciones explícitas de identificadores duplicados en el GLB y en la correspondencia con Blender, sin que la normalización oculte duplicados ni produzca emparejamientos ambiguos | cumplido. Se comprueban los grupos de nivel superior del GLB, los objetos de Blender (con su nombre original y el normalizado sin `.NNN`) y los nombres de malla de los GLB del robot. Resultado: identificadores únicos y emparejamiento uno a uno, 33/33 en A/B y 31/31 en facturación | `validation/t4/comparison.json` (`uniqueIdentifiers`, `identity`) · `validation/robot/comparison.json` (38/38) |
| D.1 | Regresiones negativas de duplicados y de ausencias: vidrio, paños, filas de cintas, postes, quioscos y desaparición completa de las mallas fusionadas | cumplido: los 10 casos se detectan con salida 1 y fila estructurada; el control con los archivos publicados da salida 0 | `validation/t4/integrity-regression.json` |
| D.1 | Sustituir las excepciones no controladas por resultados estructurados (elemento identificado, `ok: false`, salida no satisfactoria) | cumplido. Ya no hay accesos `[0]!` ni `.at(-1)!` a mallas que pueden faltar: cada ausencia es una fila con su elemento y su problema | `tools/docs/validation/t4-compare.ts` |
| D.1 | Mantener las regresiones y métricas anteriores | cumplido. Las métricas de C8 no cambian. **Una regresión de C8 tuvo que adaptarse** (§4.2) | §3 |
| D.2 | `ARCHITECTURE.md` conforme a `7976663`, con diagramas Mermaid y SVG de los 13 temas pedidos, derivados del código real | cumplido: la v1.0 tiene 13 diagramas ARQ-01…ARQ-13; la v0.1 se conserva en `technical/history/` | `docs/ARCHITECTURE.md` · `technical/diagrams/architecture/` |
| D.2 | Sin componentes, capacidades, transiciones ni algoritmos inexistentes | cumplido y **comprobado automáticamente** (166/166). Las máquinas de estados se comparan con las transiciones observadas al ejecutar la misión real, y una regresión con 16 errores introducidos a propósito los detecta todos | `validation/architecture-verification.json` · `validation/architecture-regression.json` |
| D.3 | Documentar los 8 elementos de interfaz pendientes: finalidad, archivo, funcionamiento, relación con la experimentación y evidencia | cumplido. Hay 15 capturas de la versión final: 7 reutilizadas del paquete de medios de `7976663` y 8 nuevas, hechas con el `dist` de `7976663` con el árbol limpio | `technical/interfaces/README.md` · `technical/interfaces/captures/` |
| D.3 | 94/94 con evidencia válida, sin enlaces genéricos, exclusiones injustificadas ni reclasificaciones artificiales | cumplido: **94/94**. Cada elemento enlaza a su propio apartado, con el ancla comprobada, y a sus capturas. Solo la columna de modelo pasa a «no aplica», porque son interfaces HTML sin modelo 3D. No se ha excluido ni reclasificado ningún elemento | `validation/COVERAGE.md` |
| D.4 | Actualizar lo obsoleto de `ROBOT_SPECIFICATION.md` y de los documentos de la auditoría, conservando el historial y distinguiendo especificación inicial, implementación efectiva y limitaciones | cumplido (§2) | §2 |
| D.4 | No modificar la memoria; notas independientes para Claude Desktop | cumplido | `docs/academic/NOTAS_FASE_D_PARA_CLAUDE_DESKTOP.md` |
| D.4 | Mantener T4-OBS-3 y la distinción entre `8a91a40` y `7976663` | cumplido. La nota se precisa: en `8a91a40` no existen las vistas C01, C09 ni C10; se comprueba con Git | `technical/t4/T4-OBS-3_NOTA.md` · ARQ-13 (C-2, C-3) |
| D.4 | No presentar sensores, reconocimiento de voz ni capacidades no implementadas | cumplido. `ARCHITECTURE.md` §15 y `ROBOT_SPECIFICATION.md` §5.3 lo enumeran como inexistente, y el verificador exige que cada símbolo nombrado exista en el código | — |
| D.5 | Validaciones, referencias, diagramas, cobertura, manifiesto, `typecheck`, pruebas e invariantes | cumplido (§3) | §3 |
| D.5 | Release privada y modelos sin cambios; PR en borrador; etiqueta intacta; sin E2E porque el simulador no cambia | cumplido. Los hashes de la release no cambian (`--bboxes-only` no toca el `.blend`) | `technical/models/t4/release.json` |

## 2. Cambios realizados

Solo cambian archivos de `docs/`, `tools/docs/` y documentos de la raíz. No cambian `src/`, `tests/`, `floorplans/`, `package.json` ni la configuración. Las invariantes se cumplen (§3).

### D.1 · Validación T4

**`validation/glb.ts`:**
- `glbTopGroups()` devuelve los grupos y los problemas de identificador: raíz ausente o repetida, nombre con la forma `Node_<índice>` y duplicados, que se retiran del emparejamiento;
- la nueva función `glbMeshNameIssues()` detecta mallas sin nombre o con nombre repetido.

**Blender (`blender/build_t4_blend.py` y `t4/blender.ts`):**
- se registran los objetos de nivel superior de cada importación (`topObjects`), con su nombre original y el normalizado;
- el modo `--bboxes-only` escribe solo `blender_bboxes.json`. Así se obtienen las cajas sin regenerar ni el `.blend` ni la release.

**`validation/t4-compare.ts`:**
- **Emparejamiento con Blender.** Se hace por el nombre normalizado y solo cuando es único. Los demás casos dan un problema explícito: falta en Blender, emparejamiento ambiguo, sobra en Blender o caja distinta.
- **Elementos del plano.** El paño del vidrio, las mallas fusionadas de cuerpos de quiosco y de cintas de cada bloque, cada fila y cada poste se identifican por su geometría. Cuando faltan, se genera una fila estructurada.
- **Postes.** Se exige que estén por encima de 0,94 m, para que los extremos de las cintas, a 0,925 m, no oculten un poste ausente.
- **Nueva comprobación** `uniqueIdentifiers`.

**`validation/robot-compare.ts`:** se añaden nombres de malla únicos en cada GLB del robot y la comprobación de piezas de Blender sin renombrar por duplicado.

**Regresión nueva:** `validation/tests/t4-integrity.regression.ts`.

### D.2 · Arquitectura

**Documento.** `docs/ARCHITECTURE.md` pasa a la v1.0: 17 apartados, tablas de transiciones y de mensajes, y enlaces a líneas del código con el identificador comprobado. La v0.1 se conserva literal en `technical/history/ARCHITECTURE_v0.1.md`.

**Diagramas** (`technical/diagrams/architecture/ARQ-01…13`, `.mmd` y `.svg`):
- arquitectura general, capas, flujo de información y ventanas;
- máquina de estados del robot, pantallas del panel y navegación A*;
- cinemática y seguimiento, ciclo de la sesión, y eventos y exportación;
- secuencia C09, reproducción C10 y casos C01–C10.

**Herramientas:**
- `diagrams/explore-mission.ts` ejecuta la misión real con semilla fija en seis configuraciones. En modo `ui` solo pulsa los botones que muestra el panel; en modo `api` llama a los métodos en cualquier estado. Registra cada transición con los métodos y los eventos que la producen.
- `diagrams/verify-architecture.ts` hace 166 comprobaciones; `diagrams/embed-architecture.ts` incrusta los diagramas en el documento.
- Regresión `validation/tests/architecture-diagrams.regression.ts`.
- `lib/markdown.ts` reúne las comprobaciones de enlaces, anclas y `#Lnn`; también la usa la matriz de cobertura.

### D.3 · Interfaces

**Documentación y capturas:**
- `technical/interfaces/README.md`: una ficha por elemento (UI.kiosk, UI.taskCard, UI.disclaimer, UI.controls, UI.researcher, UI.operator, UI.replay y UI.inspect);
- `technical/interfaces/captures/`: 15 JPEG, 2,2 MB en total.

**Herramienta.** `apps/captures.ts`:
- verifica el sello del `dist`: commit `79766630…`, `treeClean`;
- reutiliza las capturas válidas;
- hace las nuevas con Playwright siguiendo los pasos de las pruebas E2E: C09 con el operador, el pasajero y el investigador en el mismo contexto; la reproducción con la sesión de muestra; y la inspección.

**Cobertura.** `traceability/links.json` se actualiza, y `build-coverage.ts` muestra «no aplica» en la columna de modelo y comprueba las anclas.

### D.4 · Coherencia

**`ROBOT_SPECIFICATION.md` §5:**
- §5.1 conserva sin cambios la especificación inicial, con una nota;
- §5.2 recoge la implementación efectiva, con dónde está en el código y su decisión: envolvente, velocidad, aceleración y deceleración, huella, distancia social (no implementada), pantalla, estados, patrulla (no implementada), idiomas, respuestas y registro de parámetros;
- §5.3 enumera las limitaciones.

**`docs/TRACEABILITY.md`:**
- el segundo apartado «4» pasa a ser el 5;
- la nota de §3 aclara que la patrulla no está en el catálogo de 32 estados ni en el código;
- se explica la correspondencia de `sim.pose` y `sim.follow.lost` con los nombres reales;
- no cambia ningún estado.

**`docs/ROADMAP.md`:** notas a F1-1, F1-4, F1-5, F1-8 y F1-9, cuya redacción inicial no coincide con la implementación. Los estados no cambian.

**`docs/DATA_DICTIONARY.md`:** tres filas corregidas:
- los valores de `meta.condition`;
- la deceleración, que es el doble de `accel`;
- la quinta categoría de C09, `off_task`.

La prueba `dataDictionary.test.ts` sigue en verde.

**Auditoría:**
- `technical/AUDIT.md` lleva anotaciones de lo corregido;
- en `audit/verify-audit.ts`, la comprobación D-1 informa ahora de la corrección, que antes seguía dando «desactualizado».

**`docs/floorplans/README.md`.** Documenta la procedencia de las figuras. La nueva `audit/floorplan-previews.ts` comprueba, sin regenerarlos, que cada PNG corresponde a su SVG: IoU de tinta entre 0,982 y 0,999.

**Otros documentos:**
- `technical/t4/T4-OBS-3_NOTA.md`: precisión sobre las versiones;
- `docs/academic/NOTAS_FASE_D_PARA_CLAUDE_DESKTOP.md`: notas nuevas para Claude Desktop.

### D.5 · Entrega

- **Índices:** `technical/README.md` (tabla de fases y documentación anotada), `TOOLS.md`, `validation/README.md`, `diagrams/README.md` y `tools/docs/README.md`.
- **Herramienta nueva:** `validation/references.ts`, que comprueba los enlaces de todo el Markdown.
- **Determinismo:** `validation/determinism.ts` incluye ahora la verificación de arquitectura, su regresión y la de referencias.
- **Tamaño.** La fase D añade **3,46 MB** al árbol versionado: 15 capturas JPEG (2,2 MB), 13 SVG de diagramas (0,9 MB) y JSON de validación.
  - Sobre la etiqueta final, el total pasa de 28,5 MB (fases A–C, tamaño aceptado por Work en C8) a **31,9 MB**.
  - No se ha configurado LFS ni se ha tocado la release privada. Se somete a Work.

## 3. Pruebas ejecutadas

| Prueba | Resultado |
|---|---|
| `node --no-warnings tools/docs/lib/invariants.ts` | etiqueta → `79766630b437…`; `git diff final-2026-12-11 -- src tests package.json … floorplans` **vacío**; `assets/reference-private` sin archivos versionados |
| `npm run typecheck` | sin errores |
| `npx vitest run` | **22 archivos, 252/252 pruebas** (incluidas `dataDictionary` y `stateCatalogue`) |
| `validation/t4-compare.ts` | glTF completo, 0 errores y 0 avisos en los 3 GLB · identificadores únicos · plano ↔ escena 62/62 · escena ↔ Blender 33/33 y 31/31 · IoU 0,9994 y 0,9924 · obstáculos macizos cubiertos · rejillas y rutas iguales a la referencia: **APROBADO (8/8)** |
| `validation/robot-compare.ts` | **38/38** (14 comprobaciones nuevas de nombres únicos; las métricas de C8 no cambian: IoU 0,9995, 0,9993 y 0,9984) |
| `tests/t4-integrity.regression.ts` | **REGRESIÓN OK**: 10 alteraciones detectadas con fila estructurada y salida 1, y el control da salida 0. La misma utilidad detecta el nombre `plinth` duplicado en el robot |
| `tests/t4-blender.regression.ts` | **REGRESIÓN OK** tras adaptarla (§4.2): sin cubierta → «FALTAN: roof»; sin `Node_198` → «FALTAN: Node_198»; publicado → salida 0 |
| `tests/gltf-validation`, `hlr-chain` y `pdf-scale` | **REGRESIÓN OK** las tres |
| `diagrams/verify-architecture.ts` | **166/166**: 45 tipos de evento, 9 mensajes y 7 operaciones del operador. Transiciones que solo admite la API: `choose→guiding` y `confirm→guiding` con `resumeRobot` (ARQ-OBS-1) |
| `tests/architecture-diagrams.regression.ts` | **REGRESIÓN OK**: 16 errores introducidos, todos detectados con la comprobación esperada; el control da salida 0 |
| `traceability/build-coverage.ts` | **94 elementos · cubierto 94** (antes 86 + 8 «pendiente D») |
| `audit/verify-audit.ts` | 28 comprobaciones · 0 discrepancias |
| `audit/floorplan-previews.ts` | 4 PNG: IoU de tinta 0,9989, 0,9823, 0,9976 y 0,9830; diferencia media 0,02–0,14/255 |
| `validation/determinism.ts` (sin navegador ni Blender) | **43/43** recursos geométricos regenerados e **idénticos**. Los 9 de navegador y Blender no se regeneran, por diseño, como en C8 |
| `validation/references.ts` (ejecución final) | 77 archivos · 1128 enlaces · **0 rotos** |
| `validation/manifest-check.ts` | 242 salidas (3 en la release privada) · 1349 entradas con hash · 29 entradas por referencia de Git · **0 discrepancias** |

No se repite la batería E2E: el simulador no cambia. Las capturas nuevas se hicieron con el `dist` de `7976663`, sin compilar nada nuevo.

## 4. Hallazgos y decisiones de implementación

1. **ARQ-OBS-1 · Transiciones que admite la API pero no el panel.**
   - **Qué se observó.** Ejecutando `MissionSim` con llamadas directas, `resumeRobot()` lleva de `choose` o de `confirm` a `guiding` cuando el robot está en pausa, o esperando con la distancia recuperada.
   - **Por qué no ocurre en la aplicación.** El panel no ofrece «Reanudar» en esas pantallas, así que el participante no puede producirlas.
   - **Tratamiento.** Se documenta en `ARCHITECTURE.md` §7 sin corregirla, porque `src/` está congelado. Los diagramas muestran lo que permite la aplicación.

2. **Regresión de C8 desactualizada por D.1.** Al pasar el emparejamiento con Blender a `topObjects` (D.1), la regresión `t4-blender` de C8 seguía quitando el grupo solo del campo `groups`, que ya no se usa para emparejar. Dejó de fallar con el grupo ausente.
   - **Cómo se detectó.** Al volver a ejecutar todas las regresiones en D.5.
   - **Corrección.** La regresión quita ahora el grupo de los dos campos, como haría una importación real sin ese grupo, y vuelve a detectarlo.
   - **El comparador estaba bien:** con el grupo ausente de `topObjects` detecta «falta en la importación».

3. **Anclas de encabezados con enlaces.** El cálculo de anclas usaba el texto Markdown en bruto. GitHub usa el texto ya renderizado, así que un encabezado con un enlace daba un ancla distinta, y dos anclas correctas de `models/README.md` parecían rotas. Se corrige en `lib/markdown.ts`, que además ignora las líneas `#` dentro de bloques de código.

4. **Disposición de los diagramas de estados.** Se dibujan de arriba abajo, porque de izquierda a derecha medían más de 2900 px de ancho. Se intentó forzar el orden C01–C10 en ARQ-13 con enlaces invisibles, pero empeoraba la disposición y se descartó.

5. **Binarios visuales.** La ejecución de determinismo regenera los PDF y PNG de las láminas. Los 30 cuyo SVG no cambió (29 de las láminas y VAL-ROB-001) se restauran a la copia versionada y el manifiesto apunta a ella, como en B7 y C8. Ninguna lámina ha cambiado de contenido en la fase D.

6. **Procedencia en el manifiesto.** Los generadores que cambian en la fase D quedan registrados como entrada por referencia de Git, con la versión que produjo cada recurso, y no con su hash actual. Solo se hace cuando el hash registrado es exactamente el de esa versión, sin regenerar nada:
   - `blender/build_t4_blend.py` y `t4/blender.ts` (cambiados en D1) → `c1c5c6e`, para las máscaras, los renders de Cycles y el `.blend` de la release. Volver a ejecutar Blender cambiaría la release.
   - `apps/captures.ts` → D3 (`5963548`), para las 15 capturas. El archivo del paquete de medios, que está fuera del repositorio, pasa de `sources` a `params.externalSource`, con su SHA-256.

7. **Lo que no se ha tocado.**
   - `DECISIONS.md` y los estados de TRACEABILITY y ROADMAP: los cambios se proponen en §5.
   - La memoria académica.
   - El README, que corresponde a la fase E.
   - Los comentarios contradictorios de `conceptB.ts`: están en `src/` y ya figuran como OBS-3 en `robot/OBSERVATIONS.md`.

## 5. Propuestas para Work (no aplicadas)

1. **Estados de D-001 a D-012.** Siguen como «propuesta». Esto es lo que muestra el repositorio de `7976663`. Work decide el estado de cada una.

   | Decisión | Lo que se observa | Estado que podría corresponder |
   |---|---|---|
   | D-001 Repositorio y fases | repositorio propio, informes por fase | aplicada |
   | D-002 Stack y versiones | React 19, R3F 9, three 0.187, Vite 8, Zustand 5, Vitest 5 y Playwright 1.65. TypeScript es la **5.9**, no la 7; la propia decisión preveía degradar una versión mayor | aplicada con TypeScript 5 |
   | D-003 Sin backend, persistencia local | sin backend y con exportación en el cliente, pero **sin IndexedDB ni localStorage**: la sesión vive en memoria y se descarga | aplicada en parte |
   | D-004 Escenario de unos 180 × 72 m | sector de 144 × 80 m tras D-014, D-017 y D-021 | sustituida |
   | D-005 Arquetipo parametrizado | parámetros exportados en `params`; valores distintos de los iniciales (`ROBOT_SPECIFICATION.md` §5.2) | aplicada con otros valores |
   | D-006 Estados y patrulla | otros estados y sin patrulla (D-019, D-031) | sustituida |
   | D-007 Guion y Mago de Oz | flujo fijo de pantallas y Mago de Oz con guion cerrado (D-033); sin árbol de diálogo multilingüe | aplicada en parte |
   | D-008 `sim.*` / `participant.*` | actores sin `sim.*`; `t_elapsed` en lugar de `t_sim`; columna `origin` | sustituida por el modelo de actores |
   | D-009 Idiomas | solo español en la interfaz | no aplicada |
   | D-010 Rejilla y A* | A* propio determinista, con celda de **0,25 m** en lugar de 0,5 m | aplicada con otra celda |
   | D-011 Robot procedural | robot procedural en código; diseño B (D-024, D-025) | aplicada (diseño sustituido) |
   | D-012 Idioma de la documentación | documentación en español y código en inglés | aplicada |
2. **D-015.** Figura «abierta» en `DECISIONS.md` y «aplicada» en `assets/MANIFEST.md`. La decisión es de Fabricio.
3. **Erratas o adendas:**
   - D-033 dice «cuatro categorías», pero el guion `c09-v2` tiene cinco;
   - D-030 cita 23 tipos de evento y D-032 23 fichas, que eran las cifras de su bloque; hoy son 45 tipos y 32 fichas.
4. **R9** (controles del moderador). `TRACEABILITY.md` §5 lo da por «Implementado», pero su criterio F2-4 está «Parcial» en el ROADMAP porque faltan las notas con marca temporal y el salto a una marca. Se propone «Parcial».

## 6. Limitaciones

- **Cobertura de las máquinas de estados.** Se comprueban por exploración aleatoria con semilla fija: 54 000 acciones por modo. Es una evidencia fuerte de que no faltan transiciones alcanzables, pero no una demostración exhaustiva. La lectura del código coincide con lo observado.
- **`robot.no_route`.** No aparece en la exploración: con los datos reales siempre hay ruta. Se documenta por el código.
- **SVG de los diagramas.** Los genera Mermaid en Chrome y dependen de las fuentes del navegador (clase `visual`). GitHub dibuja la fuente Mermaid con su propio estilo.
- **Capturas de interfaces.** Las nuevas se hicieron con Chrome visible en este Mac. Las reutilizadas proceden de un paquete externo al repositorio, cuyo hash queda en el manifiesto.
- **Vistas previas de `docs/floorplans/`.** Se ha medido que corresponden a su SVG, pero la herramienta y las fuentes con que se rasterizaron siguen sin conocerse.

## 7. Siguientes pasos

- **Fase E**, pendiente de autorización: identidad visual, presentación profesional del repositorio y README bilingüe. El README actual sigue con el estado del bloque 3, como señaló la auditoría.
- Decisión de Work sobre las propuestas de §5.

## Commits

| Commit | Contenido |
|---|---|
| D1 | Validación T4: identificadores únicos, ausencias estructuradas y regresión de integridad; correspondencia con Blender por objeto |
| D2 | Arquitectura v1.0: 13 diagramas, explorador de la misión, verificador y regresión |
| D3 | Interfaces HTML: fichas, capturas de la versión final y cobertura 94/94 |
| D4 | Coherencia: `ROBOT_SPECIFICATION.md` §5, TRACEABILITY, ROADMAP, DATA_DICTIONARY, auditoría, figuras del plano y notas para Claude Desktop |
| D5 | Índices, referencias, adaptación de la regresión de C8, manifiesto, determinismo y este informe |
