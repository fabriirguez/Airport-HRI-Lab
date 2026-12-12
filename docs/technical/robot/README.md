# Robot · documentación de ingeniería

Planos, modelos y datos del robot **Compañero** (concepto B, D-024 y D-025), **derivados de la geometría implementada** en `src/scene/robot/concepts/conceptB.ts`, versión `7976663`. También se documentan el robot provisional de los casos de la memoria (`8a91a40`) y la evolución del diseño. Ningún plano ni render redibuja ni modifica el robot: todo sale de ejecutar sus constructores originales ([`tools/docs/robot/`](../../../tools/docs/robot/)).

> El robot es un **diseño propio de un prototipo virtual**. No es el robot de Incheon ni un producto fabricable. No tiene sensores, ruedas, motores ni batería modelados ([CAPABILITIES.md](CAPABILITIES.md)).

## Láminas (A3, SVG + PDF; PNG solo como vista previa)

| Plano | Contenido | Escala | Archivos |
|---|---|---|---|
| ROB-001 | Plano general acotado: alzado, lateral y vista superior | 1:10 | [PDF](sheets/ROB-001.pdf) · [SVG](sheets/ROB-001.svg) · [PNG](sheets/ROB-001.png) |
| ROB-002 | Seis vistas ortográficas en primer diedro, con líneas ocultas | 1:20 | [PDF](sheets/ROB-002.pdf) · [SVG](sheets/ROB-002.svg) · [PNG](sheets/ROB-002.png) · [DXF](sheets/ROB-002.dxf) (evaluación) |
| ROB-003 | Despiece de las 12 piezas modeladas y lista de piezas | sin escala | [PDF](sheets/ROB-003.pdf) · [SVG](sheets/ROB-003.svg) · [PNG](sheets/ROB-003.png) |
| ROB-004 | Axonometría con render WebGL y render Cycles | sin escala | [PDF](sheets/ROB-004.pdf) · [SVG](sheets/ROB-004.svg) · [PNG](sheets/ROB-004.png) |
| ROB-005 | Envolvente, huella de colisión simulada y observaciones OBS-1 a OBS-3 | 1:10 / 1:20 / 1:1 | [PDF](sheets/ROB-005.pdf) · [SVG](sheets/ROB-005.svg) · [PNG](sheets/ROB-005.png) |
| ROB-006 | Interfaz humano-robot: frente y espalda, y texturas reales de pantallas, rótulo y banderín | 1:5 | [PDF](sheets/ROB-006.pdf) · [SVG](sheets/ROB-006.svg) · [PNG](sheets/ROB-006.png) |
| ROB-007 | Comportamiento visual por estado (10 variantes) y correspondencia misión → aspecto | sin escala | [PDF](sheets/ROB-007.pdf) · [SVG](sheets/ROB-007.svg) · [PNG](sheets/ROB-007.png) |
| ROB-008 | Arquitectura funcional: implementado / no modelado / documentado / propuestas | sin escala | [PDF](sheets/ROB-008.pdf) · [SVG](sheets/ROB-008.svg) · [PNG](sheets/ROB-008.png) |
| ROB-009 | Robot provisional `8a91a40` (plano reducido) | 1:10 | [PDF](sheets/ROB-009.pdf) · [SVG](sheets/ROB-009.svg) · [PNG](sheets/ROB-009.png) |
| ROB-010 | Evolución: prototipo de la fase 0, provisional, Faro y Compañero | 1:20 | [PDF](sheets/ROB-010.pdf) · [SVG](sheets/ROB-010.svg) · [PNG](sheets/ROB-010.png) |

Validación simulador / plano / Blender: [VAL-ROB-001](../validation/robot/VAL-ROB-001.pdf) y [comparison.json](../validation/robot/comparison.json).

## Documentos

| Documento | Contenido |
|---|---|
| [COMPONENTS.md](COMPONENTS.md) | Las 12 piezas: geometría, envolvente, centro, material, función y línea de código (generado) |
| [DIMENSIONS.md](DIMENSIONS.md) | Cotas calculadas sobre la geometría y comparadas con las constantes de diseño (generado) |
| [STATES.md](STATES.md) | Aspecto en cada estado, leído de los materiales reales, y correspondencia misión → aspecto (generado) |
| [CAPABILITIES.md](CAPABILITIES.md) | Implementado, cinemática, oráculo, interfaz HRI, no modelado, robot de Incheon y propuestas |
| [OBSERVATIONS.md](OBSERVATIONS.md) | OBS-1 mástil, OBS-2 arco y OBS-3 comentario del panel (sin corregir) |
| [data/](data/) | Geometría extraída de los cuatro robots, estados, cotas y desplazamientos ilustrativos del despiece (JSON) |
| [textures/](textures/) | Texturas canvas reales de pantallas, rótulo y banderín, con su índice por estado |

## Modelos 3D ([../models/robot/](../models/robot/))

| Archivo | Contenido | Reproducibilidad |
|---|---|---|
| `companero_geometry.glb` | Las 12 piezas visibles, colores base, sin texturas. **Referencia geométrica** | geométrica: el hash se mantiene al regenerar |
| `companero_<estado>.glb` (10) | Las piezas visibles en ese estado, con las texturas canvas | visual (fuentes del sistema) |
| `companero.blend` | Blender 5.3.1, con las colecciones *Original* (no editar), *Estados*, *Despiece* (duplicados enlazados desplazados) y *Estudio* (cámaras, luces, suelo) | visual |
| `provisional_8a91a40.glb` | Robot de la referencia académica, sin la textura de pantalla | geométrica |
| `faro_geometry.glb` | Concepto A, como registro | geométrica |

Los 13 GLB pasan el validador de Khronos con **0 errores y 0 avisos** (solo notas informativas). Las envolventes por pieza del GLB y de Blender coinciden con la fuente con una diferencia de **0,036 mm** ([comparison.json](../validation/robot/comparison.json)).

## Sistema de referencia

- **Robot:** +Y arriba, +Z hacia delante y origen en el suelo, en el centro de la huella. Es el mismo sistema en glTF.
- **Blender:** importa con Z arriba, así que (x, y, z) en glTF pasa a (x, −z, y) en Blender.
- **Colocación en la escena:** `RobotActor` (`src/scene/Actors.tsx`) sitúa el robot en (x del plano, 0, y del plano) y lo gira con `rotation.y = π/2 − rumbo`, donde el rumbo se mide en el plano (x al este, y al sur).

## Regenerar

```bash
node --no-warnings tools/docs/robot/extract.ts      # datos (JSON)
node --no-warnings tools/docs/robot/export-glb.ts   # GLB geométricos (Node)
node --no-warnings tools/docs/robot/browser.ts      # GLB por estado, texturas, renders WebGL, captura de la app
node --no-warnings tools/docs/robot/blender.ts      # .blend, siluetas y renders Cycles (requiere Blender)
node --no-warnings tools/docs/validation/robot-compare.ts
node --no-warnings tools/docs/robot/sheets.ts       # láminas ROB-001…010 y VAL-ROB-001
node --no-warnings tools/docs/robot/dxf.ts          # DXF de evaluación
node --no-warnings tools/docs/robot/docs-md.ts      # COMPONENTS, STATES, DIMENSIONS
```
