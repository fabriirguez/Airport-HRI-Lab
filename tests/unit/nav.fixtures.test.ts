// Narrow passages, L-turns and unreachable enclosed points, on minimal synthetic floorplans (M-16, M-17).
import { describe, it, expect } from 'vitest';
import { compileFloorplan } from '../../tools/floorplan/compile.ts';
import { buildGrid, DEFAULT_NAV_PARAMS, toCell, isFree } from '../../src/sim/nav/grid.ts';
import { findPath } from '../../src/sim/nav/astar.ts';

const robotWidth = DEFAULT_NAV_PARAMS.footprintRadius * 2; // 0.55 m (supuesto D-005)
const needed = robotWidth + 2 * DEFAULT_NAV_PARAMS.clearance; // 0.85 m: body + clearance on both sides (the grid adds a discretisation margin on top)

/** 20 × 10 m room; a wall across the middle leaves a vertical gap of `gap` metres at x=10. */
function corridorSvg(gap: number): string {
  const top = 5 - gap / 2, bottom = 5 + gap / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 10" data-floorplan-id="fx" data-cell-size="0.25">
  <g id="meta"><line id="scale" x1="0" y1="9" x2="10" y2="9" data-metres="10" data-assumption="T"/></g>
  <g id="footprint"><rect id="F" x="0" y="0" width="20" height="10" data-assumption="T"/></g>
  <g id="walls" data-assumption="T"><rect id="W-TOP" x="9.5" y="0" width="1" height="${top}"/><rect id="W-BOT" x="9.5" y="${bottom}" width="1" height="${10 - bottom}"/></g>
  <g id="islands" data-assumption="T"><rect id="I1" x="2" y="2" width="1" height="1"/></g>
  <g id="counters" data-assumption="T"><rect id="CK-A" x="2" y="2" width="0.5" height="1" data-island="I1" data-face="west"/></g>
  <g id="waitZones" data-assumption="T"><circle id="WZ" cx="16" cy="5" r="0.5" data-counter="CK-A" data-robot-stop="17,5"/></g>
  <g id="start"><circle id="START-1" cx="3" cy="5" r="0.5" data-assumption="T"/></g></svg>`;
}
/** L-shaped corridor of width `w` around a block; start at one end, goal at the other. */
function lTurnSvg(w: number): string {
  // room 12 × 12; blocks leave an L corridor along the top (y 0..w) and the right side (x 12-w..12)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12" data-floorplan-id="fx" data-cell-size="0.25">
  <g id="meta"><line id="scale" x1="0" y1="11" x2="10" y2="11" data-metres="10" data-assumption="T"/></g>
  <g id="footprint"><rect id="F" x="0" y="0" width="12" height="12" data-assumption="T"/></g>
  <g id="nav-blocked" data-assumption="T"><rect id="B" x="0" y="${w + 2}" width="${12 - w - 2}" height="${12 - w - 2}"/></g>
  <g id="islands" data-assumption="T"><rect id="I1" x="5" y="5" width="1" height="1"/></g>
  <g id="counters" data-assumption="T"><rect id="CK-A" x="5" y="5" width="0.5" height="1" data-island="I1" data-face="west"/></g>
  <g id="waitZones" data-assumption="T"><circle id="WZ" cx="${12 - (w + 2) / 2}" cy="11" r="0.3" data-counter="CK-A" data-robot-stop="${12 - (w + 2) / 2},11"/></g>
  <g id="start"><circle id="START-1" cx="1" cy="${(w + 2) / 2}" r="0.3" data-assumption="T"/></g></svg>`;
}
const route = (svg: string) => { const { plan } = compileFloorplan(svg); const g = buildGrid(plan); return findPath(g, plan.start.position, plan.waitZones[0]!.robotStop); };

describe('robot width in straight passages (M-16)', () => {
  it(`a gap narrower than the robot + clearance (${needed.toFixed(2)} m) has no route`, () => { expect(route(corridorSvg(0.6))).toBeNull(); });
  it('a gap of 1.5 m has a route through the gap', () => {
    const p = route(corridorSvg(1.5)); expect(p).not.toBeNull();
    // the smoothed polyline must cross the wall line x=10 inside the gap (|y-5| < 0.75)
    const pts = p!.points; let crossesInGap = false;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1]!, b = pts[i]!;
      if ((a.x - 10) * (b.x - 10) <= 0 && a.x !== b.x) { const y = a.y + ((10 - a.x) / (b.x - a.x)) * (b.y - a.y); if (Math.abs(y - 5) < 0.75) crossesInGap = true; }
    }
    expect(crossesInGap).toBe(true);
  });
});
describe('robot width in L-turns (M-16)', () => {
  it('an L corridor 2.0 m wide (effective) is passable', () => { expect(route(lTurnSvg(0.0))).not.toBeNull(); });
  it('an L corridor 0.6 m wide is not passable', () => {
    // shrink: corridor width = w + 2 → use negative w to get 0.6 m
    expect(route(lTurnSvg(-1.4))).toBeNull();
  });
});
describe('unreachable point inside the perimeter (M-17)', () => {
  it('a point enclosed by nav-blocked ring returns null even though it is inside the footprint', () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" data-floorplan-id="fx" data-cell-size="0.25">
      <g id="meta"><line id="scale" x1="0" y1="19" x2="10" y2="19" data-metres="10" data-assumption="T"/></g>
      <g id="footprint"><rect id="F" x="0" y="0" width="20" height="20" data-assumption="T"/></g>
      <g id="nav-blocked" data-assumption="T"><rect id="R1" x="10" y="10" width="6" height="0.5"/><rect id="R2" x="10" y="15.5" width="6" height="0.5"/><rect id="R3" x="10" y="10" width="0.5" height="6"/><rect id="R4" x="15.5" y="10" width="0.5" height="6"/></g>
      <g id="islands" data-assumption="T"><rect id="I1" x="2" y="2" width="1" height="1"/></g>
      <g id="counters" data-assumption="T"><rect id="CK-A" x="2" y="2" width="0.5" height="1" data-island="I1" data-face="west"/></g>
      <g id="waitZones" data-assumption="T"><circle id="WZ" cx="13" cy="13" r="0.5" data-counter="CK-A" data-robot-stop="13,13"/></g>
      <g id="start"><circle id="START-1" cx="3" cy="17" r="0.5" data-assumption="T"/></g></svg>`;
    const { plan } = compileFloorplan(svg); const g = buildGrid(plan);
    const goal = toCell(g, { x: 13, y: 13 });
    expect(isFree(g, goal.c, goal.r)).toBe(true); // the point itself is free…
    expect(findPath(g, plan.start.position, { x: 13, y: 13 })).toBeNull(); // …but enclosed
  });
});
