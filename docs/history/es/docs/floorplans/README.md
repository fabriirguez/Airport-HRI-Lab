# Figuras del plano (dibujos propios)

Figuras de revisión del sector T4-P2 generadas durante el desarrollo. No incrustan imágenes de terceros. El SVG es siempre la fuente; cada uno lo escribe un script de `tools/floorplan/` a partir del plano y de la navegación del propio simulador.

| Figura | Fuente SVG | Generador |
|---|---|---|
| Planta con inventario y rejilla | [t4-p2-checkin-plan.svg](t4-p2-checkin-plan.svg) | `tools/floorplan/render.ts` (`npm run floorplan:render`) |
| Rutas del robot y del pasajero | [t4-p2-checkin-routes.svg](t4-p2-checkin-routes.svg) | `tools/floorplan/figure.ts` (`npm run floorplan:figure`) |
| Comparación con las proporciones de T-12 | [comparison/t4-p2-comparison.svg](comparison/t4-p2-comparison.svg) | `tools/floorplan/compare.ts` |
| Figura de la propuesta C | [comparison/t4-p2-proposal-C-figure.svg](comparison/t4-p2-proposal-C-figure.svg) | `tools/floorplan/proposal.ts` |

**Vistas previas PNG.** Las cuatro figuras tienen un PNG junto a su SVG. Esos PNG se rasterizaron fuera del repositorio y el paso no quedó registrado (auditoría de la fase A, §2).

En la fase D se ha comprobado, sin regenerarlos, que cada PNG corresponde a su SVG. Para ello, cada SVG se rasterizó en Chrome al tamaño del PNG y se compararon píxel a píxel:
- IoU de la tinta entre 0,982 y 0,999;
- diferencia media de gris inferior a 0,15 sobre 255.

El resultado está en [docs/technical/validation/floorplan-previews.json](../technical/validation/floorplan-previews.json) y la herramienta es `tools/docs/audit/floorplan-previews.ts`. Los planos de ingeniería de la terminal (A3, con escala y cajetín) están en [docs/technical/t4/](../technical/t4/README.md).
