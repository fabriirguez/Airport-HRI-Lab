// B1 · Extracts the exact geometry of the four robot models from their original builders (Node, no DOM) and the visual
// state table of Compañero by calling its real setState(). Writes docs/technical/robot/data/*.json.
// Usage: node --no-warnings tools/docs/robot/extract.ts
import { mkdirSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { MISSION_LOOKS, type ConceptState, type LookDetail } from '../../../src/scene/robot/concepts/common.ts';
import { abs, lineOf } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';
import { buildModel, modelInfo, MODEL_IDS, type ModelId } from './models.ts';

export const OUT_DIR = 'docs/technical/robot/data';
const mm = (v: number) => Math.round(v * 1e4) / 10; // meters → millimetres, 0.1 mm resolution in the JSON
const r6 = (v: number) => Math.round(v * 1e6) / 1e6;

/** State variants documented for Compañero: every MISSION_LOOKS state plus the C09 oral variant and the confirm step. */
export const STATE_VARIANTS: Array<{ id: string; state: ConceptState; choices?: string[]; detail?: LookDetail; label: string }> = [
  { id: 'idle', state: 'idle', label: 'Idle (screen with «Pedir ayuda» ("Ask for help"))' },
  { id: 'idle-oral', state: 'idle', detail: { oral: true }, label: 'Idle · C09 oral request' },
  { id: 'help', state: 'help', choices: ['Mostrador A', 'Mostrador B'], label: 'Ask for help · choose destination' },
  { id: 'help-confirm', state: 'help', choices: ['Mostrador A', 'Mostrador B'], detail: { confirming: 'A' }, label: 'Ask for help · confirm destination' },
  ...MISSION_LOOKS.filter((s) => s !== 'idle' && s !== 'help').map((s) => ({ id: s, state: s, label: s })),
];

function serialiseParams(p: Record<string, unknown> | undefined): Record<string, unknown> {
  if (!p) return {};
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(p)) {
    if (typeof v === 'number') out[k] = r6(v);
    else if (typeof v === 'string' || typeof v === 'boolean') out[k] = v;
    else if (v && typeof v === 'object' && 'getPoints' in (v as object)) { const pts = (v as THREE.Shape).getPoints(); out[k] = { shape: true, points: pts.length }; }
    else if (Array.isArray(v)) out[k] = v.map((x) => (x && typeof x === 'object' && 'getPoints' in x ? { shape: true, points: (x as THREE.Shape).getPoints().length, holes: (x as THREE.Shape).holes?.length ?? 0 } : x));
    else if (v && typeof v === 'object') out[k] = serialiseParams(v as Record<string, unknown>);
  }
  return out;
}

function material(m: THREE.Material) {
  const a = m as THREE.MeshStandardMaterial & THREE.MeshBasicMaterial;
  return {
    type: m.type, color: a.color ? `#${a.color.getHexString()}` : null,
    ...(a.roughness !== undefined && m.type === 'MeshStandardMaterial' ? { roughness: a.roughness, metalness: a.metalness, emissive: `#${a.emissive.getHexString()}`, emissiveIntensity: a.emissiveIntensity } : {}),
    ...(m.transparent ? { transparent: true, opacity: m.opacity } : {}),
    ...(m.toneMapped === false ? { toneMapped: false } : {}),
    side: m.side === THREE.DoubleSide ? 'double' : m.side === THREE.BackSide ? 'back' : 'front',
  };
}

export interface MeshRecord {
  name: string; path: string; geometry: string; params: Record<string, unknown>; vertices: number; triangles: number;
  local: { position: number[]; rotation: number[]; scale: number[] };
  bboxWorldMm: { min: number[]; max: number[]; size: number[]; centre: number[] };
  material: ReturnType<typeof material>; source: string | null;
}

export function meshRecords(group: THREE.Group, sourceOf: (name: string) => string | null): MeshRecord[] {
  group.traverse((o) => { o.visible = true; });
  group.updateMatrixWorld(true);
  const out: MeshRecord[] = [];
  group.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    const path: string[] = []; for (let p: THREE.Object3D | null = m; p && p !== group; p = p.parent) path.unshift(p.name || '(unnamed)');
    const b = new THREE.Box3().setFromObject(m), size = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
    const geo = m.geometry, tris = (geo.index ? geo.index.count : geo.attributes['position']!.count) / 3;
    out.push({
      name: m.name, path: path.join(' / '), geometry: geo.type, params: serialiseParams((geo as unknown as { parameters?: Record<string, unknown> }).parameters),
      vertices: geo.attributes['position']!.count, triangles: tris,
      local: { position: m.position.toArray().map(r6), rotation: [m.rotation.x, m.rotation.y, m.rotation.z].map(r6), scale: m.scale.toArray().map(r6) },
      bboxWorldMm: { min: b.min.toArray().map(mm), max: b.max.toArray().map(mm), size: size.toArray().map(mm), centre: c.toArray().map(mm) },
      material: material(m.material as THREE.Material), source: sourceOf(m.name),
    });
  });
  return out;
}

