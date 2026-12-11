# Limitaciones y pendientes al cierre (bloque 10, 2026-12-11)

Lista única. Cada punto dice qué falta, por qué y dónde está documentado. Las referencias a bloques remiten a `docs/phases/`.

## Pendientes de personas
| Pendiente | Quién | Dónde |
|---|---|---|
| Comprobación manual con VoiceOver de los paneles y avisos (tarea, selección, confirmación, espera, recuperación, éxito; especialmente el anuncio de «Reanudar») | Fabricio, antes de la defensa | Protocolo de unos 10 minutos en `PHASE_2_BLOCK8_REPORT.md` §4.2 |

## Alcance no construido (acordado o pospuesto)
- **Funciones específicas para parejas** (C08, F2-6: campo `controller`, hoja de pareja) y **afluencia con figurantes** (F2-7): no se construyeron. El co-descubrimiento sigue siendo posible con dos personas, un controlador identificado por el moderador y registro externo de la conversación.
- **Condición de modalidad para el pensamiento en voz alta** (C07, F2-5): no existe la condición táctil/clic con voz de mando desactivada; solo pantalla (por defecto) y, en C09, petición oral con respuesta escrita. Tampoco idioma como condición.
- **Notas del moderador con marca temporal y salto a una marca** (F2-4): el moderador tiene ayuda, abandono, reinicio y exportación.
- **Patrulla y supervisión** (Fase 4): pospuestas por el maestro.
- **Instrucciones de moderador y operador como documento propio** (F5-2): el README y las vistas llevan las instrucciones, pero no hay un manual separado.

## Límites del simulador
- **Voz:** no hay audio, grabación ni reconocimiento. En C09 la voz la escucha y simula el operador; las transcripciones son suyas y las marcas de turno son manuales, no tiempos de habla.
- **Latencias de C09:** la de decisión y la de presentación se miden en reloj real desde la marca manual del fin del turno. La confirmación de presentación la da el panel HTML del pasajero; no se mide la pantalla 3D del robot ni se demuestra que el participante haya leído la respuesta.
- **Reproductor:** no vuelve a simular. Entre muestras de pose (200 ms) interpola en línea recta; la ruta planificada, el temporizador de espera de 3 s, la cámara del participante y las pulsaciones no están en el archivo y no se reconstruyen; la distancia restante se estima en línea recta. **Textos:** solo son los que vio el participante en archivos de las versiones `0.3.0-b8` y `0.4.0-b9`; con archivos anteriores (incluida la referencia `8a91a40`, que comparte plano pero tiene otra interfaz) el reproductor lo advierte y muestra los textos actuales, que no son evidencia histórica. **Archivos sin `poses[].attempt`** (anteriores al bloque 6): el intento de cada pose se reconstruye desde los reinicios; la muestra tomada en el instante de un reinicio no se usa. La configuración del archivo (escenario, facturación, guion C09) se comprueba por hash: una configuración distinta con el mismo identificador se rechaza; un archivo sin hashes (anterior al bloque 6) se carga declarando que no se ha podido verificar.
- **Reinicio y poses:** el archivo muestrea las poses cada 200 ms y no en el instante del reinicio; el reproductor coloca robot y pasajero en la salida: exacto en el instante del reinicio y solo «mantenido» hasta la primera muestra del intento nuevo, porque el participante puede haber empezado a moverse.
- **Movimiento antes de «Empezar»:** desde `0.3.0-b8` el pasajero no se mueve hasta pulsar «Empezar». En la referencia académica `8a91a40` y hasta `0.2.3-rehearsal.1` podía caminar detrás de la tarjeta, así que el intento podía empezar desde otra posición.
- **Seguimiento adaptativo y colisiones:** supuestos configurables (6 m / 2 s, 3 m / 1 s, huellas de 0,275 m y 0,25 m), no especificaciones del robot real.
- **Ensayo de rendimiento:** mide el coste de las condiciones, no el ciclo de espera; su seguidor no se queda atrás.
- **Accesibilidad:** revisión acotada a criterios declarados; no se afirma conformidad con WCAG 2.2. La tarea de orientación en 3D no es accesible sin visión.
- **Acabado visual:** procedural y estimado (D-018, D-029, D-034). La T4 se reconoce por su gramática (pilares en Y, cubierta ondulada de bambú, fachada acristalada), no por una reconstrucción medida. Las fotografías de prensa del robot de Incheon solo orientaron el acabado general; la forma del robot es propia (D-024).
- **Pantallas 3D del robot:** su información llega a lectores de pantalla solo a través del panel HTML.

## Datos
- Las sesiones de pruebas automáticas llevan `meta.automatedTest = true` y participante `PRUEBA-AUTOMATICA`: no son datos de participantes.
- Los archivos anteriores a cada bloque no registran los campos nuevos; los CSV los dan como `unknown` (documentado en `docs/DATA_DICTIONARY.md` §3).
- `meta.appVersion` es una etiqueta; el código se identifica por `meta.build.commit` y la configuración por `meta.config`.

## Entorno de pruebas
- Las baterías E2E completas han fallado por tiempo cuando el equipo estaba muy cargado o se suspendió a mitad; la causa no se ha aislado. Los resultados reportados son los de ejecuciones completas identificadas por commit; las repeticiones aisladas se anotan como tales.
- El ensayo de rendimiento exige corriente y `caffeinate`.
