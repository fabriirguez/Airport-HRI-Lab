// B6 · GLB validation (the report omits `info` when the issue list is truncated at maxIssues): (1) glTF 2.0 conformance with the Khronos validator; (2) geometric equivalence: per-node world
// bounding boxes read from the GLB's own vertex data, compared with the boxes of the source meshes (robot/data/*.json).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as THREE from 'three';
import { abs } from '../lib/env.ts';

const require = createRequire(abs('tools/docs/package.json'));
const validator = require('gltf-validator') as { validateBytes(data: Uint8Array, opts?: Record<string, unknown>): Promise<{ issues: { numErrors: number; numWarnings: number; numInfos: number; truncated?: boolean; messages: Array<{ code: string; message: string; severity: number; pointer?: string }> }; info?: Record<string, unknown>; validatorVersion: string }> };

export async function validateGlb(path: string) {
  const bytes = new Uint8Array(readFileSync(abs(path)));
  const r = await validator.validateBytes(bytes, { maxIssues: 50 });
  const sev = ['error', 'warning', 'info', 'hint'];
  const codes: Record<string, number> = {}; for (const m of r.issues.messages) codes[`${sev[m.severity]}:${m.code}`] = (codes[`${sev[m.severity]}:${m.code}`] ?? 0) + 1;
  return { validatorVersion: r.validatorVersion, errors: r.issues.numErrors, warnings: r.issues.numWarnings, infos: r.issues.numInfos, codes, generator: r.info?.['generator'], meshes: r.info?.['meshCount'], totalVertexCount: r.info?.['totalVertexCount'], totalTriangleCount: r.info?.['totalTriangleCount'], truncated: r.issues.truncated === true };
}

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
