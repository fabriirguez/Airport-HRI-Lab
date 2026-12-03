import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { floorPlanSchema, obstacles, type FloorPlan } from '../../src/sim/world/floorplan.ts';
import { scenarioSchema, resolveDestinations, unselectableCounters } from '../../src/sim/world/scenario.ts';
import { buildGrid, toCell, isFree, cellCenter, DEFAULT_NAV_PARAMS } from '../../src/sim/nav/grid.ts';
import { findPath } from '../../src/sim/nav/astar.ts';
import { shapeCentroid, distPointShape, distPointSegment, pointInShape } from '../../src/sim/world/geometry.ts';

const plan: FloorPlan = floorPlanSchema.parse(JSON.parse(readFileSync('src/data/floorplans/t4-p2-checkin.json', 'utf8')));
const scenario = scenarioSchema.parse(JSON.parse(readFileSync('src/data/scenarios/t4-p2-checkin.scenario.json', 'utf8')));
const grid = buildGrid(plan, DEFAULT_NAV_PARAMS);
const INFL = grid.inflation; // clearance of free cell centres
const BODY = DEFAULT_NAV_PARAMS.footprintRadius + DEFAULT_NAV_PARAMS.clearance; // guaranteed along whole segments

/** Samples every segment of a polyline every `step` metres (end points included). */
function samples(points: Array<{ x: number; y: number }>, step = 0.02): Array<{ x: number; y: number }> {
  const out: Array<{ x: number; y: number }> = [];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!, b = points[i]!, n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / step));
    for (let k = 0; k <= n; k++) out.push({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n });
  }
  return out;
}

describe('sector coverage: inventory <-> navigation grid (M-18, F1-15)', () => {
  it('every physical obstacle of the inventory blocks the grid at its centroid', () => {
    for (const el of obstacles(plan)) {
      const c = toCell(grid, shapeCentroid(el.shape));
      expect(isFree(grid, c.c, c.r), `${el.id} should block its centroid`).toBe(false);
    }
  });
  it('all four islands block the grid, including those that are not destinations', () => {
    for (const id of ['I1', 'I2', 'I3', 'I4']) {
      const el = plan.elements.find((e) => e.id === id)!;
      const c = toCell(grid, shapeCentroid(el.shape));
      expect(isFree(grid, c.c, c.r)).toBe(false);
    }
  });
  it('start, every wait zone centre and every robot stop are free cells', () => {
    const s = toCell(grid, plan.start.position); expect(isFree(grid, s.c, s.r)).toBe(true);
    for (const w of plan.waitZones) {
      const z = toCell(grid, shapeCentroid(w.shape)); expect(isFree(grid, z.c, z.r), `${w.id} centre`).toBe(true);
      const r = toCell(grid, w.robotStop); expect(isFree(grid, r.c, r.r), `${w.id} robotStop`).toBe(true);
    }
  });
  it('every free cell keeps at least the inflation distance from every obstacle (sampled)', () => {
    const obs = obstacles(plan);
    let checked = 0;
    for (let r = 0; r < grid.rows; r += 7) for (let c = 0; c < grid.cols; c += 7) {
      if (!isFree(grid, c, r)) continue;
      const p = cellCenter(grid, c, r);
      for (const o of obs) expect(distPointShape(p, o.shape)).toBeGreaterThanOrEqual(INFL - 1e-9);
      checked++;
    }
    expect(checked).toBeGreaterThan(100);
  });
});

