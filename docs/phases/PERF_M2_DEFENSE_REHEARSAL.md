# Ensayo de defensa en el MacBook Air M2 (M-9 / F1-14)

Fecha: 2026-12-02 · Commit medido: `b4a65fc` (`main` tras la PR #5) más una sonda de solo lectura (`RenderInfoProbe`) · Estado: **revisado por Work** sobre `c941946`: M-9 cumple el umbral de fluidez; M-7 se supera en la vista del investigador (149 llamadas de dibujo frente a 60); la causa de los picos sigue sin aislarse.

## 1. Protocolo
- **Equipo:** MacBook Air M2 (8 GB), pantalla 2880 × 1864 Retina, macOS 26.5, Google Chrome 158 con ventana visible y **GPU real** (ANGLE con Metal, Apple M2). Conectado a la corriente con la batería al 3–4 % y cargando.
- **Build de producción** servida en local (`vite preview`), sin red.
- **Vistas abiertas a la vez, cada una en su ventana:**
  - Pasajero, con la configuración medida.
  - Investigador (1000 × 760 CSS px, con la misma DPR), como ventana emergente propia.
  - Ambas visibles (`visibilityState: visible`).
- **Configuraciones:**
  - **1920 × 1080 a DPR 1**: búfer del pasajero de 1920 × 1080 px.
  - **Nativa a DPR 2**: 1440 × 932 CSS px, búfer de 2880 × 1864 px, la resolución del panel.
- **Guion fijo de 120 s a ×1:** «Empezar» → «Elegir mostrador» → «Mostrador A» → «Guíame». El pasajero sigue al robot con teclado normal hasta la zona de A. En el investigador, «Exportar JSON» (descarga real) y «Reiniciar intento»; se repite hasta agotar los 2 minutos. Cada ejecución cerró dos intentos con éxito (a unos 44 y 88 s) y dejó el tercero en curso.
- **Medida:** intervalos entre `requestAnimationFrame` en las dos ventanas durante los 120 s, tras 3 s de calentamiento.
  - FPS medios = fotogramas / duración.
  - p95 = percentil 95 del intervalo entre fotogramas.
  - Umbral de M-9: p95 ≤ 33 ms; objetivo, 60 FPS.
- **Script reproducible:** `npm run build && npx vite preview --port 4173`, y después `node --no-warnings tools/bench/defense-rehearsal.ts http://127.0.0.1:4173 2`.

## 2. Resultados (4 ejecuciones del ensayo principal)
Equipo: MacBook Air · Apple M2 · 8 GB · pantalla 2880 x 1864 Retina · macOS 26.5 · Google Chrome 158.0.8127.91 · Now drawing from 'AC Power' -InternalBattery-0 (id=22675555) 4%; charging; 4:58 remaining present: true · commit b4a65fc · 2026-12-02T09:25:53.116Z

| Configuración | Ejecución | Vista | FPS medios | p95 (ms) | p50 (ms) | p99 (ms) | Máx. (ms) | Fotogramas > 33 ms | Duración medida (s) |
|---|---|---|---|---|---|---|---|---|---|
| 1920x1080 @ DPR 1 | 1 | Pasajero | 58,2 | 17,6 | 16,7 | 17,7 | 399,4 | 0,49 % | 120,1 |
| 1920x1080 @ DPR 1 | 1 | Investigador | 57,7 | 17,6 | 16,7 | 31,1 | 416,1 | 0,71 % | 120,2 |
| 1920x1080 @ DPR 1 | 2 | Pasajero | 55,3 | 17,6 | 16,7 | 50,2 | 466,5 | 2,31 % | 120 |
| 1920x1080 @ DPR 1 | 2 | Investigador | 53,4 | 32,9 | 16,7 | 66,7 | 732,7 | 3,73 % | 120,2 |
| nativa 1440x932 @ DPR 2 (2880x1864 px) | 1 | Pasajero | 59 | 17,6 | 16,7 | 33,1 | 249,8 | 0,66 % | 120,2 |
| nativa 1440x932 @ DPR 2 (2880x1864 px) | 1 | Investigador | 59 | 17,6 | 16,7 | 32,8 | 249,7 | 0,65 % | 120,1 |
| nativa 1440x932 @ DPR 2 (2880x1864 px) | 2 | Pasajero | 60 | 17,6 | 16,7 | 17,7 | 17,8 | 0 % | 120,1 |
| nativa 1440x932 @ DPR 2 (2880x1864 px) | 2 | Investigador | 60 | 17,6 | 16,7 | 17,7 | 17,8 | 0 % | 120,1 |

| Configuración | Búfer del pasajero | Llamadas de dibujo (pasajero / investigador) | Triángulos (pasajero / investigador) | Guion |
|---|---|---|---|---|
| 1920x1080 @ DPR 1 · 1 | 1920 × 1080 | 25 / 149 | 4954 / 7374 | attempt 1: closed at 43.5 s; attempt 2: closed at 87.7 s; attempt 3: timeout at 120.1 s |
| 1920x1080 @ DPR 1 · 2 | 1920 × 1080 | 35 / 149 | 5246 / 7374 | attempt 1: closed at 47.1 s; attempt 2: closed at 91.4 s; attempt 3: timeout at 120.0 s |
| nativa 1440x932 @ DPR 2 (2880x1864 px) · 1 | 2880 × 1864 | 27 / 149 | 4978 / 7374 | attempt 1: closed at 48.2 s; attempt 2: closed at 92.1 s; attempt 3: timeout at 120.0 s |
| nativa 1440x932 @ DPR 2 (2880x1864 px) · 2 | 2880 × 1864 | 25 / 149 | 4954 / 7374 | attempt 1: closed at 43.7 s; attempt 2: closed at 87.7 s; attempt 3: timeout at 120.1 s |

GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)


