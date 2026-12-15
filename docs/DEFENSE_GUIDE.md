# Defense guide

A short guide to demonstrate the simulator at the defense: commands, links, controls, procedure and fallback. It covers the frozen academic version, tag `final-2026-12-11` = commit `7976663`. Rehearsed in phase F.3 on 2026-12-13 and 2026-12-14; results in [DOCS_PHASE_F3_REPORT.md](phases/DOCS_PHASE_F3_REPORT.md). Full reference: [USAGE.md](USAGE.md).

## 1. Before the session

- **Machine:** the one of the rehearsals, MacBook Air M2 with Google Chrome. Connect it to **mains power** and **close heavy applications**: the reference performance rehearsal (2026-12-11) was on mains power, and under heavy load the end-to-end tests failed on timing between windows (§6).
- **Version:** a clone at the tag, with the dependencies of the lockfile:

```bash
git clone https://github.com/fabriirguez/Airport-HRI-Lab.git && cd Airport-HRI-Lab
git checkout final-2026-12-11        # 7976663
npm ci                               # exact dependencies of package-lock.json
npm run build && npm run preview     # production build, served at http://localhost:4173, no network needed
```

- **Check the build:** the researcher view shows «Compilación 79766630b437 · … · árbol limpio». Any other commit, or «árbol modificado», means it is not the frozen version.
- **Close** other heavy applications. Open the windows below **before** the audience arrives.

## 2. Links

| View | URL | Use |
|---|---|---|
| Passenger | `http://localhost:4173/` | The participant's window; it runs the simulation |
| Researcher | `http://localhost:4173/?view=researcher` | Another window; never shown to the participant |
| Operator, C09 Wizard of Oz | `http://localhost:4173/?view=operator` | Another window, for the operator. The passenger window is then `http://localhost:4173/?mode=wizard`; C09 accepts only the A/B mission, task T-A, fixed guiding and collisions off, and refuses another scenario, task, guiding or collision setting |
| Replay, C10 | `http://localhost:4173/?view=replay` | Loads an exported JSON and replays it |
| Inspection, C01 | `http://localhost:4173/?view=inspect` | The 32 catalogued interface states |
| Check-in scenario | `http://localhost:4173/?scenario=facturacion` | Realistic check-in (D-028), boarding pass and board (F key) |
| Adaptive following (D-031) | `http://localhost:4173/?following=adaptive` | The robot waits for a passenger who falls more than 6 m behind for 2 s («Te espero aquí») |
| Collisions (D-031) | `http://localhost:4173/?collisions=on` | The robot stops in front of the passenger |
| Both, or with check-in | `http://localhost:4173/?following=adaptive&collisions=on` · `http://localhost:4173/?scenario=facturacion&following=adaptive&collisions=on` | The first parameter goes after `?`, the next ones after `&` |

Only one passenger window can be active per researcher view. Reloading the passenger window starts a new session.

**How to write the parameters:** the first one goes after `?`, the next ones after `&`. `http://localhost:4173/&following=adaptive` is a different address, not a parameter: it opens the mission with fixed guiding. Every link of this table was opened in the F.3.1 rehearsal and its effect read from the application ([`f3/rehearsal-f3.1.json`](technical/validation/f3/rehearsal-f3.1.json), `guideUrls`).

## 3. Controls of the passenger

| Key | Action |
|---|---|
| W/S or ↑/↓ | Move forward or back |
| A/D or ←/→ | Turn |
| Q/E or Shift + ←/→ | Side step |
| V | Watch the robot without moving (V again to return) |
| F / Esc | Open / close the check-in board (check-in scenario) |
| Tab, Enter or Space | Reach and press the buttons of the robot screen |

The robot screen responds only within 4 m.

## 4. Demonstration (main mission, A/B, about 1 minute at ×1)

1. **Passenger:** «Empezar» ("Start"). Walk to the robot, 2.5 m ahead.
2. **Robot screen:** «Pedir ayuda» → «Mostrador A» → «Guíame». The robot says «Sígueme» and shows the remaining distance.
3. **Optional:** «Detener» stops the robot, «Reanudar» resumes it.
4. **Follow the robot** with W and A/D. It arrives at counter A and waits; walk into the wait zone.
5. **Robot screen:** success. **Researcher:** the attempt is closed as `success_independent`, with time on task, errors and helps, robot state, distance and the event list.
6. **Export:** «Exportar JSON» in the researcher view (CSV: events, poses, attempts).
7. **Replay:** open `?view=replay`, load the JSON, then «Reproducir» / «Pausa» and «Evento siguiente ▶» / «◀ Evento anterior».

## 5. Fallback

- **Backup session:** [`docs/technical/validation/f3/defense-backup-session-ab.json`](technical/validation/f3/defense-backup-session-ab.json). It is an A/B session of the frozen build, recorded in the F.3 rehearsal by an automated run (`meta.automatedTest = true`), not by a participant. Load it in `?view=replay` if the live mission cannot be shown.
- **Sample sessions:** `docs/samples/c10/` (A/B) and `docs/samples/c09/` (C09 Wizard of Oz).
- **No network:** the production build runs offline (end-to-end test `offline.spec.ts`).
- **Researcher shows no session:** reload the passenger window; the researcher binds to the new session.

## 6. What the rehearsal measured

Measured on 2026-12-13 and 2026-12-14, on this MacBook Air M2 with Chrome 158, using the production build of a clean clone of `7976663` (details in the F.3 report §6):

- **Performance:**
  - 16 two-minute measurements: A/B and check-in, 1920 × 1080 at DPR 1 and native 2880 × 1864 at DPR 2, two runs each;
  - **59.7–60 FPS**, and a p95 frame interval of **17.5–18.5 ms**, against the M-9 threshold of 33 ms;
  - **29 / 30** draw calls in A/B and **38 / 49** in check-in (passenger / researcher), against the M-7 limit of 60;
  - one isolated spike of 533 ms in the first A/B run; the 2026-12-11 rehearsal had one of 350–384 ms there too;
  - this run was on battery; the one of 2026-12-11, on mains power, gave 17.6–17.7 ms.
- **Mission:** 16 attempts closed as `success_independent`. The 3 s wait was shown to the researcher in all 16, 2–87 ms after the passenger entered the zone.
- **End-to-end suite: 122/122** with the machine at rest. Under heavy load (other applications, indexing), two runs gave 120/122 with timing failures between windows ([analysis](technical/validation/f3/e2e-failures-analysis.md)). **Before the defense, close heavy applications and let the machine settle.**

Limits that must not be claimed at the defense: no participant study has been run, and no VoiceOver check has been made (see [LIMITATIONS.md](LIMITATIONS.md)).
