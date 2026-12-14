# PROJECT_SCOPE — Airport HRI Lab

Versión: 0.2 (2026-12-01). Alineado con `docs/academic/Airport_HRI_Lab_Maestro_v1.md` (escenario y casos aprobados por Fabricio). Propósito académico: prototipo que acompaña al trabajo final de Robótica de Servicio (15 fichas de técnicas de usabilidad y 10 casos aplicados al robot guía); la demo de defensa se centra en C02, C06 y C04.

## 1. Propósito
Construir un entorno web tridimensional que permita **simular y medir** la interacción entre pasajeros y un robot de servicio aeroportuario, como instrumento de evaluación académica (usabilidad, HRI, carga de trabajo, confianza). El simulador es un **instrumento**, no un producto de entretenimiento: cada función debe justificarse por su utilidad para un protocolo experimental.

## 2. Sistema de referencia
Robot autónomo de guía y patrulla de nueva generación del Aeropuerto Internacional de Incheon (desplegado en mayo de 2026, 19 unidades: 9 en T1 y 10 en T2). Lo que se sabe y lo que no se sabe de él está en `ROBOT_SPECIFICATION.md`. Restricciones:
- No usar "AirStar" como nombre del modelo de 2026 (AirStar es el robot guía de 2018, retirado en 2025 según prensa; ver S-05).
- No inventar fabricante, sensores, dimensiones ni especificaciones no publicadas. El robot simulado es un **arquetipo representativo** con parámetros ajustables, etiquetado como tal en la interfaz y en los datos exportados.

## 3. Entorno simulado
**Aprobado (D-014):** T4 de Madrid-Barajas, **P2 zona de facturación**, una sola planta y una sola misión principal. Reconstrucción **representativa y esquemática**, no gemelo digital; **escenario hipotético** (el robot real opera en Incheon, no en Barajas) con aviso permanente «Prototipo académico · escenario hipotético T4-P2». Dos mostradores didácticos `CK-A`/`CK-B` como mínimo, catálogo de destinos extensible, zona de inicio y hito visible. Posición relativa documentada (T-12, T-02) separada de dimensiones y ubicaciones didácticas (supuestos).

## 4. Modos de funcionamiento
| Modo | Usuario | Función | Datos que genera |
|---|---|---|---|
| Passenger Mode | Participante | Interacción multilingüe con el robot: selección de destinos, consultas, seguimiento del guiado en 3D | `participant.*` (acciones, tiempos de tarea, errores de tarea) + `sim.*` (trayectorias, eventos) |
| Researcher Mode | Investigador | Configuración de experimentos (condiciones, tareas, idioma), Wizard of Oz (control manual de respuestas/estado del robot), registro de tiempos, errores y tareas, exportación CSV/JSON | Configuración de sesión, log de eventos, exportaciones |
| Control Room Mode | Investigador / demostración | **Pospuesto** (Maestro §6: la patrulla y la sala de control no son necesarias para la defensa). Se conserva el minimapa como apoyo a la reproducción (C10). | — |

## 5. Objetivos técnicos (resumen)
1. Escena 3D esquemática de la T4 con escala métrica real (1 unidad = 1 m), navegable por grid y A*.
2. Robot arquetipo con máquina de estados (idle, approach, interact, guide, patrol, return) y locomoción determinista.
3. Interfaz profesional de tres modos, multilingüe (ES/EN como mínimo; KO/ZH/JA como extensión opcional, ver D-009).
4. Registro de eventos con reloj de simulación y reloj de pared, exportable a CSV/JSON, con separación `sim.*` / `participant.*`.
5. Reproducibilidad: semillas, configuración de sesión serializable, pruebas unitarias (Vitest) y E2E (Playwright).

## 6. No-objetivos (al menos hasta Fase 6)
- Backend, base de datos, autenticación, servicios externos, ROS 2, LLM real en el robot (las respuestas se simulan por guion o por WoZ).
- Fidelidad arquitectónica exacta de la T4, multitudes físicamente simuladas a gran escala, física rígida completa.
- Reconocimiento de voz real (se simula con entrada de texto / botones; la voz es extensión futura).
- Cualquier resultado "de participantes" generado sintéticamente. El simulador nunca produce datos de participantes; solo los registra.

## 7. Entregables por fase
Ver `docs/ROADMAP.md`. Cada fase cierra con informe en `docs/phases/`.

## 8. Riesgos identificados en Fase 0
| Riesgo | Mitigación |
|---|---|
| Falta de especificaciones públicas del robot | Arquetipo parametrizable; tabla hechos/supuestos; revisión con fotografías oficiales por el equipo de investigación |
| Falta de planos públicos a escala de la T4 | Esquema métrico derivado de fuentes secundarias + plano CRTM; validación cualitativa con fotografías |
| Deriva hacia "videojuego" | Cada función ligada a un requisito experimental en `docs/ROADMAP.md`; sin puntuaciones ni gamificación |
| Confusión entre métricas de simulación y datos humanos | Esquema de datos con prefijos obligatorios y columna `source` |
| Licencias de assets | `assets/MANIFEST.md` obligatorio; preferencia por geometría procedural propia |
