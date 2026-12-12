# Herramientas, formatos y reproducibilidad · Tools

Documentación de ingeniería de Airport HRI Lab (rama `docs/presentacion-ingenieria`). **Ninguna de estas herramientas forma parte del simulador.** El `package.json` raíz y sus dependencias de ejecución no cambian. Los scripts viven en `tools/docs/` y leen `src/` sin modificarlo.

## 1. Herramientas

| Herramienta | Versión registrada | Instalación | Uso |
|---|---|---|---|
| Node.js | 23.7.0 | ya presente (`engines: >=23.6`) | Ejecuta los scripts TypeScript con eliminación de tipos nativa (`node --no-warnings archivo.ts`) |
| three.js | 0.187.0 | dependencia existente del simulador | Construye los objetos reales (`buildConceptB`, `buildGrid`…), `Box3`, `EdgesGeometry`, `GLTFExporter` |
| Playwright + Google Chrome | 1.65.2 + Chrome 158 | dependencia de desarrollo existente | PDF A3 (`page.pdf`), vistas previas PNG, texturas canvas, GLB con texturas, renders WebGL |
| macOS `sips` | 316 | sistema | Rasteriza el PDF para comprobar su escala impresa; convierte BMP ↔ PNG (mapas de ocupación, siluetas). Los BMP temporales se borran al leerlos |
| Blender | 5.3.1 | `brew install --cask blender` (externo, `/Applications/Blender.app`) | Importa los GLB (glTF-Blender-IO incluido), guarda `.blend` y renderiza con Cycles. Uso sin interfaz: `Blender -b --factory-startup -P script.py` |
| gltf-validator (Khronos) | 2.0.0-dev.3.10 | `npm install` dentro de `tools/docs/` (aislado) | Valida los GLB |
| mermaid | 12.4.1 | `npm install` dentro de `tools/docs/` (aislado) | Dibuja diagramas a SVG para las láminas. En Markdown, GitHub dibuja Mermaid de forma nativa |
| Python 3 + ezdxf | 3.13.1 + ezdxf 1.4.5 | entorno virtual temporal **fuera** del repositorio | Comprobación opcional (`audit`) de los DXF de evaluación. Los DXF se escriben sin dependencias |

## 2. Convenciones

- **Ejes del robot** (three.js): Y hacia arriba, +Z hacia delante, pivote en el suelo y en el centro de la huella.
- **Ejes de la T4:** el plano usa (x este, y sur) en metros; la escena 3D usa (x, altura, y). Las plantas se dibujan con el norte arriba; la planta de techos es reflejada (vista desde abajo, orientada como la planta).
- **Blender:** Z hacia arriba. El importador glTF convierte Y-up en Z-up; la conversión se registra al comparar envolventes.
- **Unidades:** **mm** en los planos del robot y **m** en los de arquitectura, indicado en el cajetín.
- **Proyección:** ISO 5456-2, primer diedro (europeo).
- **Láminas:**
  - A3 apaisado (420 × 297 mm) con marco ISO 5457, cajetín ISO 7200 y tipos de línea ISO 128-2. Estándar: [`validation/TPL-000-plantilla.pdf`](validation/TPL-000-plantilla.pdf).
  - Escala impresa verificada: el cuadrado de calibración mide **100,03 mm** en el PDF rasterizado a 11,8 píxeles/mm.
  - El MediaBox que escribe Chrome es de 1191,12 × 841,92 pt (420,20 × 297,01 mm), por el redondeo a píxeles CSS. El contenido no se escala.
- **Identificadores:** `ROB-0xx` (robot), `T4-0xx` (terminal), `TPL-000` (plantilla). Las revisiones empiezan en A.
- **Láminas de la T4:** rótulo obligatorio «Reconstrucción didáctica propia · no es un plano oficial de Aena · commit 7976663» y notas a la izquierda del cajetín. Una escala gráfica por cada escala de la lámina; la comprobación de escala impresa mide todas.

## 3. Formatos

| Recurso | Formatos | Notas |
|---|---|---|
| Láminas técnicas | **SVG** (fuente vectorial en mm), **PDF A3**, PNG (solo vista previa) | La fecha de revisión forma parte de los metadatos, no de la hora de generación |
| Planos editables (evaluación) | DXF R12 (`$INSUNITS` = mm), capas VISIBLE, OCULTA, FANTASMA y COTA | No bloquea los formatos principales |
| Modelos 3D | **GLB** (glTF 2.0 binario) por estado; GLB solo geométrico; `.blend` | Son modelos de malla editables, no CAD de fabricación. Los de la T4 con texturas y el `.blend` de la T4 están en una release privada (§5) |
| Renders | PNG o JPEG (WebGL y Cycles) | Reproducibilidad visual |
| Datos | JSON, CSV, Markdown | Envolventes, cotas, cobertura, manifiesto |
| Diagramas | Mermaid en Markdown; SVG dentro de las láminas | |

## 4. Reproducibilidad

Cada recurso generado queda en [`validation/manifest.json`](validation/manifest.json) con:
- ruta, formato y tamaño;
- SHA-256 de la salida y entradas con su SHA-256;
- commit fuente completo y commit de las herramientas, con el estado del árbol;
- comando, versiones, unidades, ejes, estado o variante, parámetros, fecha y limitaciones.

Clases de reproducibilidad:
- **`geometric`**: JSON de datos, SVG y GLB solo geométricos. Se exige el **mismo hash** al regenerar.
- **`visual`**: PDF (fuentes incrustadas), PNG, renders WebGL y Cycles, GLB con texturas canvas (las fuentes del sistema rasterizan distinto en cada equipo). No se exige igualdad binaria; se comprueba con tolerancias geométricas: envolventes, IoU de siluetas y medidas sobre el PDF.
- **`documentary`**: índices e informes escritos a mano.

