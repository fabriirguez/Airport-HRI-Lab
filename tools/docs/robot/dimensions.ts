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
    { id: 'H', label: 'Altura total (suelo → extremo del mástil y del banderín)', valueMm: mm(all.max.y - all.min.y), from: 'max(Box3) de pole y flag', declaredMm: D.pennantTop * 1000 },
    { id: 'W', label: 'Anchura total sin arco (anillo luminoso)', valueMm: mm(sz(all).x), from: 'Box3 de todas las piezas salvo arrivalArc', declaredMm: D.width * 1000 },
    { id: 'Dp', label: 'Fondo total sin arco (anillo trasero → frente del asidero)', valueMm: mm(sz(all).z), from: 'Box3 de todas las piezas salvo arrivalArc', declaredMm: D.depth * 1000, note: 'El asidero sobresale 3 cm del anillo: el fondo efectivo es 450 mm, no 420 mm.' },
    { id: 'body.top', label: 'Altura de la carcasa (cara superior del cuerpo)', valueMm: mm(b['body']!.max.y), from: 'Box3(body).max.y', declaredMm: D.bodyTop * 1000, note: 'La constante bodyTop (1240) define el arranque del mástil; el cuerpo modelado termina en 1220.' },
    { id: 'body.size', label: 'Cuerpo (ancho × fondo × alto)', valueMm: mm(sz(b['body']!).x), from: `Box3(body): ${mm(sz(b['body']!).x)} × ${mm(sz(b['body']!).z)} × ${mm(sz(b['body']!).y)}` },
    { id: 'body.bottom', label: 'Arranque del cuerpo sobre el suelo', valueMm: mm(b['body']!.min.y), from: 'Box3(body).min.y' },
    { id: 'plinth.h', label: 'Altura del zócalo', valueMm: mm(b['plinth']!.max.y), from: 'Box3(plinth).max.y' },
    { id: 'plinth.size', label: 'Zócalo (ancho × fondo)', valueMm: mm(sz(b['plinth']!).x), from: `Box3(plinth): ${mm(sz(b['plinth']!).x)} × ${mm(sz(b['plinth']!).z)}` },
    { id: 'band.y', label: 'Anillo luminoso: cara inferior / superior', valueMm: mm(b['band']!.min.y), from: `Box3(band).y: ${mm(b['band']!.min.y)}–${mm(b['band']!.max.y)}`, declaredMm: (D.band - 0.025) * 1000 },
    { id: 'band.size', label: 'Anillo luminoso (ancho × fondo exteriores)', valueMm: mm(sz(b['band']!).x), from: `Box3(band): ${mm(sz(b['band']!).x)} × ${mm(sz(b['band']!).z)}` },
    { id: 'screen.c', label: 'Centro de la pantalla frontal', valueMm: mm(ctr(b['frontScreen']!).y), from: 'centro de Box3(frontScreen).y', declaredMm: D.screenCentre * 1000 },
    { id: 'screen.size', label: 'Pantalla frontal visible (ancho × alto)', valueMm: mm(sz(b['frontScreen']!).x), from: `Box3(frontScreen): ${mm(sz(b['frontScreen']!).x)} × ${mm(sz(b['frontScreen']!).y)}` },
    { id: 'bezel.size', label: 'Marco de la pantalla (ancho × alto × espesor)', valueMm: mm(sz(b['bezel']!).x), from: `Box3(bezel): ${mm(sz(b['bezel']!).x)} × ${mm(sz(b['bezel']!).y)} × ${mm(sz(b['bezel']!).z)}` },
    { id: 'grip.c', label: 'Centro del asidero «Pedir ayuda»', valueMm: mm(ctr(b['helpGrip']!).y), from: 'centro de Box3(helpGrip).y', declaredMm: D.helpGrip * 1000 },
    { id: 'grip.size', label: 'Asidero (ancho × alto × fondo)', valueMm: mm(sz(b['helpGrip']!).x), from: `Box3(helpGrip): ${mm(sz(b['helpGrip']!).x)} × ${mm(sz(b['helpGrip']!).y)} × ${mm(sz(b['helpGrip']!).z)}` },
    { id: 'label.c', label: 'Centro del rótulo impreso', valueMm: mm(ctr(b['helpLabel']!).y), from: 'centro de Box3(helpLabel).y' },
    { id: 'label.size', label: 'Rótulo (ancho × alto)', valueMm: mm(sz(b['helpLabel']!).x), from: `Box3(helpLabel): ${mm(sz(b['helpLabel']!).x)} × ${mm(sz(b['helpLabel']!).y)}` },
    { id: 'rear.c', label: 'Centro de la pantalla trasera', valueMm: mm(ctr(b['rearDisplay']!).y), from: 'centro de Box3(rearDisplay).y', declaredMm: D.rearScreenCentre * 1000 },
    { id: 'rear.size', label: 'Pantalla trasera (ancho × alto)', valueMm: mm(sz(b['rearDisplay']!).x), from: `Box3(rearDisplay): ${mm(sz(b['rearDisplay']!).x)} × ${mm(sz(b['rearDisplay']!).y)}` },
    { id: 'pole.len', label: 'Mástil: longitud', valueMm: mm(sz(b['pole']!).y), from: `Box3(pole).y: ${mm(b['pole']!.min.y)}–${mm(b['pole']!.max.y)}`, declaredMm: (D.pennantTop - D.bodyTop) * 1000 },
    { id: 'pole.d', label: 'Mástil: diámetro inferior / superior', valueMm: mm(2 * rBottom), from: `CylinderGeometry radiusBottom ${rBottom}, radiusTop ${(pole.geometry as THREE.CylinderGeometry).parameters.radiusTop}` },
    { id: 'pole.axis', label: 'Mástil: eje (x, z) respecto al centro de la huella', valueMm: mm(axis.x), from: `centro de Box3(pole): x ${mm(axis.x)}, z ${mm(axis.z)}` },
    { id: 'flag.size', label: 'Banderín (ancho × alto)', valueMm: mm(sz(b['flagFront']!).x), from: `Box3(flagFront): ${mm(sz(b['flagFront']!).x)} × ${mm(sz(b['flagFront']!).y)}` },
    { id: 'arc.r', label: 'Arco de llegada: radio interior / exterior', valueMm: mm(arcGeo.parameters.innerRadius), from: `RingGeometry ${arcGeo.parameters.innerRadius}–${arcGeo.parameters.outerRadius} m, sector ${Math.round((arcGeo.parameters.thetaLength * 180) / Math.PI)}°` },
    { id: 'arc.y', label: 'Arco de llegada: altura sobre el suelo', valueMm: mm(ctr(b['arrivalArc']!).y), from: 'centro de Box3(arrivalArc).y' },
    { id: 'arc.z', label: 'Arco de llegada: extensión en z (negativo = detrás)', valueMm: mm(b['arrivalArc']!.min.z), from: `Box3(arrivalArc).z: ${mm(b['arrivalArc']!.min.z)} … ${mm(b['arrivalArc']!.max.z)}`, note: 'OBS-2: queda detrás del robot.' },
    { id: 'gap.mast', label: 'Hueco entre la base del mástil y la carcasa (raycast)', valueMm: mm(Math.min(...gaps)), from: `rayos verticales desde la base del mástil (17 puntos): mín. ${mm(Math.min(...gaps))}, máx. ${mm(Math.max(...gaps))}`, note: 'OBS-1: el mástil no toca la carcasa.' },
    { id: 'nav.r', label: 'Huella de navegación (radio, colisión simulada)', valueMm: DEFAULT_NAV_PARAMS.footprintRadius * 1000, from: 'DEFAULT_NAV_PARAMS.footprintRadius (src/sim/nav/grid.ts)' },
    { id: 'nav.clear', label: 'Holgura de navegación', valueMm: DEFAULT_NAV_PARAMS.clearance * 1000, from: 'DEFAULT_NAV_PARAMS.clearance (src/sim/nav/grid.ts)' },
  ];
  // radial check of the real meshes against the navigation footprint (the floor arc is decorative and excluded)
  let rMax = 0; group.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || m.name === 'arrivalArc') return; const p = m.geometry.attributes['position']!; const v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); rMax = Math.max(rMax, Math.hypot(v.x, v.z)); } });
  dims.push({ id: 'r.max', label: 'Radio máximo de la geometría en planta (sin arco)', valueMm: mm(rMax), from: 'máx. √(x² + z²) de todos los vértices salvo arrivalArc', note: `${rMax <= DEFAULT_NAV_PARAMS.footprintRadius ? 'Dentro' : 'Fuera'} de la huella de navegación de 275 mm.` });
  return { dims, box, group };
}
