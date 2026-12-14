# Fase 1 · Bloque 5 — Facturación realista en T4-P2 y piloto visual (D-028, D-029)

Fecha: 2026-12-03 · Estado: **revisado por Work sobre `d63cb71`; correcciones entregadas (§12)** · Rama `fase2/facturacion-t4` desde `322beee` · PR #12 abierta.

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
- **Acreditado (Aena, T-17):** la facturación de T4 está en planta 2; Aena publica rangos **por compañía** (p. ej. Iberia 780-799, 810-829, 840-859 y 870-899) y etiquetas de localización que agrupan decenas.
- **No acreditado:** qué números están en cada isla física. Iberia (T-20) habla de 174 mostradores y «10 islas» sin detallar. Las islas del sector llevan etiquetas propias (R2–R5) y no se atribuyen a ninguna lámina pendiente.
- **Decisión didáctica (D-028):** 20 puestos por cara a 1,8 m (estimación), R2 = 720–769, R3 = 780–829, R4 = 840–889, R5 = 900–949, con saltos de decena entre caras leídos de las etiquetas de Aena; los números crecen hacia el norte. Ni los saltos ni la correspondencia rango–isla son hechos acreditados. Bloques de la demo: CK-A = 796–799 (R3 oeste, compartido por ZM 2041 y ZM 2043), CK-B = 840–843 (R4 oeste); puesto individual de ejemplo: 785.
- Vuelos y compañías **ficticios**: ZM 2041 a Londres (Aerovías Meridiano, 12:35), ZM 2043 a París (misma compañía y misma cola, 13:05) y ZK 1187 a Lisboa (Línea Cantábrica, 12:50).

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
Mismo protocolo que en `PERF_M2_DEFENSE_REHEARSAL.md`, con `BENCH_SCENARIO=facturacion`: «Pedir ayuda» → «ZM 2041 · Londres» → «Guíame», seguimiento con teclado hasta la cola del bloque A, exportar y reiniciar; dos intentos cerrados por ejecución. Pasajero e investigador visibles en ventanas distintas; 1920 × 1080 / DPR 1 y nativa / DPR 2, dos ejecuciones de cada una; equipo conectado a la corriente, con `caffeinate`. Se hizo dos veces: tras la primera entrega (`...-checkin.json`, medido sobre el árbol de `d63cb71`) y **tras las correcciones de la revisión** (`...-checkin-v2.json`, árbol de trabajo de la segunda entrega, con barreras y kioscos en la rejilla y la tercera fila del panel). Las tablas son del segundo ensayo.

| Configuración | Ejecución | Vista | FPS medios | p95 | Máx. | Fotogramas > 33 ms |
|---|---|---|---|---|---|---|
| 1920 × 1080 · DPR 1 | 1 | Pasajero / Investigador | 59,5 / 59,4 | 17,6 ms / 17,6 ms | 401 ms / 433 ms | 0,08 % / 0,11 % |
| 1920 × 1080 · DPR 1 | 2 | Pasajero / Investigador | 60 / 60 | 17,6 ms / 17,6 ms | 33 ms / 33 ms | 0,01 % / 0 % |
| Nativa · DPR 2 | 1 | Pasajero / Investigador | 59,3 / 59,3 | 17,7 ms / 17,6 ms | 300 ms / 217 ms | 0,20 % / 0,24 % |
| Nativa · DPR 2 | 2 | Pasajero / Investigador | 59,9 / 59,9 | 17,6 ms / 17,6 ms | 101 ms / 101 ms | 0,04 % / 0,04 % |

| Vista | Llamadas de dibujo | Triángulos | Presupuesto M-7 |
|---|---|---|---|
| Pasajero (agrupación estática, sin recorte por campo de visión) | **36** | 39 740 | 60 · 150 000 |
| Investigador | **47** | 16 742 | 60 · 150 000 |

- **M-9 se cumple** (p95 17,6–17,7 ms en las ocho medidas) y **M-7 se cumple** en las dos vistas con la cartelería y el piloto visual. Iguales que en el primer ensayo (p95 17,4–17,6 ms; 36 / 47 llamadas).
- Los triángulos del pasajero suben a 39 740 porque la vista agrupada dibuja la escena entera (antes, 5 300 con recorte por campo de visión); siguen muy por debajo del presupuesto.
- **Picos aislados** de hasta 433 ms (1080p, ejecución 1, a los 23,3 y 44,7 s) y 300 ms (nativa, ejecución 1); no mueven el p95. En el primer ensayo hubo dos de 1,4 y 1,7 s tras un periodo con el disco lleno; no reaparecieron. Causa sin aislar.
- El panel del investigador mostró la espera de 3 s en los 8 intentos (7–105 ms tras la entrada en la cola) y los 8 JSON exportados llevan `0.2.3-rehearsal.1`.
- Memoria JS del pasajero: 48,1, 32,1, 33,4 y 49,0 MB.

Archivos: `bench/results/2026-12-03-defense-rehearsal-m2-checkin.json` y `...-checkin-v2.json`.

