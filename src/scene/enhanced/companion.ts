// Enhanced Edition G.5 · Compañero, industrial finish (Master Plan v1.0 §4.5, §7.3). Pure three.js, Node-testable.
// Added to the v1.0 robot (buildConceptB) without changing its geometry, dimensions or any signal material: panel seams on the
// shell, a collar where the mast meets the shell (OBS-1), a rubber bumper around the plinth and a ventilation grille on the
// rear — all in ONE extra mesh (one draw call), every vertex inside the 0.275 m footprint and below the 1.95 m pennant top.
// OBS-2 (P-8, perceptual change PC-G5-1): the arrival arc is turned to the FRONT of the robot (v1.0 draws it behind).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { B_DIMENSIONS as D } from '../robot/concepts/conceptB.ts';

/** Rounded-rectangle outline (w × d, corner radius r) as a closed loop of points in the xz plane. */
function outline(w: number, d: number, r: number, seg = 6): Array<[number, number]> {
  const pts: Array<[number, number]> = [], cx = w / 2 - r, cz = d / 2 - r;
  for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, Math.PI / 2], [-1, -1, Math.PI], [1, -1, Math.PI * 1.5]] as const)
    for (let i = 0; i <= seg; i++) { const a = a0 + (i / seg) * (Math.PI / 2); pts.push([sx * cx + r * Math.cos(a), sz * cz + r * Math.sin(a)]); }
  return pts;
}
/** A thin band (height h) following an outline at height y, `proud` metres outside it. */
function band(w: number, d: number, r: number, y: number, h: number, proud: number, thickness: number): THREE.BufferGeometry {
  const o = outline(w + 2 * proud, d + 2 * proud, r + proud), i = outline(w + 2 * (proud - thickness), d + 2 * (proud - thickness), Math.max(0.005, r + proud - thickness));
  const V: number[] = [], F: number[] = [], n = o.length;
  for (const [ring, yy] of [[o, y], [o, y + h], [i, y], [i, y + h]] as const) for (const [x, z] of ring) V.push(x, yy, z);
  const idx = (ring: number, k: number) => ring * n + (k % n);
  for (let k = 0; k < n; k++) {
    F.push(idx(0, k), idx(0, k + 1), idx(1, k + 1), idx(0, k), idx(1, k + 1), idx(1, k));          // outer wall
    F.push(idx(1, k), idx(1, k + 1), idx(3, k + 1), idx(1, k), idx(3, k + 1), idx(3, k));          // top
    F.push(idx(2, k), idx(0, k + 1), idx(0, k), idx(2, k), idx(2, k + 1), idx(0, k + 1));          // bottom
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setIndex(F); g.computeVertexNormals();
  return g;
}

/** The detail geometry, in the robot's local frame (y up, +z = front). */
export function companionDetailGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const bw = D.width - 0.02, bd = D.depth - 0.02; // the v1.0 body (RoundedBoxGeometry 0.46 × 1.10 × 0.40, radius 0.12)
  // panel seams: two thin dark bands around the shell, below the help label and above the screen (none crosses a signal)
  for (const y of [0.42, 1.175]) parts.push(band(bw, bd, 0.12, y, 0.006, 0.0012, 0.004));
  // rubber bumper around the plinth (v1.0 plinth 0.44 × 0.14 × 0.38, radius 0.07)
  parts.push(band(0.44, 0.38, 0.07, 0.012, 0.03, 0.003, 0.006));
  // collar where the mast meets the shell (OBS-1): the v1.0 pole stands at (0.12, ·, −0.12) from the body top
  const collar = new THREE.CylinderGeometry(0.024, 0.03, 0.05, 16); collar.translate(0.12, D.bodyTop - 0.012, -0.12); parts.push(collar);
  // ventilation grille on the rear, low (five slots, 1.5 mm proud of the rear face)
  for (let k = 0; k < 5; k++) { const s = new THREE.BoxGeometry(0.2, 0.008, 0.003); s.translate(0, 0.25 + k * 0.022, -bd / 2 - 0.0015); parts.push(s); }
  const merged = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)).map((p) => { p.deleteAttribute('uv'); return p; }))!;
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
