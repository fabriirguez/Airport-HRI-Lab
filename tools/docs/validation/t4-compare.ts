// C · Correspondence between the floorplan JSON, the REAL scene (geometry GLBs exported from <Terminal>), the Blender
// import and the navigation of the simulator. Enforced checks (exit 1 on failure):
//  1. glTF validator: COMPLETE report (no message limit, never truncated) with 0 errors in the three T4 GLBs (C8).
//  2. Plan ↔ scene: every plan element that the scene builds is found in the GLB where the JSON puts it (≤ 1 mm),
//     ELEMENT BY ELEMENT, including each queue-barrier row with its posts and each kiosk (C8: a joint envelope of a
//     block or of the three kiosks did not prove that every element exists).
//  3. Scene ↔ Blender: EVERY top-level group of each GLB (named, or unnamed by its stable id `Node_<glTF index>`, the
//     name Blender's importer gives it) must exist in the Blender import with the same box (≤ 1 mm), and Blender must
//     have no extra group (C8: missing groups were skipped until C7).
//  4. WebGL ↔ Blender: IoU of the orthographic plan silhouettes without roof and floor (≥ 0.98, as for the robot).
//  5. Plan ⊂ scene: fraction of the plan obstacles whose body fills their plan shape covered by the WebGL silhouette
//     (≥ 0.99). This is NOT a total coverage: glass panes S-1…S-5 (0.05 m inside a 0.40 m navigation rectangle) and the
//     queue-belt rows (0.02 m inside 0.10 m) are thinner than a 0.1 m pixel and are excluded, each one listed with its
//     own figure; they are verified one by one by check 2. The first formulation, with every obstacle, gave 0.9895 /
//     0.9894 < 0.99 and was changed AFTER seeing that result (phase C report, §4); both figures are recorded.
//  6. Navigation: blocked cells equal to the phase A audit (N-4); A/B route lengths equal to the reference (± 0.01 m).
// Usage: node --no-warnings tools/docs/validation/t4-compare.ts [--blender-bboxes <json>] [--out <json>]
//        (other paths are for the regressions: the result is only recorded in the manifest when --out is under docs/)
import { readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { abs } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';
import { iou, readMask } from '../lib/raster.ts';
import { loadPlan, loadCheckin, PATHS } from '../lib/sources.ts';
import { loadSceneGlb, type SceneMesh } from '../t4/scene.ts';
import { glbTopGroups, validateGlb, type GltfReport } from './glb.ts';
import { pointInShape } from '../../../src/sim/world/geometry.ts';
import { OBSTACLE_TYPES, type PlanElement } from '../../../src/sim/world/floorplan.ts';

const arg = (k: string) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : undefined; };
const VAL = 'docs/technical/validation/t4', OUT = arg('--out') ?? `${VAL}/comparison.json`, BBOXES = arg('--blender-bboxes') ?? `${VAL}/blender_bboxes.json`;
const GLB = { ab: arg('--glb-ab') ?? 'docs/technical/models/t4/terminal_ab_geometry.glb', facturacion: arg('--glb-facturacion') ?? 'docs/technical/models/t4/terminal_facturacion_geometry.glb' } as const;
const AVATAR = 'docs/technical/models/t4/passenger_avatar.glb';
const TOL = 0.001; // m: float32 at coordinates up to 144 m is ≈ 1e-5 m; 1 mm leaves room for the exporters' rounding
type Key = keyof typeof GLB;
const plan = loadPlan(), checkin = loadCheckin(plan);
const scenes: Record<Key, SceneMesh[]> = { ab: loadSceneGlb(GLB.ab), facturacion: loadSceneGlb(GLB.facturacion) };
const box = (m: SceneMesh) => new THREE.Box3().setFromBufferAttribute(m.mesh.geometry.attributes['position'] as THREE.BufferAttribute);
const meshes = (k: Key, path: string) => scenes[k].filter((m) => m.path === path);
const r4 = (v: number) => Number(v.toFixed(4));
/** Box of the vertices of a mesh that satisfy a predicate (to isolate one element of a merged mesh). */
const subBox = (m: SceneMesh, pred: (v: THREE.Vector3) => boolean) => { const p = m.mesh.geometry.attributes['position']!, b = new THREE.Box3(), v = new THREE.Vector3(); let n = 0; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (pred(v)) { b.expandByPoint(v); n++; } } return { b, n }; };

