// B6 · Correspondence between the simulator geometry, the technical drawings and the Blender import.
//  1. Per-part bounding boxes: source (three.js, robot/data) vs GLB (its own vertex data) vs Blender (import).
//  2. Orthographic silhouettes at 1 px = 1 mm: WebGL (app renderer) vs Blender (Workbench) → IoU and extents.
//  3. Drawing vs rendered geometry: (a) share of drawn visible-line samples lying on the rendered robot (≤ 1 px);
//     (b) share of rendered outline pixels covered by a drawn line (≤ 1.5 px).
// Usage: node --no-warnings tools/docs/validation/robot-compare.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { abs } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';
import { VIEWS, type Pt } from '../lib/hlr.ts';
import { view } from '../robot/common.ts';
import { glbBoxes, glbMeshNameIssues, validateGlb } from './glb.ts';
import { readMask, type Img } from '../lib/raster.ts';
import { readdirSync } from 'node:fs';

const VAL = 'docs/technical/validation/robot';
const EXTENT = { front: { l: -0.6, r: 0.6, b: -0.05, t: 2.0 }, leftSide: { l: -0.65, r: 0.35, b: -0.05, t: 2.0 }, top: { l: -0.6, r: 0.6, b: -0.3, t: 0.65 } } as const;
type V = keyof typeof EXTENT;

const bboxOf = (m: Img) => { let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.on(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { x0, x1, y0, y1 }; };

function rasterLines(lines: Pt[][], ext: (typeof EXTENT)[V], w: number, h: number): Uint8Array {
  const r = new Uint8Array(w * h);
  const X = (x: number) => (x - ext.l) * 1000, Y = (y: number) => (ext.t - y) * 1000;
  for (const l of lines) for (let i = 1; i < l.length; i++) {
    const a = l[i - 1]!, b = l[i]!, n = Math.max(1, Math.ceil(Math.hypot(X(b[0]) - X(a[0]), Y(b[1]) - Y(a[1])) * 2));
    for (let k = 0; k <= n; k++) { const x = Math.floor(X(a[0] + ((b[0] - a[0]) * k) / n)), y = Math.floor(Y(a[1] + ((b[1] - a[1]) * k) / n)); if (x >= 0 && y >= 0 && x < w && y < h) r[y * w + x] = 1; }
  }
  return r;
}
const near = (r: Uint8Array, w: number, h: number, x: number, y: number, d: number) => { for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < w && Y < h && r[Y * w + X]) return true; } return false; };

const result: Record<string, unknown> = { units: 'mm (1 px = 1 mm in the silhouettes)', source: 'src/scene/robot/concepts/conceptB.ts @ 7976663' };

// 1. bounding boxes
const src = JSON.parse(readFileSync(abs('docs/technical/robot/data/companero.geometry.json'), 'utf8')) as { meshes: Array<{ name: string; bboxWorldMm: { min: number[]; max: number[] } }> };
const glb = glbBoxes('docs/technical/models/robot/companero_geometry.glb');
const bl = (JSON.parse(readFileSync(abs(`${VAL}/blender_bboxes.json`), 'utf8')) as { objects: Record<string, { min: number[]; max: number[] }>; blender: string });
const parts = src.meshes.map((m) => {
  const g = glb[m.name], b = bl.objects[m.name];
  const d = (x?: { min: number[]; max: number[] }) => (x ? Math.max(...[0, 1, 2].flatMap((i) => [Math.abs(x.min[i]! * 1000 - m.bboxWorldMm.min[i]!), Math.abs(x.max[i]! * 1000 - m.bboxWorldMm.max[i]!)])) : null);
  return { part: m.name, sourceMm: m.bboxWorldMm, glbMaxDiffMm: d(g), blenderMaxDiffMm: d(b), inGlb: !!g, inBlender: !!b };
});
const TOL_BOX = 0.1; // mm: the source JSON is rounded to 0.1 mm (±0.05); float32 storage adds < 0.001 mm at these sizes
result['boundingBoxes'] = { tolerance: TOL_BOX, blender: bl.blender, maxGlbDiff: Math.max(...parts.map((p) => p.glbMaxDiffMm ?? Infinity)), maxBlenderDiff: Math.max(...parts.map((p) => p.blenderMaxDiffMm ?? Infinity)), parts };

