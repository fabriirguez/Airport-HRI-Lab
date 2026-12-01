# assets/MANIFEST.md — Inventario de assets y licencias

Regla: ningún archivo de terceros entra en el repositorio sin fila en esta tabla. Los assets grandes se descargan a `assets/downloads/` (ignorado por git) mediante `npm run assets:fetch` (Fase 1) y se documenta su origen aquí.

| Archivo / carpeta | Origen | Licencia | Atribución requerida | Uso | Fuente (SOURCE_REGISTER) |
|---|---|---|---|---|---|
| `reference/crtm_t4_plano_zonal_2020-04.png` | Render (macOS sips) del PDF "Plano zonal Metro Aeropuerto T4", © Consorcio Regional de Transportes de Madrid, abril 2020 | Documento público del portal de transparencia del CRTM; uso exclusivamente como referencia interna de diseño, no se redistribuye en la app | Sí, si se reproduce | Referencia de esquema de plantas | T-02 |

| `reference/press/2026-05-19_hankyung_IIAC_guide-patrol-robot.jpg` | Hankyung 2026-05-19, foto cedida por Incheon International Airport Corporation | © IIAC / Hankyung. **Referencia privada**; no redistribuir, no incluir en la app ni en `public/` | — | Observación morfológica del robot de guía y patrulla | S-08 |
| `reference/press/2026-05-18_asiae_IIAC_self-checkin-robot.jpg` | The Asia Business Daily 2026-05-18, foto cedida por IIAC | © IIAC / Asiae. Referencia privada | — | Familia de diseño (robot self check-in) | S-02 |
| `reference/press/2026-05-18_kyeonggi_IIAC_self-checkin-robot.jpg` | Kyeonggi Ilbo 2026-05-18, foto cedida por la operadora | © IIAC / Kyeonggi. Referencia privada | — | Idem | S-09 |

Imágenes de Aena (galería de prensa, T-10): **no se copian** al repositorio por el aviso legal de Aena (T-11); se consultan en línea y se citan por URL.

Pendientes de evaluación (no descargados): Kenney Furniture Kit (CC0, A-01), Quaternius Ultimate Furniture / Background Posed Humans (CC0 declarada, A-02), Poly Haven props (CC0, A-03). Ver `docs/research/ASSETS_3D.md`.
