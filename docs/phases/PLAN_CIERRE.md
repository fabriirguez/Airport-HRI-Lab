# Plan de cierre del simulador

Fecha: 2026-12-08 · Estado: **propuesta para Work** (sin cambios de comportamiento) · Base: `main` en `8665e80`, más la PR #13 del panel, abierta.

Contrasta `docs/ROADMAP.md` (F1-x…F5-x) y `docs/TRACEABILITY.md` (C01–C10, R1–R15) con lo que hay en el código. Estados:
- **Implementada:** hay código y una prueba que lo comprueba.
- **Parcial:** existe una parte, o existe sin prueba.
- **Pendiente:** no existe.

La misión académica histórica (escenario A/B por defecto, regla de 3 s de D-019, etiqueta `defense-rehearsal-2026-12-03` en `9a9b1ec`) **no se toca**. Cualquier comportamiento nuevo de seguimiento entra como **condición nueva y explícita**, registrada en la sesión, y la condición histórica queda como valor por defecto.

## 1. Acompañamiento (prioridad 1)
| Función | Roadmap / trazabilidad | Estado | Evidencia o hueco |
|---|---|---|---|
| Guía a destino con ruta A* y holgura | F1-5, M-16, M-17 | Implementada | `tests/unit/nav.grid.test.ts` (holgura en cada segmento); rutas aprobadas en D-022 |
| Parar y reanudar a petición del pasajero | F1-4 | Implementada | `mission.test.ts` «stop and resume…»; E2E de rectificación en pausa |
| El robot espera al pasajero si se queda atrás | F2-1 (supuesto), R14 | **Pendiente** | El robot avanza a velocidad de crucero sin mirar la distancia al pasajero. Solo la regla de llegada exige que el pasajero llegue |
| Pérdida y recuperación del seguimiento (`follow_lost`, `recovered`, evento `sim.follow.lost`) | F2-1, R14 | **Pendiente** | No existen estados ni eventos. Las poses a 5 Hz permiten calcularlo después, pero no en tiempo real |
| Colisión pasajero–robot | M-16 (holgura), seguridad percibida | **Pendiente** | La rejilla del pasajero no incluye al robot y la ruta del robot ignora al pasajero: pueden solaparse |
| Máquina de estados completa `idle/approach/interact/guide/wait/return/error` | F1-5 | Parcial | Hay `idle/interact/guide/paused/arrived` (`mission.ts:24`). Faltan `approach`, `return` y `error` |
| Desenlaces y prueba decisiva M-12 | F1-10, C06 | Implementada | `mission.test.ts` (los cuatro desenlaces, error conservado, 3 s); E2E «decisive test» |

