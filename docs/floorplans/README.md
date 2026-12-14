# Floor plan figures (original drawings)

Review figures of the T4-P2 sector generated during development. They do not embed third-party images. The SVG is always the source; each one is written by a script in `tools/floorplan/` from the floor plan and from the simulator's own navigation.

| Figure | SVG source | Generator |
|---|---|---|
| Plan with inventory and grid | [t4-p2-checkin-plan.svg](t4-p2-checkin-plan.svg) | `tools/floorplan/render.ts` (`npm run floorplan:render`) |
| Robot and passenger routes | [t4-p2-checkin-routes.svg](t4-p2-checkin-routes.svg) | `tools/floorplan/figure.ts` (`npm run floorplan:figure`) |
| Comparison with the T-12 proportions | [comparison/t4-p2-comparison.svg](comparison/t4-p2-comparison.svg) | `tools/floorplan/compare.ts` |
| Proposal C figure | [comparison/t4-p2-proposal-C-figure.svg](comparison/t4-p2-proposal-C-figure.svg) | `tools/floorplan/proposal.ts` |

**PNG previews.** All four figures have a PNG next to their SVG. Those PNGs were rasterized outside the repository and the step was not recorded (phase A audit, §2).

In phase D it was checked, without regenerating them, that each PNG corresponds to its SVG. To do so, each SVG was rasterized in Chrome at the size of its PNG and the two were compared pixel by pixel:
- ink IoU between 0.982 and 0.999;
- mean gray difference below 0.15 out of 255.

The result is in [docs/technical/validation/floorplan-previews.json](../technical/validation/floorplan-previews.json) and the tool is `tools/docs/audit/floorplan-previews.ts`. The engineering drawings of the terminal (A3, with scale and title block) are in [docs/technical/t4/](../technical/t4/README.md).
