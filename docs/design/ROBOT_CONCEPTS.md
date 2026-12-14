# Robot proposals · Airport HRI Lab (D-024)

Date: 2026-12-02 · Status: **B · «Compañero» chosen** (Fabricio via Work, D-024). Both sheets are kept as a record. **B is integrated into the mission (D-025)**: see "Integration" at the end.

**Starting point.** The simulator robot has its own industrial design and interface. The Incheon guide and patrol robot is only the functional reference (`ROBOT_SPECIFICATION.md` §3). Both proposals are original, with no head, face or features of the reference (conical body with vertical screen, dome and eyes), and they respond to requirements RD-1 to RD-6 (`ROBOT_SPECIFICATION.md` §4). All measurements are design assumptions.

**View in the app:**
- Explorer with rotation and state buttons: `http://127.0.0.1:4173/?view=robot-concepts`.
- Sheets of each proposal: `?view=robot-concepts&board=A` and `&board=B`.
- The sheets are regenerated with `node --no-warnings tools/robot-concepts/boards.ts`.

## Sheets
| Proposal A · «Faro» | Proposal B · «Compañero» |
|---|---|
| ![A](robot-concepts/board-A.png) | ![B](robot-concepts/board-B.png) |

Both proposals, by state: `robot-concepts/explorer-espera.png`, `explorer-ayuda.png`, `explorer-guiando.png` and `explorer-llegada.png`.

## How each one handles the three moments
| Moment | A · «Faro» | B · «Compañero» |
|---|---|---|
| **Ask for help** (front) | Physical button with a light ring at 0.82 m, which pulses while waiting, and a landscape touch screen on a lectern at 1.06 m, tilted toward the user | Luminous handle at 0.86 m below a landscape screen at 1.03 m; warm, dim perimeter band while waiting |
| **Identify it during the route** (rear) | Light beacon at 1.80 m on a mast, visible above people, and rear screen «Sígueme» ("Follow me") with the destination letter at 0.76 m | Banner with the destination letter at 1.95 m, readable from the front and from behind; saturated coral perimeter band and rear screen «Sígueme» at 1.0 m |
| **Recognize the arrival** | Beacon and front line in green, green halo on the floor around the robot, screen «Has llegado · Mostrador A» ("You have arrived · Counter A") with ✓ | Band and banner in green with ✓, green arc on the floor in front of the robot, screen «Has llegado · Mostrador A» with ✓ |

## Measured data of the models
| | A · «Faro» | B · «Compañero» |
|---|---|---|
| Plan | Circle of 0.54 m | 0.48 × 0.42 m, with rounded corners |
| Height of the body / of the identification element | 0.95 m column, 1.06 m lectern / beacon at 1.80 m | 1.24 m / banner at 1.95 m |
| Body within the navigation footprint (r 0.275 m) | Yes (vertex-by-vertex test) | Yes (vertex-by-vertex test) |
| Draw calls (waiting / guiding / arrival) | 13 / 13 / 14 | 8 / 10 / 11 |
| Triangles (guiding) | ~2,100 | ~4,500 |

The provisional robot that was in the mission had 9 meshes. Either of the two proposals adds few draw calls to the scene; the researcher view remains above the M-7 budget because of the terminal, not because of the robot (D-023).

## Differences for deciding (design judgment, not measured)
- **Identification during the route.**
  - A uses a tall light that is uniform in all directions; it works even when the robot turns, but it carries no text.
  - B carries the destination letter up high; it provides information, but the banner is seen better from the front or from behind than from the side.
- **Asking for help.**
  - A offers an unambiguous physical button.
  - B offers a handle: it invites grasping, but it may be read as a grip for pushing.
- **Presence.**
  - A is slimmer and has a lower body, with a thin tall element.
  - B is bulkier and reaches chest height.
  - This may influence perceived safety, which can be measured with questionnaires (C05), not in the simulator.
- **Validity:** on-screen evaluation does not allow conclusions about physical presence (Bartneck et al., 2024, §10.6.2, with status *Located*).

## Next step after the choice
1. Integrate the chosen model into the mission, replacing the provisional one, and connect its states (waiting, help, guiding, arrival) to those of the mission's state machine.
2. Adapt the kiosk screen to the chosen own interface.
3. Repeat the defense rehearsal on the M2 with the integrated model (D-023) and check M-7 and M-9.

## Integration of B into the mission (D-025)
- B replaces the provisional robot in both views. Steps 1 and 2 above are done; step 3 is in `docs/phases/PHASE_1_BLOCK4_REPORT.md`.
- **Changes to the model with respect to the sheet:**
  - Printed label «Pedir ayuda» ("Ask for help") below the handle.
  - Two new appearances: «Parado» ("Stopped"), in amber, and «Te espera» ("Waiting for you"), when the robot has arrived and the passenger has not yet.
  - «Has llegado ✓» ("You have arrived ✓"), in green, is reserved for the passenger's success.
- **Cost of the integrated model**, counting the visible meshes in each appearance:

| Appearance | Draw calls | Triangles |
|---|---|---|
| Waiting · Help | 9 | 4,510 |
| Guiding · Stopped | 11 | 4,516 |
| Waiting for you · Arrival | 12 | 4,612 |

- The explorer (`?view=robot-concepts`) shows the six appearances of the mission. The sheets are not regenerated.
