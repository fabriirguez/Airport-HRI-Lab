// Enhanced Edition G.5 · Compañero, industrial finish (Master Plan v1.0 §4.5, §7.3). Pure three.js, Node-testable.
// Added to the v1.0 robot (buildConceptB) without changing its geometry, dimensions or any signal material: panel seams on the
// shell, a collar where the mast meets the shell (OBS-1), a rubber bumper around the plinth and a ventilation grille on the
// rear — all in ONE extra mesh (one draw call), every vertex inside the 0.275 m footprint and below the 1.95 m pennant top.
// G.6: seams and bumper follow the rounded v1.0 surfaces at every height (BANDS); the collar sinks into the shell all round.
// OBS-2 (P-8, perceptual change PC-G5-1): the arrival arc is turned to the FRONT of the robot (v1.0 draws it behind).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { B_DIMENSIONS as D } from '../robot/concepts/conceptB.ts';

/** A v1.0 rounded box (three's RoundedBoxGeometry: a box with every edge rounded by `r`), as the detail follows it. */
export interface RoundedSurface { w: number; d: number; r: number; centreY: number; h: number }
/** v1.0 body and plinth of buildConceptB (RoundedBoxGeometry 0.46 × 1.10 × 0.40 r 0.12 at y 0.67; 0.44 × 0.14 × 0.38 r 0.07 at y 0.07) */
export const BODY: RoundedSurface = { w: D.width - 0.02, d: D.depth - 0.02, r: 0.12, centreY: 0.12 + 0.55, h: 1.1 };
export const PLINTH: RoundedSurface = { w: 0.44, d: 0.38, r: 0.07, centreY: 0.07, h: 0.14 };
/** Corner radius of the horizontal section of a rounded box at height y: r on the straight sides, smaller on the rounded top
 *  and bottom (the section is the inner box grown by this radius). */
export function sectionRadius(s: RoundedSurface, y: number): number {
  const dy = Math.max(0, Math.abs(y - s.centreY) - (s.h / 2 - s.r));
  return dy >= s.r ? 0 : Math.sqrt(s.r * s.r - dy * dy);
}
/** Rounded-rectangle outline (inner half extents a × b grown by radius ρ) as a closed loop of points in the xz plane. */
function outline(a: number, b: number, rho: number, seg: number): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, Math.PI / 2], [-1, -1, Math.PI], [1, -1, Math.PI * 1.5]] as const)
    for (let i = 0; i <= seg; i++) { const t = a0 + (i / seg) * (Math.PI / 2); pts.push([sx * a + rho * Math.cos(t), sz * b + rho * Math.sin(t)]); }
  return pts;
}
export interface BandSpec { surface: RoundedSurface; y: number; h: number; proud: number; thickness: number }
/** G.6: seams and bumper follow the v1.0 surface AT EVERY HEIGHT of the band (the bumper no longer floats where the plinth
 *  is rounded), stand `proud` metres outside it (no coplanar faces: no z-fighting), with fine corners (16 segments:
 *  chord sag < 0.2 mm) and flat-shaded faces (no normals smoothed across the band's edges). */
