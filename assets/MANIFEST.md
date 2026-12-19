# assets/MANIFEST.md — Inventory of assets and licenses

Rule: no third-party file enters the repository without a row in this table. Large assets are downloaded to `assets/downloads/` (ignored by git) via `npm run assets:fetch` (Phase 1), and their origin is documented here.

| File / folder | Origin | License | Attribution required | Use | Source (SOURCE_REGISTER) |
|---|---|---|---|---|---|
| `reference-private/crtm_t4_plano_zonal_2020-04.png` (**local only**, not published) | Render (macOS sips) of the PDF "Plano zonal Metro Aeropuerto T4", © Consorcio Regional de Transportes de Madrid, April 2020 | Public document from the CRTM transparency portal; used exclusively as an internal design reference, not redistributed in the app | Yes, if reproduced | Reference for the floor-level schema | T-02 |

| `reference-private/press/2026-05-19_hankyung_IIAC_guide-patrol-robot.jpg` (**local only**) | Hankyung 2026-05-19, photo provided by Incheon International Airport Corporation | © IIAC / Hankyung. **Private reference**; do not redistribute, do not include in the app or in `public/` | — | Morphological observation of the guide and patrol robot | S-08 |
| `reference-private/press/2026-05-18_asiae_IIAC_self-checkin-robot.jpg` (**local only**) | The Asia Business Daily 2026-05-18, photo provided by IIAC | © IIAC / Asiae. Private reference | — | Design family (self check-in robot) | S-02 |
| `reference-private/press/2026-05-18_kyeonggi_IIAC_self-checkin-robot.jpg` (**local only**) | Kyeonggi Ilbo 2026-05-18, photo provided by the operating company | © IIAC / Kyeonggi. Private reference | — | Same as above | S-09 |

Aena images (press gallery, T-10): **not copied** into the repository because of Aena's legal notice (T-11); they are consulted online and cited by URL.

## Private folder `assets/reference-private/` (ignored by git since 2026-12-01)
| File | Origin | Note |
|---|---|---|
| `press/2026-05-18_IIAC_press-release_attachment1_guide-patrol-robot.jpg` (6000×4002) | Attachment 1 of press release S-01 (`/bbs/co_ko/84/84705/download.do`) | © IIAC. Morphological reference for the robot. |
| `press/2026-05-18_IIAC_press-release_attachment2_self-checkin-robot.jpg` | Attachment 2 of S-01 | © IIAC. |
| `aena_exteriorplus_soportes_MAD_p14_T4_facturacion_P2.png` | Render of p. 14 of T-12 | © Aena / Exterior Plus. Tracing of the relative position. |
| `iiac_seo_2026_slide12_guide-patrol-robots.png` | Render of p. 21 of S-10 | © IIAC. |
| `t12_p14_plan_raster_2122x1244.jpeg` | Raster embedded in p. 14 of T-12, extracted with PyMuPDF | © Aena / Exterior Plus. Basis of the measurements in the visual comparison. |
| `comparison/t12_p14_annotated_LOCAL-ONLY.png` | Previous raster with our own annotations (R3, R4, AC-2, pillars, dimensions in px) | © Aena / Exterior Plus + annotations. Local use only. |
They are downloaded again by URL (SOURCE_REGISTER) if lost.

## Statement on the git history (review requested by Work, 2026-12-01; updated upon publication on GitHub)
- **Published repository (github.com/fabriirguez/Airport-HRI-Lab, private):** its history was generated with `git filter-repo` from the original local repository, excluding `assets/reference/press/` and the CRTM render. **No published commit contains third-party images**; this was checked with `git log --all --name-only` over the entire pushed history. Commit mapping: `d47255f → 831048e`, `ebc55b5 → d5b5a46`, `ed585d9 → 73f411f`.
- **Original local repository** (`~/Projects/Airport-HRI-Lab`, no remote): keeps the full history with the images. It is neither rewritten nor published.
- **Third-party material locally:** everything is in `assets/reference-private/` (ignored by git) and is re-downloaded from the URLs in `SOURCE_REGISTER.md`. Nothing third-party enters `public/` or the tracked tree.
- **Permanent rule (D-015, applied):** the remote only receives links, provenance and observations of third-party references, never the files.
- **Extended M-10 criterion:** a test that fails if `git ls-files` contains image files under `assets/reference*/` or `public/` not declared as in-house in this manifest, plus a manual review of the history before sharing.

Pending evaluation (not downloaded): Kenney Furniture Kit (CC0, A-01), Quaternius Ultimate Furniture / Background Posed Humans (declared CC0, A-02), Poly Haven props (CC0, A-03). See `docs/research/ASSETS_3D.md`.

## Enhanced Edition (G.1, 2026-12-16)
Own work (D-041: models, materials and textures exclusively own): the kit configuration `assets/enhanced/kit.json`, the Blender sources `assets/enhanced/blender/*.blend` and the runtime files `public/enhanced/models/*.glb` with `public/enhanced/manifest.json` (SHA-256 of every file), built by `tools/enhanced/build-assets.ts`. All rights reserved (LICENSE section 1); the Blender Python script that builds them is GPL-3.0-or-later (LICENSE section 8).
G.2 (architectural pilot) adds the modules `roof_bay`, `ytree_upper`, `facade_s2` and `facade_s3` under the same terms; the bamboo textures of `roof_bay` are generated procedurally by that script (no photograph or third-party image).

