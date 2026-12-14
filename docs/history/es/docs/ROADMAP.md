# ROADMAP — Fases, criterios de aceptación y pruebas

Versión 0.2 · 2026-12-01. Reordenado según `docs/academic/Airport_HRI_Lab_Maestro_v1.md` §6 y §8: primero la misión de defensa (C02, C06, C04), después los apoyos a los demás casos. Ninguna fase se inicia sin revisión en Work y autorización de Fabricio. Cada criterio es comprobable. Trazabilidad con técnicas y requisitos en `docs/TRACEABILITY.md`.

## Fase 0 — Fundación (ejecutada; informe `docs/phases/PHASE_0_REPORT.md` + adenda)
F0-1…F0-8 cumplidos (ver informe). Añadido en la adenda: propuesta de pipeline v0.2, integración documental, trazabilidad.

## Fase 1 — Misión funcional A/B en P2 (demo de defensa)
Objetivo: una tarea completa reproducible en el portátil de defensa, sin red: elegir mostrador → pedir guía → seguir al robot → registrar el desenlace → exportar. Escena mínima reconocible (versión procedural de reserva), un robot, un pasajero, dos mostradores `CK-A`/`CK-B`, zona de inicio `START-1` y un hito visible.
| ID | Criterio | Verificación |
|---|---|---|
| F1-1 | Proyecto Vite/React/TS con `dev/build/typecheck/lint/test/e2e`; reglas de capas (`sim/` sin React/Three) | comandos + test de regresión de lint |
| F1-2 | Floorplan P2 desde SVG semántico compilado a JSON (M-1…M-3): sector delimitado, todas las islas y obstáculos como geometría física, `START-1`, hito; `waitZone` en los mostradores que sean destino | Vitest + hash |
| F1-3 | Tareas y catálogo de destinos en JSON (ID, estado inicial, consigna, criterio de éxito); los destinos son un subconjunto de los mostradores físicos: `CK-A`/`CK-B` mínimo inicial; añadir destino no toca lógica (R1) | test: `CK-C` añadido por configuración aparece en selector, ruta válida, llegada y exportación (M-14); un mostrador físico fuera del catálogo no aparece en el selector |
| F1-4 | Kiosco en español: idioma, selección, confirmación, "Guíame", detener, reanudar; teclado y ratón (C02) | E2E |
| F1-5 | Robot de diseño propio (D-024, elegido entre A/B) integrado en la misión; FSM `idle/approach/interact/guide/wait/return/error`; locomoción sobre A* con anchura (M-16, M-17); pasajero con movimiento propio | Vitest + E2E + ensayo de rendimiento (D-023) |
| F1-6 | Aviso permanente «Prototipo académico · escenario hipotético T4-P2 · no es la interfaz real del robot de Incheon»; sin logotipos | E2E |
| F1-7 | Vistas pasajero, seguimiento sin mover al pasajero, investigador, isométrica (M-8) | E2E |
| F1-8 | Sesión: `appVersion`, `scenarioId`, `floorplanHash`, `sessionType` (demo/piloto/estudio), `participantCode`, `condition`, `taskId`, `destinationId`, `attempt`, `seed`, `robotParams` (R2, R7, R11, R13) | Vitest de esquema |
| F1-9 | Registro: `seq`, `t_elapsed` (reloj monotónico), `t_wall`, `actor` (participant/robot/moderator/system), `type`, `data`; poses de pasajero y robot a intervalo declarado; eventos de ayuda, intervención, abandono, cierre (R3, R9, R14) | Vitest |
| F1-10 | **Desenlaces**: llegada independiente, llegada asistida, destino erróneo, abandono; corrección de destino sin borrar el error; **prueba decisiva M-12**; resumen (éxito, tiempo, errores, ayudas) recalculado desde el JSON exportado y coincidente (R4) | Vitest + E2E |
| F1-11 | Exportación JSON (y CSV plano) + `docs/DATA_DICTIONARY.md` (R5) | test de que cada campo exportado está en el diccionario |
| F1-12 | Reproducibilidad: misma configuración y semilla ⇒ misma trayectoria del robot | Vitest |
| F1-13 | Arranque en frío sin red (tipografías, modelos y guiones locales); dos ejecuciones consecutivas con reinicio a estado inicial (R15) | E2E con red bloqueada |
| F1-14 | Ensayo de defensa de 2 min medido en el M2 a 1920×1080/DPR 1 y nativa/DPR 2: FPS medio y p95 ≤ 33 ms (M-9); micro-benchmarks de 10 s | `bench/results` |
| F1-15 | **Cobertura del sector P2** (M-18): sector delimitado → inventario de islas y obstáculos generado por el compilador → correspondencia 1:1 con la escena 3D y con el grid de navegación | test de inventario (cada elemento presente en escena y grid) + `floorplan-inventory.md` en el informe |
Puntos de control: (a) núcleo `sim/` + floorplan + tests; (b) escena + misión + desenlaces; (c) benchmark + tercer destino.

