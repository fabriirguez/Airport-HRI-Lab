# TRACEABILITY — Técnicas, casos, requisitos experimentales y simulador

Versión 0.1 · 2026-12-01 · Fuente de los casos y fichas: `docs/academic/Airport_HRI_Lab_Maestro_v1.md` (§4–§6). Fuente de R1–R15: `docs/academic/AIRPORT_HRI_LAB_CONTEXTO.md` §6. IDs F01–F29 / R01–R04: Excel del equipo de investigación (`docs/academic/Registro_de_fuentes_Airport_HRI_Lab.xlsx`). IDs S-/T-/A-/D-/M-/F1-…: documentos técnicos de este repositorio.

> **Anotaciones de la fase D de documentación (2026-12-12).** Solo correcciones editoriales y de hechos comprobados en el código; no se cambia ningún estado:
> - el segundo apartado «4» pasa a ser el 5;
> - nota sobre la patrulla en §3;
> - correspondencia de nombres de eventos en §5.
>
> Los cambios de estado que se proponen a Work están en el informe `docs/phases/DOCS_PHASE_D_REPORT.md` y no se aplican aquí.

Regla (Contexto §1): **cada función del simulador debe servir a una técnica concreta**. Una fila sin técnica ni caso no se implementa.

## 1. Casos de la Parte 2 → qué necesita el simulador → dónde se entrega
| Caso · ficha | Técnica | Apoyo del simulador (Maestro §6) | Requisitos (Contexto §6) | Criterios técnicos | Fase |
|---|---|---|---|---|---|
| C01 · 01 | Evaluación heurística | Catálogo de estados con acceso directo (normal, pausa, pérdida, recuperación, error); hoja de inspección fuera de la app; estados distinguibles sin color | R10, R9 | M-13, F2-2, F2-3, F2-8 | 2 |
| C02 · 02 | Recorrido cognitivo | Kiosco en español: seleccionar → confirmar → iniciar guía; primer uso con teclado o ratón; cada paso identificable | R1, R10 | M-11, F1-4, F1-6 | **1** |
| C03 · 04 | Inspección de estándares | Ruta de teclado y foco visible en selección, confirmación y recuperación; iconos con texto; estados sin depender del color | R10 | F2-8 (operación por teclado del kiosco ya en F1-4) | 2 |
| C04 · 07 | Entrevista | Vista de investigador separada; abrir la marca temporal que motiva la pregunta; exportación JSON | R3, R5, R9 | M-11, F1-9, F2-4 | **1** (export) / 2 (saltar a marca) |
| C05 · 09 | Cuestionarios (SUS) | ID de sesión/participante y condición para asociar cuestionario externo | R2, R11, R13 | F1-8 | **1** |
| C06 · 11 | Test con medidas de rendimiento | **Fase 1:** misión A/B completa; tiempo en tarea, errores y ayudas; cuatro desenlaces; resumen recalculable desde la exportación. **Fase 3:** latencia y equivocaciones del operador, solo cuando exista el modo Mago de Oz | R1–R5, R7, R14 | Fase 1: M-11, M-12, M-13, F1-9, F1-10 · Fase 3: F3-2 | **1** (medidas) / 3 (latencia del operador) |
| C07 · 12 | Pensamiento en voz alta | Misión táctil/clic con voz de mando desactivada por configuración; notas del observador con marca temporal | R2, R9 | F2-5 | 2 |
| C08 · 13 | Co-descubrimiento | Un dispositivo; campo "controlador identificado" en la sesión; pausa y reanudación del guiado | R2, R9 | F2-6 | 2 |
| C09 · 14 | Mago de Oz | Vista de operador separada; respuestas cerradas; marca de inicio/fin de turno; registro de entrada, decisión y respuesta presentada; etiqueta "voz simulada" | R6, R12 | F3-1…F3-3 | 3 |
| C10 · 15 | Test retrospectivo | Reproducción local desde eventos y posiciones; pausa y salto a instante con mismo mensaje y estado del kiosco | R8, R7 | F3-4, F3-5 | 3 |

