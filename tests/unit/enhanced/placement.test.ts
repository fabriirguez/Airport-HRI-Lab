// Enhanced G.1: the plan stays the single source of position (Master Plan v1.0 §5.1 rule 1, §5.3).
import { describe, it, expect } from 'vitest';
import { PLAN } from '../../../src/data/mission.ts';
import { placementsFor } from '../../../src/scene/enhanced/placement.ts';

describe('placement resolver', () => {
  it('places one instance on the centre of every column of the plan (PY-1…PY-5), plan (x, y) → world (x, 0, y)', () => {
    const p = placementsFor(PLAN, 'column');
    const cols = PLAN.elements.filter((e) => e.type === 'column');
    expect(p.map((x) => x.elementId)).toEqual(cols.map((c) => c.id));
    expect(p.map((x) => x.elementId)).toEqual(['PY-1', 'PY-2', 'PY-3', 'PY-4', 'PY-5']);
    for (const x of p) { const c = cols.find((e) => e.id === x.elementId)!.shape as { cx: number; cy: number }; expect(x.position).toEqual([c.cx, 0, c.cy]); }
  });
  it('refuses placement types that are not implemented instead of guessing', () => {
    expect(() => placementsFor(PLAN, 'kiosk')).toThrow(/not implemented/); // G.2 implements island, desk, desk_face, glass, roof_bay, section
  });
});
