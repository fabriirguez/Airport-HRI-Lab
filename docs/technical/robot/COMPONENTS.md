# Compañero · tabla de componentes

Generada por `tools/docs/robot/docs-md.ts` a partir de [data/companero.geometry.json](data/companero.geometry.json), que se extrae ejecutando `buildConceptB()` (`src/scene/robot/concepts/conceptB.ts`, commit `7976663`). **Son todas las piezas que existen en el modelo: 12 mallas, 4612 triángulos.** No hay ruedas, motores, sensores, batería, chasis ni piezas internas (ver [CAPABILITIES.md](CAPABILITIES.md)).

Sistema del robot: +Y arriba, +Z hacia delante, origen en el suelo y en el centro de la huella. Envolvente y centro en mm (Box3 en el sistema del robot). Material: tipo three.js, color base, rugosidad (r), metalicidad (m) y emisión. Los colores y la emisión del anillo, el asidero, el banderín y el arco cambian con el estado ([STATES.md](STATES.md)).

| Nº | Pieza | Nombre | Grupo | Geometría | Envolvente x × y × z | Centro (x, y, z) | Material (estado inicial) | Triáng. | Función | Código |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `plinth` | Zócalo | (raíz) | RoundedBox | 440 × 140 × 380 | (0, 70, 0) | Standard #30343b · r 0.55 · m 0.2 | 972 | visual | [L31](../../../src/scene/robot/concepts/conceptB.ts#L31) |
| 2 | `body` | Cuerpo (carcasa) | (raíz) | RoundedBox | 460 × 1100 × 400 | (0, 670, 0) | Standard #f6f3ec · r 0.28 · m 0.04 | 2028 | visual | [L32](../../../src/scene/robot/concepts/conceptB.ts#L32) |
| 3 | `band` | Anillo luminoso 360° | (raíz) | Extrude | 480 × 50 × 420 | (0, 680, 0) | Standard #ffe0d6 · r 0.3 · m 0 · emisión #ffe0d6 × 0.25 | 288 | señal de estado (color e intensidad) | [L39](../../../src/scene/robot/concepts/conceptB.ts#L39) |
| 4 | `bezel` | Marco de pantalla | (sin nombre) | RoundedBox | 310 × 240 × 30 | (0, 1030, 216) | Standard #30343b · r 0.35 · m 0.15 | 588 | visual | [L43](../../../src/scene/robot/concepts/conceptB.ts#L43) |
| 5 | `frontScreen` | Pantalla frontal | (sin nombre) | Plane | 280 × 200 × 0 | (0, 1030, 232,5) | Basic #1d1f24 · sin tone mapping | 2 | pantalla informativa (texto por estado); lo pulsable es el panel HTML | [L44](../../../src/scene/robot/concepts/conceptB.ts#L44) |
| 6 | `helpGrip` | Asidero «Pedir ayuda» | (raíz) | RoundedBox | 240 × 50 × 50 | (0, 860, 215) | Standard #ff6a4d · r 0.3 · m 0 · emisión #ff6a4d × 1.2 | 588 | señal (brilla en espera y ayuda); sin función física | [L45](../../../src/scene/robot/concepts/conceptB.ts#L45) |
| 7 | `helpLabel` | Rótulo impreso | (raíz) | Plane | 220 × 45 × 0 | (0, 802, 211) | Basic #30343b · sin tone mapping | 2 | texto impreso; cambia en C09 | [L47](../../../src/scene/robot/concepts/conceptB.ts#L47) |
| 8 | `rearDisplay` | Pantalla trasera | (raíz) | Plane | 320 × 210 × 0 | (0, 1000, -202) | Basic #1d1f24 · sin tone mapping | 2 | pantalla informativa trasera (ruta activa) | [L51](../../../src/scene/robot/concepts/conceptB.ts#L51) |
| 9 | `pole` | Mástil | (raíz) | Cylinder | 22,8 × 710 × 24 | (120, 1595, -120) | Standard #30343b · r 0.5 · m 0.4 | 40 | visual | [L53](../../../src/scene/robot/concepts/conceptB.ts#L53) |
| 10 | `flagBack` | Banderín · cara trasera | flag | Shape | 180 × 240 × 0 | (30, 1830, -122) | Standard #ff6a4d · r 1 · m 0 · emisión #ff6a4d × 0.35 | 3 | señal: letra de destino o ✓ (según estado) | [L66](../../../src/scene/robot/concepts/conceptB.ts#L66) |
| 11 | `flagFront` | Banderín · cara delantera | flag | Shape | 180 × 240 × 0 | (30, 1830, -118) | Standard #ff6a4d · r 1 · m 0 · emisión #ff6a4d × 0.35 | 3 | señal: letra de destino o ✓ (según estado) | [L67](../../../src/scene/robot/concepts/conceptB.ts#L67) |
| 12 | `arrivalArc` | Arco de suelo | (raíz) | Ring | 997,9 × 0 × 355,7 | (0, 12, -382,1) | Standard #ff6a4d · r 0.3 · m 0 · emisión #ff6a4d × 0.9 · opacidad 0.85 | 96 | señal de espera y llegada (según estado) | [L70](../../../src/scene/robot/concepts/conceptB.ts#L70) |

Envolvente total sin el arco de suelo: **480 × 450 × 1950 mm** (x × z × y). Con el arco (solo visible en espera y llegada): x ±499 mm, z de −560 a +240 mm. Láminas: [ROB-001](sheets/ROB-001.pdf) (general), [ROB-003](sheets/ROB-003.pdf) (despiece), [ROB-005](sheets/ROB-005.pdf) (envolvente). Modelo: [companero_geometry.glb](../models/robot/companero_geometry.glb).
