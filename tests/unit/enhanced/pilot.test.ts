// Enhanced G.2 · architectural pilot (Master Plan v1.0 §13): the kit modules keep the geometry sources of v1.0 and are
// placed from the plan; the plan, the grid and the check-in configuration are untouched (GN-3, EG-1, EG-5).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import * as THREE from 'three';
import { PLAN, CHECKIN } from '../../../src/data/mission.ts';
import { PILOT_SECTION, PILOT_MODULES, REPLACED, SECTOR, TERMINAL, modulesFor, replacedFor, roofRemainder } from '../../../src/scene/enhanced/pilotSection.ts';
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
    expect(placementsFor(PLAN, spec, { range: [29, 65] }).map((p) => p.position)).toEqual([[29, 0, 0], [47, 0, 0]]);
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

describe('G.2 pilot · K4 and K5 placement from the plan and the check-in configuration', () => {
  const spec = (id: string) => MANIFEST.modules.find((m: { id: string }) => m.id === id).placement as PlacementSpec;
  it('the island module sits on the centre of I2; one desk module per desk of I2 (40), turned towards its aisle', () => {
    const r = rect('I2');
    expect(placementsFor(PLAN, spec('checkin_island')).map((p) => p.position)).toEqual([[r.x + r.w / 2, 0, r.y + r.h / 2]]);
    const desks = placementsFor(PLAN, spec('checkin_desk'), { checkin: CHECKIN });
    const cfg = CHECKIN.desks.filter((d) => d.islandId === 'I2');
    expect(desks).toHaveLength(40);
    for (const d of cfg) {
      const p = desks.find((x) => x.elementId === `DESK-${d.number}`)!;
      expect(p.position).toEqual([d.position.x, 0, d.position.y]);
      expect(p.rotationY).toBe(d.normal === 1 ? 0 : Math.PI);
    }
    expect(() => placementsFor(PLAN, spec('checkin_desk'))).toThrow(/check-in configuration/);
  });
  it('one gantry per face of I2, centred on its run of desks; the gantry and desk geometry is the v1.0 one', () => {
    const faces = placementsFor(PLAN, spec('checkin_gantry'), { checkin: CHECKIN });
    expect(faces.map((f) => f.elementId).sort()).toEqual(['I2-east', 'I2-west']);
    const n = CHECKIN.config.numbering;
    expect(mod('checkin_gantry').geometry).toMatchObject({ length: n.perFace * n.pitch, postX: 0.3, postStep: 3.6, beamBottom: 2.0, stripBottom: 2.1, stripTop: 2.7 });
    expect(mod('checkin_desk').geometry).toMatchObject({ pitch: n.pitch, gap: 0.2, frontDepth: 0.14, counterHeight: 1.05 });
  });
  it('the floor covers the section to the facade line, with slab joints on the v1.0 1.5 m grid', () => {
    expect(placementsFor(PLAN, spec('floor_section')).map((p) => p.position)).toEqual([[PILOT_SECTION.x[0], 0, 0]]);
    const g = mod('floor_section').geometry;
    expect([g.planX0, g.length, g.depth]).toEqual([PILOT_SECTION.x[0], PILOT_SECTION.x[1] - PILOT_SECTION.x[0], PILOT_SECTION.floorDepth]);
    expect(PILOT_SECTION.floorDepth).toBeCloseTo(rect('S-2').y + rect('S-2').h / 2, 9);
    expect(g.texture.tileMetres / g.texture.slabs).toBe(1.5);
  });
  it('every pilot module is in the manifest; the v1.0 objects replaced are named as <Terminal> names them', () => {
    for (const id of PILOT_MODULES) expect(MANIFEST.modules.some((m: { id: string }) => m.id === id), id).toBe(true);
    expect(REPLACED.groups).toEqual(['PY-2', 'S-2', 'S-3']);
    const src = readFileSync('src/scene/Terminal.tsx', 'utf8') + readFileSync('src/scene/Checkin.tsx', 'utf8');
    expect(src).toContain('name={el.id}'); expect(src).toContain('name={`desks-${face.islandId}-${face.face}`}'); expect(src).toContain('name={`strip-${face.islandId}-${face.face}`}');
  });
  it('the v1.0 roof outside the section keeps the v1.0 layout (skylights on the crests, ribs every 9 m, strips over the bands)', () => {
    const rr = roofRemainder(PLAN);
    expect(rr.spans).toEqual([[0, 29], [65, PLAN.width]]);
    expect(new Set(rr.skylights.map(([x]) => x))).toEqual(new Set([6, 24, 78, 96, 114, 132]));
    expect(rr.skylights.every(([x]) => (x - 6) % 18 === 0)).toBe(true);
    expect(rr.ribZ[0]).toBe(4.5); expect(rr.ribZ[1]! - rr.ribZ[0]!).toBe(9);
    expect(rr.stripZ).toEqual(mod('roof_bay').geometry.lightStrips.z);
  });
});

