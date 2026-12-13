// F.2 · Layout and legibility check of the A3 sheets (the 22 sheets and the template TPL-000), measured on the SVG drawn
// by Chrome (getBBox and the transformation of every text). For each sheet it reports:
//   - text outside the page or the drawing frame;
//   - pairs of texts that overlap (more than 0.3 mm in both directions);
//   - title-block texts that cross a cell divider (the title block draws its cells with lines, so a long value can run
//     into the next cell; this is what F-V02 found in ROB-005 and the earlier check did not see);
//   - texts that start inside a rectangle (notes box, table cell, legend) and end beyond it;
//   - the effective height of every text in mm (font-size times the scale of its transformation) and in pt (1 mm =
//     2.835 pt), with the smallest per role (title block, notes, drawing, embedded diagram) and the area of the embedded
//     diagram relative to the drawing area.
// Every check covers the texts of embedded diagrams (ROB-008) too: F.2 review (F2R-6) found that they were measured for
// height but left out of the other checks. Before the sheets, a synthetic sheet with an embedded diagram (two overlapping
// texts, a label wider than its box, a text beyond the frame) is measured; the run fails if any of them is not reported.
// Writes docs/technical/validation/sheet-layout.json (or --out). Exit 1 if any sheet has text out of the page or frame,
// an overlap, a title-block crossing or a box overflow, unless it is listed in --accept (none by default).
// Usage: node --no-warnings tools/docs/validation/sheet-layout.ts [--out <json>] [--dir <folder with the SVG of a run>]
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { abs } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';

const arg = (k: string) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : undefined; };
const OUT = arg('--out') ?? 'docs/technical/validation/sheet-layout.json';
export const SHEETS: Record<string, string> = {
  ...Object.fromEntries(readdirSync(abs('docs/technical/robot/sheets')).filter((f) => /^ROB-\d{3}\.svg$/.test(f)).map((f) => [f.slice(0, -4), `docs/technical/robot/sheets/${f}`])),
  'VAL-ROB-001': 'docs/technical/validation/robot/VAL-ROB-001.svg',
  ...Object.fromEntries(readdirSync(abs('docs/technical/t4/sheets')).filter((f) => /^T4-\d{3}\.svg$/.test(f)).map((f) => [f.slice(0, -4), `docs/technical/t4/sheets/${f}`])),
  'TPL-000': 'docs/technical/validation/TPL-000-plantilla.svg',
};

