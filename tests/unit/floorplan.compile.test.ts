import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { compileFloorplan } from '../../tools/floorplan/compile.ts';
import { floorPlanSchema } from '../../src/sim/world/floorplan.ts';

const svg = readFileSync('floorplans/t4-p2-checkin.svg', 'utf8');

describe('floorplan compiler (M-1, M-2)', () => {
  it('compiles the P2 sector into a schema-valid plan', () => {
    const { plan } = compileFloorplan(svg);
    expect(floorPlanSchema.safeParse(plan).success).toBe(true);
    expect(plan.id).toBe('t4-p2-checkin');
    expect(plan.elements.filter((e) => e.type === 'island')).toHaveLength(4);
    expect(plan.counters.map((c) => c.id).sort()).toEqual(['CK-A', 'CK-B', 'CK-C']);
    expect(plan.waitZones).toHaveLength(3);
    expect(plan.start.id).toBe('START-1');
  });
  it('is deterministic: same SVG -> same JSON and hash', () => {
    const a = compileFloorplan(svg), b = compileFloorplan(svg);
    expect(JSON.stringify(a.plan)).toBe(JSON.stringify(b.plan));
    expect(a.plan.floorplanHash).toHaveLength(64);
    expect(a.inventory).toBe(b.inventory);
  });
  it('the committed JSON matches the SVG (run npm run floorplan:compile after editing the SVG)', () => {
    const committed = JSON.parse(readFileSync('src/data/floorplans/t4-p2-checkin.json', 'utf8'));
    expect(committed.floorplanHash).toBe(compileFloorplan(svg).plan.floorplanHash);
  });
  it('rejects an element without data-source or data-assumption (provenance rule)', () => {
    const bad = svg.replace('<circle id="START-1" cx="44" cy="54" r="1" data-source="T-12" data-assumption="D-021"', '<circle id="START-1" cx="44" cy="54" r="1"');
    expect(bad).not.toBe(svg);
    expect(() => compileFloorplan(bad)).toThrow(/neither data-source nor data-assumption/);
  });
  it('records provenance per element: documented-relative, didactic or mixed', () => {
    const { plan } = compileFloorplan(svg);
    const by = (id: string) => plan.elements.find((e) => e.id === id)!;
    expect(by('SECTOR').provenance).toBe('documented-relative');
    expect(by('SECTOR').sources).toEqual(['T-12', 'T-14']);
    expect(by('START-1').provenance).toBe('mixed');
    expect(by('CK-A').provenance).toBe('didactic');
    expect(by('W-WEST').provenance).toBe('didactic');
    expect(plan.elements.every((e) => e.sources.length + e.assumptions.length > 0)).toBe(true);
  });
  it('rejects a counter whose island does not exist', () => {
    const bad = svg.replace('data-island="I2"', 'data-island="I9"');
    expect(() => compileFloorplan(bad)).toThrow(/unknown island I9/);
  });
});
