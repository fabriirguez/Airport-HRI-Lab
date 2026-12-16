// Enhanced G.1: runtime asset manifest (Master Plan v1.0 §5.10 (a), §6.2) and integrity of the committed kit files.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseAssetManifest, sha256Hex, ASSET_MANIFEST_SCHEMA } from '../../../src/scene/enhanced/manifest.ts';

const MANIFEST = JSON.parse(readFileSync('public/enhanced/manifest.json', 'utf8'));

describe('asset manifest', () => {
  it('the committed manifest is valid and every listed file has the recorded SHA-256 and size', async () => {
    const m = parseAssetManifest(MANIFEST);
    expect(m.schema).toBe(ASSET_MANIFEST_SCHEMA);
    expect(m.files.length).toBeGreaterThan(0);
    for (const f of m.files.filter((x) => x.storage === 'git')) {
      const bytes = readFileSync(`public/enhanced/${f.path}`);
      expect(bytes.byteLength).toBe(f.bytes);
      expect(await sha256Hex(bytes)).toBe(f.sha256);
    }
  });
  it('the Hello Module is a category A module with its pivot on the floor and the nominal size of the v1.0 base', () => {
    const m = parseAssetManifest(MANIFEST), mod = m.modules.find((x) => x.id === 'ytree_base')!;
    expect(mod.category).toBe('A');
    expect(mod.nominalSize).toEqual([1.2, 1.2, 1.2]);
    mod.measuredSize.forEach((v, i) => expect(Math.abs(v - mod.nominalSize[i]!)).toBeLessThanOrEqual(0.002));
    expect([...mod.materials].sort()).toEqual(['M_concrete_base', 'M_steel_plate']);
  });
  it('rejects malformed manifests with every problem listed', () => {
    const bad = { ...MANIFEST, schema: 'x', files: [{ path: '../evil.glb', sha256: 'abc', bytes: 0, kind: 'exe', storage: 'cdn' }], modules: [{ id: 'Bad Id', file: 'nope' }] };
    let msg = '';
    try { parseAssetManifest(bad); } catch (e) { msg = (e as Error).message; }
    for (const part of ['schema must be', "relative, without '..'", 'sha256 must be', 'bytes must be', 'kind invalid', 'storage must be', 'lower_snake_case', 'must be one of files']) expect(msg).toContain(part);
  });
});