const NEEDLES: Partial<Record<ModelId, { file: string; label: string; needle: (n: string) => string }>> = {
  companero: { file: 'src/scene/robot/concepts/conceptB.ts', label: 'src/scene/robot/concepts/conceptB.ts', needle: (n) => (['bezel', 'frontScreen', 'flagBack', 'flagFront'].includes(n) ? `.name = '${n}'` : `add('${n}'`) },
  faro: { file: 'src/scene/robot/concepts/conceptA.ts', label: 'src/scene/robot/concepts/conceptA.ts', needle: (n) => `'${n}'` },
  provisional: { file: 'tools/docs/.cache/8a91a40/src/scene/robot/buildRobot.ts', label: 'src/scene/robot/buildRobot.ts@8a91a40', needle: (n) => `const ${n} = new THREE.Mesh` },
  proto: { file: 'tools/robot-proto/robot-geometry.mjs', label: 'tools/robot-proto/robot-geometry.mjs', needle: (n) => `name = '${n}'` },
};

export async function extractModel(id: ModelId) {
  const { group } = await buildModel(id);
  const nd = NEEDLES[id]!;
  const meshes = meshRecords(group, (n) => { const l = n ? lineOf(nd.file, nd.needle(n)) : null; return l ? `${nd.label}:${l}` : null; });
  const all = new THREE.Box3().setFromObject(group);
  const withoutState = new THREE.Box3(); group.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.name !== 'arrivalArc') withoutState.expandByObject(o); });
  const tri = meshes.reduce((s, m) => s + m.triangles, 0);
  return {
    schema: 'airport-hri-lab/robot-geometry@1', model: modelInfo(id), units: 'mm (bbox) · m (local transforms, three.js)', axes: 'three.js: +Y up, +Z forward, pivot on the floor at the footprint center',
    meshCount: meshes.length, triangles: tri,
    envelopeMm: { all: { min: all.min.toArray().map(mm), max: all.max.toArray().map(mm) }, ...(id === 'companero' ? { withoutArrivalArc: { min: withoutState.min.toArray().map(mm), max: withoutState.max.toArray().map(mm) } } : {}) },
    meshes,
  };
}

/** Compañero visual states read from the REAL materials after the real setState(). Screen texts come from userData. */
export async function extractStates() {
  const { group, robot } = await buildModel('companero');
  const named = (n: string) => group.getObjectByName(n) as THREE.Mesh;
  const light = (n: string) => { const m = named(n).material as THREE.MeshStandardMaterial; return { color: `#${m.color.getHexString()}`, emissive: `#${m.emissive.getHexString()}`, intensity: m.emissiveIntensity }; };
  return STATE_VARIANTS.map((v) => {
    robot!.setState(v.state, 'A', v.choices, v.detail);
    const flag = group.getObjectByName('flag')!, arc = named('arrivalArc');
    return {
      id: v.id, state: v.state, label: v.label, args: { destination: 'A', choices: v.choices ?? null, detail: v.detail ?? null },
      band: light('band'), helpGrip: light('helpGrip'),
      arrivalArc: { visible: arc.visible, ...light('arrivalArc') },
      flag: { visible: flag.visible, letter: group.userData['flag'] ?? null, emissive: light('flagFront').emissive },
      helpLabel: group.userData['helpLabelText'],
      frontScreen: named('frontScreen').userData['screen'], rearScreen: named('rearDisplay').userData['screen'],
    };
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  mkdirSync(abs(OUT_DIR), { recursive: true });
  const cmd = 'node --no-warnings tools/docs/robot/extract.ts';
  for (const id of MODEL_IDS) {
    const data = await extractModel(id);
    const out = `${OUT_DIR}/${id}.geometry.json`;
    writeFileSync(abs(out), JSON.stringify(data, null, 2) + '\n');
    record(out, { format: 'json', reproducibility: 'geometric', command: cmd, units: 'mm', axes: data.axes, variant: id,
      sources: id === 'provisional' ? [{ path: 'src/scene/robot/buildRobot.ts', ref: '8a91a40' }, { path: 'src/data/robot/robot-params.json', ref: '8a91a40' }, 'tools/docs/robot/extract.ts'] : [...modelInfo(id).files, 'tools/docs/robot/extract.ts'] });
    console.log(`${id}: ${data.meshCount} meshes, ${data.triangles} triangles, envelope ${JSON.stringify(data.envelopeMm.all)}`);
  }
  const states = await extractStates();
  const sOut = `${OUT_DIR}/companero.states.json`;
  writeFileSync(abs(sOut), JSON.stringify({ schema: 'airport-hri-lab/robot-states@1', source: 'src/scene/robot/concepts/conceptB.ts setState()', mapping: 'src/apps/shared/robotLook.ts robotLookFor()', states }, null, 2) + '\n');
  record(sOut, { format: 'json', reproducibility: 'geometric', command: cmd, sources: ['src/scene/robot/concepts/conceptB.ts', 'src/scene/robot/concepts/common.ts', 'tools/docs/robot/extract.ts'] });
  console.log(`states: ${states.length} variants`);
}
