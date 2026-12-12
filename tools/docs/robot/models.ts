// The four robot models of the project, built with their ORIGINAL code (no re-modelling):
//  - companero   : src/scene/robot/concepts/conceptB.ts at the tagged final version (the robot of the simulator)
//  - faro        : src/scene/robot/concepts/conceptA.ts (concept A, kept as a design record, D-024)
//  - provisional : src/scene/robot/buildRobot.ts + src/data/robot/robot-params.json at commit 8a91a40 (academic cases),
//                  extracted with `git archive` into tools/docs/.cache (ignored) and imported unchanged
//  - proto       : tools/robot-proto/robot-geometry.mjs + robot-params.json (phase 0 archetype)
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildConceptB, B_DIMENSIONS, B_PALETTE } from '../../../src/scene/robot/concepts/conceptB.ts';
import { buildConceptA } from '../../../src/scene/robot/concepts/conceptA.ts';
import type { ConceptRobot } from '../../../src/scene/robot/concepts/common.ts';
import { abs, git, REPO } from '../lib/env.ts';

export type ModelId = 'companero' | 'faro' | 'provisional' | 'proto';
export interface ModelInfo { id: ModelId; name: string; commit: string; date: string; files: string[]; decisions: string[]; role: string }

const CACHE_8A = 'tools/docs/.cache/8a91a40';
export const PROVISIONAL_COMMIT = '8a91a40def0114b2bee161f91eb298f43446c9c2';
/** Creation order of the meshes in buildRobot.ts@8a91a40 (variable identifier, geometry type). */
export const PROVISIONAL_PARTS: Array<[string, string]> = [['base', 'CylinderGeometry'], ['bumper', 'TorusGeometry'], ['bodyMesh', 'CylinderGeometry'], ['bezel', 'BoxGeometry'], ['screen', 'PlaneGeometry'], ['neck', 'CylinderGeometry'], ['head', 'SphereGeometry'], ['face', 'SphereGeometry'], ['statusRing', 'TorusGeometry']];

function ensureProvisionalSource(): string {
  const dir = abs(CACHE_8A);
  if (!existsSync(`${dir}/src/scene/robot/buildRobot.ts`)) {
    mkdirSync(dir, { recursive: true });
    const tar = execFileSync('git', ['archive', PROVISIONAL_COMMIT, 'src/scene/robot/buildRobot.ts', 'src/data/robot/robot-params.json'], { cwd: REPO });
    execFileSync('tar', ['-x', '-C', dir], { input: tar });
  }
  return dir;
}

export async function buildModel(id: ModelId): Promise<{ group: THREE.Group; robot?: ConceptRobot }> {
  if (id === 'companero') { const r = buildConceptB(); return { group: r.group, robot: r }; }
  if (id === 'faro') { const r = buildConceptA(); return { group: r.group, robot: r }; }
  if (id === 'provisional') {
    const dir = ensureProvisionalSource();
    const { buildRobot } = await import(`${dir}/src/scene/robot/buildRobot.ts`) as { buildRobot: (p: unknown) => { group: THREE.Group } };
    const params = JSON.parse(readFileSync(`${dir}/src/data/robot/robot-params.json`, 'utf8'));
    const group = buildRobot(params).group;
    // the 8a91a40 builder names only `screen`: the other meshes take the identifier of their variable in that code,
    // checked against the expected creation order and geometry type (no invented names)
    const meshes: THREE.Mesh[] = []; group.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
    if (meshes.length !== PROVISIONAL_PARTS.length) throw new Error(`provisional robot: ${meshes.length} meshes, expected ${PROVISIONAL_PARTS.length}`);
    meshes.forEach((m, i) => { const [name, type] = PROVISIONAL_PARTS[i]!; if (m.geometry.type !== type) throw new Error(`provisional robot: mesh ${i} is ${m.geometry.type}, expected ${type}`); if (!m.name) m.name = name; });
    return { group };
  }
  const { buildRobot } = await import(abs('tools/robot-proto/robot-geometry.mjs')) as { buildRobot: (p: unknown) => THREE.Group };
  return { group: buildRobot(JSON.parse(readFileSync(abs('tools/robot-proto/robot-params.json'), 'utf8'))) };
}

const commitDate = (c: string) => git('show', '-s', '--format=%cs', c);
export function modelInfo(id: ModelId): ModelInfo {
  switch (id) {
    case 'companero': return { id, name: 'Concepto B «Compañero» (versión definitiva)', commit: '7976663', date: commitDate('7976663'), files: ['src/scene/robot/concepts/conceptB.ts', 'src/scene/robot/concepts/common.ts'], decisions: ['D-024', 'D-025', 'D-032', 'D-033', 'D-034'], role: 'Robot del simulador final' };
    case 'faro': return { id, name: 'Concepto A «Faro»', commit: '7976663', date: commitDate('ee31169'), files: ['src/scene/robot/concepts/conceptA.ts'], decisions: ['D-024'], role: 'Propuesta de diseño no elegida (registro)' };
    case 'provisional': return { id, name: 'Robot provisional (arquetipo)', commit: '8a91a40', date: commitDate(PROVISIONAL_COMMIT), files: ['src/scene/robot/buildRobot.ts @ 8a91a40', 'src/data/robot/robot-params.json @ 8a91a40'], decisions: ['D-005', 'D-011', 'D-018'], role: 'Robot de la referencia académica (casos C01–C10 de la memoria)' };
    case 'proto': return { id, name: 'Prototipo de la fase 0 (arquetipo paramétrico)', commit: '831048e', date: commitDate('831048e'), files: ['tools/robot-proto/robot-geometry.mjs', 'tools/robot-proto/robot-params.json'], decisions: ['D-005', 'D-011'], role: 'Estudio inicial de forma; exportado a GLB en Node' };
  }
}
export const MODEL_IDS: ModelId[] = ['proto', 'provisional', 'faro', 'companero'];
export { B_DIMENSIONS, B_PALETTE };
