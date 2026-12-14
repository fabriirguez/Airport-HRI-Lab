# Renders

None of them alters the shape or the dimensions of the model. Their reproducibility is visual: they may vary between machines (see [../TOOLS.md](../TOOLS.md) §4).

| Folder | Engine | Use |
|---|---|---|
| [webgl/](webgl/) | three.js with the application settings. Robot: ACES, sRGB, lights and cameras from `RobotConceptsApp.tsx`. Terminal (`t4_*`): actual `<Terminal>` component with the passenger camera (eye at 1.60 m, fov 70°) and an oblique view with and without the roof | Faithful to the simulator |
| [cycles/](cycles/) | Blender 5.3.1 Cycles (CPU, denoising) on the exported GLBs: robot at 128 samples; terminal (`t4_*`) at 64 samples, with the same cameras as WebGL | Presentation |
| [app/](app/) | Screenshots of the actual application built from `src/` identical to `7976663`: robot board (`?view=robot-concepts&board=B`) and passenger view after «Empezar» ("Start") in A/B and check-in (`app_passenger_*`) | Evidence of correspondence |
