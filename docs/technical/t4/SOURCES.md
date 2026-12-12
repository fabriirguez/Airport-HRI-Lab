# T4-P2 · sources and permissions

What is taken from each source for the terminal documentation, and with what permission. The identifiers refer to [SOURCE_REGISTER.md](../../../SOURCE_REGISTER.md); the decisions, to [DECISIONS.md](../../../DECISIONS.md).

| Source | What is used | What is not used | Reproduction in these sheets |
|---|---|---|---|
| **T-12** · Aena / Exterior Plus, catalog «Soportes Aeropuerto Madrid Barajas», p. 14 | **Our own measurements** in pixels of the raster (islands R1–R10, hall walls, row of pillar symbols, core band, accesses AC-1…AC-8, security checkpoint sign), stored in [t12-p14-measurements.json](../../floorplans/comparison/t12-p14-measurements.json) | The image, the advertising displays and any sign or graphic | **None.** T4-001 and T4-010 are our own drawings made with our own numbers. The raster stays in `assets/reference-private/`, outside Git |
| **T-11** · Aena, legal notice | It forbids reproducing or adapting Aena's texts, designs and images without written authorization | — | That is why no Aena image or drawing is included |
| **T-14** · Dragados, project sheet | Check-in building of 350 × 57 m: it sets the scale of the measurements (0.27149–0.27536 m/px, reference 0.2716; D-021) | Number of counters and other data not used in the model | Only the figure, cited |
| **T-13** · Lamela (2002), *Informes de la Construcción* 54(479) | Structural grid of 9 × 18 m and struts every 18 m: scale cross-check (spacing of the drawn pillars ≈ 2 × 18 m) and 18 m period of the roof wave | Actual geometry of the roof (72 m gull-wing beams every 9 m) and of the façade (9 m module): **not reproduced**; see the differences in [DIMENSIONS.md](DIMENSIONS.md) | Only the figures, cited |
| **T-02** · CRTM, Metro Aeropuerto T4 zone map | Approximate location of the information point (POI-INFO-1, "mixed" provenance) | — | None |
| Own measurements and scale · [t4-p2-scale.json](../../floorplans/comparison/t4-p2-scale.json), [t4-p2-checkin-routes.json](../../floorplans/t4-p2-checkin-routes.json) | Ranges of each measurement and reference route lengths (D-021, D-022) | — | Tables of T4-001 and T4-010; route check in T4-009 |
| Simulator code (`7976663`) | All the drawn and exported geometry, the check-in configuration (numbering, airlines and fictitious flights) and the navigation | — | Own |

## Simulation assumptions

The heights (islands, spines, walls, façade), the roof (13 ± 1.4 m), the Y-shaped trees, the color of the pillars, the check-in furniture, the counter numbering, the airlines and the flights **do not come from any source**: they are simulation assumptions recorded in D-018, D-028 and D-029. [DIMENSIONS.md](DIMENSIONS.md) marks them with the class «supuesto» ("assumption").

## Images

All the images in this folder and on the sheets are our own: renders of the simulator scene (WebGL), Blender renders of the exported model and application screenshots. There are no third-party photographs or drawings.
