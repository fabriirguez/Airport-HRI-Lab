// Enhanced G.1: GLB loading with integrity check, reference counting and disposal (Master Plan v1.0 §5.7, EG-8).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { AssetRegistry, sceneStats } from '../../../src/scene/enhanced/assets.ts';
import { parseAssetManifest } from '../../../src/scene/enhanced/manifest.ts';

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
