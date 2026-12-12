# Informe de la fase B (documentación de ingeniería) — Robot

Fecha: 2026-12-12 · Estado: **en revisión** (puerta de revisión humana antes de la fase C) · Rama `docs/presentacion-ingenieria` · Geometría fuente: `final-2026-12-11` (`7976663`).

## 1. Objetivos y criterios de aceptación

| ID | Criterio | Resultado | Evidencia |
|---|---|---|---|
| B-1 | Geometría extraída ejecutando los constructores reales, sin redibujar | cumplido: 4 modelos (Compañero, Faro, provisional `8a91a40`, prototipo de la fase 0) | `robot/data/*.geometry.json` |
| B-2 | Plano general acotado y seis vistas (frontal, posterior, laterales, superior e inferior) con líneas ocultas | cumplido | ROB-001 (1:10), ROB-002 (1:20) |
| B-3 | Despiece de las piezas realmente modeladas, con lista de piezas y su línea de código | cumplido: 12 piezas | ROB-003, `robot/COMPONENTS.md` |
| B-4 | Axonometría | cumplido | ROB-004 |
| B-5 | Envolvente y colisión simulada; geometría visible frente a huella de colisión | cumplido | ROB-005, `robot/DIMENSIONS.md` |
| B-6 | Interfaz HRI y estados visuales | cumplido: 10 variantes leídas de los materiales | ROB-006, ROB-007, `robot/STATES.md` |
| B-7 | Arquitectura funcional en capas, sin presentar como existentes componentes no modelados | cumplido | ROB-008, `robot/CAPABILITIES.md` |
| B-8 | GLB por estado con texturas, `.blend`, renders WebGL y Cycles | cumplido: 13 GLB, `.blend`, 25 renders WebGL (20 por estado, 4 en 3/4 y 1 de Faro), 5 renders Cycles y captura de la app | `models/robot/`, `renders/` |
| B-9 | Robot provisional: planos reducidos, cotas y GLB; evolución del diseño | cumplido | ROB-009, ROB-010, `provisional_8a91a40.glb` |
| B-10 | Comparación simulador / plano / Blender | cumplido (§3) | VAL-ROB-001, `validation/robot/comparison.json` |
| B-11 | Defectos documentados sin corregir | cumplido: OBS-1 a OBS-3, medidos | `robot/OBSERVATIONS.md`, ROB-005 |
| B-12 | Matriz de cobertura del robot al 100 % | cumplido: 25 de 25 elementos del robot «cubierto» | `validation/COVERAGE.md` |
| B-13 | Invariantes: `src/`, `tests/` y configuración idénticos a la etiqueta; `typecheck` y pruebas en verde | cumplido | §3 |
| B-14 | Presupuesto orientativo de 12 MB para B | **superado**: 14,7 MB (A + B = 15,1 MB; el total orientativo es de 25 MB) | §6 |

## 2. Cambios realizados

Solo archivos nuevos o regenerados en `docs/technical/`, `tools/docs/` y `docs/phases/`. No cambian `src/`, `tests/`, `floorplans/`, `package.json` ni la configuración.

- **Herramientas** (`tools/docs/`):
  - `lib/hlr.ts`: eliminación de líneas ocultas con z-buffer por software;
  - `robot/`: modelos, extracción, cotas, GLB, navegador, Blender, láminas, DXF y documentos;
  - `web/`: página documental fuera de la aplicación;
  - `blender/build_robot_blend.py`;
  - `diagrams/render-mermaid.ts`;
  - `validation/`: GLB, comparación, determinismo y escala impresa;
  - `package.json` aislado, con `gltf-validator` y `mermaid` como dependencias de desarrollo.
- **Documentación** (`docs/technical/`):
  - `robot/`: README, COMPONENTS, DIMENSIONS, STATES, CAPABILITIES, OBSERVATIONS, `data/`, `textures/`, `sheets/` (ROB-001 a ROB-010 en SVG, PDF y PNG, y ROB-002 en DXF);
  - `models/robot/`, `renders/{webgl,cycles,app}/`, `diagrams/robot-functional-architecture.{mmd,svg}`, `validation/robot/`.
- **Herramienta externa:** Blender 5.3.1, ya instalado en la fase A.