## 3. Ejecución de contraste: picos frente a acciones del moderador
En el ensayo principal, tres de las cuatro ejecuciones tuvieron picos aislados de 250 a 733 ms. Se repitió una ejecución a 1920 × 1080 / DPR 1 registrando la hora de cada acción y de cada fotograma de más de 50 ms:

Equipo: MacBook Air · Apple M2 · 8 GB · pantalla 2880 x 1864 Retina · macOS 26.5 · Google Chrome 158.0.8127.91 · Now drawing from 'AC Power' -InternalBattery-0 (id=22675555) 8%; charging; 5:11 remaining present: true · commit b4a65fc · 2026-12-02T09:35:43.023Z

| Configuración | Ejecución | Vista | FPS medios | p95 (ms) | p50 (ms) | p99 (ms) | Máx. (ms) | Fotogramas > 33 ms | Duración medida (s) |
|---|---|---|---|---|---|---|---|---|---|
| 1920x1080 @ DPR 1 | 1 | Pasajero | 60 | 17,6 | 16,7 | 17,7 | 17,8 | 0 % | 120,1 |
| 1920x1080 @ DPR 1 | 1 | Investigador | 60 | 17,6 | 16,7 | 17,7 | 17,8 | 0 % | 120,1 |

| Configuración | Búfer del pasajero | Llamadas de dibujo (pasajero / investigador) | Triángulos (pasajero / investigador) | Guion |
|---|---|---|---|---|
| 1920x1080 @ DPR 1 · 1 | 1920 × 1080 | 25 / 149 | 4954 / 7374 | attempt 1: closed at 44.0 s; export click at 44.0 s; download done at 44.1 s; reset click at 44.3 s; attempt 2: closed at 87.8 s; export click at 87.8 s; download done at 87.9 s; reset click at 88.3 s; attempt 3: timeout at 120.1 s |

GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)


Acciones: exportar a los 44,0 y 87,8 s, reiniciar a los 44,3 y 88,3 s. **Ningún fotograma pasó de 17,8 ms**, ni en el pasajero ni en el investigador.

