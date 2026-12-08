# Bloque 7 — Seguimiento adaptativo y colisiones (D-031)

Fecha: 2026-12-08 · Estado: **corregido tras la revisión de Work de `4b041ce` (§8); entregado para nueva revisión** · Rama `fase2/b7-seguimiento-colisiones` desde `46b0fee` (PR #15 fusionada) · PR independiente, abierta.

## 1. Encargo y resultado
| Punto (autorización de Work, 2026-12-08) | Resultado | Evidencia |
|---|---|---|
| Seguimiento adaptativo opcional: más de 6 m durante 2 s continuos → el robot se detiene y muestra «Te espero aquí» | Hecho | `following.test.ts` («stops and waits exactly when…»); E2E del ciclo (§4) |
| Recuperación a 3 m o menos durante 1 s continuo → permite «Reanudar» | Hecho | `following.test.ts` (recuperación continua, rechazo previo); E2E |
| Espera en el sitio, sin volver a buscar al pasajero | Hecho | La posición del robot no cambia durante la espera (unitaria y E2E) |
| Sin reanudación automática; una pausa manual no se elimina al recuperar la distancia | Hecho | `following.test.ts` (5 s después de recuperar sigue esperando; pausa manual con pasajero lejos y luego cerca) |
| Distancia entre centros en el plano y reloj de los temporizadores documentados como supuestos configurables | Hecho | D-031; `docs/DATA_DICTIONARY.md` §1.4 y §4 |
| Colisiones: sin solapamiento con las huellas declaradas; el robot se detiene ante el pasajero; el pasajero puede apartarse, sin empujes ni teletransporte | Hecho | `following.test.ts` (distancia mínima ≥ suma de huellas, pasajero inmóvil mientras el robot actúa, retroceso posible, solapamiento previo solo puede alejarse); E2E de colisión |
| Distinguir espera por distancia, pausa manual y bloqueo por proximidad | Hecho | Tres estados del robot (`waiting_passenger`, `paused`, `blocked`), eventos y aspectos propios |
| Seguimiento y colisiones como ajustes independientes, en la configuración efectiva, sus hashes y las exportaciones | Hecho | `params.following` y `params.collisions`; `meta.conditions`; columnas `following` y `collisions` en los tres CSV; los cuatro hashes de parámetros son distintos |
| Comportamiento actual por defecto | Hecho | Por defecto `fixed` y `off`; prueba decisiva M-12 en la condición fija (unitaria y E2E) |
| Pérdida, recuperación, espera y bloqueo como eventos con motivos y tiempos | Hecho | `robot.follow_lost`, `robot.follow_recovered`, `robot.follow_resumed`, `robot.blocked`, `robot.unblocked`, `robot.state_changed` |
| La espera no añade errores, no cierra el intento, no descuenta tiempo | Hecho | Unitaria: errores 0, intento abierto, tiempo en tarea = cierre − aceptación; el resumen informa aparte de la espera |
| Regla de éxito sin cambios | Hecho | Unitaria: tras esperar y reanudar, 3 s en la zona de A → `success_independent` |

## 2. Cómo funciona
**Seguimiento adaptativo** (`?following=adaptive`):

| Paso | Condición (supuesto configurable) | Qué hace el robot | Registro |
|---|---|---|---|
| Guiando | — | Avanza por la ruta aprobada | — |
| Pérdida | Separación **> 6 m** durante **2 s continuos** | Se detiene en el sitio; pantalla «Te espero aquí · Acércate para continuar» | `robot.follow_lost {distanceM, thresholdM, sustainedMs}`; estado `waiting_passenger`; pantalla `follow_wait` |
| Recuperación | Separación **≤ 3 m** durante **1 s continuo** | Sigue esperando; pantalla «Te espero aquí · Pulsa «Reanudar» para seguir» | `robot.follow_recovered {distanceM, thresholdM, sustainedMs, waitedMs}` |
| Revocación | Ya recuperado, separación **> 3 m** antes de pulsar «Reanudar» | Sigue esperando; retira «Reanudar»; hace falta otro segundo continuo a 3 m o menos | `robot.follow_recovery_revoked {distanceM, thresholdM, waitedMs}` *(añadido tras la revisión de 4b041ce, §8)* |
| Reanudar | El pasajero pulsa «Reanudar» (dentro del alcance de la pantalla) | Sigue guiando | `participant.robot_resume_requested {after: 'follow_wait'}`, `robot.follow_resumed {waitedMs}` |

- **Distancia:** entre los centros del robot y del pasajero en el plano.
- **Reloj:** el de simulación, en pasos fijos de 50 ms. Los temporizadores se evalúan una vez por paso, después de mover al pasajero y antes de mover al robot. Un solo paso que no cumple la condición los pone a 0.
- **Reinicio de los temporizadores:** se ponen a 0 al reanudar, al pausar a mano, al pedir otro destino y al reiniciar el intento.

**Colisiones** (`?collisions=on`):
- Huellas declaradas: robot 0,275 m y pasajero 0,25 m.
- **Pasajero:** no puede entrar en la huella del robot. Alejarse siempre está permitido, también si ya estuviera demasiado cerca. El robot nunca lo mueve.
- **Robot:** antes de aplicar cada desplazamiento comprueba el punto al que llegaría. Si ese punto lo deja a menos de 0,825 m (0,275 + 0,25 + 0,3) del pasajero y además lo acerca, no se mueve y pasa a `blocked`. Sigue por sí solo cuando el siguiente desplazamiento ya no se rechaza, con 0,2 m adicionales de margen mientras está bloqueado. Eventos `robot.blocked {reason: passenger_in_path}` y `robot.unblocked {reason, blockedMs}`. *(Corregido tras la revisión de 4b041ce; la versión revisada usaba una zona delantera de ±70°, §8.)*
- Con «Detener», la pausa manual sustituye al bloqueo (`unblocked` con `reason: manual_pause`).

**Las tres paradas son distintas:**

| Parada | Estado | Pantalla del robot | Cómo termina |
|---|---|---|---|
| Pausa manual («Detener») | `paused` | «Me he detenido · Pulsa «Reanudar» para seguir» | Solo «Reanudar» |
| Espera por distancia | `waiting_passenger` | «Te espero aquí · Acércate para continuar» → «… Pulsa «Reanudar» para seguir» | «Reanudar», solo tras la recuperación |
| Bloqueo por proximidad | `blocked` | «Hay alguien delante · Me detengo hasta que quede libre» | Sola, cuando el pasajero se aparta |

## 3. Condiciones y datos
- `params.following` y `params.collisions` son independientes; entran en `config.paramsHash` y en `config.effectiveHash`. `meta.conditions` las repite de forma legible.
- Los tres CSV llevan las columnas `following` y `collisions`. El de intentos añade `follow_waits`, `follow_wait_ms`, `blocks` y `blocked_ms`; esa espera **no se descuenta** de `time_on_task_ms`.
- En archivos anteriores las condiciones figuran como `unknown`. Esas versiones solo tenían guiado fijo sin colisiones, pero el archivo no lo registra.
- **Consecuencia:** al incluir los dos ajustes en `params`, el `paramsHash` de una sesión fija y sin colisiones es distinto del de las sesiones del bloque 6, aunque el comportamiento sea el mismo.

## 4. Ciclo seguir → quedarse atrás → esperar → acercarse → reanudar
Prueba E2E con los controles normales (W, A/D) a ×1, condición adaptativa, ventanas de pasajero e investigador:

| Captura | Momento |
|---|---|
| `docs/screenshots/c7-1-siguiendo.png` | Siguiendo a unos 2,5 m; trasera «Sígueme · A» |
| `docs/screenshots/c7-2-quedandose-atras.png` | El pasajero se detiene; el robot se aleja más de 5,5 m |
| `docs/screenshots/c7-3-esperando.png` | Tras 2 s a más de 6 m, el robot se detiene en el sitio: «Te espero aquí» |
| `docs/screenshots/c7-3r-investigador-esperando.png` | Vista del investigador: `waiting_passenger`, condiciones y estado del seguimiento, evento `robot.follow_lost` |
| `docs/screenshots/c7-4-acercandose-reanudar.png` | Tras acercarse a menos de 3 m durante 1 s: «Pulsa «Reanudar»» en el robot y botón «Reanudar» en el panel |
| `docs/screenshots/c7-5-reanudado.png` | Tras «Reanudar», el robot vuelve a guiar |
| `docs/screenshots/c7-6-colision-frente-al-robot.png` | Colisiones activadas: el pasajero camina hacia el robot y se detiene en su huella |

La prueba también comprueba:
- **Orden de los eventos:** `follow_lost` → `follow_recovered` → «Reanudar» → `follow_resumed`.
- **Valores registrados:** 6 m y 2.000 ms en la pérdida; 3 m y 1.000 ms en la recuperación.
- **Espera en el sitio:** el robot no se mueve durante la espera.
- **Sin reanudación automática:** 0,8 s después de recuperar, el robot sigue esperando.
- **Datos del intento:** sigue abierto y sin errores.

## 5. Pruebas
| Comando | Resultado |
|---|---|
| `npm run typecheck` | Sin errores |
| `npm test` | **165/165** tras las correcciones (§8); 156/156 en la entrega anterior. Nueva `tests/unit/following.test.ts` (17 pruebas): umbral continuo exacto (39 pasos sin espera y 40 con espera, a 2.000 ms) y su reinicio; espera en el sitio; sin errores ni cierre; recuperación continua y su reinicio; «Reanudar» rechazado antes de recuperar; sin reanudación automática; tiempo en tarea sin descuento y resumen; pausa manual con el pasajero lejos y luego cerca; reinicio de temporizadores por destino nuevo y por reinicio; guiado fijo M-12; hashes de los cuatro pares de condiciones; bloqueo y liberación; sin solapamiento; pasajero nunca empujado; solapamiento previo; pausa manual sobre bloqueo; colisiones desactivadas como antes. La cobertura del diccionario incluye los cinco eventos nuevos |
| `npm run e2e` | **39/39** en una ejecución completa tras las correcciones (11,8 min); 38/38 en la entrega anterior. Nuevas en `tests/e2e/following.spec.ts`: el ciclo completo con capturas, la colisión con los controles normales y el guiado fijo por defecto. La prueba decisiva M-12 («el robot llega solo y el intento sigue abierto») pasa en la condición fija |

## 6. Ensayo de dos minutos en el M2
**Protocolo:** el de siempre, con las dos condiciones activadas (`BENCH_QUERY='&following=adaptive&collisions=on'`).
- Pasajero e investigador visibles, cada uno en su ventana.
- 1920 × 1080 / DPR 1 y nativa / DPR 2, dos ejecuciones de cada una.
- Equipo conectado a la corriente, con `caffeinate`.
- **Código medido:** build de producción del commit `75cd71b`, con el árbol limpio. El ensayo lo comprueba en cada JSON exportado, no solo en el `HEAD` del equipo (§8.4).

**Escenario A/B** (Mostrador A):

| Configuración | Ejecución | Pasajero: FPS · p95 · máx. | Investigador: FPS · p95 · máx. | Llamadas (pasajero / investigador) |
|---|---|---|---|---|
| 1920 × 1080 · DPR 1 | 1 | 59,9 · 17,4 ms · 50 ms | 59,9 · 17,4 ms · 67 ms | 28 / 29 |
| 1920 × 1080 · DPR 1 | 2 | 60 · 17,6 ms · 20 ms | 60 · 17,6 ms · 33 ms | 28 / 29 |
| Nativa · DPR 2 | 1 | 59,9 · 17,6 ms · 100 ms | 59,9 · 17,6 ms · 100 ms | 28 / 29 |
| Nativa · DPR 2 | 2 | 59,9 · 17,6 ms · 50 ms | 59,9 · 17,6 ms · 83 ms | 28 / 29 |

**Escenario de facturación** (vuelo ZM 2041 → cola del bloque A, `BENCH_ZONE_ID=ZM2041`):

| Configuración | Ejecución | Pasajero: FPS · p95 · máx. | Investigador: FPS · p95 · máx. | Llamadas (pasajero / investigador) |
|---|---|---|---|---|
| 1920 × 1080 · DPR 1 | 1 | 59,9 · 17,7 ms · 50 ms | 59,9 · 17,7 ms · 66 ms | 36 / 47 |
| 1920 × 1080 · DPR 1 | 2 | 59,7 · 17,6 ms · 300 ms | 59,7 · 17,6 ms · 250 ms | 36 / 47 |
| Nativa · DPR 2 | 1 | 60 · 17,6 ms · 51 ms | 60 · 17,6 ms · 51 ms | 36 / 47 |
| Nativa · DPR 2 | 2 | 59,6 · 17,6 ms · 150 ms | 59,6 · 17,6 ms · 166 ms | 36 / 47 |

- **M-9 se cumple** en las 16 medidas (p95 entre 17,4 y 17,7 ms). **M-7 también** (28 / 29 y 36 / 47 llamadas, frente a 60).
- **Picos aislados** de hasta 300 ms en facturación, que no mueven el p95; causa sin aislar, como en ensayos anteriores.
- **Guion:** cada ejecución cerró dos intentos, a unos 44 y 88 s. El ensayo no guarda el resultado de cada intento; como pide el destino correcto y no abandona, el cierre solo puede ser por éxito (D-019).
- **Espera de 3 s en el investigador:** se mostró en los 16 intentos, entre 36 y 103 ms tras la entrada en la zona en A/B y entre 6 y 97 ms en facturación.
- **Memoria JS del pasajero:** entre 40 y 51 MB en A/B y entre 36 y 76 MB en facturación.

Archivos: `bench/results/2026-12-08-defense-rehearsal-m2-b7-review-ab.json` y `…-b7-review-checkin.json`. El archivo `2026-12-08-defense-rehearsal-m2-b7.json` es el ensayo de la entrega anterior: midió el árbol de trabajo sin confirmar sobre `46b0fee` y no sirve para el código actual.

## 7. Límites
- **Seguidor del ensayo:** el guion del ensayo sigue al robot a unos 1,8 m, así que no provoca esperas ni bloqueos. El ensayo mide el coste de las condiciones activadas, no el ciclo de espera. El ciclo se comprueba en las E2E (§4 y §8.4).
- **Bloqueo:** se decide con el siguiente desplazamiento del robot, no con su ruta completa. El robot no rodea al pasajero ni replanifica: espera a que el pasajero se aparte.
- **Velocidad de marcha:** el pasajero camina a 1,4 m/s y el robot a 1,0 m/s, supuestos de D-018 y D-005. Un pasajero que se queda atrás puede alcanzarlo en pocos segundos.

## 8. Correcciones tras la revisión de Work de `4b041ce`
Work reprodujo tres problemas en `4b041ce`. Los reproduje también antes de corregirlos, en una copia de trabajo de ese commit.

| Problema | Reproducción en `4b041ce` |
|---|---|
| Solapamiento al girar | T-A con colisiones, pasajero a 0,55 m al norte del robot antes de guiar a CK-A: separación mínima 0,476 m, con suma de huellas de 0,525 m |
| Recuperación no revocable | Tras 1 s a 2,5 m, «Reanudar» queda habilitado; 0,5 s después a 5 m sigue habilitado |
| Duración de una espera abierta | Una espera abierta de 5 s exporta `followWaitMs = 0` |

### 8.1 Colisiones durante los giros
- **Causa:** la zona delantera de ±70° se evaluaba con el rumbo del robot, pero el robot avanza hacia el siguiente punto de la ruta mientras gira. Un pasajero a un lado quedaba fuera de la zona aunque el desplazamiento lo acercaba.
- **Corrección:** antes de aplicar cada desplazamiento, el robot comprueba el punto al que llegaría. Si ese punto queda a menos de la suma de huellas más 0,3 m y acerca al robot al pasajero, el desplazamiento no se aplica y el robot pasa a `blocked` (`reason: passenger_in_path`). El pasajero nunca se mueve por el robot. Desaparece `frontHalfAngle`.
- **Regresiones** (`tests/unit/following.review.test.ts`): el caso de Work, sin bajar de 0,525 m y con el pasajero inmóvil; un barrido con el pasajero en 8 direcciones y 3 distancias junto al inicio de cada ruta aprobada; el robot sigue cuando el pasajero se aparta.

### 8.2 Recuperación revocable
- Si, ya habilitado «Reanudar», el pasajero vuelve a superar los 3 m, «Reanudar» se retira, el contador vuelve a 0 y hace falta otro segundo continuo a 3 m o menos. Evento `robot.follow_recovery_revoked {distanceM, thresholdM, waitedMs}`.
- La pausa manual no cambia: sigue siendo independiente de la distancia.
- **Regresiones:** revocación, reinicio del contador y nuevo segundo completo; pantalla del pasajero y pausa manual intacta; la E2E integrada de facturación comprueba que el botón desaparece.

### 8.3 Duraciones en la exportación
- Cada exportación lleva `exportedAt {t_elapsed, t_real, t_wall}`, su instante de corte. Las esperas y los bloqueos abiertos en un intento abierto se miden hasta ese instante. Exportar no cierra el intento ni añade eventos.
- Cada exportación recalcula desde los eventos: una espera abierta de 5 s vale 5.000 ms y, exportada otra vez 3 s después, 8.000 ms, no 13.000. Cerrada a los 9 s vale 9.000 ms en cualquier exportación posterior.
- El CSV añade la columna `exported_at_t_elapsed_ms`.
- **Archivos antiguos:** sin `exportedAt`, un intervalo que sigue abierto al final de los eventos se informa como `null` en el resumen y `unknown` en el CSV, nunca como 0. Los intervalos cerrados se suman con normalidad. Los archivos anteriores al bloque 7 no tienen esperas ni bloqueos (`docs/DATA_DICTIONARY.md` §4.1).
- **Regresiones:** espera abierta hasta el corte sin doble cómputo; bloqueo abierto hasta el corte; archivo sin corte.

### 8.4 Prueba integrada y ensayo
- **Unitaria integrada:** facturación con seguimiento adaptativo y colisiones, vuelo ZM 2041. Recorre espera, revocación, reanudación, un bloqueo en el camino, llegada a la cola y éxito, y comprueba las condiciones en la exportación.
- **E2E integrada** (`tests/e2e/following.spec.ts`): la misma secuencia en el navegador con los controles normales a ×1, salvo el bloqueo. Descarga el JSON desde la vista del investigador y comprueba `meta.conditions = {adaptive, on}`, la configuración de facturación, `exportedAt`, los eventos de pérdida, recuperación, revocación y reanudación, y el cierre con `success_independent` sin errores.
- **Ensayo (§6):** el ensayo lee ahora cada JSON exportado y registra `meta.build.commit`, `meta.build.treeClean` y `meta.conditions`. Al terminar añade un bloque `verification` al archivo de resultados:

| Comprobación | A/B | Facturación |
|---|---|---|
| Sesiones exportadas | 8 | 8 |
| Commit en los JSON | `75cd71bf5007caa4a52995675901f000114e435b` | el mismo |
| Árbol limpio en la build | sí, en las 8 | sí, en las 8 |
| Coincide con el `HEAD` del equipo | sí | sí |
| Condiciones `adaptive` / `on` | sí, en las 8 | sí, en las 8 |

- **Comprobación previa:** el bundle servido contiene `75cd71bf…` con `treeClean: true`.
- **Incidencia del ensayo:** un primer intento en facturación falló al pedir «Mostrador A», que no existe en ese escenario. Un segundo intento con el vuelo correcto pero con la zona `CK-A` midió bien el rendimiento y verificó commit y condiciones, pero no la espera de 3 s, porque la zona del vuelo es `ZM2041`. Solo se conserva el tercero, con la zona correcta.

### 8.5 Pruebas tras las correcciones
| Comando | Resultado |
|---|---|
| `npm run typecheck` | Sin errores (incluye `tools/bench`) |
| `npm test` | **165/165** (nueva `following.review.test.ts`, 9 pruebas; el barrido de 48 casos tarda unos 10 s y tiene un límite de 60 s) |
| `npm run e2e` | **39/39** en una ejecución completa (11,8 min) |

Las capturas regeneradas por la E2E se restauraron a las versiones aprobadas; las correcciones no cambian el ciclo de las capturas c7.
