// Placement resolver of the Enhanced kit (Master Plan v1.0 §5.3): plan element → instance transform. Pure, Node-testable.
// The plan JSON stays the single source of position (rule 1 of §5.1): kit GLBs are authored at the origin with a
// documented pivot and are placed here, never by coordinates stored in a GLB. Plan (x, y) → world (x, 0, y), as <Terminal>.
import type { FloorPlan } from '../../sim/world/floorplan.ts';

export interface Placement { elementId: string; position: [number, number, number]; rotationY: number; scale: [number, number, number] }
/** What a module's manifest entry says about where it goes (kit.json `placement`). */
export interface PlacementSpec { planType: string; element?: string; phaseX0?: number; length?: number }
/** The v1.0 roof wave of <Terminal> (roofY): ROOF_BASE + ROOF_AMPLITUDE · cos(2π (x − crestAt) / period). SIMULATION ASSUMPTION (D-018/D-029). */
export interface RoofWave { base: number; amplitude: number; period: number; crestAt: number }
export const roofY = (w: RoofWave, x: number) => w.base + w.amplitude * Math.cos((2 * Math.PI * (x - w.crestAt)) / w.period);

/** Placements for a module. 'column': one instance per column centre (PY-1…PY-5). 'glass': the named glass element, pivot at
 *  its west end on its centre line. 'roof_bay': bays of `length` metres at x0 = phaseX0 + length·k, the same phase of the
 *  wave as the bay the module was built for, covering `range` (default: the plan width). */
export function placementsFor(plan: FloorPlan, spec: PlacementSpec | string, range?: [number, number]): Placement[] {
  const s: PlacementSpec = typeof spec === 'string' ? { planType: spec } : spec;
  const at = (elementId: string, x: number, z: number): Placement => ({ elementId, position: [x, 0, z], rotationY: 0, scale: [1, 1, 1] });
  if (s.planType === 'column') {
    return plan.elements
      .filter((e) => e.type === 'column' && e.shape.kind === 'circle')
      .map((e) => { const c = e.shape as { cx: number; cy: number }; return at(e.id, c.cx, c.cy); });
  }
  if (s.planType === 'glass') {
    const el = plan.elements.find((e) => e.id === s.element && e.type === 'glass' && e.shape.kind === 'rect');
    if (!el) throw new Error(`glass element ${s.element} not in the plan`);
    const r = el.shape as { x: number; y: number; h: number };
    return [at(el.id, r.x, r.y + r.h / 2)];
  }
  if (s.planType === 'roof_bay') {
    if (s.phaseX0 === undefined || !s.length) throw new Error('roof_bay placement needs phaseX0 and length');
    const [from, to] = range ?? [0, plan.width];
    const out: Placement[] = [];
    const k0 = Math.floor((from - s.phaseX0) / s.length + 1e-9);
    for (let k = k0; s.phaseX0 + k * s.length < to - 1e-9; k++) {
      const x0 = s.phaseX0 + k * s.length;
      if (x0 + s.length > from + 1e-9) out.push(at(`ROOF@${x0}`, x0, 0));
    }
    return out;
  }
  throw new Error(`placement type ${s.planType} is not implemented yet`);
}
