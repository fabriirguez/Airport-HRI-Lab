// Placement resolver of the Enhanced kit (Master Plan v1.0 §5.3): plan element → instance transform. Pure, Node-testable.
// The plan JSON stays the single source of position (rule 1 of §5.1): kit GLBs are authored at the origin with a
// documented pivot and are placed here, never by coordinates stored in a GLB. Plan (x, y) → world (x, 0, y), as <Terminal>.
import type { FloorPlan } from '../../sim/world/floorplan.ts';

export interface Placement { elementId: string; position: [number, number, number]; rotationY: number; scale: [number, number, number] }

/** Placements for a module's `placement.planType`. G.1 implements 'column' (one instance on each column centre). */
export function placementsFor(plan: FloorPlan, planType: string): Placement[] {
  if (planType === 'column') {
    return plan.elements
      .filter((e) => e.type === 'column' && e.shape.kind === 'circle')
      .map((e) => { const c = e.shape as { cx: number; cy: number }; return { elementId: e.id, position: [c.cx, 0, c.cy], rotationY: 0, scale: [1, 1, 1] }; });
  }
  throw new Error(`placement type ${planType} is not implemented yet`);
}
