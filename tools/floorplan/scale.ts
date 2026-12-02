// Documental scale check for T-12 p.14 (D-021). Two published dimensions of the check-in building on INDEPENDENT axes,
// matched to the same two points in the plan, plus an independent consistency check with the structural module.
// Usage: node tools/floorplan/scale.ts → docs/floorplans/comparison/t4-p2-scale.json
import { readFileSync, writeFileSync } from 'node:fs';
const M = JSON.parse(readFileSync('docs/floorplans/comparison/t12-p14-measurements.json', 'utf8'));
const READ = 2; // px reading error per line
const lenPx = M.hall.east - M.hall.west, depPx = M.hall.south - M.hall.north;
const LEN = { m: 350, halfRoundM: 0.5 }, DEP = { m: 57, halfRoundM: 0.5 }; // published values, rounded to the metre
// relative uncertainty: reading of two lines (quadrature) + rounding of the published figure
const relU = (px: number, pub: { m: number; halfRoundM: number }) => Math.hypot(Math.SQRT2 * READ / px, pub.halfRoundM / pub.m);
const sL = LEN.m / lenPx, uL = relU(lenPx, LEN) * sL;
const sW = DEP.m / depPx, uW = relU(depPx, DEP) * sW;
const w = (u: number) => 1 / (u * u);
const s = (sL * w(uL) + sW * w(uW)) / (w(uL) + w(uW)), u = Math.max(Math.sqrt(1 / (w(uL) + w(uW))), Math.abs(sL - sW) / 2); // conservative
const agreement = Math.abs(sL - sW) / ((sL + sW) / 2);
const islands = M.islands as Array<{ x0: number; x1: number; y0: number; y1: number }>;
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const px = {
  islandWidth: mean(islands.map((b) => b.x1 - b.x0)), islandLength: mean(islands.map((b) => b.y1 - b.y0)),
  islandPitch: mean(islands.slice(1).map((b, i) => (b.x0 + b.x1 - islands[i]!.x0 - islands[i]!.x1) / 2)),
  pillarPitch: mean((M.pillars.x as number[]).slice(1).map((x, i) => x - M.pillars.x[i])),
  northClear: islands[0]!.y0 - M.hall.north, southClear: M.hall.south - islands[0]!.y1,
  southBand: M.coreBand.south - M.hall.south, accessWidth: mean((M.accesses as Array<{ x0: number; x1: number }>).map((a) => a.x1 - a.x0)),
  hallLength: lenPx, hallDepth: depPx,
};
// per-element uncertainty: scale uncertainty AND the reading of the element's two edges (±READ px each, in quadrature)
const metres = Object.fromEntries(Object.entries(px).map(([k, v]) => { const um = Math.hypot(v * u, Math.SQRT2 * READ * s); return [k, { px: +v.toFixed(1), m: +(v * s).toFixed(2), uM: +um.toFixed(2), range: [+(v * s - um).toFixed(2), +(v * s + um).toFixed(2)] }]; }));
const pillarVsModule = (px.pillarPitch * s) / 18;
const out = {
  inputs: { lengthPx: +lenPx.toFixed(1), depthPx: +depPx.toFixed(1), readingErrorPx: READ, publishedLengthM: LEN.m, publishedWidthM: DEP.m },
  scaleFromLength: { mPerPx: +sL.toFixed(5), u: +uL.toFixed(5) }, scaleFromDepth: { mPerPx: +sW.toFixed(5), u: +uW.toFixed(5) },
  agreementPct: +(agreement * 100).toFixed(2), adopted: { mPerPx: +s.toFixed(4), u: +u.toFixed(4), relPct: +((u / s) * 100).toFixed(2) },
  independentCheck: { pillarGlyphPitchM: +(px.pillarPitch * s).toFixed(2), ratioTo18mModule: +pillarVsModule.toFixed(3), reading: 'drawn glyph pitch ≈ 2 × 18 m (T-13 longitudinal support spacing)' },
  metres,
};
writeFileSync('docs/floorplans/comparison/t4-p2-scale.json', JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify({ sL: out.scaleFromLength, sW: out.scaleFromDepth, agreementPct: out.agreementPct, adopted: out.adopted, check: out.independentCheck }, null, 1));
for (const [k, v] of Object.entries(metres)) console.log(k.padEnd(14), String(v.px).padStart(7), 'px →', v.m, 'm', v.range);
