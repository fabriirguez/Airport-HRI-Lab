# Phase 1 · Block 3 — Activation of drawing v2 (D-021)

Date: 2026-12-02 · Status: **delivered for map review** (the robot design does not change, so the map can be evaluated on its own).

## 1. What changes
- **Active drawing v2:** `floorplans/t4-p2-checkin.svg`, replacing the didactic v1. The v1 is frozen in `docs/floorplans/comparison/t4-p2-checkin-v1.json` for the historical comparator. Contents:
  - Sector of 144 × 57 m with islands R2–R5 from T-12, with in-house labels I1–I4 (14 × 36.5 m, 36 m pitch, 22 m aisles).
  - A single row of Y-shaped pillars, as they appear in the drawing.
  - Void band to the south, 20.5 m wide, with the bridge of entrance **AC-2** (5 m).
  - START-1 at the mouth of AC-2.
  - **A** on the west face of R3 (I2), **B** on the west face of R4 (I3) and CK-C on I4 as an extensibility test.
  - Information point next to R3 (approximate, T-02) and security checkpoint as a central reference at the back.
  - Estimated documentary scale C: per-axis range from 0.27149 to 0.27536 m/px.
- **Scenario:** the robot waits at (44, 51.5), 2.5 m from START-1, facing the passenger.
- **Regenerated from the same SVG:** the JSON (hash `1c6707e1dba8…`, 32 elements, 3 counters), the inventory, the 2D drawing and the routes figure.
  - The inventory and the 2D drawing now take the title and description from the SVG itself.
  - The legend of the 2D drawing describes the elements of v2.
- **3D scene** (procedural, from the JSON):
  - The void band is shown as a dark void with glass railings, and the AC-2 bridge as an entrance.
  - The «Control de seguridad» ("Security checkpoint") sign hangs at the back, in the center.
  - The general check-in sign is placed relative to START-1, and the light strips pass over the void band.
  - The researcher's isometric view is adjusted to the size of the sector.
  - **The robot does not change.**
- **Navigation:** routes start at the exact origin position and end at the exact destination point, not at the center of the cell. Previously the robot could stop up to about 0.18 m farther from its stop; in v2 the stop test detected it (0.258 m versus 0.25). The added segments stay within the free start and end cells, so the clearance guarantee does not change.

## 2. Final routes (simulator A*; radius 0.275 m + clearance 0.15 m)
| Destination | Robot (from its waiting position) | Passenger (from START-1 to the center of the zone) |
|---|---|---|
| A · west face of R3 | **35.87 m** | 38.37 m |
| B · west face of R4 | **35.95 m** | 38.43 m |

The difference between A and B is 0.08 m. Values in `docs/floorplans/t4-p2-checkin-routes.json`.

## 3. Figures for the review
| File | What it shows |
|---|---|
| `docs/screenshots/b3-view-from-AC-2.png` | **View from the AC-2 bridge** toward the hall, with the robot waiting |
| `docs/floorplans/t4-p2-checkin-routes.png` | **Drawing with both routes and their lengths**, entrance, start, destinations, information and security checkpoint |
| `docs/floorplans/t4-p2-checkin-plan.png` | 2D drawing with non-traversable cells and visual inventory |
| `docs/screenshots/b3-passenger-kiosk-choose.png`, `b3-passenger-guiding.png`, `b3-passenger-full-route-at-counter-A.png` | Passenger's perspective during the mission |
| `docs/screenshots/b3-researcher-robot-arrived.png`, `b3-researcher-session-switch.png`, `b3-researcher-session-closed.png` | Researcher view |
The block 2 screenshots (`b2-*`) are kept as a record of the previous map.

## 4. Tests repeated
| Command | Result |
|---|---|
| `npm run typecheck` | no errors |
| `npm test` | **66/66**. The compiler tests, the rectification test and the contour clearance test were adapted to v2; clearance is now also checked with polygonal contours |
| `npm run e2e` | **9/9** on the production build: decisive test, full keyboard walkthrough at ×1 and JSON downloaded from the researcher, single session, window close with download, hidden window, observe without moving, researcher view, **view from AC-2** and screen from afar |

## 5. Limitations
- The measurements are documentary estimates (C), not official dimensions; T-15 is still pending.
- The sector is a cutout of the hall: the east and west cuts are shown as translucent partitions.
- No performance measurement on the M2 (F1-14); the scene is larger than in v1.
- The robot keeps the Phase 0 archetype, as requested.
