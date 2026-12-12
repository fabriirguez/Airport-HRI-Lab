// B6 · GLB validation: (1) glTF 2.0 conformance with the Khronos validator; (2) geometric equivalence: per-node world
// bounding boxes read from the GLB's own vertex data, compared with the boxes of the source meshes (robot/data/*.json).
// C8 (Codex review): the validator stops at `maxIssues` and, with the default 50 used until C7, the terminal GLBs filled
// the list with informational UNUSED_OBJECT messages before the buffers were checked. The validation now runs WITHOUT a
// limit and a truncated report is an error, so that no caller (robot or terminal) can accept an incomplete validation.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as THREE from 'three';
import { abs } from '../lib/env.ts';

const require = createRequire(abs('tools/docs/package.json'));
const validator = require('gltf-validator') as { validateBytes(data: Uint8Array, opts?: Record<string, unknown>): Promise<{ issues: { numErrors: number; numWarnings: number; numInfos: number; truncated?: boolean; messages: Array<{ code: string; message: string; severity: number; pointer?: string }> }; info?: Record<string, unknown>; validatorVersion: string }> };

export interface GltfReport { validatorVersion: string; errors: number; warnings: number; infos: number; codes: Record<string, number>; firstErrors: string[]; generator: unknown; meshes: unknown; totalVertexCount: unknown; totalTriangleCount: unknown; truncated: false }
/** Complete validation of a GLB held in memory. `maxIssues: 0` = no limit; a truncated report throws. */
export async function validateGlbBytes(bytes: Uint8Array, maxIssues = 0): Promise<GltfReport> {
  const r = await validator.validateBytes(bytes, { maxIssues });
  if (r.issues.truncated) throw new Error(`glTF validation truncated at ${maxIssues} messages: the report is incomplete and cannot be accepted`);
  const sev = ['error', 'warning', 'info', 'hint'];
  const codes: Record<string, number> = {}; for (const m of r.issues.messages) codes[`${sev[m.severity]}:${m.code}`] = (codes[`${sev[m.severity]}:${m.code}`] ?? 0) + 1;
  return { validatorVersion: r.validatorVersion, errors: r.issues.numErrors, warnings: r.issues.numWarnings, infos: r.issues.numInfos, codes, firstErrors: r.issues.messages.filter((m) => m.severity === 0).slice(0, 5).map((m) => `${m.code} ${m.pointer ?? ''}`), generator: r.info?.['generator'], meshes: r.info?.['meshCount'], totalVertexCount: r.info?.['totalVertexCount'], totalTriangleCount: r.info?.['totalTriangleCount'], truncated: false };
}
export async function validateGlb(path: string): Promise<GltfReport> { return validateGlbBytes(new Uint8Array(readFileSync(abs(path)))); }

interface Gltf { scenes: Array<{ nodes: number[] }>; scene?: number; nodes: Array<{ name?: string; mesh?: number; children?: number[]; translation?: number[]; rotation?: number[]; scale?: number[]; matrix?: number[] }>; meshes: Array<{ primitives: Array<{ attributes: Record<string, number> }> }>; accessors: Array<{ bufferView: number; byteOffset?: number; count: number; componentType: number; type: string }>; bufferViews: Array<{ byteOffset?: number; byteStride?: number }> }

