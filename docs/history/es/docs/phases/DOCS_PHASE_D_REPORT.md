# Informe de la fase D (documentación de ingeniería): arquitectura, interfaces y coherencia

**Fecha:** 2026-12-12.

**Estado:** entregada para revisión tras **D6**, que corrige los 28 hallazgos de una revisión independiente (§8). La fase E no empieza sin autorización.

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
- `technical/interfaces/captures/`: 15 JPEG, 2,2 MiB en total.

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
- la deceleración. *D6: esta corrección de D4 era errónea: decía que la deceleración era el doble de `accel`. Al llegar, el robot frena a `accel`, y el doble es solo un tope. D6 la rehace (§8, H01);*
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
- **Tamaño.** La fase D (D1–D5) añade **3,46 MiB** al árbol versionado: 15 capturas JPEG (2,2 MiB), 13 SVG de diagramas (0,9 MiB) y JSON de validación.
  - Sobre la etiqueta final, el total pasa de 28,5 MiB (fases A–C, tamaño aceptado por Work en C8) a **31,9 MiB**.
  - *D6: estas cifras se publicaron antes con la unidad «MB», pero eran MiB (H14). El valor definitivo tras D6 está en §8.*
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
   | D-006 Estados y patrulla | otros estados y sin patrulla (D-031). *D6: antes citaba también D-019, que no define estados* | sustituida |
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

## 8. D6 · Correcciones de la revisión independiente

**Origen.** Codex no pudo revisar la fase D porque se agotó su cuota de uso. A petición de Fabricio, Claude Code hizo una revisión independiente con tres revisores separados (validación T4, arquitectura y hechos de la documentación), y comprobó cada hallazgo en el código.

**Qué encontró.** 28 problemas reales:
- 15 de contenido: afirmaciones falsas o imprecisas;
- 9 huecos de la validación T4 (D1);
- 4 huecos del verificador de arquitectura (D2).

Fabricio aprobó corregirlos todos en D6.

**Cómo se demuestra cada corrección.**
1. Las regresiones añaden un caso por hueco.
2. Cada caso nuevo se ejecuta también con la herramienta tal como estaba al final de D5 (`8b4ef35`), sobre los diagramas o entradas de esa versión con el mismo defecto (`tools/docs/lib/before.ts`).
3. Así queda registrado que el defecto pasaba antes, que ahora falla por el motivo esperado y que el caso válido sigue pasando.

No se ha ajustado ninguna tolerancia ni criterio para obtener resultados. La única tolerancia nueva es la de la deceleración medida, ±0,05 m/s², fijada antes de medir; la de los anillos de espera pasa de 10 mm a 1 mm, la de todos los demás elementos.

### 8.1 Matriz D6

