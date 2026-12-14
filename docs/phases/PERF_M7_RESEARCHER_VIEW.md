# M-7 in the researcher view · static batching of the terminal (D-026)

Date: 2026-12-03 · Status: **delivered for Work's review** · Branch `fase1/m7-vista-investigador` · Base `main` at `98026f3` (PR #8 merged).

## 1. Objective
Reduce the draw calls of the researcher view from the **151** recorded to the M-7 budget (**≤ 60**), keeping the **p95 ≤ 33 ms** (M-9) in the same two-minute rehearsal on the M2, with both windows open.

## 2. Cause of the excess
The isometric view shows the whole sector, and each piece of the terminal was a mesh with its own material. A count over the scene gives 148 static meshes, among them:
- 31 sign planes, each with its own canvas texture. Double-sided signs are two planes.
- Pillars (three pieces each), railings, facade mullions, barrier-row posts, seats and islands.

Robot B (11–12 calls) was not the cause.

## 3. Solution (D-026)
`src/scene/staticBatch.ts` and `src/scene/StaticBatch.tsx`. It only affects the researcher view.
- **Batches per material.** After the terminal is mounted, its untextured meshes are grouped by material type and parameters: transparency and opacity, roughness, metalness, side and tone mapping. Each group is merged into a single mesh and the color of each piece moves to its vertices: one call per group.
- **Sign atlas.** The sign canvases are packed into a single texture (atlas of 1024 × 2141 px, at half resolution) and their planes are merged with the texture coordinates remapped. They are grouped by tone mapping, so two atlases result: signs and wait-zone labels.
- **Unchanged:** the floor, with a repeated texture; the robot; the avatar; the route line; the start marker.
- **Transparent surfaces.** Within a single call they cannot be sorted among themselves, so their batches do not write depth. That way none hides another.
- **A single source of geometry.** `<Terminal>` still builds the scene; the original meshes remain mounted and hidden.
- **Passenger view unchanged:** it does not use batches and keeps frustum culling. Its approved screenshots do not change.
- `?view=researcher&batch=off` draws the scene without batches. It only serves for the parity test.

Result of the batching (E2E): 148 source meshes become **11 batches**, 2 of them atlases with 31 sign planes; one mesh is left unbatched (the floor).

## 4. Two-minute rehearsal on the M2: before and after
Same protocol as in `PERF_M2_DEFENSE_REHEARSAL.md`:
- Local production build.
- Passenger and researcher visible, each in its own window.
- 1920 × 1080 at DPR 1 and native at DPR 2, two runs of each.
- Script: «Pedir ayuda» ("Ask for help") → «Mostrador A» ("Counter A") → «Guíame» ("Guide me"), following with the keyboard, export and restart, until the 120 s run out.
- **Conditions:** computer plugged in and with `caffeinate` (no sleep). All eight runs are valid.

### 4.1 Draw calls (M-7: ≤ 60)
Last frame of each run, with the robot guiding and the route line visible:

| View | Before (`98026f3`) | After (`b27eda6`) |
|---|---|---|
| **Researcher** | **151** in the 4 runs | **28** in the 4 runs |
| Passenger | 27–33 | 27–29 |
| Researcher triangles | 7,716 | 8,036 |
| Geometries / textures in memory (researcher) | 152 / 27 | 28–29 / 14 |

- **M-7 is met in the researcher view:** 28 calls versus the budget of 60.
- The triangles rise by 320 because the batches are drawn whole: the pieces that fall outside the frame are no longer culled separately. They remain well below the 150,000 of M-7.
- In E2E, with a taller canvas, the unbatched scene gave 162 calls and the batched one 25.

