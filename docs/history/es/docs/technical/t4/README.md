# Terminal T4-P2 · documentación arquitectónica

Planos, modelos y datos del sector de facturación simulado de la T4, **obtenidos de la escena real del simulador**: el componente `<Terminal>` (`src/scene/Terminal.tsx`, y `src/scene/Checkin.tsx` en el escenario de facturación) montado en una página documental, exportado a GLB y dibujado con eliminación de líneas ocultas. La navegación se calcula con el código del propio simulador. Versión `7976663` (`final-2026-12-11`); nada de `src/` se modifica.

> **Reconstrucción didáctica propia. No es un plano oficial de Aena.** Las proporciones en planta vienen de mediciones propias sobre un catálogo comercial (T-12) y de dos dimensiones publicadas (T-13, T-14). Las alturas, la cubierta, los pilares y el mobiliario son **supuestos de simulación** (D-018, D-028, D-029). Todas las láminas llevan este rótulo.

## Láminas (A3, SVG + PDF; PNG solo como vista previa)

| Plano | Contenido | Escala | Archivos |
|---|---|---|---|
| T4-001 | Esquema del vestíbulo completo (islas R1–R10, pilares dibujados, banda y accesos) y delimitación del sector simulado, a partir de mediciones propias; tabla de medidas | 1:1000 | [PDF](sheets/T4-001.pdf) · [SVG](sheets/T4-001.svg) · [PNG](sheets/T4-001.png) |
| T4-002 | Planta general acotada del escenario A/B (corte a 1,50 m), con la procedencia de cada elemento del plano | 1:500 | [PDF](sheets/T4-002.pdf) · [SVG](sheets/T4-002.svg) · [PNG](sheets/T4-002.png) |
| T4-003 | Estructura y cubierta: planta de techos reflejada, perfil longitudinal y pilar en Y acotado | 1:1000 · 1:500 · 1:200 | [PDF](sheets/T4-003.pdf) · [SVG](sheets/T4-003.svg) · [PNG](sheets/T4-003.png) |
| T4-004 | Planta de facturación: numeración de mostradores, bloques, cintas, quioscos, panel de salidas y destinos | 1:500 | [PDF](sheets/T4-004.pdf) · [SVG](sheets/T4-004.svg) · [PNG](sheets/T4-004.png) |
| T4-005 | Alzados sur y oeste, y alzado interior de la cara oeste de I2 | 1:500 · 1:200 | [PDF](sheets/T4-005.pdf) · [SVG](sheets/T4-005.svg) · [PNG](sheets/T4-005.png) |
| T4-006 | Secciones A-A (por la isla I2) y B-B (por la fila de pilares) | 1:250 · 1:500 | [PDF](sheets/T4-006.pdf) · [SVG](sheets/T4-006.svg) · [PNG](sheets/T4-006.png) |
| T4-007 | Axonometría sin cubierta y comparación de vistas: WebGL, Blender Cycles y aplicación real | sin escala | [PDF](sheets/T4-007.pdf) · [SVG](sheets/T4-007.svg) · [PNG](sheets/T4-007.png) |
| T4-008 | Mapas de ocupación del robot y del pasajero en A/B y en facturación | 1:1000 · 1:250 | [PDF](sheets/T4-008.pdf) · [SVG](sheets/T4-008.svg) · [PNG](sheets/T4-008.png) |
| T4-009 | Rutas A* del robot y del pasajero: A/B frente a facturación | 1:500 | [PDF](sheets/T4-009.pdf) · [SVG](sheets/T4-009.svg) · [PNG](sheets/T4-009.png) |
| T4-010 | Comparación del modelo con las mediciones propias de T-12 (medidas y accesos) | 1:1000 | [PDF](sheets/T4-010.pdf) · [SVG](sheets/T4-010.svg) · [PNG](sheets/T4-010.png) |
| T4-011 | Detalle del bloque 796–799 (destino de la tarea de facturación) y avatar del pasajero | 1:100 · 1:50 | [PDF](sheets/T4-011.pdf) · [SVG](sheets/T4-011.svg) · [PNG](sheets/T4-011.png) |

