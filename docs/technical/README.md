# Documentación técnica · Technical documentation

Documentación de ingeniería de **Airport HRI Lab**: planos, modelos 3D, renders, diagramas, validación y trazabilidad, **derivados de la geometría y los datos reales** de la versión final del simulador (etiqueta `final-2026-12-11`, commit `7976663`). El objetivo es que cualquier elemento visible en la simulación pueda consultarse aquí: su plano, su modelo exportado, el archivo de código del que procede y sus limitaciones.

> **Aviso.** El robot «Compañero» es un diseño propio (D-024) y la terminal es una reconstrucción didáctica de la T4-P2 de Madrid-Barajas (escenario hipotético). Ni los planos del robot son de un producto fabricable ni los de la T4 son planos oficiales de Aena. Las cotas son exactas respecto al **modelo simulado**.

## Estado por fases

| Fase | Contenido | Estado |
|---|---|---|
| A | Estructura, auditoría verificada, estándar de láminas, manifiesto, matriz de cobertura | entregada |
| B | Robot: láminas ROB-001 a ROB-010, GLB, `.blend`, renders WebGL y Cycles, robot provisional, evolución y validación | entregada; láminas regeneradas en C por una corrección del motor de líneas ocultas |
| C | Terminal T4: láminas T4-001 a T4-011, mapas de ocupación y rutas A* (A/B y facturación), comparación con las mediciones propias, GLB, `.blend` (release privada), renders y validación | entregada para revisión |
| D | Validación de identificadores T4 cerrada; arquitectura v1.0 con 13 diagramas comprobados contra el código; documentación de las 8 interfaces HTML con capturas de la versión final (cobertura 94/94); coherencia de `ROBOT_SPECIFICATION.md` §5, TRACEABILITY, ROADMAP y DATA_DICTIONARY. **D6:** corrección de los 28 hallazgos de una revisión independiente, con regresiones antes/después | entregada para revisión |
| E | README bilingüe, identidad visual, `CITATION.cff` | pendiente |
| F | `npm run docs:build`, verificación y cierre | pendiente |

## Índice

| Documento | Contenido |
|---|---|
| [AUDIT.md](AUDIT.md) | Auditoría de partida, comprobada contra el código (28 comprobaciones) |
| [TOOLS.md](TOOLS.md) | Herramientas, versiones, formatos, convenciones, reproducibilidad, almacenamiento y riesgos |
| [robot/](robot/README.md) | Robot Compañero, robot provisional y evolución del diseño |
| [t4/](t4/README.md) | Terminal T4-P2: láminas, cotas con procedencia, navegación, observaciones y fuentes |
| [models/](models/README.md) | Modelos 3D (GLB, `.blend`) |
| [renders/](renders/README.md) | Renders WebGL y Cycles |
| [diagrams/](diagrams/README.md) | Diagramas Mermaid: arquitectura ARQ-01…ARQ-13 ([docs/ARCHITECTURE.md](../ARCHITECTURE.md)) y robot |
| [interfaces/](interfaces/README.md) | Las 8 interfaces HTML (panel, tarjeta, aviso, controles, investigador, operador, reproductor, inspección) con capturas de la versión final |
| [history/](history/ARCHITECTURE_v0.1.md) | Documentos sustituidos que se conservan como registro (arquitectura v0.1) |
| [results/](results/README.md) | Resultados verificados ya existentes (pruebas y rendimiento) |
| [validation/](validation/README.md) | Manifiesto de generación, matriz de cobertura, comparaciones y plantilla de lámina |

**Documentación previa que se conserva sin cambios:** [`DECISIONS.md`](../../DECISIONS.md), [`SOURCE_REGISTER.md`](../../SOURCE_REGISTER.md), [`docs/LIMITATIONS.md`](../LIMITATIONS.md), [`docs/STATE_CATALOGUE.md`](../STATE_CATALOGUE.md) y [`docs/phases/`](../phases/).

**Documentación previa anotada en la fase D**, conservando su historial y sin cambiar ningún estado:
- [`ROBOT_SPECIFICATION.md`](../../ROBOT_SPECIFICATION.md) §5: especificación inicial, implementación efectiva y limitaciones;
- [`docs/TRACEABILITY.md`](../TRACEABILITY.md);
- [`docs/ROADMAP.md`](../ROADMAP.md);
- [`docs/DATA_DICTIONARY.md`](../DATA_DICTIONARY.md): tres filas corregidas.

**Documentación sustituida.** [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md) pasa a la v1.0; la v0.1 se conserva en `history/`.
