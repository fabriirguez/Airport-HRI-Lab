// Dimensions of Compañero DERIVED FROM THE GEOMETRY (world bounding boxes of the real meshes, the builder's geometry
// parameters and raycasts), each compared with the design constant declared in conceptB.ts when there is one.
import * as THREE from 'three';
import { B_DIMENSIONS } from '../../../src/scene/robot/concepts/conceptB.ts';
import { DEFAULT_NAV_PARAMS } from '../../../src/sim/nav/grid.ts';
import { buildModel } from './models.ts';

export interface Dim { id: string; label: string; valueMm: number; from: string; declaredMm?: number; note?: string }

export async function companeroDimensions(): Promise<{ dims: Dim[]; box: (n: string) => THREE.Box3; group: THREE.Group }> {
  const { group } = await buildModel('companero');
  group.traverse((o) => { o.visible = true; }); group.updateMatrixWorld(true);
  const box = (n: string) => new THREE.Box3().setFromObject(group.getObjectByName(n)!);
  const mm = (v: number) => Math.round(v * 10000) / 10;
  const D = B_DIMENSIONS;
  const b = Object.fromEntries(['plinth', 'body', 'band', 'bezel', 'frontScreen', 'helpGrip', 'helpLabel', 'rearDisplay', 'pole', 'flagFront', 'flagBack', 'arrivalArc'].map((n) => [n, box(n)])) as Record<string, THREE.Box3>;
  const all = new THREE.Box3(); for (const [n, x] of Object.entries(b)) if (n !== 'arrivalArc') all.union(x);
  const sz = (x: THREE.Box3) => x.getSize(new THREE.Vector3());
  const ctr = (x: THREE.Box3) => x.getCenter(new THREE.Vector3());
  // mast gap: rays straight down from the base disc of the pole onto the shell (body mesh)
  const pole = group.getObjectByName('pole') as THREE.Mesh, body = group.getObjectByName('body') as THREE.Mesh;
  const poleBase = b['pole']!.min.y, axis = ctr(b['pole']!), rBottom = (pole.geometry as THREE.CylinderGeometry).parameters.radiusBottom;
  const ray = new THREE.Raycaster(); const gaps: number[] = [];
  for (let k = 0; k <= 16; k++) {
    const a = (k / 16) * Math.PI * 2, rr = k === 16 ? 0 : rBottom;
    ray.set(new THREE.Vector3(axis.x + rr * Math.cos(a), poleBase, axis.z + rr * Math.sin(a)), new THREE.Vector3(0, -1, 0));
    const hit = ray.intersectObject(body, false)[0]; if (hit) gaps.push(poleBase - hit.point.y);
  }
  const arcGeo = (group.getObjectByName('arrivalArc') as THREE.Mesh).geometry as THREE.RingGeometry;
  const dims: Dim[] = [
    { id: 'H', label: 'Overall height (floor → top of the mast and the pennant)', valueMm: mm(all.max.y - all.min.y), from: 'max(Box3) of pole and flag', declaredMm: D.pennantTop * 1000 },
    { id: 'W', label: 'Overall width without arc (light ring)', valueMm: mm(sz(all).x), from: 'Box3 of all parts except arrivalArc', declaredMm: D.width * 1000 },
    { id: 'Dp', label: 'Overall depth without arc (rear of the ring → front of the grip)', valueMm: mm(sz(all).z), from: 'Box3 of all parts except arrivalArc', declaredMm: D.depth * 1000, note: 'The grip protrudes 3 cm beyond the ring: the effective depth is 450 mm, not 420 mm.' },
    { id: 'body.top', label: 'Shell height (top face of the body)', valueMm: mm(b['body']!.max.y), from: 'Box3(body).max.y', declaredMm: D.bodyTop * 1000, note: 'The bodyTop constant (1240) defines the start of the mast; the modeled body ends at 1220.' },
    { id: 'body.size', label: 'Body (width × depth × height)', valueMm: mm(sz(b['body']!).x), from: `Box3(body): ${mm(sz(b['body']!).x)} × ${mm(sz(b['body']!).z)} × ${mm(sz(b['body']!).y)}` },
    { id: 'body.bottom', label: 'Start of the body above the floor', valueMm: mm(b['body']!.min.y), from: 'Box3(body).min.y' },
    { id: 'plinth.h', label: 'Plinth height', valueMm: mm(b['plinth']!.max.y), from: 'Box3(plinth).max.y' },
    { id: 'plinth.size', label: 'Plinth (width × depth)', valueMm: mm(sz(b['plinth']!).x), from: `Box3(plinth): ${mm(sz(b['plinth']!).x)} × ${mm(sz(b['plinth']!).z)}` },
    { id: 'band.y', label: 'Light ring: bottom / top face', valueMm: mm(b['band']!.min.y), from: `Box3(band).y: ${mm(b['band']!.min.y)}–${mm(b['band']!.max.y)}`, declaredMm: (D.band - 0.025) * 1000 },
    { id: 'band.size', label: 'Light ring (outer width × depth)', valueMm: mm(sz(b['band']!).x), from: `Box3(band): ${mm(sz(b['band']!).x)} × ${mm(sz(b['band']!).z)}` },
    { id: 'screen.c', label: 'Center of the front screen', valueMm: mm(ctr(b['frontScreen']!).y), from: 'center of Box3(frontScreen).y', declaredMm: D.screenCentre * 1000 },
    { id: 'screen.size', label: 'Visible front screen (width × height)', valueMm: mm(sz(b['frontScreen']!).x), from: `Box3(frontScreen): ${mm(sz(b['frontScreen']!).x)} × ${mm(sz(b['frontScreen']!).y)}` },
    { id: 'bezel.size', label: 'Screen bezel (width × height × thickness)', valueMm: mm(sz(b['bezel']!).x), from: `Box3(bezel): ${mm(sz(b['bezel']!).x)} × ${mm(sz(b['bezel']!).y)} × ${mm(sz(b['bezel']!).z)}` },
    { id: 'grip.c', label: 'Center of the «Pedir ayuda» ("Ask for help") grip', valueMm: mm(ctr(b['helpGrip']!).y), from: 'center of Box3(helpGrip).y', declaredMm: D.helpGrip * 1000 },
    { id: 'grip.size', label: 'Grip (width × height × depth)', valueMm: mm(sz(b['helpGrip']!).x), from: `Box3(helpGrip): ${mm(sz(b['helpGrip']!).x)} × ${mm(sz(b['helpGrip']!).y)} × ${mm(sz(b['helpGrip']!).z)}` },
    { id: 'label.c', label: 'Center of the printed label', valueMm: mm(ctr(b['helpLabel']!).y), from: 'center of Box3(helpLabel).y' },
    { id: 'label.size', label: 'Label (width × height)', valueMm: mm(sz(b['helpLabel']!).x), from: `Box3(helpLabel): ${mm(sz(b['helpLabel']!).x)} × ${mm(sz(b['helpLabel']!).y)}` },
    { id: 'rear.c', label: 'Center of the rear screen', valueMm: mm(ctr(b['rearDisplay']!).y), from: 'center of Box3(rearDisplay).y', declaredMm: D.rearScreenCentre * 1000 },
    { id: 'rear.size', label: 'Rear screen (width × height)', valueMm: mm(sz(b['rearDisplay']!).x), from: `Box3(rearDisplay): ${mm(sz(b['rearDisplay']!).x)} × ${mm(sz(b['rearDisplay']!).y)}` },
    { id: 'pole.len', label: 'Mast: length', valueMm: mm(sz(b['pole']!).y), from: `Box3(pole).y: ${mm(b['pole']!.min.y)}–${mm(b['pole']!.max.y)}`, declaredMm: (D.pennantTop - D.bodyTop) * 1000 },
    { id: 'pole.d', label: 'Mast: bottom / top diameter', valueMm: mm(2 * rBottom), from: `CylinderGeometry radiusBottom ${rBottom}, radiusTop ${(pole.geometry as THREE.CylinderGeometry).parameters.radiusTop}` },
    { id: 'pole.axis', label: 'Mast: axis (x, z) relative to the footprint center', valueMm: mm(axis.x), from: `center of Box3(pole): x ${mm(axis.x)}, z ${mm(axis.z)}` },
    { id: 'flag.size', label: 'Pennant (width × height)', valueMm: mm(sz(b['flagFront']!).x), from: `Box3(flagFront): ${mm(sz(b['flagFront']!).x)} × ${mm(sz(b['flagFront']!).y)}` },
    { id: 'arc.r', label: 'Arrival arc: inner / outer radius', valueMm: mm(arcGeo.parameters.innerRadius), from: `RingGeometry ${arcGeo.parameters.innerRadius}–${arcGeo.parameters.outerRadius} m, sector ${Math.round((arcGeo.parameters.thetaLength * 180) / Math.PI)}°` },
    { id: 'arc.y', label: 'Arrival arc: height above the floor', valueMm: mm(ctr(b['arrivalArc']!).y), from: 'center of Box3(arrivalArc).y' },
    { id: 'arc.z', label: 'Arrival arc: extent in z (negative = behind)', valueMm: mm(b['arrivalArc']!.min.z), from: `Box3(arrivalArc).z: ${mm(b['arrivalArc']!.min.z)} … ${mm(b['arrivalArc']!.max.z)}`, note: 'OBS-2: it lies behind the robot.' },
    { id: 'gap.mast', label: 'Gap between the mast base and the shell (raycast)', valueMm: mm(Math.min(...gaps)), from: `vertical rays from the mast base (17 points): min. ${mm(Math.min(...gaps))}, max. ${mm(Math.max(...gaps))}`, note: 'OBS-1: the mast does not touch the shell.' },
    { id: 'nav.r', label: 'Navigation footprint (radius, simulated collision)', valueMm: DEFAULT_NAV_PARAMS.footprintRadius * 1000, from: 'DEFAULT_NAV_PARAMS.footprintRadius (src/sim/nav/grid.ts)' },
    { id: 'nav.clear', label: 'Navigation clearance', valueMm: DEFAULT_NAV_PARAMS.clearance * 1000, from: 'DEFAULT_NAV_PARAMS.clearance (src/sim/nav/grid.ts)' },
  ];
  // radial check of the real meshes against the navigation footprint (the floor arc is decorative and excluded)
  let rMax = 0; group.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || m.name === 'arrivalArc') return; const p = m.geometry.attributes['position']!; const v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); rMax = Math.max(rMax, Math.hypot(v.x, v.z)); } });
  dims.push({ id: 'r.max', label: 'Maximum radius of the geometry in plan (without arc)', valueMm: mm(rMax), from: 'max. √(x² + z²) of all vertices except arrivalArc', note: `${rMax <= DEFAULT_NAV_PARAMS.footprintRadius ? 'Inside' : 'Outside'} the 275 mm navigation footprint.` });
  return { dims, box, group };
}
