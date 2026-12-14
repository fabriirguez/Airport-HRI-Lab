# Phase 1 · Block 1 — T4-P2 check-in sector and navigation map

Date: 2026-12-01 · Status: **delivered for visual review in Work** (agreed stop before building the 3D scene). Authorization: D-013 v0.2 approved; scope limited to drawing, inventory, grid and tests. Revision 2 (after Work's audit of `9606521`): §7.

**Didactic section inspired by the relative layout of T4-P2.** It is not a cutout of a drawing (D-017).

## 1. What is simulated (plan view)
`docs/floorplans/t4-p2-checkin-plan.png` (and `.svg`), generated from `src/data/floorplans/t4-p2-checkin.json`, which in turn is compiled from the self-made SVG `floorplans/t4-p2-checkin.svg`.

| Element | Provenance | Detail |
|---|---|---|
| Rectangular sector of the check-in hall, islands perpendicular to the facade in a row, security checkpoint at the back, three accesses from the roadway | **Documented relative position** (T-12 Aena/Exterior Plus catalog p. 14; T-02 CRTM) | Marked on the drawing with a blue/violet stroke |
| Dimensions of the sector (84 × 60 m), islands of 5 × 28 m with an 18 m pitch, 18 × 9 m pillar grid (r 0.6 m), width of the accesses, facade | **Assumptions** (D-014, D-004) | Violet stroke (= documented position with assumed dimension) |
| Counters `CK-A` (island I2, west face), `CK-B` (I3, east), `CK-C` (I4, west); wait zones (r 1.5 m) and robot stop points; `START-1` next to access A-1; didactic obstacles (carts, seats, queue barrier); landmark `POI-INFO-1` | **Didactic** (D-014, D-016) | Dashed orange stroke |

Full inventory (57 elements, 3 physical counters) in `docs/floorplans/t4-p2-checkin-inventory.md`, with provenance and whether it blocks navigation. Floorplan hash: `5712fcae0f63…` (revision 2).

## 2. Where the robot moves
- Occupancy grid of 336 × 240 cells of 0.25 m derived from the same JSON; obstacles inflated by 0.602 m (footprint radius 0.275 + clearance 0.15, assumptions D-005, + discretization margin 0.177 m; revision 2). The four islands block, including `I1` and `I4`, which are not destinations.
- 8-connected A* without corner cutting, deterministic, with line-of-sight smoothing that preserves the clearance.
- Example route `START-1 → parada de CK-A` (to the stop of CK-A): **34.14 m, 4 vertices** (revision 2; previously 33.97 m), runs through the aisle between I1 and I2, going around pillars and the queue barrier (visible on the drawing).

## 3. How destinations are added
`src/data/scenarios/t4-p2-checkin.scenario.json` lists the selectable destinations (`CK-A`, `CK-B`) as a subset of the physical counters. `CK-C` exists on the drawing (dashed gray frame) and the test adds its entry in configuration only: it appears as a destination, has a wait zone and a valid route. An ID that is not a physical counter is rejected. The selector and export test is left for when the application exists.

## 4. Tests executed (`npm test`, vitest 5.1.2, Node 23.7)
| Suite | Tests | Criteria |
|---|---|---|
| `floorplan.compile` | 6 | M-1 mandatory provenance, M-2 determinism and hash, zod schema, committed JSON = SVG, nonexistent island rejected |
| `nav.grid` | 8 | M-18/F1-15 inventory ↔ grid (each obstacle blocks its centroid; non-destination islands included; start, wait zones and stops free; sampled minimum clearance), routes to CK-A and CK-B with clearance, determinism, M-14 partial (CK-C via configuration), invalid destination rejected |
| `nav.fixtures` | 6 | M-16 straight passage of 0.6 m with no route and of 1.5 m with a route through the gap; L-turn of 2.0 m traversable and of 0.6 m not; M-17 point free but enclosed inside the perimeter ⇒ no route |
Result at `9606521`: 20/20; after revision 2: **31/31** (see §7). `npm run typecheck` (tsc 5.9, strict): no errors. `npm run floorplan:build` regenerates the JSON, inventory and drawing.

## 7. Revision 2 · response to Work's audit of 9606521
**Spatial correspondence.** Islands I1–I4 do not correspond to an identifiable cutout of T-12 p. 14: the page shows a row of about ten islands without scale and the security checkpoint as a central block, whereas the SVG takes four islands with an assumed pitch and a continuous security strip. For that reason no local comparison is produced; drawing, inventory, SVG and this report are labeled «sección didáctica inspirada en la disposición relativa de T4-P2» ("didactic section inspired by the relative layout of T4-P2") (D-017). The dimensions remain assumptions.

**Route smoothing.** Work's case reproduced (2×2 grid, origin (0,0), destination (1,1), cell (0,1) blocked): `lineOfSight` returned `true` from origin to destination and `false` on the way back, and `smoothPath` removed the step through (1,0). Cause: on a diagonal step the traversal checked the lateral cell in x and the diagonal one, but not the lateral cell in y. Fix:
- `lineOfSight` rewritten as an exact cell traversal in integer arithmetic; on an exact crossing through a corner it requires both lateral cells to be free, the same rule A* applies to diagonal steps (which does not change). It is symmetric by construction.
- Clearance along the segments, not only at the vertices: a free cell only guaranteed clearance at its center. The grid is now inflated with radius 0.275 + clearance 0.15 + discretization margin (half the cell diagonal, 0.177 m) = 0.602 m, so that **any point** of a free cell is ≥ 0.425 m from every obstacle. Every segment accepted by `lineOfSight` and every A* step traverses only free cells.
- On this drawing the old route did not violate the clearance (wide aisles; minimum 0.494 m versus 0.425 m), but the guarantee had not been demonstrated.

New tests (`nav.los`, 9 cases, and 2 in `nav.grid`): Work's 2×2 case and its mirror, both directions; smoothing preserves (1,0); symmetry on 20 pseudo-random grids × 200 pairs (0 discrepancies); diagonal with one lateral cell blocked; grazing segment accepted; clearance sampled every 2 cm along the smoothed and unsmoothed routes to CK-A, CK-B and CK-C. Against the code of `9606521`, 6 of the 9 `nav.los` cases fail; with the fix they all pass.

Regenerated example route: START-1 → stop of CK-A, **34.14 m, 4 vertices** (previously 33.97 m). Floorplan hash: `5712fcae0f63…` (changes because of the D-017 labels). Result: **31/31** tests, typecheck with no errors.

## 5. Limitations
- All dimensions are assumptions; the scale of the SVG is declared with `data-assumption="D-014"`.
- 13 m aisles between islands: in the real T4 the queues narrow them; if narrow passages are to be forced, barriers are added in `nav-blocked` (test M-16 already covers the case).
- No 3D scene yet (agreed stop); the render is 2D.
- `npm install` requires `--legacy-peer-deps` with npm 11.4 because of a peer-resolution failure of vitest 5 (documented in the README).

## 6. Next step after the visual review
Procedural 3D scene from the same JSON (F1-4…F1-7), adjusted robot, cameras and full mission, according to `docs/ROADMAP.md`.
