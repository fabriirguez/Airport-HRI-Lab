# Study: robot modeling — procedural geometry vs. Blender script (Phase 0)

Date: 2026-12-01. Associated decision: D-011. Physical assumptions: D-005 / `ROBOT_SPECIFICATION.md` §3.

## 1. Question
Can we generate the robot model without external assets, reproducibly and consistently with the parameters used by the simulation?

## 2. Options evaluated
| Option | Advantages | Drawbacks | Result |
|---|---|---|---|
| **A. Procedural in Three.js** (parameterized primitives in code) | A single source of truth (`RobotParams`) for geometry, navigation and UI; instant height/width changes for parametric studies; no asset pipeline; testable in Node | Limited visual finish (no sculpting or textures); requires discipline not to over-detail | **Chosen as the base** |
| **B. Blender Python script** (bpy, same primitives, exports glTF) | Allows bevels, subdivision and better PBR materials; standard glTF export | Blender is not installed on the development machine; duplicates the logic (risk of desynchronization); regeneration pipeline whenever parameters change | **Kept as optional**, script written but **not verified** |
| C. Third-party model (Sketchfab, etc.) | Fast | No model represents the real robot; licenses; invites "faking" fidelity | Discarded |
| D. Manual modeling in Blender | Maximum quality | No published dimensional source; not reproducible from parameters | Discarded at this stage |

## 3. Prototype run (option A)
Location: `tools/robot-proto/` (Node 23, three 0.187).

- `robot-params.json`: archetype parameters (envelope 0.55 × 1.40 × 0.55 m, screen 0.30 × 0.42 m centered at 1.10 m, head r = 0.16 m, colors).
- `robot-geometry.mjs`: `buildRobot(params)` → `THREE.Group` with base, bumper, truncated-cone body, screen + bezel, head, status ring, generic sensor band and heading marker. +Z axis = front; pivot on the floor.
- `build-robot.mjs`: builds, measures and exports `robot-proto.glb` with `GLTFExporter` in Node (minimal `FileReader` shim).
- `robot-geometry.test.mjs`: 3 tests (envelope ±2 cm and resting on y=0; the height moves the head and the screen; the screen faces +Z and the marker sits in front).

Measured results (`npm run build` and `npm test` on 2026-12-01):

| Metric | Value |
|---|---|
| Bounding box (x, y, z) | 0.55 × 1.40 × 0.55 m |
| Minimum Y | 0.000 m |
| Meshes | 9 |
| Triangles | 3,068 |
| GLB | 94,936 bytes |
| Tests | 3/3 OK (Node test runner) |

The first iteration detected an error: the bumper and the heading marker protruded from the envelope (0.60 × 0.685 m); it was corrected so that everything stays within the declared footprint, a necessary condition for the navigation footprint (`RobotParams`) to be consistent with the visual model.

## 4. Blender script (option B)
`tools/blender/robot_procedural.py`: the same construction with `bpy`, reading `robot-params.json`; exports GLB with `export_yup=True`. Verified only with `python3 -m py_compile` and by importing the module outside Blender (parameter loading and color conversion). **Not run in Blender**: it requires installing Blender 4.x. Planned execution:

```
blender --background --python tools/blender/robot_procedural.py -- --out tools/blender/out/robot.glb
```

## 5. Recommendation for Phase 2
1. Port `buildRobot` to `src/scene/robot/ProceduralRobot.tsx`, keeping the node names (`base`, `screen`, `head`, `statusRing`) for state animations (ring color = FSM state) and for projecting the kiosk UI onto `screen` (`drei/Html` or render-to-texture).
2. Keep `tools/robot-proto` as the model's test bench, with an envelope test.
3. When the research team provides observations from the official photographs (S-01), adjust proportions only through parameters and record the change in `ROBOT_SPECIFICATION.md` as a "photographic observation", never as a specification.
4. If higher visual quality is needed for publications, run the Blender script and load the GLB as a selectable alternative, never replacing the simulation parameters.
