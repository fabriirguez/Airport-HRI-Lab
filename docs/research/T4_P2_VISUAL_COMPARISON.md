# Comparación visual · sector de facturación T4-P2

Fecha: 2026-12-02 · Estado: **para revisión de Work y Fabricio**. No se ha modificado el mapa 3D ni el floorplan. Relación: D-014, D-017, D-021 (abierta).

## 1. Qué se compara
El modelo actual (`floorplans/t4-p2-checkin.svg`, v1) con las referencias disponibles, centrado en **el acceso por el que entra el pasajero (START-1) y las dos islas de los destinos CK-A y CK-B**.

| Figura | Contenido | Distribución |
|---|---|---|
| `docs/floorplans/comparison/t4-p2-comparison.png` (+ `.svg`) | Esquema propio: proporciones medidas en la referencia frente al modelo actual, ambos con longitud de isla = 1 | Sí (elaboración propia, sin píxeles de la fuente) |
| `assets/reference-private/comparison/t12_p14_annotated_LOCAL-ONLY.png` | El plano de T-12 p. 14 con R3, R4, AC-2, pilares y cotas en píxeles marcados | **No** (© Aena / Exterior Plus). Solo en el Mac; ignorado por git |
| `docs/floorplans/comparison/t12-p14-measurements.json` | Coordenadas leídas en el raster de la referencia (±2 px) y correspondencia propuesta | Sí (medidas propias) |
| `docs/floorplans/comparison/t4-p2-ratios.json` | Proporciones calculadas por `tools/floorplan/compare.ts` | Sí |

## 2. Fuentes usadas
| ID | Qué permite | Límite |
|---|---|---|
| T-12 p. 14 (catálogo Aena / Exterior Plus, raster de 2122 × 1244 px) | Única referencia con las islas, los pilares y los accesos dibujados con proporciones medibles | Sin escala ni cotas; catálogo publicitario; no distribuible |
| T-02 (CRTM, «Planta segunda (salidas)») | Confirma una fila de unas 9–10 islas con remate en T al norte, un punto de información entre las islas 3.ª y 4.ª desde el oeste, y el vial con la parada del bus de tránsito | Axonométrico y sin escala: no permite medir ni muestra los accesos |
| T-05 / T-06 (prensa arquitectónica) | Gramática: pilares en Y, cubierta, bambú | Sin cotas |
| OpenStreetMap | Daría una escala georreferenciada | **No consultado**: el servidor público estaba saturado y el reintento fue bloqueado por el control de permisos de la sesión. Requiere vuestra autorización (§7) |

## 3. Correspondencia propuesta: el mismo acceso y las mismas dos islas
| Modelo actual | Referencia T-12 p. 14 | Referencia T-02 (CRTM) | Estado |
|---|---|---|---|
| I2, isla de **CK-A** (cara oeste) | **R3**, 3.ª isla desde el oeste; su cara oeste da al pasillo R2/R3 | 3.ª isla del esquema; el punto de información queda junto a ella | Propuesta. La identificación en T-12 es inequívoca; en T-02 depende de contar la isla parcial del extremo oeste |
| I3, isla de **CK-B** (cara este) | **R4**, 4.ª isla; su cara este da al pasillo R4/R5 | 4.ª isla del esquema | Propuesta |
| I1 / I4 | R2 / R5 | 2.ª / 5.ª | Propuesta |
| Acceso **A-1** y START-1 | **AC-2**, 2.º de 8 accesos desde el oeste: paso de unos 18 px a través de la banda de núcleos, que desemboca en el pasillo R2/R3 junto a la cara oeste de R3 | No dibujado | Propuesta. **En el modelo A-1 está desalineado**: queda a la izquierda de I1, mientras START-1 está en el pasillo I1/I2 |
| Franja de seguridad a todo lo ancho (D-017) | Control de seguridad centrado en el lado norte, entre F-D05 y F-D06 | No dibujado en esta planta | Diferencia conocida y aceptada en D-017 |

## 4. Medidas: qué se puede verificar y qué sigue siendo aproximado
**Verificable como proporción** significa que se mide en la referencia sin necesidad de escala; el error de lectura es de ±2 px, del orden del 1,5 % del paso entre islas. Ninguna medida en metros es verificable con las referencias actuales.

