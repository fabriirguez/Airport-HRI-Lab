# Fase 1 · Bloque 4 — Integración del robot B «Compañero» (D-024, D-025)

Fecha: 2026-12-02 · Estado: **revisado por Work sobre `af1019b`: rectificación aprobada; ajuste de instrucciones entregado** (§8, §9) · Rama `fase1/b4-integrar-robot-b`, con base en `main` tras fusionar la PR #7.

## 1. Objetivos y criterios de aceptación
| Criterio (encargo de Fabricio vía Work) | Resultado | Evidencia |
|---|---|---|
| B es el robot de la misión, en una PR separada | Cumplido | B sustituye al provisional en las dos vistas; prueba E2E que lo comprueba en ambas (§3) |
| Botón frontal «Pedir ayuda» | Cumplido | Primer botón de la pantalla del robot y rótulo impreso bajo el asa del modelo (captura 1) |
| Señalización trasera del destino | Cumplido | Pantalla trasera «Sígueme» con la letra grande y estandarte con la letra, legible por delante y por detrás (captura 2) |
| Llegada del robot distinta del éxito del pasajero, con la regla de los tres segundos | Cumplido | «Mostrador A/B · Te espero aquí» al llegar el robot; «Has llegado ✓» solo tras 3 s en la zona (D-019). Pruebas unitarias y E2E (§3) |
| Mapa y rutas aprobados sin cambios | Cumplido | Plano v2 (hash `1c6707e1dba8…`) y rutas de 35,87 y 35,95 m intactos; el robot solo gira en el sitio al llegar |
| Tres capturas desde la perspectiva del pasajero | Cumplido | §2 |
| Caso en que el robot llega solo | Cumplido | E2E y capturas (§2) |
| Ensayo de dos minutos en el M2 con ambas ventanas | Cumplido con incidencia | Cinco ejecuciones válidas; una anulada porque el equipo entró en reposo (§4) |
| M-7 en la vista del investigador | **Sigue sin cumplirse** | 151 llamadas de dibujo frente a 60 (§4.2) |

## 2. Capturas para la revisión
| Archivo | Qué muestra |
|---|---|
| `docs/screenshots/b4-1-primer-contacto.png` | **Primer contacto.** El pasajero en START-1 ve el robot de frente a 2,5 m: pantalla «Hola. ¿Te acompaño?» con el botón «Pedir ayuda», asa luminosa y rótulo «PEDIR AYUDA» |
| `docs/screenshots/b4-2-seguimiento-diagonal-giro.png` | **Seguimiento en diagonal durante un giro**, ruta a B. El pasajero va 1,7 m detrás, desplazado unos 32° respecto al eje del robot, mientras este gira. Se ven la pantalla trasera «Sígueme · B» y el estandarte con la B |
| `docs/screenshots/b4-3-llegada.png` | **Llegada.** Tras los 3 s en la zona de A, el pasajero se gira hacia el robot, que le mira con «Has llegado ✓»; banda, arco y estandarte en verde. La franja «Tarea finalizada» no tapa la escena |
| `docs/screenshots/b4-robot-solo-pasajero.png` | **Robot solo.** El pasajero no se ha movido de START-1; el robot está a unos 37 m y el quiosco dice «Mostrador A · Te espero aquí» |
| `docs/screenshots/b4-robot-solo-observar.png` | **Robot solo, vista «Observar al robot» (V).** El robot espera junto a A mirando a la zona, con arco coral y estandarte con la A, sin el verde de éxito |
| `docs/screenshots/b4-robot-solo-investigador.png` | **Robot solo, vista del investigador.** Intento ABIERTO; aviso «El robot ha llegado al Mostrador A. El pasajero está a 36,5 m de su zona de espera (necesita 3,0 s dentro). El intento sigue abierto.» |

**Sobre el giro.** Las dos rutas aprobadas son rectas tras el primer paso (D-022). Mientras el pasajero le sigue, el robot solo gira en dos momentos: al salir, de cara a START-1, y en la aproximación final a su parada. Al salir hacia B, el pasajero queda al costado del robot, no detrás. Por eso la captura 2 se toma en la aproximación final a B: es el único giro con el pasajero siguiendo en diagonal por detrás. En ese momento el quiosco ya marca «Quedan 0 m».

