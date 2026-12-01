# Airport HRI Lab · Documento maestro de requisitos

**Versión 1.0 · alcance académico y funcional aprobado · 1 de diciembre de 2026**  
**Destinatarios:** Fabricio, Claude Desktop (memoria y bibliografía) y Claude Code en TRAE (simulador).  
**Acuerdo de Fabricio.** T4 de Madrid-Barajas, P2 de facturación; robot guía/patrulla de Incheon 2026; quince fichas y diez casos según las tablas de este documento; memoria, diapositivas y demostración funcional. Dos mostradores son el mínimo inicial. El catálogo permitirá múltiples destinos. Work consolida decisiones, audita evidencias y registra aprobaciones. Desktop investiga y redacta; Code presenta su propuesta técnica a Work. La autorización de implementación sigue pendiente de auditoría y decisión de Fabricio.

## 1. Qué debe poder defender Fabricio

Ante la misma situación —un pasajero pide ayuda para llegar a un mostrador— Fabricio debe poder explicar qué dificultad anticipa un evaluador, qué comportamiento se observaría al hacer la tarea y qué pregunta ayudaría a entender la experiencia del pasajero. La calidad del proyecto se juzgará primero por la correspondencia entre **pregunta, técnica e información esperada**.

| Obligación según el enunciado facilitado por Fabricio | Decisión del proyecto | Comprobación de entrega |
|---|---|---|
| Fichas por técnica; familias Inspección, Indagación y Testing; bibliografía con páginas. | Memoria en PDF con 15 fichas, cifra elegida por el equipo. Rubin y Chisnell es la lectura recomendada. | Cada ficha incluye los doce campos, referencias de la edición consultada y páginas que Fabricio puede explicar. |
| Elegir diez técnicas y describir un caso por técnica, con contexto, motivo e información esperada. | Diez casos distintos sobre el robot guía. Comparten escenario y algunos comparten sesión. | Cada caso tiene ficha asociada, pregunta, perfil, tarea o estímulo, procedimiento, dato y límite. Un caso propuesto se escribe en condicional. |
| Presentación el último día de clase. | Diapositivas con los diez casos; misión en directo centrada en C02, C06 y C04. | Un ensayo completo en el portátil de defensa. Fecha y duración de exposición pendientes de confirmación. |

**Doce campos, en el orden del profesor.** 1) Categoría; 2) en qué consiste; 3) para qué sirve en general; 4) utilidad en las etapas del diseño centrado en el usuario; 5) materiales; 6) número de usuarios; 7) tiempo; 8) método de ejecución; 9) información cualitativa, cuantitativa o ambas; 10) ventajas; 11) inconvenientes y riesgos de materiales o método; 12) referencias bibliográficas con páginas. En 6 distinguir usuarios, expertos y moderador; en 7 separar preparación, sesión y análisis. Identificar las estimaciones propias. La particularidad HRI puede añadirse como campo opcional. El enunciado exige describir los diez casos. Un piloto real es una ampliación y sus observaciones deben llevar su procedencia.

## 2. Decisión espacial · P1 de embarque frente a P2 de facturación

