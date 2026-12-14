// C · Generated T4 documents (deterministic, from the scene geometry, the plan, the check-in configuration and the
// navigation data): DIMENSIONS.md, NAVIGATION.md, OBSERVATIONS.md and data/t4.dimensions.json. README.md and SOURCES.md
// are written by hand. Usage: node --no-warnings tools/docs/t4/docs-md.ts
import { readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { abs, lineOf } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';
import { loadCheckin, loadPlan, PATHS } from '../lib/sources.ts';
import { groupBox, meshBox, scene, sourceConst } from './common.ts';
import { loadSceneGlb } from './scene.ts';
import { t12Schematic, MEASUREMENTS, SCALE } from './data.ts';

const D = 'docs/technical/t4', cmd = 'node --no-warnings tools/docs/t4/docs-md.ts';
const T = 'src/scene/Terminal.tsx', CK = 'src/scene/Checkin.tsx';
const plan = loadPlan(), checkin = loadCheckin(plan), t = t12Schematic(), M = t.metres;
const m2 = (v: number) => (Math.round(v * 100) / 100).toFixed(2);
const m3 = (v: number) => (Math.round(v * 1000) / 1000).toFixed(3);
const code = (file: string, needle: string) => { const l = lineOf(file, needle); return `[${file.split('/').at(-1)} L${l}](../../../${file}#L${l})`; };
const el = (id: string) => plan.elements.find((e) => e.id === id)!;
const fp = el('SECTOR').shape, fpDepth = fp.kind === 'polygon' ? Math.max(...fp.points.filter((p) => p.x === 144).map((p) => p.y)) : NaN;
const roofSurf = new THREE.Box3().setFromBufferAttribute(scene('ab').filter((m) => m.path === 'roof')[0]!.mesh.geometry.attributes['position'] as THREE.BufferAttribute);
const ROOF_BASE = sourceConst(T, 'ROOF_BASE'), ROOF_AMPLITUDE = sourceConst(T, 'ROOF_AMPLITUDE'), DESK = sourceConst(CK, 'DESK', true);

// ------------------------------------------------------------------ dimensions (value measured on the meshes)
type Cls = 'documented' | 'inferred' | 'didactic' | 'assumption' | 'implemented';
interface Dim { id: string; element: string; value: number; unit: 'm'; measuredOn: string; cls: Cls; basis: string; uncertainty: string; code: string }
const i2 = meshBox('ab', 'I2', 0), i1 = meshBox('ab', 'I1', 0), py2 = meshBox('ab', 'PY-2', 1), py3 = meshBox('ab', 'PY-3', 1), b2 = meshBox('ab', 'BAND-2', 0), b3 = meshBox('ab', 'BAND-3', 0), s3 = meshBox('ab', 'S-3', 0);
const wNorth = meshBox('ab', 'W-NORTH', 0), wWest = meshBox('ab', 'W-WEST', 0), spine = meshBox('ab', 'I2', 2), base = meshBox('ab', 'PY-2', 0), knot = meshBox('ab', 'PY-2', 2);
const rng = (k: string) => `T-12: ${m2(M[k]!.mAtRef)} (scales ${m2(M[k]!.rangeByAxes[0])}–${m2(M[k]!.rangeByAxes[1])}; with reading ${m2(M[k]!.rangeWithReading[0])}–${m2(M[k]!.rangeWithReading[1])})`;
const strip = meshBox('facturacion', 'checkin/desks-I2-west/strip-I2-west', 0), gant = meshBox('facturacion', 'checkin/desks-I2-west', 2), sign = meshBox('facturacion', 'checkin/block-CK-A', 1), board = groupBox('facturacion', (m) => m.path === 'checkin/board/board-face');
const kiosk = meshBox('facturacion', 'kiosks', 0);
const dims: Dim[] = [
  { id: 'T4.sector.width', element: 'Sector length (x)', value: meshBox('ab', 'W-NORTH', 0).max.x, unit: 'm', measuredOn: 'wall W-NORTH', cls: 'inferred', basis: 'D-021: 4 island pitches between the center lines of the R1/R2 and R5/R6 aisles', uncertainty: `T-12: ${m2(t.section.length)} (${m2(t.section.lengthRange[0])}–${m2(t.section.lengthRange[1])})`, code: code(PATHS.plan, '"width": 144') },
  { id: 'T4.sector.depth', element: 'Hall depth (sector boundary)', value: fpDepth, unit: 'm', measuredOn: 'SECTOR polygon (plan)', cls: 'documented', basis: 'T-14: building of 350 × 57 m', uncertainty: rng('hallDepth'), code: code(PATHS.plan, '"id": "SECTOR"') },
  { id: 'T4.facade.axis', element: 'Center line of the glazed facade (y)', value: (s3.min.z + s3.max.z) / 2, unit: 'm', measuredOn: 'pane of S-3', cls: 'implemented', basis: 'plan rectangles S-1…S-5 (y 56.6–57.0)', uncertainty: '—', code: code(T, 'function Glass') },
  { id: 'T4.island.width', element: 'Island width', value: i2.max.x - i2.min.x, unit: 'm', measuredOn: 'body of I2', cls: 'inferred', basis: 'T-12 × scale, rounded (D-021)', uncertainty: rng('islandWidth'), code: code(T, 'function Island') },
  { id: 'T4.island.length', element: 'Island length (N–S)', value: i2.max.z - i2.min.z, unit: 'm', measuredOn: 'body of I2', cls: 'inferred', basis: 'T-12 × scale (D-021)', uncertainty: rng('islandLength'), code: code(T, 'function Island') },
  { id: 'T4.island.pitch', element: 'Island pitch', value: i2.min.x - i1.min.x, unit: 'm', measuredOn: 'bodies of I1 and I2', cls: 'inferred', basis: 'T-12 × scale = 2 × 18 m (T-13), D-021', uncertainty: rng('islandPitch'), code: code(PATHS.plan, '"id": "I2"') },
  { id: 'T4.aisle', element: 'Aisle between islands', value: i2.min.x - i1.max.x, unit: 'm', measuredOn: 'bodies of I1 and I2', cls: 'inferred', basis: 'pitch − width (D-021)', uncertainty: '—', code: code(PATHS.plan, '"id": "I2"') },
  { id: 'T4.clear.north', element: 'North clearance of the islands', value: i2.min.z, unit: 'm', measuredOn: 'body of I2 (from y = 0)', cls: 'inferred', basis: 'T-12 × scale (D-021)', uncertainty: rng('northClear'), code: code(PATHS.plan, '"id": "I2"') },
  { id: 'T4.clear.south', element: 'South clearance of the islands (to y = 57)', value: fpDepth - i2.max.z, unit: 'm', measuredOn: 'body of I2 and SECTOR', cls: 'didactic', basis: 'adjusted so that the depth adds up to 57 m (D-021)', uncertainty: rng('southClear'), code: code(PATHS.plan, '"id": "I2"') },
  { id: 'T4.band.depth', element: 'Void band (y = 57 → end)', value: b3.max.z - fpDepth, unit: 'm', measuredOn: 'floor of BAND-3', cls: 'inferred', basis: 'T-12 × scale (D-021)', uncertainty: rng('southBand'), code: code(T, 'function Blocked') },
  { id: 'T4.access.AC2', element: 'Width of access AC-2', value: b3.min.x - b2.max.x, unit: 'm', measuredOn: 'gap BAND-2 / BAND-3', cls: 'inferred', basis: 'T-12 × scale (D-021)', uncertainty: rng('accessWidthAC2'), code: code(PATHS.plan, '"id": "BAND-3"') },
  { id: 'T4.pillar.pitch', element: 'Pitch of the Y-shaped pillars', value: (py3.min.x + py3.max.x) / 2 - (py2.min.x + py2.max.x) / 2, unit: 'm', measuredOn: 'trunks of PY-2 and PY-3', cls: 'inferred', basis: 'as drawn in T-12 (D-021); T-13 gives struts every 18 m', uncertainty: rng('pillarPitch'), code: code(T, 'function Column') },
  { id: 'T4.pillar.row', element: 'Pillar row (y)', value: (py2.min.z + py2.max.z) / 2, unit: 'm', measuredOn: 'trunk of PY-2', cls: 'inferred', basis: 'at mid-depth of the islands, as in T-12', uncertainty: `T-12: ${m2(t.pillars.y)}`, code: code(PATHS.plan, '"id": "PY-2"') },
  { id: 'T4.pillar.trunkTop', element: 'Trunk height (knot)', value: (knot.min.y + knot.max.y) / 2, unit: 'm', measuredOn: 'knot of PY-2', cls: 'assumption', basis: 'D-029 (procedural finish)', uncertainty: 'no source', code: code(T, 'const trunkTop = 7') },
  { id: 'T4.pillar.base', element: 'Pillar plinth: height · bottom Ø', value: base.max.y, unit: 'm', measuredOn: 'plinth of PY-2', cls: 'assumption', basis: `D-029; Ø ${m2(base.max.x - base.min.x)} = 2 × radius of the plan circle`, uncertainty: 'no source', code: code(T, 'cylinderGeometry args={[c.r * 0.75') },
  { id: 'T4.roof.crest', element: 'Roof: crest height', value: roofSurf.max.y, unit: 'm', measuredOn: 'roof surface', cls: 'assumption', basis: `ROOF_BASE ${m2(ROOF_BASE)} + ROOF_AMPLITUDE ${m2(ROOF_AMPLITUDE)} (D-018, D-029)`, uncertainty: 'no source', code: code(T, 'export const ROOF_BASE') },
  { id: 'T4.roof.trough', element: 'Roof: trough height', value: roofSurf.min.y, unit: 'm', measuredOn: 'roof surface', cls: 'assumption', basis: 'D-018, D-029; period 18 m (T-13 module), crest at x = 6 m', uncertainty: 'no source', code: code(T, 'const roofY') },
  { id: 'T4.island.body', element: 'Island body height', value: i2.max.y, unit: 'm', measuredOn: 'body of I2', cls: 'assumption', basis: 'D-018', uncertainty: 'no source', code: code(T, 'function Island') },
  { id: 'T4.island.spine', element: 'Central spine height', value: spine.max.y, unit: 'm', measuredOn: 'spine of I2', cls: 'assumption', basis: 'D-018', uncertainty: 'no source', code: code(T, 'function Island') },
  { id: 'T4.wall.cut', element: 'Cut partitions W-WEST / W-EAST (height)', value: wWest.max.y, unit: 'm', measuredOn: 'W-WEST', cls: 'didactic', basis: 'boundary of the modeled sector, not a real wall (D-021)', uncertainty: '—', code: code(T, 'function Wall') },
  { id: 'T4.wall.north', element: 'North wall (height · thickness)', value: wNorth.max.y, unit: 'm', measuredOn: 'W-NORTH', cls: 'assumption', basis: `thickness ${m2(wNorth.max.z - wNorth.min.z)} from the plan; height D-018`, uncertainty: 'no source', code: code(T, 'function Wall') },
  { id: 'T4.desk.pitch', element: 'Counter pitch', value: checkin.config.numbering.pitch, unit: 'm', measuredOn: 'check-in configuration (counter positions)', cls: 'assumption', basis: 'D-028 (estimated dimensions)', uncertainty: 'no source', code: code(PATHS.checkin, '"pitch"') },
  { id: 'T4.desk.height', element: 'Counter front height', value: DESK['height']!, unit: 'm', measuredOn: 'fronts of I2 west', cls: 'assumption', basis: 'D-028', uncertainty: 'no source', code: code(CK, 'export const DESK') },
  { id: 'T4.desk.gantry', element: 'Gantry (height with beam)', value: gant.max.y, unit: 'm', measuredOn: 'gantry of I2 west', cls: 'assumption', basis: 'D-028', uncertainty: 'no source', code: code(CK, 'export const DESK') },
  { id: 'T4.desk.strip', element: 'Number strip (top edge)', value: strip.max.y, unit: 'm', measuredOn: 'strip of I2 west', cls: 'assumption', basis: `from ${m2(strip.min.y)} to ${m2(strip.max.y)} m (D-028)`, uncertainty: 'no source', code: code(CK, 'export const DESK') },
  { id: 'T4.block.sign', element: 'Block sign (bottom edge of the frame)', value: sign.min.y, unit: 'm', measuredOn: 'frame of sign CK-A', cls: 'assumption', basis: `frame ${m2(sign.max.x - sign.min.x)} × ${m2(sign.max.y - sign.min.y)} m (D-028)`, uncertainty: 'no source', code: code(CK, 'function BlockSignage') },
  { id: 'T4.board.width', element: 'Departures board (width)', value: board.max.x - board.min.x, unit: 'm', measuredOn: 'board face', cls: 'assumption', basis: `bottom edge at ${m2(board.min.y)} m, fully visible from START-1 (D-028)`, uncertainty: 'no source', code: code(PATHS.checkin, '"board"') },
  { id: 'T4.kiosk', element: 'Self check-in kiosk (footprint)', value: 0.55, unit: 'm', measuredOn: `kiosk bodies (Box3 ${m2(kiosk.max.x - kiosk.min.x)} × ${m2(kiosk.max.z - kiosk.min.z)}, all three)`, cls: 'assumption', basis: 'D-028', uncertainty: 'no source', code: code(T, 'function SelfServiceKiosks') },
];
const JSONOUT = `${D}/data/t4.dimensions.json`;
writeFileSync(abs(JSONOUT), JSON.stringify({ schema: 'airport-hri-lab/t4-dimensions@1', units: 'm', method: 'Box3 of the meshes of the real scene (GLB exported from <Terminal>), except where stated', classes: { documented: 'published by a verified source', inferred: 'proportion measured on T-12 × reference scale (D-021)', didactic: 'design decision of the simulation', assumption: 'simulation assumption without a source (estimated)', implemented: 'results from the code from other values' }, dims: dims.map((d) => ({ ...d, value: Number(d.value.toFixed(4)) })) }, null, 2) + '\n');
record(JSONOUT, { format: 'json', reproducibility: 'geometric', command: cmd, units: 'm', sources: ['docs/technical/models/t4/terminal_ab_geometry.glb', 'docs/technical/models/t4/terminal_facturacion_geometry.glb', PATHS.plan, PATHS.checkin, MEASUREMENTS, SCALE, 'tools/docs/t4/docs-md.ts'] });

const dimTable = dims.map((d) => `| \`${d.id}\` | ${d.element} | **${m2(d.value)}** | ${d.measuredOn} | ${d.cls} | ${d.basis} | ${d.uncertainty} | ${d.code} |`).join('\n');
// F.2 (F-V05): two box conventions coexist. The scene inventories (data/scene-*.inventory.json, written in the browser by
// Box3.setFromObject) hold each mesh's LOCAL box transformed to the scene, a conservative box; the sheets and this
// document measure the transformed VERTICES. They are equal except for rotated meshes, where the transformed local box is
// larger. Computed here for both scenarios from the geometry GLB and the inventory, so that the difference is not read
// as a loss of fidelity.
const boxConventions = (['ab', 'facturacion'] as const).map((sc) => {
  const inv = (JSON.parse(readFileSync(abs(`${D}/data/scene-${sc}.inventory.json`), 'utf8')) as { meshes: Array<{ path: string; top: string; bbox: number[][] }> }).meshes;
  const ms = loadSceneGlb(`docs/technical/models/t4/terminal_${sc}_geometry.glb`);
  if (ms.length !== inv.length) throw new Error(`${sc}: ${ms.length} meshes in the GLB, ${inv.length} in the inventory`);
  const d = ms.map((m, i) => {
    const b = new THREE.Box3().setFromBufferAttribute(m.mesh.geometry.attributes['position'] as THREE.BufferAttribute), ib = inv[i]!.bbox;
    return { top: inv[i]!.top, d: Math.max(...[b.min.x - ib[0]![0]!, b.min.y - ib[0]![1]!, b.min.z - ib[0]![2]!, ib[1]![0]! - b.max.x, ib[1]![1]! - b.max.y, ib[1]![2]! - b.max.z].map(Math.abs)) };
  });
  const wide = d.filter((x) => x.d > 0.001), rest = d.filter((x) => x.d <= 0.001);
  return { sc, meshes: d.length, wide: wide.length, tops: [...new Set(wide.map((x) => x.top))], min: Math.min(...wide.map((x) => x.d)), max: Math.max(...wide.map((x) => x.d)), restMax: Math.max(...rest.map((x) => x.d)) };
});
const boxConventionText = `## Bounding-box conventions (F.2)

Two conventions coexist, and both are valid when they are named:

- **Inventory box** (\`data/scene-*.inventory.json\`, written in the browser with \`Box3.setFromObject\`): the local box of each mesh, transformed to the scene. It is conservative.
- **Vertex box** (sheets, GLB measurements and this document): the extremes of the transformed vertices.

They coincide except for rotated meshes. ${boxConventions.map((b) => `In the ${b.sc === 'ab' ? 'A/B' : 'check-in'} scene, ${b.wide} of ${b.meshes} meshes have an inventory box ${(b.min * 1000).toFixed(1)}–${(b.max * 1000).toFixed(1)} mm wider than their vertices, all of them the inclined arms of ${b.tops.join(', ')}; the other meshes differ by at most ${(b.restMax * 1000).toFixed(4)} mm.`).join(' ')} The difference is the convention, not a loss of geometry: the dimensions of the pillars in T4-003 are those of the vertices.
`;
writeFileSync(abs(`${D}/DIMENSIONS.md`), `# T4-P2 · dimensions with their provenance

Generated by \`tools/docs/t4/docs-md.ts\`. Data: [data/t4.dimensions.json](data/t4.dimensions.json). **All values are measured on the meshes of the real scene** (GLB exported from \`<Terminal>\` at commit \`7976663\`), except the two that are read from the configuration (counter pitch, kiosk footprint). The "Class" column says where the number comes from; "Uncertainty / reference" gives the range of our own measurements on T-12 when there is one.

Classes:
- **documented:** published by a verified source of [SOURCE_REGISTER.md](../../../SOURCE_REGISTER.md) (T-13, T-14).
- **inferred:** proportion measured by us on T-12 and converted with the reference scale ${String(t.scaleMPerPx)} m/px (range ${String(t.scaleRangeMPerPx[0])}–${String(t.scaleRangeMPerPx[1])}), approved in D-021.
- **didactic:** design decision of the simulation (location of counters, wait zones, cut partitions).
- **assumption:** **simulation assumption** without a source: heights, roof, pillars and furniture (D-018, D-028, D-029). They are estimates; they must not be cited as measurements of T4.
- **implemented:** results from the code from other values.

| ID | Element | Value (m) | Measured on | Class | Basis | Uncertainty / reference | Code |
|---|---|---|---|---|---|---|---|
${dimTable}

## Known differences from the references (documented, not corrected)

- **Pillars.** The model has a single row of 5 Y-shaped trees every 36 m, as they are **drawn** in T-12 (D-021). T-13 describes a structural grid of 9 × 18 m and struts every 18 m in the longitudinal direction; the model does not claim the real number of supports.
- **Roof.** The surface varies only with x (wave of ${m2(ROOF_AMPLITUDE)} m around ${m2(ROOF_BASE)} m, period 18 m). T-13 describes gull-wing roof beams with a 72 m span every 9 m. The model is a procedural finish (D-029), not a reconstruction of the roof.
- **Facade.** Mullions every ≈ 3 m (\`Math.round(w / 3)\` per pane); T-13 gives a facade module of 9 m. The height of each pane is that of the roof at its west end − 1 m (T4-OBS-2).
- **Pillar color.** It changes from yellow to orange with x within the sector (\`COLUMN_FROM\` → \`COLUMN_TO\`); it is a visual device of the model, not a measurement of the real gradient.
- **Clearances.** The island width (14.00) and the south clearance (9.50) fall outside the range by scales and inside the range with reading: the width was rounded and the south clearance was adjusted so that the depth adds up to 57 m (D-021). Full comparison in sheet [T4-010](sheets/T4-010.pdf).

${boxConventionText}`);
record(`${D}/DIMENSIONS.md`, { format: 'markdown', reproducibility: 'geometric', command: cmd, sources: [JSONOUT, 'tools/docs/t4/docs-md.ts', `${D}/data/scene-ab.inventory.json`, `${D}/data/scene-facturacion.inventory.json`, 'docs/technical/models/t4/terminal_ab_geometry.glb', 'docs/technical/models/t4/terminal_facturacion_geometry.glb'] });

// ------------------------------------------------------------------ navigation
const nav = JSON.parse(readFileSync(abs(`${D}/data/navigation.json`), 'utf8')) as { params: { robotNav: { footprintRadius: number; clearance: number }; passengerNav: { footprintRadius: number; clearance: number }; cellSize: number }; scenarios: Record<'ab' | 'facturacion', { scenarioId: string; withFurniture: boolean; furniture: string[]; robotHome: { x: number; y: number }; start: { x: number; y: number }; robotGrid: { cols: number; rows: number; cells: number; blocked: number; inflation: number; guaranteedClearance: number; discretisationMargin: number }; passengerGrid: { blocked: number; cells: number; inflation: number }; routes: Array<{ id: string; kind: string; label: string; place: string; robotStop: { x: number; y: number }; waitCentre: { x: number; y: number }; robot: { length: number; expanded: number } | null; passenger: { length: number } | null }> }>; furnitureEffect: { robot: { newlyBlocked: number; newlyBlockedBy: Record<string, number> }; passenger: { newlyBlocked: number } }; referenceRoutes: { check: Array<{ id: string; robotM: number; robotRef: number; passengerM: number; passengerRef: number }> } };
const nf = (n: number) => n.toLocaleString('en-US');
const sc = (k: 'ab' | 'facturacion') => nav.scenarios[k];
const routeRows = (['ab', 'facturacion'] as const).flatMap((k) => sc(k).routes.map((r) => `| ${k === 'ab' ? 'A/B' : 'check-in'} | ${r.label} | ${r.kind === 'flight' ? 'flight' : 'counter'} | ${r.place} | (${m2(r.robotStop.x)}; ${m2(r.robotStop.y)}) | ${r.robot ? m2(r.robot.length) : '—'} | ${r.passenger ? m2(r.passenger.length) : '—'} | ${r.robot ? nf(r.robot.expanded) : '—'} |`)).join('\n');
writeFileSync(abs(`${D}/NAVIGATION.md`), `# T4-P2 · implemented navigation (A/B vs check-in)

Generated by \`tools/docs/t4/docs-md.ts\` from [data/navigation.json](data/navigation.json), which \`tools/docs/t4/data.ts\` computes with the simulator code without modifying it: \`resolveDestinations\`, \`planWithFurniture\`, \`buildGrid\` and \`findPath\`. Sheets: [T4-008](sheets/T4-008.pdf) (grids) and [T4-009](sheets/T4-009.pdf) (routes).

## What changes between scenarios

The mission uses the check-in furniture as an obstacle **only if the scenario declares the check-in configuration** (${code('src/sim/mission/mission.ts', 'const navPlan = ck ? planWithFurniture(plan, ck) : plan')}):
- **A/B** (\`${sc('ab').scenarioId}\`): navigates without furniture. Two destinations, counters A and B.
- **Check-in** (\`${sc('facturacion').scenarioId}\`): navigates with ${sc('facturacion').furniture.length} furniture obstacles (${sc('facturacion').furniture.join(', ')}). Destinations: three flights (two share the queue of block 796–799) and one counter by number.

## Grids

Cell of ${m2(nav.params.cellSize)} m, ${sc('ab').robotGrid.cols} × ${sc('ab').robotGrid.rows} = ${nf(sc('ab').robotGrid.cells)} cells. A cell is blocked if its center lies closer than the **inflation** to an obstacle or to the sector edge; inflation = footprint + clearance + half cell diagonal (${m3(sc('ab').robotGrid.discretisationMargin)} m).

| Grid | Footprint + clearance (m) | Inflation (m) | Blocked A/B | Blocked check-in | Difference |
|---|---|---|---|---|---|
| Robot | ${m3(nav.params.robotNav.footprintRadius)} + ${m3(nav.params.robotNav.clearance)} (D-005) | ${m3(sc('ab').robotGrid.inflation)} | ${nf(sc('ab').robotGrid.blocked)} | ${nf(sc('facturacion').robotGrid.blocked)} | +${nf(nav.furnitureEffect.robot.newlyBlocked)} |
| Passenger | ${m3(nav.params.passengerNav.footprintRadius)} + ${m3(nav.params.passengerNav.clearance)} | ${m3(sc('ab').passengerGrid.inflation)} | ${nf(sc('ab').passengerGrid.blocked)} | ${nf(sc('facturacion').passengerGrid.blocked)} | +${nf(nav.furnitureEffect.passenger.newlyBlocked)} |

The robot counts match the phase A audit (N-4 in [../validation/audit-verification.json](../validation/audit-verification.json)). Cells added by each furniture obstacle (robot): ${Object.entries(nav.furnitureEffect.robot.newlyBlockedBy).map(([k, v]) => `${k} ${v}`).join(', ')}.

## A* routes

Robot: from its rest position (${m2(sc('ab').robotHome.x)}; ${m2(sc('ab').robotHome.y)}) to the stop of the wait zone of each destination. Passenger: from START-1 (${m2(sc('ab').start.x)}; ${m2(sc('ab').start.y)}) to the center of the wait zone; it is a **reference route**, because in the session the passenger is moved by the participant. 8-neighbor A* with line-of-sight smoothing (\`findPath\`).

| Scenario | Destination (screen) | Type | Place it guides to | Robot stop | Robot (m) | Passenger (m) | Expanded nodes |
|---|---|---|---|---|---|---|---|
${routeRows}

The A/B routes match the approved reference [docs/floorplans/t4-p2-checkin-routes.json](../../floorplans/t4-p2-checkin-routes.json) (D-022): ${nav.referenceRoutes.check.map((r) => `${r.id} ${m2(r.robotM)} / ${m2(r.passengerM)} m`).join('; ')}.

**Furniture effect:** to the same queue of block 796–799 (zone WZ-CK-A), the robot route does not change (${m2(sc('facturacion').routes[0]!.robot!.length)} m), but the passenger reference route goes from ${m2(sc('ab').routes[0]!.passenger!.length)} m to ${m2(sc('facturacion').routes[0]!.passenger!.length)} m because the queue belts close the direct passage.
`);
record(`${D}/NAVIGATION.md`, { format: 'markdown', reproducibility: 'geometric', command: cmd, sources: [`${D}/data/navigation.json`, 'tools/docs/t4/docs-md.ts'] });

// ------------------------------------------------------------------ observations
const arms = (id: string) => [3, 4, 5, 6].map((i) => meshBox('ab', id, i));
const py1 = groupBox('ab', (m) => m.top === 'PY-1'), py5 = groupBox('ab', (m) => m.top === 'PY-5'), armE5 = arms('PY-5').reduce((a, b) => (b.max.x > a.max.x ? b : a));
const roofPos = scene('ab').filter((m) => m.path === 'roof')[0]!.mesh.geometry.attributes['position']!; const roofAt = new Map<number, number>();
for (let i = 0; i < roofPos.count; i++) roofAt.set(Math.round(roofPos.getX(i) * 1000) / 1000, roofPos.getY(i));
const glassGaps = ['S-1', 'S-2', 'S-3', 'S-4', 'S-5'].map((id) => { const g = meshBox('ab', id, 0); const hs = [...roofAt.entries()].filter(([x]) => x >= g.min.x - 1e-6 && x <= g.max.x + 1e-6).map(([, y]) => y - g.max.y); return { id, top: g.max.y, min: Math.min(...hs), max: Math.max(...hs) }; });
const signs = checkin.blocks.map((b) => { const ms = scene('facturacion').filter((m) => m.path.startsWith(`checkin/block-${b.id}`)); const bx = (i: number) => new THREE.Box3().setFromBufferAttribute(ms[i]!.mesh.geometry.attributes['position'] as THREE.BufferAttribute); return { id: b.id, plane: bx(0), twin: bx(1), frame: bx(2) }; });
const av = loadSceneGlb('docs/technical/models/t4/passenger_avatar.glb').map((m) => new THREE.Box3().setFromBufferAttribute(m.mesh.geometry.attributes['position'] as THREE.BufferAttribute));
writeFileSync(abs(`${D}/OBSERVATIONS.md`), `# T4-P2 · technical observations (not corrected)

The delivered version (\`final-2026-12-11\`, \`7976663\`) **is not modified**. These observations were measured on the exported geometry of the real scene and are documented as possible future improvements, like OBS-1 to OBS-3 of the robot ([../robot/OBSERVATIONS.md](../robot/OBSERVATIONS.md)). Generated by \`tools/docs/t4/docs-md.ts\`.

| ID | Observation | Measurement on the geometry | Code | Visible effect | Possible future improvement (not applied) |
|---|---|---|---|---|---|
| T4-OBS-1 | The arms of the end pillars **extend outside the sector**: they are computed at ±3.6 m from the axis although PY-1 and PY-5 are 0.6 m from the sector boundaries (x = 0 and x = 144) | PY-1 reaches x = ${m2(py1.min.x)} m and PY-5 x = ${m2(py5.max.x)} m (sector 0–144). The east arm of PY-5 ends at a height of ${m2(armE5.max.y)} m, outside the roof | ${code(T, 'const arms = useMemo')} | In the exterior overview the end of the PY-5 arm sticks out next to the roof edge ([render](../renders/webgl/t4_ab_overview.jpg)); it is not noticeable inside | Limit the arms to the sector, or crop the sector with the end pillars outside it |
| T4-OBS-2 | Each facade pane has a **constant height** (roof at its west end − 1 m) while the roof undulates above it | Distance from the top edge of the glass to the roof: ${glassGaps.map((g) => `${g.id} ${m2(g.min)} to ${m2(g.max)} m`).join('; ')} (negative: the glass rises above the roof surface) | ${code(T, "case 'glass': return <Glass")} | Gaps and overlaps between glass and roof in the south elevation ([T4-005](sheets/T4-005.pdf)) | Trim the top edge of each pane with the roof function |
| T4-OBS-3 | The raised block sign appears **blank**: its two textured faces lie inside the frame box | ${signs.map((s) => `${s.id}: faces at z = ${m3(s.plane.min.z)} and ${m3(s.twin.min.z)}; frame from z ${m3(s.frame.min.z)} to ${m3(s.frame.max.z)}`).join('; ')} | ${code(CK, 'boxGeometry args={[w + 0.08, h + 0.08, 0.04]}')} | Only the dark frame is visible, in WebGL and in Cycles ([T4-007](sheets/T4-007.pdf)). The destination signage is still present on the departures board and on the number strips | Move the faces ±0.021 m away from the frame plane, or reduce the frame thickness |
| T4-OBS-4 | The passenger avatar **does not touch the floor**: the capsule (radius 0.22, length 1.10) is centered at 0.85 m | Lowest point of the capsule at ${m3(av[0]!.min.y)} m; head up to ${m3(av[1]!.max.y)} m | ${code('src/scene/Actors.tsx', 'capsuleGeometry args={[0.22, 1.1, 6, 12]}')} | Only in the observation and researcher views (the passenger view is first-person) | Center the capsule at 0.77 m |

Note on T4-OBS-3 for the academic report, the presentation and the check-in captures: [T4-OBS-3_NOTA.md](T4-OBS-3_NOTA.md).

Other modeling differences, which are not defects, are in [DIMENSIONS.md](DIMENSIONS.md) §"Known differences".
`);
record(`${D}/OBSERVATIONS.md`, { format: 'markdown', reproducibility: 'geometric', command: cmd, sources: ['docs/technical/models/t4/terminal_ab_geometry.glb', 'docs/technical/models/t4/terminal_facturacion_geometry.glb', 'docs/technical/models/t4/passenger_avatar.glb', T, CK, 'src/scene/Actors.tsx', 'tools/docs/t4/docs-md.ts'] });
console.log(`DIMENSIONS.md (${dims.length} dimensions) · NAVIGATION.md · OBSERVATIONS.md`);
console.log('OBS-2', JSON.stringify(glassGaps.map((g) => [g.id, m2(g.top), m2(g.min), m2(g.max)])));
console.log('OBS-3', JSON.stringify(signs.map((s) => [s.id, s.plane.min.z, s.twin.min.z, s.frame.min.z, s.frame.max.z])));
