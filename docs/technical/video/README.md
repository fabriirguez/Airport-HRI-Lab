# Demonstration video

A technical demonstration of the Academic Edition v1.0, recorded on the real simulator. The MP4 is an asset of the release [`academic-edition-v1.0`](https://github.com/fabriirguez/Airport-HRI-Lab/releases/tag/academic-edition-v1.0) of this repository; it is not stored in Git. It was recorded and published on 2026-12-15, while the repository was still private.

| | |
|---|---|
| **File** | `Airport-HRI-Lab_Academic-Edition-v1.0_demostracion-tecnica.mp4` |
| **Format** | MP4, H.264 High (level 4.1), 1920 × 1080, 30 fps, yuv420p, BT.709; no audio; titles in Spanish |
| **Duration and size** | 1 min 57.6 s, 26 936 591 bytes |
| **SHA-256** | `95e3d13f07078bf864cd512e4506c1bf3055c5c681ce47fec23cd2c1bc9efd39` |
| **Data** | [`demo-video.json`](demo-video.json): file, recording, edit and every title with its times |
| **Exported session** | [`demo-session.json`](demo-session.json): the JSON exported in the video, as downloaded |

## What it is, and what it is not

- **Simulator:** the frozen functional version, tag `final-2026-12-11` (`7976663`). It ran as the production build of a clean clone, served by `vite preview`. The researcher view shows its identity: «Compilación 79766630b437 · 2026-12-13 14:37 UTC · árbol limpio».
- **Passenger:** driven by the script `tools/docs/video/record-demo.ts`, through the keyboard and the buttons of the robot screen. The session is an automated test: `participantCode` «DEMO-VIDEO», `sessionType` «demo», `meta.automatedTest = true`.
- **No participants:** no person takes part, and the video shows no participant result. No study with participants has been run.
- **Not a measurement:** recording the screen loads the machine. The performance figures are those of the rehearsals ([DEFENSE_GUIDE.md](../../DEFENSE_GUIDE.md) §6).

## Contents

| Time | Clip |
|---|---|
| 0:00 | Opening card: Academic Edition v1.0, technical demonstration, version `final-2026-12-11` |
| 0:05 | Passenger view, at ×1. Task card, «Empezar», the robot Compañero, a look around the terminal, then the counter selection on the robot screen (Pedir ayuda → Mostrador A → Guíame). The robot guides the passenger to counter A, the passenger enters its wait zone, and the attempt closes as `success_independent` with 0 errors and 0 helps |
| 1:10 | Researcher view: the closed attempt, the conditions, the build identity; then «Exportar JSON» |
| 1:21 | The exported file, as Chrome shows it: `participantCode`, `sessionType`, build, conditions, `automatedTest` |
| 1:29 | Replay (C10) with that file: isometric view, then the passenger view, at ×4; then jumps between events |
| 1:50 | Closing card: what the video is and is not |

## How it was made

1. **Recording:** `record-demo.ts`.
   - **Browser:** Google Chrome 159, headed, with the real GPU: ANGLE Metal, Apple M2.
   - **Scale:** a 1280 × 720 CSS viewport emulated at device pixel ratio 1.5 (Playwright's `deviceScaleFactor`), which renders like a 150 % zoom on a 1920 × 1080 screen. Chrome's own zoom setting is not used. Every frame is 1920 × 1080, the WebGL canvas draws 1920 × 1080, and the researcher and replay panels stay legible on video.
   - **JSON viewer:** the script applies a CSS zoom of 110 % to the page of Chrome's JSON viewer, not to the simulator, so that the file reads on video.
   - **Validation:** the recording is valid only for the frozen build with a clean tree, an automated test and the attempt closed as `success_independent`. The verdict is written with the takes, and the edit refuses a recording that fails it, or whose exported session is not the recorded file (SHA-256 and metadata).
   - **Takes:** four of them, kept as JPEG frames with their timestamps.
     - The passenger, the JSON file and the replay are Chrome screencasts.
     - The researcher is a sequence of page screenshots. Brought back to the front, its window is screencast only in part (1282 × 713 of its layout), while a screenshot gives the whole 1920 × 1080.
2. **Edit:** `compose-demo.ts`.
   - **Cuts:** each take is cut between named marks and converted to constant 30 fps from the real timestamps, read to the millisecond, with no speed change. Only the replay plays at ×4, which is the replay's own speed control, visible on screen.
   - **Static page:** Chrome sends no frame while a page does not change. The first frame of the JSON file, taken when it starts to scroll, is therefore held from the start of its clip.
   - **Added:** the two cards, the lower-third titles («Demostración técnica» on each) and 0.6 s fades. They use the identity of the repository: palette, system font stack and the dark Spanish logo.
   - **Not changed:** the frames of the simulator are not retouched, scaled or cropped. The edit stops if a frame is not 1920 × 1080.
3. **Thumbnail:** [`docs/assets/readme/demo-video.jpg`](../../assets/readme/demo-video.jpg) is the frame of the MP4 at 29.4 s, with its title «Guiado», scaled to 1280 × 720.

```bash
# frozen build served from a clean clone of final-2026-12-11 (npm ci && npm run build && npm run preview)
node --no-warnings tools/docs/video/record-demo.ts --out <folder>
node --no-warnings tools/docs/video/compose-demo.ts --rec <folder> --out <folder> --repo
```

## Limitations

- **Not repeatable byte for byte:** the recording is made in real time on one machine. A new recording gives a different video: the timing of the frames, the path of the passenger and the session identifier change. The edit can be repeated from the same frames, but the frames are not kept.
- **Chrome labels:** the file chooser of the replay and the «Pretty print» checkbox of the JSON viewer are Chrome's own labels, in English.
- **Recorded while the repository was private.** The closing card reads «github.com/fabriirguez/Airport-HRI-Lab · repositorio privado», which was true on 2026-12-15. The video is kept as published (same file, same SHA-256) and is not re-recorded; once the repository is public, the release and the MP4 are reachable without an account. The MP4 is recorded in the [manifest](../validation/manifest.json) as a release asset (`academic-edition-v1.0`).
