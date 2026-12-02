// Deterministic A* on the inflated occupancy grid: 8-connected, no corner cutting, octile heuristic, stable tie-breaking.
import type { Grid } from './grid.ts';
import { cellCenter, isFree, toCell } from './grid.ts';
import type { Vec2 } from '../world/geometry.ts';

const SQRT2 = Math.SQRT2;
const DIRS: ReadonlyArray<readonly [number, number, number]> = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, SQRT2], [1, -1, SQRT2], [-1, 1, SQRT2], [-1, -1, SQRT2],
];

export interface PathResult { cells: Array<{ c: number; r: number }>; points: Vec2[]; length: number; expanded: number }

export function findPathCells(g: Grid, start: { c: number; r: number }, goal: { c: number; r: number }): PathResult | null {
  if (!isFree(g, start.c, start.r) || !isFree(g, goal.c, goal.r)) return null;
  const n = g.cols * g.rows;
  const gScore = new Float64Array(n).fill(Infinity), fScore = new Float64Array(n).fill(Infinity);
  const came = new Int32Array(n).fill(-1), closed = new Uint8Array(n);
  const idx = (c: number, r: number) => r * g.cols + c;
  const h = (c: number, r: number) => { const dx = Math.abs(c - goal.c), dy = Math.abs(r - goal.r); return Math.max(dx, dy) + (SQRT2 - 1) * Math.min(dx, dy); };
  const open = new MinHeap();
  const s = idx(start.c, start.r);
  gScore[s] = 0; fScore[s] = h(start.c, start.r); open.push(s, fScore[s]!);
  let expanded = 0;
  while (open.size > 0) {
    const cur = open.pop();
    if (closed[cur]) continue;
    closed[cur] = 1; expanded++;
    const cc = cur % g.cols, cr = Math.floor(cur / g.cols);
    if (cc === goal.c && cr === goal.r) {
      const cells: Array<{ c: number; r: number }> = [];
      for (let i = cur; i !== -1; i = came[i]!) cells.push({ c: i % g.cols, r: Math.floor(i / g.cols) });
      cells.reverse();
      return { cells, points: cells.map((k) => cellCenter(g, k.c, k.r)), length: gScore[cur]! * g.cellSize, expanded };
    }
    for (const [dc, dr, cost] of DIRS) {
      const nc = cc + dc, nr = cr + dr;
      if (!isFree(g, nc, nr)) continue;
      if (dc !== 0 && dr !== 0 && !(isFree(g, cc + dc, cr) && isFree(g, cc, cr + dr))) continue; // no corner cutting
      const ni = idx(nc, nr);
      if (closed[ni]) continue;
      const t = gScore[cur]! + cost;
      if (t < gScore[ni]!) { gScore[ni] = t; fScore[ni] = t + h(nc, nr); came[ni] = cur; open.push(ni, fScore[ni]!); }
    }
  }
  return null;
}

/**
 * Line of sight between two cell centres. Walks every cell whose interior the segment crosses (exact grid traversal in
 * integer arithmetic). When the segment passes exactly through a cell corner it requires BOTH side cells to be free,
 * which is the same no-corner-cutting rule that A* applies to diagonal steps. The test is symmetric:
 * lineOfSight(a, b) === lineOfSight(b, a).
 * Because every point of a free cell keeps `grid.guaranteedClearance` from obstacles (see buildGrid), a segment that
 * passes this test keeps that clearance along its whole length, not only at its end points.
 */
export function lineOfSight(g: Grid, a: { c: number; r: number }, b: { c: number; r: number }): boolean {
  const dx = b.c - a.c, dy = b.r - a.r;
  const sx = Math.sign(dx), sy = Math.sign(dy), adx = Math.abs(dx), ady = Math.abs(dy);
  let c = a.c, r = a.r, ix = 0, iy = 0;
  if (!isFree(g, c, r)) return false;
  while (ix < adx || iy < ady) {
    // next vertical boundary at t = (ix + 0.5) / adx, next horizontal one at t = (iy + 0.5) / ady; compare without division
    const tx = (2 * ix + 1) * ady, ty = (2 * iy + 1) * adx;
    if (tx < ty) { c += sx; ix++; }
    else if (tx > ty) { r += sy; iy++; }
    else {
      if (!isFree(g, c + sx, r) || !isFree(g, c, r + sy)) return false; // exact corner: no corner cutting
      c += sx; r += sy; ix++; iy++;
    }
    if (!isFree(g, c, r)) return false;
  }
  return true;
}

/** String-pulling smoothing that only keeps segments with full line of sight (clearance preserved). */
export function smoothPath(g: Grid, cells: Array<{ c: number; r: number }>): Array<{ c: number; r: number }> {
  if (cells.length <= 2) return cells;
  const out = [cells[0]!];
  let i = 0;
  while (i < cells.length - 1) {
    let j = cells.length - 1;
    while (j > i + 1 && !lineOfSight(g, cells[i]!, cells[j]!)) j--;
    out.push(cells[j]!); i = j;
  }
  return out;
}

export function findPath(g: Grid, from: Vec2, to: Vec2, smooth = true): PathResult | null {
  const raw = findPathCells(g, toCell(g, from), toCell(g, to));
  if (!raw) return null;
  const cells = smooth ? smoothPath(g, raw.cells) : raw.cells;
  // Start at the exact origin and end at the exact goal (not at their cell centres). Both extra segments lie inside the
  // start / goal cell, which are free, so every point keeps grid.guaranteedClearance.
  const centres = cells.map((k) => cellCenter(g, k.c, k.r));
  const points = [{ ...from }, ...centres, { ...to }].filter((p, i, a) => i === 0 || Math.hypot(p.x - a[i - 1]!.x, p.y - a[i - 1]!.y) > 1e-9);
  let length = 0;
  for (let i = 1; i < points.length; i++) length += Math.hypot(points[i]!.x - points[i - 1]!.x, points[i]!.y - points[i - 1]!.y);
  return { cells, points, length, expanded: raw.expanded };
}

class MinHeap {
  private keys: number[] = []; private vals: number[] = [];
  get size(): number { return this.keys.length; }
  push(v: number, k: number): void {
    this.keys.push(k); this.vals.push(v);
    let i = this.keys.length - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (this.less(i, p)) { this.swap(i, p); i = p; } else break; }
  }
  pop(): number {
    const top = this.vals[0]!; const lk = this.keys.pop()!, lv = this.vals.pop()!;
    if (this.keys.length > 0) {
      this.keys[0] = lk; this.vals[0] = lv;
      let i = 0;
      while (true) {
        const l = 2 * i + 1, r = l + 1; let m = i;
        if (l < this.keys.length && this.less(l, m)) m = l;
        if (r < this.keys.length && this.less(r, m)) m = r;
        if (m === i) break; this.swap(i, m); i = m;
      }
    }
    return top;
  }
  // tie-break on the cell index for determinism
  private less(a: number, b: number): boolean { return this.keys[a]! < this.keys[b]! || (this.keys[a] === this.keys[b] && this.vals[a]! < this.vals[b]!); }
  private swap(a: number, b: number): void { [this.keys[a], this.keys[b]] = [this.keys[b]!, this.keys[a]!]; [this.vals[a], this.vals[b]] = [this.vals[b]!, this.vals[a]!]; }
}