// 1 ─ glTF validator (complete report; the shared utility throws if it is truncated)
const gltf: Record<string, GltfReport> = {};
for (const p of [GLB.ab, GLB.facturacion, AVATAR]) gltf[p] = await validateGlb(p);

// 2 ─ plan JSON ↔ scene geometry, element by element (main mesh of each element, scene-graph order of Terminal.tsx).
// D.1: an absent element, pane, merged mesh or post yields a structured row (id, ok: false, problem), never an exception.
type PlanRow = { id: string; type: string; scenario: Key; check: string; deviation: number | null; ok: boolean; problem?: string };
const planRows: PlanRow[] = [];
const cmp = (id: string, type: string, sc: Key, check: string, pairs: Array<[number, number]>, extra: string | null = null) => { const d = Math.max(...pairs.map(([a, b]) => Math.abs(a - b))); const ok = d <= TOL && !extra; planRows.push({ id, type, scenario: sc, check, deviation: Number.isFinite(d) ? r4(d) : null, ok, ...(ok ? {} : { problem: extra ?? `desviación ${Number.isFinite(d) ? r4(d) + ' m' : 'no medible'} > ${TOL} m` }) }); };
const absent = (id: string, type: string, sc: Key, check: string, problem: string) => planRows.push({ id, type, scenario: sc, check, deviation: null, ok: false, problem });
for (const sc of ['ab', 'facturacion'] as const) for (const e of plan.elements) {
  const s = e.shape, ms = meshes(sc, e.id);
  if (e.type === 'counter' && sc === 'facturacion') continue; // replaced by the block signage when a check-in configuration is mounted
  if (['footprint', 'start', 'waitZone'].includes(e.type) || (e.type === 'poi' && e.attrs['kind'] !== 'info')) continue;
  if (!ms.length) { absent(e.id, e.type, sc, 'grupo del elemento presente en la escena', 'grupo ausente en el GLB'); continue; }
  if (s.kind === 'rect' && e.type === 'glass') {
    // the pane is the mesh that spans the whole rectangle in x (the mullions are 0.08 m wide)
    const pane = ms.map(box).find((b) => b.max.x - b.min.x >= 0.9 * s.w);
    if (!pane) { absent(e.id, e.type, sc, 'paño propio: x = rectángulo, eje y = centro del rectángulo', `paño ausente (el grupo solo tiene ${ms.length} malla(s) más estrechas que el rectángulo)`); continue; }
    cmp(e.id, e.type, sc, 'paño propio: x = rectángulo, eje y = centro del rectángulo', [[pane.min.x, s.x], [pane.max.x, s.x + s.w], [(pane.min.z + pane.max.z) / 2, s.y + s.h / 2]]);
    continue;
  }
  const b = box(ms[0]!);
  if (s.kind === 'rect' && ['island', 'blocked', 'wall'].includes(e.type)) cmp(e.id, e.type, sc, 'caja de la malla principal = rectángulo (x, y)', [[b.min.x, s.x], [b.max.x, s.x + s.w], [b.min.z, s.y], [b.max.z, s.y + s.h]]);
  else if (s.kind === 'rect' && e.type === 'counter') cmp(e.id, e.type, sc, 'panel del marcador: y = rectángulo', [[b.min.z, s.y], [b.max.z, s.y + s.h]]);
  else if (s.kind === 'circle') cmp(e.id, e.type, sc, 'malla de base: centro y radio = círculo', [[(b.min.x + b.max.x) / 2, s.cx], [(b.min.z + b.max.z) / 2, s.cy], [(b.max.x - b.min.x) / 2, s.r]]);
}
// wait-zone rings (unnamed groups): a ring of outer radius r centred on each wait zone
for (const sc of ['ab', 'facturacion'] as const) for (const w of plan.waitZones) {
  if (w.shape.kind !== 'circle') continue; const c = w.shape;
  const ring = scenes[sc].filter((m) => m.path === '(sin nombre)').map(box).find((b) => Math.abs((b.min.x + b.max.x) / 2 - c.cx) < 0.01 && Math.abs((b.min.z + b.max.z) / 2 - c.cy) < 0.01 && Math.abs((b.max.x - b.min.x) / 2 - c.r) < 0.01);
  if (!ring) absent(w.id, 'waitZone', sc, 'anillo de radio r centrado en la zona', 'anillo ausente');
  else planRows.push({ id: w.id, type: 'waitZone', scenario: sc, check: 'anillo de radio r centrado en la zona', deviation: r4(Math.max(Math.abs((ring.min.x + ring.max.x) / 2 - c.cx), Math.abs((ring.min.z + ring.max.z) / 2 - c.cy), Math.abs((ring.max.x - ring.min.x) / 2 - c.r))), ok: true });
}
// check-in furniture (facturación), ONE ROW PER ELEMENT: each kiosk body and each queue-barrier row with its three posts.
// The merged meshes are identified by their geometry (not by their position in the group), and their absence is a row.
{
  const kioskCheck = 'cuerpo propio: 0,55 × 0,55 m centrado en su hueco, 1,35 m de alto';
  const bodiesCands = meshes('facturacion', 'kiosks').filter((m) => { const b = box(m); return Math.abs(b.min.y) < 0.01 && Math.abs(b.max.y - 1.35) < 0.01; });
  checkin.kiosks.forEach((k, i) => {
    const id = `KIOSK-${i + 1}`;
    if (bodiesCands.length !== 1) { absent(id, 'furniture', 'facturacion', kioskCheck, bodiesCands.length ? `malla fusionada de cuerpos de quiosco ambigua (${bodiesCands.length})` : 'malla fusionada de cuerpos de quiosco ausente'); return; }
    const { b, n } = subBox(bodiesCands[0]!, (v) => Math.abs(v.x - k.x) < 0.4 && Math.abs(v.z - k.y) < 0.4);
    if (!n) { absent(id, 'furniture', 'facturacion', kioskCheck, 'cuerpo ausente en su hueco'); return; }
    cmp(id, 'furniture', 'facturacion', kioskCheck, [[b.min.x, k.x - 0.275], [b.max.x, k.x + 0.275], [b.min.z, k.y - 0.275], [b.max.z, k.y + 0.275], [b.min.y, 0], [b.max.y, 1.35]]);
  });
  const rowCheck = 'fila propia: postes en x0, centro y x1 (bases Ø0,34), fila en y';
  for (const blk of checkin.blocks) {
    // barrier mesh = the only mesh of the block group lower than 1 m (sign planes, frame and poles are above 3.5 m)
    const cands = meshes('facturacion', `checkin/block-${blk.id}`).filter((m) => box(m).max.y < 1);
    blk.barriers.forEach((row, i) => {
      const id = `QB-${blk.id}-${i}`;
      if (cands.length !== 1) { absent(id, 'furniture', 'facturacion', rowCheck, cands.length ? `malla fusionada de cintas del bloque ${blk.id} ambigua (${cands.length})` : `malla fusionada de cintas del bloque ${blk.id} ausente`); return; }
      const merged = cands[0]!;
      const { b, n } = subBox(merged, (v) => Math.abs(v.z - row.y) < 0.25);
      if (!n) { absent(id, 'furniture', 'facturacion', rowCheck, 'fila ausente (ningún vértice en su y)'); return; }
      // a post is a vertical cylinder Ø0.06 up to 0.95 m; the belt ends (x0, x1) reach only 0.925 m, hence y > 0.94
      const posts = [0, 1, 2].map((j) => row.x0 + ((row.x1 - row.x0) * j) / 2);
      const missing = posts.filter((px) => subBox(merged, (v) => Math.abs(v.x - px) < 0.031 && Math.abs(v.z - row.y) < 0.031 && v.y > 0.94).n === 0);
      cmp(id, 'furniture', 'facturacion', rowCheck, [[b.min.x, row.x0 - 0.17], [b.max.x, row.x1 + 0.17], [b.min.z, row.y - 0.17], [b.max.z, row.y + 0.17]], missing.length ? `falta(n) el/los poste(s) en x = ${missing.map((x) => x.toFixed(2)).join(', ')} m` : null);
    });
  }
}
// declared differences (not errors): the floor covers the whole 144 × 80 plan rectangle, not only the SECTOR polygon
const floorMesh = meshes('ab', 'floor')[0];
const declared = floorMesh ? [{ element: 'floor', note: (() => { const f = box(floorMesh); return `El suelo cubre el rectángulo ${f.max.x - f.min.x} × ${f.max.z - f.min.z} m del plano completo, no solo el polígono SECTOR (Floor, Terminal.tsx).`; })() }] : [];
if (!floorMesh) absent('floor', 'floor', 'ab', 'suelo presente', 'malla del suelo ausente');