## Fase 2 — Apoyos a inspección, observación y pareja (C01, C03, C07, C08)
| ID | Criterio | Verificación |
|---|---|---|
| F2-1 | Estados `pause`, `follow_lost`, `recovered` y evento `sim.follow.lost` por distancia (supuesto) | Vitest |
| F2-2 | Modo de inspección: acceso directo a cualquier pantalla/estado, incluidos errores (R10) | E2E |
| F2-3 | `docs/STATE_CATALOGUE.md` generado desde la FSM y las pantallas | test de consistencia |
| F2-4 | Controles del moderador: iniciar/detener tarea, marcar intervención, nota con marca temporal; saltar a una marca en la vista de investigador (C04) | E2E |
| F2-5 | Condición de modalidad: táctil/clic con voz de mando desactivada (C07) | E2E |
| F2-6 | Sesión de pareja: campo `controller` y hoja de pareja; pausa/reanudación del guiado (C08) | E2E |
| F2-7 | Nivel de afluencia como condición: figurantes estáticos (CC0) por nivel; prueba de carga separada con 50 figurantes | bench |
| F2-8 | Accesibilidad: ruta de teclado completa, foco visible, iconos con texto, estados sin depender del color (C03) | E2E + auditoría |

## Fase 3 — Mago de Oz y reproducción (C09, C10)
| ID | Criterio | Verificación |
|---|---|---|
| F3-1 | Vista de operador separada (segunda ventana/pestaña local) sin pistas en la vista del participante (R6) | E2E |
| F3-2 | Respuestas cerradas por guion; texto libre solo si se decide (D-007); marca de inicio/fin de turno; latencia y equivocaciones del operador registradas | Vitest + E2E |
| F3-3 | Registro distingue entrada del pasajero, decisión del operador y respuesta presentada; etiqueta "voz simulada" (R12) | Vitest |
| F3-4 | Reproducción local desde el JSON: pausa, salto a instante, mismo mensaje y estado del kiosco (R8) | E2E |
| F3-5 | Comparación momento original / reconstruido documentada | informe |

## Fase 4 — Opcional: patrulla y supervisión (pospuesto por el maestro)
| ID | Criterio | Verificación |
|---|---|---|
| F4-1 | Estado `patrol` disparado por evento de emergencia; retorno a guía | Vitest |
| F4-2 | Vista de supervisión (minimapa + estado) | E2E |

## Fase 5 — Validación y entrega
| ID | Criterio | Verificación |
|---|---|---|
| F5-1 | Suite E2E de la secuencia de defensa; build estático; ensayo completo en el portátil | CI local |
| F5-2 | Materiales para la memoria (Contexto §10): arquitectura en lenguaje llano, diccionario de datos, catálogo de estados, lista de supuestos con valores, instrucciones de moderador y operador, limitaciones, capturas por modo | revisión |
| F5-3 | Revisión Codex y cierre de hallazgos | informe |

