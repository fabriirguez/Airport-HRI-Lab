// Occupancy grid derived from the floorplan, inflated by the robot footprint radius + clearance.
import type { FloorPlan, Shape, Vec2 } from '../world/floorplan.ts';
import { obstacles, footprint } from '../world/floorplan.ts';
import { distPointShape, pointInShape, shapeBounds } from '../world/geometry.ts';

export interface NavParams { footprintRadius: number; clearance: number }
export const DEFAULT_NAV_PARAMS: NavParams = { footprintRadius: 0.275, clearance: 0.15 }; // SIMULATION ASSUMPTIONS (D-005)

export interface Grid {
  cols: number; rows: number; cellSize: number;
  /** Distance from a free cell centre to any obstacle: footprintRadius + clearance + discretisationMargin. */
  inflation: number;
  /** Guaranteed distance from ANY point of a free cell (not only its centre) to any obstacle: footprintRadius + clearance. */
  guaranteedClearance: number;
  /** Half the cell diagonal: the farthest a point of a cell can be from its centre. */
  discretisationMargin: number;
  blocked: Uint8Array; // 1 = not traversable
  /** id of the element that blocks the cell (first writer wins); '' when free; 'footprint' when outside */
  blockedBy: string[];
}
export const cellCenter = (g: Grid, c: number, r: number): Vec2 => ({ x: (c + 0.5) * g.cellSize, y: (r + 0.5) * g.cellSize });
export const toCell = (g: Grid, p: Vec2): { c: number; r: number } => ({ c: Math.floor(p.x / g.cellSize), r: Math.floor(p.y / g.cellSize) });
export const inBounds = (g: Grid, c: number, r: number): boolean => c >= 0 && r >= 0 && c < g.cols && r < g.rows;
export const isFree = (g: Grid, c: number, r: number): boolean => inBounds(g, c, r) && g.blocked[r * g.cols + c] === 0;

export function buildGrid(plan: FloorPlan, params: NavParams = DEFAULT_NAV_PARAMS, cellSize = plan.cellSize): Grid {
  const cols = Math.ceil(plan.width / cellSize), rows = Math.ceil(plan.height / cellSize);
  // A free cell centre keeps `inflation` from every obstacle. Any point of that cell is at most half a diagonal away from
  // its centre, so every point of a free cell keeps footprintRadius + clearance. Paths whose segments only cross free
  // cells therefore keep the robot body at least `clearance` away from obstacles along the whole segment.
  const discretisationMargin = (cellSize * Math.SQRT2) / 2;
  const guaranteedClearance = params.footprintRadius + params.clearance;
  const inflation = guaranteedClearance + discretisationMargin;
  const g: Grid = { cols, rows, cellSize, inflation, guaranteedClearance, discretisationMargin, blocked: new Uint8Array(cols * rows), blockedBy: new Array(cols * rows).fill('') };
  const fp = footprint(plan);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const p = cellCenter(g, c, r);
    // outside footprint, or closer than inflation to its boundary, is blocked
    if (!pointInShape(p, fp) || distToBoundary(p, fp) < inflation) { g.blocked[r * cols + c] = 1; g.blockedBy[r * cols + c] = 'footprint'; }
  }
  for (const el of obstacles(plan)) rasterize(g, el.id, el.shape, inflation);
  return g;
}

function distToBoundary(p: Vec2, s: Shape): number {
  if (s.kind === 'rect') return Math.min(p.x - s.x, s.x + s.w - p.x, p.y - s.y, s.y + s.h - p.y);
  if (s.kind === 'circle') return s.r - Math.hypot(p.x - s.cx, p.y - s.cy);
  // polygon: distance to nearest edge
  let d = Infinity;
  for (let i = 0; i < s.points.length; i++) {
    const a = s.points[i]!, b = s.points[(i + 1) % s.points.length]!;
    d = Math.min(d, distPointShape(p, { kind: 'polygon', points: [a, b, b] }));
  }
  return d;
}

function rasterize(g: Grid, id: string, s: Shape, inflation: number): void {
  const b = shapeBounds(s);
  const c0 = Math.max(0, Math.floor((b.minX - inflation) / g.cellSize)), c1 = Math.min(g.cols - 1, Math.ceil((b.maxX + inflation) / g.cellSize));
  const r0 = Math.max(0, Math.floor((b.minY - inflation) / g.cellSize)), r1 = Math.min(g.rows - 1, Math.ceil((b.maxY + inflation) / g.cellSize));
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    const i = r * g.cols + c;
    if (g.blocked[i]) continue;
    if (distPointShape(cellCenter(g, c, r), s) < inflation) { g.blocked[i] = 1; g.blockedBy[i] = id; }
  }
}

/** Run-length encoded blocked cells per row, for lightweight rendering. */
export function blockedRuns(g: Grid): Array<{ r: number; c0: number; c1: number }> {
  const runs: Array<{ r: number; c0: number; c1: number }> = [];
  for (let r = 0; r < g.rows; r++) {
    let start = -1;
    for (let c = 0; c <= g.cols; c++) {
      const b = c < g.cols && g.blocked[r * g.cols + c] === 1;
      if (b && start < 0) start = c;
      if (!b && start >= 0) { runs.push({ r, c0: start, c1: c - 1 }); start = -1; }
    }
  }
  return runs;
}
