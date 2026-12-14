# ROBOT_SPECIFICATION — Referente funcional (Incheon, 2026) y robot propio de Airport HRI Lab

Versión 0.2 (2026-12-02, D-024). Fuentes: IDs de `SOURCE_REGISTER.md`. Decisiones: IDs de `DECISIONS.md`.

## 0. Alcance tras D-024
- **Referente funcional:** el robot de guía y patrulla de Incheon (§1–§2). De él se toman las **funciones** que el estudio simula, no su forma ni su interfaz.
- **Robot del simulador:** diseño industrial e interfaz **propios** (§3–§4). Elegida la propuesta **B · «Compañero»** (D-024); la A se conserva como registro (`docs/design/ROBOT_CONCEPTS.md`).
- No se usan nombre comercial, logotipos ni identidad visual de Incheon ni de ningún fabricante.

## 1. Hechos documentados (sistema real)

| Atributo | Valor | Fuente |
|---|---|---|
| Denominación en prensa | "안내·순찰 로봇" / "guide and patrol robot" (robot de guía y patrulla) | S-02, S-03 |
| Operador | Incheon International Airport Corporation (IIAC) | S-02 |
| Despliegue | Mayo 2026 (anuncio 2026-05-18); plan previo: desde abril 2026 | S-02, S-05 |
| Unidades | 19 (9 en Terminal 1, 10 en Terminal 2) | S-03 |
| Flota total nueva | 31 robots: 10 self check-in, 19 guía/patrulla, 2 docentes | S-02, S-03 |
| Idiomas de servicio | Coreano, inglés, chino, japonés | S-02, S-03 |
| Idiomas de interpretación | Los 4 anteriores + francés y español | S-02 |
| Interacción | Conversación natural por voz basada en IA generativa (LLM) | S-02 |
| Funciones en modo normal | Acompañamiento/guiado a destino; foto conmemorativa AR/IA | S-02 |
| Modo patrulla | Se activa ante emergencia; se desplaza al lugar y retransmite vídeo en tiempo real al centro de control | S-02, S-03 |
| Infraestructura | Red privada 5G de baja latencia; plataforma de control integrada basada en gemelo digital (posición, estado y congestión de terminal) | S-02 |
| Coste unitario (prensa) | ≈ 95 M KRW | S-03 |
| Antecesor | AirStar (2018–2025, 14 unidades); el comunicado S-01 lo cita como robot guía comercializado en 2018 | S-05, S-01, S-10 |

## 2. Datos NO publicados (no inventar)
Fabricante, nombre comercial/modelo, dimensiones, masa, velocidad máxima, conjunto de sensores, autonomía, tipo de tracción, tamaño/orientación de pantalla, capacidad de carga, nivel de autonomía de navegación, normas de seguridad aplicadas.

**Acción abierta (equipo de investigación):** extraer de las fotografías oficiales adjuntas al comunicado S-01 una descripción cualitativa verificable (silueta, pantalla, altura aproximada respecto a personas, color) y añadirla aquí como "observación fotográfica" con la referencia de la imagen.

## 2b. Observación fotográfica (registro; **no se reproduce la forma**, D-024) · S-01 adjunto 1, foto oficial IIAC 6000×4002; misma imagen publicada por Hankyung, S-08
Descripción cualitativa hecha por Claude Code sobre la fotografía; **no aporta dimensiones** (perspectiva y encuadre lo impiden) y debe ser confirmada por una persona del equipo.
- Cuerpo blanco mate, de una pieza, perfil abombado y troncocónico (más ancho en la base), sin aristas.
- Pantalla táctil vertical grande en el frontal, en la zona media-baja del cuerpo; muestra una interfaz de listas con micrófono y texto en coreano.
- Banda gris perimetral a modo de "cuello" entre cuerpo y cabeza.
- Cabeza en forma de domo blanco con un panel facial oscuro y brillante, inclinado hacia delante, que muestra dos "ojos" en forma de chevrón.
- Sin logotipos visibles en la foto; sin texto del aeropuerto sobre el robot.
- Altura: aparentemente por debajo de la estatura de los adultos que lo rodean; **no se cuantifica**.
- Detalles visibles en la foto de alta resolución: rejilla de puntos (altavoz/ventilación) en el lateral del cuerpo y en la banda del cuello; dentro del panel facial se distinguen elementos ópticos (cámaras/sensores) además de los dos chevrones; ranura oscura horizontal en la base frontal; la pantalla muestra una búsqueda de instalaciones con distancias en metros, iconos de micrófono e inicio y un botón «지도 보기» (ver mapa). Esta interfaz real **no se copia** (Maestro §2: interfaz propia).
- Funciones adicionales documentadas en S-10 diapositiva 12: Guide Mode (guiado interactivo multilingüe por voz; "from airport arrival to escort") y Patrol Mode (vídeo en tiempo real en incidentes, alertas de emergencia).
- Foto del robot de self check-in (S-09, S-01 adjunto 2): otra familia de diseño (kiosco blanco con panel superior inclinado, botón rojo y rótulo "SELF CHECK-IN"); no es el robot objeto de estudio.

