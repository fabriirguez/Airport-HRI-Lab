// Enhanced G.6 · block-sign typography (PC-G6-1): same content as v1.0, every text inside the sign and its box, no overlap.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { floorPlanSchema } from '../../../src/sim/world/floorplan.ts';
import { checkinConfigSchema, resolveCheckin, rangeLabel } from '../../../src/sim/world/checkin.ts';
import { blockSignLayout, SIGN, type Measure, type TextBox } from '../../../src/scene/enhanced/signage.ts';

const plan = floorPlanSchema.parse(JSON.parse(readFileSync('src/data/floorplans/t4-p2-checkin.json', 'utf8')));
const checkin = resolveCheckin(plan, checkinConfigSchema.parse(JSON.parse(readFileSync('src/data/checkin/t4-p2.checkin.json', 'utf8'))));
// a deliberately wide measure (bold sans-serif runs ~0.55–0.62 em per glyph): 0.66 em per character
const measure: Measure = (px, weight, text) => [...text].length * px * (weight >= 800 ? 0.66 : 0.6);
const span = (t: TextBox) => (t.align === 'left' ? [t.x, t.x + t.width] : t.align === 'right' ? [t.x - t.width, t.x] : [t.x - t.width / 2, t.x + t.width / 2]);
// ink extent of capitals and digits around a middle baseline (≈ ±0.4 em; caption and range have no descenders)
const vspan = (t: TextBox) => [t.y - t.px * 0.4, t.y + t.px * 0.4];
const overlap = (a: number[], b: number[]) => a[0]! < b[1]! && b[0]! < a[1]!;

describe('G.6 · block-sign typography', () => {
  it('every block of the configuration: same content, inside the sign, no overlapping texts', () => {
    expect(checkin.blocks.length).toBeGreaterThan(0);
    for (const b of [...checkin.blocks, { ...checkin.blocks[0]!, airline: { ...checkin.blocks[0]!.airline, name: 'Aerolínea con un nombre extraordinariamente largo de prueba' } }]) {
      const L = blockSignLayout(b, measure);
      expect(L.letter.text).toBe(b.letter); expect(L.caption.text).toBe('Mostradores');
      expect(L.range.text).toBe(rangeLabel(b.range.first, b.range.last));            // the range is never cut
      expect(L.island.text).toBe(`Isla ${b.islandRef}`);
      expect(L.airline.text === b.airline.name || (L.airline.text.endsWith('…') && b.airline.name.startsWith(L.airline.text.slice(0, -1)))).toBe(true);
      for (const t of [L.caption, L.range, L.airline, L.island]) { const [x0, x1] = span(t); expect(x0).toBeGreaterThanOrEqual(SIGN.textX - 1e-6); expect(x1).toBeLessThanOrEqual(SIGN.w - SIGN.pad + 1e-6); }
      expect(span(L.airline)[1]).toBeLessThanOrEqual(L.pill.x + L.pill.w);                                     // airline inside its pill
      expect(L.pill.x + L.pill.w + SIGN.gap).toBeLessThanOrEqual(span(L.island)[0] + 1e-6);                    // the island never covers the pill
      expect(overlap(vspan(L.caption), vspan(L.range))).toBe(false);
      expect(vspan(L.range)[1]).toBeLessThanOrEqual(L.pill.y);
      expect(L.range.px).toBeGreaterThanOrEqual(150);                                                          // large digits from the aisle
    }
  });
});