### 4.2 Smoothness (M-9: p95 ≤ 33 ms)
| Configuration | Run | View | Before: FPS · p95 · max. | After: FPS · p95 · max. |
|---|---|---|---|---|
| 1920 × 1080 · DPR 1 | 1 | Passenger | 60 · 17.6 ms · 33.4 ms | 59.8 · 17.5 ms · 217.1 ms |
| 1920 × 1080 · DPR 1 | 1 | Researcher | 60 · 17.6 ms · 33.7 ms | 59.8 · 17.5 ms · 183.4 ms |
| 1920 × 1080 · DPR 1 | 2 | Passenger | 60 · 17.6 ms · 17.8 ms | 59.9 · 17.4 ms · 83.3 ms |
| 1920 × 1080 · DPR 1 | 2 | Researcher | 60 · 17.6 ms · 17.8 ms | 59.9 · 17.4 ms · 100 ms |
| Native 2880 × 1864 · DPR 2 | 1 | Passenger | 58.8 · 17.6 ms · 399.7 ms | 60 · 17.5 ms · 33.4 ms |
| Native 2880 × 1864 · DPR 2 | 1 | Researcher | 58.7 · 17.6 ms · 315.6 ms | 60 · 17.5 ms · 33.3 ms |
| Native 2880 × 1864 · DPR 2 | 2 | Passenger | 60 · 17.6 ms · 19.5 ms | 59.9 · 17.6 ms · 66.6 ms |
| Native 2880 × 1864 · DPR 2 | 2 | Researcher | 60 · 17.6 ms · 19.5 ms | 59.9 · 17.6 ms · 66.7 ms |

- **M-9 holds:** p95 between 17.4 and 17.6 ms in the eight runs and in both views, before and after.
- **Isolated spikes, in both series.**
  - Before: one native run had a streak of slow frames (up to 400 ms) between 42.6 and 48.5 s. It coincided with the closure of the first attempt, the export and a later-than-usual restart (48.5 s).
  - After: the largest (183–217 ms) were at 43.7 and 88.2 s, also next to export and restart. There was another of 100 ms at 9.2 s, with no moderator action.
  - The coincidence with export and restart is an observation, not a demonstrated cause. The batching does not change that code.
  - They affect less than 0.4% of the frames and do not move the p95.
- **Passenger JS memory:** 46.1, 51.2, 54.3 and 40.7 MB before; 39.7, 29.3, 48.9 and 28.3 MB after.

## 5. Visual parity
- **E2E test** with the same state and two researcher windows, one with batches and the other without them. The two canvases are compared pixel by pixel:
  - Mean difference: 0.012 out of 255.
  - Pixels with any component differing by more than 32/255: **0.009%**.
  - The test requires less than 1%.
- Screenshots: `docs/screenshots/m7-paridad-con-lotes.png`, `m7-paridad-sin-lotes.png` and `m7-investigador-con-lotes.png` (with the robot guiding).

## 6. Tests
| Command | Result |
|---|---|
| `npm run typecheck` | No errors |
| `npm test` | **93/93**. Includes 5 tests from `tests/unit/staticBatch.test.ts`: fewer calls; same geometry, positions and colors (exact per-vertex box and number of triangles); transparent surfaces without depth writing; each sign in its own atlas rectangle; `dispose` restores the meshes |
| `npm run e2e` | **20/20**. Includes `tests/e2e/researcher-m7.spec.ts`: calls ≤ 60 with robot, passenger and route; parity with the unbatched scene; the passenger view does not use batches |

## 7. Limitations
- The atlas is at half resolution: when zooming far into the researcher view (MapControls), the signs look somewhat less sharp than before. At the normal isometric scale there is no measurable difference (§5).
- The batches are computed once when the terminal is mounted. If dynamic elements are added to `<Terminal>` in the future, they must be kept out of the batch (`userData.noBatch`).
- The E2E parity test uses the software rasterizer (SwiftShader). On the M2 the calls and smoothness were checked, not pixel-by-pixel parity.

## 8. Files
- `bench/results/2026-12-03-defense-rehearsal-m2-m7-before.json` (commit `98026f3`).
- `bench/results/2026-12-03-defense-rehearsal-m2-m7-after.json` (commit `b27eda6`).
