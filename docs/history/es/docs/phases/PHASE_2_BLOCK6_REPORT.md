# Bloque 6 — Identidad de compilación, configuración y datos (D-030)

Fecha: 2026-12-08 · Estado: **revisado por Work sobre `bd24dcd`; correcciones entregadas (§10)** · Rama `fase2/b6-identidad-datos` desde `e74552e` · PR #15, abierta. La misión no cambia de comportamiento salvo la corrección de aislamiento de §6, que **sí es un cambio de comportamiento** respecto a `e74552e`.

## 1. Encargo y resultado
| Punto (autorización de Work, 2026-12-08) | Resultado | Evidencia |
|---|---|---|
| 1. Identidad de compilación: commit completo, fecha UTC y estado del árbol, coherentes entre panel y exportaciones | Hecho | `meta.build` (`src/sim/build/buildInfo.ts`, `vite.config.ts`). La E2E del recorrido completo comprueba que el panel, el JSON y los tres CSV dan el mismo commit y que es `git rev-parse HEAD` |
| 2. Hashes reproducibles de la configuración efectiva | Hecho | `meta.config` (`src/sim/build/hash.ts`, `configIdentity` en `mission.ts`). SHA-256 propio, verificado contra `node:crypto`; mismas configuraciones dan los mismos hashes y cualquier cambio de una parte cambia el efectivo |
| 3. CSV de eventos, poses y resumen por intento | Hecho | `src/sim/export/csv.ts`; botones «CSV: eventos · poses · intentos»; `tools/export/session-to-csv.ts` |
| 4. Diccionario de datos con comprobación de cobertura; compatibilidad con `session@0.1` | Hecho | `docs/DATA_DICTIONARY.md`; `tests/unit/dataDictionary.test.ts`; los datos ausentes en 0.1 salen como `unknown` |
| 5. Arranque desde el servidor local con acceso externo bloqueado, con misión y exportación | Hecho | `tests/e2e/offline.spec.ts` (escenarios A/B y facturación) |
| 6. Estabilizar la prueba de giro conservando lo que demuestra | Hecho | `tests/e2e/robot-b.spec.ts` «capture 2»: 8/8 repeticiones seguidas (§5) |

## 2. Identidad de compilación
- `vite.config.ts` calcula al construir el commit (`git rev-parse HEAD`), la fecha en UTC y el número de rutas con cambios sin confirmar (`git status --porcelain`), y los inyecta como `__HRI_BUILD__`.
- Cada sesión lleva `meta.build = { commit, builtAtUtc, treeClean, dirtyPaths }`. Si la compilación incluye cambios locales, `treeClean` es `false` y la sesión lo dice.
- El panel del investigador muestra «Compilación `<12 caracteres del commit>` · `<fecha>` UTC · árbol limpio / con N cambios» y lleva los valores completos en atributos que la prueba compara con el JSON y los CSV.
- `meta.appVersion` se conserva como etiqueta legible; deja de ser la identidad.

## 3. Configuración efectiva
| Campo | Qué resume |
|---|---|
| `scenarioHash` | El escenario tal como lo usa la sesión (destinos, tareas, posición del robot) |
| `floorplanHash` | El plano compilado (el hash existente) |
| `checkinHash` | La configuración de facturación, o `null` si el escenario no la usa |
| `paramsHash` | Los parámetros de la misión (navegación, movimiento, distancias) |
| `effectiveHash` | Los cuatro anteriores juntos |

JSON canónico (claves ordenadas) + SHA-256. El identificador de sesión y el participante no entran, así que dos sesiones con la misma configuración comparten hashes.

## 4. CSV y diccionario
- Tres archivos por sesión: `…_eventos.csv`, `…_poses.csv` y `…_intentos.csv`. RFC 4180, UTF-8, CRLF.
- Cada fila lleva los identificadores de sesión, compilación y configuración, para poder unir tablas y archivos.
- **Intento de cada pose:** se registra al capturar la muestra (`poses[].attempt`) y se exporta tal cual con `attempt_basis = recorded`. Ver §10.
- Las unidades van en los nombres de columna (`_ms`, `_m`, `_rad`, `_iso`).
- La columna `origin` separa los datos del participante (`participant`) de las métricas internas (`robot`, `system`, `sim`), las acciones del moderador (`moderator`) y los valores calculados (`derived`).
- El resumen por intento se recalcula desde los eventos con la misma función que la aplicación (R4).
- **Compatibilidad:** un archivo `session@0.1` se convierte con `build_*`, `config_*`, `scenario_hash`, `params_hash`, `checkin_*` = `unknown`. El hash del plano sí se conoce en 0.1. En 0.2, «sin facturación» se escribe vacío, distinto de «desconocido».
- **Cobertura:** la prueba recorre una sesión que emite los 23 tipos de evento que aparecen en el código del simulador, y exige que estén documentados todos los campos hoja del JSON, los datos de cada tipo de evento y las columnas de las tres tablas. También comprueba el escenario de facturación.

