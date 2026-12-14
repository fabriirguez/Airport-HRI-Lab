# M-7 en la vista del investigador · agrupación estática de la terminal (D-026)

Fecha: 2026-12-03 · Estado: **entregado para revisión de Work** · Rama `fase1/m7-vista-investigador` · Base `main` en `98026f3` (PR #8 fusionada).

## 1. Objetivo
Bajar las llamadas de dibujo de la vista del investigador de las **151** registradas al presupuesto de M-7 (**≤ 60**), manteniendo el **p95 ≤ 33 ms** (M-9) en el mismo ensayo de dos minutos en el M2, con las dos ventanas abiertas.

## 2. Causa del exceso
La vista isométrica muestra todo el sector, y cada pieza de la terminal era una malla con su propio material. Un recuento sobre la escena da 148 mallas estáticas, entre ellas:
- 31 planos de rótulos, cada uno con su propia textura de lienzo. Los rótulos de doble cara son dos planos.
- Pilares (tres piezas cada uno), barandillas, montantes de la fachada, postes de fila, asientos e islas.

El robot B (11–12 llamadas) no era la causa.

## 3. Solución (D-026)
`src/scene/staticBatch.ts` y `src/scene/StaticBatch.tsx`. Solo afecta a la vista del investigador.
- **Lotes por material.** Tras montarse la terminal, sus mallas sin textura se agrupan por tipo y parámetros de material: transparencia y opacidad, rugosidad, metalicidad, cara y mapeo tonal. Cada grupo se fusiona en una sola malla y el color de cada pieza pasa a sus vértices: una llamada por grupo.
- **Atlas de rótulos.** Los lienzos de los rótulos se empaquetan en una sola textura (atlas de 1024 × 2141 px, a la mitad de resolución) y sus planos se fusionan con las coordenadas de textura reasignadas. Se agrupan por mapeo tonal, así que salen dos atlas: rótulos y etiquetas de las zonas de espera.
- **Sin cambios:** el suelo, con textura repetida; el robot; el avatar; la línea de ruta; la marca de inicio.
- **Superficies transparentes.** En una sola llamada no se pueden ordenar entre sí, así que sus lotes no escriben profundidad. Así ninguna oculta a otra.
- **Una sola fuente de geometría.** `<Terminal>` sigue construyendo la escena; las mallas originales quedan montadas y ocultas.
- **Vista del pasajero sin cambios:** no usa lotes y conserva el recorte por campo de visión. Sus capturas aprobadas no cambian.
- `?view=researcher&batch=off` dibuja la escena sin lotes. Solo sirve para la prueba de paridad.

Resultado de la agrupación (E2E): 148 mallas de origen pasan a **11 lotes**, de ellos 2 atlas con 31 planos de rótulo; una malla se deja sin agrupar (el suelo).

## 4. Ensayo de dos minutos en el M2: antes y después
Mismo protocolo que en `PERF_M2_DEFENSE_REHEARSAL.md`:
- Build de producción en local.
- Pasajero e investigador visibles, cada uno en su ventana.
- 1920 × 1080 a DPR 1 y nativa a DPR 2, dos ejecuciones de cada una.
- Guion: «Pedir ayuda» → «Mostrador A» → «Guíame», seguimiento con teclado, exportar y reiniciar, hasta agotar los 120 s.
- **Condiciones:** equipo conectado a la corriente y con `caffeinate` (sin reposo). Las ocho ejecuciones son válidas.

### 4.1 Llamadas de dibujo (M-7: ≤ 60)
Último fotograma de cada ejecución, con el robot guiando y la línea de ruta visible:

| Vista | Antes (`98026f3`) | Después (`b27eda6`) |
|---|---|---|
| **Investigador** | **151** en las 4 ejecuciones | **28** en las 4 ejecuciones |
| Pasajero | 27–33 | 27–29 |
| Triángulos del investigador | 7 716 | 8 036 |
| Geometrías / texturas en memoria (investigador) | 152 / 27 | 28–29 / 14 |

- **M-7 se cumple en la vista del investigador:** 28 llamadas frente al presupuesto de 60.
- Los triángulos suben 320 porque los lotes se dibujan enteros: ya no se recortan por separado las piezas que quedan fuera del encuadre. Siguen muy por debajo de los 150 000 de M-7.
- En E2E, con un lienzo más alto, la escena sin lotes daba 162 llamadas y la agrupada 25.

### 4.2 Fluidez (M-9: p95 ≤ 33 ms)
| Configuración | Ejecución | Vista | Antes: FPS · p95 · máx. | Después: FPS · p95 · máx. |
|---|---|---|---|---|
| 1920 × 1080 · DPR 1 | 1 | Pasajero | 60 · 17,6 ms · 33,4 ms | 59,8 · 17,5 ms · 217,1 ms |
| 1920 × 1080 · DPR 1 | 1 | Investigador | 60 · 17,6 ms · 33,7 ms | 59,8 · 17,5 ms · 183,4 ms |
| 1920 × 1080 · DPR 1 | 2 | Pasajero | 60 · 17,6 ms · 17,8 ms | 59,9 · 17,4 ms · 83,3 ms |
| 1920 × 1080 · DPR 1 | 2 | Investigador | 60 · 17,6 ms · 17,8 ms | 59,9 · 17,4 ms · 100 ms |
| Nativa 2880 × 1864 · DPR 2 | 1 | Pasajero | 58,8 · 17,6 ms · 399,7 ms | 60 · 17,5 ms · 33,4 ms |
| Nativa 2880 × 1864 · DPR 2 | 1 | Investigador | 58,7 · 17,6 ms · 315,6 ms | 60 · 17,5 ms · 33,3 ms |
| Nativa 2880 × 1864 · DPR 2 | 2 | Pasajero | 60 · 17,6 ms · 19,5 ms | 59,9 · 17,6 ms · 66,6 ms |
| Nativa 2880 × 1864 · DPR 2 | 2 | Investigador | 60 · 17,6 ms · 19,5 ms | 59,9 · 17,6 ms · 66,7 ms |

- **M-9 se mantiene:** p95 entre 17,4 y 17,6 ms en las ocho ejecuciones y en las dos vistas, antes y después.
- **Picos aislados, en las dos series.**
  - Antes: una ejecución nativa tuvo una racha de fotogramas lentos (hasta 400 ms) entre los 42,6 y los 48,5 s. Coincidió con el cierre del primer intento, la exportación y un reinicio más tardío de lo habitual (48,5 s).
  - Después: los mayores (183–217 ms) fueron a los 43,7 y 88,2 s, también junto a exportar y reiniciar. Hubo otro de 100 ms a los 9,2 s, sin acción del moderador.
  - La coincidencia con exportar y reiniciar es una observación, no una causa demostrada. La agrupación no cambia ese código.
  - Afectan a menos del 0,4 % de los fotogramas y no mueven el p95.
- **Memoria JS del pasajero:** 46,1, 51,2, 54,3 y 40,7 MB antes; 39,7, 29,3, 48,9 y 28,3 MB después.

## 5. Paridad visual
- **Prueba E2E** con el mismo estado y dos ventanas del investigador, una con lotes y otra sin ellos. Se comparan los dos lienzos píxel a píxel:
  - Diferencia media: 0,012 sobre 255.
  - Píxeles con alguna componente que difiere más de 32/255: **0,009 %**.
  - La prueba exige menos del 1 %.
- Capturas: `docs/screenshots/m7-paridad-con-lotes.png`, `m7-paridad-sin-lotes.png` y `m7-investigador-con-lotes.png` (con el robot guiando).

## 6. Pruebas
| Comando | Resultado |
|---|---|
| `npm run typecheck` | Sin errores |
| `npm test` | **93/93**. Incluye 5 pruebas de `tests/unit/staticBatch.test.ts`: menos llamadas; misma geometría, posiciones y colores (caja exacta por vértice y número de triángulos); transparencias sin escritura de profundidad; cada rótulo en su propio rectángulo del atlas; `dispose` restaura las mallas |
| `npm run e2e` | **20/20**. Incluye `tests/e2e/researcher-m7.spec.ts`: llamadas ≤ 60 con robot, pasajero y ruta; paridad con la escena sin lotes; la vista del pasajero no usa lotes |

## 7. Limitaciones
- El atlas va a la mitad de resolución: al acercar mucho la vista del investigador (MapControls), los rótulos se ven algo menos nítidos que antes. A la escala isométrica normal no hay diferencia medible (§5).
- Los lotes se calculan una vez al montar la terminal. Si en el futuro se añaden elementos dinámicos a `<Terminal>`, deben quedar fuera del lote (`userData.noBatch`).
- La prueba E2E de paridad usa el rasterizador por software (SwiftShader). En el M2 se comprobaron las llamadas y la fluidez, no la paridad píxel a píxel.

## 8. Archivos
- `bench/results/2026-12-03-defense-rehearsal-m2-m7-before.json` (commit `98026f3`).
- `bench/results/2026-12-03-defense-rehearsal-m2-m7-after.json` (commit `b27eda6`).
