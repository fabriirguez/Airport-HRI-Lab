// Placement resolver of the Enhanced kit (Master Plan v1.0 §5.3): plan element → instance transform. Pure, Node-testable.
// The plan JSON stays the single source of position (rule 1 of §5.1): kit GLBs are authored at the origin with a
// documented pivot and are placed here, never by coordinates stored in a GLB. Plan (x, y) → world (x, 0, y), as <Terminal>.
// The check-in furniture is placed from the resolved check-in configuration, as <CheckinFurniture> places it.
import type { FloorPlan } from '../../sim/world/floorplan.ts';
import type { ResolvedCheckin } from '../../sim/world/checkin.ts';

export interface Placement { elementId: string; position: [number, number, number]; rotationY: number; scale: [number, number, number] }
/** What a module's manifest entry says about where it goes (kit.json `placement`). */
export interface PlacementSpec { planType: string; element?: string; phaseX0?: number; length?: number; x0?: number }
export interface PlacementOptions { range?: [number, number]; checkin?: ResolvedCheckin }
/** The v1.0 roof wave of <Terminal> (roofY): ROOF_BASE + ROOF_AMPLITUDE · cos(2π (x − crestAt) / period). SIMULATION ASSUMPTION (D-018/D-029). */
export interface RoofWave { base: number; amplitude: number; period: number; crestAt: number }
export const roofY = (w: RoofWave, x: number) => w.base + w.amplitude * Math.cos((2 * Math.PI * (x - w.crestAt)) / w.period);

/** Placements for a module.
 *  'column': one instance per column centre (PY-1…PY-5), or only the named one.
 *  'glass': the named glass element, pivot at its west end on its centre line.
 *  'roof_bay': bays of `length` m at x0 = phaseX0 + length·k (same phase of the wave), covering `range` (default: plan width).
 *  'island': the named island, pivot at the centre of its rectangle.
 *  'desk': every desk of the named island (check-in configuration), on its face line, local +x towards its aisle.
 *  'desk_face': the centre of each face run of desks of the named island, local +x towards its aisle.
 *  'section': one instance at (x0, 0, 0). */
export function placementsFor(plan: FloorPlan, spec: PlacementSpec | string, opts: PlacementOptions = {}): Placement[] {
  const s: PlacementSpec = typeof spec === 'string' ? { planType: spec } : spec;
  const at = (elementId: string, x: number, z: number, rotationY = 0): Placement => ({ elementId, position: [x, 0, z], rotationY, scale: [1, 1, 1] });
  const rectOf = (id: string | undefined, type: string) => {
    const el = plan.elements.find((e) => e.id === id && e.type === type && e.shape.kind === 'rect');
    if (!el) throw new Error(`${type} element ${id} not in the plan`);
    return el.shape as { x: number; y: number; w: number; h: number };
  };
  // west face: normal −x, so the module (+x = aisle) is turned half a turn
  const faceRot = (normal: number) => (normal === 1 ? 0 : Math.PI);
  switch (s.planType) {
    case 'column':
      return plan.elements
        .filter((e) => e.type === 'column' && e.shape.kind === 'circle' && (!s.element || e.id === s.element))
        .map((e) => { const c = e.shape as { cx: number; cy: number }; return at(e.id, c.cx, c.cy); });
    case 'glass': { const r = rectOf(s.element, 'glass'); return [at(s.element!, r.x, r.y + r.h / 2)]; }
    case 'island': { const r = rectOf(s.element, 'island'); return [at(s.element!, r.x + r.w / 2, r.y + r.h / 2)]; }
    case 'roof_bay': {
      if (s.phaseX0 === undefined || !s.length) throw new Error('roof_bay placement needs phaseX0 and length');
      const [from, to] = opts.range ?? [0, plan.width];
      const out: Placement[] = [];
      for (let k = Math.floor((from - s.phaseX0) / s.length + 1e-9); s.phaseX0 + k * s.length < to - 1e-9; k++) {
        const x0 = s.phaseX0 + k * s.length;
        if (x0 + s.length > from + 1e-9) out.push(at(`ROOF@${x0}`, x0, 0));
      }
      return out;
    }
    case 'desk': case 'desk_face': {
      if (!opts.checkin) throw new Error(`${s.planType} placement needs the check-in configuration`);
      const desks = opts.checkin.desks.filter((d) => d.islandId === s.element);
      if (desks.length === 0) throw new Error(`no desks on island ${s.element}`);
      if (s.planType === 'desk') return desks.map((d) => at(`DESK-${d.number}`, d.position.x, d.position.y, faceRot(d.normal)));
      return [...new Set(desks.map((d) => d.face))].map((face) => {
        const fd = desks.filter((d) => d.face === face), ys = fd.map((d) => d.position.y);
        return at(`${s.element}-${face}`, fd[0]!.position.x, (Math.min(...ys) + Math.max(...ys)) / 2, faceRot(fd[0]!.normal));
      });
    }
    case 'section': return [at('SECTION', s.x0 ?? 0, 0)];
    default: throw new Error(`placement type ${s.planType} is not implemented yet`);
  }
}