// 3 ─ identifiers and scene ↔ Blender import: complete, one to one, by stable group id (D.1)
// GLB: identifiers are the node name or Node_<glTF index>; duplicates, names that collide with Node_<index> and a missing
// root are identity problems. Blender: one record per top-level object with its RAW name; two objects whose names
// normalise to the same identifier (suffix .NNN removed) are an identity problem, never merged.
type BlenderJson = { blender: string; topObjects?: Record<Key, Array<{ name: string; base: string; min: number[] | null; max: number[] | null; meshes: number }>> };
const bl = JSON.parse(readFileSync(abs(BBOXES), 'utf8')) as BlenderJson;
type IdRow = { scenario: Key; source: 'GLB' | 'Blender'; id: string; problem: string; detail?: string };
const identity: IdRow[] = [];
type BRow = { scenario: Key; group: string; named: boolean; deviation: number | null; ok: boolean; problem?: string; blenderName?: string };
const blenderRows: BRow[] = [];
for (const sc of ['ab', 'facturacion'] as const) {
  const { groups: expected, problems } = glbTopGroups(GLB[sc]);
  for (const p of problems) identity.push({ scenario: sc, source: 'GLB', id: p.id, problem: p.problem, ...(p.nodes ? { detail: `nodos ${p.nodes.join(', ')}` } : {}) });
  const tops = bl.topObjects?.[sc];
  if (!tops) { identity.push({ scenario: sc, source: 'Blender', id: '(archivo)', problem: 'el archivo de cajas de Blender no tiene topObjects: no se puede comprobar la unicidad' }); continue; }
  const byBase = new Map<string, typeof tops>(); for (const t of tops) byBase.set(t.base, [...(byBase.get(t.base) ?? []), t]);
  for (const [id, list] of byBase) if (list.length > 1) identity.push({ scenario: sc, source: 'Blender', id, problem: `${list.length} objetos de Blender con el mismo identificador normalizado`, detail: list.map((t) => t.name).join(', ') });
  const got = new Map([...byBase].filter(([, l]) => l.length === 1).map(([id, l]) => [id, l[0]!]));
  for (const [id, g] of Object.entries(expected)) {
    const b = got.get(id);
    if (!b || !b.min || !b.max) { blenderRows.push({ scenario: sc, group: id, named: g.named, deviation: null, ok: false, problem: byBase.has(id) ? 'emparejamiento ambiguo en Blender' : 'falta en la importación de Blender' }); continue; }
    const d = Math.max(...[0, 1, 2].flatMap((i) => [Math.abs(b.min![i]! - g.min[i]!), Math.abs(b.max![i]! - g.max[i]!)]));
    blenderRows.push({ scenario: sc, group: id, named: g.named, deviation: r4(d), ok: d <= TOL, blenderName: b.name, ...(d > TOL ? { problem: 'caja distinta' } : {}) });
  }
  for (const id of byBase.keys()) if (!expected[id] && !problems.some((p) => p.id === id)) blenderRows.push({ scenario: sc, group: id, named: !id.startsWith('Node_'), deviation: null, ok: false, problem: 'sobra en Blender (no existe en el GLB)' });
}

