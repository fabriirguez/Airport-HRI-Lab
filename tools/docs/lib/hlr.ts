// Hidden-line removal for orthographic technical views, computed from the REAL meshes (Node, deterministic, no GPU).
// 1. Feature edges per mesh, after welding coincident vertices: boundary edges (1 face), creases (dihedral angle above a
//    threshold) and, per view, silhouettes (one adjacent face towards the viewer, the other away from it).
// 2. Software z-buffer of all occluding triangles at `res` meters per pixel.
// 3. Each edge is sampled; a sample is VISIBLE if, in its 3×3 pixel neighbourhood, some pixel is uncovered or not
//    closer than the edge by more than `eps` (this keeps silhouettes of curved surfaces visible: their own surface
//    approaches the viewer very fast next to the silhouette). Hidden samples that fall on visible lines are dropped
//    (a visible line takes precedence over a coincident hidden one, ISO 128).
// State-dependent parts (e.g. the pennant or the floor arc) can be passed as `phantom`: they are drawn whole with the
// phantom line type and do not occlude anything.
import * as THREE from 'three';

export interface ViewDef { id: string; dir: [number, number, number]; up: [number, number, number] }
export const VIEWS: Record<string, ViewDef> = {
  // robot frame: +Y up, +Z forward. Front view = observer in front of the robot (+Z) looking towards -Z.
  front: { id: 'front', dir: [0, 0, -1], up: [0, 1, 0] },
  rear: { id: 'rear', dir: [0, 0, 1], up: [0, 1, 0] },
  leftSide: { id: 'leftSide', dir: [1, 0, 0], up: [0, 1, 0] }, // observer at -X (left of the front-view observer)
  rightSide: { id: 'rightSide', dir: [-1, 0, 0], up: [0, 1, 0] }, // observer at +X
  top: { id: 'top', dir: [0, -1, 0], up: [0, 0, -1] }, // plan: front of the robot at the bottom of the view
  bottom: { id: 'bottom', dir: [0, 1, 0], up: [0, 0, 1] }, // from below: front of the robot at the top of the view
};
/** Isometric view from the front-left-top (+Z front, -X left of the front-view observer). */
export const ISO: ViewDef = { id: 'iso', dir: [1, -1, -1], up: [0, 1, 0] };

export interface HlrMesh { name: string; mesh: THREE.Mesh; phantom?: boolean; offset?: THREE.Vector3 }
export type Pt = [number, number];
export interface HlrResult { visible: Pt[][]; hidden: Pt[][]; phantom: Pt[][]; cut: Pt[][]; bounds: { minX: number; maxX: number; minY: number; maxY: number }; perMesh: Record<string, { minX: number; maxX: number; minY: number; maxY: number }>; stats: Record<string, number> }

function basis(v: ViewDef) {
  const f = new THREE.Vector3(...v.dir).normalize(), up = new THREE.Vector3(...v.up);
  const r = new THREE.Vector3().crossVectors(f, up).normalize(), u = new THREE.Vector3().crossVectors(r, f).normalize();
  return { f, r, u };
}

interface Tri { a: number[]; b: number[]; c: number[] } // projected (x, y, depth)
interface Edge { p: number[]; q: number[]; phantom: boolean }

function worldTriangles(m: HlrMesh): THREE.Vector3[][] {
  const g = m.mesh.geometry, pos = g.attributes['position']!, idx = g.index;
  const mat = m.mesh.matrixWorld, off = m.offset ?? new THREE.Vector3();
  const vtx = (i: number) => new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(mat).add(off);
  const out: THREE.Vector3[][] = [];
  const n = idx ? idx.count : pos.count;
  for (let i = 0; i < n; i += 3) {
    const ia = idx ? idx.getX(i) : i, ib = idx ? idx.getX(i + 1) : i + 1, ic = idx ? idx.getX(i + 2) : i + 2;
    out.push([vtx(ia), vtx(ib), vtx(ic)]);
  }
  return out;
}

