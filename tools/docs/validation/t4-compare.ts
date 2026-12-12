// C · Correspondence between the floorplan JSON, the REAL scene (geometry GLBs exported from <Terminal>), the Blender
// import and the navigation of the simulator. Enforced checks (exit 1 on failure):
//  1. glTF validator: 0 errors in the three T4 GLBs (warnings listed).
//  2. Plan ↔ scene: every plan element that the scene builds is found in the GLB where the JSON puts it (≤ 1 mm).
//  3. Scene ↔ Blender: per-element bounding boxes of the GLB and of the Blender import (≤ 1 mm).
//  4. WebGL ↔ Blender: IoU of the orthographic plan silhouettes without roof and floor (≥ 0.98, as for the robot).
//  5. Plan ⊂ scene: fraction of the plan obstacles whose body fills their plan shape (islands, pillars, walls, void
//     bands, information point, kiosks) covered by the WebGL silhouette (≥ 0.99). Glass panes (0,05 m inside a 0,40 m
//     navigation rectangle) and queue belts (0,02 m inside 0,10 m) are thinner than a 0,1 m pixel by design: they are
//     verified exactly by check 2 and reported here only for information (first formulation of this check, which
//     included them, gave 0,9895; see the phase C report).
//  6. Navigation: blocked cells equal to the phase A audit (N-4); A/B route lengths equal to the reference (± 0.01 m).
// Usage: node --no-warnings tools/docs/validation/t4-compare.ts
import { readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { abs } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';
import { iou, readMask } from '../lib/raster.ts';
import { loadPlan, loadCheckin, PATHS } from '../lib/sources.ts';
import { loadSceneGlb, type SceneMesh } from '../t4/scene.ts';
import { validateGlb } from './glb.ts';
import { pointInShape } from '../../../src/sim/world/geometry.ts';
import { OBSTACLE_TYPES, type PlanElement } from '../../../src/sim/world/floorplan.ts';

const VAL = 'docs/technical/validation/t4', OUT = `${VAL}/comparison.json`;
const GLB = { ab: 'docs/technical/models/t4/terminal_ab_geometry.glb', facturacion: 'docs/technical/models/t4/terminal_facturacion_geometry.glb' } as const;
const AVATAR = 'docs/technical/models/t4/passenger_avatar.glb';
const TOL = 0.001; // m: float32 at coordinates up to 144 m is ≈ 1e-5 m; 1 mm leaves room for the exporters' rounding
type Key = keyof typeof GLB;
const plan = loadPlan(), checkin = loadCheckin(plan);
const scenes: Record<Key, SceneMesh[]> = { ab: loadSceneGlb(GLB.ab), facturacion: loadSceneGlb(GLB.facturacion) };
const box = (m: SceneMesh) => new THREE.Box3().setFromBufferAttribute(m.mesh.geometry.attributes['position'] as THREE.BufferAttribute);
const meshes = (k: Key, path: string) => scenes[k].filter((m) => m.path === path);
const r4 = (v: number) => Number(v.toFixed(4));

// 1 ─ glTF validator
const gltf: Record<string, Awaited<ReturnType<typeof validateGlb>>> = {};
for (const p of [GLB.ab, GLB.facturacion, AVATAR]) gltf[p] = await validateGlb(p);

// 2 ─ plan JSON ↔ scene geometry (main mesh of each element, scene-graph order of Terminal.tsx)
type PlanRow = { id: string; type: string; scenario: Key; check: string; deviation: number; ok: boolean };
const planRows: PlanRow[] = [];
const cmp = (id: string, type: string, sc: Key, check: string, pairs: Array<[number, number]>) => { const d = Math.max(...pairs.map(([a, b]) => Math.abs(a - b))); planRows.push({ id, type, scenario: sc, check, deviation: r4(d), ok: d <= TOL }); };
for (const sc of ['ab', 'facturacion'] as const) for (const e of plan.elements) {
  const s = e.shape, ms = meshes(sc, e.id);
  if (e.type === 'counter' && sc === 'facturacion') continue; // replaced by the block signage when a check-in configuration is mounted
  if (['footprint', 'start', 'waitZone'].includes(e.type) || (e.type === 'poi' && e.attrs['kind'] !== 'info')) continue;
  if (!ms.length) { planRows.push({ id: e.id, type: e.type, scenario: sc, check: 'malla presente', deviation: NaN, ok: false }); continue; }
  const b = box(ms[0]!);
  if (s.kind === 'rect' && ['island', 'blocked', 'wall'].includes(e.type)) cmp(e.id, e.type, sc, 'caja de la malla principal = rectángulo (x, y)', [[b.min.x, s.x], [b.max.x, s.x + s.w], [b.min.z, s.y], [b.max.z, s.y + s.h]]);
  else if (s.kind === 'rect' && e.type === 'glass') cmp(e.id, e.type, sc, 'paño: x = rectángulo, eje y = centro del rectángulo', [[b.min.x, s.x], [b.max.x, s.x + s.w], [(b.min.z + b.max.z) / 2, s.y + s.h / 2]]);
  else if (s.kind === 'rect' && e.type === 'counter') cmp(e.id, e.type, sc, 'panel del marcador: y = rectángulo', [[b.min.z, s.y], [b.max.z, s.y + s.h]]);
  else if (s.kind === 'circle') cmp(e.id, e.type, sc, 'malla de base: centro y radio = círculo', [[(b.min.x + b.max.x) / 2, s.cx], [(b.min.z + b.max.z) / 2, s.cy], [(b.max.x - b.min.x) / 2, s.r]]);
}
// wait-zone rings (unnamed groups): a ring of outer radius r centred on each wait zone
for (const sc of ['ab', 'facturacion'] as const) for (const w of plan.waitZones) {
  if (w.shape.kind !== 'circle') continue; const c = w.shape;
  const ring = scenes[sc].filter((m) => m.path === '(sin nombre)').map(box).find((b) => Math.abs((b.min.x + b.max.x) / 2 - c.cx) < 0.01 && Math.abs((b.min.z + b.max.z) / 2 - c.cy) < 0.01 && Math.abs((b.max.x - b.min.x) / 2 - c.r) < 0.01);
  planRows.push({ id: w.id, type: 'waitZone', scenario: sc, check: 'anillo de radio r centrado en la zona', deviation: ring ? r4(Math.max(Math.abs((ring.min.x + ring.max.x) / 2 - c.cx), Math.abs((ring.min.z + ring.max.z) / 2 - c.cy), Math.abs((ring.max.x - ring.min.x) / 2 - c.r))) : NaN, ok: !!ring });
}
// check-in furniture (facturación): kiosks and queue barriers where the configuration puts them
{
  const kb = box(meshes('facturacion', 'kiosks')[0]!), ks = checkin.kiosks;
  cmp('KIOSK-1…3', 'furniture', 'facturacion', 'cuerpos de quiosco = huecos de 0,55 m de la configuración', [[kb.min.x, Math.min(...ks.map((k) => k.x)) - 0.275], [kb.max.x, Math.max(...ks.map((k) => k.x)) + 0.275], [kb.min.z, Math.min(...ks.map((k) => k.y)) - 0.275], [kb.max.z, Math.max(...ks.map((k) => k.y)) + 0.275]]);
  for (const bl of checkin.blocks) {
    const bb = box(meshes('facturacion', `checkin/block-${bl.id}`).at(-1)!), xs = bl.barriers.flatMap((r) => [r.x0, r.x1]), ys = bl.barriers.map((r) => r.y);
    cmp(`QB-${bl.id}`, 'furniture', 'facturacion', 'cintas: postes en x0…x1 de cada fila (± base Ø0,34), filas en y', [[bb.min.x, Math.min(...xs) - 0.17], [bb.max.x, Math.max(...xs) + 0.17], [bb.min.z, Math.min(...ys) - 0.17], [bb.max.z, Math.max(...ys) + 0.17]]);
  }
}
// declared differences (not errors): the floor covers the whole 144 × 80 plan rectangle, not only the SECTOR polygon
const floorB = box(meshes('ab', 'floor')[0]!);
const declared = [{ element: 'floor', note: `El suelo cubre el rectángulo ${floorB.max.x - floorB.min.x} × ${floorB.max.z - floorB.min.z} m del plano completo, no solo el polígono SECTOR (Floor, Terminal.tsx).` }];

// 3 ─ scene ↔ Blender import, per top-level element
const bl = JSON.parse(readFileSync(abs(`${VAL}/blender_bboxes.json`), 'utf8')) as { blender: string; groups: Record<Key, Record<string, { min: number[]; max: number[] }>> };
const blenderRows: Array<{ scenario: Key; group: string; deviation: number; ok: boolean }> = []; const unmatched: Record<Key, string[]> = { ab: [], facturacion: [] };
for (const sc of ['ab', 'facturacion'] as const) {
  const groups = new Map<string, THREE.Box3>(); for (const m of scenes[sc]) { const g = groups.get(m.top) ?? new THREE.Box3(); g.union(box(m)); groups.set(m.top, g); }
  for (const [name, g] of groups) {
    const b = bl.groups[sc][name]; if (!b) { unmatched[sc].push(name); continue; }
    const d = Math.max(...[0, 1, 2].flatMap((i) => [Math.abs(b.min[i]! - g.min.getComponent(i)), Math.abs(b.max[i]! - g.max.getComponent(i))]));
    blenderRows.push({ scenario: sc, group: name, deviation: r4(d), ok: d <= TOL });
  }
}

// 4 / 5 ─ silhouettes at 0.1 m/px without roof and floor (top view, image up = north)
const raster = (pred: (x: number, y: number) => boolean, w: number, h: number) => { const px = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px[y * w + x] = pred((x + 0.5) * 0.1, (y + 0.5) * 0.1) ? 1 : 0; return { w, h, on: (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && px[y * w + x] === 1 }; };
const thin = (e: PlanElement) => e.type === 'glass' || e.id.startsWith('QB-');
const sil: Record<Key, { iouWebglBlender: number; webglPx: number; blenderPx: number; planObstaclePx: number; planCoveredByWebgl: number; allObstaclesCovered: number; thinElements: Record<string, number> }> = {} as never;
for (const sc of ['ab', 'facturacion'] as const) {
  const wm = readMask(`${VAL}/webgl_${sc}_top_mask.png`), bm = readMask(`${VAL}/blender_${sc}_top_mask.png`);
  const els: PlanElement[] = [...plan.elements.filter((e) => OBSTACLE_TYPES.has(e.type) && !(sc === 'facturacion' && e.type === 'counter')), ...(sc === 'facturacion' ? checkin.obstacles : [])];
  const solid = els.filter((e) => !thin(e));
  const pm = raster((x, y) => solid.some((e) => pointInShape({ x, y }, e.shape)), wm.w, wm.h), pa = raster((x, y) => els.some((e) => pointInShape({ x, y }, e.shape)), wm.w, wm.h);
  const r = iou(wm, bm);
  const cover = (m: { w: number; h: number; on(x: number, y: number): boolean }) => { let c = 0, n = 0; for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.on(x, y)) { n++; if (wm.on(x, y)) c++; } return { c, n }; };
  const cs = cover(pm), ca = cover(pa);
  const thinElements = Object.fromEntries(els.filter(thin).map((e) => { const m = raster((x, y) => pointInShape({ x, y }, e.shape), wm.w, wm.h); const q = cover(m); return [e.id, Number((q.n ? q.c / q.n : 1).toFixed(3))]; }));
  sil[sc] = { iouWebglBlender: Number(r.iou.toFixed(4)), webglPx: r.a, blenderPx: r.b, planObstaclePx: cs.n, planCoveredByWebgl: Number((cs.c / cs.n).toFixed(4)), allObstaclesCovered: Number((ca.c / ca.n).toFixed(4)), thinElements };
}

// 6 ─ navigation (computed by tools/docs/t4/data.ts with the simulator's own code)
const nav = JSON.parse(readFileSync(abs('docs/technical/t4/data/navigation.json'), 'utf8')) as { scenarios: Record<Key, { robotGrid: { blocked: number; cols: number; rows: number; inflation: number } }>; referenceRoutes: { check: Array<{ id: string; robotM: number; robotRef: number; passengerM: number; passengerRef: number }> } };
const audit = JSON.parse(readFileSync(abs('docs/technical/validation/audit-verification.json'), 'utf8')) as { checks?: Array<{ id: string; measured: Record<string, number> }> } & Record<string, unknown>;
const findN4 = (o: unknown): Record<string, number> | null => { if (Array.isArray(o)) { for (const x of o) { const r = findN4(x); if (r) return r; } } else if (o && typeof o === 'object') { const r = o as Record<string, unknown>; if (r['id'] === 'N-4') return r['measured'] as Record<string, number>; for (const v of Object.values(r)) { const q = findN4(v); if (q) return q; } } return null; };
const n4 = findN4(audit)!;
const navigation = {
  blockedAB: { now: nav.scenarios.ab.robotGrid.blocked, audit: n4['blockedCellsAB']! }, blockedFacturacion: { now: nav.scenarios.facturacion.robotGrid.blocked, audit: n4['blockedCellsFacturacion']! },
  grid: `${nav.scenarios.ab.robotGrid.cols} × ${nav.scenarios.ab.robotGrid.rows}, inflado ${nav.scenarios.ab.robotGrid.inflation} m`, routes: nav.referenceRoutes.check,
};

const checks = {
  gltfNoErrors: Object.values(gltf).every((g) => g.errors === 0),
  planInScene: planRows.every((r) => r.ok),
  sceneVsBlender: blenderRows.every((r) => r.ok) && blenderRows.length > 0,
  iouWebglBlender: Object.values(sil).every((s) => s.iouWebglBlender >= 0.98),
  planCovered: Object.values(sil).every((s) => s.planCoveredByWebgl >= 0.99),
  gridsAsAudit: navigation.blockedAB.now === navigation.blockedAB.audit && navigation.blockedFacturacion.now === navigation.blockedFacturacion.audit,
  routesAsReference: navigation.routes.every((r) => Math.abs(r.robotM - r.robotRef) <= 0.01 && Math.abs(r.passengerM - r.passengerRef) <= 0.01),
};
const passed = Object.values(checks).every(Boolean);
const result = {
  method: 'Ver cabecera de tools/docs/validation/t4-compare.ts. Tolerancia de cajas 1 mm; IoU de siluetas ≥ 0,98 (mismo umbral que el robot); cobertura de los obstáculos macizos del plano ≥ 0,99 (vidrios y cintas, más finos que un píxel de 0,1 m, se comprueban en la comparación de cajas).',
  checks, passed, tolerances: { boxMm: TOL * 1000, iou: 0.98, planCovered: 0.99, routeM: 0.01 },
  gltf, plan: { rows: planRows, maxDeviation: r4(Math.max(...planRows.filter((r) => Number.isFinite(r.deviation)).map((r) => r.deviation))), declared },
  blender: { version: bl.blender, rows: blenderRows, maxDeviation: r4(Math.max(...blenderRows.map((r) => r.deviation))), unmatched },
  silhouettes: sil, navigation,
};
writeFileSync(abs(OUT), JSON.stringify(result, null, 2) + '\n');
record(OUT, { format: 'json', reproducibility: 'visual', command: 'node --no-warnings tools/docs/validation/t4-compare.ts', sources: [GLB.ab, GLB.facturacion, AVATAR, PATHS.plan, PATHS.checkin, `${VAL}/blender_bboxes.json`, `${VAL}/webgl_ab_top_mask.png`, `${VAL}/webgl_facturacion_top_mask.png`, `${VAL}/blender_ab_top_mask.png`, `${VAL}/blender_facturacion_top_mask.png`, 'docs/technical/t4/data/navigation.json', 'docs/technical/validation/audit-verification.json', 'tools/docs/validation/t4-compare.ts'], tools: { 'gltf-validator': Object.values(gltf)[0]!.validatorVersion } });
for (const [p, g] of Object.entries(gltf)) console.log(`glTF ${p.split('/').at(-1)}: ${g.errors} errores, ${g.warnings} avisos ${JSON.stringify(g.codes)}`);
console.log(`plano ↔ escena: ${planRows.filter((r) => r.ok).length}/${planRows.length} elementos, desviación máx. ${result.plan.maxDeviation} m${planRows.some((r) => !r.ok) ? ' · FALLAN: ' + planRows.filter((r) => !r.ok).map((r) => `${r.scenario}:${r.id}`).join(', ') : ''}`);
console.log(`escena ↔ Blender: ${blenderRows.filter((r) => r.ok).length}/${blenderRows.length} grupos, desviación máx. ${result.blender.maxDeviation} m · sin pareja: ${JSON.stringify(unmatched)}`);
for (const [k, s] of Object.entries(sil)) console.log(`siluetas ${k}: IoU WebGL/Blender ${s.iouWebglBlender} · obstáculos macizos del plano cubiertos por WebGL ${s.planCoveredByWebgl} (todos, incluidos los finos: ${s.allObstaclesCovered}) · finos ${JSON.stringify(s.thinElements)}`);
console.log(`rejillas: ${JSON.stringify(navigation.blockedAB)} ${JSON.stringify(navigation.blockedFacturacion)} · rutas: ${navigation.routes.map((r) => `${r.id} ${r.robotM}/${r.robotRef} ${r.passengerM}/${r.passengerRef}`).join(' · ')}`);
console.log(JSON.stringify(checks), passed ? 'APROBADO' : 'FALLA');
if (!passed) process.exitCode = 1;
