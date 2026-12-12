# Study: visual references and public floor plans of T4 (Phase 0)

Date: 2026-12-01. Sources T-01…T-09 in `SOURCE_REGISTER.md`.

## 1. What exists publicly
| Resource | Result |
|---|---|
| Aena interactive map (T-01) | Mapbox map geared to the Aena Maps app. **There is no PDF and there are no downloadable floor plans.** The interior geometry could only be extracted by manual inspection of the app. |
| CRTM zonal plan (T-02) | The only official document found with a **scheme of the three floors** of T4: Ground Floor (Arrivals), First Floor (H/J/K boarding) and Second Floor (Departures). No interior dimensions. Rendered copy kept only locally (`assets/reference-private/crtm_t4_plano_zonal_2020-04.png`, not published). |
| Aena "Conexión de vuelos" (T-03) | Confirms the vertical organization: P2 check-in/departures, P1 gates, P0 arrivals, –1 passports (T4S), –2 APM. |
| Aena / Iberia (T-04) | Counter ranges on P2: 810–829, 850–859, 870–884, 900–904; special baggage 766 and 936. |
| Architectural press (T-05, T-06) | Reliable qualitative description: three parallel linear modules separated by light "canyons"; undulating gull-wing roof; curved beams; Y-shaped (steel) pillars on concrete bases; blue → yellow → red color gradient (north → south) for orientation; bamboo ceiling; 3 floors above grade. |
| Structurae (T-07) | Unverified extract: Hall 4 72 m × 1,161 m; 470,261 m² gross. Direct access blocked (403). |
| luis vidal + architects, T4/T4S 2024 expansion PDF (T-08) | Not downloaded; possible source of schematic floor plans. |

## 2. Proposed metric scheme for the section (ASSUMPTION, D-004)
Section of Floor 2 (Departures / check-in), "check-in" module of T4:

```
            N (blue)                                   S (red)
  ┌──────────────────────────── 180 m ────────────────────────────┐
  │ landside facade (access from roads / car park)                 │
  │  ┌────┐  ┌────┐  ┌────┐  ┌────┐  ┌────┐  ┌────┐  ┌────┐        │
  │  │ 800│  │ 820│  │ 840│  │ 860│  │ 880│  │ 900│  │ 920│ islands│  72 m
  │  └────┘  └────┘  └────┘  └────┘  └────┘  └────┘  └────┘        │ (param.)
  │   i  retail / waiting area   i        vertical core  ▓▓        │
  │ ─────── main corridor (robot, passengers) ───────────────────► │
  │            access to the security control ▓▓▓▓▓▓▓▓             │
  └────────────────────────────────────────────────────────────────┘
   Y-shaped pillars on a regular grid (spacing to be parametrized; initial value 18 m
   longitudinal × 9 m transverse, ASSUMPTION without a source; to be adjusted with photos)
```

Floorplan parameters (JSON in Phase 1): `length` 180 m, `width` 72 m (T-07, unverified), `cellSize` 0.5 m, `columnGrid` {x: 18, z: 9} (assumption), check-in islands with counters numbered within the T-04 ranges, POIs: `info`, `security`, `elevator`, `shop`, `restroom`, `checkin_<n>`.

What is **not** intended to be reproduced: the actual curvature of the roof (approximated with a simple parametric wave), the exact light canyons, actual retail furniture, brands.

## 3. Visual references (for the team, not redistributed)
- Dezeen 2025-01-12: interior photographs with colored pillars and the bamboo ceiling.
- ArchDaily: Level 0 plans, sections, roof sketches.
- Metalocus "10 años T4" and Constructalia (steel roof): details of the roof modules.
- The user's own photographs, if any, would be added to `assets/reference-private/` (local only) with an authorship note.

## 4. Questions for the research team
1. Do you confirm Floor 2 (check-in) as the scenario? Alternative: Floor 1 (H/J/K boarding area) if the protocol prioritizes guidance to gates.
2. Can you verify the hall width (72 m) in Structurae or another accessible source?
3. Are there any photographs of T4 of your own that can be used as reference?
