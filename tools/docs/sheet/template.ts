// TPL-000: sample of the sheet standard (title block, line types, projection symbol, graphic scale and a 100 mm
// calibration square used to verify the printed scale of the PDF). Usage: node --no-warnings tools/docs/sheet/template.ts
import { mkdirSync, writeFileSync } from 'node:fs';
import { abs, rel, sourceCommit } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';
import { closeBrowser, exportSheet } from './export.ts';
import { measureSpan } from '../validation/pdf-scale.ts';
import { DASH, FRAME, LW, line, rect, scaleBar, sheet, text } from './sheet.ts';

const OUT = 'docs/technical/validation/TPL-000-plantilla.svg';
const x = FRAME.x0 + 15, y = FRAME.y0 + 25;
let c = text(x, y, 'Sheet standard', { size: 6, weight: 700 });
const rows: Array<[string, string, number, string]> = [
  ['Visible edge', 'ISO 128-2, line type 01.2', LW.wide, DASH.visible],
  ['Hidden edge', 'line type 02.1', LW.narrow, DASH.hidden],
  ['Center line / symmetry axis', 'line type 04.1', LW.narrow, DASH.centre],
  ['State-dependent part (visible only in some states)', 'line type 05.1', LW.narrow, DASH.phantom],
  ['Dimension and extension line', 'line type 01.1', LW.thin, DASH.dimension],
];
rows.forEach(([label, ref, w, d], i) => {
  const yy = y + 16 + i * 11;
  c += line(x, yy, x + 60, yy, w, d ? ` stroke-dasharray="${d}"` : '');
  c += text(x + 66, yy - 0.6, label, { size: 3 }) + text(x + 66, yy + 3.2, ref, { size: 2.3, italic: true });
});
c += text(x, y + 80, 'Printed-scale calibration · 100 × 100 mm', { size: 3.2, weight: 700 });
c += `<g data-role="calibration" data-paper-mm="100">${rect(x, y + 85, 100, 100, LW.wide)}</g>`;
c += text(x + 50, y + 135, '100 mm', { size: 3, anchor: 'middle' });
c += scaleBar(x + 130, y + 120, 500, 10, 'mm');
c += text(x + 130, y + 110, 'Sample scale bar (1:10, 500 mm of model = 50 mm of paper)', { size: 2.6 });

const svg = sheet({
  id: 'TPL-000', title: 'A3 sheet template', revision: 'B', revisionDate: '2026-12-13', // F.2: title block captions 2.2 mm
  scale: '1:1 (calibration)', units: 'mm', projection: 'first-angle', sourceGeometry: ['tools/docs/sheet/sheet.ts'],
  sourceCommit: sourceCommit().slice(0, 7), script: 'tools/docs/sheet/template.ts', sheetNo: 1, sheetCount: 1,
  notes: ['A3 landscape format 420 × 297 mm; ISO 5457 frame (20 mm filing margin on the left).', 'The calibration square must measure 100 mm on the PDF printed at 100 % (no fit to page).', 'PNG previews do not replace the technical SVG/PDF files.'],
}, c);
mkdirSync(abs('docs/technical/validation'), { recursive: true });
writeFileSync(abs(OUT), svg);
const r = await exportSheet(OUT);
await closeBrowser();
const common = { command: 'node --no-warnings tools/docs/sheet/template.ts', sources: ['tools/docs/sheet/sheet.ts', 'tools/docs/sheet/template.ts'], units: 'mm' };
record(OUT, { ...common, format: 'svg', reproducibility: 'geometric' });
record(r.pdf, { ...common, format: 'pdf', reproducibility: 'visual', tools: { chrome: 'Playwright channel chrome' }, limitations: ['The PDF embeds system fonts: the binary may vary between machines; the vector geometry does not.'] });
record(r.png, { ...common, format: 'png', reproducibility: 'visual' });
// printed-scale check: the calibration square (x = 35…135 mm) measured on the rasterized PDF at its mid-height row
const pageW = ((r.mediaBox?.[2] ?? 1190.55) * 25.4) / 72;
const m = measureSpan(r.pdf, pageW, y + 135, x - 5, x + 105);
const CHECK = 'docs/technical/validation/TPL-000-scale-check.json';
writeFileSync(abs(CHECK), JSON.stringify({ pdf: r.pdf, mediaBoxPt: r.mediaBox, pageWidthMm: Number(pageW.toFixed(3)), nominalA3Mm: [420, 297], rasterPxPerMm: Number(m.pxPerMm.toFixed(3)), calibrationNominalMm: 100, calibrationMeasuredMm: Number(m.spanMm.toFixed(3)), resolutionMm: Number((1 / m.pxPerMm).toFixed(3)), ok: Math.abs(m.spanMm - 100) <= 2 / m.pxPerMm }, null, 2) + '\n');
record(CHECK, { ...common, format: 'json', reproducibility: 'visual', tools: { sips: 'macOS sips' } });
console.log(`${rel(OUT)} · MediaBox ${JSON.stringify(r.mediaBox)} · calibration ${m.spanMm.toFixed(3)} mm (±${(1 / m.pxPerMm).toFixed(3)})`);
