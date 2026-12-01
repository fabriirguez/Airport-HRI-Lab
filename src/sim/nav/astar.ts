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

/** Line of sight over free cells (supercover traversal); guarantees the inflated clearance along the segment. */
export function lineOfSight(g: Grid, a: { c: number; r: number }, b: { c: number; r: number }): boolean {
  let x0 = a.c, y0 = a.r;
  const x1 = b.c, y1 = b.r;
  const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  while (true) {
    if (!isFree(g, x0, y0)) return false;
    if (x0 === x1 && y0 === y1) return true;
    const e2 = 2 * err;
    if (e2 > -dy) { if (!isFree(g, x0 + sx, y0)) return false; err -= dy; x0 += sx; }
    if (e2 < dx) { if (!isFree(g, x0, y0 + sy)) return false; err += dx; y0 += sy; }
  }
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
  const points = cells.map((k) => cellCenter(g, k.c, k.r));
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
