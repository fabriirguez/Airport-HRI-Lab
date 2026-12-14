# Visual comparison · T4-P2 check-in sector

Date: 2026-12-02 · Status: **for review by Work and Fabricio**. Neither the 3D map nor the floorplan has been modified. Related: D-014, D-017, D-021 (open; §8–§10 contain the scale check and the recommendation).

## 1. What is compared
The current model (`floorplans/t4-p2-checkin.svg`, v1) against the available references, focusing on **the access through which the passenger enters (START-1) and the two islands of destinations CK-A and CK-B**.

| Figure | Content | Distribution |
|---|---|---|
| `docs/floorplans/comparison/t4-p2-comparison.png` (+ `.svg`) | Original diagram: proportions measured in the reference versus the current model, both with island length = 1 | Yes (original work, no pixels from the source) |
| `assets/reference-private/comparison/t12_p14_annotated_LOCAL-ONLY.png` | The T-12 p. 14 plan with R3, R4, AC-2, pillars and pixel dimensions marked | **No** (© Aena / Exterior Plus). Only on the Mac; ignored by git |
| `docs/floorplans/comparison/t12-p14-measurements.json` | Coordinates read on the reference raster (±2 px) and proposed correspondence | Yes (own measurements) |
| `docs/floorplans/comparison/t4-p2-ratios.json` | Proportions computed by `tools/floorplan/compare.ts` | Yes |

## 2. Sources used
| ID | What it allows | Limit |
|---|---|---|
| T-12 p. 14 (Aena / Exterior Plus catalog, 2122 × 1244 px raster) | The only reference with the islands, pillars and accesses drawn with measurable proportions | No scale or dimensions; advertising catalog; not distributable |
| T-02 (CRTM, «Planta segunda (salidas)») | Confirms a row of about 9–10 islands with a T-shaped end to the north, an information point between the 3rd and 4th islands from the west, and the road with the transit bus stop | Axonometric and without scale: it does not allow measuring and does not show the accesses |
| T-05 / T-06 (architectural press) | Grammar: Y-shaped pillars, roof, bamboo | No dimensions |
| OpenStreetMap | Would give a georeferenced scale | **Not consulted**: the public server was overloaded and the retry was blocked by the session's permission control. Requires your authorization (§7) |

## 3. Proposed correspondence: the same access and the same two islands
| Current model | Reference T-12 p. 14 | Reference T-02 (CRTM) | Status |
|---|---|---|---|
| I2, island of **CK-A** (west face) | **R3**, 3rd island from the west; its west face opens onto aisle R2/R3 | 3rd island of the scheme; the information point is next to it | Proposed. The identification in T-12 is unambiguous; in T-02 it depends on counting the partial island at the western end |
| I3, island of **CK-B** (east face) | **R4**, 4th island; its east face opens onto aisle R4/R5 | 4th island of the scheme | Proposed |
| I1 / I4 | R2 / R5 | 2nd / 5th | Proposed |
| Access **A-1** and START-1 | **AC-2**, 2nd of 8 accesses from the west: a passage of about 18 px through the core band, which opens onto aisle R2/R3 next to the west face of R3 | Not drawn | Proposed. **In the model A-1 is misaligned**: it lies to the left of I1, while START-1 is in aisle I1/I2 |
| Full-width security strip (D-017) | Security control centered on the north side, between F-D05 and F-D06 | Not drawn on this floor | Known difference, accepted in D-017 |

## 4. Measurements: what can be verified and what remains approximate
**Verifiable as a proportion** means that it is measured in the reference without needing a scale; the reading error is ±2 px, around 1.5% of the island pitch. No measurement in meters is verifiable with the current references.

