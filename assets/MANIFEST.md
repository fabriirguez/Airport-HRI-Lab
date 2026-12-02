# assets/MANIFEST.md — Inventario de assets y licencias

Regla: ningún archivo de terceros entra en el repositorio sin fila en esta tabla. Los assets grandes se descargan a `assets/downloads/` (ignorado por git) mediante `npm run assets:fetch` (Fase 1) y se documenta su origen aquí.

| Archivo / carpeta | Origen | Licencia | Atribución requerida | Uso | Fuente (SOURCE_REGISTER) |
|---|---|---|---|---|---|
| `reference-private/crtm_t4_plano_zonal_2020-04.png` (**solo local**, no publicado) | Render (macOS sips) del PDF "Plano zonal Metro Aeropuerto T4", © Consorcio Regional de Transportes de Madrid, abril 2020 | Documento público del portal de transparencia del CRTM; uso exclusivamente como referencia interna de diseño, no se redistribuye en la app | Sí, si se reproduce | Referencia de esquema de plantas | T-02 |

| `reference-private/press/2026-05-19_hankyung_IIAC_guide-patrol-robot.jpg` (**solo local**) | Hankyung 2026-05-19, foto cedida por Incheon International Airport Corporation | © IIAC / Hankyung. **Referencia privada**; no redistribuir, no incluir en la app ni en `public/` | — | Observación morfológica del robot de guía y patrulla | S-08 |
| `reference-private/press/2026-05-18_asiae_IIAC_self-checkin-robot.jpg` (**solo local**) | The Asia Business Daily 2026-05-18, foto cedida por IIAC | © IIAC / Asiae. Referencia privada | — | Familia de diseño (robot self check-in) | S-02 |
| `reference-private/press/2026-05-18_kyeonggi_IIAC_self-checkin-robot.jpg` (**solo local**) | Kyeonggi Ilbo 2026-05-18, foto cedida por la operadora | © IIAC / Kyeonggi. Referencia privada | — | Idem | S-09 |

Imágenes de Aena (galería de prensa, T-10): **no se copian** al repositorio por el aviso legal de Aena (T-11); se consultan en línea y se citan por URL.

## Carpeta privada `assets/reference-private/` (ignorada por git desde 2026-12-01)
| Archivo | Origen | Nota |
|---|---|---|
| `press/2026-05-18_IIAC_press-release_attachment1_guide-patrol-robot.jpg` (6000×4002) | Adjunto 1 del comunicado S-01 (`/bbs/co_ko/84/84705/download.do`) | © IIAC. Referencia morfológica del robot. |
| `press/2026-05-18_IIAC_press-release_attachment2_self-checkin-robot.jpg` | Adjunto 2 de S-01 | © IIAC. |
| `aena_exteriorplus_soportes_MAD_p14_T4_facturacion_P2.png` | Render de la p. 14 de T-12 | © Aena / Exterior Plus. Calco de posición relativa. |
| `iiac_seo_2026_slide12_guide-patrol-robots.png` | Render de la p. 21 de S-10 | © IIAC. |
| `t12_p14_plan_raster_2122x1244.jpeg` | Raster embebido en la p. 14 de T-12, extraído con PyMuPDF | © Aena / Exterior Plus. Base de las medidas de la comparación visual. |
| `comparison/t12_p14_annotated_LOCAL-ONLY.png` | Raster anterior con anotaciones propias (R3, R4, AC-2, pilares, cotas en px) | © Aena / Exterior Plus + anotaciones. Solo uso local. |
Se vuelven a descargar por URL (SOURCE_REGISTER) si se pierden.

## Declaración sobre el historial de git (revisión pedida por Work, 2026-12-01; actualizada en la publicación en GitHub)
- **Repositorio publicado (github.com/fabriirguez/Airport-HRI-Lab, privado):** su historial se generó con `git filter-repo` a partir del repositorio local original excluyendo `assets/reference/press/` y el render del CRTM. **Ningún commit publicado contiene imágenes de terceros**; se comprobó con `git log --all --name-only` sobre todo el historial enviado. Correspondencia de commits: `d47255f → 831048e`, `ebc55b5 → d5b5a46`, `ed585d9 → 73f411f`.
- **Repositorio local original** (`~/Projects/Airport-HRI-Lab`, sin remoto): conserva el historial completo con las imágenes. No se reescribe ni se publica.
- **Material de terceros en local:** todo está en `assets/reference-private/` (ignorado por git) y se re-descarga por las URL de `SOURCE_REGISTER.md`. Nada de terceros entra en `public/` ni en el árbol tracked.
- **Regla permanente (D-015, aplicada):** el remoto solo recibe enlaces, procedencia y observaciones de las referencias de terceros, nunca los archivos.
- **Criterio M-10 ampliado:** test que falla si `git ls-files` contiene archivos de imagen bajo `assets/reference*/` o `public/` no declarados como propios en este manifiesto, más revisión manual del historial antes de compartir.

Pendientes de evaluación (no descargados): Kenney Furniture Kit (CC0, A-01), Quaternius Ultimate Furniture / Background Posed Humans (CC0 declarada, A-02), Poly Haven props (CC0, A-03). Ver `docs/research/ASSETS_3D.md`.
