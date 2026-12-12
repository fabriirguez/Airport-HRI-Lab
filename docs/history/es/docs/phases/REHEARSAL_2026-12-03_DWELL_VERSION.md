# Ensayo con ambas ventanas visibles · espera de 3 s en el investigador y versión exportada

Fecha: 2026-12-03 · Estado: **entregado para revisión de Work** · Rama `fase1/ensayo-registro-espera` · Base `main` en `d64ec9b` (PR #10 fusionada).

## 1. Qué se comprobó
Encargo de Work tras la PR #10: en el siguiente ensayo con las dos ventanas visibles, comprobar que **el investigador ve la espera de 3 segundos** y que **el JSON de esa misma sesión contiene `0.2.3-rehearsal.1`**. Y, si el retraso de la vista del investigador reaparece, registrar **cuándo entra el pasajero en la zona, cuándo recibe el panel esa actualización y cuándo la muestra**, para localizarlo sin atribuirlo de antemano a la carga del Mac.

## 2. Registro de tiempos (instrumentación nueva, de solo lectura)
Para poder registrar esos tres momentos, este PR añade:
- **`sentAt` en cada snapshot** que la ventana del pasajero publica por el canal local: su `Date.now()` al enviarlo.
- **`src/apps/shared/researcherTiming.ts`**, en la ventana del investigador. Guarda, con `Date.now()` de esa ventana:
  - **Recepción de cada snapshot:** hora, `sentAt`, tiempo de simulación, intento, estado del robot y zona del pasajero.
  - **Recepción de los eventos de zona** (`participant.entered_wait_zone`, `left_wait_zone`, `robot.arrived`, `system.attempt_closed`, `moderator.attempt_reset`), con su `t_wall`.
  - **Cambio del aviso de llegada en el DOM** (efecto de maquetación, antes de pintar): hora, tipo de aviso, intento.
  - Se lee con `window.__hriResearcherTiming()`, igual que la sonda de render. Buffers acotados a 2 000 entradas.
- **El guion del ensayo** (`tools/bench/defense-rehearsal.ts`) añade por intento un registro `dwellChecks`:
  - Entrada del pasajero en la zona: `t_wall` del evento `participant.entered_wait_zone` del JSON exportado de esa sesión.
  - Recepción en el panel: primer snapshot recibido con el pasajero en la zona (`sentAt` y hora de recepción) y recepción del evento de zona.
  - Muestra en el panel: primer aviso «dwelling» en el DOM.
  - Observación independiente del guion: muestreo del aviso del panel en cada paso mientras el pasajero está en la zona.
  - `meta.appVersion` y `schema` del JSON descargado desde «Exportar JSON».

Las dos ventanas comparten el reloj del sistema, así que las horas son comparables. El guion no toca la simulación.

## 3. Condiciones
- MacBook Air M2, Chrome con GPU real, build de producción local.
- Pasajero e investigador visibles, cada uno en su ventana.
- 1920 × 1080 a DPR 1 y nativa a DPR 2; dos ejecuciones de cada una; 120 s a ×1.
- `caffeinate` activo (sin reposo). **Equipo con batería (55 %)**, no conectado a la corriente.
- Código medido: `d64ec9b` más la instrumentación de este PR, commit `aa6f246` (la simulación y la escena no cambian; el JSON del ensayo registra `d64ec9b` porque se midió antes de confirmar).

## 4. Resultado: espera de 3 s vista por el investigador
Ocho intentos cerrados con éxito, dos por ejecución. En **los ocho**, el panel del investigador mostró el aviso de espera, y el guion lo vio de forma independiente en todos.

| Configuración · ejecución | Intento | Entrada en zona → snapshot recibido | → evento recibido | → aviso mostrado | Recibido → mostrado | Muestras del guion con aviso |
|---|---|---|---|---|---|---|
| 1920 × 1080 · 1 | 1 | 1 ms | 101 ms | 3 ms | 2 ms | sí (26) |
| 1920 × 1080 · 1 | 2 | 67 ms | 101 ms | 69 ms | 2 ms | sí (26) |
| 1920 × 1080 · 2 | 1 | 18 ms | 101 ms | 20 ms | 2 ms | sí (25) |
| 1920 × 1080 · 2 | 2 | 84 ms | 107 ms | 87 ms | 3 ms | sí (25) |
| Nativa · 1 | 1 | 103 ms | 107 ms | 107 ms | 4 ms | sí (26) |
| Nativa · 1 | 2 | 2 ms | 103 ms | 3 ms | 1 ms | sí (25) |
| Nativa · 2 | 1 | 36 ms | 102 ms | 37 ms | 1 ms | sí (26) |
| Nativa · 2 | 2 | 51 ms | 102 ms | 53 ms | 2 ms | sí (15) |

Lectura:
- **Entrada → snapshot recibido: 1 a 103 ms.** El pasajero publica un snapshot cada 100 ms como máximo, así que ese retardo depende de en qué punto del ciclo de publicación entra en la zona. Está dentro de lo esperado.
- **Entrada → evento recibido: 101 a 107 ms.** Los eventos se agrupan y se envían 100 ms después del primero pendiente. También esperado.
- **Snapshot recibido → aviso mostrado: 1 a 4 ms.** El panel muestra el aviso en cuanto recibe el snapshot.
- **El retraso de la primera ejecución E2E no reapareció.** Aquella vez el tiempo de simulación del panel avanzó 0,15 s en 4 s de reloj; aquí, en el peor intento, el aviso se mostró 107 ms después de entrar en la zona. Con este registro, si reaparece, se verá en cuál de los tres tramos se acumula: publicación, canal o panel.

## 5. Resultado: versión en el JSON de la misma sesión
En los ocho JSON descargados desde el panel durante el ensayo:
- `meta.appVersion` = **`0.2.3-rehearsal.1`**.
- `schema` = `airport-hri-lab/session@0.1`.
- `meta.sessionId` coincide con la sesión vinculada en el panel (una sesión por ejecución: `S-67285f5a`, `S-eb76efe0`, `S-cfc005c9` y la cuarta).

## 6. Fluidez y llamadas de dibujo en este ensayo
| Configuración | Ejecución | Vista | FPS medios | p95 | Máx. |
|---|---|---|---|---|---|
| 1920 × 1080 · DPR 1 | 1 | Pasajero / Investigador | 59,7 / 59,7 | 17,6 ms / 17,6 ms | 333 ms / 317 ms |
| 1920 × 1080 · DPR 1 | 2 | Pasajero / Investigador | 60 / 59,9 | 17,6 ms / 17,6 ms | 50 ms / 67 ms |
| Nativa · DPR 2 | 1 | Pasajero / Investigador | 60 / 60 | 17,6 ms / 17,6 ms | 33 ms / 33 ms |
| Nativa · DPR 2 | 2 | Pasajero / Investigador | 59,6 / 59,5 | 17,6 ms / 17,6 ms | 134 ms / 134 ms |

- M-9 se mantiene (p95 ≤ 33 ms) y la vista del investigador sigue en **28 llamadas de dibujo** (M-7).
- Picos aislados de hasta 333 ms en una ejecución, sin efecto en el p95. Causa sin aislar, como en los ensayos anteriores.

## 7. Trazas de la primera ejecución E2E (conservadas)
`.local/e2e-traces/2026-12-03-run1/`, fuera del control de versiones: trazas de Playwright de los dos fallos (recorrido completo y escena del pasajero), el informe JSON y la salida completa. Se abren con `npx playwright show-trace <trace.zip>`.

## 8. Pruebas
| Comando | Resultado |
|---|---|
| `npm run typecheck` | Sin errores |
| `npm test` | **96/96**, con 2 pruebas del registro de tiempos |
| `npm run e2e` | **20/20** (§9) |

## 9. Ejecución E2E completa tras la instrumentación
`npm run e2e`: **20/20** en 6,0 min, con la media de carga del sistema entre 6 y 11 durante la ejecución. El fallo intermitente del recorrido completo no reapareció; no hay trazas nuevas que guardar.

## 10. Archivos
- `bench/results/2026-12-03-defense-rehearsal-m2-dwell-version.json`: cuatro ejecuciones con `dwellChecks` por intento.
- `tools/bench/summarize.ts`: tabla de espera y versión.