| ID | Hallazgo | Archivos afectados | Corrección | Evidencia | Estado |
|---|---|---|---|---|---|
| H01 | El robot «frena a 1,0 m/s²»: falso. Al llegar frena a 0,5 m/s² (perfil `√(2·a·d)`); 1,0 m/s² es solo el tope | `ROBOT_SPECIFICATION.md` §5.2, `DATA_DICTIONARY.md`, notas para Claude Desktop, ARQ-08, `ARCHITECTURE.md` §9, `AUDIT.md`; de la fase B: `robot/CAPABILITIES.md`, `robot-functional-architecture.mmd` y ROB-008 (rev. B) | texto corregido en todos, con nota del cambio; ROB-008 pasa a la revisión B | deceleración **medida** con `RobotController` en el verificador: mediana de llegada 0,512 m/s², máx. 0,617; pausa 1,0. Caso `old-deceleration`: antes pasaba, ahora F-1 | corregido |
| H02 | «No hay reanudación automática tras un bloqueo»: falso | `ARCHITECTURE.md` §6 | `blocked → guide` documentada como automática; columna «Tipo» | `mission.ts:551-552`; arista «automática · step() · robot.unblocked» verificada por R-3 | corregido |
| H03 | «La inspección no ejecuta pasos»: falso | `ARCHITECTURE.md` §2, ARQ-01 | las recetas ejecutan `step()` | `stateCatalogue.ts:32-33`, enlace `#L32` verificado (M-3) | corregido |
| H04 | «Solo en `7976663`» para C01, C09 y C10: inexacto | ARQ-13, `ARCHITECTURE.md` §14, notas para Claude Desktop, `T4-OBS-3_NOTA.md` | «no en `8a91a40`, desde el bloque N» | C-2 comprueba con Git el commit que añadió cada vista (`c3346df`, `58df637`, `16f146e`); C-4 prohíbe «solo 7976663». Casos `wrong-block` y `solo-7976663`: antes pasaban | corregido |
| H05 | El README de interfaces afirmaba algo no verificado sobre las capturas de la memoria | `interfaces/README.md` | se elimina; ahora dice en qué vistas aparece la franja de aviso | `className="disclaimer"` en PassengerApp, InspectApp y RobotConceptsApp, no en ResearcherApp | corregido |
| H06 | Web Lock: «8 intentos» | ARQ-04 | 9 intentos (8 reintentos cada 250 ms) | F-1 calcula N + 1 a partir de `tryAcquire(N)`. Caso `old-web-lock`: antes pasaba | corregido |
| H07 | Reproducción: «exige session@0.1 o @0.2»; la comprobación leía un comentario | ARQ-12, `ARCHITECTURE.md` §13 | solo exige el prefijo `airport-hri-lab/session@` | F-1 contra el código (`s.schema.startsWith`). Caso `old-replay-schema`: antes pasaba | corregido |
| H08 | ARQ-03 daba a entender que el operador exporta | ARQ-03; verificador | nodos separados; nueva comprobación P-5 de emisor y receptor de cada mensaje | P-5 coteja 28 parejas con `post({ kind` y `m.kind ===`. Caso `operator-receives-export`: antes pasaba | corregido |
| H09 | Nota de ARQ-09: «el reinicio abre el intento» | ARQ-09 | «crea el intento siguiente en `not_started`» | arista `closed → not_started` observada (A-2) | corregido |
| H10 | Para los estados se citaba D-019, que no los define | `ROBOT_SPECIFICATION.md` §5.2, informe §5 | D-006 (inicial) y D-031 | `DECISIONS.md` L229-247: D-031 nombra `paused`, `waiting_passenger` y `blocked` | corregido |
| H11 | Descripción inexacta de la fila «Control» del investigador | `interfaces/README.md` | texto exacto | `ResearcherApp.tsx:164` | corregido |
| H12 | Referencia de línea incompleta (tarjeta de tarea) | `interfaces/README.md` | `:389`, `:433`, `:441-442`, `:373` y `:79-81` | lectura de `PassengerApp.tsx` | corregido |
| H13 | La matriz daba «ambos» escenarios al operador | `traceability/inventory.ts` → `COVERAGE.md` | `ab` | `wizardConfigProblem` (`mission.ts:717`) | corregido |
| H14 | Tamaños en MiB etiquetados como «MB» | informe, PR | unidades MiB y valor definitivo (§8.3) | `git ls-tree -l` | corregido |
| H15 | «Vertical» con dos sentidos en las notas para Claude Desktop | notas para Claude Desktop §2 y §6 | se distinguen el formato apaisado y «sin inclinar» | `conceptB.ts:41-44` | corregido |
| H16 | Una fila de cintas sin la cinta pasaba | `t4-compare.ts` | la caja de la cinta de cada fila se comprueba (x0…x1, 0,875–0,925 m) | caso «cinta ausente con postes y bases»: antes pasaba, ahora «cinta ausente» | corregido |
| H17 | Un elemento duplicado bajo un grupo sin nombre no se detectaba; un nombre `.NNN` en el GLB podía confundirse tras la normalización | `glb.ts` (`glbNameIssues`, sufijo `.NNN`), `t4-compare.ts` | nombres únicos a cualquier profundidad; motivo explícito para `.NNN` | caso de duplicado: antes pasaba. Caso `.NNN`: antes se detectaba por otra vía (la duplicidad en Blender), ahora con su motivo | corregido |
| H18 | El suelo solo se comprobaba en A/B, y solo su presencia | `t4-compare.ts` | suelo en los dos escenarios, con su rectángulo exacto | casos «suelo ausente (facturación)» y «suelo alterado (A/B)»: antes pasaban. El plano pasa de 62 a 64 filas | corregido |
| H19 | Un GLB corrupto acababa en excepción o en geometría inválida | `t4-compare.ts` | se valida antes de leer; un archivo rechazado es un fallo estructurado y no se lee | caso del archivo cortado: antes, excepción. Caso del accesor corrupto: antes leía geometría inválida y daba motivos engañosos (malla de quioscos ausente) | corregido |
| H20 | Los anillos de espera aceptaban 10 mm con `ok: true` fijo | `t4-compare.ts` | la misma tolerancia de 1 mm que el resto | caso «anillo desplazado 5 mm»: antes pasaba, ahora «desviación 0,005 m» | corregido |
| H21 | El caso `Node_<índice>` no probaba su propia comprobación | regresión de integridad | nombre sin colisión; exige el motivo `Node_` y ningún «duplicado» | regresión | corregido |
| H22 | La descripción del caso del poste ausente era errónea (también movía la cinta) | regresión de integridad | solo se mueve la cabeza del poste; se exige que no aparezca «cinta» | regresión | corregido |
| H23 | No se comparaba el número de mallas de cada grupo con Blender | `glb.ts` (`meshNodes`), `t4-compare.ts` | comparación exacta GLB/Blender; hoy coinciden en todos los grupos | caso «una malla menos con la misma caja»: antes pasaba | corregido |
| H24 | Un objeto vacío de Blender se etiquetaba «emparejamiento ambiguo» | `t4-compare.ts` | «objeto de Blender sin geometría» | caso: antes «emparejamiento ambiguo» | corregido |
| H25 | Las etiquetas de los diagramas admitían eventos de otro camino, calificadores intercambiados y desenlaces cambiados | `explore-mission.ts`, `verify-architecture.ts`, ARQ-05, ARQ-06 y ARQ-09 | cada evento se atribuye a la función que lo emite; se comprueba línea a línea con calificadores; «automática» marca las transiciones de `step()` | casos `event-other-path` ×2, `swapped-c09-qualifiers` y `swapped-outcomes`: antes pasaban. `automatic-not-marked` es un requisito nuevo | corregido |
| H26 | La arista `not_started → open` se añadía sin observarla | `explore-mission.ts` | «Empezar» es una acción observada | antes «×1» fijo; ahora 1492 observaciones en las 6 configuraciones | corregido |
| H27 | ARQ-OBS-1 estaba incompleta y su comprobación era débil | `verify-architecture.ts` (X-1), `ARCHITECTURE.md` §7 | comparación por configuración; las filas deben coincidir exactamente; dos filas nuevas de C09 (`openDestinations()`) | casos `api-only-rows-missing` y `api-only-wrong-row`: antes pasaban | corregido |
| H28 | No se comprobaban los nombres sin paréntesis ni las rutas con comodines | `verify-architecture.ts` (N-6, N-7), ARQ-03 | N-7 comprueba los nombres de componentes; N-6 exige que una ruta con comodines corresponda a algún archivo | casos `bare-name-missing` y `glob-path-no-match`: antes pasaban; ARQ-03 corregido a `src/data/**/*.json` | corregido |

