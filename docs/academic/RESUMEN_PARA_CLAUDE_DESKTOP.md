# Airport HRI Lab: resumen de la versión final para Claude Desktop

Fecha: 11 de diciembre de 2026. Lo ha preparado Claude Code, que desarrolla el simulador. Es el traspaso al equipo de investigación académica (Claude Desktop) al cierre del bloque 10. Todo lo que afirma está en el repositorio; nada se refiere al robot real de Incheon salvo lo que registra `SOURCE_REGISTER.md`.

## 1. Qué es y qué no es
- Simulador web 3D (React, TypeScript, Three.js) de un pasajero que pide a un robot de servicio que le acompañe a un mostrador de facturación, en una sección didáctica de la T4 de Madrid-Barajas (escenario hipotético). Instrumento académico para las técnicas de usabilidad de la memoria, no un videojuego ni una demo.
- El robot es un **diseño propio** («Compañero», D-024, D-025). El robot de Incheon de 2026 es el referente funcional; no se reproduce su forma ni se le pone nombre comercial.
- Sin red, sin servidores, sin reconocimiento de voz ni modelos de lenguaje. La voz, cuando existe (C09), la simula un operador humano y así se declara.

## 2. Versiones
| Commit | Qué es | `appVersion` |
|---|---|---|
| `8a91a40` (2026-12-02) | **Referencia académica**: plano v2, misión A/B con guiado fijo, robot provisional | `0.2.2-b2` |
| `322beee` / `9a9b1ec` | Ensayo de la defensa del 2026-12-03 | `0.2.3-rehearsal.1` / `0.2.2-b2` |
| Versión final (bloque 10) | Todo lo descrito aquí | `0.4.0-b9` |

La etiqueta `appVersion` es legible pero **no identifica el código**: cada sesión exportada lleva el commit exacto del build (`meta.build.commit`), si el árbol estaba limpio y los hashes de su configuración (`meta.config`). Para citar una versión en la memoria, cite el commit.

## 3. Funciones disponibles (versión final)
| Función | Cómo se abre | Caso / requisito |
|---|---|---|
| Misión A/B (defensa): el pasajero pide el mostrador A o B y sigue al robot; éxito por destino correcto pedido y 3 s en su zona (D-019) | `/` | C02, C06; R1, R3–R5 |
| Facturación realista: tarjeta de embarque ficticia, panel de vuelos, islas numeradas, el robot guía a la cola del bloque del vuelo (D-028) | `/?scenario=facturacion` | C06 |
| Vista del investigador: estado, posiciones, eventos, ayuda, abandono, reinicio, exportación JSON y CSV | `/?view=researcher` en otra ventana | R3–R5, R9 |
| Condiciones opcionales: seguimiento adaptativo (el robot espera si el pasajero se queda atrás) y colisiones (D-031) | `&following=adaptive`, `&collisions=on` | R2, R14 |
| Identidad de compilación y configuración en cada exportación; diccionario de datos (D-030) | automático | R7, R5 |
| Recorrido completo por teclado, atajos desactivables, revisión de accesibilidad acotada (D-032) | automático; `&shortcuts=off` | C03 |
| Catálogo de 32 estados y modo de inspección (D-032) | `/?view=inspect`, `&state=ST-07` | C01, R10 |
| Mago de Oz (C09): vista de operador en otra ventana, guion cerrado, interacción mixta (petición oral, respuesta escrita), registro separado del operador (D-033) | `/?mode=wizard` + `/?view=operator` | C09; R6, R12 |
| Reproductor de sesiones: carga un JSON exportado, reproduce, pausa, salta a un instante; fidelidad declarada por dato (D-034) | `/?view=replay` | C10; R8 |
| Ensayo de rendimiento de dos minutos y pruebas sin red | `tools/bench/defense-rehearsal.ts`, `tests/e2e/offline.spec.ts` | F1-14, R11, R15 |