## Estado al cierre (bloque 10, 2026-12-11)
| Criterio | Estado | Evidencia |
|---|---|---|
| F1-1 … F1-15 (Fase 1) | Implementados | Bloques 1–5; ensayo F1-14 repetido en cada bloque (`bench/results/`) |
| F2-1 Estados `follow_lost`, `recovered` y espera | Implementado (D-031) | `tests/unit/following*.test.ts`, `tests/e2e/following.spec.ts` |
| F2-2 Modo de inspección | Implementado (D-032) | `?view=inspect`, `tests/e2e/inspect.spec.ts` |
| F2-3 Catálogo de estados generado | Implementado (D-032) | `docs/STATE_CATALOGUE.md`, `tests/unit/stateCatalogue.test.ts` |
| F2-4 Controles del moderador | Parcial | Ayuda, abandono, reinicio y exportación; **faltan** notas con marca temporal y salto a una marca |
| F2-5 Condición de modalidad | Parcial | Pantalla (por defecto) y C09 oral/escrito registrados como `channel`; **no hay** modalidad táctil/clic con voz desactivada como condición independiente |
| F2-6 Sesión de pareja | **Pendiente** | — |
| F2-7 Afluencia | **Pendiente** | — |
| F2-8 Accesibilidad | Implementado, revisión acotada (D-032) | `tests/e2e/keyboard.spec.ts`, informe del bloque 8 §4; VoiceOver pendiente de comprobación manual |
| F3-1, F3-2, F3-3 Mago de Oz | Implementados (D-033) | `tests/unit/wizard.test.ts`, `tests/e2e/wizard.spec.ts` |
| F3-4 Reproducción local | Implementado (D-034) | `?view=replay`, `tests/unit/replay.test.ts`, `tests/e2e/replay.spec.ts` |
| F3-5 Comparación original / reconstruido | Implementado (D-034) | `docs/samples/c10/comparacion-original-reconstruido.json`; informe del bloque 10 |
| F4-1, F4-2 Patrulla y supervisión | Pospuestos (maestro) | — |
| F5-1 Suite E2E, build estático, ensayo | Implementado | `npm run e2e`, `npm run build`, `tools/bench/defense-rehearsal.ts` |
| F5-2 Materiales para la memoria | Parcial | Arquitectura, diccionario, catálogo, supuestos (DECISIONS), limitaciones (`docs/LIMITATIONS.md`), capturas por modo; **faltan** instrucciones de moderador y operador como documento propio |

### Notas de la fase D de documentación (2026-12-12)
No se cambia ningún estado; los cambios de estado se proponen a Work. La redacción de algunos criterios de la Fase 1 describe la propuesta inicial y no coincide literalmente con la implementación efectiva de `7976663`. La implementación se documenta en [ARCHITECTURE.md](ARCHITECTURE.md).

| Criterio | Redacción original | Implementación efectiva |
|---|---|---|
| F1-1 | Comando `lint` y regla de capas comprobada por lint | `package.json` no tiene script `lint` ni ESLint. La regla «`sim/` sin React ni Three» se cumple y la comprueba `tools/docs/diagrams/verify-architecture.ts` (L-3) |
| F1-4 | Kiosco en español con «idioma» | El kiosco está solo en español; no hay selección de idioma |
| F1-5 | Máquina de estados `idle/approach/interact/guide/wait/return/error` | Los estados son `idle/interact/guide/paused/arrived/waiting_passenger/blocked` ([ARCHITECTURE.md §6](ARCHITECTURE.md#6-máquina-de-estados-del-robot)) |
| F1-8 | Sesión con `taskId`, `destinationId`, `attempt`, `seed` y `robotParams` | `meta` lleva `seed`, que vale siempre 0. La tarea, el intento y el destino van en `attempts[]` y en los eventos. Los parámetros del robot van en `params` (`robotMotion`, `robotNav`), sin campo `robotParams` |
| F1-9 | `t_elapsed` como reloj monotónico; actores `participant/robot/moderator/system` | `t_elapsed` es el reloj de la simulación; el reloj real monotónico es `t_real`. Desde el bloque 9 existe también el actor `operator` (C09) |