## 2. Evaluación (prioridad 2)
| Función | Roadmap / trazabilidad | Estado | Evidencia o hueco |
|---|---|---|---|
| Kiosco operable con teclado y ratón | F1-4, C02 | Parcial | Botones HTML con foco visible (`styles.css:5`, `button:focus-visible`). Movimiento con teclado probado en E2E. **No hay prueba E2E de la ruta completa con Tab/Enter** ni del orden de foco |
| Accesibilidad: foco visible, iconos con texto, estados sin depender del color | F2-8, C03 | Parcial | Los estados del robot tienen texto además de color (D-025). Panel ampliado adaptable con roles de tabla (PR #13). Falta auditoría WCAG y pruebas de teclado |
| Operador Mago de Oz (vista separada, respuestas cerradas, turnos, latencia) | F3-1…F3-3, C09, R6, R12 | **Pendiente** | No hay vista de operador. El canal local (`channel.ts`) y la vista del investigador sirven de base |
| Exportación JSON | F1-11, R5 | Implementada | `session@0.1`; E2E «JSON downloaded from the researcher view matches» |
| Exportación CSV plana | F1-11, R5 | **Pendiente** | No hay exportador CSV |
| Diccionario de datos `docs/DATA_DICTIONARY.md` con prueba de cobertura | F1-11, R5 | **Pendiente** | No existe el documento ni la prueba «cada campo exportado está en el diccionario» |
| Resumen recalculable desde la exportación | F1-10, R4 | Implementada | `src/sim/mission/summary.ts`; E2E del recorrido completo |
| Controles del moderador (ayuda, abandono, reinicio, exportar) | F2-4, R9, C04 | Parcial | Implementados y probados. Faltan notas con marca temporal y saltar a una marca |
| Catálogo de estados `docs/STATE_CATALOGUE.md` y modo de inspección | F2-2, F2-3, C01, R10 | **Pendiente** | — |
| Reproducción de sesiones desde el JSON | F3-4, F3-5, C10, R8 | **Pendiente** | Las poses y los eventos exportados bastan como entrada; falta el reproductor |

## 3. Reproducibilidad (prioridad 3, y requisito previo de cualquier condición nueva)
| Función | Roadmap / trazabilidad | Estado | Evidencia o hueco |
|---|---|---|---|
| Versión en la exportación | F1-8, R7 | Parcial | `meta.appVersion` es una constante manual (`0.2.3-rehearsal.1` desde `39ad323`). **Builds distintos (`39ad323`, `d64ec9b`, `8665e80` y la PR #13) exportan la misma versión.** No identifica el código |
| Identidad del build (commit, fecha, árbol limpio) | R7 | **Pendiente** | El commit solo queda en los resultados del ensayo (`bench/results/*.json`), no en las sesiones |
| Identidad de la configuración (escenario, plano, facturación, parámetros) | R7 | Parcial | Se exportan `scenarioId`, `floorplanId`, `floorplanHash` y `params`. **No** hay hash del escenario ni de la configuración de facturación |
| Semilla y determinismo | F1-12, R7 | Implementada | `mission.test.ts` «is deterministic». La semilla es fija (0) porque hoy no hay azar |
| Arranque sin red | F1-13, R11, R15 | Parcial | No hay peticiones de red conocidas y la tipografía es del sistema. **No hay E2E con la red bloqueada** |
| Sesiones demo/piloto/estudio | F1-8, R13 | Implementada | `sessionType`; `speed ≠ 1` fuerza `demo` |

## 4. Acabado visual y rendimiento (prioridad 4)
| Función | Roadmap / trazabilidad | Estado | Evidencia o hueco |
|---|---|---|---|
| Robot de diseño propio integrado | F1-5, D-024, D-025 | Implementada | Robot B en las dos vistas; E2E «both views» |
| Robot: modelo final (más allá del procedural actual) | F1-5 | Parcial | Procedural en three.js. Sin GLB ni materiales finales; RD-5 limita el coste (≤ 15 llamadas) |
| Terminal reconocible como T4 | D-029 | Parcial | Piloto aplicado (cubierta, árboles, luz, suelo). **Las fotografías públicas no se han inspeccionado en pantalla**: el acabado se basa en textos de RSHP, Lamela, MOSO y Aena |
| Cartelería de facturación legible | D-028 | Implementada | Prueba de límites del panel en navegador (PR #13); capturas f1/f1b/f1c |
| Presupuesto M-7 (≤ 60 llamadas) y M-9 (p95 ≤ 33 ms) | F1-14 | Implementada | Ensayo M2 del 2026-12-03 en facturación: 36 / 47 llamadas; p95 17,6–17,7 ms |
| Prueba de rendimiento en cada cambio visual | F1-14 | Parcial | Se repite a mano con `tools/bench/defense-rehearsal.ts`. No hay umbral automático en la suite |
| Estabilidad de la suite de navegador | F5-1 | Parcial | La captura del giro (`robot-b.spec.ts`, «capture 2») falla de forma intermitente: el último giro dura unos 200 ms y depende de la posición del pasajero. Traza en `.local/e2e-traces/2026-12-08-panel/`. Se propone estabilizarla en el bloque 6 |
| Afluencia (figurantes estáticos) | F2-7, R2 | **Pendiente** | — |

## 5. Bloques propuestos, en orden
1. **Bloque 6 · Identidad del build y datos (sin cambios de comportamiento).** Recomendado como siguiente.
   - Inyectar en cada exportación el commit, la fecha de build y si el árbol estaba limpio (Vite `define`). `appVersion` sigue siendo la etiqueta legible; deja de ser la única identidad.
   - Añadir hashes del escenario, de la configuración de facturación y de los parámetros, junto al `floorplanHash` actual.
   - Exportación CSV plana: una fila por evento y otra tabla para poses.
   - `docs/DATA_DICTIONARY.md`, con una prueba que falla si un campo exportado no está documentado.
   - E2E con la red bloqueada (F1-13).
   - Esquema: pasa a `session@0.2` solo si los campos nuevos lo exigen. Se documenta la compatibilidad con 0.1.
2. **Bloque 7 · Condición de seguimiento adaptativo (cambio de comportamiento, condición nueva).**
   - Condición `follow: 'fixed'`, la histórica y por defecto, frente a `follow: 'adaptive'`.
   - Con `adaptive`, el robot reduce la marcha y espera si el pasajero se aleja más de un umbral (supuesto, D-nuevo).
   - Estados `wait_for_passenger`, `follow_lost` y `recovered`, con sus eventos.
   - El robot cuenta como obstáculo para el pasajero y se detiene si el pasajero entra en su franja de avance.
   - La condición queda en la sesión, depende del bloque 6 para ser identificable y no altera la misión A/B por defecto.
3. **Bloque 8 · Evaluación.**
   - Ruta completa de teclado con prueba E2E y auditoría WCAG 2.2 AA del quiosco y del panel (F2-8).
   - Catálogo de estados generado (F2-3) y modo de inspección (F2-2).
4. **Bloque 9 · Mago de Oz** (F3-1…F3-3): vista de operador en otra ventana, respuestas cerradas, turnos y latencia, etiqueta «voz simulada».
5. **Bloque 10 · Reproducción** (F3-4, F3-5) y **acabado visual final**: fotografías verificadas, robot final y figurantes, cada cambio con el ensayo de dos minutos.

## 6. Por qué el bloque 6 va antes que el seguimiento
- El seguimiento adaptativo crea una **condición nueva**. Sin identidad de build y de configuración en la exportación, las sesiones de la condición histórica y de la nueva podrían ser indistinguibles, como ya ocurre con `0.2.3-rehearsal.1` en builds distintos.
- El bloque 6 no cambia lo que ve ni lo que hace el participante, así que no afecta a la misión histórica ni a sus pruebas.
- Deja listos el CSV y el diccionario que pide R5 para analizar cualquier condición posterior.

**Decisiones que necesito de Work antes del bloque 7:**
- Umbral de pérdida, en metros y segundos.
- Si el robot retrocede hacia el pasajero o solo espera.
- Si la colisión se modela como bloqueo físico, como parada del robot o ambas.