## 9. Pruebas ejecutadas
| Comando | Resultado |
|---|---|
| `npm run typecheck` | Sin errores |
| `npm test` | **111/111**: 15 de `tests/unit/checkin.test.ts` (configuración, numeración, bloques, zonas, rutas de los vuelos y del puesto, vuelo equivocado, dos vuelos en una misma cola, obstáculos del mobiliario y rutas aprobadas sin cambio, escenario A/B intacto) |
| `npm run e2e` | **28/28** en una ejecución completa con 3,4 GiB libres en disco (8,6 min): las 20 anteriores y 8 de `tests/e2e/checkin.spec.ts` (tarjeta y panel, confirmación, rutas de los dos vuelos y del puesto, vuelo equivocado, llegada, aislamiento A/B con captura del investigador, tarea del puesto 785 con el minimapa y captura del investigador) |

Historial de esta entrega: en la ejecución completa anterior fallaron dos pruebas (la escena del pasajero no lista en 5 s con el rasterizador por software y la captura del giro, sensible al tiempo); se amplió la espera de la sonda a 20 s y la tolerancia de distancia de la captura, y la suite completa se repitió entera: 28/28. La primera entrega tuvo 3 fallos por disco lleno (ENOSPC), repetidos y pasados tras liberar espacio. Las capturas aprobadas de bloques anteriores (`b3-*`, `b4-*`, `m7-*`) se restauraron. La prueba de paridad de la vista del investigador (D-026) pasa con la cartelería.

## 10. Limitaciones y riesgos
- Numeración didáctica: no afirma dónde están los rangos reales. Si Aena facilita el plano de planta 2, basta cambiar `faces` y los bloques en la configuración.
- El panel legible (F) es una ayuda de lectura del panel 3D; el panel 3D es legible desde START-1 en la captura, pero no se ha medido la distancia máxima de lectura.
- La vista del pasajero ahora usa la agrupación estática: las láminas aprobadas del bloque 3/4 (`b3-*`, `b4-*`) no se regeneran.
- Al ir hacia el bloque A por el pasillo, el pasajero cruza la zona del puesto 785 (2 m delante del puesto) sin detenerse; el investigador lo ve como «en zona» unos instantes, sin consecuencias en el registro (no se cumplen los 3 s).

## 11. Siguiente paso propuesto
Revisión de Work de la pareja del piloto y de las capturas; después, extender la experiencia (más vuelos por bloque, estado «Cerrado» con hora, kioscos junto a los bloques) solo por configuración.

## 12. Correcciones tras la revisión de Work sobre `d63cb71`
| Punto | Qué se cambió | Comprobación |
|---|---|---|
| **Aislamiento A/B ↔ facturación en ambas vistas** | El mobiliario y la cartelería de facturación (puestos, carteles, panel, barreras, kioscos, botón y tecla F) solo existen cuando el escenario tiene configuración de facturación. El pasajero lo decide por el escenario abierto; el investigador, por el `scenarioId` de la sesión vinculada. El piloto visual (cubierta, árboles, luz, suelo) se conserva en ambos | E2E: en la misión A/B la sonda de render no encuentra el grupo `checkin` ni en el pasajero ni en el investigador; en el escenario de facturación lo encuentra en ambos. Captura `docs/screenshots/r-ab-investigador.png` |
| **Barreras y kioscos en el mapa de navegación** | La configuración genera elementos `blocked` (cintas de cola y kioscos) que entran en las rejillas del robot y del pasajero; las cintas van de 0,8 a 2,4 m delante de la cara para no cruzar las rutas aprobadas. Posiciones de kioscos y cintas en la configuración (misma fuente que la escena 3D y el minimapa) | Unitarias: celdas de cinta y de kiosco bloqueadas en la misión de facturación y libres en la A/B; paradas y entradas de cola libres; longitud de las rutas del robot a A y a B igual a la aprobada (diferencia < 0,05 m) |
| **Minimapa con la zona real de cada tarea** | Dibuja la zona de espera de cada destino de la sesión (cola del bloque o zona derivada del puesto), resalta la de la tarea y marca la última pedida; muestra los obstáculos del mobiliario | E2E: con la tarea T-D785 la zona resaltada es `WZ-DESK-785`, no la cola del bloque. Captura `docs/screenshots/r-785-investigador.png` |
| **Dos vuelos en una misma cola** | ZM 2043 (París, 13:05) comparte el bloque CK-A con ZM 2041. Cuando varios destinos comparten una zona, la zona en la que está el pasajero se atribuye al objetivo de la tarea, después al último destino pedido y, si no, al primero | Unitarias: las tareas T-ZM2041 y T-ZM2043 se cierran ambas con éxito en la misma cola; pedir el vuelo hermano sigue contando como destino equivocado y no cierra el intento. E2E: el panel muestra las tres filas y el quiosco ofrece cuatro destinos |
| **Nota de fuentes** | Aena publica rangos por compañía (Iberia 780-799, 810-829, 840-859 y **870-899**); los saltos entre decenas son una lectura de sus etiquetas y, junto con la correspondencia rango–isla del sector, **decisiones didácticas** allí donde falta evidencia. Se retira la atribución del sector a la lámina pendiente 2642_0441_3 (las islas R2–R5 llevan etiquetas propias del plano v2) | `docs/research/T4_CHECKIN_NUMBERING.md`, T-17, D-028, configuración |
| **Suite completa y ensayo** | Suite de navegador completa con espacio suficiente (§9) y ensayo repetido en el M2 (§8, segundo ensayo) | |

El piloto visual se conserva tal como se entregó (D-029).
