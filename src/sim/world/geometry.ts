// Pure 2D geometry helpers. Units: metres. x grows east, y grows towards the kerb (south) — same as the SVG.
export interface Vec2 { x: number; y: number }
export type Shape =
  | { kind: 'rect'; x: number; y: number; w: number; h: number }
  | { kind: 'circle'; cx: number; cy: number; r: number }
  | { kind: 'polygon'; points: Vec2[] };

export function shapeCentroid(s: Shape): Vec2 {
  if (s.kind === 'rect') return { x: s.x + s.w / 2, y: s.y + s.h / 2 };
  if (s.kind === 'circle') return { x: s.cx, y: s.cy };
  const n = s.points.length;
  return { x: s.points.reduce((a, p) => a + p.x, 0) / n, y: s.points.reduce((a, p) => a + p.y, 0) / n };
}

export function pointInShape(p: Vec2, s: Shape): boolean {
  if (s.kind === 'rect') return p.x >= s.x && p.x <= s.x + s.w && p.y >= s.y && p.y <= s.y + s.h;
  if (s.kind === 'circle') return (p.x - s.cx) ** 2 + (p.y - s.cy) ** 2 <= s.r * s.r;
  return pointInPolygon(p, s.points);
}

export function pointInPolygon(p: Vec2, pts: Vec2[]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i]!, b = pts[j]!;
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

export function distPointSegment(p: Vec2, a: Vec2, b: Vec2): number {
  const vx = b.x - a.x, vy = b.y - a.y;
  const len2 = vx * vx + vy * vy;
  let t = len2 === 0 ? 0 : ((p.x - a.x) * vx + (p.y - a.y) * vy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (a.x + t * vx), p.y - (a.y + t * vy));
}

/** Euclidean distance from a point to a shape; 0 when the point is inside. */
export function distPointShape(p: Vec2, s: Shape): number {
  if (s.kind === 'circle') return Math.max(0, Math.hypot(p.x - s.cx, p.y - s.cy) - s.r);
  if (s.kind === 'rect') {
    const dx = Math.max(s.x - p.x, 0, p.x - (s.x + s.w));
    const dy = Math.max(s.y - p.y, 0, p.y - (s.y + s.h));
    return Math.hypot(dx, dy);
  }
  if (pointInPolygon(p, s.points)) return 0;
  let d = Infinity;
  for (let i = 0; i < s.points.length; i++) d = Math.min(d, distPointSegment(p, s.points[i]!, s.points[(i + 1) % s.points.length]!));
  return d;
}

export function shapeBounds(s: Shape): { minX: number; minY: number; maxX: number; maxY: number } {
  if (s.kind === 'rect') return { minX: s.x, minY: s.y, maxX: s.x + s.w, maxY: s.y + s.h };
  if (s.kind === 'circle') return { minX: s.cx - s.r, minY: s.cy - s.r, maxX: s.cx + s.r, maxY: s.cy + s.r };
  const xs = s.points.map((p) => p.x), ys = s.points.map((p) => p.y);
  return { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) };
}