| Measurement | Reference (T-12) | Current model | Status | Match? |
|---|---|---|---|---|
| Orientation of the islands | Perpendicular to the facade | Same | Verifiable (also in T-02) | Yes |
| Number of islands in the hall | 10 | 4 (selection, D-017) | Verifiable | Not applicable: the model is a section |
| Pitch between islands | Regular, 132 px (spread 3.5 px) | Regular, 18 m | Verifiable that it is regular | Yes (regular) |
| Y-shaped pillars: x position | Centered between islands, with the same pitch as the islands | Centered between islands, with the same pitch | Verifiable | Yes |
| Y-shaped pillars: rows | **A single row**, at mid-depth of the islands | **Six rows** (18 × 9 m grid) | Verifiable | **No** |
| Island proportion, length / width | 2.66 | 5.60 | Verifiable | **No**: the model has much narrower islands |
| Pitch / island length | 0.99 | 0.64 | Verifiable | **No** |
| Clear aisle / island width | 1.62 | 2.60 | Verifiable | **No** |
| Hall depth / island length | 1.52 | 1.93 | Verifiable | No (the model is deeper) |
| North clearance / island length | 0.29 | 0.39 | Verifiable | Approximate |
| South clearance / island length | 0.23 | 0.54 | Verifiable | **No** |
| Facade | Void band (X marks) of 0.57 × island length between the hall and the road; 8 accesses through it | Directly glazed facade with 3 accesses | Verifiable | **No** |
| Access width / pitch between islands | 0.14 | 0.22 | Verifiable | No |
| Position of the accesses | In the aisles between islands, flush with their edges | A-1 misaligned with the START-1 aisle | Verifiable | **No** |
| Any measurement in meters | — | Assumptions D-014 | **Approximate**: the plan has no scale | — |
| Heights, roof, number of counters per face | Not legible or not drawn | Assumptions D-018 | Not verifiable with these sources | — |

### Approximate meters (not verifiable) · superseded by §8
Work's review discarded the car symbol as a yardstick; the documentary scale of §8 replaces it. This table is kept as a record of the first attempt: the symbol turned out to be drawn at a larger size (about 6.4 m with the §8 scale).

As an order of magnitude, the car symbol on the road measures about 23.5 px. If it represents a passenger car of 4.2 to 4.8 m, the scale would be 0.18 to 0.20 m/px. It is a symbol, not a dimension, so these values only serve to check that the assumptions are plausible:

| Element | Approximate (car symbol) | Current model |
|---|---|---|
| Island width | 9.0–10.3 m | 5 m |
| Island length | 23.9–27.4 m | 28 m |
| Pitch between islands | 23.6–27.0 m | 18 m |
| Aisle between islands | 14.6–16.7 m | 13 m |
| Hall depth | 36.5–41.7 m | 54 m |
| Void band | 13.6–15.5 m | — |
| Access width | 3.2–3.7 m | 4 m |
| Hall from east to west (10 islands) | 230–263 m | 84 m of section |

## 5. Reading
- The relative layout of the model matches in essence: perpendicular islands, regular pitch and pillars centered between islands.
- It differs in five verifiable points: islands too narrow, pitch short relative to the island length, six rows of pillars instead of one, facade without the core band, and the START-1 access misaligned.
- None of these corrections needs a scale. It is enough to fix one assumption, the island length, and derive the rest from the measured proportions.

## 6. Options for the 3D map (not applied)
- **A. Keep the current didactic section** (D-017) and document the differences. It changes nothing and invalidates no tests.
- **B. Adopt the verified proportions with a single scale assumption.** For example, keeping the island length at 28 m: width 10.5 m, pitch 27.6 m, aisle 17.1 m, hall depth 42.6 m, void band 15.9 m, access width 3.8 m. In addition, a single row of pillars, START-1 in front of an access aligned with the CK-A aisle, and CK-A/CK-B on the islands equivalent to R3/R4. Consequences: the floorplan hash, the routes and lengths and the screenshots change; the inventory must be regenerated and the tests repeated.
- **C. Like B, but with a verifiable external scale** (§7) instead of the assumption.

