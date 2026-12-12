# Auditoría técnica de partida · Technical audit

Fecha: 2026-12-12 · Fase A de la documentación de ingeniería · Versión auditada: etiqueta `final-2026-12-11`, commit `79766630b437dded764d1add1495de146f78c172`.

Este documento recoge el diagnóstico aprobado por Fabricio antes de empezar la documentación de ingeniería, **comprobado de nuevo contra el código y los datos reales**. La comprobación la hace `tools/docs/audit/verify-audit.ts`, que construye el robot y el plano con las funciones del propio simulador (sin modificarlas). Resultado: **28 comprobaciones, 0 discrepancias** con lo afirmado. Hay una precisión que corrige el diagnóstico (§4, N-4). Datos completos: [`validation/audit-verification.json`](validation/audit-verification.json).

## 1. Versión de partida e invariantes

- La etiqueta `final-2026-12-11` apunta a `7976663` y no se mueve.
- La rama `docs/presentacion-ingenieria` parte exactamente de ese commit.
- Durante toda la fase, `git diff final-2026-12-11 --` sobre `src/`, `tests/`, `floorplans/`, `package.json`, `package-lock.json` y los archivos de configuración de compilación y pruebas debe estar vacío. Lo comprueba `tools/docs/lib/invariants.ts` en cada generación.
- `assets/reference-private/` (material de terceros) sigue fuera de Git.

## 2. Documentación existente

| Área | Estado de partida |
|---|---|
| Decisiones, fuentes, especificación | `DECISIONS.md` (D-001 a D-034), `SOURCE_REGISTER.md`, `ROBOT_SPECIFICATION.md`, `PROJECT_SCOPE.md` |
| Metodología | `docs/TRACEABILITY.md` (C01–C10, R1–R15), `docs/ROADMAP.md`, `docs/LIMITATIONS.md`, `docs/academic/*` |
| Datos | `docs/DATA_DICTIONARY.md` (comprobado por prueba), `docs/samples/c09`, `docs/samples/c10` |
| Estados | `docs/STATE_CATALOGUE.md` (32 estados, generado y comprobado por prueba) |
| Informes | `docs/phases/PHASE_*` (bloques 1–10 y ensayos de rendimiento) |
| Figuras | 123 capturas PNG en `docs/screenshots/` (33 MB). Las figuras del plano (`docs/floorplans/`) son dibujos propios: ninguna incrusta imágenes de terceros |
| Resultados | 19 archivos en `bench/results/`. Los citables del cierre son `2026-12-11-defense-rehearsal-m2-b10-final-{ab,checkin}.json` |

**Lo que falta o está desactualizado:**
- El README tiene 55 líneas, sin imágenes ni diagramas. Su «Estado» se quedó en el bloque 3, da 246 pruebas en vez de 252 y no menciona la etiqueta final.
- No hay ningún bloque Mermaid en el repositorio. *Corregido en la fase D: 13 diagramas en `docs/ARCHITECTURE.md`.*
- `docs/ARCHITECTURE.md` es la v0.1 de la fase 0 y cita carpetas que no existen. *Corregido en la fase D: v1.0 con 13 diagramas verificados; la v0.1 se conserva en `docs/technical/history/`.*
- `ROBOT_SPECIFICATION.md` §5 (líneas 73 y 76) dice 0,35 m de huella y estados antiguos. El código usa 0,275 m y otros estados (ver §5). *Corregido en la fase D: el texto inicial se conserva en §5.1 y §5.2 recoge la implementación efectiva.*
- No hay LICENSE ni CITATION.
- Los PNG de `docs/floorplans/` se generaron fuera del repositorio sin dejar el paso registrado. *Fase D: se ha medido que cada PNG corresponde a su SVG (`docs/technical/validation/floorplan-previews.json`), sin regenerarlos.*
- D-001 a D-012 siguen como «propuesta». D-015 figura «abierta» en `DECISIONS.md` y «aplicada» en `assets/MANIFEST.md`. `docs/TRACEABILITY.md` tiene dos apartados numerados «4» *(renumerado en la fase D; los estados de `DECISIONS.md` se proponen a Work)*.