Third-party **software** shipped in the build (not assets; licences kept, notices in `public/enhanced/decoders/THIRD_PARTY_NOTICES.md`):

| File / folder | Origin | License | Attribution required | Use |
|---|---|---|---|---|
| Basis Universal transcoder (`basis_transcoder.{js,wasm}`, emitted by Vite into the build from `three/examples/jsm/libs/basis/`, referenced by `KTX2Loader`) | `three` 0.187.0, unmodified | Apache-2.0 (Binomial LLC) | Yes: `public/enhanced/decoders/basis/LICENSE` and `NOTICE` ship with every build | KTX2 texture transcoding, offline |
| meshoptimizer decoder (bundled by Vite from `three/examples/jsm/libs/meshopt_decoder.module.js`) | `three` 0.187.0 | MIT (Arseny Kapoulkine) | Yes: notice in `THIRD_PARTY_NOTICES.md` | Meshopt-compressed GLB, offline |

## Enhanced Edition v1.0 — inventory of resources and licences (G.6, 2026-12-18)
Kit `g4-terminal.1`: 15 runtime files, 808,192 bytes in total, all listed with their full SHA-256 in `public/enhanced/manifest.json` (itself hashed into every exported session, D-049) and rebuilt byte for byte from their `.blend` sources by `node --no-warnings tools/enhanced/build-assets.ts --check`. No third-party model, material, texture, image or font: textures are generated by the build script, and the runtime generates in code the hall environment, the floor occlusion, the contact shadows and the corrected block-sign faces (`src/scene/enhanced/`); text uses the system fonts, as v1.0.

| Runtime file | Bytes | SHA-256 | Source | Licence |
|---|---|---|---|---|
| `public/enhanced/models/ytree_base.glb` | 9,408 | `09626bde319d59da…` | `assets/enhanced/blender/ytree_base.blend` | own work (D-041), all rights reserved |
| `public/enhanced/models/roof_bay.glb` | 326,096 | `ad7f7918035a6cf3…` | `assets/enhanced/blender/roof_bay.blend` | own work (D-041), all rights reserved |
| `public/enhanced/models/ytree_upper.glb` | 15,328 | `23eeb8e859126f43…` | `assets/enhanced/blender/ytree_upper.blend` | own work (D-041), all rights reserved |
| `public/enhanced/models/facade_s2.glb` | 7,708 | `c57f41608fd9fcec…` | `assets/enhanced/blender/facade_s2.blend` | own work (D-041), all rights reserved |
| `public/enhanced/models/facade_s3.glb` | 10,472 | `52dfc699f02c127f…` | `assets/enhanced/blender/facade_s3.blend` | own work (D-041), all rights reserved |
| `public/enhanced/models/checkin_island.glb` | 7,580 | `aa59ddea44c7ff75…` | `assets/enhanced/blender/checkin_island.blend` | own work (D-041), all rights reserved |
| `public/enhanced/models/checkin_desk.glb` | 9,148 | `78c8521ca44058e6…` | `assets/enhanced/blender/checkin_desk.blend` | own work (D-041), all rights reserved |
| `public/enhanced/models/checkin_gantry.glb` | 3,960 | `9dde5cc1b6fcad9f…` | `assets/enhanced/blender/checkin_gantry.blend` | own work (D-041), all rights reserved |
| `public/enhanced/models/floor_section.glb` | 180,608 | `0097ecd722715361…` | `assets/enhanced/blender/floor_section.blend` | own work (D-041), all rights reserved |
| `public/enhanced/models/ytree_upper_py1.glb` | 13,672 | `e939b5665f01f66b…` | `assets/enhanced/blender/ytree_upper_py1.blend` | own work (D-041), all rights reserved |
| `public/enhanced/models/ytree_upper_py5.glb` | 13,832 | `74517645a003a921…` | `assets/enhanced/blender/ytree_upper_py5.blend` | own work (D-041), all rights reserved |
| `public/enhanced/models/facade_s1.glb` | 9,784 | `8d248f07b724d291…` | `assets/enhanced/blender/facade_s1.blend` | own work (D-041), all rights reserved |
| `public/enhanced/models/facade_s4.glb` | 13,132 | `71273c807f1fa88d…` | `assets/enhanced/blender/facade_s4.blend` | own work (D-041), all rights reserved |
| `public/enhanced/models/facade_s5.glb` | 6,908 | `6988b1d257768bd2…` | `assets/enhanced/blender/facade_s5.blend` | own work (D-041), all rights reserved |
| `public/enhanced/models/floor_terminal.glb` | 180,556 | `b9d2cd57643029ec…` | `assets/enhanced/blender/floor_terminal.blend` | own work (D-041), all rights reserved |

Other files of the Enhanced Edition: `assets/enhanced/kit.json` (kit configuration) and the build tools in `tools/enhanced/` (own work; the Blender Python script `tools/enhanced/blender/build_kit_module.py` is GPL-3.0-or-later, LICENSE section 8). Captures in `docs/enhanced/` are real captures of this simulator (own work). Third-party software shipped with the build: the table above (Basis Universal transcoder, meshoptimizer decoder).
