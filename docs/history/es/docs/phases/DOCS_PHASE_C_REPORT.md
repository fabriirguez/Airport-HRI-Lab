# Informe de la fase C (documentación de ingeniería) — Terminal T4

Fecha: 2026-12-12 · Estado: **en revisión tras C8** (revisión de Codex y ajustes de Work aplicados; puerta de revisión humana antes de la fase D) · Rama `docs/presentacion-ingenieria` (PR #21, borrador) · Geometría fuente: `final-2026-12-11` (`7976663`), sin cambios.

## 1. Objetivos y criterios de aceptación

| ID | Criterio (Work, revisión de `6f84474`, y plan aprobado) | Resultado | Evidencia |
|---|---|---|---|
| C-1 | Planos y modelos de la terminal **desde la geometría real del simulador** | cumplido: el componente `<Terminal>` sin cambios se monta en una página documental y se exporta a GLB; las láminas son vistas con eliminación de líneas ocultas de esas mallas, y las cotas se miden sobre ellas | `tools/docs/web/terminal.tsx`, `tools/docs/t4/browser.ts`, `t4/sheets/` |
| C-2 | Diferencias de navegación entre A/B y facturación | cumplido: rejillas y rutas A* de los dos escenarios con el código del simulador; facturación añade 7 obstáculos de mobiliario (+336 celdas en la rejilla del robot) | T4-008, T4-009, `t4/NAVIGATION.md` |
| C-3 | Medidas estimadas visibles e identificación de reconstrucción didáctica | cumplido: rótulo obligatorio en las 11 láminas; cada cota lleva su clase (documentada, inferida, didáctica, supuesto, implementada) y su rango de referencia | `t4/DIMENSIONS.md`, notas de cada lámina |
| C-4 | OBS-1, OBS-2 y OBS-3 del robot conservadas, sin alterar el robot | cumplido: no cambian ni el robot ni sus documentos de observaciones | `robot/OBSERVATIONS.md` |
| C-5 | Planos, fuentes, scripts y modelos compactos en Git; modelos pesados en una release privada con versión, hashes y enlace desde el manifiesto; sin Git LFS; etiqueta sin mover | cumplido; Work acepta el total de 28,6 MB con las vistas previas y su calidad actuales (C8, §3c) | release `docs-t4-models-c1`, `models/t4/release.json`, campo `release` del manifiesto |
| C-6 | Comparación simulador / plano / Blender | cumplido: 7/7 comprobaciones; desde C8 con validación glTF completa, elementos comprobados uno a uno y correspondencia completa con Blender (64/64 grupos, también los 9 sin nombre) | `validation/t4/comparison.json`, T4-007, T4-010 |
| C-7 | Matriz de cobertura: los 61 elementos de la terminal y el avatar del pasajero | cumplido: 86 de 94 elementos «cubierto»; quedan los 8 de la interfaz HTML (fase D) | `validation/COVERAGE.md` |
| C-8 | Invariantes: `src/`, `tests/` y configuración idénticos a la etiqueta; `typecheck` y pruebas en verde | cumplido | §3 |
| C-9 | PR en borrador y parada para revisión | cumplido | PR #21 |

## 2. Cambios realizados

Solo archivos nuevos o regenerados en `docs/technical/`, `tools/docs/` y `docs/phases/`. No cambian `src/`, `tests/`, `floorplans/`, `package.json` ni la configuración. Commits C1 a C7, y C8 con la revisión de Codex y los ajustes de Work.

**Herramientas** (`tools/docs/`):
- `web/terminal.{html,tsx}` y `web/vite.config.ts` (React solo para la página documental): montan `<Terminal>` y el avatar del pasajero.
- `t4/`: `browser.ts` (exportaciones en Chrome), `scene.ts` (GLB → mallas en coordenadas del mundo), `data.ts` (navegación y mediciones propias en metros), `common.ts` y `sheets.ts` (láminas), `blender.ts` (Blender), `release.ts` (release privada) y `docs-md.ts` (documentos generados).
- `blender/build_t4_blend.py`, `lib/raster.ts`, `validation/t4-compare.ts`.
- Modificadas: `lib/hlr.ts` (corrección del encadenado y planos de corte, §5), `sheet/sheet.ts` (notas a la izquierda del cajetín), `sheet/draw.ts` (líneas de corte), `validation/robot-pdf-scale.ts` (todas las escalas gráficas de cada lámina), `validation/pdf-scale.ts` y `lib/raster.ts` (borran sus BMP temporales), `validation/robot-compare.ts` (piezas planas de canto, §5), `validation/glb.ts`, `validation/manifest-check.ts` y `lib/manifest.ts` (archivos de release), `validation/determinism.ts` (pasos de la T4, opción `--with-browser`), `robot/sheets.ts` (VAL-ROB-001 muestra las dos cifras).

**Documentación** (`docs/technical/`):
- `t4/`: README, DIMENSIONS, NAVIGATION, OBSERVATIONS, SOURCES, `data/` y las láminas T4-001 a T4-011 (SVG, PDF y PNG).
- `models/t4/`: GLB geométricos de A/B y de facturación, avatar del pasajero y `release.json`.
- `renders/webgl/t4_*` (8), `renders/cycles/t4_*` (2), `renders/app/app_passenger_*` (2), `validation/t4/` (siluetas, rejillas, cajas de Blender, comparación y escala impresa).
- Regeneradas por la corrección del motor de líneas ocultas: ROB-001, ROB-002 (y su DXF), ROB-005, ROB-006, ROB-009, ROB-010 y VAL-ROB-001.
- Actualizados: `README.md`, `TOOLS.md`, `models/README.md`, `renders/README.md`, `tools/docs/README.md`, matriz de cobertura, manifiesto y determinismo.

**C8:**
- herramientas: `validation/glb.ts` (validación completa; grupos de nivel superior con identificador estable), `validation/t4-compare.ts`, `validation/robot-compare.ts`, `robot/sheets.ts` (VAL-ROB-001), `t4/sheets.ts` (T4-004), `t4/docs-md.ts`;
- nuevas regresiones `validation/tests/{gltf-validation,t4-blender,hlr-chain}.regression.ts`;
- documentación: `t4/T4-OBS-3_NOTA.md`, T4-004 y VAL-ROB-001 regeneradas, `comparison.json` del robot y de la T4.

**Release privada** `docs-t4-models-c1` (prerelease, repositorio privado): `terminal_ab_textured.glb` (1,43 MB), `terminal_facturacion_textured.glb` (2,81 MB) y `terminal_t4.blend` (3,01 MB).

## 3. Verificaciones ejecutadas (salida real)

```
$ node --no-warnings tools/docs/t4/data.ts
ab: robot 94308/184320 bloqueadas · pasajero 92692/184320 · CK-A robot 35.87 m pasajero 38.37 m · CK-B robot 35.95 m pasajero 38.43 m
facturacion: robot 94644/184320 bloqueadas · pasajero 92926/184320 · ZM2041 robot 35.87 m pasajero 38.77 m · ZM2043 robot 35.87 m pasajero 38.77 m · ZK1187 robot 35.95 m pasajero 38.43 m · DESK-785 robot 14.59 m pasajero 17.08 m
referencia A/B: CK-A 35.87/35.87 38.37/38.37 · CK-B 35.95/35.95 38.43/38.43

$ node --no-warnings tools/docs/validation/t4-compare.ts                       (C8)
glTF terminal_ab_geometry.glb: informe completo · 0 errores, 0 avisos, 171 informativos
glTF terminal_facturacion_geometry.glb: informe completo · 0 errores, 0 avisos, 207 informativos
glTF passenger_avatar.glb: informe completo · 0 errores, 0 avisos, 3 informativos
plano ↔ escena: 62/62 elementos, uno a uno, desviación máx. 0 m
escena ↔ Blender ab: 33/33 grupos esperados emparejados (28 con nombre, 5 sin nombre por Node_<índice>)
escena ↔ Blender facturacion: 31/31 grupos esperados emparejados (27 con nombre, 4 sin nombre por Node_<índice>)
siluetas ab: IoU WebGL/Blender 0.9994 · obstáculos macizos cubiertos 1 (0 de 463312 px sin cubrir) · todos los obstáculos 0.9895 · excluidos: S-1 0, S-2 0, S-3 0, S-4 0, S-5 0
siluetas facturacion: IoU WebGL/Blender 0.9924 · obstáculos macizos cubiertos 0.999974 (12 de 463420 px sin cubrir) · todos los obstáculos 0.9894 · excluidos: S-1 0, S-2 0, S-3 0, S-4 0, S-5 0, QB-CK-A-0 0.5, QB-CK-A-1 0.5, QB-CK-B-0 0.5, QB-CK-B-1 0.5
rejillas: {"now":94308,"audit":94308} {"now":94644,"audit":94644} · rutas: CK-A 35.87/35.87 38.37/38.37 · CK-B 35.95/35.95 38.43/38.43
{"gltfCompleteNoErrors":true,"planInScene":true,"sceneVsBlenderComplete":true,"iouWebglBlender":true,"solidObstaclesCovered":true,"gridsAsAudit":true,"routesAsReference":true} APROBADO

$ node --no-warnings tools/docs/validation/tests/t4-blender.regression.ts      (C8)
sin cubierta: código 1 (esperado 1) · escena ↔ Blender ab: 32/33 … · FALTAN: roof
sin un grupo sin nombre (Node_198): código 1 (esperado 1) · escena ↔ Blender ab: 32/33 … · FALTAN: Node_198
archivo publicado: código 0 (esperado 0) · escena ↔ Blender ab: 33/33 grupos esperados emparejados
REGRESIÓN OK

$ node --no-warnings tools/docs/validation/tests/gltf-validation.regression.ts (C8)
límite anterior (50): 0 errores notificados · informe truncado true · rechazado ahora true
sin límite: 3 errores (ACCESSOR_INVALID_FLOAT /accessors/0; ACCESSOR_MIN_MISMATCH /accessors/0/min/0; ACCESSOR_MAX_MISMATCH /accessors/0/max/0)
positiva (terminal_ab_geometry.glb): 0 errores, 0 avisos, 171 informativos
REGRESIÓN OK

$ node --no-warnings tools/docs/validation/tests/hlr-chain.regression.ts       (C8)
A→B, B→A y después B→C, C→D: 4/4 aristas conservadas (antes 2/4) OK
vuelta atrás en mitad de una cadena: E→D, D→A, A→B, B→A, A→D: 5/5 aristas conservadas (antes 3/5) OK
control: el mismo cuadrado recorrido dos veces en el mismo sentido (sin vuelta atrás): 8/8 aristas conservadas (antes 8/8) OK
control: tramo colineal hacia delante (se sigue simplificando a dos puntos): 2/2 aristas conservadas (antes 2/2) OK
caja 14 × 1,1 × 36,5 m vista desde arriba (isla): cuatro aristas superiores: 4/4 aristas conservadas OK
REGRESIÓN OK

$ node --no-warnings tools/docs/validation/robot-pdf-scale.ts --sheets <T4-001…T4-011 salvo T4-007, sin escala> --out docs/technical/validation/t4/pdf-scale.json
16 escalas gráficas (1:1000, 1:500, 1:250, 1:200, 1:100 y 1:50), todas OK · error máximo 0,064 mm (tolerancia ±0,085 mm)

$ node --no-warnings tools/docs/validation/robot-compare.ts          (robot, tras la corrección del motor; C8)
front    IoU 0.9995 · líneas del plano sobre la geometría: todas 100.00 % · sin piezas planas de canto 100.00 % (ninguna; sin explicar 0) · contorno dibujado 100.00 %
leftSide IoU 0.9993 · líneas del plano sobre la geometría: todas 93.14 % · sin piezas planas de canto 100.00 % (frontScreen 202, rearDisplay 210, helpLabel 46; sin explicar 0) · contorno dibujado 100.00 %
top      IoU 0.9984 · líneas del plano sobre la geometría: todas 98.96 % · sin piezas planas de canto 100.00 % (frontScreen 48; sin explicar 0) · contorno dibujado 100.00 %
24/24 comprobaciones dentro de umbral   (13 GLB del robot: informe glTF completo, 0 errores, 0 avisos)

$ node --no-warnings tools/docs/validation/robot-pdf-scale.ts      (PDF regenerados del robot)
ROB-001, ROB-002, ROB-005, ROB-009: escala gráfica 50.048 mm (nominal 50, error 0.048, ±0.085) OK
$ node --no-warnings tools/docs/validation/tests/pdf-scale.regression.ts
negativa → código 1 · positiva (ROB-001) → código 0 · REGRESIÓN OK

$ ezdxf 1.4.5 (entorno temporal fuera del repositorio): recover.readfile(ROB-002.dxf)
dxfversion AC1009 errors 0 fixes 0 · 934 líneas VISIBLE, 470 OCULTA, 258 FANTASMA, 8 textos   (B: 875 / 442 / 216)

$ node --no-warnings tools/docs/validation/determinism.ts --with-blender --with-browser   (C7)
47/47 recursos geométricos regenerados e idénticos · 0 no regenerados
$ node --no-warnings tools/docs/validation/determinism.ts                                  (C8, sin navegador ni Blender: C8 no cambia esos pasos)
40/40 recursos geométricos regenerados e idénticos · 9 no regenerados
  (5 de tools/docs/t4/browser.ts y 2 de Blender, idénticos en la ejecución completa de C7; las regresiones
   gltf-regression.json y hlr-chain-regression.json, ejecutadas aparte dos veces con salida idéntica)

$ node --no-warnings tools/docs/traceability/build-coverage.ts
94 elementos · cubierto 86 · pendiente D 8

$ node --no-warnings tools/docs/validation/manifest-check.ts
209 salidas (3 en release privada, 0 sin descargar) · 1285 entradas con hash · 4 entradas por ref git · 0 discrepancias   (C8)

$ gh release download docs-t4-models-c1 → los 3 archivos con el SHA-256 de models/t4/release.json

$ node --no-warnings tools/docs/lib/invariants.ts
OK tag final-2026-12-11 → 7976663 · OK diff de src, tests y configuración vacío · OK assets/reference-private sin archivos versionados
$ npm run typecheck → sin errores · $ npm test → Test Files 22 passed (22) · Tests 252 passed (252)
```

El determinismo se formula como en B: **«47/47 recursos geométricos regenerados idénticos»** (JSON de datos, SVG sin imágenes incrustadas, GLB solo geométricos, DXF y cajas de Blender). No se extiende a PDF, PNG, renders, GLB con texturas ni archivos `.blend`, que son de reproducibilidad visual. Los GLB con texturas **no** salen idénticos byte a byte entre ejecuciones (texturas canvas del navegador); su geometría sí.

No se ejecutaron las pruebas E2E: el código de la aplicación es idéntico a la etiqueta. Se ejecutarán en la fase F.

## 3b. Revisión de Codex (`codex review` sobre C1–C7)

Codex (`codex-cli 0.174.0`; base `8616631`, es decir, solo los commits de la fase C) devolvió **dos hallazgos P2**. Los dos se confirmaron en el código antes de corregirlos en C8:

| Hallazgo | Verificación | Corrección (C8) |
|---|---|---|
| La validación glTF aceptaba un informe truncado. Los dos GLB de la terminal llenaban los 50 mensajes del límite con avisos informativos `UNUSED_OBJECT` y el validador dejaba de revisar los búferes | Confirmado: los dos informes salían truncados. Validados sin límite: 0 errores, 0 avisos (171 y 207 informativos). Codex mostró que un NaN en una posición pasaba con 0 errores; reproducido en la regresión: 0 errores con el límite de 50, 3 sin límite | `validation/glb.ts` valida **sin límite** y **lanza un error** si el informe sale truncado. Así ninguna comprobación, del robot o de la terminal, puede aceptarlo. Regresión `tests/gltf-validation.regression.ts` |
| La correspondencia escena ↔ Blender omitía los grupos que faltaban en Blender. Además no comparaba los grupos sin nombre (anillos de las zonas de espera y rótulos colgados) | Confirmado en el código. Al quitar la cubierta de los datos de Blender, la comprobación seguía aprobando | Cada grupo de nivel superior del GLB tiene un identificador estable: su nombre, o `Node_<índice glTF>` si no lo tiene, que es el nombre que le da el importador de Blender (comprobado: los 9 grupos sin nombre coinciden índice a índice). Falla si falta o sobra cualquier grupo. Regresión `tests/t4-blender.regression.ts`: quitando la cubierta y quitando `Node_198`, código 1 y el grupo nombrado; con el archivo publicado, código 0 |

**El recuento anterior «55/55» solo contaba los grupos emparejados con nombre.** El recuento completo es **64/64**: 33 en A/B (28 con nombre y 5 sin nombre) y 31 en facturación (27 y 4).

## 3c. Ajustes de Work aplicados en C8

1. **Validación glTF completa**, protegida en la utilidad compartida del robot y de la terminal, con su regresión (§3b).
2. **Correspondencia completa con Blender** por identificadores estables de nodo, sin recurrir a envolventes, con regresiones quitando la cubierta y un grupo sin nombre. Recuento actualizado: 64/64 (§3b).
3. **Métricas:**
   - **Plano ↔ escena, elemento por elemento.** Hasta C7 los quioscos y las cintas se comprobaban con una envolvente conjunta (los 3 quioscos juntos; las dos filas de cada bloque juntas), que no demuestra que estén todos. Ahora cada quiosco (KIOSK-1 a 3) y cada fila de cintas (QB-CK-A-0/1, QB-CK-B-0/1) se comprueba por separado, incluidos sus tres postes. Los paños de vidrio S-1 a S-5 ya se comprobaban uno a uno. Resultado: 62/62 elementos con 0 m de desviación.
   - **Cobertura del plano en la T4.** Se conservan las dos cifras: con todos los obstáculos, 0,9895 en A/B y 0,9894 en facturación (primera formulación, bajo el umbral); con los obstáculos macizos, 1 (0 px sin cubrir) y 0,999974 (12 de 463 420 px, bordes de los quioscos). Los elementos excluidos se identifican con su propia cifra: S-1 a S-5 dan 0 y cada fila QB-* da 0,5. **La cifra con exclusiones no es una cobertura total**; el cambio de criterio, posterior al primer resultado, queda explicado en `comparison.json` (`coverageHistory`) y en §4.
   - **Robot.** Se identifican las piezas vistas de canto en cada vista: en el lateral, `frontScreen` (202 muestras), `rearDisplay` (210) y `helpLabel` (46); en la planta, `frontScreen` (48); ninguna en el alzado; 0 muestras fuera de la silueta sin explicar. VAL-ROB-001 muestra primero la cifra con todas las líneas (100 %, 93,14 %, 98,96 %) y después la filtrada (100 % en las tres vistas), señalada como no total. El 100 % de la fase B queda explicado como efecto del error de encadenado.
   - **Regresión del encadenado** (`tests/hlr-chain.regression.ts`): conserva las aristas de los recorridos A → B → A y de las siguientes, donde el algoritmo anterior perdía 2 de 4 y 2 de 5. Los dos casos de control no cambian y la isla vista desde arriba conserva sus cuatro aristas.
   - La descripción de la PR ya no presenta el «100 %» histórico sin su limitación.
4. **Maquetación de T4-004:**
   - el título, la tabla de destinos y la escala gráfica ocupan ahora bandas separadas;
   - las cuatro llamadas de la izquierda (cintas, mostrador 785, panel de salidas y quioscos) quedan en el margen, fuera de la planta, y sus detalles pasan a la nota 4;
   - escala impresa comprobada: 99,936 mm para 100 mm.
5. **Decisiones:**
   - se aceptan los 28,6 MB actuales, manteniendo las vistas previas y su calidad;
   - se mantiene la release privada para los modelos pesados;
   - no se configura Git LFS.
6. **Nota sobre T4-OBS-3** para Claude Desktop y para las capturas de facturación: [`docs/technical/t4/T4-OBS-3_NOTA.md`](../technical/t4/T4-OBS-3_NOTA.md), con copia `NOTA_T4-OBS-3.md` junto a las capturas de `medios-7976663-facturacion`. Contenido:
   - versiones afectadas: desde `d63cb71` hasta `7976663`, solo en el escenario de facturación; no afecta a `8a91a40`;
   - qué sí se ve y posible efecto en la orientación, sin datos que lo midan;
   - capturas en que aparece: F03 y F06 (identificación visual);
   - recomendación de redacción.

   No se modifican la memoria original ni el simulador.

## 4. Decisiones adoptadas (convenciones de la documentación, sin entradas en `DECISIONS.md`)

- **Plantas:** corte horizontal a 1,50 m (islas, mostradores y cintas quedan por debajo y se ven; espinas, pilares, vidrio y muros se cortan). Norte arriba. La planta de techos es reflejada: vista desde abajo y orientada como la planta.
- **Escalas:** 1:1000, 1:500, 1:200, 1:100 y 1:50 de ISO 5455, y 1:250 en la sección A-A para que la isla sea legible (escala de arquitectura habitual; se indica en la lámina). Una escala gráfica por escala.
- **Alzados y secciones:** solo líneas vistas. El vidrio y las barandillas, translúcidos en el simulador, se dibujan como superficies.
- **Cotas:** se miden sobre las mallas del GLB, no se copian del JSON del plano; la comparación plano ↔ escena (0 m de desviación) prueba que coinciden.
- **Siluetas para comparar:** sin cubierta y **sin el plano del suelo**. Con el suelo, la silueta de planta sale negra entera y no sirve.
- **Comprobación «plano cubierto por WebGL»:**
  - se aplica a los obstáculos cuyo cuerpo llena su forma en planta;
  - los paños de vidrio (0,05 m dentro de un rectángulo de navegación de 0,40 m) y las filas de cintas (0,02 m dentro de 0,10 m) son más finos que un píxel de 0,1 m. Se comprueban uno a uno en la comparación de cajas y aquí se informan con su propia cifra;
  - **la primera formulación los incluía y daba 0,9895, bajo el umbral de 0,99.** Se cambió después de ver ese resultado; por eso se registran las dos cifras y la cifra con exclusiones no se presenta como cobertura total (C8).
- **Avatar del pasajero:** se documenta en T4-011 (vistas a 1:50), que es donde espera el pasajero, en lugar de abrir una lámina más.
- **Release:** nombre `docs-t4-models-c1`, prerelease, rama de documentación como destino. Los archivos se preparan en una carpeta ignorada por Git y se registran en el manifiesto con su hash antes de publicarse.
- **Binarios visuales sin cambio de contenido:** al revalidar se regeneraron PDF, PNG, siluetas de Blender y `companero.blend` del robot sin cambiar su contenido (fechas del PDF, ruido de rasterizado, metadatos de guardado). Se restauran las copias versionadas y el manifiesto apunta a ellas, como en B7. Solo se versionan de nuevo las láminas cuyo SVG cambió.

## 5. Hallazgos

**Error del motor de líneas ocultas que afectaba a la fase B (corregido).**
- **Causa:** en `chain()` de `lib/hlr.ts`, al unir segmentos en polilíneas, una vuelta atrás (A → B → A) se trataba como un punto colineal y se eliminaba. Pasa, por ejemplo, con las aristas superior e inferior de una caja vista desde arriba, que coinciden en proyección. La polilínea se colapsaba y se perdían todas las aristas siguientes.
- **Cómo se encontró:** en la planta de facturación faltaban los bordes de las islas.
- **Corrección:** un punto solo se elimina si el trazo continúa en la misma dirección.
- **Efecto en las láminas del robot**, en cobertura de celdas de 0,1 mm (solo se añaden líneas; no desaparece ninguna):

  | Lámina | Visibles | Ocultas | Trazo y doble punto |
  |---|---|---|---|
  | ROB-001 | +6,1 % | +4,2 % | +59 % |
  | ROB-002 | +3,5 % | +6,6 % | +61 % |
  | ROB-005 | +8,1 % | +7,5 % | +286 % |
  | ROB-006 | +1,0 % | 0 % | +111 % |
  | ROB-009 | +9,3 % | +5,8 % | — |
  | ROB-010 | +22,1 % | +11,7 % | +111 % |
  | VAL-ROB-001 | +2,4 % | 0 % | +204 % |

  En ROB-005, por ejemplo, ahora aparece el banderín en la planta. ROB-003, ROB-004, ROB-007 y ROB-008 no cambian.
- **Por qué no lo detectó la validación de B:** sus métricas miraban el contorno exterior y si las líneas dibujadas caían sobre la silueta; las líneas que faltaban no fallaban ninguna de las dos.

**Métrica del robot corregida.**
- Tras la corrección, las líneas visibles sobre la silueta bajan al 93,14 % en la vista lateral y al 98,96 % en la superior.
- Todas las muestras fuera de la silueta son aristas de piezas planas vistas exactamente de canto:
  - lateral: `frontScreen` 202, `rearDisplay` 210 y `helpLabel` 46;
  - planta: `frontScreen` 48;
  - 0 muestras fuera de la silueta sin explicar.

  Una lámina plana de canto se dibuja como una línea, pero WebGL no la rasteriza.
- El 100 % de B era en parte un efecto del error: precisamente esas aristas A → B → A eran las que se perdían.
- Se conservan las dos cifras: con todas las líneas (100 %, 93,14 %, 98,96 %) y sin las piezas planas de canto (100 % en las tres vistas). **Esta última es filtrada, no una cobertura total**, y así figura en `comparison.json` y en VAL-ROB-001.
- El contorno dibujado del alzado pasa del 99,26 % (B) al 100 %.

**Cuatro observaciones nuevas del simulador**, medidas sobre la geometría y no corregidas (`t4/OBSERVATIONS.md`):
- **T4-OBS-1:** los brazos de PY-1 y PY-5 salen del sector (hasta x = −3,12 m y 147,14 m). El de PY-5 queda fuera de la cubierta.
- **T4-OBS-2:** cada paño de fachada tiene altura constante (cubierta en su extremo oeste − 1 m) mientras la cubierta ondula sobre él. Quedan huecos de hasta 2,97 m y el vidrio sobresale hasta 0,40 m por encima de la cubierta.
- **T4-OBS-3:** los rótulos elevados de los bloques 796–799 y 840–843 se ven **en blanco**. Sus dos caras con textura (z = 14,850 y 43,650) quedan dentro de la caja del marco (14,830–14,870 y 43,630–43,670). Se ve igual en WebGL con el componente real y en Cycles.
- **T4-OBS-4:** la cápsula del avatar del pasajero empieza a 0,08 m del suelo. Solo se ve en las vistas de observación e investigador.

**Comparación con las mediciones propias de T-12** (T4-010):
- Todas las medidas del modelo caen dentro del rango con lectura; la longitud de la sección, que solo tiene rango por escalas, cae dentro de él.
- El ancho de isla (14,00 frente a 13,68–13,88) y la holgura sur (9,50 frente a 8,82–8,95) quedan fuera del rango por escalas. Corresponde a lo aprobado en D-021: ancho redondeado a 14 m y holgura sur ajustada para que el fondo sume 57 m.
- Los cuatro accesos del sector coinciden con AC-1 a AC-4 medidos, con desplazamientos de bordes de 0,05 a 0,44 m (lectura ±0,54 m).

**Otras diferencias de modelado**, documentadas en `t4/DIMENSIONS.md`:
- una fila de 5 pilares cada 36 m, como aparecen dibujados, frente a la modulación de 9 × 18 m de T-13;
- cubierta que solo varía con x, frente a las vigas en ala de gaviota de T-13;
- montantes de fachada cada ≈ 3 m, frente al módulo de 9 m de T-13;
- gradiente de color de los pilares limitado al sector.

**Incidente durante la fase.**
- `pdf-scale.ts` y el lector de siluetas dejaban en la carpeta temporal del sistema un BMP de ≈ 52 MB por medición. Se habían acumulado ≈ 9 GB (143 carpetas) en las validaciones de esta rama y el disco se llenó.
- Solo se borraron esas carpetas temporales (`hri-pdf-*`, `hri-mask-*`).
- Las dos funciones borran ahora su BMP al leerlo, y la rasterización de cada PDF se reutiliza dentro de una ejecución.

## 6. Limitaciones y riesgos

**Almacenamiento: por encima del presupuesto orientativo, aceptado por Work en C8.**
- La documentación en Git suma **28,6 MB** para las fases A + B + C, frente a 25 MB. Los modelos pesados ya están fuera (7,26 MB en la release).
- La fase C añade 12,9 MB de archivos nuevos:
  - láminas T4: 7,0 MB (SVG 2,2, PDF 2,3, PNG 2,5);
  - renders y capturas: 2,7 MB;
  - GLB geométricos: 2,5 MB;
  - validación: 0,4 MB.
- La regeneración de las láminas del robot añade además 3,7 MB al historial (archivos versionados que cambian).
- El exceso lo producen los planos y los renders.
- **Decisión de Work (C8):** se acepta el tamaño actual, manteniendo las vistas previas y su calidad, y la release privada para los modelos pesados, sin Git LFS.

**Otras limitaciones:**
- **Líneas de las láminas T4:** no tienen una métrica de «líneas sobre la geometría» como el robot. Con el suelo y la cubierta, toda la planta es geometría y la métrica no discrimina. Lo validan la comparación de cajas plano ↔ escena, el IoU WebGL/Blender, la comparación visual de T4-007 y la regresión de la corrección en el robot.
- **Texturas:** las láminas no dibujan texturas (números de mostrador, panel de salidas, rótulos). Están en los GLB con texturas de la release, en los renders y en las capturas de la aplicación.
- **Release:** para descargarla hace falta acceso al repositorio privado. Sin ella, `manifest-check` cuenta esos archivos como «sin descargar» y no falla.
- **Exportación en el navegador:** `browser.ts` necesita Chrome visible con GPU. Los renders WebGL y las texturas pueden variar en otro equipo. La geometría exportada ha salido idéntica en cinco ejecuciones.
- **Iluminación en Cycles:** tres soles con la dirección de las luces de la escena y cielo cálido. La hemisférica y la ambiental no existen en glTF. Son renders de presentación, no mediciones.

## 7. Preguntas para la revisión

Resueltas por Work en C8 (§3c):
- el tamaño se acepta;
- las métricas reformuladas se mantienen, conservando las cifras originales, con los elementos excluidos identificados y sin presentar la cifra filtrada como cobertura total;
- T4-OBS-3 se documenta en una nota para la memoria y las capturas, sin modificar ahora la memoria ni el simulador.

No quedan preguntas abiertas de la fase C.

## 8. Siguiente fase

**D — Diagramas de arquitectura y documentos desactualizados**, tras la revisión de C: diagramas de arquitectura del software (Mermaid), documentación de la interfaz HTML (los 8 elementos pendientes de la matriz) y actualización de los documentos que lo necesiten, sin borrar la documentación histórica.