/** Feature edges of one mesh for a view direction (boundary ∪ crease ∪ silhouette), in world space. */
function featureEdges(tris: THREE.Vector3[][], f: THREE.Vector3, creaseCos: number): Array<[THREE.Vector3, THREE.Vector3]> {
  const key = (v: THREE.Vector3) => `${Math.round(v.x * 1e6)},${Math.round(v.y * 1e6)},${Math.round(v.z * 1e6)}`;
  const ids = new Map<string, number>(), pts: THREE.Vector3[] = [];
  const id = (v: THREE.Vector3) => { const k = key(v); let i = ids.get(k); if (i === undefined) { i = pts.length; ids.set(k, i); pts.push(v); } return i; };
  const edges = new Map<string, { a: number; b: number; normals: THREE.Vector3[] }>();
  for (const [a, b, c] of tris) {
    const n = new THREE.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a));
    if (n.lengthSq() < 1e-18) continue; n.normalize();
    const ia = id(a), ib = id(b), ic = id(c);
    for (const [x, y] of [[ia, ib], [ib, ic], [ic, ia]] as const) {
      if (x === y) continue;
      const k = x < y ? `${x}_${y}` : `${y}_${x}`;
      let e = edges.get(k); if (!e) { e = { a: Math.min(x, y), b: Math.max(x, y), normals: [] }; edges.set(k, e); }
      e.normals.push(n);
    }
  }
  const out: Array<[THREE.Vector3, THREE.Vector3]> = [];
  for (const e of edges.values()) {
    let feature = false;
    if (e.normals.length !== 2) feature = true; // boundary or non-manifold
    else {
      const [n1, n2] = e.normals as [THREE.Vector3, THREE.Vector3];
      if (Math.abs(n1.dot(n2)) < creaseCos || n1.dot(n2) < 0) feature = true; // crease (also folds of double-sided sheets)
      else { const front1 = n1.dot(f) < -1e-9, front2 = n2.dot(f) < -1e-9; if (front1 !== front2) feature = true; } // silhouette: one face towards the viewer, the other not (faces exactly edge-on included)
    }
    if (feature) out.push([pts[e.a]!, pts[e.b]!]);
  }
  return out;
}

/** Section plane: keeps the half-space (p − point)·normal ≥ 0 and reports the cut lines of every triangle it crosses. */
export interface ClipPlane { point: [number, number, number]; normal: [number, number, number] }
function clipTriangles(tris: THREE.Vector3[][], c: ClipPlane, cuts: Array<[THREE.Vector3, THREE.Vector3]>): THREE.Vector3[][] {
  const n = new THREE.Vector3(...c.normal).normalize(), p0 = new THREE.Vector3(...c.point);
  const d = (v: THREE.Vector3) => v.clone().sub(p0).dot(n);
  const out: THREE.Vector3[][] = [];
  for (const t of tris) {
    const ds = t.map(d);
    if (ds.every((x) => x >= 0)) { out.push(t); continue; }
    if (ds.every((x) => x <= 0)) continue;
    const poly: THREE.Vector3[] = [], hits: THREE.Vector3[] = [];
    for (let i = 0; i < 3; i++) {
      const a = t[i]!, b = t[(i + 1) % 3]!, da = ds[i]!, db = ds[(i + 1) % 3]!;
      if (da >= 0) poly.push(a);
      if ((da >= 0) !== (db >= 0)) { const h = a.clone().lerp(b, da / (da - db)); poly.push(h); hits.push(h); }
    }
    if (hits.length === 2) cuts.push([hits[0]!, hits[1]!]);
    for (let i = 1; i + 1 < poly.length; i++) out.push([poly[0]!, poly[i]!, poly[i + 1]!]);
  }
  return out;
}