### 8.2 Resultados tras D6

Se conservan los resultados de D5 (§3). Cambios en las cifras:

| Prueba | D5 | D6 |
|---|---|---|
| `t4-compare.ts` | 62/62 filas del plano; 8/8 | **64/64** (se añade el suelo de cada escenario), con las cintas comprobadas; mismo número de mallas que Blender en los 64 grupos; **8/8** |
| `t4-integrity.regression.ts` | 10 casos | **20 casos y el control**: 2 corregidos y 10 nuevos con la herramienta anterior: 6 pasaban, 1 acababa en excepción y 3 fallaban por otro motivo |
| `verify-architecture.ts` | 166/166 | **186/186**: comprobación por línea, «automática», API por configuración, P-5, N-7, C-4 y deceleración medida |
| `architecture-diagrams.regression.ts` | 16 errores y el control | **31 errores y el control**, más la evidencia H26. De los 15 casos D6, 14 pasaban con el verificador anterior y 1 es un requisito nuevo |
| Cobertura | 94/94 | **94/94** (el operador figura ahora en el escenario «ab») |

### 8.3 Tamaño definitivo

**Total.** D6 añade **0,18 MiB** (192 469 bytes). El árbol versionado ocupa 69,06 MiB, frente a 36,93 MiB de la etiqueta final. Lo añadido por las fases A–D6 suma **32,13 MiB**:
- 28,5 MiB de las fases A–C;
- 3,46 MiB de D1–D5;
- 0,18 MiB de D6.

**Qué aporta D6:**
- `architecture-verification.json`, que ahora registra los métodos, eventos y calificadores de cada arista (+63 KiB);
- las dos regresiones y sus resultados (+45 KiB);
- la lámina ROB-008, revisión B (+12 KiB en el PNG).

