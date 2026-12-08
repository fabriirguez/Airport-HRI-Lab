// Layout of the departures / check-in board (D-028), pure and testable: the text measure is injected (canvas in the
// browser, a fake in unit tests). Priorities for legibility from the AC-2 entrance:
//  1. departure time, flight and counter range keep their base size (never shrink);
//  2. the airline shrinks first, then the destination, each down to MIN_SECONDARY_SCALE, if the longest names do not fit;
//  3. the island/status line under the range gives way first: 1.6 × the range width, then the island only («Isla R3…»);
//  4. only then destination and airline are cut with an ellipsis inside their own column (proportional share, never
//     narrower than their header). Order of importance: flight = range > destination > airline > status.
// `checkBoardLayout` verifies the result: every text inside its column, columns at least GAP_MIN apart, the last column
// inside the board, and the priority columns at their base size.
export type Measure = (px: number, weight: number, text: string) => number;
export interface BoardRowText { std: string; flight: string; dest: string; air: string; range: string; sub: string }
type Field = keyof BoardRowText | 'head';
export const BOARD = { width: 2048, margin: 60, gapMin: 70, gapTarget: 110, dot: 52 } as const;
export const BASE: Record<Field, { px: number; weight: number }> = {
  std: { px: 80, weight: 700 }, flight: { px: 80, weight: 700 }, dest: { px: 68, weight: 600 }, air: { px: 50, weight: 500 },
  range: { px: 96, weight: 800 }, sub: { px: 40, weight: 500 }, head: { px: 36, weight: 600 },
};
export const MIN_SECONDARY_SCALE = 0.7;
export const HEADERS = ['SALIDA', 'VUELO', 'DESTINO', 'COMPAÑÍA', 'MOSTRADORES'] as const;
const ELLIPSIS = '…';

export interface BoardLayout {
  /** left edge of each column (SALIDA, VUELO, DESTINO, COMPAÑÍA, MOSTRADORES) and its width, canvas px */
  cols: number[]; widths: number[]; gap: number;
  /** font size (px) and weight of each field after fitting */
  fonts: Record<Field, { px: number; weight: number }>;
  /** scales applied to destination and airline (1 = base size); `secondaryScale` = the smaller of the two */
  destScale: number; airScale: number; secondaryScale: number;
  /** texts to draw, row by row, after any cut; `cut` lists the fields that were shortened */
  rows: Array<BoardRowText & { cut: Array<keyof BoardRowText> }>;
}

/** Longest prefix of `text` that fits in `maxW` with an ellipsis (the whole text when it already fits). */
export function fitText(measure: Measure, px: number, weight: number, text: string, maxW: number): string {
  if (measure(px, weight, text) <= maxW) return text;
  let lo = 0, hi = text.length;
  while (lo < hi) { const mid = Math.ceil((lo + hi) / 2); if (measure(px, weight, text.slice(0, mid).trimEnd() + ELLIPSIS) <= maxW) lo = mid; else hi = mid - 1; }
  return lo === 0 ? ELLIPSIS : text.slice(0, lo).trimEnd() + ELLIPSIS;
}

