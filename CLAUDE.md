# Airport HRI Lab

Simulador web 3D (React + TypeScript + Three.js) para evaluar la interacción pasajero–robot de servicio aeroportuario como instrumento académico. No es un videojuego ni una demo visual.

## Regla prioritaria: sin suposiciones
- Nunca inventar hechos, especificaciones del robot, dimensiones de la terminal, referencias bibliográficas, páginas, DOIs, resultados ni intención del usuario.
- Toda afirmación sobre el sistema de referencia (robot de Incheon 2026) o sobre la T4 debe estar respaldada por una entrada de `SOURCE_REGISTER.md`. Si no hay fuente, se etiqueta como **SUPUESTO DE SIMULACIÓN** y se registra en `DECISIONS.md`.
- Ante duda con efecto en producto, datos, metodología o contratos: preguntar al usuario. Detalles de implementación sin ese efecto: decidir y anotar en el informe de fase.
- No usar "AirStar" como nombre comercial del robot de 2026. No inventar fabricante, sensores, dimensiones ni modelo.

## Roles (Maestro v1, 2026-12-01)
- Fabricio (usuario): aprueba escenario, casos, materiales y la autorización de cada fase de implementación.
- ChatGPT Work: dirección técnica, planificación, consolidación de decisiones, auditoría de evidencias y registro de aprobaciones. Mantiene la versión vigente: `docs/academic/Airport_HRI_Lab_Maestro_v1.md`.
- Claude Desktop: investigación académica, páginas y fichas de usabilidad, registro de fuentes (`docs/academic/Registro_de_fuentes_Airport_HRI_Lab.xlsx`, IDs F01–F29 y R01–R04, que se conservan).
- Claude Code (este agente): desarrollo completo del simulador, pruebas, documentación técnica, registro técnico de fuentes y decisiones. Presenta propuestas a Work; no implementa fases sin autorización de Fabricio.
- Codex: revisión de código al cerrar tareas pesadas (`codex review`), cuando el usuario lo pida.

## Documentos de referencia vigentes
- `docs/academic/Airport_HRI_Lab_Maestro_v1.md` (requisitos académicos y funcionales aprobados) y `docs/academic/AIRPORT_HRI_LAB_CONTEXTO.md` (R1–R15). Si chocan con un documento técnico de este repo, prevalece el maestro y se registra el ajuste en `DECISIONS.md`.
- Regla de alcance: cada función del simulador debe servir a una técnica o caso de `docs/TRACEABILITY.md`; lo que no sirva a ninguno, no se construye.

## Trabajo por fases
- El roadmap y los criterios de aceptación están en `docs/ROADMAP.md`. Cada fase produce `docs/phases/PHASE_N_REPORT.md` usando `docs/templates/PHASE_REPORT_TEMPLATE.md`.
- No iniciar la fase N+1 sin revisión explícita del usuario sobre el informe de la fase N.
- Cada fase incluye: objetivos y criterios de aceptación, implementación real, pruebas ejecutadas (con salida), decisiones documentadas, informe final con limitaciones y siguientes pasos.

## Convenciones
- Documentación del proyecto en español. Código, identificadores, comentarios, tests, mensajes de commit y nombres de archivo técnicos en inglés.
- Stack: React, TypeScript, Vite, Three.js, React Three Fiber, Zustand, Vitest, Playwright. Sin backend, bases de datos, ROS 2 ni servicios externos salvo decisión registrada.
- Arquitectura modular según `docs/ARCHITECTURE.md`: la lógica de simulación (`src/sim`) no depende de React ni de Three.js y es testeable en Node.
- Separar siempre **métricas internas de simulación** (`sim.*`: posiciones, tiempos del motor, eventos del robot) de **datos de participantes humanos** (`participant.*`: respuestas, tiempos de tarea observados, cuestionarios). Nunca mezclarlos en la misma tabla sin columna de origen.
- Unidades SI; 1 unidad de escena = 1 metro; eje Y hacia arriba.
- Assets 3D de terceros solo con licencia registrada en `assets/MANIFEST.md` (CC0, CC-BY con atribución, o propio). Sin licencia verificable, no se incorpora.

## Rigor académico y trazabilidad
- `SOURCE_REGISTER.md`: toda fuente con ID, URL, fecha de acceso, estado (verificada / secundaria / pendiente) y qué afirma y qué NO afirma.
- `ROBOT_SPECIFICATION.md`: tabla de hechos documentados frente a supuestos de simulación, cada uno con su fuente o su ID de decisión.
- `DECISIONS.md`: registro tipo ADR (ID, fecha, contexto, decisión, alternativas, consecuencias, estado).
- Las referencias bibliográficas candidatas se marcan "pendiente de verificación por el equipo de investigación" hasta que ChatGPT/usuario confirmen DOI y páginas.

## Verificación y cierre
- Ejecutar checks enfocados primero (`npm run typecheck`, `npm run test`), después los amplios (`npm run build`, `npm run e2e`) cuando cambien interfaces compartidas.
- Informar qué cambió, qué se comprobó realmente, qué falló y qué quedó sin verificar. No declarar éxito sin salida de pruebas.
- No hacer commit, push ni publicar sin que el usuario lo pida. El informe de fase se entrega antes del commit de cierre.
- Al terminar una tarea pesada, preguntar si se quiere revisión con Codex.
