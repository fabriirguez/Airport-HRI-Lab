// Enhanced G.2 · the architectural pilot section (Master Plan v1.0 §13.2–13.3). Pure data, Node-testable: which kit modules
// the section uses, which v1.0 objects they replace (by the names <Terminal> and <CheckinFurniture> give them) and the parts
// of the v1.0 roof that stay outside the section. The plan, the grid and the check-in configuration are not touched.
import type { FloorPlan } from '../../sim/world/floorplan.ts';

/** x 29–65 m (two roof periods, one tree pitch); the floor runs to the facade's centre line (glass y 56.6–57.0). */
export const PILOT_SECTION = { x: [29, 65] as [number, number], floorDepth: 56.8 };
/** K1 roof bays · K2 PY-2 (G.1 base + upper tree) · K3 facades · K4 island I2, desks, gantries · K5 floor. K6 (Compañero) is a
 *  material set applied in code to the v1.0 robot, not a GLB. */
export const PILOT_MODULES = ['roof_bay', 'ytree_base', 'ytree_upper', 'facade_s2', 'facade_s3', 'checkin_island', 'checkin_desk', 'checkin_gantry', 'floor_section'] as const;
/** Modules that belong to the check-in configuration: placed only when the scenario has one (as <CheckinFurniture>). */
export const CHECKIN_MODULES: readonly string[] = ['checkin_island', 'checkin_desk', 'checkin_gantry'];
/** Overhead modules: not drawn where the view hides the roof (researcher view, CS-7). */
export const ROOF_MODULES: readonly string[] = ['roof_bay'];

/** v1.0 objects replaced in the section. Signs, number strips, block signs, queue barriers, kiosks, board and wait-zone marks
 *  are NOT replaced: they are configuration content and HRI/wayfinding signals, kept exactly as v1.0. */
export const REPLACED = {
  /** whole groups */
  groups: ['PY-2', 'S-2', 'S-3'],
  /** only with a check-in configuration: the island's own meshes (its two signs stay) and the desk faces' meshes except
   *  the number strips */
  island: 'I2',
  deskFaces: ['desks-I2-west', 'desks-I2-east'],
  keepPrefix: 'strip-',
} as const;

/** v1.0 roof layout (Terminal.tsx Roof): skylights on the crests every 6 m, ribs every 9 m, light strips over the void bands. */
export interface RoofRemainder { skylights: Array<[number, number]>; ribZ: number[]; spans: Array<[number, number]>; stripZ: number[] }
export function roofRemainder(plan: FloorPlan, section: [number, number] = PILOT_SECTION.x): RoofRemainder {
  const inside = (x: number) => x > section[0] && x < section[1];
  const skylights: Array<[number, number]> = [];
  for (let x = 6; x < plan.width; x += 18) for (let z = 4; z < plan.height - 1; z += 6) if (!inside(x)) skylights.push([x, z]);
  const ribZ: number[] = []; for (let z = 4.5; z < plan.height; z += 9) ribZ.push(z);
  const bands = plan.elements.filter((e) => e.id.startsWith('BAND') && e.shape.kind === 'rect').map((e) => e.shape as { y: number; h: number });
  const stripZ = bands.length === 0 ? [8, 47] : [1.5, bands[0]!.y + bands[0]!.h / 2];
  const spans: Array<[number, number]> = [[0, section[0]], [section[1], plan.width]];
  return { skylights, ribZ, spans: spans.filter(([a, b]) => b > a), stripZ };
}
