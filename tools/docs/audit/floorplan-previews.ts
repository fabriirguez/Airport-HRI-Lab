// D.4 · Audit item «the PNGs of docs/floorplans/ were generated outside the repository without a recorded step»: each PNG
// is compared with its SVG (the source written by tools/floorplan/*.ts), rasterised here in Chrome at the PNG's own pixel
// size. Nothing is regenerated or overwritten: the result records how far each committed PNG is from a raster of its SVG,
// and the PNGs enter the manifest as 'visual' previews of their SVG with that measured provenance.
// Usage: node --no-warnings tools/docs/audit/floorplan-previews.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { abs, git } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';

const OUT = 'docs/technical/validation/floorplan-previews.json';
const PAIRS = [
  ['docs/floorplans/t4-p2-checkin-plan.png', 'docs/floorplans/t4-p2-checkin-plan.svg', 'tools/floorplan/render.ts'],
  ['docs/floorplans/t4-p2-checkin-routes.png', 'docs/floorplans/t4-p2-checkin-routes.svg', 'tools/floorplan/figure.ts'],
  ['docs/floorplans/comparison/t4-p2-comparison.png', 'docs/floorplans/comparison/t4-p2-comparison.svg', 'tools/floorplan/compare.ts'],
  ['docs/floorplans/comparison/t4-p2-proposal-C-figure.png', 'docs/floorplans/comparison/t4-p2-proposal-C-figure.svg', 'tools/floorplan/proposal.ts'],
] as const;

const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage();
const rows = [];
for (const [png, svg, generator] of PAIRS) {
  const r = await p.evaluate(async ([pngB64, svgText]) => {
    const load = (src: string) => new Promise<HTMLImageElement>((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
    const a = await load(`data:image/png;base64,${pngB64}`);
    const s = await load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText)}`);
    const W = a.naturalWidth, H = a.naturalHeight;
    const px = (img: HTMLImageElement) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(img, 0, 0, W, H); return x.getImageData(0, 0, W, H).data; };
    const A = px(a), S = px(s); let sum = 0, diff = 0, inkA = 0, inkS = 0, inkBoth = 0;
    for (let i = 0; i < A.length; i += 4) {
      const ga = (A[i]! + A[i + 1]! + A[i + 2]!) / 3, gs = (S[i]! + S[i + 1]! + S[i + 2]!) / 3, d = Math.abs(ga - gs);
      sum += d; if (d > 48) diff++;
      const ia = ga < 200, is = gs < 200; if (ia) inkA++; if (is) inkS++; if (ia && is) inkBoth++;
    }
    const n = A.length / 4;
    return { width: W, height: H, svgAspect: s.naturalWidth / s.naturalHeight, pngAspect: W / H, meanAbsDiff: sum / n, pixelsDifferingOver48: diff / n, inkIoU: inkBoth / (inkA + inkS - inkBoth) };
  }, [readFileSync(abs(png)).toString('base64'), readFileSync(abs(svg), 'utf8')] as const);
  const lastCommit = git('log', '-1', '--format=%h %ad', '--date=short', '--', png);
  rows.push({ png, svg, generator, lastCommit, ...r, meanAbsDiff: Number(r.meanAbsDiff.toFixed(2)), pixelsDifferingOver48: Number(r.pixelsDifferingOver48.toFixed(4)), inkIoU: Number(r.inkIoU.toFixed(4)), svgAspect: Number(r.svgAspect.toFixed(4)), pngAspect: Number(r.pngAspect.toFixed(4)) });
}
await b.close();
writeFileSync(abs(OUT), JSON.stringify({
  note: 'Vistas previas PNG de docs/floorplans/ rasterizadas fuera del repositorio antes de la documentación de ingeniería (paso no registrado). Se comparan, sin regenerarlas, con su SVG rasterizado aquí en Chrome al tamaño del PNG: diferencia media de gris (0–255), fracción de píxeles con diferencia > 48 e IoU de la tinta (gris < 200). El SVG es la fuente y lo escribe el generador indicado.',
  rows,
}, null, 2) + '\n');
record(OUT, { format: 'json', reproducibility: 'visual', command: 'node --no-warnings tools/docs/audit/floorplan-previews.ts', sources: ['tools/docs/audit/floorplan-previews.ts', ...PAIRS.flatMap(([a, s]) => [a, s])], limitations: ['La rasterización depende de las fuentes instaladas; el PNG original se hizo con una herramienta y unas fuentes no registradas.'] });
for (const r of rows) console.log(`${r.png} · ${r.width}×${r.height} · aspecto PNG ${r.pngAspect} / SVG ${r.svgAspect} · dif. media ${r.meanAbsDiff} · píxeles distintos ${(100 * r.pixelsDifferingOver48).toFixed(2)} % · IoU tinta ${r.inkIoU}`);
