// Enhanced G.1: GLB loading with integrity check, reference counting and disposal (Master Plan v1.0 §5.7, EG-8).
import { describe, it, expect, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { AssetRegistry, sceneStats, disposeScene } from '../../../src/scene/enhanced/assets.ts';
import { parseAssetManifest, sha256Hex, type AssetManifest } from '../../../src/scene/enhanced/manifest.ts';

const manifest = parseAssetManifest(JSON.parse(readFileSync('public/enhanced/manifest.json', 'utf8')));
const diskFetch = (tamper = false) => {
  let calls = 0;
  const f = async (url: string) => {
    calls++;
    const bytes = new Uint8Array(readFileSync(`public/enhanced/${url.replace(/^.*\/enhanced\//, '')}`));
    if (tamper) bytes[bytes.length - 1] = bytes[bytes.length - 1]! ^ 0xff;
    return { ok: true, status: 200, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer };
  };
  return { f, calls: () => calls };
};

describe('asset registry', () => {
  it('loads the Hello Module once, verified, with metric geometry on the floor', async () => {
    const d = diskFetch(), reg = new AssetRegistry('/enhanced/', d.f);
    const a = await reg.acquire(manifest, 'ytree_base'), b = await reg.acquire(manifest, 'ytree_base');
    expect(d.calls()).toBe(1);
    expect(a.loaded).toBe(b.loaded);
    expect(a.loaded.actualSha256).toBe(a.loaded.expectedSha256);
    const box = new THREE.Box3().setFromObject(a.loaded.scene), size = box.getSize(new THREE.Vector3());
    expect(Math.abs(box.min.y)).toBeLessThan(1e-3);
    expect(size.x).toBeCloseTo(1.2, 2); expect(size.y).toBeCloseTo(1.2, 2); expect(size.z).toBeCloseTo(1.2, 2);
    expect(sceneStats(a.loaded.scene).materials).toBe(2);
    a.release(); b.release();
  });
  it('disposes every geometry and material on the LAST release only', async () => {
    const reg = new AssetRegistry('/enhanced/', diskFetch().f);
    const a = await reg.acquire(manifest, 'ytree_base'), b = await reg.acquire(manifest, 'ytree_base');
    let disposed = 0;
    a.loaded.scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.geometry.addEventListener('dispose', () => disposed++); (m.material as THREE.Material).addEventListener('dispose', () => disposed++); });
    const parts = (() => { const s = sceneStats(a.loaded.scene); return s.materials + new Set((() => { const g: THREE.BufferGeometry[] = []; a.loaded.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) g.push((o as THREE.Mesh).geometry); }); return g; })()).size; })();
    a.release(); a.release(); // a second release of the same handle is ignored
    await Promise.resolve();
    expect(disposed).toBe(0); expect(reg.held()).toEqual({ ytree_base: 1 });
    b.release(); await new Promise((r) => setTimeout(r, 0));
    expect(disposed).toBe(parts); expect(reg.held()).toEqual({});
  });
  it('refuses a file whose SHA-256 differs from the manifest, without parsing it', async () => {
    const reg = new AssetRegistry('/enhanced/', diskFetch(true).f);
    await expect(reg.acquire(manifest, 'ytree_base')).rejects.toThrow(/differs from the manifest/);
    expect(reg.held()).toEqual({});
  });
});

// ---- robustness of the registry (G.1 closure, review of PR #26): identity id + SHA-256, stale handles, disposal