## 3. Funciones del referente y su tratamiento en el simulador
| Función documentada del referente | Fuente | En Airport HRI Lab |
|---|---|---|
| Acompañamiento a destino | S-02, S-10 | **Implementada**: misión A/B con guiado, parada y reanudación |
| Servicio multilingüe | S-02, S-08 | Interfaz en español; inglés previsto (D-009) |
| Conversación por voz con IA generativa | S-02 | **No se implementa**; voz simulada por Mago de Oz (D-007, C09) |
| Modo patrulla y retransmisión al centro de control | S-02, S-10 | Pospuesto (Fase 4 opcional) |
| Foto con realidad aumentada | S-01, S-08 | Fuera de alcance: no sirve a ninguna técnica del estudio |

## 4. Requisitos de diseño del robot propio (D-024)
Son requisitos del equipo, no datos del referente:
- **RD-1 · Pedir ayuda:** el modo de pedir ayuda (pantalla y un control físico) se ve de frente desde la zona de inicio y queda a la altura de la mano.
- **RD-2 · Identificarlo durante el recorrido:** quien sigue al robot lo identifica desde detrás y por encima de otras personas, mediante un elemento alto y la indicación del destino en la parte trasera.
- **RD-3 · Reconocer la llegada:** la llegada se señala por más de un canal (luz, pantalla y marca en el suelo) y no depende solo del color: incluye texto o un símbolo (✓).
- **RD-4 · Contorno:** toda la carrocería cabe en la huella circular de navegación de 0,275 m de radio (D-005). Lo comprueba una prueba unitaria vértice a vértice.
- **RD-5 · Coste de render:** el modelo usa como mucho unas 15 llamadas de dibujo y 20 000 triángulos, para no comprometer M-7 en la vista del investigador (D-023). Con la terminal agrupada, esa vista dibuja 28 llamadas en total, robot incluido (D-026).
- **RD-6 · Identidad:** sin logotipos, marcas ni cara. Los estados se comunican con luz y pantalla. Es una decisión de diseño de las propuestas, revisable al elegir.

## 5. Arquetipo provisional de la misión (SUPUESTOS DE SIMULACIÓN)

> **Nota de la fase D de documentación (2026-12-12).** Esta sección distingue tres cosas:
> - la especificación inicial de la Fase 0 (§5.1), que se conserva sin cambios como registro;
> - la implementación efectiva de la versión final `7976663` (§5.2), comprobada en el código;
> - las limitaciones (§5.3).
>
> Si §5.1 y §5.2 no coinciden, vale §5.2. Ningún valor de esta sección es un dato del robot real de Incheon.

### 5.1 Especificación inicial (Fase 0, conservada)

Parámetros iniciales del robot simulado. Todos son ajustables desde Researcher Mode y se registran en cada sesión exportada (`sim.robot.params`). No representan al robot real.

*(Texto original de la Fase 0. Ni el ajuste desde Researcher Mode ni el campo `sim.robot.params` existen en la versión final: ver §5.2.)*

