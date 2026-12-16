// Enhanced G.2 · architectural pilot (Master Plan v1.0 §13): the kit modules keep the geometry sources of v1.0 and are
// placed from the plan; the plan, the grid and the check-in configuration are untouched (GN-3, EG-1, EG-5).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { PLAN } from '../../../src/data/mission.ts';
import { ROOF_BASE, ROOF_AMPLITUDE } from '../../../src/scene/Terminal.tsx';
import { placementsFor, roofY, type PlacementSpec } from '../../../src/scene/enhanced/placement.ts';

const KIT = JSON.parse(readFileSync('assets/enhanced/kit.json', 'utf8'));
const MANIFEST = JSON.parse(readFileSync('public/enhanced/manifest.json', 'utf8'));
const REPORT = JSON.parse(readFileSync('docs/enhanced/g2/pipeline-report.json', 'utf8'));
const mod = (id: string) => KIT.modules.find((m: { id: string }) => m.id === id);
const rect = (id: string) => PLAN.elements.find((e) => e.id === id)!.shape as { x: number; y: number; w: number; h: number };

describe('G.2 pilot · geometry sources', () => {
  it('the roof wave of the kit is the v1.0 roofY of <Terminal> (base, amplitude, period 18, crest at x = 6)', () => {
    expect(KIT.roof.base).toBe(ROOF_BASE);
    expect(KIT.roof.amplitude).toBe(ROOF_AMPLITUDE);
    const src = readFileSync('src/scene/Terminal.tsx', 'utf8');
    expect(src).toContain('const roofY = (x: number) => ROOF_BASE + ROOF_AMPLITUDE * Math.cos((2 * Math.PI * (x - 6)) / 18);');
    expect([KIT.roof.crestAt, KIT.roof.period]).toEqual([6, 18]);
    expect(roofY(KIT.roof, 6)).toBeCloseTo(14.4, 10);
    expect(roofY(KIT.roof, 36)).toBeCloseTo(12.3, 10);
  });
  it('one roof bay is one period of the wave, as deep as the plan, with the v1.0 skylight, rib and light-strip layout', () => {
    const g = mod('roof_bay').geometry;
    expect(g.length).toBe(KIT.roof.period);
    expect(g.depth).toBe(PLAN.height);
    expect((g.planX0 - KIT.roof.crestAt) % KIT.roof.period).toBe(5); // x0 = 29: crest at local x = 13 (plan x = 42)
    expect([g.skylights.firstZ, g.skylights.stepZ, g.skylights.radius]).toEqual([4, 6, 1.25]);
    expect([g.beams.firstZ, g.beams.stepZ]).toEqual([4.5, 9]);
    // lightStrips(plan) of Terminal.tsx: [1.5, centre of the first void band]
    const band = PLAN.elements.find((e) => e.id.startsWith('BAND'))!.shape as { y: number; h: number };
    expect(g.lightStrips.z).toEqual([1.5, band.y + band.h / 2]);
  });
  it('the PY-2 tree keeps the v1.0 trunk, arm reach and gradient colour of its x', () => {
    const g = mod('ytree_upper').geometry, py2 = PLAN.elements.find((e) => e.id === 'PY-2')!.shape as { cx: number };
    expect(g.planX).toBe(py2.cx);
    expect([g.trunkBottom, g.trunkTop, g.trunkRadiusBottom, g.trunkRadiusTop, g.armReach]).toEqual([1.2, 7, 0.38, 0.3, 3.6]);
    const legacy = new THREE.Color('#f2c14e').lerp(new THREE.Color('#e5683c'), py2.cx / PLAN.width);
    expect(`#${legacy.getHexString()}`).toBe(mod('ytree_upper').materials[0].baseColor);
    // the same module serves every tree at the same phase of the wave (PY-2, PY-3, PY-4)
    for (const id of ['PY-3', 'PY-4']) expect(((PLAN.elements.find((e) => e.id === id)!.shape as { cx: number }).cx - py2.cx) % KIT.roof.period).toBe(0);
  });
  it('each facade module spans its glass element of the plan; primary mullions on the 9 m grid (P-6)', () => {
    for (const [id, el] of [['facade_s2', 'S-2'], ['facade_s3', 'S-3']] as const) {
      const g = mod(id).geometry, r = rect(el);
      expect([g.planX0, g.length]).toEqual([r.x, r.w]);
      expect(mod(id).referenceEnvelope).toMatchObject({ kind: 'rect', x: [0, r.w], z: [-r.h / 2, r.h / 2] });
    }
  });
});

describe('G.2 pilot · placement from the plan', () => {
  it('two roof bays cover the section x 29–65; the whole hall is covered by bays of the same phase', () => {
    const spec = MANIFEST.modules.find((m: { id: string }) => m.id === 'roof_bay').placement as PlacementSpec;
    expect(placementsFor(PLAN, spec, [29, 65]).map((p) => p.position)).toEqual([[29, 0, 0], [47, 0, 0]]);
    const all = placementsFor(PLAN, spec).map((p) => p.position[0]);
    expect(all[0]).toBeLessThanOrEqual(0); expect(all.at(-1)! + 18).toBeGreaterThanOrEqual(PLAN.width);
    for (const x of all) expect(((x - 29) % 18 + 18) % 18).toBe(0);
  });
  it('facades are anchored at the west end of their glass element, on its centre line', () => {
    for (const el of ['S-2', 'S-3']) {
      const spec = MANIFEST.modules.find((m: { placement: { element?: string } }) => m.placement.element === el).placement as PlacementSpec;
      const r = rect(el);
      expect(placementsFor(PLAN, spec).map((p) => [p.elementId, p.position])).toEqual([[el, [r.x, 0, r.y + r.h / 2]]]);
    }
  });
});

describe('G.2 pilot · pipeline evidence', () => {
  it('every module passed the kit checks by category and the validator with 0 errors and 0 warnings', () => {
    expect(REPORT.modules.map((m: { id: string }) => m.id)).toEqual(KIT.modules.map((m: { id: string }) => m.id));
    for (const m of REPORT.modules) {
      expect(m.failures, m.id).toEqual([]);
      for (const v of ['raw', 'uncompressed', 'final']) expect([m.validator[v].numErrors, m.validator[v].numWarnings], `${m.id} ${v}`).toEqual([0, 0]);
      const f = MANIFEST.files.find((x: { path: string }) => x.path === m.final.path);
      expect(f.sha256, m.id).toBe(m.final.sha256);
    }
    const roof = REPORT.modules.find((m: { id: string }) => m.id === 'roof_bay').checks;
    expect(roof.lowestPoint).toBeGreaterThanOrEqual(2.0);
    expect(roof.roofSurface.maxBelow).toBeLessThanOrEqual(0.02);
    expect(roof.roofSurface.seamGap).toBeLessThanOrEqual(0.005);
  });
});