## 5. Almacenamiento

- **Presupuesto orientativo:** 25 MB nuevos en Git para toda la documentación (Work, revisión de `6f84474`). Planos, fuentes, scripts y modelos compactos van en Git mientras quepan.
- **Medidas para contenerlo:** renders en JPEG, `.blend` comprimido, vistas previas PNG de 2000 px, PDF vectoriales y tramas dibujadas como líneas (un relleno de patrón hacía que Chrome rasterizara la lámina: T4-001 pasó de 536 a 167 KB).
- **Release privada.** Los modelos pesados de la T4 (GLB con texturas de los dos escenarios y `terminal_t4.blend`) no van en Git: se publican como archivos de la release `docs-t4-models-c1` del repositorio privado, con su tamaño y SHA-256 en [`models/t4/release.json`](models/t4/release.json) y en el manifiesto (campo `release`). Se preparan en `tools/docs/.cache/release/` (ignorada por Git) y se descargan con `node --no-warnings tools/docs/t4/release.ts --download`. `manifest-check.ts` comprueba sus hashes cuando están descargados y los cuenta como «sin descargar» cuando no. Sin Git LFS.

## 6. Riesgos

- **Líneas ocultas:** se calculan con un z-buffer por software (0,5 mm por píxel en el robot; 0,01–0,06 m en la terminal). Las aristas casi tangentes pueden clasificarse mal por un tramo corto; se revisan visualmente y se registran. En la fase C se corrigió un error del encadenado de polilíneas que perdía aristas (ver `docs/phases/DOCS_PHASE_C_REPORT.md`).
- **Fuentes:** las texturas canvas usan fuentes del sistema; en otro equipo los textos de las pantallas pueden rasterizar distinto. La geometría no cambia.
- **Blender:** el importador glTF puede reorganizar la jerarquía (nodos vacíos) y convierte los materiales a Principled BSDF. Las envolventes se comparan pieza a pieza; el aspecto de Cycles no es el de WebGL.
- **GPU:** los renders WebGL dependen del equipo (MacBook Air M2, Chrome 158).

## 7. Ejecución

```bash
node --no-warnings tools/docs/lib/invariants.ts           # la versión funcional sigue intacta
node --no-warnings tools/docs/audit/verify-audit.ts       # fase A: diagnóstico verificado
node --no-warnings tools/docs/sheet/template.ts           # fase A: plantilla TPL-000 (SVG, PDF, PNG)
node --no-warnings tools/docs/traceability/build-coverage.ts  # matriz de cobertura (estado calculado)
```

Fase B (robot): ver [robot/README.md](robot/README.md#regenerar). Blender en modo sin interfaz: `node --no-warnings tools/docs/robot/blender.ts [--samples 128] [--gpu]`. Por defecto Cycles usa la **CPU**: en este Mac (M2, Blender 5.3.1, sin interfaz), el dispositivo Metal se quedó bloqueado esperando la compilación de kernels; el render en CPU tarda unos 340 s para el `.blend`, las siluetas y 5 renders.

Fase C (terminal): ver [t4/README.md](t4/README.md#cómo-se-regenera). La página documental `tools/docs/web/terminal.html` monta el componente real `<Terminal>` en el servidor de Vite de `tools/docs/web/vite.config.ts` (puerto 5199, con React); la aplicación se construye sin cambios en `tools/docs/.cache/app-dist` para las capturas. Validación: `node --no-warnings tools/docs/validation/t4-compare.ts` y `node --no-warnings tools/docs/validation/robot-pdf-scale.ts --sheets <svg,…> --out <json>`. Determinismo completo: `node --no-warnings tools/docs/validation/determinism.ts --with-blender --with-browser`.

Fase D:

```bash
node --no-warnings tools/docs/validation/t4-compare.ts                              # identificadores únicos, ausencias y correspondencia
node --no-warnings tools/docs/validation/tests/t4-integrity.regression.ts            # 10 alteraciones del GLB y de Blender detectadas
node --no-warnings tools/docs/t4/blender.ts --bboxes-only                            # solo cajas y objetos de Blender (no toca la release)
node --no-warnings tools/docs/apps/captures.ts                                       # capturas de las interfaces (dist de 7976663, Chrome)
node --no-warnings tools/docs/diagrams/embed-architecture.ts                         # ARQ-*.mmd → docs/ARCHITECTURE.md
node --no-warnings tools/docs/diagrams/render-mermaid.ts docs/technical/diagrams/architecture/ARQ-*.mmd
node --no-warnings tools/docs/diagrams/verify-architecture.ts                        # diagramas y ARCHITECTURE.md contra el código
node --no-warnings tools/docs/validation/tests/architecture-diagrams.regression.ts   # 16 errores introducidos: todos detectados
node --no-warnings tools/docs/audit/floorplan-previews.ts                            # PNG de docs/floorplans frente a su SVG
node --no-warnings tools/docs/validation/references.ts                               # enlaces, anclas y líneas #Lnn de todo el Markdown
```

D6: las regresiones `t4-integrity` y `architecture-diagrams` ejecutan además cada caso nuevo con la herramienta tal como estaba al final de D5 (`8b4ef35`). Para ello extraen ese árbol con `git archive` en `tools/docs/.cache/before-8b4ef35/` (`tools/docs/lib/before.ts`) y registran si el defecto pasaba antes.

Los comandos de las fases E y F se añadirán a este documento y a `tools/docs/README.md` cuando existan. La orden única `npm run docs:build` llega en la fase F. Los pasos de Blender se documentan aparte porque necesitan la aplicación instalada.
