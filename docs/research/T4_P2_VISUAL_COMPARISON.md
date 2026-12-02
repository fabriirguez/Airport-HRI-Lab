# Comparación visual · sector de facturación T4-P2

Fecha: 2026-12-02 · Estado: **para revisión de Work y Fabricio**. No se ha modificado el mapa 3D ni el floorplan. Relación: D-014, D-017, D-021 (abierta; §8–§10 contienen la comprobación de escala y la recomendación).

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
| Fachada | Banda de huecos (aspas) de 0,57 × largo de isla entre el vestíbulo y el vial; 8 accesos a través de ella | Fachada acristalada directa con 3 accesos | Verificable | **No** |
| Ancho de acceso / paso entre islas | 0,14 | 0,22 | Verificable | No |
| Posición de los accesos | En los pasillos entre islas, pegados a sus bordes | A-1 desalineado del pasillo de START-1 | Verificable | **No** |
| Cualquier medida en metros | — | Supuestos D-014 | **Aproximada**: el plano no tiene escala | — |
| Alturas, cubierta, número de mostradores por cara | No legibles o no dibujados | Supuestos D-018 | No verificable con estas fuentes | — |

### Metros aproximados (no verificables) · superado por §8
La revisión de Work descartó el símbolo de coche como patrón; la escala documental de §8 lo sustituye. Se conserva esta tabla como registro del primer intento: el símbolo resultó estar dibujado a mayor tamaño (unos 6,4 m con la escala de §8).

Como orden de magnitud, el símbolo de coche del vial mide unos 23,5 px. Si representa un turismo de 4,2 a 4,8 m, la escala sería de 0,18 a 0,20 m/px. Es un símbolo, no una cota, así que estos valores solo sirven para comprobar que los supuestos son plausibles:

| Elemento | Aproximado (símbolo de coche) | Modelo actual |
|---|---|---|
| Ancho de isla | 9,0–10,3 m | 5 m |
| Largo de isla | 23,9–27,4 m | 28 m |
| Paso entre islas | 23,6–27,0 m | 18 m |
| Pasillo entre islas | 14,6–16,7 m | 13 m |
| Fondo del vestíbulo | 36,5–41,7 m | 54 m |
| Banda de huecos | 13,6–15,5 m | — |
| Ancho de acceso | 3,2–3,7 m | 4 m |
| Vestíbulo de este a oeste (10 islas) | 230–263 m | 84 m de sección |

## 5. Lectura
- La disposición relativa del modelo coincide en lo esencial: islas perpendiculares, paso regular y pilares centrados entre islas.
- Difiere en cinco puntos verificables: islas demasiado estrechas, paso corto respecto al largo, seis filas de pilares en lugar de una, fachada sin banda de núcleos, y acceso de START-1 desalineado.
- Ninguna de estas correcciones necesita escala. Basta con fijar un supuesto, el largo de isla, y derivar el resto de las proporciones medidas.

## 6. Opciones para el mapa 3D (no aplicadas)
- **A. Mantener la sección didáctica actual** (D-017) y documentar las diferencias. No cambia nada ni invalida pruebas.
- **B. Adoptar las proporciones verificadas con un único supuesto de escala.** Por ejemplo, manteniendo el largo de isla en 28 m: ancho 10,5 m, paso 27,6 m, pasillo 17,1 m, fondo del vestíbulo 42,6 m, banda de huecos 15,9 m, ancho de acceso 3,8 m. Además, una sola fila de pilares, START-1 frente a un acceso alineado con el pasillo de CK-A, y CK-A/CK-B en las islas equivalentes a R3/R4. Consecuencias: cambian el hash del floorplan, las rutas y longitudes y las capturas; hay que regenerar el inventario y repetir las pruebas.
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

## 8. Comprobación documental de escala (revisión de Work sobre 671eed7)
**Decisiones de Work ya adoptadas:**
- AC-2 es la entrada, y R3 y R4 son las islas de los destinos A y B, con etiquetas propias del simulador.
- El control de seguridad se representa como referencia central al fondo.
- El punto de información va junto a R3 como hito aproximado.
- La fila de pilares se describe como lo que aparece dibujado en el sector consultado.

