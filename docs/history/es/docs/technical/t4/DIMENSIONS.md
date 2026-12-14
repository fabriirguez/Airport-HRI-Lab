# T4-P2 · dimensiones con su procedencia

Generado por `tools/docs/t4/docs-md.ts`. Datos: [data/t4.dimensions.json](data/t4.dimensions.json). **Todos los valores se miden sobre las mallas de la escena real** (GLB exportado de `<Terminal>` en el commit `7976663`), salvo los dos que se leen de la configuración (paso de mostradores, huella del quiosco). La columna «Clase» dice de dónde viene el número; «Incertidumbre / referencia» da el rango de las mediciones propias sobre T-12 cuando existe.

Clases:
- **documentada:** publicada por una fuente verificada de [SOURCE_REGISTER.md](../../../SOURCE_REGISTER.md) (T-13, T-14).
- **inferida:** proporción medida por nosotros en T-12 y convertida con la escala de referencia 0,2716 m/px (rango 0,27149–0,27536), aprobada en D-021.
- **didáctica:** decisión de diseño de la simulación (situación de mostradores, zonas de espera, tabiques de corte).
- **supuesto:** **supuesto de simulación** sin fuente: alturas, cubierta, pilares y mobiliario (D-018, D-028, D-029). Son estimaciones; no se deben citar como medidas de la T4.
- **implementada:** resulta del código a partir de otros valores.