Validación plano / escena / Blender: [../validation/t4/comparison.json](../validation/t4/comparison.json), con sus regresiones [blender-regression.json](../validation/t4/blender-regression.json) y [../validation/gltf-regression.json](../validation/gltf-regression.json).

## Documentos

| Documento | Contenido |
|---|---|
| [DIMENSIONS.md](DIMENSIONS.md) | 28 cotas medidas sobre las mallas, con su clase (documentada, inferida, didáctica, supuesto, implementada), su base y su rango de referencia (generado) |
| [NAVIGATION.md](NAVIGATION.md) | Rejillas y rutas A* de los dos escenarios y efecto del mobiliario (generado) |
| [OBSERVATIONS.md](OBSERVATIONS.md) | T4-OBS-1 a T4-OBS-4, medidas sobre la geometría, sin corregir (generado) |
| [T4-OBS-3_NOTA.md](T4-OBS-3_NOTA.md) | Nota para la memoria, la presentación y las capturas de facturación: rótulos elevados de bloque sin texto (versiones afectadas, qué sí se ve, posible efecto en la orientación) |
| [SOURCES.md](SOURCES.md) | Fuentes usadas, qué se toma de cada una y permisos de reproducción |
| [data/](data/) | Inventarios de mallas de la escena ([A/B](data/scene-ab.inventory.json), [facturación](data/scene-facturacion.inventory.json)), [navegación](data/navigation.json), [esquema de T-12 en metros](data/t12-schematic.json) y [cotas](data/t4.dimensions.json) |

## Modelos 3D ([../models/t4/](../models/t4/))

| Archivo | Contenido | Dónde | Reproducibilidad |
|---|---|---|---|
| `terminal_ab_geometry.glb` | Escena A/B: 169 mallas, colores base, sin texturas. **Referencia geométrica** | Git | geométrica: hash idéntico al regenerar |
| `terminal_facturacion_geometry.glb` | Escena de facturación: 205 mallas, con mobiliario | Git | geométrica |
| `passenger_avatar.glb` | Avatar del pasajero de las vistas de observación e investigador | Git | geométrica |
| `terminal_ab_textured.glb`, `terminal_facturacion_textured.glb` | Las mismas escenas con texturas canvas (suelo, bambú, rótulos, tiras de números, panel de vuelos) | release privada `docs-t4-models-c1` | visual |
| `terminal_t4.blend` | Modelo de Blender con ambos escenarios y colección de estudio | release privada `docs-t4-models-c1` | visual |

Los archivos pesados no están en Git por el presupuesto de tamaño; su versión, bytes y SHA-256 están en [../models/t4/release.json](../models/t4/release.json) y en el manifiesto. Se descargan con `node --no-warnings tools/docs/t4/release.ts --download` (requiere acceso al repositorio privado).

Las luces hemisférica y ambiental de la escena no existen en glTF y no se exportan. Renders: [../renders/webgl/](../renders/webgl/) (`t4_*`), [../renders/cycles/](../renders/cycles/) (`t4_*`) y capturas de la aplicación en [../renders/app/](../renders/app/) (`app_passenger_*`).

## Cómo se regenera

```bash
node --no-warnings tools/docs/t4/browser.ts        # escena real en Chrome: inventarios, GLB, renders WebGL, siluetas, capturas de la app
node --no-warnings tools/docs/t4/data.ts           # destinos, rejillas y rutas A* con el código del simulador; T-12 en metros
node --no-warnings tools/docs/t4/blender.ts        # Blender (herramienta externa): .blend, cajas, siluetas y Cycles
node --no-warnings tools/docs/t4/sheets.ts         # láminas T4-001…T4-011 (SVG, PDF, PNG)
node --no-warnings tools/docs/t4/docs-md.ts        # DIMENSIONS, NAVIGATION, OBSERVATIONS
node --no-warnings tools/docs/t4/release.ts        # hashes de los archivos de la release (--publish la crea o actualiza)
node --no-warnings tools/docs/validation/t4-compare.ts
```

Los SVG de las láminas sin imágenes incrustadas, los GLB de geometría, los inventarios y los datos de navegación son **geométricos** (bytes idénticos al regenerar); los PDF, PNG, renders y archivos de Blender son **visuales**.