## 7. Questions for Work / Fabricio
1. Is the correspondence accepted: I2 ↔ R3 (CK-A), I3 ↔ R4 (CK-B) and A-1/START-1 ↔ AC-2?
2. Option A, B or C?
3. Scale source for C:
   - OpenStreetMap (public Overpass query; it needs your explicit authorization because the session blocked it);
   - an official dimensioned Aena plan;
   - a measurement in the terminal itself;
   - or keep the car symbol as a declared approximation.
4. Keep the continuous security strip (D-017) or switch to a centered block as in T-12?
5. Add the information point at the relative position from T-02, next to R3?

## 8. Documentary scale check (Work's review of 671eed7)
**Work decisions already adopted:**
- AC-2 is the entrance, and R3 and R4 are the islands of destinations A and B, with the simulator's own labels.
- The security control is represented as a central reference at the back.
- The information point goes next to R3 as an approximate landmark.
- The row of pillars is described as what appears drawn in the consulted sector.

**Planned source, not available.** The «Terminal level +2» sheet (`2642_0441_3`, p. 3) returns 404 on 2026-12-02. The varlamov.me URL redirects to teletype.in and ends in an error, and no other copy was found (T-15). The scale is therefore obtained from two published measurements of the check-in building and checked against the published structural modulation.

| Step | Points in T-12 p. 14 (raster px, wall axis) | Published distance | Scale |
|---|---|---|---|
| A · length | West (416.3) and east (1705.5) walls of the check-in hall: 1289.2 px | 350 m (1,148 ft), check-in building (T-14, Dragados) | **0.27149 m/px** (reading ± 0.26%) |
| B · depth, independent axis | North (573.5) and south (780.5) walls: 207 px | 57 m (187 ft), same building (T-14) | **0.27536 m/px** (reading ± 1.62%) |
| Observed range across axes | Difference between A and B: 1.42%. It exceeds the reading uncertainty of axis A, so it is attributed to the wall identification assumption, not to the reading | — | **0.27149–0.27536 m/px** |
| Reference value | Mean of A and B weighted by their reading uncertainty. It is not an interval: distances are bounded with the per-axis range | — | 0.2716 m/px |
| C · independent cross-check | Pitch of the drawn Y-shaped pillars: 132.1 px = **35.9 m** | Struts spaced 18 m apart longitudinally; 9 × 18 m structural module (T-13, Lamela, *Informes de la Construcción* 54(479), 2002) | 35.9 m = **1.99 × 18 m** |

**Two distinct uncertainties, published separately** (`docs/floorplans/comparison/t4-p2-scale.json`):
- **Reading** (random, per axis): ±2 px per line, combined in quadrature for the two lines of each measurement, plus ±0.5 m of rounding in the published figure. The result is ±0.26% on axis A and ±1.62% on axis B.
- **Wall identification** (systematic): the assumption that the hall walls in T-12 are those of the 350 × 57 m building. Its effect is the **observed range across axes, from 0.27149 to 0.27536 m/px**. The reading does not cover it: the previous version of this document claimed that ±0.7% covered both scales, and that is not true, because 0.2716 + 0.0019 = 0.2735 < 0.27536.
- **Per element:** two ranges are given. One with the two observed scales, and another that adds the reading of the element's two edges (±0.77 m).
- The raster is placed in the PDF without distortion: 2.7777 and 2.7763 px/pt.

**Assumptions of the identification**, to be kept in mind:
1. The «Vestíbulo de Facturación» rectangle in T-12 corresponds to the 350 × 57 m check-in building.
   - In favor: the A/B agreement and the text of T-13, according to which each functional module is separated from the next by a «cañón».
   - In T-12, the north and south bands are marked with X marks, which in architectural drawing usually indicate voids. That is why the "core band" is now called the **void band**: it is an interpretation, not a fact.
2. T-12 is a commercial catalog published after 2006 and may simplify the plan. The interior layout of the islands may have changed since the opening.
3. Cross-check C does not set the scale, it only confirms it. The pillar symbols appear every 36 m, twice the 18 m module. They are described as **drawn**, without claiming how many supports there actually are.

