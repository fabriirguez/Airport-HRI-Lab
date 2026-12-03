// Static batching for the researcher view (M-7): fewer draw calls with the same geometry, colours and positions.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { batchStatic } from '../../src/scene/staticBatch.ts';

const std = (color: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...extra });
/** A texture with a canvas-like image, as the sign canvases have (no DOM in Node). */
const fakeSignTexture = (w: number, h: number) => { const t = new THREE.Texture(); (t as unknown as { image: unknown }).image = { width: w, height: h }; return t; };
function scene() {
  const root = new THREE.Group(); root.position.set(10, 0, 5); root.rotation.y = 0.3; // non-trivial root transform
  const add = (m: THREE.Mesh, p: [number, number, number], ry = 0) => { m.position.set(...p); m.rotation.y = ry; root.add(m); return m; };
  add(new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1), std('#ff0000')), [0, 1, 0]);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 3, 12), std('#00ff00')), [4, 1.5, 2], 0.7);
  const nested = new THREE.Group(); nested.position.set(-3, 0, 1); nested.scale.setScalar(2); root.add(nested);
  nested.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), std('#0000ff')));
  add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), std('#cccccc', { roughness: 0.9 })), [8, 0.5, 0]); // other params → other batch
  add(new THREE.Mesh(new THREE.BoxGeometry(3, 2, 0.05), std('#bfe0f2', { transparent: true, opacity: 0.3 })), [0, 1, 6]);
  const floorTex = fakeSignTexture(256, 256);
  add(new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshStandardMaterial({ map: floorTex })), [0, 0, 0]); // textured, not a sign → untouched
  const signA = fakeSignTexture(1024, 256), signB = fakeSignTexture(1024, 320);
  const sign = (t: THREE.Texture, p: [number, number, number], ry: number) => { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(3, 0.8), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })), p, ry); m.userData['atlas'] = true; return m; };
  sign(signA, [0, 3, 0], 0); sign(signA, [0, 3, 0], Math.PI); sign(signB, [5, 3, 0], Math.PI / 2);
  return root;
}
const worldBox = (meshes: THREE.Object3D[]) => { const b = new THREE.Box3(); for (const m of meshes) b.expandByObject(m, true); return b; }; // precise: per vertex, not the transformed bounding box
const meshes = (root: THREE.Object3D) => { const out: THREE.Mesh[] = []; root.traverse((o) => { if ((o as THREE.Mesh).isMesh) out.push(o as THREE.Mesh); }); return out; };
const drawCalls = (root: THREE.Object3D) => { let n = 0; root.traverseVisible((o) => { if ((o as THREE.Mesh).isMesh) n++; }); return n; };

describe('static batching (M-7)', () => {
  it('replaces the static meshes by one batch per material setting and one sign atlas', () => {
    const root = scene();
    expect(drawCalls(root)).toBe(9);
    const r = batchStatic(root); root.add(r.group);
    // 3 standard (roughness 0.5) → 1; roughness 0.9 → 1; transparent → 1; 3 sign planes → 1 atlas; the floor is left alone
    expect(r.stats).toMatchObject({ sourceMeshes: 8, batches: 4, atlasSigns: 3, skipped: 1 });
    expect(drawCalls(root)).toBe(5);
  });

  it('keeps geometry, positions and colours', () => {
    const root = scene(); root.updateWorldMatrix(true, true);
    const before = meshes(root).filter((m) => !(m.material as THREE.MeshStandardMaterial).map);
    const box = worldBox(before);
    const tris = before.reduce((n, m) => n + (m.geometry.index ? m.geometry.index.count : m.geometry.getAttribute('position').count) / 3, 0);
    const r = batchStatic(root); root.add(r.group); root.updateWorldMatrix(true, true);
    const batches = r.group.children.filter((c) => !c.name.startsWith('batch:signs')) as THREE.Mesh[];
    expect(batches.reduce((n, m) => n + m.geometry.getAttribute('position').count / 3, 0)).toBe(tris);
    const after = worldBox(batches);
    expect(after.min.distanceTo(box.min)).toBeLessThan(1e-6);
    expect(after.max.distanceTo(box.max)).toBeLessThan(1e-6);
    // the colour of each source mesh is in the vertices; the batch material is white with vertex colours
    const opaque = batches.find((m) => m.geometry.getAttribute('position').count > 100)!;
    const mat = opaque.material as THREE.MeshStandardMaterial;
    expect(mat.vertexColors).toBe(true);
    expect(mat.color.getHexString()).toBe('ffffff');
    const colors = new Set<string>(); const c = opaque.geometry.getAttribute('color');
    for (let i = 0; i < c.count; i++) colors.add(new THREE.Color(c.getX(i), c.getY(i), c.getZ(i)).getHexString());
    expect([...colors].sort()).toEqual(['0000ff', '00ff00', 'ff0000']);
  });

  it('transparent batches do not write depth (they cannot be sorted against each other)', () => {
    const r = batchStatic(scene());
    const t = r.group.children.map((c) => (c as THREE.Mesh).material as THREE.Material).find((m) => m.transparent)!;
    expect(t.opacity).toBeCloseTo(0.3);
    expect(t.depthWrite).toBe(false);
  });

  it('maps every sign into its own non-overlapping rectangle of the atlas', () => {
    const r = batchStatic(scene());
    const atlas = r.group.children.find((c) => c.name.startsWith('batch:signs')) as THREE.Mesh;
    const uv = atlas.geometry.getAttribute('uv');
    const rects: Array<{ u0: number; u1: number; v0: number; v1: number }> = [];
    for (let s = 0; s < uv.count / 6; s++) { // each plane = 2 triangles = 6 non-indexed vertices
      const us = [], vs = [];
      for (let i = 0; i < 6; i++) { us.push(uv.getX(s * 6 + i)); vs.push(uv.getY(s * 6 + i)); }
      rects.push({ u0: Math.min(...us), u1: Math.max(...us), v0: Math.min(...vs), v1: Math.max(...vs) });
    }
    for (const q of rects) { expect(q.u0).toBeGreaterThanOrEqual(0); expect(q.u1).toBeLessThanOrEqual(1); expect(q.v0).toBeGreaterThanOrEqual(0); expect(q.v1).toBeLessThanOrEqual(1); }
    expect(rects[0]).toEqual(rects[1]); // both faces of the same sign share its canvas
    const overlap = (a: typeof rects[0], b: typeof rects[0]) => a.u0 < b.u1 && b.u0 < a.u1 && a.v0 < b.v1 && b.v0 < a.v1;
    expect(overlap(rects[0]!, rects[2]!)).toBe(false);
    expect(r.stats.atlasSize).toEqual([1024, expect.any(Number)]);
  });

  it('dispose restores the original meshes', () => {
    const root = scene(); const r = batchStatic(root); root.add(r.group);
    r.dispose();
    expect(drawCalls(root)).toBe(9);
    expect(r.group.parent).toBeNull();
  });
});
