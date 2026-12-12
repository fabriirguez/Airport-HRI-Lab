// SVG sheet → A3 PDF (vector, Chrome print engine) + PNG preview. PNG previews are for reading on GitHub; the SVG/PDF
// are the technical documents. Uses the Playwright already in the repo's devDependencies (no new dependency).
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium, type Browser } from '@playwright/test';
import { abs } from '../lib/env.ts';

let browser: Browser | null = null;
async function getBrowser(): Promise<Browser> { return (browser ??= await chromium.launch({ channel: 'chrome' })); }
export async function closeBrowser(): Promise<void> { await browser?.close(); browser = null; }

const page = (svg: string) => `<!doctype html><html><head><meta charset="utf-8"><style>@page{size:420mm 297mm;margin:0}html,body{margin:0;padding:0;background:#fff}svg{display:block;width:420mm;height:297mm}</style></head><body>${svg.replace(/^<\?xml[^>]*>\s*/, '')}</body></html>`;

/** Writes `<base>.pdf` and `<base>.png` next to `<base>.svg`. Returns the PDF MediaBox in points. */
export async function exportSheet(svgPath: string, opts: { pngWidth?: number } = {}): Promise<{ pdf: string; png: string; mediaBox: number[] | null }> {
  const svg = readFileSync(abs(svgPath), 'utf8');
  const b = await getBrowser();
  const ctx = await b.newContext({ viewport: { width: 1587, height: 1123 }, deviceScaleFactor: (opts.pngWidth ?? 2400) / 1587 });
  const p = await ctx.newPage();
  await p.setContent(page(svg), { waitUntil: 'load' });
  const base = svgPath.replace(/\.svg$/, '');
  const pdf = await p.pdf({ width: '420mm', height: '297mm', printBackground: true, preferCSSPageSize: true, margin: { top: '0', right: '0', bottom: '0', left: '0' } });
  writeFileSync(abs(`${base}.pdf`), pdf);
  await p.screenshot({ path: abs(`${base}.png`), fullPage: false });
  await ctx.close();
  const mb = /\/MediaBox\s*\[\s*([\d.\s-]+)\]/.exec(pdf.toString('latin1'));
  return { pdf: `${base}.pdf`, png: `${base}.png`, mediaBox: mb ? mb[1]!.trim().split(/\s+/).map(Number) : null };
}
