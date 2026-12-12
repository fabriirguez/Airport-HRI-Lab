// Reads a geometry GLB exported from the real scene and rebuilds THREE meshes in WORLD coordinates (transform baked),
// with the named ancestry of each mesh (plan element ids, 'roof', 'checkin', 'desks-…', …). Pure Node, no loader deps.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { abs } from '../lib/env.ts';
import type { HlrMesh } from '../lib/hlr.ts';

interface Gltf { scenes: Array<{ nodes: number[] }>; scene?: number; nodes: Array<{ name?: string; mesh?: number; children?: number[]; translation?: number[]; rotation?: number[]; scale?: number[]; matrix?: number[] }>; meshes: Array<{ primitives: Array<{ attributes: Record<string, number>; indices?: number; mode?: number; material?: number }> }>; accessors: Array<{ bufferView: number; byteOffset?: number; count: number; componentType: number; type: string }>; bufferViews: Array<{ byteOffset?: number; byteStride?: number }>; materials?: Array<{ name?: string; pbrMetallicRoughness?: { baseColorFactor?: number[] } }> }
export interface SceneMesh { path: string; top: string; mesh: THREE.Mesh; color: string | null }

export function loadSceneGlb(path: string): SceneMesh[] {
  const b = readFileSync(abs(path));
  const jsonLen = b.readUInt32LE(12); const json = JSON.parse(b.subarray(20, 20 + jsonLen).toString('utf8')) as Gltf;
  const bin = b.subarray(20 + jsonLen + 8);
  const acc = (i: number) => {
    const a = json.accessors[i]!, bv = json.bufferViews[a.bufferView]!, off = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0);
    const comps = a.type === 'VEC3' ? 3 : a.type === 'VEC2' ? 2 : a.type === 'VEC4' ? 4 : 1;
    const size = a.componentType === 5126 || a.componentType === 5125 ? 4 : a.componentType === 5123 ? 2 : 1, stride = bv.byteStride ?? comps * size;
    const out = new (a.componentType === 5126 ? Float32Array : Uint32Array)(a.count * comps);
    for (let k = 0; k < a.count; k++) for (let c = 0; c < comps; c++) {
      const o = off + k * stride + c * size;
      out[k * comps + c] = a.componentType === 5126 ? bin.readFloatLE(o) : a.componentType === 5125 ? bin.readUInt32LE(o) : a.componentType === 5123 ? bin.readUInt16LE(o) : bin.readUInt8(o);
    }
    return out;
  };
  const local = (n: Gltf['nodes'][number]) => { const m = new THREE.Matrix4(); if (n.matrix) m.fromArray(n.matrix); else m.compose(new THREE.Vector3(...(n.translation ?? [0, 0, 0])), new THREE.Quaternion(...(n.rotation ?? [0, 0, 0, 1])), new THREE.Vector3(...(n.scale ?? [1, 1, 1]))); return m; };
  const out: SceneMesh[] = [];
  const walk = (i: number, parent: THREE.Matrix4, names: string[]) => {
    const n = json.nodes[i]!, w = parent.clone().multiply(local(n)), nn = n.name ? [...names, n.name] : names;
    if (n.mesh !== undefined) for (const p of json.meshes[n.mesh]!.primitives) {
      if ((p.mode ?? 4) !== 4) continue; // triangles only
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(acc(p.attributes['POSITION']!) as Float32Array, 3));
      if (p.indices !== undefined) g.setIndex(new THREE.BufferAttribute(acc(p.indices) as Uint32Array, 1));
      g.applyMatrix4(w);
      const mat = p.material !== undefined ? json.materials?.[p.material] : undefined, cf = mat?.pbrMetallicRoughness?.baseColorFactor;
      const color = cf ? `#${new THREE.Color(cf[0], cf[1], cf[2]).getHexString()}` : null;
      const path = nn.filter((x) => x !== 'terminal').join('/') || '(sin nombre)';
      out.push({ path, top: path.split('/')[0]!, mesh: new THREE.Mesh(g), color });
    }
    for (const c of n.children ?? []) walk(c, w, nn);
  };
  for (const r of json.scenes[json.scene ?? 0]!.nodes) walk(r, new THREE.Matrix4(), []);
  return out;
}

/** HLR input from scene meshes, optionally filtered (e.g. without the roof for plan-like views). */
export function hlrInput(meshes: SceneMesh[], keep: (m: SceneMesh) => boolean = () => true, phantom: (m: SceneMesh) => boolean = () => false): HlrMesh[] {
  return meshes.filter(keep).map((m) => ({ name: m.path, mesh: m.mesh, phantom: phantom(m) }));
}