describe('routes from START-1 (M-16 clearance, example route)', () => {
  it('finds a route to the robot stop of CK-A and of CK-B that avoids all obstacles with clearance', () => {
    for (const d of resolveDestinations(plan, scenario)) {
      const path = findPath(grid, plan.start.position, d.waitZone.robotStop);
      expect(path, `route to ${d.counterId}`).not.toBeNull();
      expect(path!.length).toBeGreaterThan(5);
      for (const p of path!.points) for (const o of obstacles(plan)) expect(distPointShape(p, o.shape)).toBeGreaterThanOrEqual(INFL - 1e-9);
      // straight-line distance is a lower bound
      const d0 = Math.hypot(d.waitZone.robotStop.x - plan.start.position.x, d.waitZone.robotStop.y - plan.start.position.y);
      expect(path!.length).toBeGreaterThanOrEqual(d0 - 1e-6);
    }
  });
  it('keeps robot radius + clearance along every smoothed segment, not only at the vertices (sampled every 2 cm)', () => {
    const fp = plan.elements.find((e) => e.type === 'footprint')!.shape;
    for (const d of resolveDestinations(plan, { ...scenario, destinations: [...scenario.destinations, { kind: 'counter' as const, counterId: 'CK-C', label: {} }] })) {
      const path = findPath(grid, plan.start.position, d.waitZone.robotStop)!;
      let minObs = Infinity;
      for (const p of samples(path.points)) {
        for (const o of obstacles(plan)) minObs = Math.min(minObs, distPointShape(p, o.shape));
        if (fp.kind === 'rect') expect(Math.min(p.x - fp.x, fp.x + fp.w - p.x, p.y - fp.y, fp.y + fp.h - p.y)).toBeGreaterThanOrEqual(BODY - 1e-9);
        if (fp.kind === 'polygon') {
          expect(pointInShape(p, fp)).toBe(true);
          const edge = Math.min(...fp.points.map((a, i) => distPointSegment(p, a, fp.points[(i + 1) % fp.points.length]!)));
          expect(edge).toBeGreaterThanOrEqual(BODY - 1e-9);
        }
      }
      expect(minObs, `min clearance on route to ${d.counterId}`).toBeGreaterThanOrEqual(BODY - 1e-9);
    }
  });
  it('the unsmoothed A* path also keeps the clearance along its diagonal steps', () => {
    const path = findPath(grid, plan.start.position, plan.waitZones[0]!.robotStop, false)!;
    for (const p of samples(path.points)) for (const o of obstacles(plan)) expect(distPointShape(p, o.shape)).toBeGreaterThanOrEqual(BODY - 1e-9);
  });
  it('is deterministic', () => {
    const a = findPath(grid, plan.start.position, plan.waitZones[0]!.robotStop)!;
    const b = findPath(grid, plan.start.position, plan.waitZones[0]!.robotStop)!;
    expect(a.points).toEqual(b.points);
  });
});

describe('destinations by configuration (M-14 partial, F1-3)', () => {
  it('CK-A and CK-B are the initial destinations; CK-C is physical but not selectable', () => {
    expect(resolveDestinations(plan, scenario).map((d) => d.counterId)).toEqual(['CK-A', 'CK-B']);
    expect(unselectableCounters(plan, scenario).map((c) => c.id)).toEqual(['CK-C']);
  });
  it('adding CK-C through configuration only makes it selectable, with a valid wait zone and route', () => {
    const extended = { ...scenario, destinations: [...scenario.destinations, { kind: 'counter' as const, counterId: 'CK-C', label: { es: 'Mostrador C', en: 'Counter C' } }] };
    const dests = resolveDestinations(plan, extended);
    expect(dests.map((d) => d.counterId)).toEqual(['CK-A', 'CK-B', 'CK-C']);
    const c = dests[2]!;
    expect(c.waitZone.id).toBe('WZ-CK-C');
    const path = findPath(grid, plan.start.position, c.waitZone.robotStop);
    expect(path).not.toBeNull();
    expect(unselectableCounters(plan, extended)).toHaveLength(0);
  });
  it('rejects a destination that is not a physical counter', () => {
    expect(() => resolveDestinations(plan, { ...scenario, destinations: [{ kind: 'counter' as const, counterId: 'CK-Z', label: {} }] })).toThrow(/not a physical counter/);
  });
});
