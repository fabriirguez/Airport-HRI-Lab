// Regression for the line-of-sight asymmetry reported by Work on 9606521, plus symmetry and corner rules.
import { describe, it, expect } from 'vitest';
import { lineOfSight, smoothPath, findPathCells } from '../../src/sim/nav/astar.ts';
import type { Grid } from '../../src/sim/nav/grid.ts';

/** rows of '.' (free) and '#' (blocked); row index = r, column index = c */
function gridFrom(rows: string[]): Grid {
  const cols = rows[0]!.length, n = rows.length;
  const blocked = new Uint8Array(cols * n);
  rows.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === '#') blocked[r * cols + c] = 1; }));
  return { cols, rows: n, cellSize: 1, inflation: 0, guaranteedClearance: 0, discretisationMargin: 0, blocked, blockedBy: new Array(cols * n).fill('') };
}

describe("Work's 2×2 case: origin (0,0), goal (1,1), cell (0,1) blocked", () => {
  // c = x, r = y. Cell (c=0, r=1) blocked; (0,0), (1,0), (1,1) free.
  const g = gridFrom(['..', '#.']);
  it('line of sight is rejected in both directions (corner cutting)', () => {
    expect(lineOfSight(g, { c: 0, r: 0 }, { c: 1, r: 1 })).toBe(false);
    expect(lineOfSight(g, { c: 1, r: 1 }, { c: 0, r: 0 })).toBe(false);
  });
  it('A* goes through (1,0) and smoothing keeps that intermediate step', () => {
    const p = findPathCells(g, { c: 0, r: 0 }, { c: 1, r: 1 })!;
    expect(p.cells).toEqual([{ c: 0, r: 0 }, { c: 1, r: 0 }, { c: 1, r: 1 }]);
    expect(smoothPath(g, p.cells)).toEqual([{ c: 0, r: 0 }, { c: 1, r: 0 }, { c: 1, r: 1 }]);
  });
  it('the mirrored case (cell (1,0) blocked) behaves the same way', () => {
    const m = gridFrom(['.#', '..']);
    expect(lineOfSight(m, { c: 0, r: 0 }, { c: 1, r: 1 })).toBe(false);
    expect(lineOfSight(m, { c: 1, r: 1 }, { c: 0, r: 0 })).toBe(false);
    expect(smoothPath(m, findPathCells(m, { c: 0, r: 0 }, { c: 1, r: 1 })!.cells)).toHaveLength(3);
  });
  it('with all four cells free the diagonal is accepted both ways', () => {
    const f = gridFrom(['..', '..']);
    expect(lineOfSight(f, { c: 0, r: 0 }, { c: 1, r: 1 })).toBe(true);
    expect(lineOfSight(f, { c: 1, r: 1 }, { c: 0, r: 0 })).toBe(true);
  });
});

describe('line of sight is symmetric and agrees with the corner rule', () => {
  // deterministic pseudo-random grids (LCG), 12 × 9, ~25 % blocked
  function lcg(seed: number) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32); }
  it('lineOfSight(a, b) === lineOfSight(b, a) for 20 grids × 200 pairs', () => {
    let disagreements = 0, positives = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const rnd = lcg(seed);
      const rows = Array.from({ length: 9 }, () => Array.from({ length: 12 }, () => (rnd() < 0.25 ? '#' : '.')).join(''));
      const g = gridFrom(rows);
      for (let k = 0; k < 200; k++) {
        const a = { c: Math.floor(rnd() * 12), r: Math.floor(rnd() * 9) }, b = { c: Math.floor(rnd() * 12), r: Math.floor(rnd() * 9) };
        const ab = lineOfSight(g, a, b), ba = lineOfSight(g, b, a);
        if (ab !== ba) disagreements++;
        if (ab) positives++;
      }
    }
    expect(disagreements).toBe(0);
    expect(positives).toBeGreaterThan(100); // the property is not vacuous
  });
  it('a diagonal that crosses a blocked cell is rejected both ways', () => {
    const g = gridFrom(['....', '.#..', '....', '....']);
    expect(lineOfSight(g, { c: 0, r: 0 }, { c: 3, r: 3 })).toBe(false); // passes through (1,1)
    expect(lineOfSight(g, { c: 3, r: 3 }, { c: 0, r: 0 })).toBe(false);
  });
  it('a long diagonal whose corner crossing has one blocked side cell is rejected both ways', () => {
    // (0,0)->(3,3) crosses the corners (1,1)/(2,2)/(3,3) exactly; at the corner between (1,1) and (2,2) the side cells are (2,1) and (1,2)
    const g = gridFrom(['....', '..#.', '....', '....']); // (2,1) blocked, the diagonal cells themselves free
    expect(lineOfSight(g, { c: 0, r: 0 }, { c: 3, r: 3 })).toBe(false);
    expect(lineOfSight(g, { c: 3, r: 3 }, { c: 0, r: 0 })).toBe(false);
  });
  it('a shallow segment that passes next to a blocked cell without entering it is accepted both ways', () => {
    // centres (0.5,0.5)->(4.5,2.5): y = 0.5 + (x-0.5)/2 enters row 2 at x = 3.5, i.e. in column 3; (2,2) is never entered
    const g = gridFrom(['.....', '.....', '..#..']);
    expect(lineOfSight(g, { c: 0, r: 0 }, { c: 4, r: 2 })).toBe(true);
    expect(lineOfSight(g, { c: 4, r: 2 }, { c: 0, r: 0 })).toBe(true);
  });
  it('a segment along a row that contains a blocked cell is rejected both ways', () => {
    const g = gridFrom(['.....', '.....', '..#..']);
    expect(lineOfSight(g, { c: 0, r: 2 }, { c: 4, r: 2 })).toBe(false);
    expect(lineOfSight(g, { c: 4, r: 2 }, { c: 0, r: 2 })).toBe(false);
  });
});
