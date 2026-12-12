# 3D models

Exported from the actual geometry of the simulator. They are **editable mesh models, not manufacturing CAD**. Each file is listed in [../validation/manifest.json](../validation/manifest.json) with its origin and its hash.

| Folder | Content | Phase |
|---|---|---|
| [robot/](robot/) | Compañero: geometric GLB, 10 per-state GLBs and `.blend`. Provisional robot `8a91a40` and Faro as GLB. Details in [../robot/README.md](../robot/README.md#3d-models-modelsrobot) | B |
| [t4/](t4/) | Terminal T4-P2: geometric GLBs of the A/B and check-in scenarios and the passenger avatar (Git); textured GLBs and `terminal_t4.blend` in the private release `docs-t4-models-c1` ([t4/release.json](t4/release.json)). Details in [../t4/README.md](../t4/README.md#3d-models-modelst4) | C |

glTF axes: +Y up, meters; robot with +Z forward; terminal with x = east and z = plan y (south). Blender imports with Z up.