## 3. Pruebas ejecutadas
| Comando | Resultado |
|---|---|
| `npm run typecheck` | Sin errores |
| `npm test` | **86/86**. Incluye `tests/unit/robotLook.test.ts`: secuencia de aspectos, robot solo → «Te espera», regla de 3 s (con 2,5 s en la zona el intento sigue abierto y sin aspecto de éxito; con 3,5 s se cierra con éxito y el robot pasa a «Llegada»), abandono, orientación hacia la zona a menos de 3° en A y en B, rótulo «Pedir ayuda» y colores distintos entre «Te espera» y «Llegada» |
| `npm run e2e` | **15/15** sobre la build de producción. Novedades: las capturas de §2, el caso del robot solo (intento abierto, sin «Has llegado») y una prueba que comprueba con la sonda de lectura que las dos vistas usan B. La prueba decisiva exige ahora «Mostrador A · Te espero aquí» sin «Has llegado», y el recorrido completo exige «Has llegado ✓» tras el éxito |

Las capturas del bloque 3 (`b3-*`) se restauraron tras las E2E y se conservan como registro.

## 4. Ensayo de dos minutos en el M2
Protocolo de `docs/phases/PERF_M2_DEFENSE_REHEARSAL.md`, con el guion actualizado a «Pedir ayuda»:
- Build de producción en local.
- Pasajero e investigador visibles, cada uno en su ventana.
- 1920 × 1080 a DPR 1 y nativa a DPR 2.
- Commit medido `6324d40`.

**Diferencia con el ensayo de la PR #6:** el equipo funcionaba **con batería (36–38 %)**, no conectado a la corriente.

**Incidencia.** Dos ejecuciones se interrumpieron porque el Mac entró en reposo, según su registro de energía (`pmset -g log`):
- **Primer intento.** Reposo por inactividad a las 17:24:24, durante la preparación de la primera ejecución nativa. No llegó a medir; se descartó entero y se repitió.
- **Repetición.** En la primera ejecución a 1080p, el equipo entró en reposo a los 5 s de medida (18:15:12) y despertó a las 18:47. Esa ejecución queda **anulada**: 6,1 s medidos y un pico de 467–531 ms en el momento del reposo. Está en el JSON, pero no cuenta.
- **Ejecuciones adicionales.** Las dos de 1080p se repitieron con `caffeinate`, que impide el reposo.
- **Cambio en el script.** Ahora trae al frente la ventana del pasajero antes de esperar la conexión y guarda el JSON tras cada ejecución. Lo primero lo atribuí al principio a que la ventana emergente tapaba la del pasajero; el registro de energía muestra que la causa fue el reposo. Se mantiene solo como precaución.

### 4.1 Fluidez (M-9: p95 ≤ 33 ms)
| Configuración | Ejecución | Vista | FPS medios | p95 (ms) | p99 (ms) | Máx. (ms) | Fotogramas > 33 ms |
|---|---|---|---|---|---|---|---|
| 1920 × 1080 · DPR 1 | 2 | Pasajero | 59,9 | 17,6 | 17,7 | 66,8 | 0,03 % |
| 1920 × 1080 · DPR 1 | 2 | Investigador | 59,9 | 17,6 | 17,7 | 83,3 | 0,06 % |
| 1920 × 1080 · DPR 1 | 3 (caffeinate) | Pasajero | 60 | 17,6 | 17,7 | 33,3 | 0 % |
| 1920 × 1080 · DPR 1 | 3 (caffeinate) | Investigador | 60 | 17,6 | 17,7 | 33,3 | 0 % |
| 1920 × 1080 · DPR 1 | 4 (caffeinate) | Pasajero | 60 | 17,6 | 17,7 | 32,6 | 0 % |
| 1920 × 1080 · DPR 1 | 4 (caffeinate) | Investigador | 59,9 | 17,6 | 17,7 | 34,1 | 0,04 % |
| Nativa 2880 × 1864 · DPR 2 | 1 | Pasajero | 60 | 17,6 | 17,7 | 17,8 | 0 % |
| Nativa 2880 × 1864 · DPR 2 | 1 | Investigador | 60 | 17,6 | 17,7 | 17,8 | 0 % |
| Nativa 2880 × 1864 · DPR 2 | 2 | Pasajero | 60 | 17,6 | 17,7 | 17,8 | 0 % |
| Nativa 2880 × 1864 · DPR 2 | 2 | Investigador | 60 | 17,6 | 17,7 | 17,8 | 0 % |

- **M-9 cumple** en las cinco ejecuciones válidas, en las dos vistas. El p95 fue de 17,6 ms en todas.
- **Picos:**
  - El mayor fue de 83 ms (1080p, ejecución 2), con fotogramas de más de 50 ms a los 0,3 s y a los 26,2–26,3 s. No coinciden con acciones del moderador, que fueron a los 43,7 y 87,6 s.
  - No hubo picos de 250–733 ms como en la PR #6.
  - Con cinco ejecuciones no se puede atribuir esa diferencia al robot ni a otra causa. La causa de los picos de la PR #6 sigue sin aislarse.