export function hiddenLines(meshes: HlrMesh[], view: ViewDef, opts: { res?: number; creaseDeg?: number; eps?: number; clip?: ClipPlane } = {}): HlrResult {
  const res = opts.res ?? 0.0005, creaseCos = Math.cos(((opts.creaseDeg ?? 40) * Math.PI) / 180), eps = opts.eps ?? Math.max(0.001, 3 * res);
  const { f, r, u } = basis(view);
  const proj = (v: THREE.Vector3) => [v.dot(r), v.dot(u), v.dot(f)];
  for (const m of meshes) m.mesh.updateMatrixWorld(true);
  const occl: Tri[] = []; const edges: Edge[] = [];
  const perMesh: HlrResult['perMesh'] = {};
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const cuts: Array<[THREE.Vector3, THREE.Vector3]> = [];
  for (const m of meshes) {
    const tris = opts.clip ? clipTriangles(worldTriangles(m), opts.clip, m.phantom ? [] : cuts) : worldTriangles(m);
    if (tris.length === 0) continue;
    let bx0 = Infinity, bx1 = -Infinity, by0 = Infinity, by1 = -Infinity;
    for (const t of tris) {
      const pt = t.map(proj) as [number[], number[], number[]];
      for (const p of pt) { bx0 = Math.min(bx0, p[0]!); bx1 = Math.max(bx1, p[0]!); by0 = Math.min(by0, p[1]!); by1 = Math.max(by1, p[1]!); }
      if (!m.phantom) occl.push({ a: pt[0], b: pt[1], c: pt[2] });
    }
    perMesh[m.name] = { minX: bx0, maxX: bx1, minY: by0, maxY: by1 };
    minX = Math.min(minX, bx0); maxX = Math.max(maxX, bx1); minY = Math.min(minY, by0); maxY = Math.max(maxY, by1);
    for (const [a, b] of featureEdges(tris, f, creaseCos)) edges.push({ p: proj(a), q: proj(b), phantom: !!m.phantom });
  }
  // z-buffer
  const pad = 4, W = Math.ceil((maxX - minX) / res) + 2 * pad, H = Math.ceil((maxY - minY) / res) + 2 * pad;
  const zb = new Float32Array(W * H).fill(Infinity);
  const px = (x: number) => (x - minX) / res + pad, py = (y: number) => (y - minY) / res + pad;
  for (const t of occl) {
    const ax = px(t.a[0]!), ay = py(t.a[1]!), bx = px(t.b[0]!), by = py(t.b[1]!), cx = px(t.c[0]!), cy = py(t.c[1]!);
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (Math.abs(area) < 1e-12) continue;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx)));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(H - 1, Math.ceil(Math.max(ay, by, cy)));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const sx = x + 0.5, sy = y + 0.5;
      const w0 = ((bx - sx) * (cy - sy) - (by - sy) * (cx - sx)) / area, w1 = ((cx - sx) * (ay - sy) - (cy - sy) * (ax - sx)) / area, w2 = 1 - w0 - w1;
      if (w0 < -1e-9 || w1 < -1e-9 || w2 < -1e-9) continue;
      const z = w0 * t.a[2]! + w1 * t.b[2]! + w2 * t.c[2]!;
      const i = y * W + x; if (z < zb[i]!) zb[i] = z;
    }
  }
  const occludedAt = (x: number, y: number, d: number) => {
    const cx = Math.floor(px(x)), cy = Math.floor(py(y));
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const X = cx + dx, Y = cy + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) return false;
      if (zb[Y * W + X]! >= d - eps) return false;
    }
    return true;
  };
  const visSeg: Pt[][] = [], hidSeg: Pt[][] = [], phSeg: Pt[][] = [];
  const visMask = new Uint8Array(W * H);
  const hiddenCandidates: Array<{ x: number; y: number }[]> = [];
  for (const e of edges) {
    const len = Math.hypot(e.q[0]! - e.p[0]!, e.q[1]! - e.p[1]!);
    if (len < res * 0.25) continue; // edge seen end-on: a point, not a line
    if (e.phantom) { phSeg.push([[e.p[0]!, e.p[1]!], [e.q[0]!, e.q[1]!]]); continue; }
    const n = Math.max(2, Math.ceil(len / (res * 0.5)));
    let runVis: boolean | null = null, runStart = 0;
    const flush = (end: number) => {
      if (runVis === null) return;
      const t0 = runStart / n, t1 = end / n;
      const a: Pt = [e.p[0]! + (e.q[0]! - e.p[0]!) * t0, e.p[1]! + (e.q[1]! - e.p[1]!) * t0], b: Pt = [e.p[0]! + (e.q[0]! - e.p[0]!) * t1, e.p[1]! + (e.q[1]! - e.p[1]!) * t1];
      if (runVis) visSeg.push([a, b]); else hiddenCandidates.push([{ x: a[0], y: a[1] }, { x: b[0], y: b[1] }]);
    };
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, x = e.p[0]! + (e.q[0]! - e.p[0]!) * t, y = e.p[1]! + (e.q[1]! - e.p[1]!) * t, d = e.p[2]! + (e.q[2]! - e.p[2]!) * t;
      const vis = !occludedAt(x, y, d);
      if (vis) { const X = Math.floor(px(x)), Y = Math.floor(py(y)); if (X >= 0 && Y >= 0 && X < W && Y < H) visMask[Y * W + X] = 1; }
      if (vis !== runVis) { flush(i); runVis = vis; runStart = i; }
    }
    flush(n);
  }
  // hidden lines coincident with visible lines are dropped (visible takes precedence)
  const onVisible = (x: number, y: number) => { const cx = Math.floor(px(x)), cy = Math.floor(py(y)); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = cx + dx, Y = cy + dy; if (X >= 0 && Y >= 0 && X < W && Y < H && visMask[Y * W + X]) return true; } return false; };
  for (const [a, b] of hiddenCandidates.map((s) => [s[0]!, s[1]!] as const)) {
    const len = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(2, Math.ceil(len / (res * 0.5)));
    let start: Pt | null = null;
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
      const keep = i < n && !onVisible(x, y);
      if (keep && !start) start = [x, y];
      if (!keep && start) { hidSeg.push([start, [x, y]]); start = null; }
    }
  }
  const cutSeg: Pt[][] = cuts.map(([a, b]) => { const pa = proj(a), pb = proj(b); return [[pa[0]!, pa[1]!], [pb[0]!, pb[1]!]]; });
  return { visible: chain(visSeg, res), hidden: chain(hidSeg, res), phantom: chain(phSeg, res), cut: chain(cutSeg, res), bounds: { minX, maxX, minY, maxY }, perMesh, stats: { edges: edges.length, occluders: occl.length, zbuffer: W * H, visibleSegments: visSeg.length, hiddenSegments: hidSeg.length } };
}