interface Measured {
  texts: number; outOfPage: string[]; outOfFrame: string[]; overlaps: string[]; titleCellCrossings: string[]; boxOverflow: string[];
  minHeightMm: Record<string, number>; below2mm: Record<string, number>; below2_5mm: Record<string, number>; smallest: Array<{ s: string; role: string; mm: number }>;
  diagram: { areaShareOfDrawing: number; minTextMm: number } | null;
}
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1700, height: 1250 } });
async function measure(svg: string): Promise<Measured> {
  await page.setContent(`<html><body style="margin:0">${svg}</body></html>`);
  return page.evaluate(() => {
    const root = document.querySelector('svg')!;
    // getScreenCTM on both sides: getCTM stops at the nearest viewport, which for an embedded <svg> is not the sheet
    const rootInv = root.getScreenCTM()!.inverse();
    const toUser = (el: SVGGraphicsElement) => {
      const bb = el.getBBox(), r = rootInv.multiply(el.getScreenCTM()!);
      const pts = [[bb.x, bb.y], [bb.x + bb.width, bb.y], [bb.x, bb.y + bb.height], [bb.x + bb.width, bb.y + bb.height]].map(([x, y]) => new DOMPoint(x, y).matrixTransform(r));
      const xs = pts.map((q) => q.x), ys = pts.map((q) => q.y);
      return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys), scale: Math.sqrt(Math.abs(r.a * r.d - r.b * r.c)) };
    };
    const nested = (el: Element) => el.closest('svg') !== root;
    const all = Array.from(root.querySelectorAll('text')).filter((t) => !t.closest('foreignObject') && (t.textContent ?? '').trim() !== '');
    const texts = all.map((t) => {
      const u = toUser(t), fs = parseFloat(getComputedStyle(t).fontSize) || parseFloat(t.getAttribute('font-size') ?? '0');
      const role = nested(t) ? 'diagram' : t.closest('[data-role]')?.getAttribute('data-role') ?? 'drawing';
      return { s: (t.textContent ?? '').trim(), ...u, mm: fs * u.scale, role, nested: nested(t) };
    });
    const rectOf = (sel: string) => { const g = root.querySelector(sel); const r = g?.querySelector('rect') as SVGGraphicsElement | null; return r ? toUser(r) : null; };
    const frame = (() => { const rs = Array.from(root.querySelectorAll(':scope > rect, :scope > g > rect')).map((r) => toUser(r as SVGGraphicsElement)).filter((r) => r.x1 - r.x0 > 380 && r.y1 - r.y0 > 260 && r.x0 > 1); return rs.sort((a, b) => (a.x1 - a.x0) - (b.x1 - b.x0))[0] ?? null; })();
    const outOfPage = texts.filter((t) => t.x0 < 0 || t.y0 < 0 || t.x1 > 420 || t.y1 > 297).map((t) => t.s.slice(0, 60));
    const outOfFrame = frame ? texts.filter((t) => t.x0 < frame.x0 - 0.2 || t.y0 < frame.y0 - 0.2 || t.x1 > frame.x1 + 0.2 || t.y1 > frame.y1 + 0.2).map((t) => `${t.s.slice(0, 60)} (${t.x0.toFixed(1)}–${t.x1.toFixed(1)}, ${t.y0.toFixed(1)}–${t.y1.toFixed(1)})`) : [];
    const overlaps: string[] = [];
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i]!, c = texts[j]!, w = Math.min(a.x1, c.x1) - Math.max(a.x0, c.x0), h = Math.min(a.y1, c.y1) - Math.max(a.y0, c.y0);
      if (w > 0.3 && h > 0.3) overlaps.push(`«${a.s.slice(0, 40)}» × «${c.s.slice(0, 40)}» (${w.toFixed(1)} × ${h.toFixed(1)} mm)`);
    }
    // title block: vertical dividers drawn as lines inside the title-block group
    const tb = root.querySelector('[data-role="title-block"]');
    const dividers = tb ? Array.from(tb.querySelectorAll('line')).map((l) => toUser(l as SVGGraphicsElement)).filter((l) => l.x1 - l.x0 < 0.05 && l.y1 - l.y0 > 1) : [];
    const titleCellCrossings = texts.filter((t) => t.role === 'title-block').flatMap((t) => dividers.filter((d) => d.x0 > t.x0 + 0.2 && d.x0 < t.x1 - 0.05 && Math.min(t.y1, d.y1) - Math.max(t.y0, d.y0) > 0.3).map((d) => `«${t.s.slice(0, 50)}» crosses the divider at x = ${d.x0.toFixed(1)} mm (text ends at ${t.x1.toFixed(1)})`));
    // a text that starts inside a rectangle and ends beyond its right edge (notes box, table cells, legends, the nodes of
    // an embedded diagram)
    const rects = Array.from(root.querySelectorAll('rect')).map((r) => toUser(r as SVGGraphicsElement)).filter((r) => r.x1 - r.x0 > 2 && r.y1 - r.y0 > 2 && !(r.x0 <= 1 && r.y0 <= 1));
    const boxOverflow = texts.flatMap((t) => {
      const px = t.x0 + 0.2, py = (t.y0 + t.y1) / 2;
      const c = rects.filter((r) => px >= r.x0 && px <= r.x1 && py >= r.y0 && py <= r.y1).sort((a, b) => (a.x1 - a.x0) * (a.y1 - a.y0) - (b.x1 - b.x0) * (b.y1 - b.y0))[0];
      return c && t.x1 > c.x1 + 0.3 ? [`«${t.s.slice(0, 50)}» ends ${(t.x1 - c.x1).toFixed(1)} mm past its box`] : [];
    });
    const roles = [...new Set(texts.map((t) => t.role))];
    const minHeightMm = Object.fromEntries(roles.map((r) => [r, Math.min(...texts.filter((t) => t.role === r).map((t) => t.mm))]));
    const below2mm = Object.fromEntries(roles.map((r) => [r, texts.filter((t) => t.role === r && t.mm < 2 - 1e-6).length]));
    const below2_5mm = Object.fromEntries(roles.map((r) => [r, texts.filter((t) => t.role === r && t.mm < 2.5 - 1e-6).length]));
    const smallest = [...texts].sort((a, b) => a.mm - b.mm).slice(0, 6).map((t) => ({ s: t.s.slice(0, 50), role: t.role, mm: Math.round(t.mm * 100) / 100 }));
    const inner = root.querySelector('svg svg') as SVGGraphicsElement | null;
    let diagram = null;
    if (inner && frame) {
      const d = toUser(inner), drawingH = (tb ? toUser(tb as SVGGraphicsElement).y0 : frame.y1) - frame.y0;
      const dts = texts.filter((t) => t.nested);
      diagram = { areaShareOfDrawing: Math.round((((d.x1 - d.x0) * (d.y1 - d.y0)) / ((frame.x1 - frame.x0) * drawingH)) * 1000) / 1000, minTextMm: dts.length ? Math.round(Math.min(...dts.map((t) => t.mm)) * 100) / 100 : 0 };
    }
    return { texts: texts.length, outOfPage, outOfFrame, overlaps, titleCellCrossings, boxOverflow, minHeightMm, below2mm, below2_5mm, smallest, diagram };
  });
}