// 4 / 5 ─ silhouettes at 0.1 m/px without roof and floor (top view, image up = north)
const raster = (pred: (x: number, y: number) => boolean, w: number, h: number) => { const px = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px[y * w + x] = pred((x + 0.5) * 0.1, (y + 0.5) * 0.1) ? 1 : 0; return { w, h, on: (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && px[y * w + x] === 1 }; };
const thin = (e: PlanElement) => e.type === 'glass' || e.id.startsWith('QB-');
const sil: Record<Key, { iouWebglBlender: number; webglPx: number; blenderPx: number; solidObstacles: { px: number; uncoveredPx: number; coveredByWebgl: number }; allObstacles: { px: number; uncoveredPx: number; coveredByWebgl: number }; excludedThinElements: Record<string, { px: number; coveredByWebgl: number; verifiedBy: string }> }> = {} as never;
for (const sc of ['ab', 'facturacion'] as const) {
  const wm = readMask(`${VAL}/webgl_${sc}_top_mask.png`), bm = readMask(`${VAL}/blender_${sc}_top_mask.png`);
  const els: PlanElement[] = [...plan.elements.filter((e) => OBSTACLE_TYPES.has(e.type) && !(sc === 'facturacion' && e.type === 'counter')), ...(sc === 'facturacion' ? checkin.obstacles : [])];
  const solid = els.filter((e) => !thin(e));
  const pm = raster((x, y) => solid.some((e) => pointInShape({ x, y }, e.shape)), wm.w, wm.h), pa = raster((x, y) => els.some((e) => pointInShape({ x, y }, e.shape)), wm.w, wm.h);
  const r = iou(wm, bm);
  const cover = (m: { w: number; h: number; on(x: number, y: number): boolean }) => { let c = 0, n = 0; for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.on(x, y)) { n++; if (wm.on(x, y)) c++; } return { c, n }; };
  const cs = cover(pm), ca = cover(pa);
  const excludedThinElements = Object.fromEntries(els.filter(thin).map((e) => { const q = cover(raster((x, y) => pointInShape({ x, y }, e.shape), wm.w, wm.h)); return [e.id, { px: q.n, coveredByWebgl: Number((q.n ? q.c / q.n : 1).toFixed(3)), verifiedBy: `plan.rows «${e.id}» (comprobación 2)` }]; }));
  sil[sc] = { iouWebglBlender: Number(r.iou.toFixed(4)), webglPx: r.a, blenderPx: r.b, solidObstacles: { px: cs.n, uncoveredPx: cs.n - cs.c, coveredByWebgl: Number((cs.c / cs.n).toFixed(6)) }, allObstacles: { px: ca.n, uncoveredPx: ca.n - ca.c, coveredByWebgl: Number((ca.c / ca.n).toFixed(4)) }, excludedThinElements };
}

