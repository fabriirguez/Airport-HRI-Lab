# Phase D notes for Claude Desktop: discrepancies that may affect the academic report

**Date:** 12 December 2026. **Revised in D6** the same day, after an independent review of phase D. Three points of this note were corrected:
- the deceleration (§2);
- the chronology of the views (§1);
- the double meaning of "vertical" (§2 and §6).

**Who and what for.** Prepared by Claude Code during phase D of the engineering documentation. It complements [RESUMEN_PARA_CLAUDE_DESKTOP.md](RESUMEN_PARA_CLAUDE_DESKTOP.md) (close of block 10) and does not replace it.

**Scope:**
- **It does not modify the academic report** or any academic text.
- Claude Code has not read the academic report. That is why each point is phrased conditionally: *if* the academic report says X, the code of the final version says Y.
- Everything this note states has been checked in the code of `7976663` (tag `final-2026-12-11`) or with Git.
- Wording decisions belong to the academic team and to Work.

## 1. Version of the screenshots and available views

| Version | Views that exist | Robot |
|---|---|---|
| `8a91a40` (academic reference) | passenger and researcher | provisional robot |
| `7976663` (final version) | passenger, researcher, C09 operator, C10 replay, C01 inspection and robot proposals | B «Compañero» (D-024, D-025) |

This is checked with `git show 8a91a40:src/main.tsx` and with [ARCHITECTURE.md §14](../ARCHITECTURE.md#14-mapping-of-cases-c01c10).

- **If the academic report shows** the inspection mode (C01), the operator view (C09) or the player (C10), those screenshots **cannot be from `8a91a40`**. Those views were added in blocks 8, 9 and 10 (`c3346df`, `58df637`, `16f146e`) and are in the final version `7976663`. *It previously said "they can only be from `7976663`", which was not accurate: they exist since those blocks, which predate the final version.*
- **If the academic report describes the robot** next to screenshots of `8a91a40`, the robot that appears is the provisional one, not «Compañero».
- **Check-in.** The note [T4-OBS-3](../technical/t4/T4-OBS-3_NOTA.md) remains in force for any check-in screenshot: it is from `7976663` and the raised block signs have no text.

## 2. Robot parameters: initial specification versus implementation

`ROBOT_SPECIFICATION.md` §5 now separates:
- the initial specification of Phase 0 (§5.1, kept unchanged);
- the effective implementation (§5.2);
- the limitations (§5.3).

If the academic report takes values from the initial specification, they do not match the code:

| If the academic report says… | Effective value in `7976663` |
|---|---|
| envelope of 0.55 × 1.40 × 0.55 m | robot B: 480 × 450 × 1950 mm (width × depth × height) |
| configurable speed between 0.5 and 1.5 m/s | 1.0 m/s, with no control to change it |
| acceleration and deceleration of 0.5 m/s² | **this is correct for the arrival**: the robot brakes at 0.5 m/s². The value of 1.0 m/s² is only a cap, which is reached when stopping with «Detener» ("Stop"), when waiting for the passenger or in a sharp turn. *This row previously said "brakes at 1.0 m/s²", which was incorrect* |
| footprint of 0.35 m | radius of 0.275 m + 0.15 m of clearance |
| social distance of 1.2 m | it is not implemented |
| vertical screen, **in the sense of portrait format** (taller than wide) | **landscape** front screen (wider than tall), 280 × 200 mm, at 1.03 m; what can be pressed is the HTML panel. *If the academic report says "vertical" in the sense of "not tilted", that is correct: see §6* |
| states approach, patrol, return, error | states idle, interact, guide, paused, arrived, waiting_passenger, blocked |
| patrol mode | it is not implemented |
| ES and EN languages | the interface is only in Spanish |
| parameters adjustable from the researcher view | the conditions are chosen in the URL; the parameters are exported in `params` |

All of these are **simulation assumptions**, not data of the Incheon robot.

## 3. What the simulator does not have

It does not have:
- sensors, either physical or simulated;
- automatic speech recognition or language models;
- physics, wheels or motors;
- route replanning, other agents or a crowd.

The robot's perception is an oracle of exact distances on the plane. The full list is in [ARCHITECTURE.md §15](../ARCHITECTURE.md#15-what-does-not-exist-in-the-code).

## 4. Data and clocks

- **Event actors:** `participant`, `robot`, `moderator`, `operator` and `system`.
  - The `sim.*` namespace that some Phase 0 documents cite does not exist.
  - The poses go in `poses[]`, with `origin = sim` in the CSV.
  - Loss of following is the event `robot.follow_lost`.
- **Clocks:** `t_elapsed` is the **simulation** clock; the real monotonic clock is `t_real`. If the academic report calls `t_elapsed` "monotonic", it should be corrected. The ROADMAP also called it monotonic and now carries a note.
- **Condition (`meta.condition`):** its value is `screen-only` in the screen mission and `wizard-oral-request-written-response` in C09.

## 5. C09 "Wizard of Oz"

- **Classification categories:** the script `c09-v2` has **five**: `clear_A`, `clear_B`, `ambiguous`, `out_of_catalogue` and `off_task`. D-033 says "four categories"; the erratum has been proposed to Work and has not been corrected in `DECISIONS.md`.
- **Turn marks:** the operator sets them by hand. The latencies are not speech times.

## 6. Observations on the visual model (uncorrected)

If the academic report describes the arrival arc "in front of" the robot or the front panel as "tilted", the measured defects are in [docs/technical/robot/OBSERVATIONS.md](../technical/robot/OBSERVATIONS.md):
- the arc lies **behind** the robot (OBS-2);
- the panel is **vertical in the sense of not tilted**, with rotation 0, although the code comment says «slightly tilted» (OBS-3). Its format is landscape (§2);
- there is a gap of 24 to 33 mm between the mast and the casing (OBS-1).

## 7. Pending with Work (not applied)

- **R9** (separate moderator controls): `TRACEABILITY.md` reports it as implemented, but its criterion F2-4 is listed as "Partial" in the ROADMAP because the time-stamped notes and the jump to a mark are missing. It is proposed to review its status.
- **Statuses in `DECISIONS.md`:** D-001 to D-012 remain "proposed", and D-015 is listed as "open" in `DECISIONS.md` and "applied" in `assets/MANIFEST.md`.

The detail of these points is in the phase D report (`docs/phases/DOCS_PHASE_D_REPORT.md`).