## 2. Requisitos experimentales R1–R15 → roadmap
| Req. | Resumen | Criterio(s) del roadmap | Fase | Estado |
|---|---|---|---|---|
| R1 | Tareas por configuración con criterio de éxito evaluable | F1-3 (tareas y destinos en JSON), F1-15 (cobertura del sector), M-14 (tercer destino), M-15 (zona de espera) | 1 | propuesto |
| R2 | Condiciones explícitas: modalidad, idioma, control, afluencia; orden leído de configuración | F1-8 (sesión), F2-5 (modalidad), F2-7 (afluencia estática) | 1–2 | propuesto |
| R3 | Registro de eventos con marca de tiempo (sesión, tarea, acción, respuesta, error, ayuda, intervención, abandono) | F1-9, D-008 | 1 | propuesto |
| R4 | Métricas derivables sin trabajo manual | F1-10 (resumen recalculado desde la exportación) | 1 | propuesto |
| R5 | Exportación abierta con diccionario de datos | F1-9, F1-11 (`docs/DATA_DICTIONARY.md`) | 1 | propuesto |
| R6 | Mago de Oz con vistas separadas y respuestas cerradas | F3-1…F3-3 | 3 | propuesto (texto libre: decisión abierta, D-007) |
| R7 | Reproducibilidad: versión, configuración, semilla | F1-8, F1-12 | 1 | propuesto |
| R8 | Reproducción de sesiones | F3-4, F3-5 | 3 | propuesto |
| R9 | Controles del moderador separados de las acciones del participante | F1-9 (actor), F2-4 | 1–2 | propuesto |
| R10 | Estados inspeccionables y catálogo | F2-2, F2-3 (`docs/STATE_CATALOGUE.md`) | 2 | propuesto |
| R11 | Privacidad: solo código; sin audio/vídeo; sin red | F1-8, F1-13 (sin peticiones de red en E2E) | 1 | propuesto |
| R12 | Honestidad sobre voz e inteligencia | F3-3 (etiqueta "voz simulada"), aviso permanente F1-6 | 1, 3 | propuesto |
| R13 | Sesión demo / piloto / estudio separadas | F1-8 (campo `sessionType`) | 1 | propuesto |
| R14 | Posición de pasajero y robot a intervalo; pérdida de seguimiento | F1-9 (`sim.pose` 5 Hz), F2-1 (`sim.follow.lost`) | 1–2 | propuesto |
| R15 | Uso en aula: portátil, sin internet, sin instalación compleja | F1-13, M-7, M-9 | 1 | propuesto |

## 3. Funciones previstas en Fase 0 que el maestro pospone
| Función | Decisión del maestro (§6 "Secuencia de defensa") | Tratamiento |
|---|---|---|
| Control Room Mode (sala de control de flota) | "puede esperar" | Fase 4 opcional; se conserva el minimapa como apoyo a C10 |
| Modo patrulla del robot | "puede esperar" | Queda en el catálogo de estados como estado documentado (S-01, S-10) pero no se implementa hasta Fase 4. *Nota D (2026-12-12): el catálogo de la versión final (`docs/STATE_CATALOGUE.md`, 32 estados) no incluye la patrulla, y el código no tiene ese estado. La patrulla solo figura como función del robot real, en las fuentes que cita esta fila* |
| Reconocimiento de voz / LLM | fuera de alcance (R12) | No se implementa; voz = operador WoZ (C09) |
| Multitud dinámica | "puede esperar" | Figurantes estáticos por nivel de afluencia (R2) en Fase 2; prueba de carga separada |
| Segunda planta | "puede esperar" | No |

## 4. Fuentes académicas ↔ fuentes técnicas (misma obra, dos registros)
| ID académico (Excel) | ID técnico (SOURCE_REGISTER) | Nota |
|---|---|---|
| R01 Comunicado IIAC 2026-05-18 | **S-01** (localizado, con adjuntos) + S-02 (Asiae) | Work pide registrar Asiae por separado: ya lo está (S-02). Nate/Hankyung/Viva100: S-03 (Khan), S-08 (Hankyung), S-04 (agregado); Nate no verificado por Code. |
| R02 Presentación IIAC (Seo, 2026) | **S-10** | Diapositivas 11–12 (pp. 20–21 del PDF). |
| R03 Kyunghyang AirStar | S-05 | — |
| R04 ZDNet Korea / Selvas AI | S-11 | Code no ha verificado el texto; se registra como pendiente. |
| F26 Joosse & Evers 2017 | B-01 | — |
| F27 Triebel et al. | B-03 | El Excel da 2016 (capítulo Springer); el repo decía FSR 2015: corregido a "FSR 2015 / Springer 2016". |
| F16 Godspeed · F17 RoSAS · F15 SUS · F18 NASA-TLX · F07 Steinfeld · F08 Riek · F05 Bartneck 2024 | B-04 · B-05 · B-06 · B-07 · B-09 · B-10 · B-11 | Para la memoria se usa siempre el ID del Excel; el ID B-* es solo interno. |
Las fuentes T-* (T4), A-* (assets) y el resto de S-* no tienen equivalente académico y no se citan en la memoria salvo T-02/T-12 como referencia del escenario.

