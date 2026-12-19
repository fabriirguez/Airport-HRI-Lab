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

/** Scope of the Enhanced scene. 'section': the pilot (x 29–65). 'sector': a COST PROXY of the whole sector for the GN-1
 *  extrapolation (Master Plan §13.6) — the same modules placed on every element of their type: all roof bays, the five trees,
 *  the four islands with their 160 desks and 8 gantries, the five facades and the whole floor. Proxies, not designs: PY-1 and
 *  PY-5 use the PY-2 tree (another phase of the wave), S-1, S-4 and S-5 use a facade module stretched to their length (same
 *  triangles), the floor is four 36 m tiles. Development only; never offered to participants. */
export type PilotScope = 'section' | 'sector' | 'terminal';
export const SECTOR = {
  columns: ['PY-1', 'PY-2', 'PY-3', 'PY-4', 'PY-5'],
  islands: ['I1', 'I2', 'I3', 'I4'],
  /** facade element → module used for it (the stretch makes its length match) */
  facades: { 'S-1': 'facade_s3', 'S-2': 'facade_s2', 'S-3': 'facade_s3', 'S-4': 'facade_s3', 'S-5': 'facade_s2' } as Record<string, string>,
  floorTiles: [0, 36, 72, 108],
};
/** v1.0 objects replaced, per scope (names as <Terminal> and <CheckinFurniture> give them). In 'sector' the whole v1.0 roof is
 *  replaced (no remainder) and the v1.0 floor is kept only beyond the facade line. */
export function replacedFor(scope: PilotScope): { groups: string[]; islands: string[]; deskFaces: string[] } {
  if (scope === 'terminal') return replacedFor('sector'); // the same v1.0 objects; the terminal uses the proper modules
  if (scope === 'section') return { groups: [...REPLACED.groups], islands: [REPLACED.island], deskFaces: [...REPLACED.deskFaces] };
  return { groups: [...SECTOR.columns, ...Object.keys(SECTOR.facades)], islands: [...SECTOR.islands], deskFaces: SECTOR.islands.flatMap((i) => [`desks-${i}-west`, `desks-${i}-east`]) };
}

/** G.4 · the whole terminal sector with the proper modules (no proxies): every roof bay, the five trees (PY-1 and PY-5 with
 *  their own phase of the wave and the arm that would leave the sector removed, T4-OBS-1), the four islands with their 160
 *  desks and 8 gantries, the five facades and the whole floor. This is the scene of the Enhanced profiles since G.4. */
export const TERMINAL = {
  modules: ['roof_bay', 'ytree_base', 'ytree_upper', 'ytree_upper_py1', 'ytree_upper_py5', 'facade_s1', 'facade_s2', 'facade_s3', 'facade_s4', 'facade_s5', 'checkin_island', 'checkin_desk', 'checkin_gantry', 'floor_terminal'] as const,
  columnsByModule: { ytree_upper: ['PY-2', 'PY-3', 'PY-4'], ytree_upper_py1: ['PY-1'], ytree_upper_py5: ['PY-5'] } as Record<string, string[]>,
  islands: ['I1', 'I2', 'I3', 'I4'],
};
export const modulesFor = (scope: PilotScope): readonly string[] => (scope === 'terminal' ? TERMINAL.modules : PILOT_MODULES);
