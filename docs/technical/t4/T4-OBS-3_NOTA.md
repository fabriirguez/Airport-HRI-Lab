# Note T4-OBS-3 · raised block signs without text (check-in scenario)

To: Claude Desktop (academic report and presentation) and anyone using the check-in screenshots. **Informational note: it does not change the original academic report or the simulator.**

## What happens

The two raised block signs, hanging over the aisle in front of counters **796–799** (island R3) and **840–843** (island R4), **do not show their text**. Only the dark frame is visible.

Cause, measured on the geometry: the two textured faces of the sign lie on the mid-plane of the frame, inside its box, which is 0.04 m thick:
- block 796–799: faces at z = 14.850 m; frame from 14.830 to 14.870 m;
- block 840–843: faces at z = 43.650 m; frame from 43.630 to 43.670 m.

The frame is opaque, so it hides the text from both sides. Code: `src/scene/Checkin.tsx`, `BlockSignage`, line 70. It looks the same in the actual component rendered with WebGL and in Blender: [WebGL render](../renders/webgl/t4_facturacion_ck-a.jpg), [Cycles render](../renders/cycles/t4_facturacion_ck-a_cycles.jpg) and sheet [T4-007](sheets/T4-007.pdf). Full measurements in [OBSERVATIONS.md](OBSERVATIONS.md).

## Which versions it affects

- **Yes:** the check-in scenario since it has existed (commit `d63cb71`, 2026-12-03, decision D-028) up to the final version `7976663` (tag `final-2026-12-11`, `appVersion` 0.4.0-b9). The geometry of the sign has not changed since `d63cb71`.
- **No:** the A/B scenario, which has no check-in furniture.
- **No:** version `8a91a40`, which the academic report uses for its cases and which has no check-in furniture at all.
  - *Phase D clarification (2026-12-12):* in `8a91a40` only the passenger and researcher views exist. The inspection (C01), operator (C09) and replay (C10) views do not exist in `8a91a40`: they were added in blocks 8, 9 and 10 (`c3346df`, `58df637`, `16f146e`) and are in the final version `7976663`. This is checked with `git show 8a91a40:src/main.tsx` and with the commit that added each view ([docs/ARCHITECTURE.md §14](../../ARCHITECTURE.md#14-mapping-of-cases-c01c10)). *Corrected in D6: it previously said "only exist in `7976663`".*
  - Therefore, the screenshots of those three views cannot come from `8a91a40`.

## What is visible

In the same version and the same scenario, the participant has:
- the **departures board** at the entrance of the AC-2 aisle, with flight, airline, counters and island (ZM 2041 → 796–799 · Island R3);
- the **number strips** over each counter (796–799 in teal, «Abierto» ("Open"));
- the **island header signs** («Isla R3 · Mostradores 780–829» ("Island R3 · Counters 780–829"));
- the **floor mark** of the wait zone, with «Mostradores 796–799» ("Counters 796–799");
- the robot's **screens and pennant**.

## Possible effect on wayfinding

**There is no evaluation data that measures it.** What can be said without data:
- One of the planned redundant signals is missing: the one that identifies the block from the aisle, at medium distance, before reaching the number strips.
- **With the robot guiding**, the robot leads to the queue entrance; the missing signal plays no part in the route.
- **Searching without help**, the person depends on the board, the island signs and the number strips. They may have to come closer to confirm the block.

No usability result should be attributed to this defect.

## Affected screenshots

Package `medios-7976663-facturacion` (visual identification, not measured):
- **F03** and **F06:** in the background, under the departures board, a dark rectangle without text is visible. It is where the sign of block 796–799 should be seen from a distance.
- **F00:** the signs appear as small dark panels over the aisles.
- **F07 and F08:** the sign is out of frame.

## Recommendation for the academic report and the presentation (without modifying the original academic report now)

1. Do not describe the raised block signs as legible. If check-in signage is discussed, cite the departures board, the number strips, the island signs and the floor mark.
2. If F03 or F06 are used, the figure caption should not attribute any text to the dark rectangle.
3. If it is mentioned as a known limitation of the final version, use the identifier T4-OBS-3 and refer to `docs/technical/t4/OBSERVATIONS.md`. It is a documented and uncorrected visual defect, because the delivered version is not modified.