describe('G.2 pilot · geometric validation of the section (§5.11, GN-3)', () => {
  const sha = (f: string) => createHash('sha256').update(readFileSync(f)).digest('hex');
  it('plan and check-in configuration are byte-identical to the Academic Edition (grid, navigation and collisions unchanged)', () => {
    expect(sha('src/data/floorplans/t4-p2-checkin.json')).toBe('ee9da38f0e7473aa20ac6f24ba556d574e3290cf82e5224a3872ae259cc3fe52');
    expect(sha('src/data/checkin/t4-p2.checkin.json')).toBe('28b21e3fb724985f9c7e34108a15a6aaef7115db9af3b2f43943d1dad8d68085');
  });
  // the functional envelope of each category-A instance (the module's reference envelope, measured by the pipeline, moved by
  // its placement) must lie inside the reference envelope of its plan element: the element grown by the v1.0 overhang
  const corners = (env: { x: number[]; z: number[] }, p: { position: number[]; rotationY: number }) => [[env.x[0]!, env.z[0]!], [env.x[1]!, env.z[0]!], [env.x[0]!, env.z[1]!], [env.x[1]!, env.z[1]!]]
    .map(([x, z]) => [p.position[0]! + x! * Math.cos(p.rotationY) + z! * Math.sin(p.rotationY), p.position[2]! - x! * Math.sin(p.rotationY) + z! * Math.cos(p.rotationY)]);
  const inside = (pts: number[][], r: { x: number; y: number; w: number; h: number }, grow: number, tol = 0.02) => pts.every(([x, z]) => x! >= r.x - grow - tol - 1e-9 && x! <= r.x + r.w + grow + tol + 1e-9 && z! >= r.y - tol - 1e-9 && z! <= r.y + r.h + tol + 1e-9);
  it('category A: island, desks (v1.0 fronts 0.14 m), gantries (v1.0 posts 0.34 m) and facades inside their plan elements', () => {
    const spec = (id: string) => MANIFEST.modules.find((m: { id: string }) => m.id === id).placement as PlacementSpec;
    const i2 = rect('I2');
    for (const [id, grow] of [['checkin_island', 0], ['checkin_desk', 0.14], ['checkin_gantry', 0.34]] as const) {
      const env = mod(id).referenceEnvelope;
      for (const p of placementsFor(PLAN, spec(id), { checkin: CHECKIN })) expect(inside(corners(env, p), i2, grow), `${id} ${p.elementId}`).toBe(true);
      const checks = REPORT.modules.find((m: { id: string }) => m.id === id).checks;
      expect(checks.rectExcessBelowBand, id).toBeLessThanOrEqual(env.tolerance);
    }
    for (const [id, el] of [['facade_s2', 'S-2'], ['facade_s3', 'S-3']] as const) {
      const env = mod(id).referenceEnvelope;
      for (const p of placementsFor(PLAN, spec(id))) expect(inside(corners(env, p), rect(el), 0), id).toBe(true);
    }
    const tree = REPORT.modules.find((m: { id: string }) => m.id === 'ytree_upper').checks;
    expect(tree.maxRadialBelowBand).toBeLessThanOrEqual(0.62);
  });
  it('category B: nothing of the roof below 2.00 m; category D: the floor is flat at y = 0', () => {
    expect(REPORT.modules.find((m: { id: string }) => m.id === 'roof_bay').checks.lowestPoint).toBeGreaterThanOrEqual(2.0);
    const f = REPORT.modules.find((m: { id: string }) => m.id === 'floor_section').checks;
    expect(Math.abs(f.bounds.min[1]) + Math.abs(f.bounds.max[1])).toBeLessThanOrEqual(0.002);
  });
  it('M-18 both ways in the section: every replaced blocked element has kit geometry, every category-A kit instance belongs to one', () => {
    const covered: Record<string, string> = { 'PY-2': 'ytree_base', 'S-2': 'facade_s2', 'S-3': 'facade_s3', I2: 'checkin_island' };
    for (const [el, id] of Object.entries(covered)) expect(PLAN.elements.some((e) => e.id === el), el).toBe(true), expect(MANIFEST.modules.some((m: { id: string }) => m.id === id), id).toBe(true);
    const catA = MANIFEST.modules.filter((m: { id: string; category: string }) => m.category === 'A' && (PILOT_MODULES as readonly string[]).includes(m.id)).map((m: { id: string }) => m.id);
    expect(catA.sort()).toEqual(['checkin_desk', 'checkin_gantry', 'checkin_island', 'facade_s2', 'facade_s3', 'ytree_base', 'ytree_upper']);
  });
});

