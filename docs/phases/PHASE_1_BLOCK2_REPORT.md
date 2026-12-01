# Fase 1 · Bloque 2 — Primera misión jugable en 3D

Fecha: 2026-12-01 · Estado: **entregado para prueba de la misión** (parada acordada antes del acabado visual definitivo). Autorización: Fabricio, tras validar `f2cecfe` (D-017, cierre del bloque 1).

## 1. Qué se puede hacer
- **Pasajero** (`/`): vista en primera persona en la sección didáctica T4-P2; «Empezar» acepta la tarea; pantalla del robot propia: «Elegir mostrador» → CK-A o CK-B → «Guíame» / «Cambiar»; durante el guiado «Detener» / «Reanudar» / «Cambiar destino»; movimiento independiente por teclado; tecla V para observar al robot sin mover al pasajero.
- **Investigador** (`/?view=researcher`, otra ventana): isométrica 3D y mapa 2D con robot y pasajero por separado, ruta, estado del intento, tiempo en tarea, distancias, avisos, eventos, y «Marcar ayuda», «Marcar abandono», «Reiniciar intento», «Exportar JSON».
- Escena procedural generada desde el mismo JSON del bloque 1: islas, mostradores, obstáculos, pilares en Y, fachada acristalada, franja de seguridad, punto de información, zonas de espera; señalética legible con fuentes del sistema (funciona sin red).

## 2. Regla de éxito y prueba decisiva
El intento solo se cierra con éxito cuando **el pasajero** entra en la zona de espera del mostrador de la tarea, después de pedir guía, y permanece 3 s (D-016, D-018). Si el robot llega y el pasajero sigue en `START-1`, el robot registra `robot.arrived` con `passengerInTargetZone: false`, la pantalla pasa a «Hemos llegado» y **el intento sigue abierto**. Pruebas:
- Unitaria `mission.test.ts`: robot llega solo → `status: open`, sin `system.attempt_closed`, pasajero en el inicio; el resumen recalculado desde la exportación dice `outcome: open`.
- E2E `decisive test`: el mismo caso en la app real (Chrome), comprobando la sesión exportada.
- E2E `researcher view`: la vista del investigador muestra «El robot ha llegado; el pasajero no está en la zona. El intento sigue abierto.», con el pasajero en (21,0; 55,0).

## 3. Capturas (Playwright, build de producción, 1440×900)
| Archivo | Qué muestra |
|---|---|
| `docs/screenshots/b2-passenger-kiosk-choose.png` | **Perspectiva del pasajero** frente al robot, pantalla «¿A qué mostrador vas?» |
| `docs/screenshots/b2-passenger-guiding.png` | Perspectiva del pasajero: el robot se aleja guiando hacia CK-A |
| `docs/screenshots/b2-observe-robot.png` | Cámara de observación del robot; el pasajero no se mueve |
| `docs/screenshots/b2-researcher-robot-arrived.png` | Vista del investigador tras la llegada del robot con el intento abierto |
| `docs/screenshots/b2-passenger-robot-arrived.png` | Perspectiva del pasajero en ese momento (el robot queda tras un pilar, a unos 33 m) |
Las capturas E2E se hacen a velocidad ×8 (se ve el aviso «solo pruebas»).

## 4. Pruebas ejecutadas
| Comando | Resultado |
|---|---|
| `npm run typecheck` | sin errores (tsc 5.9, strict) |
| `npm test` | **44/44** (bloque 1: 31; misión: 13 nuevas — prueba decisiva, parada fuera de la zona, éxito independiente, sin guía no hay éxito, éxito asistido, abandono, destino erróneo corregido sin borrar el error, alcance de la pantalla, detener/reanudar, velocidad ≤ crucero, el pasajero no atraviesa islas, determinismo, metadatos y poses) |
| `npm run e2e` | **4/4**, estable en 3 ejecuciones seguidas (decisiva; observar sin mover y teclado sí mueve; vista del investigador; pantalla inutilizable de lejos) |
| `npm run build` | build estática correcta |

## 5. Incidencias resueltas durante el bloque
- Con la vista del investigador en otra pestaña, el navegador congelaba `requestAnimationFrame` en la del pasajero y la misión se detenía. Ahora un único acumulador de tiempo avanza con cada fotograma y, si la pestaña está oculta, con un temporizador de respaldo.
- Las E2E se ejecutan contra la build de producción (`vite preview`) para evitar recargas del servidor de desarrollo a mitad de prueba.
- La pantalla del robot se inclinaba hacia dentro del cuerpo troncocónico; ahora sigue la conicidad.

## 6. Limitaciones conocidas
- Sin colisión entre pasajero y robot; el robot no espera ni detecta pérdida de seguimiento (`follow_lost` es F2-1).
- La cámara de observación sigue al robot desde atrás y puede quedar tapada por islas en algunos tramos.
- El robot es el arquetipo procedural del bloque 0 con la pantalla ajustada; el acabado según S-01 queda para después de esta prueba.
- No se ha medido el rendimiento en el M2 (F1-14); las capturas son de Chrome headless con SwiftShader, sin valor de rendimiento.
- Exportación JSON disponible; el diccionario de datos completo (F1-11) y la exportación CSV quedan pendientes.
- Reglas de capas con ESLint (F1-1) pendientes.
- `CK-C` sigue sin aparecer en el selector (no está en la configuración); su prueba en el quiosco completa M-14 cuando se decida.