export function layoutBoard(texts: BoardRowText[], measure: Measure): BoardLayout {
  const { width: W, margin: M, gapMin, gapTarget, dot } = BOARD;
  const widest = (f: Field, values: string[], scale = 1) => Math.max(0, ...values.map((t) => measure(Math.round(BASE[f].px * scale), BASE[f].weight, t)));
  const head = (i: number) => measure(BASE.head.px, BASE.head.weight, HEADERS[i]!);
  const col = (f: keyof BoardRowText) => texts.map((t) => t[f]);
  // priority columns at base size; the range column is as wide as the range and the header (the sub-line adapts to it)
  const wStd = Math.max(widest('std', col('std')), head(0));
  const wFlight = Math.max(widest('flight', col('flight')), head(1));
  const wRangeCore = Math.max(widest('range', col('range')), head(4));
  const wRange = Math.max(wRangeCore, widest('sub', col('sub')));
  // when space is short the island/status line keeps up to 1.6 × the range width: «Isla R3 · Facturando» stays whole, only long statuses are cut
  const wRangeTight = Math.min(wRange, wRangeCore * 1.6);
  // last resort before cutting names: the line keeps only the island («Isla R3…»)
  const wRangeIsland = Math.max(wRangeCore, widest('sub', col('sub').map((t) => `${t.split(' · ')[0]} …`)));
  const usable = W - 2 * M - 4 * gapMin;
  const destOf = (s: number) => Math.max(widest('dest', col('dest'), s), head(2));
  const airOf = (s: number) => dot + Math.max(widest('air', col('air'), s), head(3) - dot);
  // 1) shrink the airline, then the destination (never the priority columns) until they fit
  let airScale = 1, destScale = 1;
  const fitsAt = (ds: number, as: number, rangeW: number) => wStd + wFlight + destOf(ds) + airOf(as) + rangeW <= usable;
  const step = (x: number) => Math.max(MIN_SECONDARY_SCALE, +(x - 0.02).toFixed(2));
  while (!fitsAt(destScale, airScale, wRange) && destScale > MIN_SECONDARY_SCALE + 1e-9) { if (airScale > MIN_SECONDARY_SCALE + 1e-9) airScale = step(airScale); else destScale = step(destScale); }
  const fits = (_s: number, rangeW: number) => fitsAt(destScale, airScale, rangeW);
  const scale = Math.min(destScale, airScale);
  // the island/status line gives way before any name is cut: full → 1.6 × range → island only
  const rangeW = fits(scale, wRange) ? wRange : fits(scale, wRangeTight) ? wRangeTight : Math.min(wRangeTight, wRangeIsland);
  let wDest = destOf(destScale), wAir = airOf(airScale);
  if (wStd + wFlight + wDest + wAir + rangeW > usable) {
    // 2) still too long: share what is left between destination and airline, in proportion, never below their headers
    const left = Math.max(0, usable - wStd - wFlight - rangeW);
    const minDest = head(2), minAir = Math.max(head(3), dot + 40);
    const extra = Math.max(0, left - minDest - minAir), want = Math.max(1, wDest - minDest + wAir - minAir);
    wDest = minDest + (extra * (wDest - minDest)) / want;
    wAir = minAir + (extra * (wAir - minAir)) / want;
  }
  const widths = [wStd, wFlight, wDest, wAir, rangeW];
  const gap = Math.max(gapMin, Math.min(gapTarget, (W - 2 * M - widths.reduce((a, b) => a + b, 0)) / 4));
  const cols = widths.reduce<number[]>((acc, _w, i) => { acc.push(i === 0 ? M : acc[i - 1]! + widths[i - 1]! + gap); return acc; }, []);
  const fonts = { ...BASE, dest: { px: Math.round(BASE.dest.px * destScale), weight: BASE.dest.weight }, air: { px: Math.round(BASE.air.px * airScale), weight: BASE.air.weight } };
  const rows = texts.map((t) => {
    const cut: Array<keyof BoardRowText> = [];
    const fit = (f: keyof BoardRowText, maxW: number) => { const out = fitText(measure, fonts[f].px, fonts[f].weight, t[f], maxW); if (out !== t[f]) cut.push(f); return out; };
    return { std: t.std, flight: t.flight, range: t.range, dest: fit('dest', wDest), air: fit('air', wAir - dot), sub: fit('sub', rangeW), cut };
  });
  return { cols, widths, gap, fonts, destScale, airScale, secondaryScale: scale, rows };
}

/** Bounds check of a layout: returns the violations (empty when the board is correct). */
export function checkBoardLayout(l: BoardLayout, measure: Measure): string[] {
  const out: string[] = [];
  const { width: W, margin: M, gapMin, dot } = BOARD;
  for (const f of ['std', 'flight', 'range'] as const) if (l.fonts[f].px !== BASE[f].px) out.push(`${f} is not at its base size (${l.fonts[f].px} px)`);
  for (let i = 0; i < 4; i++) if (l.cols[i]! + l.widths[i]! + gapMin > l.cols[i + 1]! + 0.5) out.push(`column ${HEADERS[i]} is closer than ${gapMin} px to ${HEADERS[i + 1]}`);
  if (l.cols[4]! + l.widths[4]! > W - M + 0.5) out.push(`column ${HEADERS[4]} leaves the board (${Math.round(l.cols[4]! + l.widths[4]!)} > ${W - M})`);
  const colOf: Record<keyof BoardRowText, [number, number]> = { std: [0, 0], flight: [1, 0], dest: [2, 0], air: [3, dot], range: [4, 0], sub: [4, 0] };
  l.rows.forEach((r, i) => (Object.keys(colOf) as Array<keyof BoardRowText>).forEach((f) => {
    const [c, inset] = colOf[f], w = measure(l.fonts[f].px, l.fonts[f].weight, r[f]);
    if (w > l.widths[c]! - inset + 0.5) out.push(`row ${i + 1}: ${f} «${r[f]}» (${Math.round(w)} px) is wider than its column (${Math.round(l.widths[c]! - inset)} px)`);
  }));
  HEADERS.forEach((h, i) => { const w = measure(BASE.head.px, BASE.head.weight, h); if (w > l.widths[i]! + 0.5) out.push(`header ${h} is wider than its column`); });
  return out;
}
