# Modelos 3D

Exportados desde la geometría real del simulador. Son **modelos de malla editables, no CAD de fabricación**. Cada archivo figura en [../validation/manifest.json](../validation/manifest.json) con su origen y su hash.

| Carpeta | Contenido | Fase |
|---|---|---|
| [robot/](robot/) | Compañero: GLB geométrico, 10 GLB por estado y `.blend`. Robot provisional `8a91a40` y Faro en GLB. Detalle en [../robot/README.md](../robot/README.md#modelos-3d-modelsrobot) | B |
| [t4/](t4/) | Terminal T4-P2: GLB geométricos de los escenarios A/B y facturación y avatar del pasajero (Git); GLB con texturas y `terminal_t4.blend` en la release privada `docs-t4-models-c1` ([t4/release.json](t4/release.json)). Detalle en [../t4/README.md](../t4/README.md#modelos-3d-modelst4) | C |

Ejes glTF: +Y arriba, metros; robot con +Z hacia delante; terminal con x = este y z = y del plano (sur). Blender importa con Z arriba.
