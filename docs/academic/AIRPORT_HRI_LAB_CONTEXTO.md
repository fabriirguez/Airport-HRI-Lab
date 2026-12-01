# Airport HRI Lab: contexto académico y requisitos experimentales

Documento de contexto para Claude Code (desarrollo en TRAE). Fecha: 1 de diciembre de 2026.

Este documento explica para qué sirve el simulador dentro de un trabajo universitario y qué debe cumplir para que ese trabajo pueda usarlo. No contiene decisiones de arquitectura ni de tecnología: esas son tuyas y del equipo.

## 1. Para qué existe el simulador

Airport HRI Lab es el prototipo que acompaña al trabajo final de la asignatura Robótica de Servicio. El trabajo tiene dos partes obligatorias:

1. Fichas de técnicas de usabilidad (inspección, indagación y test), con referencias bibliográficas y páginas.
2. Diez casos de evaluación de usabilidad aplicados a un robot, justificando cada técnica por la información que se espera obtener.

El simulador no es el objetivo del trabajo. Es el instrumento sobre el que se ejecutan o se demuestran varios de esos diez casos durante la defensa. Se valora que permita evaluar bien, no que sea vistoso.

De ahí sale la regla que ordena todo lo demás: **cada función del simulador debe servir a una técnica de evaluación concreta**. Lo que no sirva a ninguna, sobra.

## 2. Reparto de papeles

| Quién | Qué decide o entrega |
|---|---|
| ChatGPT | Dirección técnica, planificación, metodología, diseño experimental y revisión |
| Claude Chat | Investigación académica, validación bibliográfica, análisis de PDF y fichas de usabilidad |
| Claude Code (tú) | Desarrollo completo del simulador: modelado 3D, navegación, interfaces y pruebas |

Si un requisito de este documento choca con una decisión de diseño experimental, pregunta al usuario antes de resolverlo por tu cuenta. Las decisiones que siguen abiertas están en la sección 8.

## 3. Tres cosas que no se pueden mezclar

El trabajo se defiende ante un profesor que ha avisado de que comprobará las fuentes. Estas tres capas tienen que distinguirse siempre, en la interfaz, en los textos y en los datos.

**El robot real.** Es el robot de guía y patrulla de nueva generación del Aeropuerto Internacional de Incheon, en servicio desde mayo de 2026. Solo se le atribuye lo que está en la sección 4.

**El escenario.** Es una reconstrucción tridimensional representativa de una sección de la Terminal 4 de Madrid-Barajas. El robot real no opera en Barajas, así que el escenario es hipotético y hay que decirlo. «Representativa» significa que evoca el tipo de espacio, no que sea fiel ni a escala. Cualquier dato real de la terminal que se use (distancias, numeración de puertas, distribución) necesita fuente; si no la hay, se marca como supuesto.

**El prototipo académico.** Todo lo que diseñes: pantallas, diálogos, voz, aspecto y comportamiento del robot simulado. Es diseño propio del equipo, no una réplica de la interfaz real.

Consecuencias prácticas:

- La aplicación muestra de forma permanente un aviso equivalente a «Prototipo académico. No es la interfaz real del robot de Incheon. Escenario hipotético».
- No se usan logotipos, marcas ni identidad visual del aeropuerto de Incheon, de Aena ni de fabricantes.
- No se le pone al robot un nombre comercial de modelo. Las fuentes no dan ninguno verificado; la prensa sigue usando «AirStar» para los robots guía, y eso se explica en el trabajo, no en la interfaz.

## 4. Qué está documentado del robot real

Estos datos proceden de la nota de la operadora del aeropuerto del 18 de mayo de 2026, tal como la recoge la prensa, y de una presentación de la propia operadora. La nota original aún no se ha localizado.

| Dato | Fuente |
|---|---|
| 31 robots de tres tipos (autofacturación, guía y patrulla, docente), en servicio desde mayo de 2026 | https://www.asiae.co.kr/en/article/2026051811105138352 |
| 19 unidades de guía y patrulla: 9 en la Terminal 1 y 10 en la Terminal 2 | https://m.news.nate.com/view/20260518n34038 |
| Conversación por voz con IA generativa (modelo de lenguaje) | https://www.asiae.co.kr/en/article/2026051811105138352 |
| Información de instalaciones, vuelos y afluencia con botones en coreano, inglés, chino y japonés; por voz se añaden francés y español | https://www.hankyung.com/article/2026051969971 |
| Acompaña al pasajero hasta su destino | https://www.asiae.co.kr/en/article/2026051811105138352 |
| Foto de recuerdo con realidad aumentada y descarga por código QR | https://www.hankyung.com/article/2026051969971 |
| En una emergencia pasa a modo patrulla y retransmite la escena a la sala de control | https://www.asiae.co.kr/en/article/2026051811105138352 |
| La flota funciona con una red 5G privada y una plataforma de control con gemelo digital | https://www.viva100.com/article/20260518500831 |