## 4. Cambios respecto a `8a91a40`
1. **Robot B «Compañero»** integrado en la misión, con tres pantallas (frontal, trasera y bandera) y aspectos por estado (bloque 4).
2. **Facturación realista**, agrupación estática de la escena para el presupuesto de dibujo y piloto visual de la T4 (bloque 5).
3. **Identidad de compilación y de configuración**, CSV y diccionario de datos; poses con su intento (bloque 6).
4. **Seguimiento adaptativo y colisiones** como condiciones opcionales; por defecto, guiado fijo y sin colisiones, como en la referencia (bloque 7).
5. **Teclado y accesibilidad**: foco gestionado, diálogo modal inicial, atajos desactivables, contraste corregido; catálogo de estados y modo de inspección (bloque 8). **Regla de protocolo nueva:** no se puede caminar antes de «Empezar»; en `8a91a40` sí se podía.
6. **Mago de Oz (C09)** con operador, guion `c09-v2`, confirmación de presentación en pantalla separada de la decisión del operador, procedencia de los errores del participante y explicación final aprobada (bloque 9).
7. **Reproductor de sesiones** y acabado visual acotado (bloque 10).

La misión A/B por defecto **conserva las reglas de éxito** de la referencia (destino correcto pedido y 3 s en su zona, D-019) y sus condiciones predeterminadas (guiado fijo, sin colisiones, control por pantalla). **No es idéntica a `8a91a40`:** hay cambios documentados que afectan a lo que ve y hace el participante: el robot B con sus pantallas (D-025), la tarjeta inicial como diálogo modal que **impide moverse antes de «Empezar»** (D-032; en `8a91a40` se podía caminar detrás de la tarjeta y el intento podía empezar desde otra posición), el foco gestionado y los atajos desactivables, el panel y los textos del robot revisados, los parámetros nuevos en `params` (que cambian los hashes de configuración, D-031) y el acabado visual. Los datos de `8a91a40` y los de la versión final se interpretan cada uno con sus reglas.

## 5. Datos que produce
- **JSON** `airport-hri-lab/session@0.2`: `meta` (sesión, condiciones, compilación, configuración), `params`, `attempts`, `events` (con actor `participant`, `robot`, `moderator`, `operator` o `system`), `poses` a 5 Hz y `exportedAt`.
- **CSV**: eventos, poses, intentos y, en C09, turnos. Cada fila lleva la identidad de la sesión y el origen del dato.
- **Separación obligatoria**: métricas internas de simulación y datos de participantes nunca se mezclan sin columna de origen. Las sesiones de pruebas automáticas están marcadas (`meta.automatedTest`).
- Diccionario: `docs/DATA_DICTIONARY.md`. Sesiones de ejemplo: `docs/samples/c09/` y `docs/samples/c10/` (generadas por pruebas automáticas).

## 6. Lo que la memoria no debe afirmar
- Que el simulador reconoce voz o usa inteligencia artificial: no lo hace.
- Que el robot simulado es el de Incheon o reproduce sus dimensiones: es un diseño propio; los hechos documentados del robot real están en `ROBOT_SPECIFICATION.md` con sus fuentes.
- Que la T4 está reconstruida con medidas: es una sección didáctica procedural con cotas estimadas (D-018, D-029).
- Conformidad con WCAG: la revisión es acotada y VoiceOver sigue pendiente de una comprobación manual.
- Que las latencias de C09 son tiempos de habla: las marcas de turno son manuales.

## 7. Dónde mirar
| Documento | Contenido |
|---|---|
| `README.md` | Arranque, vistas y parámetros de URL |
| `DECISIONS.md` | Decisiones D-001 a D-034 con estado |
| `docs/LIMITATIONS.md` | Lista única de limitaciones y pendientes |
| `docs/ROADMAP.md` y `docs/TRACEABILITY.md` | Estado de cada criterio y requisito al cierre |
| `docs/phases/PHASE_*_REPORT.md` | Informe de cada bloque con pruebas y revisiones |
| `docs/STATE_CATALOGUE.md` | Catálogo de estados generado desde el código |
| `docs/screenshots/` | Capturas por bloque y por modo; `visual-before/` y `visual-after/` para el acabado |