## 9. Conclusion: **C**
The references have sufficient detail. Two published dimensions on independent axes give scales between 0.27149 and 0.27536 m/px (a 1.4% difference) over the same points of the plan, and the published structural modulation confirms the order of magnitude: the drawn pillars fall between 1.99 and 2.02 × 18 m. **C** is recommended. If one prefers not to depend on the identification in assumption 1, the alternative is **B** with an island length of 36.5 m: it produces the same measurements, but declared as an assumption.

### Proposed measurements (meters)
"Range" column: the first interval uses the two observed scales; the second adds the reading of the element's two edges.

| Element | Measured (px) | Range | Proposed | Basis |
|---|---|---|---|---|
| Pitch between islands | 132.1 | 35.85–36.36 · 35.1–37.1 | **36** | = 2 × 18 m (T-13) |
| Island length (N–S) | 134.0 | 36.38–36.90 · 35.6–37.7 | **36.5** | T-12 × scale |
| Island width | 50.4 | 13.68–13.88 · 12.9–14.7 | **14** | T-12 × scale |
| Aisle between islands | — | 22.2 | **22** | pitch − width |
| Hall depth | 207 | 56.2–57.0 · 55.4–57.8 | **57** | published (T-14) |
| North / south clearance of the islands | 40.5 / 32.5 | 11.0–11.2 / 8.8–9.0 · 10.2–11.9 / 8.1–9.7 | **11 / 9.5** | adjusted to add up to 57 |
| South void band | 75.5 | 20.5–20.8 · 19.7–21.6 | **20.5** | T-12 × scale |
| Width of **AC-2** (specific reading) | 19.0 | 5.16–5.23 · 4.4–6.0 | **5** | T-12 × scale |
| Mean width of the 8 accesses (reference) | 18.1 | 4.92–4.99 · 4.2–5.8 | — | T-12 × scale |
| Drawn Y-shaped pillars | 1 row | every 35.86–36.38 | **single row every 36 m, on the aisle axis, at mid-depth** | as they appear drawn |
| Modeled section | R2–R5 | 527 px ≈ 143 | **144 × 57 m + 20.5 m band** | 4 pitches |

**Location of the mission elements** (proposal; origin at the axis of aisle R1/R2 and the north wall):
- **Entrance:** AC-2, at x 41.5–46.5 m.
- **START-1:** at (44, 54), at the mouth of the access.
- **Robot:** waits at (44, 51.5).
- **Destination A:** west face of R3, at y 14–18.
- **Destination B:** west face of R4, at y 43–47. B moves to the west face so that the robot's routes to A and B have the same length (35.5 and 35.6 m with the simulator's A*; passenger 38.0 and 38.1 m), as Maestro §2 requires («fijar la longitud de ruta entre condiciones»). The exact face is a didactic decision.
- **Information point:** at (65, 40), next to R3 (approximate, T-02).
- **Security control:** reference at the back, in the center of the hall, which coincides with the east edge of the section (x ≈ 144 m). The nearest passage with an arrow is at x ≈ 121 m.

Figure: `docs/floorplans/comparison/t4-p2-proposal-C-figure.png`. The semantic plan of the proposal is `t4-p2-proposal-C.svg`, with its inventory and routes; it is not the active map.

## 10. To close D-021
1. C with the proposed measurements, or B with an island length of 36.5 m?
2. Destination B on the west face of R4, with equal routes, or on the east face, as in the current model (about 70 m of route)?
3. After the decision: replace the active floorplan with the proposal, regenerate inventory, plan and scene, repeat the tests and update the screenshots (next block).

## 11. Closure of D-021 (2026-12-02)
Work approved C as an **estimated documentary scale**, with CK-B on the west face of R4 to equalize the routes. AC-2 as the entrance, A on the west face of R3, and T-15 as a pending source are kept. Before closure, two points of §8–§9 were corrected:
- The scale range is published per axis (0.27149–0.27536 m/px), separating the reading uncertainty from the wall identification assumption.
- The access width is given with the specific reading of AC-2 (19 px) and, separately, with the mean width of the accesses (18.1 px).
