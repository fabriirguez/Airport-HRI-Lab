# ROBOT_SPECIFICATION — Robot de guía y patrulla (Incheon, 2026) y arquetipo simulado

Versión 0.1 (Fase 0). Fuentes: IDs de `SOURCE_REGISTER.md`. Decisiones: IDs de `DECISIONS.md`.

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

## 2b. Observación fotográfica (S-01 adjunto 1, foto oficial IIAC 6000×4002; misma imagen publicada por Hankyung, S-08)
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

## 3. Arquetipo simulado (SUPUESTOS DE SIMULACIÓN)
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

## 4. Representación visual
Modelo procedural propio (geometrías primitivas parametrizadas) generado en código, ver `docs/research/ROBOT_MODELING_STUDY.md` y `tools/robot-proto/`. Etiqueta obligatoria en interfaz: «Representación esquemática. No corresponde al diseño del robot real.»
