# Notas de la fase D para Claude Desktop: discrepancias que pueden afectar a la memoria

**Fecha:** 12 de diciembre de 2026. **Revisada en D6** el mismo día, tras una revisión independiente de la fase D. Se corrigieron tres puntos de esta nota:
- la deceleración (§2);
- la cronología de las vistas (§1);
- el doble sentido de «vertical» (§2 y §6).

**Quién y para qué.** Lo ha preparado Claude Code durante la fase D de la documentación de ingeniería. Complementa a [RESUMEN_PARA_CLAUDE_DESKTOP.md](RESUMEN_PARA_CLAUDE_DESKTOP.md) (cierre del bloque 10) y no lo sustituye.

**Alcance:**
- **No modifica la memoria académica** ni ningún texto académico.
- Claude Code no ha leído la memoria. Por eso cada punto se formula en condicional: *si* la memoria dice X, el código de la versión final dice Y.
- Todo lo que afirma esta nota se ha comprobado en el código de `7976663` (etiqueta `final-2026-12-11`) o con Git.
- Las decisiones de redacción corresponden al equipo académico y a Work.

## 1. Versión de las capturas y vistas disponibles

| Versión | Vistas que existen | Robot |
|---|---|---|
| `8a91a40` (referencia académica) | pasajero y investigador | robot provisional |
| `7976663` (versión final) | pasajero, investigador, operador C09, reproducción C10, inspección C01 y propuestas de robot | B «Compañero» (D-024, D-025) |

Se comprueba con `git show 8a91a40:src/main.tsx` y con [ARCHITECTURE.md §14](../ARCHITECTURE.md#14-correspondencia-de-los-casos-c01c10).

- **Si la memoria muestra** el modo de inspección (C01), la vista del operador (C09) o el reproductor (C10), esas capturas **no pueden ser de `8a91a40`**. Esas vistas se añadieron en los bloques 8, 9 y 10 (`c3346df`, `58df637`, `16f146e`) y están en la versión final `7976663`. *Antes decía «solo pueden ser de `7976663`», lo que no era exacto: existen desde esos bloques, anteriores a la versión final.*
- **Si la memoria describe el robot** junto a capturas de `8a91a40`, el robot que aparece es el provisional, no «Compañero».
- **Facturación.** La nota [T4-OBS-3](../technical/t4/T4-OBS-3_NOTA.md) sigue vigente para cualquier captura de facturación: es de `7976663` y los rótulos elevados de bloque no tienen texto.

## 2. Parámetros del robot: especificación inicial frente a implementación

`ROBOT_SPECIFICATION.md` §5 separa ahora:
- la especificación inicial de la Fase 0 (§5.1, conservada sin cambios);
- la implementación efectiva (§5.2);
- las limitaciones (§5.3).

Si la memoria toma valores de la especificación inicial, estos no coinciden con el código:

| Si la memoria dice… | Valor efectivo en `7976663` |
|---|---|
| envolvente de 0,55 × 1,40 × 0,55 m | robot B: 480 × 450 × 1950 mm (ancho × fondo × alto) |
| velocidad configurable entre 0,5 y 1,5 m/s | 1,0 m/s, sin control para cambiarla |
| aceleración y deceleración de 0,5 m/s² | **es correcto para la llegada**: el robot frena a 0,5 m/s². El valor de 1,0 m/s² es solo un tope, que se alcanza al detenerse con «Detener», al esperar al pasajero o en un giro cerrado. *Esta fila decía antes «frena a 1,0 m/s²», lo que era incorrecto* |
| huella de 0,35 m | radio de 0,275 m + 0,15 m de holgura |
| distancia social de 1,2 m | no está implementada |
| pantalla vertical, **en el sentido de formato retrato** (más alta que ancha) | pantalla frontal **apaisada** (más ancha que alta), de 280 × 200 mm, a 1,03 m; lo que se pulsa es el panel HTML. *Si la memoria dice «vertical» en el sentido de «sin inclinar», eso sí es correcto: ver §6* |
| estados approach, patrol, return, error | estados idle, interact, guide, paused, arrived, waiting_passenger, blocked |
| modo patrulla | no está implementado |
| idiomas ES y EN | la interfaz solo está en español |
| parámetros ajustables desde la vista del investigador | las condiciones se eligen en la URL; los parámetros se exportan en `params` |

Todos son **supuestos de simulación**, no datos del robot de Incheon.

## 3. Lo que el simulador no tiene

No tiene:
- sensores, ni físicos ni simulados;
- reconocimiento automático de voz ni modelos de lenguaje;
- física, ruedas ni motores;
- replanificación de rutas, otros agentes ni multitud.

La percepción del robot es un oráculo de distancias exactas en el plano. La lista completa está en [ARCHITECTURE.md §15](../ARCHITECTURE.md#15-lo-que-no-existe-en-el-código).

## 4. Datos y relojes

- **Actores de los eventos:** `participant`, `robot`, `moderator`, `operator` y `system`.
  - No existe el espacio `sim.*` que citan algunos documentos de la Fase 0.
  - Las poses van en `poses[]`, con `origin = sim` en el CSV.
  - La pérdida de seguimiento es el evento `robot.follow_lost`.
- **Relojes:** `t_elapsed` es el reloj de la **simulación**; el reloj real monotónico es `t_real`. Si la memoria llama «monotónico» a `t_elapsed`, conviene corregirlo. El ROADMAP lo decía y ahora lleva una nota.
- **Condición (`meta.condition`):** vale `screen-only` en la misión por pantalla y `wizard-oral-request-written-response` en C09.

## 5. C09 «Mago de Oz»

- **Categorías de clasificación:** el guion `c09-v2` tiene **cinco**: `clear_A`, `clear_B`, `ambiguous`, `out_of_catalogue` y `off_task`. D-033 dice «cuatro categorías»; la errata se ha propuesto a Work y no se ha corregido en `DECISIONS.md`.
- **Marcas de turno:** las pone el operador a mano. Las latencias no son tiempos de habla.

## 6. Observaciones del modelo visual (sin corregir)

Si la memoria describe el arco de llegada «delante» del robot o el panel frontal «inclinado», los defectos medidos están en [docs/technical/robot/OBSERVATIONS.md](../technical/robot/OBSERVATIONS.md):
- el arco queda **detrás** del robot (OBS-2);
- el panel está **vertical en el sentido de sin inclinar**, con rotación 0, aunque el comentario del código dice «slightly tilted» (OBS-3). Su formato es apaisado (§2);
- hay un hueco de 24 a 33 mm entre el mástil y la carcasa (OBS-1).

## 7. Pendiente de Work (no aplicado)

- **R9** (controles del moderador separados): `TRACEABILITY.md` lo da por implementado, pero su criterio F2-4 figura como «Parcial» en el ROADMAP porque faltan las notas con marca temporal y el salto a una marca. Se propone revisar su estado.
- **Estados en `DECISIONS.md`:** D-001 a D-012 siguen como «propuesta», y D-015 figura «abierta» en `DECISIONS.md` y «aplicada» en `assets/MANIFEST.md`.

El detalle de estos puntos está en el informe de la fase D (`docs/phases/DOCS_PHASE_D_REPORT.md`).