export const BANDS: Readonly<Record<'seamLow' | 'seamHigh' | 'bumper', BandSpec>> = {
  seamLow: { surface: BODY, y: 0.42, h: 0.008, proud: 0.0018, thickness: 0.006 },    // below the light band, above the rear grille
  // G.5 had it at y 1.175, on the ROUNDED top of the shell: seen at a grazing angle it drew a broken sub-pixel line; both seams
  // now lie on the straight part of the shell (y 0.24–1.10), always seen side-on
  seamHigh: { surface: BODY, y: 0.742, h: 0.008, proud: 0.0018, thickness: 0.006 },  // between the light band (top 0.705) and the help label (bottom 0.78)
  bumper: { surface: PLINTH, y: 0.058, h: 0.024, proud: 0.0025, thickness: 0.01 },   // on the plinth's equator (y 0.07)
};
const SEG = 16, LEVELS = 4;
export function bandGeometry(b: BandSpec): THREE.BufferGeometry {
  const s = b.surface, a = s.w / 2 - s.r, c = s.d / 2 - s.r;
  const ys = Array.from({ length: LEVELS + 1 }, (_, k) => b.y + (k / LEVELS) * b.h);
  const outer = ys.map((y) => outline(a, c, sectionRadius(s, y) + b.proud, SEG));
  const inner = [ys[0]!, ys[LEVELS]!].map((y) => outline(a, c, Math.max(0.002, sectionRadius(s, y) + b.proud - b.thickness), SEG));
  const V: number[] = [], n = outer[0]!.length;
  const quad = (p: number[][]) => V.push(...p[0]!, ...p[1]!, ...p[2]!, ...p[0]!, ...p[2]!, ...p[3]!);
  for (let k = 0; k < n; k++) {
    const k1 = (k + 1) % n;
    for (let l = 0; l < LEVELS; l++) { const o0 = outer[l]!, o1 = outer[l + 1]!; quad([[o0[k]![0], ys[l]!, o0[k]![1]], [o0[k1]![0], ys[l]!, o0[k1]![1]], [o1[k1]![0], ys[l + 1]!, o1[k1]![1]], [o1[k]![0], ys[l + 1]!, o1[k]![1]]]); } // outer wall
    const ot = outer[LEVELS]!, it = inner[1]!, ob = outer[0]!, ib = inner[0]!, yt = ys[LEVELS]!, yb = ys[0]!;
    quad([[ot[k]![0], yt, ot[k]![1]], [ot[k1]![0], yt, ot[k1]![1]], [it[k1]![0], yt, it[k1]![1]], [it[k]![0], yt, it[k]![1]]]);    // top
    quad([[ib[k]![0], yb, ib[k]![1]], [ib[k1]![0], yb, ib[k1]![1]], [ob[k1]![0], yb, ob[k1]![1]], [ob[k]![0], yb, ob[k]![1]]]);    // bottom
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.computeVertexNormals(); // non-indexed: flat
  return g;
}

/** The detail geometry, in the robot's local frame (y up, +z = front). */
export function companionDetailGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  // panel seams and the rubber bumper (none crosses a signal)
  for (const b of Object.values(BANDS)) parts.push(bandGeometry(b));
  // collar where the mast meets the shell (OBS-1): the v1.0 pole stands at (0.12, ·, −0.12) from y 1.24, over the ROUNDED top
  // corner of the shell; G.6: the collar reaches down to y 1.17 so its rim sinks into the shell all round (no gap under it)
  const collar = new THREE.CylinderGeometry(0.024, 0.032, 0.083, 24); collar.translate(0.12, 1.17 + 0.083 / 2, -0.12); parts.push(collar);
  // ventilation grille on the rear, low (five slots, 1.5 mm proud of the rear face)
  const bd = BODY.d;
  for (let k = 0; k < 5; k++) { const s = new THREE.BoxGeometry(0.2, 0.008, 0.003); s.translate(0, 0.25 + k * 0.022, -bd / 2 - 0.0015); parts.push(s); }
  const merged = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)).map((p) => { if (p.getAttribute('uv')) p.deleteAttribute('uv'); return p; }))!;
  for (const p of parts) p.dispose();
  return merged;
}

export interface CompanionDetail { mesh: THREE.Mesh; restore(): void }
/** Adds the detail mesh and turns the arrival arc to the front (OBS-2). Returns a restore function (v1.0 state back). */
export function applyCompanionDetail(robot: THREE.Object3D, material: THREE.Material): CompanionDetail {
  const mesh = new THREE.Mesh(companionDetailGeometry(), material); mesh.name = 'enhancedDetail';
  robot.add(mesh);
  const arc = robot.getObjectByName('arrivalArc'); const prevZ = arc?.rotation.z ?? 0;
  if (arc) arc.rotation.z = prevZ + Math.PI; // the ring turns in its own plane: the arc moves from behind to the front
  return { mesh, restore: () => { mesh.removeFromParent(); mesh.geometry.dispose(); if (arc) arc.rotation.z = prevZ; } };
}
