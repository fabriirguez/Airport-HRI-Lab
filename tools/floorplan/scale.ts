// Documental scale check for T-12 p.14 (D-021). Two published dimensions of the check-in building on INDEPENDENT axes,
// matched to the same two points in the plan, plus an independent consistency check with the structural module.
// Two different kinds of uncertainty are reported SEPARATELY (Work review on 33b6186):
//  - reading uncertainty: ±READ px per line and the rounding of the published figure (random, per axis);
//  - identification assumption: that the hall walls of T-12 are the 350 × 57 m building (systematic). Its effect is
//    shown by the observed range between the two axes, which is NOT covered by the reading uncertainty.
// Usage: node tools/floorplan/scale.ts → docs/floorplans/comparison/t4-p2-scale.json
import { readFileSync, writeFileSync } from 'node:fs';
const M = JSON.parse(readFileSync('docs/floorplans/comparison/t12-p14-measurements.json', 'utf8'));
const READ = 2; // px reading error per line
const lenPx = M.hall.east - M.hall.west, depPx = M.hall.south - M.hall.north;
const LEN = { m: 350, halfRoundM: 0.5 }, DEP = { m: 57, halfRoundM: 0.5 };
const relRead = (px: number, pub: { m: number; halfRoundM: number }) => Math.hypot(Math.SQRT2 * READ / px, pub.halfRoundM / pub.m);
const sL = LEN.m / lenPx, uL = relRead(lenPx, LEN) * sL;
const sW = DEP.m / depPx, uW = relRead(depPx, DEP) * sW;
const w = (u: number) => 1 / (u * u);
const sRef = (sL * w(uL) + sW * w(uW)) / (w(uL) + w(uW)); // reference value: reading-weighted mean (NOT a confidence interval)
const sMin = Math.min(sL, sW), sMax = Math.max(sL, sW);
const islands = M.islands as Array<{ x0: number; x1: number; y0: number; y1: number }>;
const accesses = M.accesses as Array<{ id: string; x0: number; x1: number }>;
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const ac2 = accesses.find((a) => a.id === 'AC-2')!;
const px: Record<string, number> = {
  islandWidth: mean(islands.map((b) => b.x1 - b.x0)), islandLength: mean(islands.map((b) => b.y1 - b.y0)),
  islandPitch: mean(islands.slice(1).map((b, i) => (b.x0 + b.x1 - islands[i]!.x0 - islands[i]!.x1) / 2)),
  pillarPitch: mean((M.pillars.x as number[]).slice(1).map((x, i) => x - M.pillars.x[i])),
  northClear: islands[0]!.y0 - M.hall.north, southClear: M.hall.south - islands[0]!.y1,
  southBand: M.coreBand.south - M.hall.south,
  accessWidthMean: mean(accesses.map((a) => a.x1 - a.x0)), accessWidthAC2: ac2.x1 - ac2.x0,
  hallLength: lenPx, hallDepth: depPx,
};
// per element: value at the reference scale; range = [px·sMin − reading, px·sMax + reading] (identification AND reading)
const readM = Math.SQRT2 * READ * sRef; // two edges read at ±READ px each
const metres = Object.fromEntries(Object.entries(px).map(([k, v]) => [k, {
  px: +v.toFixed(1), mAtRef: +(v * sRef).toFixed(2), readingM: +readM.toFixed(2),
  rangeByAxes: [+(v * sMin).toFixed(2), +(v * sMax).toFixed(2)], rangeWithReading: [+(v * sMin - readM).toFixed(2), +(v * sMax + readM).toFixed(2)],
}]));
const out = {
  inputs: { lengthPx: +lenPx.toFixed(1), depthPx: +depPx.toFixed(1), readingErrorPxPerLine: READ, publishedLengthM: LEN.m, publishedWidthM: DEP.m },
  readingUncertainty: {
    lengthAxis: { mPerPx: +sL.toFixed(5), u: +uL.toFixed(5), relPct: +((uL / sL) * 100).toFixed(2) },
    depthAxis: { mPerPx: +sW.toFixed(5), u: +uW.toFixed(5), relPct: +((uW / sW) * 100).toFixed(2) },
  },
  identificationAssumption: {
    statement: 'the walls of the "Vestibulo de Facturacion" in T-12 p.14 are the 350 x 57 m check-in building of T-14',
    observedRangeMPerPx: [+sMin.toFixed(5), +sMax.toFixed(5)], differencePct: +(((sMax - sMin) / ((sMax + sMin) / 2)) * 100).toFixed(2),
    note: 'the difference between axes exceeds the length-axis reading uncertainty; it is attributed to the identification of the walls (and to possible simplification of the plan), not to reading',
  },
  referenceValue: { mPerPx: +sRef.toFixed(4), note: 'reading-weighted mean of both axes; use the observed range, not a ± around this value, to bound distances' },
  independentCheck: { pillarGlyphPitchM: [+(px.pillarPitch! * sMin).toFixed(2), +(px.pillarPitch! * sMax).toFixed(2)], ratioTo18mModule: [+((px.pillarPitch! * sMin) / 18).toFixed(3), +((px.pillarPitch! * sMax) / 18).toFixed(3)], reading: 'drawn glyph pitch ≈ 2 × 18 m (T-13)' },
  metres,
};
writeFileSync('docs/floorplans/comparison/t4-p2-scale.json', JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify({ reading: out.readingUncertainty, identification: out.identificationAssumption.observedRangeMPerPx, diffPct: out.identificationAssumption.differencePct, ref: out.referenceValue.mPerPx, check: out.independentCheck }, null, 1));
for (const [k, v] of Object.entries(metres)) console.log(k.padEnd(16), String(v.px).padStart(7), 'px → ref', v.mAtRef, 'm · axes', v.rangeByAxes, '· +reading', v.rangeWithReading);
