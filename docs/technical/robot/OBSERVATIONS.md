# Compañero · technical observations (uncorrected)

The delivered version (`final-2026-12-11`, `7976663`) **is not modified**. These observations were measured on the implemented geometry and are documented as possible future improvements. Measurements: [data/companero.dimensions.json](data/companero.dimensions.json). Sheet: [ROB-005](sheets/ROB-005.pdf).

| ID | Observation | Measurement | Code | Visible effect | Possible future improvement (not applied) |
|---|---|---|---|---|---|
| OBS-1 | The mast **does not touch** the housing: it starts at 1240 mm (constant `bodyTop`) and the body ends at 1220 mm. In addition, at the position of the mast the housing is rounded (radius 120 mm) | Gap measured by raycast under the base of the mast: **24.4 to 32.8 mm** | `conceptB.ts` L32 (body, height 1.10 from y = 0.12) and L53 (mast from `D.bodyTop`) | Gap visible up close and in the side views | Start the mast at the actual surface of the housing or reduce `bodyTop` to 1.22 |
| OBS-2 | The floor arc lies **behind** the robot, although the comment and the documentation say "in front" | z from **−560 to −204 mm** (the front is +Z) | `conceptB.ts` L69–L70: `RingGeometry(…, 0,15π, 0,7π)` rotated −π/2 about X, which takes +Y to −Z | While waiting and on arrival, someone approaching from the front sees the arc behind the robot (render [waiting, back](../renders/webgl/companero_waiting_back.jpg)) | Rotate the sector by π or use an initial θ of 1.15π. It affects requirement RD-3 ("floor mark"), which is met, but behind. The proposal B board inside the application itself (`?view=robot-concepts&board=B`) also says «delante del robot» ("in front of the robot") ([screenshot](../renders/app/app_robot-concepts_board-B.jpg)) |
| OBS-3 | The comment says that the front screen is «slightly tilted», but the panel is **vertical** | Rotation of the panel group: (0, 0, 0) | `conceptB.ts` L40–L42 | None (the next comment says «vertical screen») | Fix the comment |

Other differences from the design constants, which are not defects:
- **Depth:** `B_DIMENSIONS.depth` is 420 mm, but the effective depth is **450 mm** because the grip protrudes 30 mm beyond the ring.
- **Footprint:** the maximum radius of the geometry in plan, without the arc, is **273.6 mm**, within the 275 mm navigation footprint. `tests/unit/robotConcepts.test.ts` checks it vertex by vertex.
- **Arc:** the floor arc (R 450–560 mm) protrudes beyond that footprint. It is a signal on the floor and does not take part in collision.
