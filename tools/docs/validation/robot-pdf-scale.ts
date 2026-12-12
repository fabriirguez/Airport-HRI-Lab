// B6/B8 · Printed-scale check of the sheets drawn to scale: the graphic scale bar (filled, 0.18 mm outline) is measured on
// the rasterised PDF and compared with its nominal paper length (declared in the SVG: model length / scale denominator).
// Every bar of a sheet is checked (sheets with several scales carry one bar per scale). Exit 1 if any bar is out of
// tolerance (2 raster pixels ≈ 0.17 mm) or a sheet has no scale bar. Used for the robot (B) and the T4 sheets (C).
// Usage: node --no-warnings tools/docs/validation/robot-pdf-scale.ts                         (published robot sheets)
//        node --no-warnings tools/docs/validation/robot-pdf-scale.ts --sheets <a.svg,b.svg> --out <file.json>
import { readFileSync, writeFileSync } from 'node:fs';
import { abs } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';
import { measureOuter } from './pdf-scale.ts';

const arg = (k: string) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : undefined; };
const DEFAULT = ['ROB-001', 'ROB-002', 'ROB-005', 'ROB-009'].map((id) => `docs/technical/robot/sheets/${id}.svg`);
const sheets = arg('--sheets')?.split(',') ?? DEFAULT;
const OUT = arg('--out') ?? 'docs/technical/validation/robot/pdf-scale.json';

type Row = { sheet: string; pdf: string; bar?: number; ok: boolean; error?: string; scale?: string; modelLength?: string; nominalPaperMm?: number; measuredPaperMm?: number; errorMm?: number; resolutionMm?: number };
/** Every graphic scale bar of the sheet is measured (sheets with several scales carry one bar per scale). */
function checkSheet(svgPath: string): Row[] {
  const id = svgPath.split('/').at(-1)!.replace('.svg', ''), pdf = svgPath.replace(/\.svg$/, '.pdf');
  const svg = readFileSync(abs(svgPath), 'utf8');
  const bars = [...svg.matchAll(/data-role="scale-bar" data-model-length="([\d.]+)" data-units="(\w+)" data-scale="1:(\d+)" data-paper-mm="([\d.]+)"><rect x="([\d.]+)" y="([\d.]+)"/g)];
  if (!bars.length) return [{ sheet: id, pdf, ok: false, error: 'sin escala gráfica' }];
  const head = readFileSync(abs(pdf)).toString('latin1'); const mb = /\/MediaBox\s*\[\s*([\d.\s-]+)\]/.exec(head)![1]!.trim().split(/\s+/).map(Number);
  const pageW = (mb[2]! * 25.4) / 72;
  return bars.map((m, k): Row => {
    const nominal = Number(m[4]), x0 = Number(m[5]), y0 = Number(m[6]), base = { sheet: id, pdf, ...(bars.length > 1 ? { bar: k + 1 } : {}), scale: `1:${m[3]}`, modelLength: `${m[1]} ${m[2]}`, nominalPaperMm: nominal };
    // measured edge to edge inside a window that ends 1 mm after the nominal end (the "mm · 1:n" label starts 2 mm
    // after the drawn bar); a bar drawn too long is detected by dark pixels just past its nominal end (0.4–1.5 mm)
    const r = measureOuter(pdf, pageW, y0 + 0.8, x0 - 1, x0 + nominal + 1);
    const beyond = measureOuter(pdf, pageW, y0 + 0.8, x0 + nominal + 0.4, x0 + nominal + 1.5);
    const measured = r.spanMm - 0.18; // outer edges include one outline width
    if (beyond.spanMm > 0.05) return { ...base, ok: false, error: `la escala gráfica continúa más allá de su longitud nominal (${nominal} mm)` };
    return { ...base, measuredPaperMm: Number(measured.toFixed(3)), errorMm: Number((measured - nominal).toFixed(3)), resolutionMm: Number((1 / r.pxPerMm).toFixed(3)), ok: Math.abs(measured - nominal) <= 2 / r.pxPerMm };
  });
}

const rows = sheets.flatMap(checkSheet);
writeFileSync(abs(OUT), JSON.stringify({ method: 'PDF rasterizado con macOS sips a 4961 px de ancho (≈ 11,8 px/mm); se mide la escala gráfica de borde a borde y se descuenta el contorno de 0,18 mm; tolerancia 2 píxeles; falla también si la barra sigue más allá de su longitud nominal.', passed: rows.every((r) => r.ok), rows }, null, 2) + '\n');
if (OUT.startsWith('docs/')) record(OUT, { format: 'json', reproducibility: 'visual', command: 'node --no-warnings tools/docs/validation/robot-pdf-scale.ts', sources: rows.map((r) => r.pdf), tools: { sips: 'macOS sips' } });
for (const r of rows) console.log(r.error ? `${r.sheet}${r.bar ? ` (barra ${r.bar})` : ''}: ${r.error} FUERA` : `${r.sheet}${r.bar ? ` (barra ${r.bar})` : ''} ${r.scale}: escala gráfica ${r.measuredPaperMm} mm (nominal ${r.nominalPaperMm}, error ${r.errorMm}, ±${r.resolutionMm}) ${r.ok ? 'OK' : 'FUERA'}`);
if (rows.some((r) => !r.ok)) process.exitCode = 1;
