# Defense rehearsal on the MacBook Air M2 (M-9 / F1-14)

Date: 2026-12-02 · Measured commit: `b4a65fc` (`main` after PR #5) plus a read-only probe (`RenderInfoProbe`) · Status: **reviewed by Work** on `c941946`: M-9 meets the smoothness threshold; M-7 is exceeded in the researcher view (149 draw calls versus 60); the cause of the spikes remains unisolated.

## 1. Protocol
- **Machine:** MacBook Air M2 (8 GB), 2880 × 1864 Retina display, macOS 26.5, Google Chrome 158 with a visible window and a **real GPU** (ANGLE with Metal, Apple M2). Plugged in with the battery at 3–4% and charging.
- **Production build** served locally (`vite preview`), offline.
- **Views open at the same time, each in its own window:**
  - Passenger, with the configuration being measured.
  - Researcher (1000 × 760 CSS px, with the same DPR), as its own pop-up window.
  - Both visible (`visibilityState: visible`).
- **Configurations:**
  - **1920 × 1080 at DPR 1**: passenger buffer of 1920 × 1080 px.
  - **Native at DPR 2**: 1440 × 932 CSS px, buffer of 2880 × 1864 px, the native resolution of the display.
- **Fixed 120 s script at ×1:** «Empezar» ("Start") → «Elegir mostrador» ("Choose counter") → «Mostrador A» ("Counter A") → «Guíame» ("Guide me"). The passenger follows the robot with the normal keyboard controls up to A's zone. In the researcher view, «Exportar JSON» ("Export JSON") (real download) and «Reiniciar intento» ("Restart attempt"); this repeats until the 2 minutes run out. Each run closed two attempts with success (at about 44 and 88 s) and left the third in progress.
- **Measurement:** intervals between `requestAnimationFrame` calls in both windows during the 120 s, after 3 s of warm-up.
  - Mean FPS = frames / duration.
  - p95 = 95th percentile of the frame interval.
  - M-9 threshold: p95 ≤ 33 ms; target, 60 FPS.
- **Reproducible script:** `npm run build && npx vite preview --port 4173`, and then `node --no-warnings tools/bench/defense-rehearsal.ts http://127.0.0.1:4173 2`.

## 2. Results (4 runs of the main rehearsal)
Machine: MacBook Air · Apple M2 · 8 GB · display 2880 x 1864 Retina · macOS 26.5 · Google Chrome 158.0.8127.91 · Now drawing from 'AC Power' -InternalBattery-0 (id=22675555) 4%; charging; 4:58 remaining present: true · commit b4a65fc · 2026-12-02T09:25:53.116Z

| Configuration | Run | View | Mean FPS | p95 (ms) | p50 (ms) | p99 (ms) | Max. (ms) | Frames > 33 ms | Measured duration (s) |
|---|---|---|---|---|---|---|---|---|---|
| 1920x1080 @ DPR 1 | 1 | Passenger | 58.2 | 17.6 | 16.7 | 17.7 | 399.4 | 0.49% | 120.1 |
| 1920x1080 @ DPR 1 | 1 | Researcher | 57.7 | 17.6 | 16.7 | 31.1 | 416.1 | 0.71% | 120.2 |
| 1920x1080 @ DPR 1 | 2 | Passenger | 55.3 | 17.6 | 16.7 | 50.2 | 466.5 | 2.31% | 120 |
| 1920x1080 @ DPR 1 | 2 | Researcher | 53.4 | 32.9 | 16.7 | 66.7 | 732.7 | 3.73% | 120.2 |
| native 1440x932 @ DPR 2 (2880x1864 px) | 1 | Passenger | 59 | 17.6 | 16.7 | 33.1 | 249.8 | 0.66% | 120.2 |
| native 1440x932 @ DPR 2 (2880x1864 px) | 1 | Researcher | 59 | 17.6 | 16.7 | 32.8 | 249.7 | 0.65% | 120.1 |
| native 1440x932 @ DPR 2 (2880x1864 px) | 2 | Passenger | 60 | 17.6 | 16.7 | 17.7 | 17.8 | 0% | 120.1 |
| native 1440x932 @ DPR 2 (2880x1864 px) | 2 | Researcher | 60 | 17.6 | 16.7 | 17.7 | 17.8 | 0% | 120.1 |

| Configuration | Passenger buffer | Draw calls (passenger / researcher) | Triangles (passenger / researcher) | Script |
|---|---|---|---|---|
| 1920x1080 @ DPR 1 · 1 | 1920 × 1080 | 25 / 149 | 4954 / 7374 | attempt 1: closed at 43.5 s; attempt 2: closed at 87.7 s; attempt 3: timeout at 120.1 s |
| 1920x1080 @ DPR 1 · 2 | 1920 × 1080 | 35 / 149 | 5246 / 7374 | attempt 1: closed at 47.1 s; attempt 2: closed at 91.4 s; attempt 3: timeout at 120.0 s |
| native 1440x932 @ DPR 2 (2880x1864 px) · 1 | 2880 × 1864 | 27 / 149 | 4978 / 7374 | attempt 1: closed at 48.2 s; attempt 2: closed at 92.1 s; attempt 3: timeout at 120.0 s |
| native 1440x932 @ DPR 2 (2880x1864 px) · 2 | 2880 × 1864 | 25 / 149 | 4954 / 7374 | attempt 1: closed at 43.7 s; attempt 2: closed at 87.7 s; attempt 3: timeout at 120.1 s |

GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)