| ID | Elemento | Valor (m) | Medido sobre | Clase | Base | Incertidumbre / referencia | Código |
|---|---|---|---|---|---|---|---|
| `T4.sector.width` | Largo del sector (x) | **144,00** | muro W-NORTH | inferida | D-021: 4 pasos de isla entre los ejes de los pasillos R1/R2 y R5/R6 | T-12: 143,27 (143,21–145,25) | [t4-p2-checkin.json L6](../../../src/data/floorplans/t4-p2-checkin.json#L6) |
| `T4.sector.depth` | Fondo del vestíbulo (límite del sector) | **57,00** | polígono SECTOR (plano) | documentada | T-14: edificio de 350 × 57 m | T-12: 56,22 (escalas 56,20–57,00; con lectura 55,43–57,77) | [t4-p2-checkin.json L295](../../../src/data/floorplans/t4-p2-checkin.json#L295) |
| `T4.facade.axis` | Eje de la fachada acristalada (y) | **56,80** | paño de S-3 | implementada | rectángulos S-1…S-5 del plano (y 56,6–57,0) | — | [Terminal.tsx L197](../../../src/scene/Terminal.tsx#L197) |
| `T4.island.width` | Ancho de isla | **14,00** | cuerpo de I2 | inferida | T-12 × escala, redondeado (D-021) | T-12: 13,69 (escalas 13,68–13,88; con lectura 12,91–14,65) | [Terminal.tsx L111](../../../src/scene/Terminal.tsx#L111) |
| `T4.island.length` | Largo de isla (N–S) | **36,50** | cuerpo de I2 | inferida | T-12 × escala (D-021) | T-12: 36,39 (escalas 36,38–36,90; con lectura 35,61–37,67) | [Terminal.tsx L111](../../../src/scene/Terminal.tsx#L111) |
| `T4.island.pitch` | Paso entre islas | **36,00** | cuerpos de I1 e I2 | inferida | T-12 × escala = 2 × 18 m (T-13), D-021 | T-12: 35,86 (escalas 35,85–36,36; con lectura 35,08–37,13) | [t4-p2-checkin.json L475](../../../src/data/floorplans/t4-p2-checkin.json#L475) |
| `T4.aisle` | Pasillo entre islas | **22,00** | cuerpos de I1 e I2 | inferida | paso − ancho (D-021) | — | [t4-p2-checkin.json L475](../../../src/data/floorplans/t4-p2-checkin.json#L475) |
| `T4.clear.north` | Holgura norte de las islas | **11,00** | cuerpo de I2 (desde y = 0) | inferida | T-12 × escala (D-021) | T-12: 11,00 (escalas 11,00–11,15; con lectura 10,23–11,92) | [t4-p2-checkin.json L475](../../../src/data/floorplans/t4-p2-checkin.json#L475) |
| `T4.clear.south` | Holgura sur de las islas (hasta y = 57) | **9,50** | cuerpo de I2 y SECTOR | didáctica | ajustada para que el fondo sume 57 m (D-021) | T-12: 8,83 (escalas 8,82–8,95; con lectura 8,06–9,72) | [t4-p2-checkin.json L475](../../../src/data/floorplans/t4-p2-checkin.json#L475) |
| `T4.band.depth` | Banda de huecos (y = 57 → fin) | **20,50** | suelo de BAND-3 | inferida | T-12 × escala (D-021) | T-12: 20,50 (escalas 20,50–20,79; con lectura 19,73–21,56) | [Terminal.tsx L153](../../../src/scene/Terminal.tsx#L153) |
| `T4.access.AC2` | Ancho del acceso AC-2 | **5,00** | hueco BAND-2 / BAND-3 | inferida | T-12 × escala (D-021) | T-12: 5,16 (escalas 5,16–5,23; con lectura 4,39–6,00) | [t4-p2-checkin.json L60](../../../src/data/floorplans/t4-p2-checkin.json#L60) |
| `T4.pillar.pitch` | Paso de los pilares en Y | **36,00** | fustes de PY-2 y PY-3 | inferida | como aparecen dibujados en T-12 (D-021); T-13 da puntales cada 18 m | T-12: 35,88 (escalas 35,86–36,38; con lectura 35,10–37,14) | [Terminal.tsx L87](../../../src/scene/Terminal.tsx#L87) |
| `T4.pillar.row` | Fila de pilares (y) | **29,00** | fuste de PY-2 | inferida | a media profundidad de las islas, como en T-12 | T-12: 28,11 | [t4-p2-checkin.json L140](../../../src/data/floorplans/t4-p2-checkin.json#L140) |
| `T4.pillar.trunkTop` | Altura del fuste (nudo) | **7,00** | nudo de PY-2 | supuesto | D-029 (acabado procedural) | sin fuente | [Terminal.tsx L90](../../../src/scene/Terminal.tsx#L90) |
| `T4.pillar.base` | Zócalo del pilar: altura · Ø inferior | **1,20** | zócalo de PY-2 | supuesto | D-029; Ø 1,20 = 2 × radio del círculo del plano | sin fuente | [Terminal.tsx L101](../../../src/scene/Terminal.tsx#L101) |
| `T4.roof.crest` | Cubierta: altura de cresta | **14,40** | superficie de cubierta | supuesto | ROOF_BASE 13,00 + ROOF_AMPLITUDE 1,40 (D-018, D-029) | sin fuente | [Terminal.tsx L14](../../../src/scene/Terminal.tsx#L14) |
| `T4.roof.trough` | Cubierta: altura de valle | **11,60** | superficie de cubierta | supuesto | D-018, D-029; periodo 18 m (módulo de T-13), cresta en x = 6 m | sin fuente | [Terminal.tsx L16](../../../src/scene/Terminal.tsx#L16) |
| `T4.island.body` | Altura del cuerpo de isla | **1,10** | cuerpo de I2 | supuesto | D-018 | sin fuente | [Terminal.tsx L111](../../../src/scene/Terminal.tsx#L111) |
| `T4.island.spine` | Altura de la espina central | **2,80** | espina de I2 | supuesto | D-018 | sin fuente | [Terminal.tsx L111](../../../src/scene/Terminal.tsx#L111) |
| `T4.wall.cut` | Tabiques de corte W-WEST / W-EAST (altura) | **4,00** | W-WEST | didáctica | límite del sector modelado, no un muro real (D-021) | — | [Terminal.tsx L212](../../../src/scene/Terminal.tsx#L212) |
| `T4.wall.north` | Muro norte (altura · espesor) | **4,00** | W-NORTH | supuesto | espesor 0,40 del plano; altura D-018 | sin fuente | [Terminal.tsx L212](../../../src/scene/Terminal.tsx#L212) |
| `T4.desk.pitch` | Paso de mostradores | **1,80** | configuración de facturación (posiciones de mostrador) | supuesto | D-028 (cotas estimadas) | sin fuente | [t4-p2.checkin.json L7](../../../src/data/checkin/t4-p2.checkin.json#L7) |
| `T4.desk.height` | Altura del frente de mostrador | **1,05** | frentes de I2 oeste | supuesto | D-028 | sin fuente | [Checkin.tsx L11](../../../src/scene/Checkin.tsx#L11) |
| `T4.desk.gantry` | Pórtico (altura con viga) | **2,10** | pórtico de I2 oeste | supuesto | D-028 | sin fuente | [Checkin.tsx L11](../../../src/scene/Checkin.tsx#L11) |
| `T4.desk.strip` | Tira de números (borde superior) | **2,70** | tira de I2 oeste | supuesto | de 2,10 a 2,70 m (D-028) | sin fuente | [Checkin.tsx L11](../../../src/scene/Checkin.tsx#L11) |
| `T4.block.sign` | Rótulo de bloque (borde inferior del marco) | **3,56** | marco del rótulo CK-A | supuesto | marco 4,28 × 1,47 m (D-028) | sin fuente | [Checkin.tsx L52](../../../src/scene/Checkin.tsx#L52) |
| `T4.board.width` | Panel de salidas (ancho) | **10,00** | cara del panel | supuesto | borde inferior a 2,50 m, visible entero desde START-1 (D-028) | sin fuente | [t4-p2.checkin.json L168](../../../src/data/checkin/t4-p2.checkin.json#L168) |
| `T4.kiosk` | Quiosco de autofacturación (huella) | **0,55** | cuerpos de quiosco (Box3 0,55 × 3,75 los tres) | supuesto | D-028 | sin fuente | [Terminal.tsx L243](../../../src/scene/Terminal.tsx#L243) |

## Diferencias conocidas con las referencias (documentadas, no corregidas)

- **Pilares.** El modelo tiene una sola fila de 5 árboles en Y cada 36 m, como aparecen **dibujados** en T-12 (D-021). T-13 describe una modulación estructural de 9 × 18 m y puntales cada 18 m en sentido longitudinal; el modelo no afirma el número real de soportes.
- **Cubierta.** La superficie solo varía con x (onda de 1,40 m alrededor de 13,00 m, periodo 18 m). T-13 describe vigas de cubierta en ala de gaviota de 72 m de envergadura cada 9 m. El modelo es un acabado procedural (D-029), no una reconstrucción de la cubierta.
- **Fachada.** Montantes cada ≈ 3 m (`Math.round(w / 3)` por paño); T-13 da una modulación de fachada de 9 m. La altura de cada paño es la de la cubierta en su extremo oeste − 1 m (T4-OBS-2).
- **Color de los pilares.** Pasa de amarillo a naranja con x dentro del sector (`COLUMN_FROM` → `COLUMN_TO`); es un recurso visual del modelo, no una medida del gradiente real.
- **Holguras.** El ancho de isla (14,00) y la holgura sur (9,50) quedan fuera del rango por escalas y dentro del rango con lectura: el ancho se redondeó y la holgura sur se ajustó para que el fondo sume 57 m (D-021). Comparación completa en la lámina [T4-010](sheets/T4-010.pdf).
