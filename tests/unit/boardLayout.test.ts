// Departures board layout (D-028, review of a959d29): columns from text widths, priority columns at base size,
// long destination and airline names shrink and are then cut, and the bounds check finds no violation.
import { describe, it, expect } from 'vitest';
import { layoutBoard, checkBoardLayout, fitText, BASE, BOARD, MIN_SECONDARY_SCALE, type Measure, type BoardRowText } from '../../src/scene/boardLayout.ts';

/** Deterministic stand-in for canvas measureText: ~0.5 em per glyph for a proportional sans, a little wider when bolder. */
const measure: Measure = (px, weight, text) => [...text].length * px * (0.48 + (weight - 400) / 5000);
const row = (o: Partial<BoardRowText> = {}): BoardRowText => ({ std: '12:35', flight: 'ZM 2041', dest: 'Londres · LHR', air: 'Aerovías Meridiano', range: '796–799', sub: 'Isla R3 · Facturando', ...o });
const DEMO = [row(), row({ std: '12:50', flight: 'ZK 1187', dest: 'Lisboa · LIS', air: 'Línea Cantábrica', range: '840–843', sub: 'Isla R4 · Facturando' }), row({ std: '13:05', flight: 'ZM 2043', dest: 'París · CDG' })];
const LONG = [
  row({ dest: 'San Cristóbal de La Laguna · TFN', air: 'Compañía Aérea Transcantábrica Internacional de Largo Radio', sub: 'Isla R3 · Facturación cerrada a las 12:05 por fin de embarque' }),
  row({ std: '12:50', flight: 'ZK 1187', dest: 'Santa Cruz de Tenerife Norte · TFN', air: 'Línea Cantábrica de Transportes Aéreos Regionales del Norte', range: '840–843' }),
  row({ std: '13:05', flight: 'ZM 2043', dest: 'París · CDG' }),
];

describe('departures board layout', () => {
  it('demo rows: priority columns at base size, nothing cut, columns ordered with a visible gap, no violation', () => {
    const l = layoutBoard(DEMO, measure);
    expect(l.fonts.flight.px).toBe(BASE.flight.px); expect(l.fonts.range.px).toBe(BASE.range.px);
    expect(l.secondaryScale).toBeGreaterThanOrEqual(MIN_SECONDARY_SCALE);
    expect(l.destScale).toBeGreaterThanOrEqual(l.airScale); // the airline gives way before the destination
    expect(l.rows.every((r) => r.cut.length === 0)).toBe(true);
    expect(l.gap).toBeGreaterThanOrEqual(BOARD.gapMin);
    expect(checkBoardLayout(l, measure)).toEqual([]);
    // flight numbers share one left edge and destinations start at the DESTINO column (the same x for every row)
    expect(l.cols[1]).toBeGreaterThan(l.cols[0]! + l.widths[0]!);
    expect(l.cols[2]).toBeGreaterThanOrEqual(l.cols[1]! + l.widths[1]! + BOARD.gapMin);
  });
  it('long names: time, flight and range keep their base size; destination and airline shrink to the floor and are cut inside their columns', () => {
    const l = layoutBoard(LONG, measure);
    expect(l.fonts.std.px).toBe(BASE.std.px); expect(l.fonts.flight.px).toBe(BASE.flight.px); expect(l.fonts.range.px).toBe(BASE.range.px);
    expect(l.airScale).toBe(MIN_SECONDARY_SCALE); expect(l.destScale).toBe(MIN_SECONDARY_SCALE);
    expect(l.rows[0]!.air.endsWith('…')).toBe(true);
    expect(l.rows[1]!.air.endsWith('…')).toBe(true);
    expect(l.rows[0]!.cut).toContain('air');
    expect(l.rows.map((r) => [r.flight, r.range])).toEqual([['ZM 2041', '796–799'], ['ZK 1187', '840–843'], ['ZM 2043', '796–799']]); // never cut
    // a short row keeps its destination and airline whole; the status lines give way first and keep the island
    expect(l.rows[2]!.dest).toBe('París · CDG'); expect(l.rows[2]!.air).toBe('Aerovías Meridiano');
    for (const r of l.rows) expect(r.sub.startsWith('Isla R')).toBe(true);
    expect(l.rows[0]!.sub.endsWith('…')).toBe(true);
    expect(checkBoardLayout(l, measure)).toEqual([]);
    expect(l.cols[4]! + l.widths[4]!).toBeLessThanOrEqual(BOARD.width - BOARD.margin);
  });
  it('the bounds check reports texts wider than their column and columns closer than the minimum gap', () => {
    const l = layoutBoard(DEMO, measure);
    const broken = { ...l, rows: l.rows.map((r, i) => (i === 0 ? { ...r, air: 'X'.repeat(200) } : r)), cols: [...l.cols.slice(0, 4), l.cols[3]! + 10] };
    const v = checkBoardLayout(broken, measure);
    expect(v.some((s) => s.includes('row 1: air'))).toBe(true);
    expect(v.some((s) => s.includes('closer than'))).toBe(true);
  });
  it('fitText keeps the longest prefix that fits with an ellipsis', () => {
    expect(fitText(measure, 50, 500, 'Línea Cantábrica', 10_000)).toBe('Línea Cantábrica');
    const cut = fitText(measure, 50, 500, 'Compañía Aérea Transcantábrica', 400);
    expect(cut.endsWith('…')).toBe(true);
    expect(measure(50, 500, cut)).toBeLessThanOrEqual(400);
    expect(measure(50, 500, cut.slice(0, -1) + 'xx…')).toBeGreaterThan(400 - 1e-9 - 30); // close to the limit, not arbitrarily short
  });
});
