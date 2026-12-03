# Fase 1 · Bloque 5 — Facturación realista en T4-P2 y piloto visual (D-028, D-029)

Fecha: 2026-12-03 · Estado: **entregado para revisión de Work** · Rama `fase2/facturacion-t4` desde `322beee` · PR abierta.

## 1. Objetivos y criterios de aceptación
| Criterio (encargo) | Resultado | Evidencia |
|---|---|---|
| Documentar la numeración; distinguir asignación publicada por compañía de ubicación física acreditada | Cumplido | `docs/research/T4_CHECKIN_NUMBERING.md`; fuentes T-16 a T-22; D-028 §numeración. La correspondencia isla ↔ rango **no es verificable** en fuentes públicas: se usa una ubicación didáctica identificada |
| Dos vuelos y dos zonas de facturación; el robot toma la ruta correcta en ambos casos | Cumplido | Pruebas unitarias y E2E por ruta (§6) |
| Añadir vuelos, compañías y destinos es un cambio de configuración | Cumplido | `src/data/checkin/t4-p2.checkin.json` + escenario; sin tocar código |
| Numeración en todos los puestos del sector e indicación de los habilitados | Cumplido | Tiras de números en las 8 caras (160 puestos); los 8 habilitados en el color de su compañía con «Abierto», el resto «Cerrado» |
| Una sola configuración para tarjeta, panel, carteles, números, pantalla de Compañero y destino de navegación | Cumplido | §3; pruebas que comprueban el mismo rango en el panel, en el quiosco y en la pantalla del robot |
| Bloque frente a mostrador | Cumplido | Vuelo → entrada de la cola del bloque; número individual → zona del puesto (tarea T-D785); éxito con la regla de 3 s |
| Legibilidad desde los ojos del pasajero | Cumplido (revisar en las capturas) | §5 y §7 |
| Escenario A/B de la defensa reproducible | Cumplido | Es el escenario por defecto; sus 17 pruebas E2E no cambian |
| Tres capturas, prueba por ruta, ensayo de dos minutos en el M2 | Ver §5, §6 y §8 | |
| Piloto visual: antes y después desde la misma cámara | Cumplido | §7 |

## 2. Numeración: qué se acredita y qué se asume
- **Acreditado (Aena, T-17):** la facturación de T4 está en planta 2; Aena publica por compañía bloques de diez (720-729 … 980-989) con las decenas 740, 770, 800, 830, 860, 890, 920 y 950 omitidas, y etiquetas de localización por pares.
- **No acreditado:** qué números están en cada isla física ni en las islas R2–R5 del plano 2642_0441_3. Iberia (T-20) habla de 174 mostradores y «10 islas» sin detallar.
- **Supuesto didáctico (D-028):** 20 puestos por cara a 1,8 m (estimación), R2 = 720–769, R3 = 780–829, R4 = 840–889, R5 = 900–949, con las decenas omitidas de Aena entre caras; los números crecen hacia el norte. Bloques de la demo: CK-A = 796–799 (R3 oeste), CK-B = 840–843 (R4 oeste); puesto individual de ejemplo: 785.
- Vuelos y compañías **ficticios**: ZM 2041 a Londres (Aerovías Meridiano, 12:35) y ZK 1187 a Lisboa (Línea Cantábrica, 12:50).

## 3. Qué cambia
- **Configuración única** `src/data/checkin/t4-p2.checkin.json` (esquema `src/sim/world/checkin.ts`): numeración, zonas de puesto, compañías, bloques (con la zona de cola del plano), vuelos y posición del panel. `resolveCheckin(plan, config)` deriva los 160 puestos de las caras de las islas del plano y valida que cada bloque y cada vuelo existan.
- **Escenario** `src/data/scenarios/t4-p2-facturacion.scenario.json` con destinos de clase `flight` y `desk` (`src/sim/world/scenario.ts`); el escenario A/B conserva la clase `counter`. Selección con `?scenario=facturacion`; por defecto, el A/B.
- **Pasajero:** tarjeta de embarque simulada en la tarea (sin mostradores: se descubren en el panel), chip del vuelo en la franja de tarea, panel de facturación legible con **F** solo a menos de 14 m del panel (evento `participant.board_consulted`), quiosco con «¿Qué vuelo facturas?», confirmación con el vuelo y el lugar («Mostradores 796–799 · Isla R3»), «Mostradores 796–799 · Te espero aquí» y «Has llegado ✓» con el lugar.
- **Compañero:** pantalla frontal con el vuelo (código grande «ZM») y el lugar, estandarte y trasera con el código de compañía o el número de puesto; su destino de navegación es la zona de cola del bloque o la zona del puesto.
- **Escena 3D** (`src/scene/Checkin.tsx`, texturas en `checkinTextures.ts`): frentes de mostrador y tira de números por cara, pórtico, cartel elevado de bloque sobre el pasillo (dos caras), carteles de isla con su rango, panel de facturación colgado en la boca de AC-2 y barreras de cola. Las tiras y el panel conservan su textura a resolución completa fuera del atlas.
- **Investigador:** etiquetas de destino y de aviso desde la configuración («bloque de mostradores 796–799 (Isla R3)»).
- **Piloto visual (D-029):** lucernarios y costillas en la cubierta, árboles de cuatro ramas, luz cálida/fría, losas de 1,5 m, kioscos de autoservicio. La vista del pasajero usa la agrupación estática (D-026).
- **Guion del ensayo:** `BENCH_SCENARIO`, `BENCH_CHOICE` y `BENCH_ZONE_ID` para medir el escenario de facturación.