/** Minimal valid GLB (one triangle of the given size): two of them are two VERSIONS of the same module. */
function tinyGlb(size: number): Uint8Array {
  const bin = new Uint8Array(new Float32Array([0, 0, 0, size, 0, 0, 0, size, 0]).buffer);
  const json = JSON.stringify({ asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: 'ytree_base' }], meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }], accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: 'VEC3', min: [0, 0, 0], max: [size, size, 0] }], bufferViews: [{ buffer: 0, byteLength: bin.byteLength }], buffers: [{ byteLength: bin.byteLength }] });
  const j = new TextEncoder().encode(json + ' '.repeat((4 - (json.length % 4)) % 4));
  const out = new Uint8Array(12 + 8 + j.length + 8 + bin.length), dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546c67, true); dv.setUint32(4, 2, true); dv.setUint32(8, out.length, true);
  dv.setUint32(12, j.length, true); dv.setUint32(16, 0x4e4f534a, true); out.set(j, 20);
  dv.setUint32(20 + j.length, bin.length, true); dv.setUint32(24 + j.length, 0x004e4942, true); out.set(bin, 28 + j.length);
  return out;
}
async function versions() {
  const files: Record<string, Uint8Array> = { 'models/a.glb': tinyGlb(1), 'models/b.glb': tinyGlb(2) };
  const manifestFor = async (path: string): Promise<AssetManifest> => ({
    schema: 'airport-hri-lab/enhanced-assets@1', kitVersion: 'test', license: 'test', generator: {},
    files: [{ path, sha256: await sha256Hex(files[path]!), bytes: files[path]!.byteLength, kind: 'glb', storage: 'git' }],
    modules: [{ id: 'ytree_base', file: path, title: 't', category: 'A', pivot: 'p', nominalSize: [1, 1, 1], measuredSize: [1, 1, 1], triangles: 1, materials: [], source: { blend: 'b', script: 's' }, placement: { planType: 'column', anchor: 'c' }, provenance: 'test' }],
  });
  let calls = 0;
  const f = async (url: string) => { calls++; const b = files[url.replace(/^.*\/enhanced\//, '')]!; return { ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer }; };
  return { A: await manifestFor('models/a.glb'), B: await manifestFor('models/b.glb'), f, calls: () => calls };
}
const disposals = (root: THREE.Object3D) => { let n = 0; root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.addEventListener('dispose', () => n++); }); return () => n; };

describe('asset registry robustness', () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  it('never reuses a different version silently: identity is module id + SHA-256', async () => {
    const v = await versions(), reg = new AssetRegistry('/enhanced/', v.f);
    const a = await reg.acquire(v.A, 'ytree_base'), b = await reg.acquire(v.B, 'ytree_base');
    expect(v.calls()).toBe(2);
    expect(b.loaded).not.toBe(a.loaded);
    expect(b.loaded.actualSha256).not.toBe(a.loaded.actualSha256);
    expect(Object.keys(reg.heldVersions()).sort()).toEqual([`ytree_base@${a.loaded.actualSha256}`, `ytree_base@${b.loaded.actualSha256}`].sort());
    expect(reg.held()).toEqual({ ytree_base: 2 });
    const a2 = await reg.acquire(v.A, 'ytree_base'); // same id AND same hash: reused
    expect(a2.loaded).toBe(a.loaded); expect(v.calls()).toBe(2);
    a.release(); a2.release(); b.release();
    expect(reg.held()).toEqual({});
  });
  it('a handle from before dispose() cannot release the entry loaded afterwards', async () => {
    const v = await versions(), reg = new AssetRegistry('/enhanced/', v.f);
    const old = await reg.acquire(v.A, 'ytree_base');
    reg.dispose();
    const fresh = await reg.acquire(v.A, 'ytree_base');
    expect(fresh.loaded).not.toBe(old.loaded); expect(v.calls()).toBe(2);
    const freshDisposed = disposals(fresh.loaded.scene);
    old.release(); old.release(); await new Promise((r) => setTimeout(r, 0));
    expect(reg.held()).toEqual({ ytree_base: 1 }); expect(freshDisposed()).toBe(0);
    fresh.release(); await new Promise((r) => setTimeout(r, 0));
    expect(reg.held()).toEqual({}); expect(freshDisposed()).toBe(1);
  });
  it('dispose() during a load in flight: the acquire fails and nothing stays held', async () => {
    const v = await versions(), reg = new AssetRegistry('/enhanced/', v.f);
    const pending = reg.acquire(v.A, 'ytree_base');
    reg.dispose();
    await expect(pending).rejects.toThrow(/disposed while ytree_base was loading/);
    expect(reg.held()).toEqual({});
  });
  it('disposeScene releases shared and compressed textures once and closes each ImageBitmap once', () => {
    let closed = 0;
    class FakeBitmap { width = 4; height = 4; close() { closed++; } }
    vi.stubGlobal('ImageBitmap', FakeBitmap);
    const t1 = new THREE.Texture(new FakeBitmap() as unknown as ImageBitmap), t2 = t1.clone(); // t2 shares t1's source
    const ct = new THREE.CompressedTexture([{ data: new Uint8Array(16), width: 4, height: 4 }] as unknown as ImageData[], 4, 4);
    const count = new Map<THREE.Texture, number>();
    for (const t of [t1, t2, ct]) t.addEventListener('dispose', () => count.set(t, (count.get(t) ?? 0) + 1));
    const g = new THREE.BoxGeometry();
    const root = new THREE.Group();
    root.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t1 })));
    root.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t1, emissiveMap: t2, normalMap: ct })));
    const r = disposeScene(root);
    expect(r).toEqual({ geometries: 1, materials: 2, textures: 3, bitmapsClosed: 1 });
    expect([count.get(t1), count.get(t2), count.get(ct)]).toEqual([1, 1, 1]);
    expect(closed).toBe(1);
  });
});