## 3. Verificaciones ejecutadas (salida real)

```
$ node --no-warnings tools/docs/validation/robot-compare.ts
front    IoU 0.9995 · líneas del plano sobre la geometría 100.00 % · contorno dibujado 99.26 %
leftSide IoU 0.9993 · líneas del plano sobre la geometría 100.00 % · contorno dibujado 99.53 %
top      IoU 0.9984 · líneas del plano sobre la geometría 100.00 % · contorno dibujado 100.00 %
envolventes: GLB máx. 0.036 mm · Blender máx. 0.036 mm (tolerancia 0.1 mm)
24/24 comprobaciones dentro de umbral          (B7: los umbrales se aplican; código de salida 1 si alguno falla)
prueba negativa (copia temporal con tolerancia 0,001 mm): código de salida 1 ·
  «FALLA envolventes GLB (máx. mm): 0.0363… (umbral ≤ 0.001)»

gltf-validator 2.0.0-dev.3.10 sobre los 13 GLB: 0 errores, 0 avisos
  (notas informativas: UNUSED_OBJECT e IMAGE_NPOT_DIMENSIONS, texturas de 512 × 352 px)

$ ezdxf 1.4.5 (entorno temporal): recover.readfile(ROB-002.dxf)
dxfversion AC1009 errors 0 fixes 0 · 875 líneas VISIBLE, 442 OCULTA, 216 FANTASMA, 8 textos

$ node --no-warnings tools/docs/validation/robot-pdf-scale.ts
ROB-001 1:10: escala gráfica 50.048 mm (nominal 50, error 0.048, ±0.085) OK
ROB-002 1:20: escala gráfica 50.048 mm (nominal 50, error 0.048, ±0.085) OK
ROB-005 1:10: escala gráfica 50.048 mm (nominal 50, error 0.048, ±0.085) OK
ROB-009 1:10: escala gráfica 50.048 mm (nominal 50, error 0.048, ±0.085) OK

$ node --no-warnings tools/docs/validation/determinism.ts --with-blender      (B7, tras la revisión de Codex)
27/27 recursos geométricos regenerados idénticos · 0 no regenerados
$ node --no-warnings tools/docs/validation/determinism.ts                     (sin Blender)
NO REGENERADO docs/technical/validation/robot/blender_bboxes.json (tools/docs/robot/blender.ts)
26/26 recursos geométricos regenerados e idénticos · 1 no regenerados

$ node --no-warnings tools/docs/traceability/build-coverage.ts
94 elementos · cubierto 25 · pendiente C 61 · pendiente D 8

$ node --no-warnings tools/docs/lib/invariants.ts
OK tag final-2026-12-11 → 7976663
OK git diff final-2026-12-11 -- src tests package.json package-lock.json vite.config.ts index.html tsconfig.json playwright.config.ts vitest.config.ts floorplans · vacío
OK assets/reference-private sin archivos versionados · ninguno

$ npm run typecheck   → sin errores (el tsconfig del proyecto incluye tools/, así que también comprueba los scripts nuevos)
$ npm test            → Test Files 22 passed (22) · Tests 252 passed (252)
```

**Cómo se mide la correspondencia:**
- **IoU:** compara las siluetas ortográficas a 1 px = 1 mm de WebGL (ajustes de la aplicación) y de Blender (Workbench sobre el GLB).
- **Líneas del plano sobre la geometría:** porcentaje de muestras de líneas visibles del plano que caen sobre la silueta renderizada (≤ 1 px).
- **Contorno dibujado:** porcentaje de píxeles del contorno renderizado cubiertos por una línea del plano (≤ 2 px).

No se ejecutaron las pruebas E2E: el código de la aplicación es idéntico a la etiqueta. Se ejecutarán en la fase F.

## 3b. Revisión de Codex (codex review --base main)

Codex (`codex-cli 0.174.0`, modelo `gpt-6.1-sol`, sandbox de solo lectura) devolvió **dos hallazgos P2**, ambos confirmados en el código y corregidos en B7:

| Hallazgo | Verificación | Corrección |
|---|---|---|
| `robot-compare.ts` registraba los umbrales pero no los aplicaba: una regeneración fuera de tolerancia habría terminado con éxito | Confirmado: no había comprobación de salida | Cada umbral se evalúa (envolventes ≤ 0,1 mm, IoU ≥ 0,98, líneas ≥ 99 %, contorno ≥ 98 %, glTF con 0 errores y 0 avisos), se guarda en `checks` y `passed` de `comparison.json`, y el script termina con código 1 si alguno falla. Demostrado con una prueba negativa |
| `determinism.ts` contaba `blender_bboxes.json` como idéntico sin regenerarlo (necesita Blender) | Confirmado: la cifra «27/27» del primer informe era inexacta (eran 26/26 más 1 sin regenerar) | Solo cuentan los recursos cuyo generador se ha ejecutado y cuyo archivo se ha reescrito; los demás se listan como no regenerados. Nueva opción `--with-blender`: 27/27 recursos geométricos regenerados idénticos |

Codex no señaló problemas en los planos, la geometría, las cotas ni los documentos. Confirmó que `typecheck` pasa y que el código del simulador no cambia.

**Archivos visuales regenerados que no se vuelven a versionar.** Al repetir las validaciones se regeneraron PDF, PNG, `.blend` y siluetas de Blender, de reproducibilidad visual. Esas copias no se suben para no añadir unos 4 MB de historial sin cambio de contenido; el manifiesto apunta a los archivos versionados (0 discrepancias de hash). Las comprobaciones con tolerancia (24/24 y escala impresa) se ejecutaron sobre las copias regeneradas. Los renders Cycles y `blender_bboxes.json` salieron idénticos byte a byte.

## 3c. Revisión de Work sobre `6f84474` (B8)

| Ajuste pedido | Hecho | Evidencia |
|---|---|---|
| `robot-pdf-scale.ts` debe terminar con error si alguna fila tiene `ok: false`, con una regresión negativa que compruebe el código de salida | La comprobación termina con código 1 si una lámina está fuera de tolerancia, no tiene escala gráfica o su barra sigue más allá de la longitud nominal. Admite `--sheets` y `--out`. La regresión `tools/docs/validation/tests/pdf-scale.regression.ts` genera, con el estándar real, una lámina cuya barra mide un 10 % más de lo que declara, y exige código 1; con ROB-001 publicado exige código 0 | `validation/robot/pdf-scale-regression.json`: negativa → 1, positiva → 0, `passed: true` |
| Validar los PDF publicados (ROB-001, ROB-002, ROB-005, ROB-009) y actualizar los hashes de entrada del manifiesto, comprobando entradas y salidas | `pdf-scale.json` se generó de nuevo sobre los PDF versionados (sin regenerarlos): 50,048 mm para 50 mm en las cuatro láminas. El nuevo `tools/docs/validation/manifest-check.ts` compara el SHA-256 de cada salida y de cada entrada con hash, y las referencias git | `133 salidas · 593 entradas con hash · 4 entradas por ref git · 0 discrepancias` (antes: 4 discrepancias, las entradas de `pdf-scale.json`) |
| GLB por estado | Se mantienen los diez | — |
| Formulación del determinismo | **«27/27 recursos geométricos regenerados idénticos»** (con `--with-blender`). Cubre solo la clase `geometric`: no se extiende a PDF, PNG, renders ni a los archivos de Blender `.blend` y siluetas, que son de reproducibilidad visual | `validation/determinism.json` |

Decisión de Work para C: planos, fuentes, scripts y modelos compactos en Git mientras el conjunto quepa en el presupuesto orientativo de 25 MB. Los modelos pesados que lo superen irían a una release del repositorio privado, con versión, hashes y enlaces desde el manifiesto. Sin Git LFS y sin mover la etiqueta.

## 4. Decisiones adoptadas (convenciones de la documentación, sin entradas en `DECISIONS.md`)

**Láminas:**
- **Variantes de estado dibujadas:** el banderín y el arco de suelo se dibujan con trazo y doble punto (ISO 128) porque dependen del estado. Se dibujan enteros y no ocultan otras líneas.
- **Vistas laterales:** se nombran por la posición del observador respecto al alzado (convención ISO). El robot mira hacia +Z.
- **ROB-001:** la vista superior va fuera de su posición de proyección y se identifica con flecha de referencia B (ISO 128-30).