La conversación inicial eligió una sección de **P1**. La decisión D-004 del repositorio figura como **propuesta de P2**, y el contexto de Claude Desktop todavía deja abierta la sección. Son tres momentos distintos de la planificación. Aena sitúa facturación y embarque en plantas diferentes. Hay referencias visuales para ambas; el PDF de señalización de P2 permite contrastar la disposición general. [Conexión de vuelos de Aena](https://www.aena.es/es/adolfo-suarez-madrid-barajas/servicios-del-aeropuerto/conexion-de-vuelos.html) · [Plano de facturación P2 alojado por Aena](https://www.aena.es/sites/Satellite?blobcol=urldata&blobkey=id&blobtable=MungoBlobs&blobwhere=1576873758687&ssbinary=true#page=14)

| Criterio | P1 · embarque | P2 · facturación |
|---|---|---|
| Pregunta natural | ¿Encuentra el pasajero su puerta y entiende cómo seguir al robot en el área de embarque? Especialmente adecuada si interesa orientación entre puertas. | ¿Descubre cómo pedir guía, distingue su mostrador y completa el primer acompañamiento? Encaja con la misión de primer uso ya acordada para la defensa. |
| Control experimental | Se puede fijar una puerta ficticia, ruta y distancia. Un cambio de puerta o la urgencia de embarcar añadirían variables. | Dos islas con identificadores ficticios permiten variar destino y mantener constante la operativa. Fijar iluminación, afluencia y longitud de ruta entre condiciones. |
| Viabilidad técnica | Un tramo con dos puertas puede implementarse en una planta y con coste comparable a dos mostradores. Requiere preparar datos de puertas, señalética y guion propios. | Reutiliza el diseño P2, los puntos de interés y el trabajo de referencia existente. El ahorro es de preparación; la escena completa sigue pendiente en ambas opciones. |
| Criterio de éxito | Llegar con el avatar a la zona de la puerta correcta. | Llegar con el avatar al mostrador solicitado. Puede comprobarse además si llegó solo el robot, si hubo ayuda o si el pasajero abandonó. |
| Riesgo de interpretación | Confundir una simulación con información real de vuelo o mezclar T4 y T4S. | Confundir el robot guía con el robot de autofacturación de Incheon. El guía español simulado solo acompaña al mostrador. |

**Decisión aprobada: P2, una sola planta y una sola misión principal.** Ambos escenarios permiten estudiar guiado. Para esta defensa P2 mantiene alineadas la tarea, los casos de primer uso y la documentación técnica existente. P1 sería preferible si se cambiase la pregunta a búsqueda de puerta o reorientación tras un cambio de embarque. En P2 se usarán dos mostradores didácticos A/B, una zona de inicio y un punto de referencia visible. Dimensiones, velocidades y distancias se conservarán como supuestos configurables. No hace falta simular facturación, vuelos, controles ni desplazamientos entre plantas.

**Robot de referencia.** Denominación de trabajo: robot guía/patrulla de Incheon de la generación anunciada en mayo de 2026. La misión demuestra su función de acompañamiento mediante una interfaz propia. Identificar en portada, demo y exportación «Prototipo académico · escenario hipotético T4-P2». La fuente primaria figura en R01 del anexo.

## 3. Conciliación de los inventarios

| Plan inicial recuperado | Inventario escrito de Claude Desktop | Decisión razonada |
|---|---|---|
| Inspección de consistencia como ficha y caso propios | Ficha 03 recorrido pluralístico | Adoptar la 03 del Excel; permite estudiar cómo difieren pasajero, diseñador y evaluador al interpretar la misma pantalla. Incluir consistencia de etiquetas como criterio de la ficha 01. La 03 se conserva en Parte 1. |
| Inspección de estándares | Ficha 04 inspección de estándares y guías | Mantenerla y aplicarla en C03. Identificar requisito, versión, estado evaluado y evidencia. |
| Una ficha de observación contextual | Fichas 05 observación de campo y 06 indagación contextual | Mantener dos fichas solo porque su procedimiento difiere: en 05 se registran conductas en contexto; en 06 se combina observación con preguntas al actor mientras trabaja para reconstruir su práctica. Ambas son Indagación. |
| Entrevista semiestructurada | Ficha 07 entrevista | Mantener el nombre general en Parte 1 y especificar la variante semiestructurada en C04. |
| Testing A/B como ficha separada | La hoja Técnicas conserva rendimiento, verbalización, co-descubrimiento, Mago de Oz y retrospectiva | Incluir en C06 un diseño comparativo opcional entre dos modalidades. A/B es defendible como técnica en otro temario; aquí duplicaba la tarea y las medidas de rendimiento. Una demo individual solo ilustra el procedimiento. |

**Balance.** Inspección 4→4, Indagación 5→6, Testing 6→5. El profesor define familias por la actividad, sin imponer cuotas. En cuestionarios el usuario informa de su experiencia incluso cuando produce una puntuación. En Mago de Oz el usuario intenta resolver una tarea mediante una respuesta controlada por un operador. Para la ficha pluralística habrá que explicar la excepción al resumen «expertos inspeccionan»: es una inspección guiada de la interfaz con participación de usuarios representativos y desarrollo. [UXPA, recorrido pluralístico](https://www.usabilitybok.org/pluralistic-walkthrough/) · [Ivory y Hearst, tabla II, p. 476](https://bailando.berkeley.edu/papers/p470-ivory.pdf#page=7)

**Cambio en los diez casos.** Se mantienen heurística, recorrido cognitivo, entrevista, cuestionarios, rendimiento, co-descubrimiento y Mago de Oz. Salen como casos autónomos consistencia, observación contextual y grupo de discusión. Entran inspección de estándares, verbalización concurrente y retrospectiva. La selección resultante permite estudiar con el mismo escenario requisitos comprobables, interpretación durante la tarea y recuerdo posterior. Se conserva el grupo de discusión en Parte 1 y se evita prometer acceso a un entorno real de pasajeros o empleados para los casos aplicados.

## 4. Inventario exacto de las quince fichas

El número de ficha sigue el Excel. Los identificadores bibliográficos F01–F29 y R01–R04 se reservan para fuentes. Los números de página son puntos de partida para leer; véase el estado individual en el anexo.

| Ficha | Técnica | Familia | Evidencia disponible y comprobación pendiente | Parte 2 |
|---|---|---|---|---|
| 01 | Evaluación heurística | Inspección | F02 pp. 7–8, 33–38; F10 para el origen y F06 para HRI. Citar la versión de las heurísticas aplicadas. | C01 |
| 02 | Recorrido cognitivo | Inspección | F02 pp. 39–46 y F12. Elegir capítulo o informe técnico de F12 antes de paginar. | C02 |
| 03 | Recorrido pluralístico | Inspección | F13 y F04 p. 476. Cotejar F02 p. 46 con Bias antes de atribuirle el mismo procedimiento. | — |
| 04 | Inspección de estándares y guías | Inspección | F02 p. 50 y F04 p. 476. Pendiente capítulo especializado y fuente normativa del criterio aplicado. | C03 |
| 05 | Observación de campo | Indagación | F05 pp. 170–173; F03 p. 65 y F04 p. 476 como pistas. Verificar límites frente a indagación contextual. | — |
| 06 | Indagación contextual | Indagación | F03 pp. 65–66 y F14. Cotejar año y procedimiento con el ejemplar usado. | — |
| 07 | Entrevista | Indagación | F03 p. 67; capítulo de Bethel et al. en F24, pp. 145–174. Localizar pasajes y completar manual general. | C04 |
| 08 | Grupo de discusión (focus group) | Indagación | F03 p. 74; F01 es una pista de índice. Reforzar moderación, muestreo y análisis con manual específico. | — |
| 09 | Cuestionarios | Indagación | F03 pp. 68–74; F15–F18 según constructo. Para SUS en español, verificar traducción, versión y puntuación. | C05 |
| 10 | Estudio de diario | Indagación | F21 y F01 p. 313 (índice). F03 pp. 75–76 aborda registros. Verificar periodicidad y unidad de análisis. | — |
| 11 | Test con medidas de rendimiento | Testing | F03 pp. 81–88, F01 y F07. Distinguir medidas de interfaz y de navegación. | C06 |
| 12 | Pensamiento en voz alta | Testing | F03 p. 44 y F19. Concretar consigna y nivel de intervención permitido. | C07 |
| 13 | Co-descubrimiento | Testing | F03 pp. 59–60 y F04 p. 476. F20 es antecedente de interacción constructiva. | C08 |
| 14 | Mago de Oz | Testing | F05 p. 182, F08, F09 y F22. Verificar en F08 cómo documentar el papel del operador. | C09 |
| 15 | Test retrospectivo | Testing | F04 p. 476; F01 pp. 302–309 pendientes de lectura. El estudio complementario de Van den Haak et al. permite fundamentar la retrospección. | C10 |

## 5. Diez casos y evidencia esperada

| Caso · ficha | Contexto y procedimiento previsto | Por qué se elige y qué información aportaría | Apoyo |
|---|---|---|---|
| C01 · 01 | Evaluadores inspeccionan selección de destino, inicio, pausa, pérdida y llegada. Registran problemas primero por separado. | Detectar problemas de visibilidad y recuperación antes del piloto. Salida: estado, heurística, observación y gravedad razonada. | Catálogo de estados; hoja de inspección. |
| C02 · 02 | Un evaluador adopta el perfil de viajero primerizo y recorre la secuencia para pedir acompañamiento. | Anticipar en qué paso fallan intención, visibilidad, interpretación de la acción o comprensión del feedback. Salida: paso y explicación. | **En directo:** kiosco y secuencia inicial. |
| C03 · 04 | Especialista revisa la ruta de teclado y el foco visible en selección, confirmación y recuperación usando criterios identificados de una guía o norma. | Verificar requisitos observables y reproducir cada desviación. Salida: criterio, versión, estado, prueba y resultado. | Teclado, estados y ficha de inspección. |
| C04 · 07 | Tras la misión, entrevista semiestructurada al pasajero sobre la señal que interpretó como inicio del guiado. | Explicar expectativas y motivos que el registro no revela. Salida: temas y ejemplo asociado al momento observado. | **En directo:** demostrar una pregunta neutral; guion fuera de la app. |
| C05 · 09 | Tras usar el sistema, participante rellena SUS en versión española documentada. | Obtener juicio global de usabilidad percibida. Salida: puntuación por participante con reglas declaradas y datos incompletos identificados. | Cuestionario externo en papel y código de sesión. |
| C06 · 11 | Viajero elige A y sigue al robot hasta A. Variante comparativa: rutas equivalentes, pantalla o voz simulada, orden contrabalanceado en un eventual estudio. | Observar si llega sin ayuda, cuánto tarda y qué errores comete. Registrar ayudas y latencia del operador por separado. | **En directo:** una condición, guiado manual y resumen del intento. |
| C07 · 12 | Un viajero verbaliza lo que piensa al interpretar «Guíame» en la interfaz por pantalla. Moderador toma notas. | Identificar dudas en el instante en que surgen. Salida: verbalización asociada a un estado. Tratar el tiempo de este ensayo por separado. | Misión táctil o por clic; notas del observador. |
| C08 · 13 | Dos viajeros acuerdan un mostrador y cómo reanudar el guiado tras una pausa. | Observar desacuerdos y estrategias de colaboración. Unidad de análisis: pareja. Identificar quién controla la interfaz. | Un dispositivo y hoja de pareja; micrófono de órdenes desactivado. |
| C09 · 14 | Ante una petición oral ambigua, el operador elige una aclaración predeterminada desde una vista separada. | Evaluar la comprensión del diálogo y la recuperación antes de implementar voz autónoma. Salida: turnos, aclaraciones, reformulaciones y latencia. | Respuestas cerradas y guion de operador; explicación posterior. |
| C10 · 15 | Tras el intento, el pasajero revisa una pausa o pérdida de seguimiento y comenta qué entendió. | Obtener interpretación retrospectiva con estímulo común. Salida: comentario y instante, reconociendo el sesgo de recuerdo. | Reproducción del estado, mensajes y posiciones; notas externas. |

## 6. Requisitos técnicos, visuales y de aceptación

**Punto de partida real.** El repositorio en d47255f tiene un GLB procedural y tres pruebas geométricas superadas en la auditoría. El árbol revisado no contiene la aplicación integrada. Los elementos siguientes son requisitos propuestos. Los R1–R15 del contexto original siguen disponibles como especificación extensa para el estudio; esta tabla ordena su implementación según el uso en defensa.

| Prioridad y alcance | Implementación | Cuándo se acepta |
|---|---|---|
| Demo · entorno P2 | Hall representativo con luz, pilares en Y, ritmo de cubierta, dos mostradores didácticos, inicio, señalética y robot distinguible del fondo. Activos locales con procedencia registrada. | Desde la cámara del pasajero se distinguen robot, A/B y destino al detenerse. Una captura general y otra desde el kiosco documentan escala y legibilidad. Identificar medidas hipotéticas. |
| Demo · interacción C02/C06 | Kiosco en español; elegir, confirmar, solicitar guía, detener y reanudar. Movimiento independiente del pasajero; ruta reproducible sin atravesar obstáculos. | El evaluador demuestra primer uso con teclado o ratón. El robot puede llegar mientras el pasajero permanece en el inicio; en ese caso el sistema no declara éxito del pasajero. |
| Demo · estados y ciencia del dato | Consigna e ID de tarea, destino, configuración, inicio y fin; estados normal, pausa, pérdida y recuperación. Reloj monotónico, evento de ayuda, abandono y cierre de intento. | Reproducir llegada independiente, llegada asistida, destino erróneo y abandono. Cada uno tiene resultado explícito y marcas temporales ordenadas. Permitir corrección del destino sin borrar el error previo. |
| Demo · salida C04/C06 | Vista de investigador separada, resumen de tiempo, errores y ayudas. Exportar sesión JSON con diccionario de campos. Abrir la marca temporal que motiva la pregunta de entrevista. | Recalcular éxito, tiempo y ayudas desde el archivo exportado y obtener el mismo resumen. El moderador distingue acción del usuario, intervención y fallo técnico. |
| Demo · presentación | Reinicio a estado inicial, configuración estable y ejecución local sin internet. Interfaz de pasajero sin telemetría ni pistas del moderador. | Dos ejecuciones consecutivas y un arranque en frío sin red en el portátil de defensa. Carga local de tipografías, modelos y guiones. |
| Apoyo a C01/C03 | Acceso del evaluador al catálogo de estados, incluyendo errores. Control con teclado, foco perceptible, iconos acompañados de texto y estados distinguibles sin depender del color. | Documentar estado y captura de cada hallazgo; validar en tamaño real de proyección. Inspección registrada aparte de los intentos de usuario. |
| Apoyo a C05/C07/C08 | ID de sesión y condición; admitir observación con papel, verbalización con voz de mando desactivada y pareja con controlador identificado. | Asociar cuestionario o notas a una sesión mediante código. No requiere encuestas integradas, grabación de conversaciones ni multijugador. |
| Apoyo a C09 | Operador local en vista separada, respuestas cerradas y marca de inicio y fin de turno. | El pasajero pide algo ambiguo, recibe la aclaración y el registro distingue entrada, decisión del operador y respuesta presentada. Etiquetar voz simulada. |
| Apoyo a C10 | Reproducción local a partir de eventos y posiciones; pausar y saltar a un instante con el mismo mensaje y estado del kiosco. | Comparar el momento original y el reconstruido. Identificar qué aspectos visuales se aproximan. El registro no incluye audio ni vídeo por defecto. |

**Criterio visual y técnico propuesto.** Reservar detalle para lo que el pasajero necesita distinguir: silueta y frente del robot, pantalla, señales y referencias espaciales. Situar cámara a altura coherente, evitar oclusiones persistentes y verificar la lectura en la proyección del aula. Meta inicial de fluidez: 60 fps a 1080p en el portátil de defensa. Como umbral de revisión propuesto, medir durante un recorrido de dos minutos el percentil 95 del tiempo por fotograma y buscar ≤33 ms; registrar equipo, resolución y resultado real. Si no se alcanza, reducir sombras o mobiliario antes de sacrificar legibilidad o telemetría. Son objetivos de ingeniería propios pendientes de medición.

**Contrato mínimo del intento.** Identificar versión de app, escenario, tipo de sesión (demo/piloto/estudio), condición, tarea, destino e intento. Por evento: orden, tiempo transcurrido, actor, tipo y datos. Incluir posición de pasajero y robot con intervalo documentado. Al aceptar la consigna empieza el tiempo; entrar el pasajero en la zona del destino correcto tras solicitar guía termina con éxito. Declarar radio y duración de permanencia como supuestos. Finalizar también por abandono o límite preestablecido y registrar el motivo. La pausa del experimento se contabiliza aparte de la parada del robot solicitada dentro de la tarea. Medir a velocidad ×1; reservar auto-seguimiento para una vista ilustrativa marcada. Nunca presentar datos de demostración como resultados de un estudio.

**Secuencia de defensa.** Mostrar objetivo y tres familias → presentar P2 y la consigna → inspeccionar el primer paso (C02) → realizar el recorrido y abrir el resumen (C06) → detenerse en un momento y formular la pregunta neutral (C04) → mostrar la matriz de diez casos y el límite de inferencia del simulador. La patrulla, la sala de control de flota, el reconocimiento automático de voz, un LLM, una multitud dinámica y una segunda planta pueden esperar: ninguna es necesaria para esta secuencia.

## 7. Bibliografía y umbral de evidencia

Comprobación de la hoja de cálculo original frente a la matriz auditada: coinciden todas las celdas de las tres hojas. **33 registros: 29 bibliográficos/de métodos y 4 del robot.** F28 reúne dos normas y R01 mezcla atribución institucional con un enlace de prensa. El recuento refleja filas, no obras independientes ni 33 apoyos directos a las fichas.

| Estado que conserva el original | Cantidad | Qué acredita |
|---|---:|---|
| Localizada | 5 | Pasaje identificado por Claude Desktop; pendiente de lectura del equipo. |
| Índice | 7 | Rango o tema localizado por índice o catálogo; falta lectura del pasaje. |
| Pendiente | 16 | Localizador de página sin cerrar. Puede existir contraste externo de autoría o metadatos. |
| Web sin páginas | 5 | Clasificación original de soporte. R02 tiene láminas numeradas. |
| Leída | 0 | Las 33 celdas de persona y fecha están vacías. |

**Conclusión de cobertura:** las 15 técnicas tienen al menos una pista identificable; ninguna ficha acredita todavía, campo a campo, sus doce contenidos. Las fuentes R01–R04 respaldan contexto; F26–F27 aportan precedentes; una entrada de repertorio, una revisión HRI y un original de método tienen funciones distintas. Prioridades: completar la fuente específica de estándares y la regla inspeccionada en C03, el método general de entrevista, la distinción de campo/contextual, la versión española de SUS y el procedimiento retrospectivo. Cifras de participantes o tiempo requieren evidencia apropiada o estimación de planificación explícita. Evitar trasladar una cifra de un estudio a todos los usos de una técnica.

**Regla de cierre de Desktop.** En una nueva versión de trabajo, por afirmación registrar ficha/campo, paráfrasis, obra y edición, localizador impreso, sección o figura, persona y fecha. Para las fichas el profesor pide páginas. Para datos del robot una nota institucional HTML puede citarse por apartado. Las comprobaciones externas del anexo actualizan la auditoría y no cambian el estado de lectura del Excel.

## 8. Reparto de trabajo

1. **Fabricio** ha aprobado el escenario, la selección 4/6/5, los diez casos y los materiales de entrega. Quedan por fijar fecha/duración de la defensa, equipo de proyección y si habrá piloto voluntario.
2. **Claude Desktop** redacta las fichas 01 y 02 como muestra, con páginas concretas, y entrega los pasajes pendientes de lectura humana. Tras esa revisión, completa las otras trece y los diez protocolos con sus límites.
3. **Claude Code en TRAE**, solo tras auditoría del informe y autorización de Fabricio, implementará primero la misión A/B en P2 con una sola condición interactiva de pantalla, registra los cuatro desenlaces de aceptación y demuestra reinicio y exportación. Aquí A/B son etiquetas de dos mostradores; una comparación experimental requiere además dos condiciones y contrabalanceo.
4. **Ambos equipos** contrastan el vocabulario de la memoria con los estados reales de la app. Code añade los apoyos específicos en orden de necesidad; Desktop indica qué casos están descritos, cuáles pueden demostrarse y qué datos proceden de una sesión real, si la hubiera.
5. **Fabricio** ensaya la secuencia y selecciona capturas del prototipo efectivamente construido. Entrega académica prevista: memoria PDF; material de exposición: diapositivas y demo local.

## 9. Coordinación y avance académico · 1 de diciembre

**Work mantiene la versión vigente.** Cada devolución de Desktop debe identificar fuente, ficha, campo, evidencia nueva y duda pendiente. Work contrasta los cambios y los incorpora al registro. Una propuesta de Code se registra como propuesta hasta la decisión de Fabricio. El Excel original sigue siendo la fotografía de partida: 33 filas y cero lecturas personales anotadas. Los nuevos localizadores se registran aquí para evitar búsquedas repetidas.

### Evidencia nueva para las fichas modelo

| Fuente y versión | Página impresa | Afirmación que se puede comprobar | Uso y alcance |
|---|---|---|---|
| F10 · Nielsen y Molich (1990), actas CHI | 249 | Los autores presentan la inspección de la interfaz por varios evaluadores y describen cómo la agregación mejora la cobertura en los experimentos estudiados. | Ficha 01, campos 2, 6, 10 y 11. El rango de tres a cinco se presenta en su contexto experimental. [Copia paginada](https://blogs.fu-berlin.de/hci2023/files/2023/06/Nielsen-and-Molich-1990-Heuristic-evaluation-of-user-interfaces.pdf#page=1) |
| F06 · Clarkson y Arkin (2007), FLAIRS | 46, tabla 1 | La tabla presenta un conjunto inicial de heurísticas HRI. | Ficha 01, adaptación al robot. Elegir y justificar qué criterio se puede observar en el guiado. [PDF AAAI](https://cdn.aaai.org/FLAIRS/2007/FLAIRS07-010.pdf#page=3) |
| F12 · Wharton, Rieman, Lewis y Polson, informe CU-ICS-93-07 | 1–3, introducción y tabla 1 | La guía define el análisis del aprendizaje por exploración y enumera perfil, tarea, secuencia correcta e interfaz como entradas. | Ficha 02, campos 1–3, 5 y 8. [Informe de los autores](https://www.colorado.edu/ics/sites/default/files/attached-files/93-07.pdf) |
| F12 · misma versión | 8–9, §2.3 | El evaluador examina objetivo, visibilidad, interpretación de la acción y comprensión del progreso. | Ficha 02, campo 8. Preservar esta paginación al citar el informe técnico. El capítulo de 1994 tiene numeración distinta. |
| F12 · misma versión | 9–10, §2.4 | La guía detalla el registro de supuestos sobre usuarios, conocimientos necesarios y posibles cambios de diseño. | Ficha 02, campos 5, 8 y 9. La duración logística de nuestro caso requiere una estimación separada. |

**Primer núcleo redactado, pendiente de lectura personal.** Ficha 01: en la evaluación heurística, varios evaluadores examinan la interfaz y documentan dificultades que después pueden consolidarse. Para Airport HRI Lab se propone revisar qué señal recibe el pasajero cuando el robot se detiene y si entiende cómo reanudar el guiado. Salida prevista: estado de interfaz, problema observado, principio aplicado y consecuencia probable. Ficha 02: el recorrido cognitivo estudia si un viajero que usa por primera vez la interfaz puede descubrir la siguiente acción. Para «seleccionar mostrador → confirmar → iniciar guía», se razonará en cada paso qué intenta hacer, si ve la opción, qué significado le atribuiría y qué señal le mostraría que ha avanzado. Salida prevista: paso problemático y explicación basada en un supuesto explícito sobre el viajero. Las situaciones de P2 son elaboración propia.

### Orden del trabajo

1. **Cerrar primero las dos fichas modelo.** Desktop completa los 12 campos de 01 y 02 aprovechando los pasajes anteriores y los ya localizados en F02. Fabricio lee las páginas empleadas y comprueba las paráfrasis. Work revisa si cada afirmación tiene soporte y si se entiende en una defensa.
2. **Resolver los huecos que afectan a los casos.** Para C03, fuente metodológica y criterio normativo de teclado/foco; C04, páginas de entrevista semiestructurada en el capítulo de F24; C05, SUS y versión española documentada; C06 y C09, páginas de F07/F08 sobre medidas y operador; C10, página concreta para la revisión retrospectiva. Registrar cada incorporación adicional aparte de los 33 IDs iniciales.
3. **Completar la cobertura de las 33 entradas y las otras 13 fichas.** Conservar la auditoría individual del anexo; para cada fuente clasificar función, edición, pasaje útil, acceso y lectura humana. Si solo aporta contexto, identificar la afirmación de contexto. Completar grupos 03–04, 05–10 y 11–15. Registrar por separado cualquier afirmación que siga apoyada únicamente en índice, resumen o catálogo.
4. **Pasar a los diez casos y la presentación.** Para cada caso, convertir la ficha en una pregunta, guion, dato esperado y límite. Actualizar los casos vinculados al simulador con lo que realmente pueda demostrarse después de la auditoría técnica.

### Texto para Claude Desktop

> Trabaja en el primer lote académico de Airport HRI Lab con este documento maestro v1 y los cuatro originales del escritorio. Devuelve dos fichas en borrador, 01 Evaluación heurística y 02 Recorrido cognitivo, con los doce campos en el orden del profesor. Reutiliza los localizadores del apartado 9 y del Excel. Dedica la búsqueda nueva a los campos sin evidencia, especialmente etapas del DCU, roles, tiempos y limitaciones. Para cada afirmación indica ID, edición o versión, página impresa, apartado o tabla y paráfrasis breve. Separa las decisiones propias del ejemplo T4. Cuando una cifra dependa del proyecto, indica qué habrá que estimar o medir.
>
> Entrega junto a las fichas una tabla de cambios respecto del Excel con solo nuevas evidencias, correcciones y bloqueos, y una lista breve de páginas que Fabricio debe leer. Usa «localizada por IA» para tus comprobaciones y reserva «leída» para la confirmación personal de Fabricio. Si un PDF está bloqueado, identifica la fuente, el campo afectado y una vía alternativa. Mantén los IDs de las 33 referencias y distingue cualquier fuente adicional. Devuelve archivos de trabajo nuevos; conserva los originales. El escenario, la clasificación y los casos están aprobados. Work coordina el proyecto y recibe este lote para revisión.

### Auditoría técnica pendiente

Cuando llegue el informe de TRAE, Work revisará la procedencia y el alcance de los planos de Aena, escala y supuestos de la digitalización, fidelidad que permiten las fotos del robot, justificación del flujo Blender/Python → GLB → React Three Fiber, rendimiento y utilidad de las tres cámaras (isométrica, pasajero e investigador). Para navegación pedirá evidencias de que obstáculos, suelo y destinos comparten coordenadas con la escena visual. **Prueba de extensibilidad propuesta:** añadir un tercer destino mediante configuración y comprobar que aparece en el selector, genera una ruta válida, admite llegada del pasajero y se identifica en la exportación. La elección técnica y el inicio de la implementación requieren revisión del informe y autorización posterior.

## Anexo · Estado y utilidad de cada registro

Para cada ID se conserva el estado del original, seguido de la comprobación realizada en la auditoría, la utilidad y el punto pendiente. Los enlaces complementarios externos al inventario sirven para resolver lagunas y no incrementan el recuento de 33.

**F01 · Rubin y Chisnell** — Índice en el registro. Wiley confirma autores, segunda edición e ISBN. Las pp. 16, 125 y 302–313 del Excel son pistas de índice. Verificar por técnica. El manual describe métodos y no constituye su origen por defecto. [Contraste](https://www.wiley.com/en-es/handbook-of-usability-testing-how-to-plan-design-and-conduct-effective-tests-2nd-edition-p-9780470185483)

**F02 · Zapata Lluch** — Localizada en el registro. La copia indexada identifica PID y el apartado de recorridos conjuntos. El enlace UOC no pudo recuperarse en esta revisión. Contrastarlo con el ejemplar del equipo, particularmente p. 46 y el rango 33–38. Mantener el año abierto hasta resolver la edición. [Contraste](https://www.studocu.com/es/document/escuela-de-arte-y-superior-de-diseno-de-pamplona/diseno-basico/evaluacion-de-la-usabilidad-modulo-2/74425360?origin=related-document)

**F03 · Calvo-Fernández et al.** — Localizada en el registro. Copia paginada con los tres autores y PID correcto. Se comprobó expresamente la descripción del co-descubrimiento en pp. 59–60. El servidor UOC denegó el acceso directo. Verificar los demás pasajes por campo y evitar equiparar registro de usuario y diario longitudinal. [Contraste](https://usermanual.wiki/m/6e22e3c331068239341dcd47dec277000fa0e1a408b5ad274feeb00cfa9447bd.pdf#page=1)

**F04 · Ivory y Hearst** — Localizada en el registro. La tabla II, p. 476, incluye co-descubrimiento y revisión retrospectiva con el usuario. Es una síntesis de interfaces de escritorio/web. Útil para definición breve y clasificación; no acredita el procedimiento completo ni una validación con robots. [Contraste](https://bailando.berkeley.edu/papers/p470-ivory.pdf#page=7)

**F05 · Bartneck et al.** — Localizada en el registro. El PDF de autores de la segunda edición y la p. 183 permiten anclar la discusión de interacción simulada. Registrar pp. 182–183 por separado y comprobar los demás localizadores de cap. 10 antes de usarlos. La simulación exige explicitar qué constructo se mide. [Contraste](https://www.human-robot-interaction.org/wp-content/uploads/2024/08/human-robot-interaction-second-edition-compressed.pdf#page=191)

**F06 · Clarkson y Arkin** — Localizada en el registro. PDF AAAI de FLAIRS 2007 identificado. Usar la versión de congreso y escoger la página de cada recomendación. Verificar visualmente el final antes de convertir la deducción por número de hojas en paginación leída. [Contraste](https://cdn.aaai.org/FLAIRS/2007/FLAIRS07-010.pdf#page=1)

**F07 · Steinfeld et al.** — Índice en el registro. NASA ofrece texto de los autores sobre métricas para HRI orientada a tareas. Para pp. 33–40 distinguir actas y preprint. Se puede trabajar con la versión abierta identificada si el formato de la asignatura acepta sus localizadores. Derivar la métrica de la tarea de T4. [Contraste](https://ntrs.nasa.gov/archive/nasa/casi.ntrs.nasa.gov/20060022178.pdf)

**F08 · Riek** — Índice en el registro. Identidad, DOI, volumen 1(1) y rango 119–136 corroborados. Falta la página concreta de las pautas aplicadas a R6. El acceso al registro ACM no equivale a disponer del texto. [Contraste](https://dblp.org/rec/journals/thri/Riek12)

**F09 · Kelley** — Pendiente en el registro. ACM confirma pp. 26–41. Documenta una aplicación de lenguaje natural. Usar como antecedente y completar la ficha con Riek para el diseño HRI. [Contraste](https://doi.org/10.1145/357417.357420)

**F10 · Nielsen y Molich** — Pendiente en el registro. Publicación CHI 1990, pp. 249–256. Útil como original del método. Si se emplea una lista posterior de diez heurísticas, citar también la versión exacta que se aplica. [Contraste](https://doi.org/10.1145/97243.97281)

**F11 · Nielsen y Landauer** — Pendiente en el registro. Rango editorial 206–213 localizado en bibliografía. El modelo de descubrimiento depende de supuestos. No trasladar un número universal a expertos, pasajeros, muestras comparativas o parejas. [Contraste](https://doi.org/10.1145/169059.169166)

**F12 · Wharton et al.** — Pendiente en el registro. El catálogo bibliográfico sitúa el capítulo en pp. 105–140. La referencia del informe ICS 93-07 requiere sus propios localizadores. Elegir la versión antes de citar los pasos. [Contraste](https://www.textbookofusability.com/references/wharton1994.html)

**F13 · Bias** — Pendiente en el registro. La guía profesional identifica capítulo, editores, año y pp. 63–76. Confirma la composición con usuarios, desarrollo y usabilidad. Falta leer el capítulo para afirmar sus detalles o su equivalencia con F02. [Contraste](https://www.usabilitybok.org/pluralistic-walkthrough/)

**F14 · Beyer y Holtzblatt** — Pendiente en el registro. La editorial confirma la primera edición y fecha comercial de diciembre de 1997. El registro usa 1998, habitual en referencias. Resolver con portada legal/ISBN de la copia consultada. Hay evidencia de existencia independiente de OpenAlex. [Contraste](https://www.educate.elsevier.com/book/details/9780080503042)

**F15 · Brooke** — Índice en el registro. Capítulo identificable, pp. 189–194 según registros. Contrastar la regla de puntuación y localizar aparte la validación de la traducción administrada. El capítulo se refiere a SUS, no a cualquier cuestionario. [Contraste](https://doi.org/10.1201/9781498710411-35)

**F16 · Bartneck et al. · Godspeed** — Pendiente en el registro. Springer asigna la obra al volumen 1 de 2009, pp. 71–81. Usar 2009 en la referencia de la edición paginada. Elegir subescala a partir de la pregunta y documentar idioma. [Contraste](https://link.springer.com/article/10.1007/s12369-008-0001-3)

**F17 · Carpinella et al.** — Índice en el registro. DOI y actas pp. 254–262 corroborados. RoSAS mide atribuciones sociales. Definir qué dimensión respondería a una decisión del prototipo antes de añadir carga al cuestionario. [Contraste](https://dblp.org/rec/conf/hri/CarpinellaWPS17.html)

**F18 · Hart y Staveland** — Pendiente en el registro. Capítulo de 1988, pp. 139–183, identificado. Medida de carga percibida. Especificar puntuación ponderada o variante sin ponderar y el momento de administración. [Contraste](https://doi.org/10.1016/s0166-4115%2808%2962386-9)

**F19 · Boren y Ramey** — Pendiente en el registro. IEEE confirma 43(3), 261–278. Elegir pautas de intervención tras leer el pasaje pertinente. La verbalización concurrente puede alterar los tiempos de la tarea. [Contraste](https://ieeexplore.ieee.org/document/867942/)

**F20 · Miyake** — Pendiente en el registro. Wiley confirma artículo de 1986, pp. 151–177. Es antecedente de interacción constructiva. La atribución del origen del test de co-descubrimiento continúa pendiente de prueba textual. [Contraste](https://onlinelibrary.wiley.com/doi/10.1207/s15516709cog1002_2)

**F21 · Rieman** — Pendiente en el registro. ACM confirma pp. 321–326 y contexto de trabajo. Apropiado para justificar investigación por diario. Explicar la transferencia a empleados del aeropuerto o conservar como diseño propuesto. [Contraste](https://doi.org/10.1145/169059.169255)

**F22 · Dahlbäck, Jönsson y Ahrenberg** — Pendiente en el registro. Hay artículo en Knowledge-Based Systems 6(4), 258–266, DOI 10.1016/0950-7051(93)90017-N, y ponencia IUI 1993, pp. 193–200. Seleccionar una versión y registrar sus propias páginas. [Contraste](https://dblp.org/rec/journals/kbs/DahlbackJA93)

**F23 · Weiss et al.** — Índice en el registro. Se localiza registro universitario del marco USUS y el rango bibliográfico 158–165. Usarlo para diferenciar dimensiones de evaluación. Un marco conceptual requiere instrumentos y métricas concretos. [Contraste](https://research.tue.nl/en/publications/the-usus-evaluation-framework-for-human-robot-interaction/)

**F24 · Jost et al. (eds.)** — Pendiente en el registro. Springer localiza el capítulo sobre cuestionarios de Rueben, Elprama, Chrysostomou y Jacobs, pp. 125–144, y entrevistas de Bethel, Cossitt, Henkel y Baugus, pp. 145–174. Registrar autores de capítulo y página del pasaje. [Contraste](https://link.springer.com/book/10.1007/978-3-030-42307-0)

**F25 · Apraiz et al. · HEUROBOX** — Pendiente en el registro. Corregir la autoría a Ainhoa Apraiz, Jose Antonio Mulet Alberola, Ganix Lasa, Maitane Mazmela y Hien Ngoc Nguyen. Vol. 10, art. 1227082. La terminación del título identifica HEUROBOX. Justificar transferencia desde industria a pasajeros. [Contraste](https://pubmed.ncbi.nlm.nih.gov/37720419/)

**F26 · Joosse y Evers** — Índice en el registro. Localizada copia institucional del artículo de dos páginas. Aporta primeras impresiones en aeropuerto. Separar configuración y resultados del estudio de los de Incheon y Barajas. [Contraste](https://research.utwente.nl/files/358375322/3029798.3038389.pdf#page=1)

**F27 · Triebel et al.** — Pendiente en el registro. Edición del capítulo de 2016, pp. 607–622. El repo menciona FSR 2015. Identificar congreso y publicación por separado. Ejemplo de guiado aeroportuario para comparar objetivos. [Contraste](https://ndlsearch.ndl.go.jp/books/R100000136-I1361418519469751808)

**F28 · Dos normas ISO** — Pendiente en el registro. Separar ISO 9241-210:2019 (proceso, §§7.2–7.5) e ISO 9241-11:2018 (definiciones y conceptos, iso.org/standard/63500.html). El índice permite comprobar títulos y páginas de inicio. Falta leer el texto normativo de cualquier requisito citado. [Contraste](https://webstore.ansi.org/preview-pages/ISO/preview_ISO%2B9241-210-2019.pdf#page=3)

**F29 · UXPA · Usability Body of Knowledge** — Web sin páginas en el registro. Portal profesional accesible por técnica. Reemplazar la portada por la entrada concreta con fecha de consulta. Fuente complementaria para observación y método pluralístico. [Contraste](https://www.usabilitybok.org/field-study/)

**R01 · Comunicado de Incheon** — Web sin páginas en el registro. La referencia mezcla autor institucional y enlace periodístico. Primera fuente ya recuperada, apartado ② y párrafo de infraestructura. Registrar la noticia de Asia Business Daily por separado con su propia autoría. Añadir también a la trazabilidad Nate, Hankyung y Viva100 si se conservan afirmaciones basadas en ellos. [Contraste](https://www.airport.kr/co_ko/664/subview.do?enc=Zm5jdDF8QEB8JTJGYmJzJTJGY29fa28lMkY4NCUyRjEzOTM4MSUyRmFydGNsVmlldy5kbyUzRnBhZ2UlM0QxJTI2ZmluZFR5cGUlM0QlMjZmaW5kV29yZCUzRCUyNmZpbmRDbFNlcSUzRCUyNmZpbmRPcG53cmQlM0QlMjZyZ3NCZ25kZVN0ciUzRCUyNnJnc0VuZGRlU3RyJTNEJTI2cGFzc3dvcmQlM0QlMjZ0ZW1wUm93JTNEJTI2)

**R02 · Presentación de IIAC** — Web sin páginas en el registro. Autora identificada en portada como Eun Jeong SEO, IIAC. Diapositivas rotuladas 11–12, capítulo del plan de introducción. Usar PDF + número rotulado o título. Cambiar la etiqueta «Web sin páginas» en la siguiente versión. [Contraste](https://thedocs.worldbank.org/en/doc/f286ce927d9766f0be0aeb574298867a-0350012026/original/1-3-Incheon-Airport-Corporation-presentation.pdf#page=21)

**R03 · Kyunghyang Shinmun** — Web sin páginas en el registro. Artículo identificable sobre la retirada de AirStar. Separar las 14 unidades anteriores, la previsión de renovación y los datos de despliegue de mayo. Citar autor personal cuando conste. [Contraste](https://www.khan.co.kr/en/article/202601091548487/)

**R04 · ZDNet Korea** — Web sin páginas en el registro. Artículo de julio identificable sobre Selvas AI y el proveedor Clobot. Hay evidencia de la palabra de activación en robots llamados AirStar por la fuente. Falta correspondencia técnica inequívoca con modelo y flota de mayo. [Contraste](https://zdnet.co.kr/view/?no=20260720134724)


**Complementos ya identificados.** [Retrospectiva, Van den Haak et al.](https://www.tandfonline.com/doi/abs/10.1080/0044929031000) · [Manual general de entrevista, Brinkmann y Kvale](https://us2.sagepub.com/en-us/nam/node/57995/print) · [Índice de capítulos HRI en Springer](https://link.springer.com/book/10.1007/978-3-030-42307-0).