**Fuente prevista y no disponible.** La lámina «Terminal level +2» (`2642_0441_3`, p. 3) devuelve 404 el 2026-12-02. La URL de varlamov.me redirige a teletype.in y termina en error, y no se encontró otra copia (T-15). Por eso la escala se obtiene con dos medidas publicadas del edificio de facturación y se contrasta con la modulación estructural publicada.

| Paso | Puntos en T-12 p. 14 (px del raster, eje de muro) | Distancia publicada | Escala |
|---|---|---|---|
| A · longitud | Muros oeste (416,3) y este (1705,5) del vestíbulo de facturación: 1289,2 px | 350 m (1.148 ft), edificio de facturación (T-14, Dragados) | **0,27149 m/px** (lectura ± 0,26 %) |
| B · profundidad, eje independiente | Muros norte (573,5) y sur (780,5): 207 px | 57 m (187 ft), mismo edificio (T-14) | **0,27536 m/px** (lectura ± 1,62 %) |
| Rango observado por ejes | Diferencia entre A y B: 1,42 %. Supera la incertidumbre de lectura del eje A, así que se atribuye al supuesto de identificación de los muros, no a la lectura | — | **0,27149–0,27536 m/px** |
| Valor de referencia | Media de A y B ponderada por su incertidumbre de lectura. No es un intervalo: las distancias se acotan con el rango por ejes | — | 0,2716 m/px |
| C · contraste independiente | Paso de los pilares en Y dibujados: 132,1 px = **35,9 m** | Puntales separados 18 m en sentido longitudinal; módulo estructural de 9 × 18 m (T-13, Lamela, *Informes de la Construcción* 54(479), 2002) | 35,9 m = **1,99 × 18 m** |

**Dos incertidumbres distintas, que se publican por separado** (`docs/floorplans/comparison/t4-p2-scale.json`):
- **Lectura** (aleatoria, por eje): ±2 px por línea, combinados en cuadratura para las dos líneas de cada medida, más ±0,5 m de redondeo en la cifra publicada. Resulta ±0,26 % en el eje A y ±1,62 % en el eje B.
- **Identificación de los muros** (sistemática): el supuesto de que los muros del vestíbulo de T-12 son los del edificio de 350 × 57 m. Su efecto es el **rango observado por ejes, de 0,27149 a 0,27536 m/px**. La lectura no lo cubre: la versión anterior de este documento afirmaba que un ±0,7 % abarcaba ambas escalas, y no es cierto, porque 0,2716 + 0,0019 = 0,2735 < 0,27536.
- **Por elemento:** se dan dos rangos. Uno con las dos escalas observadas, y otro que añade la lectura de los dos bordes del elemento (±0,77 m).
- El raster está colocado en el PDF sin deformación: 2,7777 y 2,7763 px/pt.

**Supuestos de la identificación**, que hay que tener presentes:
1. El rectángulo del «Vestíbulo de Facturación» de T-12 corresponde al edificio de facturación de 350 × 57 m.
   - A favor: la concordancia A/B y el texto de T-13, según el cual cada módulo funcional se separa del siguiente por un «cañón».
   - En T-12, las bandas norte y sur están marcadas con aspas, que en dibujo de arquitectura suelen indicar huecos. Por eso «banda de núcleos» pasa a llamarse **banda de huecos**: es una interpretación, no un dato.
2. T-12 es un catálogo comercial posterior a 2006 y puede simplificar la planta. La disposición interior de las islas pudo cambiar desde la inauguración.
3. El contraste C no fija la escala, solo la confirma. Los símbolos de pilar aparecen cada 36 m, el doble del módulo de 18 m. Se describen como **dibujados**, sin afirmar cuántos soportes hay en la realidad.

## 9. Conclusión: **C**
Las referencias tienen detalle suficiente. Dos dimensiones publicadas en ejes independientes dan escalas entre 0,27149 y 0,27536 m/px (diferencia del 1,4 %) sobre los mismos puntos del plano, y la modulación estructural publicada confirma el orden de magnitud: los pilares dibujados quedan entre 1,99 y 2,02 × 18 m. Se recomienda **C**. Si se prefiere no depender de la identificación del supuesto 1, la alternativa es **B** con largo de isla de 36,5 m: produce las mismas medidas, pero declaradas como supuesto.