**Datos y modelos:**
- **Nombres del robot provisional:** son los identificadores de variable de su código. En `8a91a40` solo `screen` tenía nombre; el resto se asigna en orden de creación y se comprueba el tipo de cada geometría.
- **GLB por estado:** contienen solo las piezas visibles en ese estado, como en el simulador. La referencia geométrica completa es `companero_geometry.glb`.

**Blender:**
- **Cycles en CPU** por defecto: el dispositivo Metal se quedó bloqueado en modo sin interfaz.
- **Transformación de color** *Khronos PBR Neutral*.
- **Despiece** elevado 0,55 m en Blender para que nada quede bajo el suelo de estudio. Es un desplazamiento ilustrativo y queda registrado.

## 5. Hallazgos

- **OBS-1 medido:**
  - el hueco entre el mástil y la carcasa es de **24,4 a 32,8 mm**, no de 2 cm como decía el diagnóstico;
  - la diferencia se debe a la esquina redondeada de la carcasa justo bajo el mástil.
- **OBS-2 confirmado** en tres sitios:
  - la geometría (z de −560 a −204 mm);
  - los renders (`waiting`, espalda);
  - la ficha de la propuesta B dentro de la propia aplicación, que también dice «delante del robot».
- **Diferencias con las constantes de diseño:**
  - el fondo efectivo es de 450 mm (la constante dice 420);
  - la carcasa llega a 1220 mm (la constante dice 1240).
  - Las dos cosas están documentadas en DIMENSIONS y OBSERVATIONS.
- **Prototipo de la fase 0:** incluye un `sensorBand` que su propio código describe como marcador genérico, *«not a claim about the real robot»*. Consta así en CAPABILITIES y en ROB-010, y no se presenta como sensor.

## 6. Limitaciones y riesgos

- **Almacenamiento:** A + B suman **15,1 MB**: GLB 5,3 MB, PNG 3,1 MB, PDF 2,3 MB, JPG 1,5 MB, SVG 1,4 MB, `.blend` 0,6 MB y JSON 0,4 MB. Quedan ≈ 10 MB del total orientativo para las fases C a F. La mayor partida son los 10 GLB por estado (unos 0,49 MB cada uno, porque cada uno repite la geometría). Opciones, para decidir en esta revisión:
  - **(a)** mantenerlos;
  - **(b)** conservar 5 representativos (idle, idle-oral, guiding, waiting, arrived), lo que ahorra unos 2,4 MB;
  - **(c)** para la terminal de la fase C, decidir antes si su `.blend` y su GLB van al repositorio, a un *release* privado o a Git LFS. No configuraré nada de eso sin aprobación.
- **Reproducibilidad visual:** los PDF, PNG, renders y GLB con texturas dependen de las fuentes del sistema, de la GPU y de Cycles. Se validan con tolerancias, no por igualdad binaria.
- **Líneas ocultas:** el z-buffer por software trabaja a 0,5 mm por píxel. Quedan sin dibujar el 0,7 % del contorno en el alzado y el 0,5 % en la vista lateral: son píxeles de borde de piezas planas vistas de canto.
- **Captura de la aplicación:** se hizo sobre una compilación de `src/` idéntico a la etiqueta, hecha desde esta rama. Su identificador de build sería el de la rama, pero esa vista no lo muestra.
- **Carpeta de entrega movida:** `~/Projects/Airport-HRI-Lab-entrega/` está ahora en el Escritorio. El registro de worktree `ref-7976663` quedó marcado como *prunable*. No se ha tocado; se puede limpiar con `git worktree prune` cuando se decida.

## 7. Preguntas para la revisión

Resueltas por Work (§3c): se mantienen los diez GLB por estado; para C, los modelos pesados que superen el presupuesto irán a una release privada.

## 8. Siguiente fase

**C — Terminal T4**, tras la revisión de B:
- láminas T4-0xx;
- rejillas de navegación implementadas: A/B sin mobiliario y facturación con mobiliario;
- comparación dimensional contra v2 con mediciones propias;
- tabla de dimensiones con su procedencia;
- GLB y `.blend` de la escena según la decisión sobre almacenamiento;
- cobertura de los 61 elementos de la escena.