Estas correcciones corresponden a las fases D y E. Los cambios de estado en `DECISIONS.md` se proponen a Work; no se aplican sin revisión.

## 3. Escenario T4: fuentes geométricas y permisos

| Archivo | Contenido verificado | Carácter |
|---|---|---|
| `floorplans/t4-p2-checkin.svg` | Única fuente geométrica (D-013). SVG semántico; 1 unidad = 1 m | Propio |
| `src/data/floorplans/t4-p2-checkin.json` | 144 × 80 m, celda 0,25 m, **32 elementos**: 5 bandas, 5 pilares, 3 marcadores de mostrador, 1 contorno, 5 vidrios, 4 islas, 2 puntos de interés, 1 salida, 3 zonas de espera, 3 muros. `floorplanHash` `1c6707e1db…` reproducido como SHA-256 del cuerpo JSON | Propio |
| `src/data/checkin/t4-p2.checkin.json` + `src/sim/world/checkin.ts` | 160 mostradores (paso 1,8 m), bloques 796–799 y 840–843, vuelos ficticios ZM2041, ZM2043 y ZK1187, panel de 10 m a 2,5 m de altura, 3 quioscos | Propio; decisión didáctica (D-028) |
| `src/scene/Terminal.tsx`, `Checkin.tsx`, `textures.ts` | Alturas y piezas 3D. Cubierta `13 + 1,4·cos(2π(x − 6)/18)` m; árboles en Y; islas; rótulos; vidrio; luces | Supuestos de simulación (D-018, D-029) |
| `docs/floorplans/comparison/t12-p14-measurements.json`, `t4-p2-scale.json` | Lecturas propias en píxeles y escala estimada | Propio |

**Referencias externas y permisos:**
- **T-12** (Aena / Exterior Plus, p. 14) es la referencia de la disposición en planta. **No se reproduce**: el aviso legal de Aena (T-11) lo prohíbe sin autorización escrita.
- **T-14** (350 × 57 m, 174 mostradores) y **T-13** (retícula de 9 × 18 m) se citan como datos.
- **T-15** sigue inaccesible.
- **T-02, T-19, T-21 y T-05** aportan solo lenguaje arquitectónico, sin cotas.

La comparación existente (`docs/floorplans/comparison/t4-p2-comparison.*`) se hizo contra el plano v1 y hay que rehacerla contra v2 (fase C). Las alturas 3D son supuestos: los alzados y las secciones serán exactos respecto al modelo, no a la terminal real.

## 4. Navegación (corrección del diagnóstico)

- **Rejilla del robot:** 576 × 320 celdas de 0,25 m.
- **Inflado:** 0,6018 m = 0,275 (huella) + 0,15 (holgura) + 0,1768 (media diagonal de celda).
- **Rejilla del pasajero:** huella de 0,25 m sin holgura.

**N-4 corrige el diagnóstico.** El diagnóstico presentaba el mapa con mobiliario como un análisis adicional. No lo es: `src/sim/mission/mission.ts` (línea 196) construye las rejillas con `planWithFurniture` cuando el escenario declara `checkinId`. Por tanto:
- la **misión A/B** (por defecto) navega **sin** mobiliario: 94 308 celdas bloqueadas;
- el **escenario de facturación** navega **con** las 7 piezas de mobiliario (cintas y quioscos): 94 644 celdas bloqueadas.

Las dos rejillas están implementadas y se documentarán como tales en la fase C.

## 5. Robot Compañero

- **Construcción:** `buildConceptB()` (`src/scene/robot/concepts/conceptB.ts`) es una función pura que devuelve un `THREE.Group`.
- **12 mallas verificadas:**
  - en la raíz: `plinth`, `body`, `band`, `helpGrip`, `helpLabel`, `rearDisplay`, `pole` y `arrivalArc`;
  - en el grupo del panel, que no tiene nombre: `bezel` y `frontScreen`;
  - en el grupo `flag`: `flagBack` y `flagFront`.