## 5. Prueba de giro estabilizada
**Qué demuestra (sin cambios):** el pasajero sigue al robot por detrás y fuera de su eje mientras el robot gira, con la señalización trasera «Sígueme · B» a la vista. Las rutas aprobadas son rectas tras el primer paso, así que el único giro con el pasajero detrás es la aproximación final a B: un giro a la izquierda de unos 41° que dura unos 0,2 s.

**Por qué fallaba (31/32 el 2026-12-08), según los diagnósticos registrados:**
- El seguidor muestreaba cada ~0,15 s y solo a veces caía dentro del giro.
- Un pasajero a la derecha del robot queda más alineado cuando este gira a la izquierda.
- Con el rasterizador por software, una pulsación más corta que un fotograma podía perderse.

**Estabilización, solo con los controles normales:**
1. Seguir al robot hasta 9 m de su parada.
2. Mantener W+Q hasta quedar a 1,5 m o más a la **izquierda** del robot. Después acompasar el paso con W, solo mientras está a más de 2,6 m por detrás, hasta la parada. Las teclas se sueltan según las posiciones que informa la simulación, no por tiempo.
3. Quedarse quieto, muestrear cada fotograma y capturar cuando se cumple el criterio.

**Criterio (`turnCaptureOk`, endurecido tras la revisión de `bd24dcd`):**
- El robot está **girando en ese momento**: su orientación cambia más de 0,3° entre la muestra actual y la anterior con **distinto tiempo de simulación**. Dos muestras con el mismo tiempo no cuentan, porque entre ellas no corrió ningún fotograma.
- Además, ha girado más de 6° desde que el pasajero se detuvo y sigue en guiado.
- El pasajero está detrás (menos de 90°), fuera del eje (más de 20°) y a menos de 6 m.
- Un robot que ya terminó de girar se rechaza aunque el giro acumulado sea grande. Una prueba sin navegador lo comprueba con muestras sintéticas: acepta un giro en curso; rechaza un giro terminado (misma orientación en dos tiempos distintos), dos muestras del mismo instante, un pasajero alineado y un robot que ya no guía.

| Ejecución | Resultado | Cambio entre muestras | Giro acumulado | Fuera del eje | Distancia |
|---|---|---|---|---|---|
| Criterio anterior (solo giro acumulado), 8 repeticiones | 8/8 | no se medía | 9–13,5° | 29–37° | 3,6–3,8 m |
| Criterio nuevo, 6 repeticiones seguidas | 6/6 | 4,5–9° | 9–13,5° | 33,6–42,3° | 3,5–4,0 m |

La captura se guarda directamente en `docs/screenshots/b6-giro-estabilizado.png`. La prueba ya no escribe en la captura aprobada `b4-2-seguimiento-diagonal-giro.png`, que queda intacta.

## 6. Defecto encontrado y corregido: aislamiento de la misión A/B (cambio de comportamiento respecto a `e74552e`)
Al calcular la configuración efectiva apareció que la aplicación pasaba la configuración de facturación también a la misión A/B.

**Consecuencia:** las cintas de cola y los kioscos, que no se dibujan en A/B (aislamiento de `6361cc9`), sí bloqueaban sus rejillas de navegación. Eran obstáculos invisibles para el pasajero en la misión histórica. Las rutas del robot no cambiaban: las cintas quedan fuera de ellas.

**Corrección:** la configuración solo interviene si el escenario la declara (`checkinId`). **Es un cambio de comportamiento:** en la misión A/B el pasajero puede volver a pasar por donde estaban esas cintas y kioscos invisibles, como en las versiones anteriores a la facturación. Las rutas del robot no cambian. Una prueba unitaria construye la misión A/B pasándole la configuración, como hace la aplicación, y comprueba que las celdas de cinta y de kiosco quedan libres y que su identidad dice `checkinId: null`.

## 7. Pruebas
| Comando | Resultado |
|---|---|
| `npm run typecheck` | Sin errores |
| `npm test` | **139/139**. Nuevas: `exportIdentity.test.ts` (hashes contra `node:crypto`, identidad por escenario, aislamiento A/B, CSV, conversión de 0.1), `dataDictionary.test.ts` (cobertura) y `poseAttempt.test.ts` (intento de cada pose, §10) |
| `npm run e2e` | **35/35** (§8) |