## 7. Eventos registrados (resumen; diccionario completo en F1-11)
`system.session_created`, `participant.task_accepted`, `participant.kiosk_destinations_opened`, `participant.destination_selected` {counterId, correct}, `participant.guide_requested`, `participant.error` {kind}, `participant.robot_stop_requested`, `participant.robot_resume_requested`, `participant.camera_changed`, `participant.entered_wait_zone`, `participant.left_wait_zone`, `robot.state_changed`, `robot.screen_changed`, `robot.guide_started` {pathLength}, `robot.arrived` {passengerInTargetZone}, `robot.no_route`, `moderator.help_given`, `moderator.abandon_marked`, `moderator.attempt_reset`, `system.attempt_closed` {outcome, timeOnTaskMs, errors, helps}. Cada evento lleva `seq`, `t_elapsed` (ms, reloj de simulación), `t_wall` y `actor`. Poses aparte, cada 200 ms.

## 8. Revisión 2 · respuesta a la auditoría de Work sobre 0bf6268 (D-019)
**1. Éxito guiado.** Antes bastaba con haber pedido guía hacia cualquier mostrador. Ahora el último destino pedido debe ser el de la tarea, y los 3 s de permanencia cuentan desde que se cumplen ambas condiciones. Pruebas unitarias nuevas:
- Tarea A, guía hacia B, el pasajero llega solo a A: se registra `participant.reached_target_unguided`, el intento sigue abierto y se conserva el error.
- A continuación vuelve junto al robot, pide A, lo sigue y llega: éxito con `errors: 1`.
- Con el pasajero ya dentro de A, el éxito llega 3 s después de pedir A, no antes.

**2. Una sola sesión.** Bloqueo de ventana de pasajero, `sessionId` por ventana, vinculación del investigador, órdenes con sesión e intento, rechazo registrado y entrega de la sesión completa al cerrar o recargar. Comprobado:
- Un segundo pasajero queda bloqueado y no emite.
- La orden «Marcar ayuda» se aplica a la sesión vinculada.
- Al recargar, la sesión es nueva, el investigador se revincula y archiva la anterior completa, y los eventos mostrados son los de la nueva.
- Una orden dirigida a un intento anterior se rechaza (prueba unitaria).

**3. Tiempo.** Cada evento lleva `t_elapsed` (simulación) y `t_real` (real). La simulación recupera el tiempo de una ventana oculta o congelada y lo registra. En la E2E, con la ventana marcada como oculta y el hilo bloqueado 12 s, la diferencia fue de 20 ms:

| Medida | Valor |
|---|---|
| Tiempo real oculto | 12 330 ms |
| Tiempo de simulación en ese intervalo | 12 350 ms |

Se registraron `system.time_gap` (sin recorte) y más de 50 poses durante el salto. Nota: Chrome headless no marca como oculta una pestaña de fondo, solo la ralentiza; la prueba fuerza el peor caso.

**4. Recorrido completo con controles normales.** E2E a ×1: «Empezar» → «Elegir mostrador» → «Mostrador A» → «Guíame», y el pasajero sigue al robot pulsando W/A/D hasta la zona de A.
- Resultado: `success_independent`.
- El JSON descargado con el botón «Exportar JSON» del investigador tiene el mismo `sessionId` y el mismo intento, contiene los eventos esperados, y su resumen recalculado coincide con `system.attempt_closed`.
- Captura: `docs/screenshots/b2-passenger-full-route-at-counter-A.png`.

**Resultados:** typecheck sin errores; `npm test` 58/58; `npm run e2e` 7/7, dos ejecuciones completas seguidas.

## 9. Revisión 3 · prueba de Work sobre 433d6d0 (D-020)
Work confirmó que la llegada del robot sin el pasajero deja el intento abierto. Pidió dos ajustes del panel del investigador:
1. **Descargar la última sesión al cerrar la ventana del pasajero.** Antes, la sesión cerrada seguía vinculada, «Exportar JSON» quedaba desactivado y «Sesiones anteriores» solo mostraba las no vinculadas. Por eso no se podía descargar sin abrir otra ventana. Ahora aparece «La ventana del pasajero se cerró…» con «Descargar la última sesión»: la completa entregada al cerrarse o, si no llegó, los eventos recibidos marcados como parciales. E2E: se cierra la ventana tras la llegada del robot. El JSON descargado es la sesión completa, con el mismo `sessionId`, el intento abierto, los eventos y las poses, y no hubo que abrir otra ventana. Captura: `docs/screenshots/b2-researcher-session-closed.png`.
2. **Aviso de intento abierto.** Se calcula a partir de la posición del pasajero, el último destino pedido y los 3 s de espera, con los cuatro casos de D-020. Las pruebas unitarias cubren los cuatro casos más la llegada del robot a un mostrador equivocado y la ausencia de aviso. En E2E:
   - Con el pasajero en el inicio, el aviso dice «El robot ha llegado al Mostrador A. El pasajero está a 32,3 m de su zona de espera (necesita 3,0 s dentro). El intento sigue abierto.»
   - En el recorrido completo con teclado, dentro de la zona aparece «Lleva x s de los 3,0 s de espera; faltan y s», y el aviso desaparece al cerrarse con éxito.

**Corrección encontrada al repetir las pruebas.** En una de cada pocas ejecuciones, `timeOnTaskRealMs` del cierre difería en 1 ms del valor recalculado desde la exportación. El cierre usaba lecturas del reloj real sin redondear y distintas de las que sellaban los eventos. Ahora las duraciones se calculan con los mismos sellos redondeados que llevan los eventos, de modo que el recálculo coincide exactamente (R4). Una prueba unitaria con un reloj real fraccionario reproduce el desfase con la lógica anterior.

**Resultados:** typecheck sin errores; `npm test` 66/66; `npm run e2e` 8/8, en tres ejecuciones completas seguidas.

## 10. Siguiente paso tras la prueba
Según lo que observéis: acabado del robot por S-01, medición en el M2 (F1-14), diccionario de datos y CSV (F1-11), `follow_lost` y estados de inspección (Fase 2).