/** Per named mesh node: world AABB computed from the actual vertex positions stored in the GLB (metres, glTF axes). */
export function glbBoxes(path: string): Record<string, { min: number[]; max: number[] }> {
  const b = readFileSync(abs(path));
  const jsonLen = b.readUInt32LE(12); const json = JSON.parse(b.subarray(20, 20 + jsonLen).toString('utf8')) as Gltf;
  const binStart = 20 + jsonLen + 8; const bin = b.subarray(binStart);
  const out: Record<string, { min: number[]; max: number[] }> = {};
  const local = (n: Gltf['nodes'][number]) => { const m = new THREE.Matrix4(); if (n.matrix) m.fromArray(n.matrix); else m.compose(new THREE.Vector3(...(n.translation ?? [0, 0, 0])), new THREE.Quaternion(...(n.rotation ?? [0, 0, 0, 1])), new THREE.Vector3(...(n.scale ?? [1, 1, 1]))); return m; };
  const walk = (i: number, parent: THREE.Matrix4) => {
    const n = json.nodes[i]!, w = parent.clone().multiply(local(n));
    if (n.mesh !== undefined) {
      const box = new THREE.Box3();
      for (const p of json.meshes[n.mesh]!.primitives) {
        const a = json.accessors[p.attributes['POSITION']!]!, bv = json.bufferViews[a.bufferView]!;
        const off = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0), stride = bv.byteStride ?? 12; const v = new THREE.Vector3();
        for (let k = 0; k < a.count; k++) { const o = off + k * stride; v.set(bin.readFloatLE(o), bin.readFloatLE(o + 4), bin.readFloatLE(o + 8)).applyMatrix4(w); box.expandByPoint(v); }
      }
      out[n.name ?? `node${i}`] = { min: box.min.toArray(), max: box.max.toArray() };
    }
    for (const c of n.children ?? []) walk(c, w);
  };
  for (const r of json.scenes[json.scene ?? 0]!.nodes) walk(r, new THREE.Matrix4());
  return out;
}

/** C8 · World AABB of every top-level group below the root node `rootName` (one entry per child of the root that holds
 *  at least one mesh in its subtree), keyed by a STABLE identifier: the node name, or `Node_<glTF index>` for unnamed
 *  nodes, which is the name Blender's glTF importer gives them. Read from the GLB's own vertex data (metres, glTF axes). */
export function glbTopGroups(path: string, rootName = 'terminal'): Record<string, { min: number[]; max: number[]; meshes: number; named: boolean }> {
  const b = readFileSync(abs(path));
  const jsonLen = b.readUInt32LE(12); const json = JSON.parse(b.subarray(20, 20 + jsonLen).toString('utf8')) as Gltf;
  const bin = b.subarray(20 + jsonLen + 8);
  const local = (n: Gltf['nodes'][number]) => { const m = new THREE.Matrix4(); if (n.matrix) m.fromArray(n.matrix); else m.compose(new THREE.Vector3(...(n.translation ?? [0, 0, 0])), new THREE.Quaternion(...(n.rotation ?? [0, 0, 0, 1])), new THREE.Vector3(...(n.scale ?? [1, 1, 1]))); return m; };
  const rootIdx = json.nodes.findIndex((n) => n.name === rootName); if (rootIdx < 0) throw new Error(`${path}: no node «${rootName}»`);
  // world matrix of the root (its ancestors)
  const parentOf = new Map<number, number>(); json.nodes.forEach((n, i) => (n.children ?? []).forEach((c) => parentOf.set(c, i)));
  const chain: number[] = []; for (let i: number | undefined = rootIdx; i !== undefined; i = parentOf.get(i)) chain.unshift(i);
  const rootW = chain.reduce((m, i) => m.multiply(local(json.nodes[i]!)), new THREE.Matrix4());
  const out: Record<string, { min: number[]; max: number[]; meshes: number; named: boolean }> = {};
  for (const top of json.nodes[rootIdx]!.children ?? []) {
    const box = new THREE.Box3(); let meshes = 0;
    const walk = (i: number, parent: THREE.Matrix4) => {
      const n = json.nodes[i]!, w = parent.clone().multiply(local(n));
      if (n.mesh !== undefined) for (const p of json.meshes[n.mesh]!.primitives) {
        meshes++;
        const a = json.accessors[p.attributes['POSITION']!]!, bv = json.bufferViews[a.bufferView]!;
        const off = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0), stride = bv.byteStride ?? 12; const v = new THREE.Vector3();
        for (let k = 0; k < a.count; k++) { const o = off + k * stride; v.set(bin.readFloatLE(o), bin.readFloatLE(o + 4), bin.readFloatLE(o + 8)).applyMatrix4(w); box.expandByPoint(v); }
      }
      for (const c of n.children ?? []) walk(c, w);
    };
    walk(top, rootW);
    const name = json.nodes[top]!.name;
    if (meshes) out[name ?? `Node_${top}`] = { min: box.min.toArray(), max: box.max.toArray(), meshes, named: !!name };
  }
  return out;
}
