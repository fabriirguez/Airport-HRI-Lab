# Study: reusable 3D models and licenses (Phase 0)

Date: 2026-12-01. Source IDs in `SOURCE_REGISTER.md` (section C).

## 1. Conclusion
- **Robot:** there is no public model of the 2026 Incheon robot, and a model from another manufacturer must not be used as if it were that robot. An in-house procedural archetype is built instead (D-011). Sketchfab returns no airport guide robot models with a usable license (A-04).
- **Terminal:** there is no public model of T4 with a verifiable license. T4 is built schematically and procedurally (volumes, instanced Y-shaped pillars, check-in islands) from the metric scheme in `T4_REFERENCES.md`. This is consistent with the "representative and schematic" goal.
- **Furniture and background figures:** CC0 low-poly packs (Kenney, Quaternius) and CC0 hero props (Poly Haven) can be incorporated for seats, plants, bins, a wet-floor sign and static human figures. An entry in `assets/MANIFEST.md` is mandatory before use.

## 2. Sources evaluated

| Source | License | Format | Usefulness | Risks / notes |
|---|---|---|---|---|
| Kenney — Furniture Kit (A-01) | CC0 (stated on the page) | Kenney distributes GLB/glTF/OBJ/FBX in its 3D kits; confirm when downloading | Chairs, tables, plants, shelving for the retail area and waiting lounges | "Toy" style; consistent if the whole scene is schematic. Scale to be verified (unit = 1 m). |
| Quaternius — Ultimate Furniture, Furniture, Background Posed Humans, Ultimate Modular Men/Women, Animated Robot (A-02) | The author publishes his packs as CC0; **verify on each pack page** | glTF/GLB, FBX, OBJ | Posed low-poly human figures (background passengers), furniture. "Animated Robot" will NOT be used as the reference robot (it is generic/fictional) | Confirm the license per pack; keep the LICENSE file in `assets/downloads/<pack>/`. |
| Poly Haven — models (A-03) | CC0 | glTF, Blend, FBX with PBR textures | High-quality props: `Sofa_01`, `ArmChair_01`, `GreenChair_01`, `CoffeeTable_01`, `Shelf_01`, `WetFloorSign_01`, plants (`Anthurium_botany_01`, `Calathea_orbifolia_01`) | Heavy (1k–8k textures); download the 1k resolution and limit to a few objects. |
| Sketchfab (A-04) | Mixed: mostly CC-BY, some CC-BY-SA/NC, "Free Standard" (not redistributable) | glTF downloadable via API with login | "Waiting Chair" (creative_beast, CC-BY, 28.6k faces) as an airport-style seat; "Donetsk Int'l Airport Terminal" (mschroyer, CC-BY, 180k faces) only as a visual reference | CC-BY requires attribution in the app (a «Créditos» ("Credits") screen) and in the manifest; avoid NC/SA and "Free Standard". Downloading requires an account and an API token. |
| CGTrader / SuperHive "Modular Airport Environment Pack" | Commercial | — | Discarded: cost and non-open license | — |
| OpenStreetMap (T4 data used by the Aena map, T-01) | ODbL | GeoJSON | Possible exterior footprint of T4 to locate the section; gives no interior plan | ODbL attribution mandatory if used. Optional. |

## 3. Asset incorporation criteria
1. CC0 preferred; CC-BY acceptable with attribution; nothing NC/SA/"Standard".
2. Weight: ≤ 20k triangles per decorative object; instancing for repeated objects.
3. Scale and pivot normalized to meters, pivot at the base, +Z forward (same convention as the robot).
4. Entry in `assets/MANIFEST.md` with URL, author, license, date and file hash.
5. The `npm run assets:fetch` script (Phase 1) downloads to `assets/downloads/` (ignored by git) so that third-party binaries are not redistributed in the repo.

## 4. Usage plan by phase
- Phase 1: everything procedural (floor, pillars, islands, signage as canvas-generated textures). No downloads.
- Phase 2: procedural robot.
- Phase 3+: seats and plants (Kenney/Poly Haven), static background figures (Quaternius) if the protocol needs "presence of other passengers" as a variable.