- **Guion completado:** cada ejecución válida cerró dos intentos con éxito (a unos 44 y 88 s) y dejó el tercero en curso, igual que en la PR #6.
- **Memoria JS del pasajero:** 37,6, 47,1, 33,9, 32,5 y 47,7 MB.

### 4.2 Llamadas de dibujo de la vista del investigador (M-7: ≤ 60)
| Vista | PR #6 (robot provisional) | Este bloque (B integrado) | Presupuesto M-7 |
|---|---|---|---|
| Investigador (isométrica de todo el sector) | 149 | **151** | 60 |
| Pasajero (primera persona) | 25–35 | 27–30 | 60 |
| Triángulos del investigador | 7 374 | 7 716 | 150 000 |

- **M-7 sigue sin cumplirse en la vista del investigador**: 151 frente a 60. B añade 2 llamadas respecto al provisional en el último fotograma medido, con el robot guiando (11 mallas frente a 9).
- Con el robot esperando o en llegada, B tiene 12 mallas, así que serían 152. Ese valor se deduce del recuento del modelo; no se midió en el ensayo.
- El exceso viene de la terminal, no del robot. La reducción (instanciar pilares, rótulos y barandillas, y fusionar geometría estática) sigue pendiente y no se aplica en este bloque.

Archivos: `bench/results/2026-12-02-defense-rehearsal-m2-robot-b.json` (incluye la ejecución anulada) y `bench/results/2026-12-02-defense-rehearsal-m2-robot-b-1080p-repeat.json`.

## 5. Cambios realizados
- `src/apps/shared/robotLook.ts` (nuevo): correspondencia pura entre la misión y el aspecto del robot (tabla en D-025).
- `src/scene/robot/concepts/conceptB.ts`:
  - Aspectos «Parado» y «Te espera».
  - Rótulo «Pedir ayuda» bajo el asa; encima del asa lo tapaba el bisel de la pantalla.
  - Pantalla frontal y trasera según el aspecto.
- `src/scene/robot/concepts/common.ts` y `conceptA.ts`: los seis aspectos de la misión; A los admite para el explorador.
- `src/scene/Actors.tsx`, `PassengerApp.tsx` y `ResearcherApp.tsx`: B en las dos vistas, con «Pedir ayuda», «Mostrador X · Te espero aquí», «Has llegado ✓» y la franja de fin de tarea no modal.
- `src/sim/robot/robotController.ts` y `src/sim/mission/mission.ts`: al llegar, el robot gira en el sitio hacia la zona de espera.
- `src/scene/RenderInfoProbe.tsx`: la sonda de lectura informa además del modelo de robot presente y su aspecto.
- Retirados `src/scene/robot/buildRobot.ts` y `src/data/robot/robot-params.json`.
- `tools/bench/defense-rehearsal.ts`: guion con «Pedir ayuda», ventana del pasajero al frente y guardado tras cada ejecución.
- Documentación:
  - `DECISIONS.md` (D-025).
  - `ROBOT_SPECIFICATION.md` §6.
  - `docs/design/ROBOT_CONCEPTS.md` (sección de integración y coste del modelo).
  - `README.md`.

## 6. Limitaciones
- Las láminas de D-024 se conservan sin regenerar: no muestran el rótulo «Pedir ayuda» ni los aspectos nuevos, que sí se ven en el explorador.
- La legibilidad de la señalización trasera solo se comprobó en capturas, con un ángulo de unos 32°. No se ha medido a qué distancia ni con qué ángulo deja de leerse.
- Ensayo con batería y una ejecución anulada por reposo. Para la defensa conviene conectar el equipo y desactivar el reposo.
- Revisión con Codex no disponible: el modelo configurado no es accesible con la cuenta de ChatGPT.

## 7. Siguiente paso propuesto
Reducir las llamadas de dibujo de la vista del investigador para cumplir M-7, y repetir el ensayo conectado a la corriente.

## 8. Corrección tras la revisión de Work: cambio de destino
**Problema reproducido.** Con el robot esperando en B o parado, al elegir A en el panel, la pantalla frontal del robot seguía diciendo «Mostrador B · Te espero aquí» o «Me he detenido». La correspondencia entre la misión y el aspecto del robot daba prioridad al estado del robot sobre el panel. La simulación ya era correcta: la ruta solo cambiaba con «Guíame» y los errores se conservaban.

**Corrección** (`src/apps/shared/robotLook.ts` y `conceptB.ts`; detalle en D-025):
- Mientras el panel elige o confirma, la pantalla frontal sigue al panel. Al confirmar muestra «¿Te acompaño a este mostrador?» con la letra elegida en grande.
- La pantalla trasera, el estandarte, la banda y el arco del suelo conservan la ruta activa hasta «Guíame».

