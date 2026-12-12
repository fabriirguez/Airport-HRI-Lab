# Validación y trazabilidad

| Archivo | Contenido |
|---|---|
| [manifest.json](manifest.json) | Manifiesto de generación: cada recurso con sus entradas, commit, comando, versiones, clase de reproducibilidad y SHA-256 |
| [COVERAGE.md](COVERAGE.md) · [coverage.json](coverage.json) · [coverage.csv](coverage.csv) | Matriz de cobertura documental. El estado se calcula a partir de los archivos existentes |
| `tools/docs/validation/manifest-check.ts` | Comprueba el SHA-256 de todas las salidas y entradas del manifiesto y sus referencias git |
| [determinism.json](determinism.json) | Recursos de clase `geometric` regenerados con hash idéntico. Solo cuentan los reescritos en esa ejecución; con `--with-blender` se incluye Blender |
| [audit-verification.json](audit-verification.json) | Verificación del diagnóstico (fase A) |
| [TPL-000-plantilla.pdf](TPL-000-plantilla.pdf) · [TPL-000-scale-check.json](TPL-000-scale-check.json) | Estándar de láminas A3 y calibración de la escala impresa |
| [robot/VAL-ROB-001.pdf](robot/VAL-ROB-001.pdf) | Lámina de correspondencia simulador / plano / Blender |
| [robot/comparison.json](robot/comparison.json) | Envolventes por pieza (fuente, GLB y Blender), IoU de siluetas, líneas del plano frente a la geometría y validador glTF |
| [robot/pdf-scale.json](robot/pdf-scale.json) · [robot/pdf-scale-regression.json](robot/pdf-scale-regression.json) | Escala impresa medida en los PDF publicados de ROB-001, ROB-002, ROB-005 y ROB-009, y regresión negativa (código de salida 1 ante una escala falsa) |
| [t4/comparison.json](t4/comparison.json) · [t4/pdf-scale.json](t4/pdf-scale.json) | Fase C: plano ↔ escena elemento a elemento, escena ↔ Blender completa (64/64 grupos), siluetas, rejillas y rutas; escala impresa de las 16 escalas gráficas de la T4 |
| [t4/blender-regression.json](t4/blender-regression.json) · [gltf-regression.json](gltf-regression.json) · [hlr-chain-regression.json](hlr-chain-regression.json) | Regresiones de C8: grupo ausente en Blender (cubierta y grupo sin nombre), error glTF oculto por un informe truncado y encadenado de aristas en recorridos A → B → A |
| [t4/integrity-regression.json](t4/integrity-regression.json) | Fase D: alteraciones del GLB y de Blender detectadas con salida estructurada. D1 aportó 10 (identificadores duplicados, grupos, paños, filas, postes, quioscos y mallas fusionadas ausentes); D6 corrige 2 y añade 10 más (cinta ausente, suelo, GLB corruptos, anillos, número de mallas, duplicados a cualquier profundidad, sufijo .NNN, objeto vacío), con el resultado de la herramienta anterior |
| [architecture-verification.json](architecture-verification.json) · [architecture-regression.json](architecture-regression.json) | Fase D: diagramas ARQ-01…ARQ-13 y `docs/ARCHITECTURE.md` contra el código, con las transiciones observadas ejecutando la misión real y la deceleración medida. La regresión introduce errores a propósito: 16 en D2 y 15 más en D6, estos con el resultado del verificador anterior, más la evidencia del explorador sobre `not_started → open` |
| [references.json](references.json) | Fase D: enlaces, anclas y referencias `#Lnn` de todos los Markdown |
| [floorplan-previews.json](floorplan-previews.json) | Fase D: vistas previas PNG de `docs/floorplans/` frente a su SVG |
| `robot/webgl_*`, `robot/blender_*` | Siluetas y vistas ortográficas a 1 px = 1 mm (WebGL y Blender), con las envolventes de Blender |