| Medida | Referencia (T-12) | Modelo actual | Estado | ¿Coincide? |
|---|---|---|---|---|
| Orientación de las islas | Perpendiculares a la fachada | Igual | Verificable (también en T-02) | Sí |
| Número de islas del vestíbulo | 10 | 4 (selección, D-017) | Verificable | No aplica: el modelo es una sección |
| Paso entre islas | Regular, 132 px (dispersión 3,5 px) | Regular, 18 m | Verificable que es regular | Sí (regular) |
| Pilares en Y: posición en x | Centrados entre islas, con el mismo paso que las islas | Centrados entre islas, con el mismo paso | Verificable | Sí |
| Pilares en Y: filas | **Una sola fila**, a media profundidad de las islas | **Seis filas** (retícula de 18 × 9 m) | Verificable | **No** |
| Proporción de isla, largo / ancho | 2,66 | 5,60 | Verificable | **No**: el modelo tiene islas mucho más estrechas |
| Paso / largo de isla | 0,99 | 0,64 | Verificable | **No** |
| Pasillo libre / ancho de isla | 1,62 | 2,60 | Verificable | **No** |
| Fondo del vestíbulo / largo de isla | 1,52 | 1,93 | Verificable | No (el modelo es más profundo) |
| Holgura norte / largo de isla | 0,29 | 0,39 | Verificable | Aproximado |
| Holgura sur / largo de isla | 0,23 | 0,54 | Verificable | **No** |
| Fachada | Banda de núcleos de 0,57 × largo de isla entre el vestíbulo y el vial; 8 accesos a través de ella | Fachada acristalada directa con 3 accesos | Verificable | **No** |
| Ancho de acceso / paso entre islas | 0,14 | 0,22 | Verificable | No |
| Posición de los accesos | En los pasillos entre islas, pegados a sus bordes | A-1 desalineado del pasillo de START-1 | Verificable | **No** |
| Cualquier medida en metros | — | Supuestos D-014 | **Aproximada**: el plano no tiene escala | — |
| Alturas, cubierta, número de mostradores por cara | No legibles o no dibujados | Supuestos D-018 | No verificable con estas fuentes | — |

### Metros aproximados (no verificables)
Como orden de magnitud, el símbolo de coche del vial mide unos 23,5 px. Si representa un turismo de 4,2 a 4,8 m, la escala sería de 0,18 a 0,20 m/px. Es un símbolo, no una cota, así que estos valores solo sirven para comprobar que los supuestos son plausibles:

| Elemento | Aproximado (símbolo de coche) | Modelo actual |
|---|---|---|
| Ancho de isla | 9,0–10,3 m | 5 m |
| Largo de isla | 23,9–27,4 m | 28 m |
| Paso entre islas | 23,6–27,0 m | 18 m |
| Pasillo entre islas | 14,6–16,7 m | 13 m |
| Fondo del vestíbulo | 36,5–41,7 m | 54 m |
| Banda de núcleos | 13,6–15,5 m | — |
| Ancho de acceso | 3,2–3,7 m | 4 m |
| Vestíbulo de este a oeste (10 islas) | 230–263 m | 84 m de sección |

## 5. Lectura
- La disposición relativa del modelo coincide en lo esencial: islas perpendiculares, paso regular y pilares centrados entre islas.
- Difiere en cinco puntos verificables: islas demasiado estrechas, paso corto respecto al largo, seis filas de pilares en lugar de una, fachada sin banda de núcleos, y acceso de START-1 desalineado.
- Ninguna de estas correcciones necesita escala. Basta con fijar un supuesto, el largo de isla, y derivar el resto de las proporciones medidas.

## 6. Opciones para el mapa 3D (no aplicadas)
- **A. Mantener la sección didáctica actual** (D-017) y documentar las diferencias. No cambia nada ni invalida pruebas.
- **B. Adoptar las proporciones verificadas con un único supuesto de escala.** Por ejemplo, manteniendo el largo de isla en 28 m: ancho 10,5 m, paso 27,6 m, pasillo 17,1 m, fondo del vestíbulo 42,6 m, banda de núcleos 15,9 m, ancho de acceso 3,8 m. Además, una sola fila de pilares, START-1 frente a un acceso alineado con el pasillo de CK-A, y CK-A/CK-B en las islas equivalentes a R3/R4. Consecuencias: cambian el hash del floorplan, las rutas y longitudes y las capturas; hay que regenerar el inventario y repetir las pruebas.
- **C. Como B, pero con una escala externa verificable** (§7) en lugar del supuesto.

## 7. Preguntas para Work / Fabricio
1. ¿Se acepta la correspondencia: I2 ↔ R3 (CK-A), I3 ↔ R4 (CK-B) y A-1/START-1 ↔ AC-2?
2. ¿Opción A, B o C?
3. Fuente de escala para C:
   - OpenStreetMap (consulta pública a Overpass; necesita vuestra autorización explícita porque la sesión la bloqueó);
   - un plano oficial acotado de Aena;
   - una medición en la propia terminal;
   - o mantener el símbolo de coche como aproximación declarada.
4. ¿Mantener la franja de seguridad continua (D-017) o pasar a un bloque centrado como en T-12?
5. ¿Añadir el punto de información en la posición relativa de T-02, junto a R3?