- **Envolvente efectiva** con todas las piezas visibles: x ±0,240 m, y 0 a 1,950 m, z −0,210 a +0,240 m, es decir **480 × 450 × 1950 mm**. Con el arco de llegada (en el suelo, solo en espera y llegada): x ±0,499 m, z hasta −0,560 m. Las cotas definitivas, pieza por pieza, son trabajo de la fase B.
- **Estados:**
  - visuales: `MISSION_LOOKS` = idle, help, guiding, paused, follow_wait, blocked, waiting, arrived, más la variante oral de C09;
  - de misión: `ROBOT_STATES` = idle, interact, guide, paused, arrived, waiting_passenger, blocked;
  - pantallas del panel: `KIOSK_SCREENS` = welcome, choose, confirm, guiding, paused, arrived, follow_wait, wizard_reply.
- **Cinemática** (`robotController.ts`, `mission.ts`): 1,0 m/s, 0,5 m/s² (frenado al doble; *corregido en D6: al llegar frena a 0,5 m/s²; el doble, 1,0 m/s², es solo el tope de reducción de velocidad, que se alcanza al detenerse o en un giro cerrado*), π/2 rad/s, tolerancia de llegada 0,2 m, alcance del panel 4 m de centro a centro. Seguimiento: 6 m / 2 s y 3 m / 1 s. Colisiones: margen de 0,3 m y liberación a 0,2 m.
- **No se modela** ningún sensor (lidar, cámara, micrófono, ultrasonidos), ni ruedas, motores, batería, chasis o estructura interna. Las distancias se calculan entre centros (oráculo). La voz de C09 la simula un operador humano. Las pantallas 3D muestran información; lo pulsable es el panel HTML.

**Observaciones técnicas verificadas** (se documentan sin corregir; la versión entregada no cambia):

| ID | Observación | Medida |
|---|---|---|
| OBS-1 | Separación entre el mástil y la carcasa | El cuerpo acaba en y = 1,220 m y el mástil empieza en y = 1,240 m. El hueco real sobre la esquina redondeada se mide por raycast en la fase B |
| OBS-2 | El arco de llegada queda **detrás** del robot | z de −0,560 a −0,204 m; el código y la documentación dicen «delante» |
| OBS-3 | El panel frontal es vertical | Rotación (0, 0, 0); el comentario de la línea 40 dice «slightly tilted» |

## 6. Robot provisional y evolución

| Versión | Fuente | Uso |
|---|---|---|
| Prototipo de la fase 0 | `tools/robot-proto/` (geometría pura en Node; GLB ya en el repositorio) | Evolución |
| Robot provisional | `git show 8a91a40:src/scene/robot/buildRobot.ts` y `8a91a40:src/data/robot/robot-params.json` (0,55 × 1,40 × 0,55 m) | Casos de la memoria académica |
| Concepto A «Faro» | `src/scene/robot/concepts/conceptA.ts` (solo registro) | Evolución |
| Concepto B «Compañero» | `src/scene/robot/concepts/conceptB.ts` | Versión definitiva |

## 7. Posibilidades de exportación (resumen; detalle en [TOOLS.md](TOOLS.md))

- **GLB:** `GLTFExporter` (three 0.187) en Node para la geometría y en el navegador para las texturas canvas.
- **Planos:** eliminación de líneas ocultas propia sobre las mallas reales.
- **PDF A3:** motor de impresión de Chrome. Escala impresa verificada: el cuadrado de calibración de TPL-000 mide **100,03 mm**.
- **Blender 5.3.1:** herramienta externa, para los archivos `.blend` y los renders Cycles.
- **Diagramas:** Mermaid.

## 8. Tabla de verificación