**No está publicado**, por lo que se ha encontrado hasta ahora: fabricante, sensores, dimensiones, velocidad, modelo de lenguaje, autonomía de batería y aspecto exacto de las pantallas.

Regla para todo lo no publicado: si el simulador necesita un valor (velocidad de avance, distancia a la que se detiene, tiempo de respuesta), ese valor es un **parámetro configurable etiquetado como supuesto**, nunca una especificación del robot.

## 5. Técnicas que el simulador debe poder soportar

La lista definitiva de los diez casos la cierra el equipo con ChatGPT. Estas son las técnicas que previsiblemente pasan por el simulador y lo que cada una le pide.

| Técnica | Qué necesita del simulador |
|---|---|
| Test con medidas de rendimiento | Tareas con criterio de éxito definido y registro de tiempos, errores e intervenciones |
| Mago de Oz | Un modo en el que una persona oculta decide las respuestas del robot sin que el participante lo note |
| Co-descubrimiento | Que dos participantes puedan resolver la tarea juntos en la misma sesión |
| Test retrospectivo | Reproducir una sesión ya grabada para comentarla con el participante |
| Cuestionarios tras la tarea | Enlazar las respuestas del cuestionario con la sesión mediante el código de participante |
| Evaluación heurística | Acceso directo a todas las pantallas y estados, sin tener que completar tareas para llegar a ellos |
| Recorrido cognitivo | Avanzar paso a paso por la secuencia correcta de una tarea, con cada estado identificable |
| Comparación de modalidades | La misma tarea por voz, por pantalla táctil o con ambas, elegida por configuración |

El pensamiento en voz alta choca con un robot que escucha órdenes de voz. Por eso el trabajo prefiere el co-descubrimiento y la revisión retrospectiva, y por eso importa la reproducción de sesiones.

## 6. Requisitos experimentales

Cada requisito está escrito para poder comprobarse. Donde falta un valor, lo decide el equipo (sección 8).

**R1. Tareas definidas por configuración.** Cada tarea tiene un identificador, un estado inicial, una consigna para el participante y un criterio de éxito que el sistema puede evaluar sin intervención humana. Añadir o cambiar una tarea no exige tocar la lógica.

**R2. Condiciones experimentales explícitas.** Cada sesión declara al empezar sus condiciones: modalidad (voz, táctil o ambas), idioma, modo de control del robot (guionizado o Mago de Oz) y nivel de afluencia de la terminal. El orden de tareas y condiciones se lee de la configuración, para poder contrabalancearlo. No se sortea de forma oculta.

**R3. Registro de eventos con marca de tiempo.** Como mínimo: inicio y fin de sesión, inicio y fin de cada tarea, cada acción del participante con su modalidad, cada respuesta del robot, cada error, cada petición de ayuda, cada intervención del moderador y cada abandono. Qué cuenta como error se define por tarea y queda escrito.

**R4. Métricas derivables del registro.** A partir del registro, y sin trabajo manual, deben poder calcularse éxito de tarea, tiempo en tarea, número de errores y número de intervenciones.

**R5. Exportación abierta.** Cada sesión se exporta en un formato de texto tabular o estructurado, con un diccionario de datos que explique cada campo.

**R6. Modo Mago de Oz.** La vista del operador y la del participante están separadas y la del participante no delata al operador. El operador elige entre un conjunto cerrado de respuestas, no escribe texto libre, salvo que el equipo decida lo contrario. Se registran la respuesta elegida, el tiempo que tarda el operador y sus equivocaciones.

**R7. Reproducibilidad.** La misma configuración produce las mismas condiciones iniciales. El registro guarda la versión del simulador, la configuración usada y la semilla de cualquier elemento aleatorio.

**R8. Reproducción de sesiones.** Una sesión puede volver a verse a partir de su registro, con pausa, para la revisión retrospectiva.