**Respecto a lo aceptado por Work.** Supera en 0,2 MiB los «aproximadamente 31,9 MiB» que Work aceptó. Se le comunica.
- Sin LFS.
- La release privada no se ha tocado.
- Las vistas previas se conservan con su calidad.

### 8.4 Validaciones finales de D6

| Prueba | Resultado |
|---|---|
| `lib/invariants.ts` | etiqueta → `79766630b437…`; `git diff final-2026-12-11 -- src tests package.json … floorplans` **vacío**; sin referencias privadas versionadas |
| `npm run typecheck` · `npx vitest run` | sin errores · **22 archivos, 252/252** |
| Regresiones de B, C y D | `gltf-validation`, `hlr-chain`, `pdf-scale`, `t4-blender`, `t4-integrity` y `architecture-diagrams`: **REGRESIÓN OK** las seis |
| `t4-compare.ts` | glTF completo (0 errores, 0 avisos) · identificadores únicos a cualquier profundidad · plano ↔ escena **64/64** · escena ↔ Blender **33/33 y 31/31**, con el mismo número de mallas · IoU 0,9994 / 0,9924 · rejillas y rutas como la referencia: **APROBADO (8/8)** |
| `robot-compare.ts` | **38/38**, sin cambios |
| Escalas impresas | regresión `pdf-scale` OK. ROB-008, la única lámina con contenido nuevo, es «sin escala»; las láminas con escala no cambian |
| `verify-architecture.ts` | **186/186** |
| `build-coverage.ts` | **94/94** |
| `references.ts` | 77 archivos · 1129 enlaces · **0 rotos** |
| `verify-audit.ts` | 28 comprobaciones · 0 discrepancias (D-1 informa de la corrección) |
| `determinism.ts` (sin navegador ni Blender) | **43/43** idénticos; 9 no regenerados, por diseño |
| `manifest-check.ts` | 242 salidas (3 en la release privada) · 1339 entradas con hash · 44 por referencia de Git · **0 discrepancias** |

**Referencias de Git en el manifiesto.** Tres generadores cambiados en D6, o antes, quedan como entradas por referencia, siempre que el hash registrado sea exactamente el de esa versión:
- `robot/sheets.ts` (D6, revisión B de ROB-008): `8b4ef35` para las láminas que no cambian;
- `blender/build_t4_blend.py` y `t4/blender.ts`: `c1c5c6e`;
- `apps/captures.ts`: `5963548`.

**E2E.** No se repite la batería: el simulador no cambia.

### 8.5 Cierre de la fase D

**Aprobación.** Fabricio aprobó formalmente el cierre de la fase D, incluido D6, en el commit `b98294b` (2026-12-12).
- Acepta los **32,13 MiB** de documentación acumulada.
- Se mantienen las decisiones sobre calidad visual, release privada y ausencia de LFS.

**Revisión de Codex sobre D6.** Resultado: «No actionable regressions found». Ejecutó con éxito:
- el `typecheck`;
- el explorador de la misión;
- el verificador de arquitectura (186/186);
- la comprobación del manifiesto.

**Limitación registrada.** Codex **no pudo ejecutar de forma independiente la comparación T4 completa** (`t4-compare.ts`), porque su entorno de solo lectura no permitía crear los archivos temporales de las máscaras. Esa comparación solo la ha ejecutado Claude Code (APROBADO 8/8). **Se incorporará a la auditoría final de la fase F.**

## Commits

| Commit | Contenido |
|---|---|
| D1 | Validación T4: identificadores únicos, ausencias estructuradas y regresión de integridad; correspondencia con Blender por objeto |
| D2 | Arquitectura v1.0: 13 diagramas, explorador de la misión, verificador y regresión |
| D3 | Interfaces HTML: fichas, capturas de la versión final y cobertura 94/94 |
| D4 | Coherencia: `ROBOT_SPECIFICATION.md` §5, TRACEABILITY, ROADMAP, DATA_DICTIONARY, auditoría, figuras del plano y notas para Claude Desktop |
| D5 | Índices, referencias, adaptación de la regresión de C8, manifiesto, determinismo y este informe |
| D6 | Corrección de los 28 hallazgos de la revisión independiente, regresiones antes/después, ROB-008 rev. B y matriz D6 (§8) |