## 4. Cómo abrirlo en local
```
npm run build && npx vite preview --port 4173 --strictPort --host 127.0.0.1
http://127.0.0.1:4173/?scenario=facturacion                 # pasajero (tarea T-ZM2041)
http://127.0.0.1:4173/?scenario=facturacion&task=T-ZK1187   # segundo vuelo
http://127.0.0.1:4173/?scenario=facturacion&task=T-D785     # puesto individual
http://127.0.0.1:4173/?view=researcher                      # investigador, en otra ventana
```
En la vista del pasajero: «Empezar» muestra la tarjeta; **F** abre el panel; «Pedir ayuda» → vuelo → «Guíame».

## 5. Capturas desde la perspectiva del pasajero
| Archivo | Qué muestra |
|---|---|
| `docs/screenshots/f1-entrada-panel.png` | **Entrada con el panel.** Desde START-1: el panel 3D colgado en la boca de AC-2 con los dos vuelos y sus rangos, y el panel legible (F) con las mismas filas; chip «ZM 2041 · Londres» en la tarea |
| `docs/screenshots/f2-confirmacion-companero.png` | **Confirmación del vuelo en Compañero.** La pantalla frontal del robot muestra «¿Te acompaño a la cola de tus mostradores?», «ZM» en grande y «Mostradores 796–799 · pulsa «Guíame»»; el quiosco muestra el vuelo y «Mostradores 796–799 · Isla R3» |
| `docs/screenshots/f3-llegada-cola.png` | **Llegada a la cola.** Tras 3 s en la entrada de la cola del bloque A, Compañero muestra «Has llegado ✓ · Mostradores 796–799»; el quiosco, el lugar completo |
| `docs/screenshots/f3b-llegada-mostradores.png` | Desde el mismo punto, mirando a los puestos: 798 y 799 «Abierto» en el color de la compañía |

## 6. Pruebas por ruta
| Ruta | Prueba unitaria (`tests/unit/checkin.test.ts`) | Prueba E2E (`tests/e2e/checkin.spec.ts`) |
|---|---|---|
| ZM 2041 → bloque A | La ruta del robot termina en la parada de WZ-CK-A (43, 16); sin errores | Panel con 796–799; quiosco y robot confirman el mismo lugar; ruta a (43, 16); «Te espero aquí» sin «Has llegado» |
| ZK 1187 → bloque B | Termina en la parada de WZ-CK-B (79, 45) | Tarjeta ZK 1187; lugar 840–843 · Isla R4; ruta a (79, 45) |
| Puesto 785 | Termina en la parada derivada del puesto, distinta de la del bloque | Ruta a (43, 37,35); estandarte «785» |
| Vuelo equivocado | 1 error; tras parar y rectificar, ruta al bloque correcto; el intento cierra solo con 3 s en la cola | Igual en E2E |
| Llegada | — | Recorrido completo a ×1 con teclado hasta la cola de A: éxito con «Mostradores 796–799 · Isla R3» |

Además: numeración única y dentro de las caras, decenas omitidas de Aena ausentes, bloques sobre sus zonas de cola, zonas de puesto fuera de las islas y dentro del sector, el escenario A/B resuelve sin la configuración.

## 7. Piloto visual: antes y después desde la misma cámara
| Antes (`322beee`) | Después (esta PR) |
|---|---|
| `docs/screenshots/pilot-ac2-antes.png` | `docs/screenshots/pilot-ac2-despues.png` |

Misma cámara: START-1, mirando al norte, ojos a 1,6 m (`tools/pilot/capture-ac2.ts`, HUD oculto). Dos cosas a revisar en la pareja:
1. **Si la arquitectura recuerda a la T4:** cubierta ondulada de bambú con lucernarios en las crestas y costillas, árboles con ramas inclinadas en degradado amarillo-rojo, fachada acristalada, suelo de losas claras.
2. **Si el pasajero localiza su bloque desde la entrada:** el panel colgado a 11,8 m muestra «796–799 · Isla R3»; a la derecha se lee la tira 780–783 de la cara oeste de R3 y, a la izquierda, el cartel «Isla R2 · Mostradores 720–769».

Limitaciones del piloto: las fotos públicas no se inspeccionaron en pantalla (el agente de investigación no pudo abrirlas), así que el acabado sigue los textos de RSHP, Lamela, MOSO, Dezeen y Aena; proporciones, colores y mobiliario son estimaciones.