### Medidas propuestas (metros)
Columna «Rango»: el primer intervalo usa las dos escalas observadas; el segundo añade la lectura de los dos bordes del elemento.

| Elemento | Medido (px) | Rango | Propuesto | Base |
|---|---|---|---|---|
| Paso entre islas | 132,1 | 35,85–36,36 · 35,1–37,1 | **36** | = 2 × 18 m (T-13) |
| Largo de isla (N–S) | 134,0 | 36,38–36,90 · 35,6–37,7 | **36,5** | T-12 × escala |
| Ancho de isla | 50,4 | 13,68–13,88 · 12,9–14,7 | **14** | T-12 × escala |
| Pasillo entre islas | — | 22,2 | **22** | paso − ancho |
| Fondo del vestíbulo | 207 | 56,2–57,0 · 55,4–57,8 | **57** | publicado (T-14) |
| Holgura norte / sur de las islas | 40,5 / 32,5 | 11,0–11,2 / 8,8–9,0 · 10,2–11,9 / 8,1–9,7 | **11 / 9,5** | ajustadas para sumar 57 |
| Banda de huecos al sur | 75,5 | 20,5–20,8 · 19,7–21,6 | **20,5** | T-12 × escala |
| Ancho de **AC-2** (lectura específica) | 19,0 | 5,16–5,23 · 4,4–6,0 | **5** | T-12 × escala |
| Ancho medio de los 8 accesos (referencia) | 18,1 | 4,92–4,99 · 4,2–5,8 | — | T-12 × escala |
| Pilares en Y dibujados | 1 fila | cada 35,86–36,38 | **fila única cada 36 m, en el eje de los pasillos, a media profundidad** | como aparecen dibujados |
| Sección modelada | R2–R5 | 527 px ≈ 143 | **144 × 57 m + banda de 20,5 m** | 4 pasos |

**Situación de los elementos de la misión** (propuesta; origen en el eje del pasillo R1/R2 y el muro norte):
- **Entrada:** AC-2, en x 41,5–46,5 m.
- **START-1:** en (44, 54), en la boca del acceso.
- **Robot:** espera en (44, 51,5).
- **Destino A:** cara oeste de R3, en y 14–18.
- **Destino B:** cara oeste de R4, en y 43–47. B pasa a la cara oeste para que las rutas del robot a A y B midan lo mismo (35,5 y 35,6 m con el A* del simulador; pasajero 38,0 y 38,1 m), como pide el Maestro §2 («fijar la longitud de ruta entre condiciones»). La cara exacta es una decisión didáctica.
- **Punto de información:** en (65, 40), junto a R3 (aproximado, T-02).
- **Control de seguridad:** referencia al fondo en el centro del vestíbulo, que coincide con el borde este de la sección (x ≈ 144 m). El paso con flecha más cercano está en x ≈ 121 m.

Figura: `docs/floorplans/comparison/t4-p2-proposal-C-figure.png`. El plano semántico de la propuesta es `t4-p2-proposal-C.svg`, con su inventario y rutas; no es el mapa activo.

## 10. Para cerrar D-021
1. ¿C con las medidas propuestas, o B con largo de isla de 36,5 m?
2. ¿Destino B en la cara oeste de R4, con rutas iguales, o en la cara este, como en el modelo actual (unos 70 m de ruta)?
3. Tras la decisión: sustituir el floorplan activo por la propuesta, regenerar inventario, plano y escena, repetir las pruebas y actualizar capturas (bloque siguiente).

## 11. Cierre de D-021 (2026-12-02)
Work aprobó C como **escala documental estimada**, con CK-B en la cara oeste de R4 para igualar las rutas. Se conservan AC-2 como entrada, A en la cara oeste de R3, y T-15 como fuente pendiente. Antes del cierre se corrigieron dos puntos de §8–§9:
- El rango de escala se publica por ejes (0,27149–0,27536 m/px), separando la incertidumbre de lectura del supuesto de identificación de los muros.
- El ancho del acceso se da con la lectura específica de AC-2 (19 px) y, aparte, con el ancho medio de los accesos (18,1 px).
