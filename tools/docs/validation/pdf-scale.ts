// Verifies the PRINTED scale of a PDF sheet: rasterises page 1 with macOS `sips` at a known resolution, then measures
// the distance between the outer edges of a drawn reference (calibration square or scale bar) along one row.
// No third-party image library: sips writes an uncompressed BMP, parsed here.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { abs } from '../lib/env.ts';

export interface Raster { w: number; h: number; dark(x: number, y: number): boolean }
// The page BMP (≈ 52 MB at 4961 px) is read into memory and its temporary folder deleted at once; the last page is kept
// in memory so that several measurements of the same PDF rasterize it only once.
let last: { key: string; r: Raster } | null = null;
export function rasterisePdf(pdf: string, widthPx: number): Raster {
  const key = `${abs(pdf)}|${widthPx}`;
  if (last?.key === key) return last.r;
  const dir = mkdtempSync(join(tmpdir(), 'hri-pdf-')), out = join(dir, 'page.bmp');
  let b: Buffer;
  try { execFileSync('sips', ['-s', 'format', 'bmp', '-Z', String(widthPx), abs(pdf), '--out', out], { stdio: 'ignore' }); b = readFileSync(out); } finally { rmSync(dir, { recursive: true, force: true }); }
  const off = b.readUInt32LE(10), w = b.readInt32LE(18), hh = b.readInt32LE(22), bpp = b.readUInt16LE(28);
  const h = Math.abs(hh), bytes = bpp / 8, stride = Math.ceil((w * bytes) / 4) * 4;
  const r: Raster = { w, h, dark(x, y) { const row = hh > 0 ? h - 1 - y : y; const i = off + row * stride + x * bytes; return (b[i]! + b[i + 1]! + b[i + 2]!) / 3 < 128; } };
  last = { key, r };
  return r;
}

/** Measures, on the row at `yMm` (paper mm from the top), the distance in paper mm between the first dark pixel after
 *  `fromMm` and the last dark pixel before `toMm`, minus one stroke width (outer edge to outer edge → centre to centre). */
export function measureSpan(pdf: string, pageWidthMm: number, yMm: number, fromMm: number, toMm: number, widthPx = 4961): { pxPerMm: number; spanMm: number } {
  const r = rasterisePdf(pdf, widthPx), pxPerMm = r.w / pageWidthMm, y = Math.round(yMm * pxPerMm);
  let first = -1, last = -1;
  for (let x = Math.round(fromMm * pxPerMm); x <= Math.round(toMm * pxPerMm); x++) if (r.dark(x, y)) { if (first < 0) first = x; last = x; }
  // stroke thickness at the first edge
  let t = 0; while (first + t < r.w && r.dark(first + t, y)) t++;
  return { pxPerMm, spanMm: (last - first + 1 - t) / pxPerMm };
}

/** Outer extent (first to last dark pixel) along a row, in paper mm: for filled references such as scale bars. */
export function measureOuter(pdf: string, pageWidthMm: number, yMm: number, fromMm: number, toMm: number, widthPx = 4961): { pxPerMm: number; spanMm: number } {
  const r = rasterisePdf(pdf, widthPx), pxPerMm = r.w / pageWidthMm, y = Math.round(yMm * pxPerMm);
  let first = -1, last = -1;
  for (let x = Math.round(fromMm * pxPerMm); x <= Math.round(toMm * pxPerMm); x++) if (r.dark(x, y)) { if (first < 0) first = x; last = x; }
  return { pxPerMm, spanMm: first < 0 ? 0 : (last - first + 1) / pxPerMm }; // no dark pixel → 0 mm
}