| Parámetro | Valor inicial | Justificación | Decisión |
|---|---|---|---|
| Envolvente (ancho × alto × fondo) | 0,55 × 1,40 × 0,55 m | Orden de magnitud de robots guía comerciales de la misma categoría (S-06: 0,51 × 1,50 × 0,51 m); valor inicial, no dato del robot real | D-005 |
| Masa (solo informativa) | no modelada en Fase 1–2 | Sin física rígida (no-objetivo) | D-005 |
| Velocidad de crucero | 1,0 m/s (rango configurable 0,5–1,5) | Parámetro experimental; el equipo de investigación fija valores por condición | D-005 |
| Aceleración / deceleración | 0,5 m/s² | Suavidad de trayectoria para evaluación visual; parámetro | D-005 |
| Radio de giro / huella de navegación | 0,35 m | Derivado de la envolvente | D-005 |
| Distancia de aproximación social | 1,2 m (configurable) | Variable experimental clásica en HRI (proxemia); el valor por condición lo fija el protocolo | D-005 |
| Pantalla | Frontal, vertical, grande, en la zona media-baja del cuerpo (morfología según §2b); altura concreta sigue siendo supuesto | Observación fotográfica S-08 para la forma; D-005 para la cota | D-005 |
| Estados | idle, approach, interact, guide, patrol, return, error | Derivados de las funciones documentadas (guiado, patrulla, conversación) + estados necesarios para experimentación | D-006 |
| Transición guía → patrulla | Disparada por evento "emergencia" desde Control Room o guion | Documentado funcionalmente (S-02); el mecanismo real no se conoce | D-006 |
| Idiomas simulados | ES, EN (base); KO, ZH, JA, FR como extensión | Fase 3; ver D-009 | D-009 |
| Respuestas | Guion (árbol de diálogo) o Wizard of Oz | Sin LLM real (no-objetivo) | D-007 |

### 5.2 Implementación efectiva en `7976663` (`final-2026-12-11`)

Comprobado en el código de la versión etiquetada. Los diagramas y la verificación automática están en [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md); las cotas del modelo visual, en [docs/technical/robot/DIMENSIONS.md](docs/technical/robot/DIMENSIONS.md). Todo sigue siendo **supuesto de simulación**.

