# Bloque 6 — Identidad de compilación, configuración y datos (D-030)

Fecha: 2026-12-08 · Estado: **entregado para revisión de Work** · Rama `fase2/b6-identidad-datos` desde `e74552e` · PR independiente, abierta. Sin cambios de comportamiento de la misión salvo la corrección de aislamiento de §6.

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
3. Quedarse quieto y muestrear cada fotograma hasta que el robot gira; captura durante el giro.

**Criterio:** robot en guiado, girando más de 6°, pasajero detrás (menos de 90°) y fuera del eje (más de 20°), a menos de 6 m.

| Repetición | Giro al capturar | Ángulo fuera del eje | Distancia |
|---|---|---|---|
| 1–8 (8/8 pasan) | 9–13,5° | 29–37° | 3,6–3,8 m |

Captura con el procedimiento nuevo: `docs/screenshots/b6-giro-estabilizado.png`. La captura aprobada `b4-2-seguimiento-diagonal-giro.png` no se sustituye.

## 6. Defecto encontrado y corregido: aislamiento de la misión A/B
Al calcular la configuración efectiva apareció que la aplicación pasaba la configuración de facturación también a la misión A/B.

**Consecuencia:** las cintas de cola y los kioscos, que no se dibujan en A/B (aislamiento de `6361cc9`), sí bloqueaban sus rejillas de navegación. Eran obstáculos invisibles para el pasajero en la misión histórica. Las rutas del robot no cambiaban: las cintas quedan fuera de ellas.

**Corrección:** la configuración solo interviene si el escenario la declara (`checkinId`). Una prueba unitaria construye la misión A/B pasándole la configuración, como hace la aplicación, y comprueba que las celdas de cinta y de kiosco quedan libres y que su identidad dice `checkinId: null`.

## 7. Pruebas
| Comando | Resultado |
|---|---|
| `npm run typecheck` | Sin errores |
| `npm test` | **132/132**. Nuevas: `exportIdentity.test.ts` (hashes contra `node:crypto`, identidad por escenario, aislamiento A/B, CSV, conversión de 0.1) y `dataDictionary.test.ts` (cobertura) |
| `npm run e2e` | **34/34** (§8) |

## 8. Suite completa de navegador
`npm run e2e`: **34/34** en una única ejecución completa (9,5 min, 3,1 GiB libres en disco). Incluye las dos pruebas sin acceso externo, la comprobación de identidad y CSV en el recorrido completo y la captura del giro estabilizada (35° fuera del eje a 3,8 m en esta ejecución). No hubo fallos, así que no hay trazas nuevas.

Antecedente: en la PR #13 la suite completa dio 31/32 (falló esta captura del giro) y la repetición aislada pasó; esa repetición no resolvía el fallo. La estabilización de §5 sí lo aborda: 8/8 repeticiones seguidas y la suite completa sin fallos. Una sola ejecución completa no demuestra que el fallo no pueda volver; las trazas se conservan si reaparece (`trace: retain-on-failure`).

## 9. Pendiente y límites
- Las sesiones exportadas antes de este bloque siguen sin identidad de compilación: se leen como `unknown`.
- `treeClean` describe el árbol **al compilar**. Una compilación con cambios locales queda marcada, pero los cambios no se guardan en la sesión.
- El bloque 7 (seguimiento y colisiones) no ha empezado; sus decisiones están registradas en `docs/phases/PLAN_CIERRE.md` §7.