## 5. Estado al cierre (bloque 10, 2026-12-11)
*(En la versión de la etiqueta este apartado también estaba numerado «4»; se renumera en la fase D.)*
La columna «Estado» de las tablas anteriores conserva el valor con el que se propuso cada fila. Este es el estado real al cierre del simulador:

| Req. | Estado | Evidencia |
|---|---|---|
| R1 | Implementado | Tareas y destinos en JSON (A/B y facturación); éxito por D-019 |
| R2 | Parcial | Condiciones declaradas al empezar: seguimiento, colisiones, control (guionizado o Mago de Oz) y canal. **Sin** idioma ni afluencia como condiciones |
| R3 | Implementado | Eventos con tres relojes y actor; `docs/DATA_DICTIONARY.md` |
| R4 | Implementado | `summarize()` desde la exportación; reproductor que no vuelve a simular |
| R5 | Implementado | JSON y CSV (eventos, poses, intentos, turnos) con diccionario y prueba de cobertura |
| R6 | Implementado (D-033) | Vista de operador separada, respuestas cerradas, marcas de turno, equivocaciones y latencias del operador |
| R7 | Implementado (D-030) | `meta.build`, `meta.config` (hashes), semilla fija |
| R8 | Implementado (D-034) | Reproductor con pausa y salto a instante; fidelidad declarada por dato |
| R9 | Implementado | Actor `moderator` separado del participante |
| R10 | Implementado (D-032) | Catálogo de 32 estados y modo de inspección |
| R11 | Implementado | Sin red (E2E con acceso externo bloqueado), sin audio ni vídeo |
| R12 | Implementado (D-033) | Voz simulada declarada en la vista del operador, la del investigador, los datos y la explicación final |
| R13 | Implementado | `sessionType` demo/piloto/estudio; pruebas automáticas marcadas (`meta.automatedTest`) |
| R14 | Implementado | Poses a 5 Hz y estados de espera |
| R15 | Implementado | Arranque estático sin red |

| Caso | Estado al cierre |
|---|---|
| C01 Heurística | Catálogo de estados e inspección (bloque 8) |
| C02 Recorrido cognitivo | Kiosco en español, teclado y ratón (bloques 1–8) |
| C03 Inspección de estándares | Revisión de accesibilidad acotada (bloque 8); VoiceOver pendiente de Fabricio |
| C04 Entrevista | Fuera del simulador; el registro aporta el material |
| C05 Cuestionarios | Fuera del simulador |
| C06 Rendimiento | Misión A/B, métricas y resumen; latencias y equivocaciones del operador en C09 |
| C07 Pensamiento en voz alta | **Parcial**: la misión por pantalla permite que el participante verbalice mientras la realiza, pero no existe la condición prevista (táctil/clic con voz de mando desactivada por configuración, F2-5) ni notas del observador con marca temporal (F2-4). Lo verbalizado se registra fuera del simulador |
| C08 Co-descubrimiento | **Sin funciones específicas para parejas** (campo `controller`, hoja de pareja, F2-6). Puede realizarse con dos personas ante un dispositivo, una de ellas como controlador identificado por el moderador, y registro externo de la conversación; el simulador registra solo las acciones del controlador |
| C09 Mago de Oz | Implementado (bloque 9) |
| C10 Retrospectivo | Implementado (bloque 10): reproductor con pausa y salto a instante; comparación original/reconstruido documentada |

**Correspondencia de nombres (nota D, 2026-12-12).** La tabla §2 nombra `sim.pose` y `sim.follow.lost`, pero en la versión final no existe el espacio `sim.*`. Sus equivalentes son:
- las poses: `poses[]` del JSON, a 5 Hz, con `origin = sim` en el CSV;
- la pérdida de seguimiento: el evento `robot.follow_lost`, que solo aparece con el seguimiento adaptativo.

Ver [ARCHITECTURE.md §11](ARCHITECTURE.md#11-registro-de-eventos-métricas-y-exportación-json).
