# Airport HRI Lab: estado de la investigación académica

Resumen de traspaso para ChatGPT. Fecha: 1 de diciembre de 2026. Lo ha preparado Claude Chat, que lleva la investigación académica, la validación bibliográfica y las fichas.

## Archivos que acompañan a este resumen

| Archivo | Qué contiene |
|---|---|
| `Registro_de_fuentes_Airport_HRI_Lab.xlsx` | 33 fuentes con su estado de verificación, una hoja que cruza las 15 técnicas con sus fuentes y una leyenda de estados |
| `Plantilla_ficha_tecnica_usabilidad.md` | Los 12 campos del enunciado, valores normalizados, ficha en blanco y lista de comprobación |
| `AIRPORT_HRI_LAB_CONTEXTO.md` | Contexto para Claude Code: objetivo académico, hechos documentados del robot y 15 requisitos experimentales |

## El enunciado del profesor

- Parte 1: fichas de técnicas de usabilidad con 12 campos, clasificadas en Inspección, Indagación o Test, con referencias bibliográficas que incluyan páginas.
- Parte 2: diez técnicas aplicadas a la evaluación de un robot, justificando cada elección por la información que se espera obtener.
- El profesor avisa contra el abuso de IA y recomienda Rubin y Chisnell (2008).

## Decisiones ya tomadas

- Robot: el de guía y patrulla de nueva generación del Aeropuerto de Incheon, en servicio desde mayo de 2026.
- Prototipo: Airport HRI Lab, sobre una reconstrucción 3D representativa de una sección de la Terminal 4 de Madrid-Barajas.
- Reglas: no se inventan referencias, páginas, características técnicas ni resultados. Se separan siempre el robot real, las propuestas de evaluación y el prototipo.

## Estado de las páginas

Ninguna página puede ir todavía a una ficha final. Las que ha encontrado Claude están como «Localizada» y falta la lectura de una persona.

| Estado | Fuentes | Cuáles |
|---|---|---|
| Localizada (Claude abrió el PDF y encontró el contenido) | 5 | Los dos módulos de la UOC, Ivory y Hearst (2001), Bartneck et al. (2.ª ed., 2024), Clarkson y Arkin (2007) |
| Índice (rango tomado de un índice o registro) | 7 | Rubin y Chisnell, Steinfeld, Riek, Brooke, RoSAS, USUS, Joosse y Evers |
| Pendiente | 16 | Originales de ACM, libros y normas ISO |
| Web sin páginas | 5 | Usability BoK y las cuatro fuentes del robot |

## Hallazgos que afectan al plan

- Rubin y Chisnell es imprescindible. El Mago de Oz y el test retrospectivo no aparecen en los módulos de la UOC, y las fichas 5, 8, 10, 13 y 15 dependen del libro. Falta el PDF.
- El simulador tiene respaldo bibliográfico localizado: Bartneck et al. (2024) tratan el Mago de Oz en la p. 182 y la interacción real frente a la simulada en la p. 183.
- La entrevista no tiene fuente primaria asignada.
- El recorrido pluralístico no figura con ese nombre en el módulo de la UOC. Hay que confirmar que su apartado 2.4.2 (p. 46) describe esa técnica.
- Tres referencias quedaron sin verificar: Bias (1994), Dahlbäck et al. (1993) y el libro de Beyer y Holtzblatt (1998).
- ACM bloquea la descarga automática. Riek, Kelley y Nielsen y Molich hay que bajarlos a mano.

## Lo que se sabe del robot real

- 31 robots de tres tipos anunciados el 18 de mayo de 2026; 19 son de guía y patrulla (9 en la Terminal 1 y 10 en la Terminal 2).
- Conversación por voz con IA generativa; botones en coreano, inglés, chino y japonés; por voz se añaden francés y español.
- Acompaña al pasajero, hace fotos con realidad aumentada y pasa a modo patrulla en emergencias.
- No hay nombre comercial de modelo verificado. La prensa sigue usando «AirStar» para los robots guía.
- No están publicados fabricante, sensores, dimensiones, velocidad ni modelo de lenguaje.
- La nota de prensa original del aeropuerto no se ha localizado; los datos salen de prensa que la reproduce y de una presentación de la operadora.

## Puntos para contrastar

1. **Escenario hipotético.** El robot real opera en Incheon, no en Barajas. El contexto para Claude Code lo trata como despliegue hipotético y pide un aviso permanente en pantalla. El diseño experimental debería asumirlo igual.
2. **Etapas del DCU.** En la plantilla están escritas de memoria según ISO 9241-210. Hay que comprobarlas con la norma o sustituirlas por las de las diapositivas de clase.
3. **Pensamiento en voz alta.** Choca con un robot que escucha órdenes de voz. La propuesta es usar co-descubrimiento y revisión retrospectiva.
4. **Estudio de diario.** El pasajero usa el robot una sola vez, así que se propone hacerlo con personal del aeropuerto.
5. **Decisiones abiertas del diseño experimental.** Lista de tareas, variables, número de participantes, cuestionarios e idiomas. Están en la sección 8 del contexto para Claude Code.

## Siguiente paso de Claude Chat

Redactar las fichas 1 (evaluación heurística) y 2 (recorrido cognitivo) como muestra, con las fuentes abiertas ya localizadas. Para el resto hacen falta el PDF de Rubin y Chisnell y las diapositivas de clase.