**La causa de los picos sigue sin aislarse.** Esta ejecución no los reprodujo, pero una sola ejecución limpia no basta para descartar ninguna causa, tampoco las acciones del moderador (exportar y reiniciar), que también ocurrieron en las ejecuciones con picos. Las ejecuciones principales no registraron la hora de los picos, así que no se pueden relacionar a posteriori con acciones ni con eventos del sistema. Son posibles explicaciones, no comprobadas: procesos en segundo plano, recolección de memoria, la carga de la batería y las propias acciones del moderador. Aislarla requeriría varias ejecuciones con el registro de horas activado.

## 4. Lectura
- **M-9 cumple el umbral de fluidez del ensayo (p95 ≤ 33 ms) en las 5 ejecuciones.** El p95 del pasajero fue de 17,6 ms en todas. El del investigador, de 17,6 ms en cuatro y de 32,9 ms en una (1080p, ejecución 2, la de más picos).
- **M-7 no se cumple en la vista del investigador.** Alcanza **149 llamadas de dibujo frente al presupuesto de 60** de M-7. La vista del pasajero (25–35) sí está dentro. Los triángulos (≤ 7 374) están muy por debajo de los 150 000 de M-7.
- **FPS medios:**

| Vista | Mínimo | Máximo |
|---|---|---|
| Pasajero | 55,3 | 60 |
| Investigador | 53,4 | 60 |

  Las caídas por debajo de 60 coinciden con las ejecuciones con picos: entre el 0,5 % y el 3,7 % de fotogramas por encima de 33 ms.
- **La resolución no fue el factor limitante.** La configuración nativa (2,6 veces más píxeles) dio resultados iguales o mejores que 1080p. Con esta escena, la GPU no está saturada por relleno de píxeles.
- **Coste actual de la escena** (último fotograma de cada ejecución):

| Vista | Llamadas de dibujo | Triángulos |
|---|---|---|
| Pasajero (primera persona, con recorte por campo de visión) | 25–35 | 4 954–5 246 |
| Investigador (isométrica de todo el sector) | 149 | 7 374 |

  Memoria JS del pasajero: 35,1, 47,9, 48,3, 33,7, 52,2 MB.
- **Límite de esta medición.** `requestAnimationFrame` va sincronizado con los 60 Hz de la pantalla, así que un intervalo de 16,7 ms no dice cuánto margen queda por debajo. El margen exacto para añadir detalle no se puede deducir de estos datos; hace falta una prueba de carga (§5).

## 5. Implicaciones para decidir el detalle (propuesta, sin aplicar)
- La escena actual es ligera: decenas de llamadas de dibujo y unos 5 000–7 000 triángulos, y en el M2 se mantiene a 60 FPS en ambas resoluciones con las dos vistas abiertas.
- Para fijar un presupuesto cuantitativo, propongo una **prueba de carga** con este mismo script: multiplicar de forma controlada la geometría y los materiales hasta que el p95 supere 33 ms. Así se obtiene el punto de ruptura en llamadas de dibujo y triángulos.
- Mientras tanto, cada aumento de detalle (robot según S-01, mobiliario, cubierta) debe pasar este mismo ensayo con las dos resoluciones antes de fusionarse.
- Para la defensa conviene cerrar aplicaciones en segundo plano y no ensayar con la batería casi vacía. Es una precaución razonable, no una causa demostrada de los picos (§3).
- La vista del investigador necesita reducir llamadas de dibujo para cumplir M-7, por ejemplo instanciando pilares, rótulos y barandillas y fusionando geometría estática. Es trabajo pendiente, no aplicado.

## 6. Archivos
- `bench/results/2026-12-02-defense-rehearsal-m2.json`: 4 ejecuciones, con entorno, guion y estadísticas por vista.
- `bench/results/2026-12-02-defense-rehearsal-m2-spikes.json`: ejecución de contraste, con horas de acciones y fotogramas lentos.
- `tools/bench/defense-rehearsal.ts` (medición) y `tools/bench/summarize.ts` (tablas).
- `src/scene/RenderInfoProbe.tsx`: sonda de solo lectura (llamadas, triángulos, tamaño del búfer).