| ID | Afirmación del diagnóstico | Verificada | Fuente |
|---|---|---|---|
| V-1 | La etiqueta final-2026-12-11 apunta a 7976663 | sí | `git` |
| V-inv | La etiqueta no se ha movido | sí | `git` |
| V-inv | `git diff final-2026-12-11` vacío en src, tests, package.json, package-lock.json, configuración y floorplans | sí | `git` |
| V-inv | `assets/reference-private` sin archivos versionados | sí | `git` |
| T-1 | Plano 144 × 80 m, celda 0,25 m, 1 unidad SVG = 1 m | sí | `src/data/floorplans/t4-p2-checkin.json` |
| T-2 | El plano tiene 32 elementos | sí | `src/data/floorplans/t4-p2-checkin.json` |
| T-3 | floorplanHash 1c6707e1db… (D-022), reproducible como SHA-256 del cuerpo JSON | sí | `src/data/floorplans/t4-p2-checkin.json` · `tools/floorplan/compile.ts` |
| T-4 | Islas I1–I4 de 14 × 36,5 m | sí | `src/data/floorplans/t4-p2-checkin.json` |
| T-5 | Cinco pilares r 0,6 m en y = 29, paso 36 m | sí | `src/data/floorplans/t4-p2-checkin.json` |
| T-6 | START-1 en (44, 54), r 1 | sí | `src/data/floorplans/t4-p2-checkin.json` |
| T-7 | Zonas de espera r 1,5 m, permanencia 3 s | sí | `src/data/floorplans/t4-p2-checkin.json` |
| N-1 | Rejilla del robot 576 × 320 celdas de 0,25 m | sí | `src/sim/nav/grid.ts` |
| N-2 | Inflado ≈ 0,602 m = 0,275 + 0,15 + ½ diagonal de celda | sí | `src/sim/nav/grid.ts` (buildGrid) |
| N-3 | Navegación del robot 0,275 / 0,15 m y del pasajero 0,25 / 0 | sí | `src/sim/nav/grid.ts` · `src/sim/mission/mission.ts` |
| N-4 | A/B navega sin mobiliario; facturación navega con cintas y quioscos (ambas rejillas son las que usa el simulador) | sí | `src/sim/mission/mission.ts` L196 |
| C-1 | 160 mostradores numerados, paso 1,8 m | sí | `src/data/checkin/t4-p2.checkin.json` |
| C-2 | Bloques 796–799 y 840–843 | sí | `src/data/checkin/t4-p2.checkin.json` |
| C-3 | Vuelos ficticios ZM2041, ZM2043 y ZK1187; panel de 10 m; quioscos | sí | `src/data/checkin/t4-p2.checkin.json` |
| S-1 | Cubierta 13 ± 1,4 m, periodo 18 m (supuestos) | sí | `src/scene/Terminal.tsx` L16 |
| R-1 | Compañero tiene 12 mallas | sí | `src/scene/robot/concepts/conceptB.ts` |
| R-2 | Envolvente efectiva sin arco: ancho 0,48 m, alto 1,95 m | sí | `src/scene/robot/concepts/conceptB.ts` |
| R-3 | Estados visuales (MISSION_LOOKS), de misión (ROBOT_STATES) y pantallas (KIOSK_SCREENS) | sí | `src/scene/robot/concepts/common.ts` · `src/sim/mission/mission.ts` |
| R-4 | Cinemática 1,0 m/s, 0,5 m/s², π/2 rad/s, tolerancia 0,2 m; alcance del panel 4 m | sí | `src/sim/robot/robotController.ts` · `src/sim/mission/mission.ts` |
| R-5 | El cuerpo acaba en 1,22 m y el mástil empieza en 1,24 m | sí | `src/scene/robot/concepts/conceptB.ts` |
| R-6 | El arco de llegada queda detrás del robot (z < 0) | sí | `src/scene/robot/concepts/conceptB.ts` |
| R-7 | El panel frontal no tiene rotación (el comentario dice «slightly tilted») | sí | `src/scene/robot/concepts/conceptB.ts` |
| D-1 | `ROBOT_SPECIFICATION.md` §5 desactualizado (0,35 m; estados approach, patrol, return) | sí | `ROBOT_SPECIFICATION.md` |
| D-2 | Estado documental: 123 capturas, 19 resultados de rendimiento, README de 55 líneas, 0 bloques Mermaid, sin LICENSE ni CITATION | sí | `docs/`, `bench/`, raíz |
