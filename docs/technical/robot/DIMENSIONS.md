# Compañero · cotas y procedencia

Generada por `tools/docs/robot/docs-md.ts` ([data/companero.dimensions.json](data/companero.dimensions.json)). Cada cota se **calcula sobre la geometría implementada** (Box3 de las mallas, parámetros de las geometrías three.js o raycast) y, cuando existe, se compara con la constante de diseño de `B_DIMENSIONS` (`conceptB.ts` L10). Todas las dimensiones del robot son **supuestos de diseño del proyecto** (D-024): no son medidas de un robot fabricado ni del robot de Incheon.

| ID | Cota | Valor (mm) | Constante declarada (mm) | Cómo se obtiene | Nota |
|---|---|---|---|---|---|
| `H` | Altura total (suelo → extremo del mástil y del banderín) | **1950** | 1950 | max(Box3) de pole y flag |  |
| `W` | Anchura total sin arco (anillo luminoso) | **480** | 480 | Box3 de todas las piezas salvo arrivalArc |  |
| `Dp` | Fondo total sin arco (anillo trasero → frente del asidero) | **450** | 420 | Box3 de todas las piezas salvo arrivalArc | El asidero sobresale 3 cm del anillo: el fondo efectivo es 450 mm, no 420 mm. |
| `body.top` | Altura de la carcasa (cara superior del cuerpo) | **1220** | 1240 | Box3(body).max.y | La constante bodyTop (1240) define el arranque del mástil; el cuerpo modelado termina en 1220. |
| `body.size` | Cuerpo (ancho × fondo × alto) | **460** | — | Box3(body): 460 × 400 × 1100 |  |
| `body.bottom` | Arranque del cuerpo sobre el suelo | **120** | — | Box3(body).min.y |  |
| `plinth.h` | Altura del zócalo | **140** | — | Box3(plinth).max.y |  |
| `plinth.size` | Zócalo (ancho × fondo) | **440** | — | Box3(plinth): 440 × 380 |  |
| `band.y` | Anillo luminoso: cara inferior / superior | **655** | 655 | Box3(band).y: 655–705 |  |
| `band.size` | Anillo luminoso (ancho × fondo exteriores) | **480** | — | Box3(band): 480 × 420 |  |
| `screen.c` | Centro de la pantalla frontal | **1030** | 1030 | centro de Box3(frontScreen).y |  |
| `screen.size` | Pantalla frontal visible (ancho × alto) | **280** | — | Box3(frontScreen): 280 × 200 |  |
| `bezel.size` | Marco de la pantalla (ancho × alto × espesor) | **310** | — | Box3(bezel): 310 × 240 × 30 |  |
| `grip.c` | Centro del asidero «Pedir ayuda» | **860** | 860 | centro de Box3(helpGrip).y |  |
| `grip.size` | Asidero (ancho × alto × fondo) | **240** | — | Box3(helpGrip): 240 × 50 × 50 |  |
| `label.c` | Centro del rótulo impreso | **802** | — | centro de Box3(helpLabel).y |  |
| `label.size` | Rótulo (ancho × alto) | **220** | — | Box3(helpLabel): 220 × 45 |  |
| `rear.c` | Centro de la pantalla trasera | **1000** | 1000 | centro de Box3(rearDisplay).y |  |
| `rear.size` | Pantalla trasera (ancho × alto) | **320** | — | Box3(rearDisplay): 320 × 210 |  |
| `pole.len` | Mástil: longitud | **710** | 710 | Box3(pole).y: 1240–1950 |  |
| `pole.d` | Mástil: diámetro inferior / superior | **24** | — | CylinderGeometry radiusBottom 0.012, radiusTop 0.009 |  |
| `pole.axis` | Mástil: eje (x, z) respecto al centro de la huella | **120** | — | centro de Box3(pole): x 120, z -120 |  |
| `flag.size` | Banderín (ancho × alto) | **180** | — | Box3(flagFront): 180 × 240 |  |
| `arc.r` | Arco de llegada: radio interior / exterior | **450** | — | RingGeometry 0.45–0.56 m, sector 126° |  |
| `arc.y` | Arco de llegada: altura sobre el suelo | **12** | — | centro de Box3(arrivalArc).y |  |
| `arc.z` | Arco de llegada: extensión en z (negativo = detrás) | **-560** | — | Box3(arrivalArc).z: -560 … -204.3 | OBS-2: queda detrás del robot. |
| `gap.mast` | Hueco entre la base del mástil y la carcasa (raycast) | **24,4** | — | rayos verticales desde la base del mástil (17 puntos): mín. 24.4, máx. 32.8 | OBS-1: el mástil no toca la carcasa. |
| `nav.r` | Huella de navegación (radio, colisión simulada) | **275** | — | DEFAULT_NAV_PARAMS.footprintRadius (src/sim/nav/grid.ts) |  |
| `nav.clear` | Holgura de navegación | **150** | — | DEFAULT_NAV_PARAMS.clearance (src/sim/nav/grid.ts) |  |
| `r.max` | Radio máximo de la geometría en planta (sin arco) | **273,6** | — | máx. √(x² + z²) de todos los vértices salvo arrivalArc | Dentro de la huella de navegación de 275 mm. |
