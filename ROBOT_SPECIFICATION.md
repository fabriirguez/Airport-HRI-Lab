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

Parámetros iniciales del robot simulado. Todos son ajustables desde Researcher Mode y se registran en cada sesión exportada (`sim.robot.params`). No representan al robot real.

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

## 6. Representación visual
- **En la misión:** B «Compañero» (`src/scene/robot/concepts/conceptB.ts`), integrado en las dos vistas (D-025). La correspondencia entre la misión y el aspecto del robot está en D-025.
- **Propuestas:** A «Faro» y B «Compañero» (`src/scene/robot/concepts/`, página `?view=robot-concepts`, láminas en `docs/design/robot-concepts/`). A se conserva como registro.
- El arquetipo procedural de la Fase 0 se retiró de la misión; su herramienta (`tools/robot-proto/`) queda como registro.
- Aviso permanente en la interfaz: «Prototipo académico · no es la interfaz real del robot de Incheon».