// 6 ─ navigation (computed by tools/docs/t4/data.ts with the simulator's own code)
const nav = JSON.parse(readFileSync(abs('docs/technical/t4/data/navigation.json'), 'utf8')) as { scenarios: Record<Key, { robotGrid: { blocked: number; cols: number; rows: number; inflation: number } }>; referenceRoutes: { check: Array<{ id: string; robotM: number; robotRef: number; passengerM: number; passengerRef: number }> } };
const audit = JSON.parse(readFileSync(abs('docs/technical/validation/audit-verification.json'), 'utf8')) as unknown;
const findN4 = (o: unknown): Record<string, number> | null => { if (Array.isArray(o)) { for (const x of o) { const r = findN4(x); if (r) return r; } } else if (o && typeof o === 'object') { const r = o as Record<string, unknown>; if (r['id'] === 'N-4') return r['measured'] as Record<string, number>; for (const v of Object.values(r)) { const q = findN4(v); if (q) return q; } } return null; };
const n4 = findN4(audit)!;
const navigation = {
  blockedAB: { now: nav.scenarios.ab.robotGrid.blocked, audit: n4['blockedCellsAB']! }, blockedFacturacion: { now: nav.scenarios.facturacion.robotGrid.blocked, audit: n4['blockedCellsFacturacion']! },
  grid: `${nav.scenarios.ab.robotGrid.cols} × ${nav.scenarios.ab.robotGrid.rows}, inflado ${nav.scenarios.ab.robotGrid.inflation} m`, routes: nav.referenceRoutes.check,
};

