// B6 · Printed-scale check of the robot sheets drawn to scale: the graphic scale bar (filled, 0.18 mm outline) is
// measured on the rasterised PDF and compared with its nominal paper length (model length / scale denominator).
import { readFileSync, writeFileSync } from 'node:fs';
import { abs } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';
import { measureOuter } from './pdf-scale.ts';

const SHEETS = ['ROB-001', 'ROB-002', 'ROB-005', 'ROB-009'];
const rows = SHEETS.map((id) => {
  const svg = readFileSync(abs(`docs/technical/robot/sheets/${id}.svg`), 'utf8');
  const m = /data-role="scale-bar" data-model-length="([\d.]+)" data-units="(\w+)" data-scale="1:(\d+)" data-paper-mm="([\d.]+)"/.exec(svg)!;
  const bar = /data-role="scale-bar"[^>]*><rect x="([\d.]+)" y="([\d.]+)"/.exec(svg)!;
  const nominal = Number(m[4]), x0 = Number(bar[1]), y0 = Number(bar[2]);
  const pdf = `docs/technical/robot/sheets/${id}.pdf`;
  const head = readFileSync(abs(pdf)).toString('latin1'); const mb = /\/MediaBox\s*\[\s*([\d.\s-]+)\]/.exec(head)![1]!.trim().split(/\s+/).map(Number);
  const r = measureOuter(pdf, (mb[2]! * 25.4) / 72, y0 + 0.8, x0 - 1, x0 + nominal + 1); // the "mm · 1:n" label starts 2 mm after the bar
  const measured = r.spanMm - 0.18; // outer edges include one outline width
  return { sheet: id, scale: `1:${m[3]}`, modelLength: `${m[1]} ${m[2]}`, nominalPaperMm: nominal, measuredPaperMm: Number(measured.toFixed(3)), errorMm: Number((measured - nominal).toFixed(3)), resolutionMm: Number((1 / r.pxPerMm).toFixed(3)), ok: Math.abs(measured - nominal) <= 2 / r.pxPerMm };
});
const OUT = 'docs/technical/validation/robot/pdf-scale.json';
writeFileSync(abs(OUT), JSON.stringify({ method: 'PDF rasterizado con macOS sips a 4961 px de ancho (≈ 11,8 px/mm); se mide la escala gráfica de borde a borde y se descuenta el contorno de 0,18 mm.', rows }, null, 2) + '\n');
record(OUT, { format: 'json', reproducibility: 'visual', command: 'node --no-warnings tools/docs/validation/robot-pdf-scale.ts', sources: SHEETS.map((s) => `docs/technical/robot/sheets/${s}.pdf`), tools: { sips: 'macOS sips' } });
for (const r of rows) console.log(`${r.sheet} ${r.scale}: escala gráfica ${r.measuredPaperMm} mm (nominal ${r.nominalPaperMm}, error ${r.errorMm}, ±${r.resolutionMm}) ${r.ok ? 'OK' : 'FUERA'}`);