## 3. Contrast run: spikes versus moderator actions
In the main rehearsal, three of the four runs had isolated spikes of 250 to 733 ms. One run at 1920 × 1080 / DPR 1 was repeated, recording the time of each action and of each frame longer than 50 ms:

Machine: MacBook Air · Apple M2 · 8 GB · display 2880 x 1864 Retina · macOS 26.5 · Google Chrome 158.0.8127.91 · Now drawing from 'AC Power' -InternalBattery-0 (id=22675555) 8%; charging; 5:11 remaining present: true · commit b4a65fc · 2026-12-02T09:35:43.023Z

| Configuration | Run | View | Mean FPS | p95 (ms) | p50 (ms) | p99 (ms) | Max. (ms) | Frames > 33 ms | Measured duration (s) |
|---|---|---|---|---|---|---|---|---|---|
| 1920x1080 @ DPR 1 | 1 | Passenger | 60 | 17.6 | 16.7 | 17.7 | 17.8 | 0% | 120.1 |
| 1920x1080 @ DPR 1 | 1 | Researcher | 60 | 17.6 | 16.7 | 17.7 | 17.8 | 0% | 120.1 |

| Configuration | Passenger buffer | Draw calls (passenger / researcher) | Triangles (passenger / researcher) | Script |
|---|---|---|---|---|
| 1920x1080 @ DPR 1 · 1 | 1920 × 1080 | 25 / 149 | 4954 / 7374 | attempt 1: closed at 44.0 s; export click at 44.0 s; download done at 44.1 s; reset click at 44.3 s; attempt 2: closed at 87.8 s; export click at 87.8 s; download done at 87.9 s; reset click at 88.3 s; attempt 3: timeout at 120.1 s |

GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)


Actions: export at 44.0 and 87.8 s, restart at 44.3 and 88.3 s. **No frame exceeded 17.8 ms**, neither in the passenger nor in the researcher view.

**The cause of the spikes remains unisolated.** This run did not reproduce them, but a single clean run is not enough to rule out any cause, including the moderator actions (export and restart), which also occurred in the runs with spikes. The main runs did not record the time of the spikes, so they cannot be related after the fact to actions or to system events. Possible explanations, not verified: background processes, garbage collection, the battery charge (its level or its charging) and the moderator actions themselves. Isolating it would require several runs with time logging enabled.

## 4. Reading
- **M-9 meets the rehearsal's smoothness threshold (p95 ≤ 33 ms) in all 5 runs.** The passenger's p95 was 17.6 ms in all of them. The researcher's was 17.6 ms in four and 32.9 ms in one (1080p, run 2, the one with the most spikes).
- **M-7 is not met in the researcher view.** It reaches **149 draw calls versus the M-7 budget of 60**. The passenger view (25–35) is within it. The triangles (≤ 7,374) are well below the 150,000 of M-7.
- **Mean FPS:**

| View | Minimum | Maximum |
|---|---|---|
| Passenger | 55.3 | 60 |
| Researcher | 53.4 | 60 |

  The drops below 60 coincide with the runs with spikes: between 0.5% and 3.7% of frames above 33 ms.
- **Resolution was not the limiting factor.** The native configuration (2.6 times more pixels) gave results equal to or better than 1080p. With this scene, the GPU is not saturated by pixel fill.
- **Current cost of the scene** (last frame of each run):

| View | Draw calls | Triangles |
|---|---|---|
| Passenger (first person, with frustum culling) | 25–35 | 4,954–5,246 |
| Researcher (isometric of the whole sector) | 149 | 7,374 |

  Passenger JS memory: 35.1, 47.9, 48.3, 33.7, 52.2 MB.
- **Limit of this measurement.** `requestAnimationFrame` is synchronized with the display's 60 Hz, so an interval of 16.7 ms does not tell how much headroom remains below it. The exact headroom for adding detail cannot be deduced from these data; a load test is needed (§5).

## 5. Implications for deciding the level of detail (proposal, not applied)
- The current scene is light: tens of draw calls and about 5,000–7,000 triangles, and on the M2 it holds 60 FPS at both resolutions with both views open.
- To set a quantitative budget, I propose a **load test** with this same script: multiply geometry and materials in a controlled way until the p95 exceeds 33 ms. This yields the breaking point in draw calls and triangles.
- In the meantime, each increase in detail (robot according to S-01, furniture, roof) must pass this same rehearsal at both resolutions before being merged.
- For the defense it is advisable to close background applications and not to rehearse with the battery nearly empty. This is a reasonable precaution, not a demonstrated cause of the spikes (§3).
- The researcher view needs to reduce draw calls to meet M-7, for example by instancing pillars, signs and railings and merging static geometry. This is pending work, not applied.

## 6. Files
- `bench/results/2026-12-02-defense-rehearsal-m2.json`: 4 runs, with environment, script and statistics per view.
- `bench/results/2026-12-02-defense-rehearsal-m2-spikes.json`: contrast run, with times of actions and slow frames.
- `tools/bench/defense-rehearsal.ts` (measurement) and `tools/bench/summarize.ts` (tables).
- `src/scene/RenderInfoProbe.tsx`: read-only probe (calls, triangles, buffer size).