**Casos reproducidos y pruebas de regresión:**

| Caso | Prueba unitaria | Prueba E2E (×1, controles normales) |
|---|---|---|
| Tarea A: pide B, llega a B y rectifica a A | Errores = 2 antes y después de rectificar. Ruta y estado del robot sin cambios hasta «Guíame»; después, la ruta termina en la parada de A. Se cierra con éxito y conserva los 2 errores | Panel y frontal dicen lo mismo («¿Te acompaño a este mostrador?» con A). Trasera «Mostrador B · Te espero aquí» y estandarte B. Ruta sin cambios hasta «Guíame»; después, ruta a A con los 2 errores |
| Tarea A: pide B, detiene el robot y cambia a A | Robot parado en la misma posición y con la misma ruta hasta «Guíame»; errores = 1 antes y después | Frontal confirma A; trasera «Parado» con B. «Guíame» sustituye la ruta por la de A sin añadir errores |

Las dos pruebas unitarias **fallan con la prioridad anterior** y pasan con la corrección. Se comprobó invirtiendo temporalmente el orden de la correspondencia.

**Capturas:**
- `docs/screenshots/b4-rectificacion-en-B.png`: momento de la rectificación, en el centro de la zona de B. El frontal muestra «¿Te acompaño a este mostrador?» con una A grande, igual que el panel. El estandarte sigue en B y el arco en coral hasta «Guíame».
- `docs/screenshots/b4-rectificacion-en-pausa.png`: rectificación durante la pausa, vista desde START-1. Se ven la trasera «Parado · B» y el estandarte ámbar con la B; el panel confirma A.

**Lectura de diseño (para revisión).** Durante la confirmación, el robot muestra a la vez la A en el frontal y la B en la trasera y el estandarte. Es intencionado: el frontal refleja lo que se está confirmando y el resto, la ruta vigente, que no cambia hasta «Guíame». Si Work prefiere ocultar el estandarte durante la confirmación, es un cambio de una línea.

**Pruebas tras la corrección:**

| Comando | Resultado |
|---|---|
| `npm run typecheck` | Sin errores |
| `npm test` | **88/88**: las 86 anteriores y las 2 de regresión |
| `npm run e2e` | **17/17**: las 15 anteriores y las 2 de regresión |

En la primera ejecución completa fallaron dos pruebas:
- **La que comprueba B en las dos vistas.** Comparaba con igualdad exacta y la sonda ahora informa también de las pantallas. Se pasó a comparación parcial.
- **El recorrido completo a ×1.** Falló una vez, con una duración mayor de lo habitual (1,2 min frente a unos 52 s). El error no quedó registrado y no se reprodujo en cinco ejecuciones posteriores: cuatro aisladas y una de la suite completa (17/17). Queda anotado como fallo intermitente de causa desconocida.

Las capturas regeneradas por las E2E se restauraron; solo se añaden las dos de rectificación.

**Fuera de alcance:** la optimización de llamadas de dibujo de la vista del investigador (M-7) irá en una PR separada.

## 9. Ajuste tras la revisión de Work sobre `af1019b`
- **Rectificación aprobada.** El estandarte sigue mostrando el destino activo hasta que el pasajero pulsa «Guíame», como ya hacía. Las pruebas de regresión lo comprueban.
- **Instrucciones de la pantalla frontal**, que ahora nombran el botón del panel:
  - Guiando: «Pulsa «Detener» en la pantalla».
  - En pausa: «Pulsa «Reanudar» para seguir».
- **Prueba de guiado y pausa** (E2E de rectificación durante la pausa). En cada estado lee la instrucción del frontal con la sonda, extrae el botón entre comillas y comprueba que el panel ofrece en ese momento un botón con ese nombre exacto: «Detener» al guiar y «Reanudar» en pausa. Las pruebas unitarias comprueban los mismos textos.
- **Traza del fallo intermitente.** Playwright guarda ahora la traza de cualquier fallo (`trace: 'retain-on-failure'`) y un informe JSON en `test-results/`, que está fuera del control de versiones.

**Pruebas:**

| Comando | Resultado |
|---|---|
| `npm run typecheck` | Sin errores |
| `npm test` | **88/88** |
| `npm run e2e`, dos ejecuciones completas seguidas | **17/17** y **17/17**. El recorrido completo duró 58,1 y 56,7 s |

El fallo intermitente del recorrido completo no reapareció, así que no hay traza que conservar. Desde aquel fallo, el recorrido completo ha pasado en siete ejecuciones: cuatro aisladas y tres dentro de la suite completa.