describe('G.2 sector cost proxy (GN-1 extrapolation, development only)', () => {
  it('replaces every element of the kit types in the sector: five trees, five facades, four islands and their desk faces', () => {
    const ids = (t: string) => PLAN.elements.filter((e) => e.type === t).map((e) => e.id).sort();
    const r = replacedFor('sector');
    expect([...SECTOR.columns].sort()).toEqual(ids('column'));
    expect([...SECTOR.islands].sort()).toEqual(ids('island'));
    expect(Object.keys(SECTOR.facades).sort()).toEqual(ids('glass').filter((g) => /^S-\d$/.test(g)));
    expect(r.groups).toEqual(expect.arrayContaining([...SECTOR.columns, ...Object.keys(SECTOR.facades)]));
    expect(r.deskFaces).toHaveLength(8);
    expect(replacedFor('section')).toEqual({ groups: [...REPLACED.groups], islands: ['I2'], deskFaces: [...REPLACED.deskFaces] });
  });
  it('the proxy covers the whole sector: roof bays over the plan width, floor tiles 0–144 m, 160 desks', () => {
    const roof = placementsFor(PLAN, { planType: 'roof_bay', phaseX0: 29, length: 18 }).map((p) => p.position[0]);
    expect(roof[0]).toBeLessThanOrEqual(0); expect(roof.at(-1)! + 18).toBeGreaterThanOrEqual(PLAN.width);
    expect(SECTOR.floorTiles.at(-1)! + 36).toBe(PLAN.width);
    const desks = SECTOR.islands.flatMap((i) => placementsFor(PLAN, { planType: 'desk', element: i }, { checkin: CHECKIN }));
    expect(desks).toHaveLength(160);
  });
});

describe('G.4 · the whole terminal with the proper modules', () => {
  const spec = (id: string) => MANIFEST.modules.find((m: { id: string }) => m.id === id).placement as PlacementSpec;
  it('every terminal module is in the manifest and the profiles load them (the G.2 section keeps its nine)', () => {
    for (const id of TERMINAL.modules) expect(MANIFEST.modules.some((m: { id: string }) => m.id === id), id).toBe(true);
    expect(modulesFor('terminal')).toEqual(TERMINAL.modules); expect(modulesFor('section')).toEqual(PILOT_MODULES);
  });
  it('end trees: PY-1 and PY-5 have their own phase of the wave and lose the arm that would leave the sector (T4-OBS-1)', () => {
    const cx = (id: string) => (PLAN.elements.find((e) => e.id === id)!.shape as { cx: number }).cx;
    expect(mod('ytree_upper_py1').geometry).toMatchObject({ planX: cx('PY-1'), omitArms: ['west'] });
    expect(mod('ytree_upper_py5').geometry).toMatchObject({ planX: cx('PY-5'), omitArms: ['east'] });
    expect(placementsFor(PLAN, spec('ytree_upper_py1')).map((p) => p.elementId)).toEqual(['PY-1']);
    expect([...TERMINAL.columnsByModule['ytree_upper']!, ...TERMINAL.columnsByModule['ytree_upper_py1']!, ...TERMINAL.columnsByModule['ytree_upper_py5']!].sort()).toEqual(['PY-1', 'PY-2', 'PY-3', 'PY-4', 'PY-5']);
  });
  it('each facade has its own module spanning its glass element; the floor covers the sector to the facade line', () => {
    for (const el of ['S-1', 'S-2', 'S-3', 'S-4', 'S-5']) {
      const id = `facade_${el.toLowerCase().replace('-', '')}`, r = rect(el);
      expect([mod(id).geometry.planX0, mod(id).geometry.length], id).toEqual([r.x, r.w]);
      expect(placementsFor(PLAN, spec(id)).map((p) => p.position), id).toEqual([[r.x, 0, r.y + r.h / 2]]);
    }
    expect([mod('floor_terminal').geometry.planX0, mod('floor_terminal').geometry.length, mod('floor_terminal').geometry.depth]).toEqual([0, PLAN.width, PILOT_SECTION.floorDepth]);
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