| Parámetro | Especificación inicial (§5.1) | Implementación efectiva | Dónde | Decisión |
|---|---|---|---|---|
| Envolvente | 0,55 × 1,40 × 0,55 m | Robot B «Compañero»: 480 mm de ancho × 450 mm de fondo (asidero incluido) × 1950 mm de alto (mástil y banderín incluidos). El arco de llegada del suelo sobresale de esa envolvente | `B_DIMENSIONS` en `src/scene/robot/concepts/conceptB.ts`; DIMENSIONS.md | D-024, D-025 |
| Masa | no modelada | No modelada: el modelo es cinemático, sin dinámica | `src/sim/robot/robotController.ts` | D-005 |
| Velocidad de crucero | 1,0 m/s (rango configurable 0,5–1,5) | 1,0 m/s, sin control para cambiarla en la aplicación. `?speed=` acelera el reloj de la simulación, no al robot | `DEFAULT_ROBOT_MOTION` | D-005 |
| Aceleración / deceleración | 0,5 m/s² | Acelera a 0,5 m/s². Al llegar frena con el perfil `√(2 · 0,5 · d)`, es decir, también a **0,5 m/s²**. La velocidad baja como mucho 1,0 m/s² (`2 × accel`): es un tope, que se alcanza al detenerse con «Detener» o al esperar al pasajero, y en un giro cerrado. Con colisiones activadas, un desplazamiento rechazado deja la velocidad en 0 en ese paso. *Corregido en D6: la versión anterior decía que frenaba a 1,0 m/s²* | `src/sim/robot/robotController.ts` (medido en `validation/architecture-verification.json`) | D-005 |
| Huella de navegación | 0,35 m | Radio de 0,275 m más 0,15 m de holgura. La rejilla se infla 0,602 m porque suma la media diagonal de la celda de 0,25 m | `DEFAULT_NAV_PARAMS` en `src/sim/nav/grid.ts` | D-005, D-010 |
| Distancia de aproximación social | 1,2 m (configurable) | **No implementada**: el robot no se aproxima al pasajero. Las distancias que sí existen son: alcance del panel, 4 m; seguimiento adaptativo opcional, 6 m y 3 m; distancia de bloqueo con colisiones opcionales, 0,825 m | `DEFAULT_MISSION_PARAMS` en `src/sim/mission/mission.ts` | D-018, D-031 |
| Pantalla | Frontal, vertical, grande | Pantalla frontal **apaisada** de 280 × 200 mm, centrada a 1,03 m, y pantalla trasera centrada a 1,0 m. Ambas son informativas: lo que se pulsa es el panel HTML «Pantalla del robot» | `conceptB.ts`; `src/apps/shared/kioskModel.ts` | D-024, D-025 |
| Estados | idle, approach, interact, guide, patrol, return, error | idle, interact, guide, paused, arrived, waiting_passenger, blocked. No existen approach, patrol, return ni error | `ROBOT_STATES` en `src/sim/mission/mission.ts`; [ARCHITECTURE.md §6](docs/ARCHITECTURE.md#6-máquina-de-estados-del-robot) | D-006 (inicial); D-031 (`paused`, `waiting_passenger`, `blocked`). *Corregido en D6: antes citaba D-019, que trata del éxito guiado y no define estados* |
| Transición guía → patrulla | Disparada por un evento «emergencia» | **No implementada.** No hay modo patrulla ni sala de control | — | [TRACEABILITY §3](docs/TRACEABILITY.md#3-funciones-previstas-en-fase-0-que-el-maestro-pospone) |
| Idiomas simulados | ES y EN como base | La interfaz solo está en español. Los JSON traen textos en inglés que la interfaz no usa | `src/apps/shared/kioskCopy.ts` | D-009 |
| Respuestas | Guion (árbol de diálogo) o Wizard of Oz | Flujo fijo de pantallas del panel. En C09, un operador humano presenta respuestas escritas de un guion cerrado (`c09-v2`). Sin modelo de lenguaje ni reconocimiento de voz | `kioskModel.ts`; `src/data/wizard/c09.script.json` | D-007, D-033 |
| Ajuste y registro de parámetros | Ajustables desde Researcher Mode; `sim.robot.params` | No se ajustan desde la vista del investigador. Las condiciones se eligen en la URL: `following`, `collisions` y `mode=wizard`. Los parámetros se exportan en `params` del JSON de sesión y su hash en `meta.config.paramsHash` | `src/apps/passenger/PassengerApp.tsx`; `src/sim/mission/mission.ts` | D-030, D-031 |

### 5.3 Limitaciones del robot simulado

**Percepción.** El robot no tiene sensores físicos ni simulados: ni lidar, ni cámaras, ni micrófonos, ni ultrasonidos. Su «percepción» es un oráculo de distancias exactas entre los centros del robot y del pasajero en el plano. Tampoco reconoce la voz: la voz de C09 la escucha una persona.

**Movimiento.** No modela ruedas, motores, batería, masa ni fricción. La velocidad no se adapta a la distancia del pasajero. La ruta se calcula solo al pulsar «Guíame», sin replanificar. No hay otros agentes ni multitud.

**Modelo visual.** El modelo es un diseño propio (D-024), no el robot de Incheon. Sus defectos medidos están documentados sin corregir en [docs/technical/robot/OBSERVATIONS.md](docs/technical/robot/OBSERVATIONS.md):
- hueco entre el mástil y la carcasa;
- arco de llegada detrás del robot;
- panel frontal sin inclinación pese a lo que dice el comentario del código.

La lista completa de lo que no existe está en [ARCHITECTURE.md §15](docs/ARCHITECTURE.md#15-lo-que-no-existe-en-el-código).

## 6. Representación visual
- **En la misión:** B «Compañero» (`src/scene/robot/concepts/conceptB.ts`), integrado en las dos vistas (D-025). La correspondencia entre la misión y el aspecto del robot está en D-025.
- **Propuestas:** A «Faro» y B «Compañero» (`src/scene/robot/concepts/`, página `?view=robot-concepts`, láminas en `docs/design/robot-concepts/`). A se conserva como registro.
- El arquetipo procedural de la Fase 0 se retiró de la misión; su herramienta (`tools/robot-proto/`) queda como registro.
- Aviso permanente en la interfaz: «Prototipo académico · no es la interfaz real del robot de Incheon».