// 2–3. silhouettes and drawings
const views: Record<string, unknown> = {};
for (const v of Object.keys(EXTENT) as V[]) {
  const wm = readMask(`${VAL}/webgl_${v}_mask.png`), bm = readMask(`${VAL}/blender_${v}_mask.png`);
  let inter = 0, uni = 0; for (let y = 0; y < wm.h; y++) for (let x = 0; x < wm.w; x++) { const a = wm.on(x, y), b = bm.on(x, y); if (a && b) inter++; if (a || b) uni++; }
  const r = await view('companero', VIEWS[v]!);
  const vis = rasterLines(r.visible, EXTENT[v], wm.w, wm.h), all = rasterLines([...r.visible, ...r.hidden, ...r.phantom], EXTENT[v], wm.w, wm.h);
  // Parts that are FLAT in this view (projected width or height < 1 mm: screens, label and pennant planes seen exactly
  // edge-on) are drawn as a line, as a lamina seen edge-on should be, but WebGL rasterises them as nothing. Samples off
  // the silhouette inside such a part's projected box are counted apart (C: before the fix of lib/hlr.ts chain(), the
  // A→B→A polylines of these edges collapsed and were lost, which made this metric read 100 %).
  const flat = Object.entries(r.perMesh).filter(([, m]) => Math.min(m.maxX - m.minX, m.maxY - m.minY) < 0.001).map(([name, m]) => ({ name, x0: Math.floor((m.minX - EXTENT[v].l) * 1000) - 1, x1: Math.ceil((m.maxX - EXTENT[v].l) * 1000) + 1, y0: Math.floor((EXTENT[v].t - m.maxY) * 1000) - 1, y1: Math.ceil((EXTENT[v].t - m.minY) * 1000) + 1 }));
  const byPart: Record<string, number> = {}; let unexplained = 0;
  let s1 = 0, s1ok = 0, s1flat = 0; for (let i = 0; i < vis.length; i++) if (vis[i]) { s1++; const x = i % wm.w, y = Math.floor(i / wm.w); let ok = false; for (let dy = -1; dy <= 1 && !ok; dy++) for (let dx = -1; dx <= 1; dx++) if (wm.on(x + dx, y + dy)) { ok = true; break; } if (ok) { s1ok++; continue; } const f = flat.find((q) => x >= q.x0 && x <= q.x1 && y >= q.y0 && y <= q.y1); if (f) { s1flat++; byPart[f.name] = (byPart[f.name] ?? 0) + 1; } else unexplained++; }
  let s2 = 0, s2ok = 0; for (let y = 0; y < wm.h; y++) for (let x = 0; x < wm.w; x++) { if (!wm.on(x, y)) continue; const edge = !wm.on(x - 1, y) || !wm.on(x + 1, y) || !wm.on(x, y - 1) || !wm.on(x, y + 1); if (!edge) continue; s2++; if (near(all, wm.w, wm.h, x, y, 2)) s2ok++; }
  const wb = bboxOf(wm), bb = bboxOf(bm);
  views[v] = { iouWebglBlender: inter / uni, webglBboxPx: wb, blenderBboxPx: bb, drawnLinesOnGeometryAll: s1ok / s1, drawnLinesOnGeometry: s1ok / (s1 - s1flat), renderedOutlineDrawn: s2ok / s2, samples: { drawn: s1, offSilhouette: s1 - s1ok, edgeOnFlatParts: s1flat, unexplainedOff: unexplained, outline: s2 }, flatPartsInView: flat.map((f) => f.name), edgeOnSamplesByPart: byPart };
  console.log(`${v.padEnd(8)} IoU ${(inter / uni).toFixed(4)} · líneas del plano sobre la geometría: todas ${(100 * s1ok / s1).toFixed(2)} % · sin piezas planas de canto ${(100 * s1ok / (s1 - s1flat)).toFixed(2)} % (${Object.entries(byPart).map(([k, n]) => `${k} ${n}`).join(', ') || 'ninguna'}; sin explicar ${unexplained}) · contorno dibujado ${(100 * s2ok / s2).toFixed(2)} %`);
}
result['silhouettes'] = { thresholds: { iou: 0.98, drawnLinesOnGeometry: 0.99, renderedOutlineDrawn: 0.98 }, note: 'drawnLinesOnGeometryAll = todas las líneas visibles (cifra original). drawnLinesOnGeometry = excluidas las muestras de piezas planas vistas exactamente de canto (edgeOnSamplesByPart), que WebGL no rasteriza: es una cifra filtrada, no una cobertura total. Criterio cambiado en la fase C después de ver 93,14 % / 98,96 % tras corregir el encadenado de lib/hlr.ts; en B la cifra era 100 % porque el error perdía precisamente esas aristas.', views };

// 4. GLB conformance
const conf: Record<string, unknown> = {};
for (const f of readdirSync(abs('docs/technical/models/robot')).filter((x) => x.endsWith('.glb'))) conf[f] = await validateGlb(`docs/technical/models/robot/${f}`);
result['gltfValidator'] = conf;