**R9. Controles del moderador.** El moderador puede iniciar y detener tareas, marcar una intervención y añadir una nota con marca de tiempo, sin que eso se confunda con acciones del participante.

**R10. Estados inspeccionables.** Existe un modo que da acceso a cualquier pantalla o estado del robot y un catálogo que los enumera, para la evaluación heurística y el recorrido cognitivo.

**R11. Privacidad.** Los participantes se identifican solo con un código. No se graba audio ni vídeo, y no sale ningún dato por la red, salvo que el equipo lo active de forma expresa y con consentimiento informado.

**R12. Honestidad sobre la voz y la inteligencia.** No se requiere reconocimiento de voz real ni un modelo de lenguaje real. Si la voz se simula (por ejemplo, con el operador del Mago de Oz), el trabajo lo dirá. Si se usa algún componente generativo, sus respuestas se registran literalmente y se identifican como tales.

**R13. Datos de piloto separados.** Cada sesión se marca como piloto o como sesión de estudio. Los datos de piloto no se mezclan con los demás.

**R14. Movimiento del robot.** Cuando el robot acompaña al participante, se registran a intervalos regulares la posición de ambos y los momentos en que el participante deja de seguirlo. Los parámetros de movimiento son supuestos configurables (sección 4).

**R15. Uso en aula.** El simulador funciona en un portátil corriente, sin conexión a internet y sin instalación compleja, porque se usará en la defensa.

## 7. Límites de validez que hay que respetar

Una simulación en pantalla no permite concluir nada sobre la presencia física del robot, la distancia a la que se acerca a una persona real, el ruido de una terminal ni el comportamiento de una multitud real. El trabajo lo dirá, y el simulador no debe sugerir lo contrario.

Lo que se mida con compañeros de clase es un piloto del método de evaluación. No es un resultado sobre el robot de Incheon ni sobre pasajeros reales.

La diferencia entre interacción real y simulada tiene respaldo bibliográfico localizado: Bartneck et al. (2024), sección 10.6.2, p. 183, y sección 10.6.1 sobre el Mago de Oz, p. 182. Son páginas localizadas en el PDF abierto de la segunda edición, pendientes de lectura por una persona del equipo.

## 8. Decisiones abiertas

Estas decisiones corresponden al equipo y a ChatGPT. No las cierres por tu cuenta; si alguna te bloquea, propón una opción y márcala como provisional.

- Lista definitiva de tareas y sus criterios de éxito.
- Variables independientes y dependientes de cada caso.
- Número de participantes y duración de la sesión.
- Qué cuestionarios se administran y si se muestran dentro del simulador o en papel.
- Idiomas de trabajo del estudio.
- Qué sección de la terminal se reconstruye y con qué nivel de detalle.
- Si el operador del Mago de Oz puede escribir texto libre.

## 9. Qué no hay que hacer

- No desarrollar un robot físico, no usar ROS 2 y no entrenar modelos.
- No inventar características técnicas del robot real ni de la terminal.
- No presentar datos simulados o de piloto como resultados experimentales.
- No añadir funciones que no sirvan a ninguna técnica de la sección 5.
- No copiar la apariencia de interfaces o marcas reales.

## 10. Qué necesita el trabajo académico de ti

Además del simulador, el documento del trabajo necesita estos materiales:

1. Descripción breve de la arquitectura, en lenguaje llano.
2. Diccionario de datos del registro de eventos.
3. Catálogo de pantallas y estados del robot simulado.
4. Lista de parámetros marcados como supuestos, con el valor usado.
5. Instrucciones para el moderador y para el operador del Mago de Oz.
6. Lista de limitaciones conocidas.
7. Capturas de pantalla de cada modo.

## 11. Fuentes y estado de verificación

El registro de fuentes del proyecto está en https://claude.ai/artifact/VMAvvD7AD385AqLa9dLFGX. Cada referencia tiene un estado: Leída, Localizada, Índice, Pendiente o Web sin páginas. Solo las páginas en estado Leída pueden citarse en el trabajo final.

Dos referencias condicionan directamente el simulador y siguen sin leer:

- Riek (2012), sobre cómo documentar estudios con Mago de Oz. Afecta a R6.
- Steinfeld et al. (2006), sobre métricas comunes en interacción humano-robot. Afecta a R3 y R4.

Cuando el equipo las lea, estos requisitos pueden cambiar.
