# Bloque 7 — Seguimiento adaptativo y colisiones (D-031)

Fecha: 2026-12-08 · Estado: **entregado para revisión de Work** · Rama `fase2/b7-seguimiento-colisiones` desde `46b0fee` (PR #15 fusionada) · PR independiente, abierta.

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
| `npm test` | **156/156**. Nueva `tests/unit/following.test.ts` (17 pruebas): umbral continuo exacto (39 pasos sin espera y 40 con espera, a 2.000 ms) y su reinicio; espera en el sitio; sin errores ni cierre; recuperación continua y su reinicio; «Reanudar» rechazado antes de recuperar; sin reanudación automática; tiempo en tarea sin descuento y resumen; pausa manual con el pasajero lejos y luego cerca; reinicio de temporizadores por destino nuevo y por reinicio; guiado fijo M-12; hashes de los cuatro pares de condiciones; bloqueo y liberación; sin solapamiento; pasajero nunca empujado; solapamiento previo; pausa manual sobre bloqueo; colisiones desactivadas como antes. La cobertura del diccionario incluye los cinco eventos nuevos |
| `npm run e2e` | **38/38** en una ejecución completa (10,0 min). Nuevas en `tests/e2e/following.spec.ts`: el ciclo completo con capturas, la colisión con los controles normales y el guiado fijo por defecto. La prueba decisiva M-12 («el robot llega solo y el intento sigue abierto») pasa en la condición fija |

## 6. Ensayo de dos minutos en el M2
**Protocolo:** el de siempre, con las dos condiciones nuevas activadas.
- Escenario A/B, con `BENCH_QUERY='&following=adaptive&collisions=on'`.
- Pasajero e investigador visibles, cada uno en su ventana.
- 1920 × 1080 / DPR 1 y nativa / DPR 2, dos ejecuciones de cada una.
- Equipo conectado a la corriente, con `caffeinate`.
- El JSON registra el commit `46b0fee` porque se midió con el árbol de trabajo de esta PR antes de confirmar.

| Configuración | Ejecución | Pasajero: FPS · p95 · máx. | Investigador: FPS · p95 · máx. | Llamadas (pasajero / investigador) |
|---|---|---|---|---|
| 1920 × 1080 · DPR 1 | 1 | 59,6 · 17,7 ms · 200 ms | 59,5 · 17,7 ms · 200 ms | 28 / 29 |
| 1920 × 1080 · DPR 1 | 2 | 60 · 17,6 ms · 34 ms | 60 · 17,6 ms · 68 ms | 28 / 29 |
| Nativa · DPR 2 | 1 | 59,2 · 17,7 ms · 417 ms | 59 · 17,6 ms · 284 ms | 28 / 29 |
| Nativa · DPR 2 | 2 | 60 · 17,6 ms · 23 ms | 59,9 · 17,7 ms · 34 ms | 28 / 29 |

- **M-9 se cumple** (p95 17,6–17,7 ms en las ocho medidas) y **M-7 también** (28 / 29 llamadas frente a 60).
- **Picos aislados** de hasta 417 ms, que no mueven el p95; causa sin aislar, como en ensayos anteriores.
- **Guion:** cada ejecución cerró dos intentos con éxito, a unos 44 y 88 s, igual que en los ensayos previos.
- **Espera de 3 s:** el investigador la mostró en los 8 intentos, entre 22 y 107 ms tras la entrada en la zona, y las exportaciones llevan `0.2.3-rehearsal.1`.
- **Memoria JS del pasajero:** 30,1, 55,8, 41,4 y 49,2 MB.
- **Límite:** el ensayo pasa las condiciones por URL y registra esa consulta (`machine.query`), pero no comprueba en cada JSON exportado que `meta.conditions` dijera `adaptive`/`on`. La correspondencia entre URL y condiciones la comprueba la E2E (§4).

Archivo: `bench/results/2026-12-08-defense-rehearsal-m2-b7.json`.

## 7. Límites
- **Seguidor del ensayo:** el guion del ensayo sigue al robot a unos 1,8 m, así que no provoca esperas ni bloqueos. El ensayo mide el coste de las condiciones activadas, no el ciclo de espera. El ciclo se comprueba en la E2E (§4).
- **Bloqueo:** se decide con el siguiente desplazamiento del robot, no con su ruta completa. El robot no rodea al pasajero ni replanifica: espera a que el pasajero se aparte.
- **Velocidad de marcha:** el pasajero camina a 1,4 m/s y el robot a 1,0 m/s, supuestos de D-018 y D-005. Un pasajero que se queda atrás puede alcanzarlo en pocos segundos.