## 8. Suite completa de navegador
| Ejecución | Commit | Resultado |
|---|---|---|
| Primera entrega | `bd24dcd` | 34/34 en una ejecución completa |
| Tras las correcciones de §10 | este commit | **35/35** en una ejecución completa (9,5 min, 2,1 GiB libres en disco). La prueba nueva es la del criterio de giro. La captura del giro se tomó con 9° de cambio entre muestras, 13,5° acumulados, 46,5° fuera del eje y 4,0 m. Sin fallos, así que no hay trazas nuevas |

Antecedente: en la PR #13 la suite completa dio 31/32 (falló esta captura del giro) y la repetición aislada pasó; esa repetición no resolvía el fallo. Con la estabilización de §5: 8/8 y 6/6 repeticiones seguidas y dos suites completas sin fallos. Dos ejecuciones completas no demuestran que el fallo no pueda volver; si reaparece, las trazas se conservan (`trace: retain-on-failure`).

## 9. Pendiente y límites
- Las sesiones exportadas antes de este bloque siguen sin identidad de compilación: se leen como `unknown`.
- `treeClean` describe el árbol **al compilar**. Una compilación con cambios locales queda marcada, pero los cambios no se guardan en la sesión.
- El bloque 7 (seguimiento y colisiones) no ha empezado; sus decisiones están registradas en `docs/phases/PLAN_CIERRE.md` §7.

## 10. Correcciones tras la revisión de Work sobre `bd24dcd`
### 10.1 Intento de cada pose
**Fallo reproducido (el caso de Work):** aceptar T-A, avanzar 40 pasos de 0,05 s, reiniciar y aceptar de nuevo sin otro paso. La pose capturada a 2.000 ms durante el intento 1 se exportaba como intento 2. La función `attemptAt` deducía el intento del último evento con `t_elapsed` ≤ instante de la pose, y el reinicio tiene el mismo instante. Las pruebas nuevas fallaban antes de la corrección (7 de 7) y pasan después.

**Corrección:**
- Cada pose guarda el intento vigente **al capturarla** (`poses[].attempt`, contrato de `session@0.2`).
- El CSV lo usa tal cual, con la columna nueva `attempt_basis = recorded`.
- Para archivos sin ese dato (0.1), la reconstrucción usa los instantes de los reinicios (`docs/DATA_DICTIONARY.md` §3.1). Una pose con el mismo instante que un reinicio queda **`unknown`**, porque el archivo no permite saber si fue antes o después.

**Regresiones (`tests/unit/poseAttempt.test.ts`):**

| Caso | Qué se comprueba |
|---|---|
| Reinicio exactamente en un instante de muestreo (caso de Work) | La pose de 2.000 ms sigue en el intento 1, en el JSON y en el CSV (`recorded`); la de 2.200 ms es del intento 2 |
| Reinicio entre dos muestras | Todas las poses hasta 2.000 ms siguen en el intento 1; la siguiente es del 2 |
| Varios reinicios sin avanzar el reloj | Ninguna pose anterior cambia (comparación del JSON antes y después); la siguiente es del intento 4 |
| Secuencia mixta | Toda pose tiene intento y el intento nunca retrocede |
| Archivo sin el dato: reinicio en un instante de muestreo | Pose anterior → 1; pose del instante del reinicio → `unknown`; posterior → 2 (`reconstructed`) |
| Archivo sin el dato: varios reinicios en un instante | Pose del instante → `unknown`; posterior → intento del último reinicio |
| Archivo con el dato | Se usa el registrado; nunca se reconstruye |

El diccionario y la prueba de cobertura incluyen `poses[].attempt` y `attempt_basis`.

### 10.2 Prueba de giro
- El criterio exige, además del giro acumulado, un **cambio de orientación entre muestras consecutivas con distinto tiempo de simulación**. Rechaza un robot que ya terminó de girar (§5).
- Una prueba sin navegador comprueba el criterio con muestras sintéticas.
- Se conserva la comprobación de la posición diagonal del pasajero.
- La captura se guarda en `b6-giro-estabilizado.png` sin tocar la aprobada `b4-2`.
- **Resultado:** 6/6 repeticiones seguidas y la suite completa (§8).

### 10.3 Cambio de comportamiento identificado
La corrección de obstáculos invisibles de §6 **es un cambio de comportamiento** respecto a `e74552e`: en la misión A/B el pasajero vuelve a poder pasar por donde estaban las cintas y kioscos de facturación, que en esa misión no se dibujan. Está registrado así en D-030 y en este informe.

### 10.4 Qué se comprobó realmente
| Comprobación | Resultado |
|---|---|
| `npm run typecheck` | Sin errores |
| `npm test` | 139/139 |
| Prueba de giro y su criterio, aislados | 6/6 seguidas |
| `npm run e2e` (completa) | 35/35 |