const checks = {
  gltfCompleteNoErrors: Object.values(gltf).every((g) => g.errors === 0 && g.truncated === false),
  uniqueIdentifiers: identity.length === 0,
  planInScene: planRows.every((r) => r.ok),
  sceneVsBlenderComplete: blenderRows.length > 0 && blenderRows.every((r) => r.ok),
  iouWebglBlender: Object.values(sil).every((s) => s.iouWebglBlender >= 0.98),
  solidObstaclesCovered: Object.values(sil).every((s) => s.solidObstacles.coveredByWebgl >= 0.99),
  gridsAsAudit: navigation.blockedAB.now === navigation.blockedAB.audit && navigation.blockedFacturacion.now === navigation.blockedFacturacion.audit,
  routesAsReference: navigation.routes.every((r) => Math.abs(r.robotM - r.robotRef) <= 0.01 && Math.abs(r.passengerM - r.passengerRef) <= 0.01),
};
const passed = Object.values(checks).every(Boolean);
const bCount = (sc: Key) => { const rows = blenderRows.filter((r) => r.scenario === sc); const exp = rows.filter((r) => r.problem !== 'sobra en Blender (no existe en el GLB)'); return { expected: exp.length, named: exp.filter((r) => r.named).length, unnamed: exp.filter((r) => !r.named).length, matched: exp.filter((r) => r.ok).length, missing: rows.filter((r) => r.problem?.startsWith('falta')).map((r) => r.group), extra: rows.filter((r) => r.problem?.startsWith('sobra')).map((r) => r.group), boxMismatch: rows.filter((r) => r.problem === 'caja distinta').map((r) => r.group) }; };
const result = {
  method: 'Ver cabecera de tools/docs/validation/t4-compare.ts. Tolerancia de cajas 1 mm; IoU de siluetas ≥ 0,98 (mismo umbral que el robot); cobertura de los obstáculos MACIZOS del plano ≥ 0,99, que no es una cobertura total (excluye vidrios y cintas, comprobados uno a uno por cajas).',
  checks, passed, tolerances: { boxMm: TOL * 1000, iou: 0.98, solidObstaclesCovered: 0.99, routeM: 0.01 },
  gltf,
  identity,
  plan: { rows: planRows, elements: planRows.length, failing: planRows.filter((r) => !r.ok).map((r) => ({ scenario: r.scenario, id: r.id, problem: r.problem })), maxDeviation: r4(Math.max(0, ...planRows.filter((r) => r.deviation !== null).map((r) => r.deviation!))), declared },
  blender: { version: bl.blender, bboxesFile: BBOXES, summary: { ab: bCount('ab'), facturacion: bCount('facturacion') }, rows: blenderRows, maxDeviation: r4(Math.max(0, ...blenderRows.filter((r) => r.deviation !== null).map((r) => r.deviation!))) },
  silhouettes: sil,
  coverageHistory: 'Primera formulación (fase C, antes del cambio): todos los obstáculos del plano, umbral 0,99 → 0,9895 (A/B) y 0,9894 (facturación), por debajo del umbral. Después de ver ese resultado se excluyeron los elementos más finos que un píxel de 0,1 m (vidrios S-1…S-5 y filas de cintas QB-*), que se comprueban uno a uno en plan.rows. La cifra con exclusiones (solidObstacles) no es una cobertura total; la cifra con todos los obstáculos (allObstacles) se conserva.',
  navigation,
};
writeFileSync(abs(OUT), JSON.stringify(result, null, 2) + '\n');
if (OUT.startsWith('docs/')) record(OUT, { format: 'json', reproducibility: 'visual', command: 'node --no-warnings tools/docs/validation/t4-compare.ts', sources: [GLB.ab, GLB.facturacion, AVATAR, PATHS.plan, PATHS.checkin, BBOXES, `${VAL}/webgl_ab_top_mask.png`, `${VAL}/webgl_facturacion_top_mask.png`, `${VAL}/blender_ab_top_mask.png`, `${VAL}/blender_facturacion_top_mask.png`, 'docs/technical/t4/data/navigation.json', 'docs/technical/validation/audit-verification.json', 'tools/docs/validation/t4-compare.ts', 'tools/docs/validation/glb.ts'], tools: { 'gltf-validator': Object.values(gltf)[0]!.validatorVersion } });
for (const [p, g] of Object.entries(gltf)) console.log(`glTF ${p.split('/').at(-1)}: informe completo · ${g.errors} errores, ${g.warnings} avisos, ${g.infos} informativos`);
console.log(`identificadores: ${identity.length ? identity.map((p) => `${p.scenario}/${p.source} «${p.id}»: ${p.problem}${p.detail ? ` (${p.detail})` : ''}`).join(' · ') : 'únicos en los GLB y en Blender, emparejamiento uno a uno'}`);
console.log(`plano ↔ escena: ${planRows.filter((r) => r.ok).length}/${planRows.length} elementos, uno a uno, desviación máx. ${result.plan.maxDeviation} m${planRows.some((r) => !r.ok) ? ' · FALLAN: ' + planRows.filter((r) => !r.ok).map((r) => `${r.scenario}:${r.id} (${r.problem})`).join(', ') : ''}`);
for (const sc of ['ab', 'facturacion'] as const) { const s = result.blender.summary[sc]; console.log(`escena ↔ Blender ${sc}: ${s.matched}/${s.expected} grupos esperados emparejados (${s.named} con nombre, ${s.unnamed} sin nombre por Node_<índice>)${s.missing.length ? ` · FALTAN: ${s.missing.join(', ')}` : ''}${s.extra.length ? ` · SOBRAN: ${s.extra.join(', ')}` : ''}${s.boxMismatch.length ? ` · CAJA DISTINTA: ${s.boxMismatch.join(', ')}` : ''}`); }
for (const [k, s] of Object.entries(sil)) console.log(`siluetas ${k}: IoU WebGL/Blender ${s.iouWebglBlender} · obstáculos macizos cubiertos ${s.solidObstacles.coveredByWebgl} (${s.solidObstacles.uncoveredPx} de ${s.solidObstacles.px} px sin cubrir) · todos los obstáculos ${s.allObstacles.coveredByWebgl} · excluidos: ${Object.entries(s.excludedThinElements).map(([id, e]) => `${id} ${e.coveredByWebgl}`).join(', ')}`);
console.log(`rejillas: ${JSON.stringify(navigation.blockedAB)} ${JSON.stringify(navigation.blockedFacturacion)} · rutas: ${navigation.routes.map((r) => `${r.id} ${r.robotM}/${r.robotRef} ${r.passengerM}/${r.passengerRef}`).join(' · ')}`);
console.log(JSON.stringify(checks), passed ? 'APROBADO' : 'FALLA');
if (!passed) process.exitCode = 1;
