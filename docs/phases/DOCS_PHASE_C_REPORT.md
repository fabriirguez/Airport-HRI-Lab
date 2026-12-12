# Informe de la fase C (documentación de ingeniería) — Terminal T4

Fecha: 2026-12-12 · Estado: **en revisión** (puerta de revisión humana antes de la fase D) · Rama `docs/presentacion-ingenieria` (PR #21, borrador) · Geometría fuente: `final-2026-12-11` (`7976663`), sin cambios.

## 1. Objetivos y criterios de aceptación

| ID | Criterio (Work, revisión de `6f84474`, y plan aprobado) | Resultado | Evidencia |
|---|---|---|---|
| C-1 | Planos y modelos de la terminal **desde la geometría real del simulador** | cumplido: el componente `<Terminal>` sin cambios se monta en una página documental y se exporta a GLB; las láminas son vistas con eliminación de líneas ocultas de esas mallas, y las cotas se miden sobre ellas | `tools/docs/web/terminal.tsx`, `tools/docs/t4/browser.ts`, `t4/sheets/` |
| C-2 | Diferencias de navegación entre A/B y facturación | cumplido: rejillas y rutas A* de los dos escenarios con el código del simulador; facturación añade 7 obstáculos de mobiliario (+336 celdas en la rejilla del robot) | T4-008, T4-009, `t4/NAVIGATION.md` |
| C-3 | Medidas estimadas visibles e identificación de reconstrucción didáctica | cumplido: rótulo obligatorio en las 11 láminas; cada cota lleva su clase (documentada, inferida, didáctica, supuesto, implementada) y su rango de referencia | `t4/DIMENSIONS.md`, notas de cada lámina |
| C-4 | OBS-1, OBS-2 y OBS-3 del robot conservadas, sin alterar el robot | cumplido: no cambian ni el robot ni sus documentos de observaciones | `robot/OBSERVATIONS.md` |
| C-5 | Planos, fuentes, scripts y modelos compactos en Git; modelos pesados en una release privada con versión, hashes y enlace desde el manifiesto; sin Git LFS; etiqueta sin mover | cumplido para los modelos pesados (§6 sobre el total) | release `docs-t4-models-c1`, `models/t4/release.json`, campo `release` del manifiesto |
| C-6 | Comparación simulador / plano / Blender | cumplido: 7/7 comprobaciones | `validation/t4/comparison.json`, T4-007, T4-010 |
| C-7 | Matriz de cobertura: los 61 elementos de la terminal y el avatar del pasajero | cumplido: 86 de 94 elementos «cubierto»; quedan los 8 de la interfaz HTML (fase D) | `validation/COVERAGE.md` |
| C-8 | Invariantes: `src/`, `tests/` y configuración idénticos a la etiqueta; `typecheck` y pruebas en verde | cumplido | §3 |
| C-9 | PR en borrador y parada para revisión | cumplido | PR #21 |

## 2. Cambios realizados

Solo archivos nuevos o regenerados en `docs/technical/`, `tools/docs/` y `docs/phases/`. No cambian `src/`, `tests/`, `floorplans/`, `package.json` ni la configuración. Commits C1 a C6 y este informe.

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

**Release privada** `docs-t4-models-c1` (prerelease, repositorio privado): `terminal_ab_textured.glb` (1,43 MB), `terminal_facturacion_textured.glb` (2,81 MB) y `terminal_t4.blend` (3,01 MB).

## 3. Verificaciones ejecutadas (salida real)

```
$ node --no-warnings tools/docs/t4/data.ts
ab: robot 94308/184320 bloqueadas · pasajero 92692/184320 · CK-A robot 35.87 m pasajero 38.37 m · CK-B robot 35.95 m pasajero 38.43 m
facturacion: robot 94644/184320 bloqueadas · pasajero 92926/184320 · ZM2041 robot 35.87 m pasajero 38.77 m · ZM2043 robot 35.87 m pasajero 38.77 m · ZK1187 robot 35.95 m pasajero 38.43 m · DESK-785 robot 14.59 m pasajero 17.08 m
referencia A/B: CK-A 35.87/35.87 38.37/38.37 · CK-B 35.95/35.95 38.43/38.43

$ node --no-warnings tools/docs/validation/t4-compare.ts
glTF terminal_ab_geometry.glb: 0 errores, 0 avisos · terminal_facturacion_geometry.glb: 0 errores, 0 avisos · passenger_avatar.glb: 0 errores, 0 avisos
plano ↔ escena: 58/58 elementos, desviación máx. 0 m
escena ↔ Blender: 55/55 grupos, desviación máx. 0 m
siluetas ab: IoU WebGL/Blender 0.9994 · obstáculos macizos del plano cubiertos por WebGL 1 (todos, incluidos los finos: 0.9895)
siluetas facturacion: IoU WebGL/Blender 0.9924 · obstáculos macizos del plano cubiertos por WebGL 1 (todos, incluidos los finos: 0.9894)
rejillas: {"now":94308,"audit":94308} {"now":94644,"audit":94644}
{"gltfNoErrors":true,"planInScene":true,"sceneVsBlender":true,"iouWebglBlender":true,"planCovered":true,"gridsAsAudit":true,"routesAsReference":true} APROBADO

$ node --no-warnings tools/docs/validation/robot-pdf-scale.ts --sheets <T4-001…T4-011 salvo T4-007, sin escala> --out docs/technical/validation/t4/pdf-scale.json
16 escalas gráficas (1:1000, 1:500, 1:250, 1:200, 1:100 y 1:50), todas OK · error máximo 0,064 mm (tolerancia ±0,085 mm)

$ node --no-warnings tools/docs/validation/robot-compare.ts          (robot, tras la corrección del motor)
front    IoU 0.9995 · líneas del plano sobre la geometría 100.00 % (con piezas planas de canto 100.00 %, 0 muestras de canto) · contorno dibujado 100.00 %
leftSide IoU 0.9993 · líneas del plano sobre la geometría 100.00 % (con piezas planas de canto 93.14 %, 458 muestras de canto) · contorno dibujado 100.00 %
top      IoU 0.9984 · líneas del plano sobre la geometría 100.00 % (con piezas planas de canto 98.96 %, 48 muestras de canto) · contorno dibujado 100.00 %
24/24 comprobaciones dentro de umbral

$ node --no-warnings tools/docs/validation/robot-pdf-scale.ts      (PDF regenerados del robot)
ROB-001, ROB-002, ROB-005, ROB-009: escala gráfica 50.048 mm (nominal 50, error 0.048, ±0.085) OK
$ node --no-warnings tools/docs/validation/tests/pdf-scale.regression.ts
negativa → código 1 · positiva (ROB-001) → código 0 · REGRESIÓN OK

$ ezdxf 1.4.5 (entorno temporal fuera del repositorio): recover.readfile(ROB-002.dxf)
dxfversion AC1009 errors 0 fixes 0 · 934 líneas VISIBLE, 470 OCULTA, 258 FANTASMA, 8 textos   (B: 875 / 442 / 216)

$ node --no-warnings tools/docs/validation/determinism.ts --with-blender --with-browser
47/47 recursos geométricos regenerados e idénticos · 0 no regenerados

$ node --no-warnings tools/docs/traceability/build-coverage.ts
94 elementos · cubierto 86 · pendiente D 8

$ node --no-warnings tools/docs/validation/manifest-check.ts
206 salidas (3 en release privada, 0 sin descargar) · 1275 entradas con hash · 4 entradas por ref git · 0 discrepancias

$ gh release download docs-t4-models-c1 → los 3 archivos con el SHA-256 de models/t4/release.json

$ node --no-warnings tools/docs/lib/invariants.ts
OK tag final-2026-12-11 → 7976663 · OK diff de src, tests y configuración vacío · OK assets/reference-private sin archivos versionados
$ npm run typecheck → sin errores · $ npm test → Test Files 22 passed (22) · Tests 252 passed (252)
```

El determinismo se formula como en B: **«47/47 recursos geométricos regenerados idénticos»** (JSON de datos, SVG sin imágenes incrustadas, GLB solo geométricos, DXF y cajas de Blender). No se extiende a PDF, PNG, renders, GLB con texturas ni archivos `.blend`, que son de reproducibilidad visual. Los GLB con texturas **no** salen idénticos byte a byte entre ejecuciones (texturas canvas del navegador); su geometría sí.

No se ejecutaron las pruebas E2E: el código de la aplicación es idéntico a la etiqueta. Se ejecutarán en la fase F.

## 4. Decisiones adoptadas (convenciones de la documentación, sin entradas en `DECISIONS.md`)

- **Plantas:** corte horizontal a 1,50 m (islas, mostradores y cintas quedan por debajo y se ven; espinas, pilares, vidrio y muros se cortan). Norte arriba. La planta de techos es reflejada: vista desde abajo y orientada como la planta.
- **Escalas:** 1:1000, 1:500, 1:200, 1:100 y 1:50 de ISO 5455, y 1:250 en la sección A-A para que la isla sea legible (escala de arquitectura habitual; se indica en la lámina). Una escala gráfica por escala.
- **Alzados y secciones:** solo líneas vistas. El vidrio y las barandillas, translúcidos en el simulador, se dibujan como superficies.
- **Cotas:** se miden sobre las mallas del GLB, no se copian del JSON del plano; la comparación plano ↔ escena (0 m de desviación) prueba que coinciden.
- **Siluetas para comparar:** sin cubierta y **sin el plano del suelo**. Con el suelo, la silueta de planta sale negra entera y no sirve.
- **Comprobación «plano cubierto por WebGL»:** se aplica a los obstáculos cuyo cuerpo llena su forma en planta. Los paños de vidrio (0,05 m dentro de un rectángulo de navegación de 0,40 m) y las cintas de fila (0,02 m dentro de 0,10 m) son más finos que un píxel de 0,1 m. Ya se comprueban con exactitud en la comparación de cajas y aquí solo se informan. **La primera formulación los incluía y daba 0,9895, bajo el umbral de 0,99;** se cambió después de ver ese resultado, y por eso se dejan registradas las dos cifras.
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
- Todas las muestras fuera de la silueta (458 y 48) son aristas de piezas planas vistas exactamente de canto: pantalla frontal, pantalla trasera y rótulo. Una lámina plana de canto se dibuja como una línea, pero WebGL no la rasteriza.
- El 100 % de B era en parte un efecto del error: precisamente esas aristas A → B → A eran las que se perdían.
- La métrica separa ahora las piezas planas de canto: 100 % en las tres vistas sin ellas, y la cifra con ellas queda registrada en `comparison.json` y en VAL-ROB-001.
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

**Almacenamiento: por encima del presupuesto orientativo.**
- La documentación en Git suma **28,6 MB** para las fases A + B + C, frente a 25 MB. Los modelos pesados ya están fuera (7,26 MB en la release).
- La fase C añade 12,9 MB de archivos nuevos:
  - láminas T4: 7,0 MB (SVG 2,2, PDF 2,3, PNG 2,5);
  - renders y capturas: 2,7 MB;
  - GLB geométricos: 2,5 MB;
  - validación: 0,4 MB.
- La regeneración de las láminas del robot añade además 3,7 MB al historial (archivos versionados que cambian).
- El exceso lo producen los planos y los renders, que Work pidió conservar en Git. Opciones (pregunta 1 de §7):
  - **(a)** aceptar 28,6 MB;
  - **(b)** pasar a la release las vistas previas PNG de las láminas: 4,6 MB (T4 2,5; robot 2,1). El PDF y el SVG seguirían en Git;
  - **(c)** bajar la calidad de JPEG de los renders y el ancho de las vistas previas. Estimación sin medir: del orden de 1 a 2 MB.

**Otras limitaciones:**
- **Líneas de las láminas T4:** no tienen una métrica de «líneas sobre la geometría» como el robot. Con el suelo y la cubierta, toda la planta es geometría y la métrica no discrimina. Lo validan la comparación de cajas plano ↔ escena, el IoU WebGL/Blender, la comparación visual de T4-007 y la regresión de la corrección en el robot.
- **Texturas:** las láminas no dibujan texturas (números de mostrador, panel de salidas, rótulos). Están en los GLB con texturas de la release, en los renders y en las capturas de la aplicación.
- **Release:** para descargarla hace falta acceso al repositorio privado. Sin ella, `manifest-check` cuenta esos archivos como «sin descargar» y no falla.
- **Exportación en el navegador:** `browser.ts` necesita Chrome visible con GPU. Los renders WebGL y las texturas pueden variar en otro equipo. La geometría exportada ha salido idéntica en cinco ejecuciones.
- **Iluminación en Cycles:** tres soles con la dirección de las luces de la escena y cielo cálido. La hemisférica y la ambiental no existen en glTF. Son renders de presentación, no mediciones.

## 7. Preguntas para la revisión

1. **Presupuesto:** ¿se acepta 28,6 MB o se aplica la opción (b) o (c) de §6?
2. **Cambio de criterio en dos métricas, después de ver el primer resultado:**
   - cobertura del plano en la T4: los elementos más finos que un píxel se excluyen y se comprueban por cajas;
   - «líneas sobre la geometría» del robot: las piezas planas vistas de canto se cuentan aparte.

   Ambas cifras quedan registradas. ¿Se aprueban así?
3. **T4-OBS-3** (rótulos de bloque en blanco) afecta a la versión entregada en el escenario de facturación: las tiras de números y el panel de salidas sí se ven. Según la regla de la fase, no se corrige. ¿Debe mencionarse en la memoria o en el material de la defensa, junto a las capturas de facturación?

## 8. Siguiente fase

**D — Diagramas de arquitectura y documentos desactualizados**, tras la revisión de C: diagramas de arquitectura del software (Mermaid), documentación de la interfaz HTML (los 8 elementos pendientes de la matriz) y actualización de los documentos que lo necesiten, sin borrar la documentación histórica.