// the synthetic sheet: every problem it holds is inside an embedded <svg> (scale 0.5) and must be reported
const FIXTURE = `<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297"><rect x="10" y="10" width="400" height="277" fill="none" stroke="#000"/>`
  + `<svg x="50" y="50" width="100" height="50" viewBox="0 0 200 100"><text x="10" y="20" font-size="6">overlap A</text><text x="12" y="21" font-size="6">overlap B</text>`
  + `<rect x="100" y="40" width="20" height="10" fill="none" stroke="#000"/><text x="102" y="47" font-size="6">a label wider than its box</text></svg>`
  + `<svg x="380" y="200" width="100" height="50" viewBox="0 0 100 50"><text x="5" y="20" font-size="5">beyond the frame</text></svg></svg>`;
const dir = arg('--dir');
const fx = await measure(FIXTURE).catch(async (e) => { await browser.close(); throw e; });
const selfTest = { overlaps: fx.overlaps, boxOverflow: fx.boxOverflow, outOfFrame: fx.outOfFrame, ok: fx.overlaps.some((o) => o.includes('overlap A')) && fx.boxOverflow.some((o) => o.includes('a label wider')) && fx.outOfFrame.some((o) => o.includes('beyond the frame')) };
console.log(`${selfTest.ok ? 'OK  ' : 'FAIL'} self-test (embedded diagram) · overlaps ${fx.overlaps.length} · box ${fx.boxOverflow.length} · frame ${fx.outOfFrame.length}`);
const rows: Array<{ sheet: string; file: string } & Measured & { problems: number }> = [];
try {
  for (const [id, file] of Object.entries(SHEETS).sort()) {
    const m = await measure(readFileSync(dir ? join(dir, file.split('/').pop()!) : abs(file), 'utf8'));
    const problems = m.outOfPage.length + m.outOfFrame.length + m.overlaps.length + m.titleCellCrossings.length + m.boxOverflow.length;
    rows.push({ sheet: id, file, ...m, problems });
    const min = Math.min(...Object.values(m.minHeightMm));
    console.log(`${problems ? 'FAIL' : 'OK  '} ${id.padEnd(12)} texts ${String(m.texts).padStart(4)} · min ${min.toFixed(2)} mm (${(min * 2.835).toFixed(1)} pt) · <2 mm ${Object.values(m.below2mm).reduce((a, b) => a + b, 0)} · overlaps ${m.overlaps.length} · title-cell ${m.titleCellCrossings.length} · box ${m.boxOverflow.length} · frame ${m.outOfFrame.length}${m.diagram ? ` · diagram ${(m.diagram.areaShareOfDrawing * 100).toFixed(0)} % of the drawing area, text ≥ ${m.diagram.minTextMm} mm` : ''}`);
    for (const p of [...m.overlaps, ...m.titleCellCrossings, ...m.boxOverflow, ...m.outOfFrame, ...m.outOfPage]) console.log(`     ${p}`);
  }
} finally { await browser.close(); }
const failing = rows.filter((r) => r.problems > 0).map((r) => r.sheet);
writeFileSync(abs(OUT), JSON.stringify({ note: 'Layout and legibility of the A3 sheets measured in Chrome on their SVG (tools/docs/validation/sheet-layout.ts). Heights are effective text heights in mm (font-size × scale); 1 mm = 2.835 pt. «diagram» = an embedded diagram (ROB-008). Every check covers the texts of the embedded diagram (F2R-6); «selfTest» is a synthetic sheet whose problems, all inside an embedded diagram, must be reported.', selfTest, sheets: rows.length, failing, rows }, null, 2) + '\n');
if (!arg('--out')) record(OUT, { format: 'json', reproducibility: 'visual', command: 'node --no-warnings tools/docs/validation/sheet-layout.ts', sources: ['tools/docs/validation/sheet-layout.ts', ...Object.values(SHEETS)], limitations: ['Text boxes come from the font Chrome uses on this machine; the PDF uses the same browser.'] });
console.log(`${rows.length - failing.length}/${rows.length} sheets without layout problems${failing.length ? ` · with problems: ${failing.join(', ')}` : ''}`);
if (failing.length || !selfTest.ok) process.exitCode = 1;