## 8. Ensayo de rendimiento de dos minutos en el M2 (escenario de facturación)
Mismo protocolo que en `PERF_M2_DEFENSE_REHEARSAL.md`, con `BENCH_SCENARIO=facturacion`: «Pedir ayuda» → «ZM 2041 · Londres» → «Guíame», seguimiento con teclado hasta la cola del bloque A, exportar y reiniciar; dos intentos cerrados por ejecución. Pasajero e investigador visibles en ventanas distintas; 1920 × 1080 / DPR 1 y nativa / DPR 2, dos ejecuciones de cada una; equipo conectado a la corriente, con `caffeinate`. El JSON registra el commit `322beee` porque se midió con el árbol de trabajo de esta PR antes de confirmar; el código medido es el de la PR.

| Configuración | Ejecución | Vista | FPS medios | p95 | Máx. | Fotogramas > 33 ms |
|---|---|---|---|---|---|---|
| 1920 × 1080 · DPR 1 | 1 | Pasajero / Investigador | 57,3 / 57,2 | 17,5 ms / 17,5 ms | 1 732 ms / 1 733 ms | 0,42 % / 0,44 % |
| 1920 × 1080 · DPR 1 | 2 | Pasajero / Investigador | 60 / 60 | 17,4 ms / 17,4 ms | 50 ms / 50 ms | 0,01 % / 0,01 % |
| Nativa · DPR 2 | 1 | Pasajero / Investigador | 60 / 60 | 17,6 ms / 17,6 ms | 17,8 ms / 17,8 ms | 0 % / 0 % |
| Nativa · DPR 2 | 2 | Pasajero / Investigador | 59,5 / 59,4 | 17,6 ms / 17,6 ms | 282 ms / 282 ms | 0,18 % / 0,21 % |

| Vista | Llamadas de dibujo | Triángulos | Presupuesto M-7 |
|---|---|---|---|
| Pasajero (agrupación estática, sin recorte por campo de visión) | **36** | 39 740 | 60 · 150 000 |
| Investigador | **47** | 16 742 | 60 · 150 000 |

- **M-9 se cumple** (p95 17,4–17,6 ms en las ocho medidas) y **M-7 se cumple** en las dos vistas con toda la nueva cartelería y el piloto visual.
- Los triángulos del pasajero suben a 39 740 porque la vista agrupada dibuja la escena entera (antes, 5 300 con recorte por campo de visión); siguen muy por debajo del presupuesto.
- **Picos aislados.** En la primera ejecución a 1080p hubo dos picos largos a mitad del recorrido, a los 40,2 s (1,4 s) y a los 82,9 s (1,7 s), lejos de las acciones del moderador (cierres a los 45,2 y 90,5 s); en la última ejecución nativa, uno de 282 ms a los 88,7 s, junto al reinicio. Esa primera ejecución siguió a un periodo en que el disco del equipo se llenó (la suite E2E anterior falló por falta de espacio); es una observación, no una causa demostrada. No mueven el p95.
- El panel del investigador mostró la espera de 3 s en los 8 intentos (6–103 ms tras la entrada en la cola) y los 8 JSON exportados llevan `0.2.3-rehearsal.1`.
- Memoria JS del pasajero: 67,3, 47,3, 40,7 y 54,7 MB.

Archivo: `bench/results/2026-12-03-defense-rehearsal-m2-checkin.json`.

## 9. Pruebas ejecutadas
| Comando | Resultado |
|---|---|
| `npm run typecheck` | Sin errores |
| `npm test` | **107/107**: las 96 anteriores y 11 nuevas de `tests/unit/checkin.test.ts` (configuración, numeración, bloques, zonas, rutas de los dos vuelos y del puesto, vuelo equivocado, escenario A/B intacto) |
| `npm run e2e` | **26 pruebas, todas pasadas**: las 20 anteriores y 6 nuevas de `tests/e2e/checkin.spec.ts`. En la ejecución completa fallaron 3 (dos por «ENOSPC: no space left on device» al guardar capturas, porque el disco del equipo se llenó durante la suite, y la de sesión única); tras liberar espacio, las 3 se repitieron y pasaron. Las capturas aprobadas de bloques anteriores (`b3-*`, `b4-*`, `m7-*`) se restauraron |

La prueba de paridad de la vista del investigador (D-026) sigue pasando con la nueva cartelería.

## 10. Limitaciones y riesgos
- Numeración didáctica: no afirma dónde están los rangos reales. Si Aena facilita el plano de planta 2, basta cambiar `faces` y los bloques en la configuración.
- Las barreras de cola y los kioscos son visuales: no están en la rejilla de navegación (el pasajero puede atravesarlos).
- El panel legible (F) es una ayuda de lectura del panel 3D; el panel 3D es legible desde START-1 en la captura, pero no se ha medido la distancia máxima de lectura.
- La vista del pasajero ahora usa la agrupación estática: las láminas aprobadas del bloque 3/4 (`b3-*`, `b4-*`) no se regeneran.

## 11. Siguiente paso propuesto
Revisión de Work de la pareja del piloto y de las capturas; después, extender la experiencia (más vuelos por bloque, estado «Cerrado» con hora, kioscos junto a los bloques) solo por configuración.