// 5. thresholds ENFORCED: the command fails (exit 1) if any check is not met
const TH = { iou: 0.98, drawnLinesOnGeometry: 0.99, renderedOutlineDrawn: 0.98 } as const;
const checks: Array<{ check: string; value: number | string; threshold: string; ok: boolean }> = [];
const bb = result['boundingBoxes'] as { maxGlbDiff: number; maxBlenderDiff: number; parts: Array<{ inGlb: boolean; inBlender: boolean }> };
checks.push({ check: 'envolventes GLB (máx. mm)', value: bb.maxGlbDiff, threshold: `≤ ${TOL_BOX}`, ok: bb.maxGlbDiff <= TOL_BOX && bb.parts.every((p) => p.inGlb) });
checks.push({ check: 'envolventes Blender (máx. mm)', value: bb.maxBlenderDiff, threshold: `≤ ${TOL_BOX}`, ok: bb.maxBlenderDiff <= TOL_BOX && bb.parts.every((p) => p.inBlender) });
for (const [v, r] of Object.entries(views) as Array<[string, { iouWebglBlender: number; drawnLinesOnGeometry: number; renderedOutlineDrawn: number }]>) {
  checks.push({ check: `${v} · IoU WebGL/Blender`, value: r.iouWebglBlender, threshold: `≥ ${TH.iou}`, ok: r.iouWebglBlender >= TH.iou });
  checks.push({ check: `${v} · líneas del plano sobre la geometría (excluidas las piezas planas de canto)`, value: r.drawnLinesOnGeometry, threshold: `≥ ${TH.drawnLinesOnGeometry}`, ok: r.drawnLinesOnGeometry >= TH.drawnLinesOnGeometry });
  checks.push({ check: `${v} · contorno renderizado dibujado`, value: r.renderedOutlineDrawn, threshold: `≥ ${TH.renderedOutlineDrawn}`, ok: r.renderedOutlineDrawn >= TH.renderedOutlineDrawn });
}
for (const [f, r] of Object.entries(conf) as Array<[string, { errors: number; warnings: number }]>) checks.push({ check: `glTF ${f}`, value: `${r.errors} errores · ${r.warnings} avisos`, threshold: '0 errores · 0 avisos', ok: r.errors === 0 && r.warnings === 0 });
// D.1 · identifiers: the boxes are matched BY NAME, so duplicated names in a GLB, or a Blender object renamed with a
// .NNN suffix (Blender's answer to a duplicated name), would make the match ambiguous
for (const f of readdirSync(abs('docs/technical/models/robot')).filter((x) => x.endsWith('.glb'))) { const iss = glbMeshNameIssues(`docs/technical/models/robot/${f}`); checks.push({ check: `nombres de malla únicos ${f}`, value: iss.length ? iss.map((p) => `${p.id}: ${p.problem}`).join('; ') : 'únicos', threshold: 'sin duplicados ni mallas sin nombre', ok: iss.length === 0 }); }
{ const renamed = Object.keys(bl.objects).filter((k) => /\.\d{3}$/.test(k)); checks.push({ check: 'Blender: piezas sin renombrar por duplicado (.NNN)', value: renamed.length ? renamed.join(', ') : 'ninguna', threshold: 'ninguna', ok: renamed.length === 0 }); }
result['checks'] = checks; result['passed'] = checks.every((c) => c.ok);

const OUT = `${VAL}/comparison.json`;
writeFileSync(abs(OUT), JSON.stringify(result, null, 2) + '\n');
record(OUT, { format: 'json', reproducibility: 'visual', command: 'node --no-warnings tools/docs/validation/robot-compare.ts', sources: ['tools/docs/validation/robot-compare.ts', 'tools/docs/validation/glb.ts', 'docs/technical/robot/data/companero.geometry.json', 'docs/technical/models/robot/companero_geometry.glb', `${VAL}/blender_bboxes.json`], tools: { 'gltf-validator': '2.0.0-dev.3.10' } });
const bbx = result['boundingBoxes'] as { maxGlbDiff: number; maxBlenderDiff: number };
console.log(`envolventes: GLB máx. ${bbx.maxGlbDiff.toFixed(3)} mm · Blender máx. ${bbx.maxBlenderDiff.toFixed(3)} mm (tolerancia ${TOL_BOX} mm)`);
for (const c of checks.filter((x) => !x.ok)) console.error(`FALLA ${c.check}: ${c.value} (umbral ${c.threshold})`);
console.log(`${checks.filter((c) => c.ok).length}/${checks.length} comprobaciones dentro de umbral`);
if (!result['passed']) process.exitCode = 1;