/** Joins segments sharing endpoints into polylines and drops sub-resolution pieces (smaller SVG, same geometry). */
export function chain(segs: Pt[][], res: number): Pt[][] {
  const q = (p: Pt) => `${Math.round(p[0] / (res * 0.25))},${Math.round(p[1] / (res * 0.25))}`;
  const ends = new Map<string, number[]>(); const used = new Uint8Array(segs.length);
  segs.forEach((s, i) => { for (const p of [s[0]!, s[s.length - 1]!]) { const k = q(p); ends.set(k, [...(ends.get(k) ?? []), i]); } });
  const out: Pt[][] = [];
  for (let i = 0; i < segs.length; i++) {
    if (used[i]) continue; used[i] = 1;
    let line = [...segs[i]!];
    for (const dir of [1, -1]) {
      for (;;) {
        const tip = dir === 1 ? line[line.length - 1]! : line[0]!;
        const next = (ends.get(q(tip)) ?? []).find((j) => !used[j]);
        if (next === undefined) break;
        used[next] = 1; let s = [...segs[next]!];
        if (q(s[0]!) !== q(tip)) s = s.reverse();
        line = dir === 1 ? [...line, ...s.slice(1)] : [...s.reverse().slice(0, -1), ...line];
      }
    }
    // collinear simplification: b is dropped only when the path CONTINUES through it in the same direction. A reversal
    // (180° turn, e.g. a chain running along coincident top and bottom edges of a box and coming back) is collinear
    // too, but dropping it collapsed the polyline and lost every edge after it (found and fixed in phase C).
    const simp: Pt[] = [line[0]!];
    for (let k = 1; k < line.length - 1; k++) {
      const a = simp[simp.length - 1]!, b = line[k]!, c = line[k + 1]!;
      const cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      const forward = (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) > 0;
      if (Math.abs(cross) > res * res * 0.05 || !forward) simp.push(b);
    }
    simp.push(line[line.length - 1]!);
    const len = simp.reduce((s, p, k) => (k ? s + Math.hypot(p[0] - simp[k - 1]![0], p[1] - simp[k - 1]![1]) : 0), 0);
    if (len >= res) out.push(simp);
  }
  return out;
}
