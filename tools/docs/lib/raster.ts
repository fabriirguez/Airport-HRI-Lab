// Binary masks from PNG files (validation): macOS sips converts to BMP, read here without image dependencies.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { abs } from './env.ts';

export interface Img { w: number; h: number; on(x: number, y: number): boolean }
/** Dark pixels (mean of RGB < 128) are "on". */
export function readMask(png: string): Img {
  const dir = mkdtempSync(join(tmpdir(), 'hri-mask-')), out = join(dir, 'm.bmp');
  let b: Buffer;
  try { execFileSync('sips', ['-s', 'format', 'bmp', abs(png), '--out', out], { stdio: 'ignore' }); b = readFileSync(out); } finally { rmSync(dir, { recursive: true, force: true }); } const off = b.readUInt32LE(10), w = b.readInt32LE(18), hh = b.readInt32LE(22), bpp = b.readUInt16LE(28);
  const h = Math.abs(hh), bytes = bpp / 8, stride = Math.ceil((w * bytes) / 4) * 4;
  const px = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) { const row = hh > 0 ? h - 1 - y : y; for (let x = 0; x < w; x++) { const i = off + row * stride + x * bytes; px[y * w + x] = (b[i]! + b[i + 1]! + b[i + 2]!) / 3 < 128 ? 1 : 0; } }
  return { w, h, on: (x, y) => x >= 0 && y >= 0 && x < w && y < h && px[y * w + x] === 1 };
}
export function iou(a: Img, b: Img): { iou: number; a: number; b: number; inter: number } {
  let i = 0, u = 0, na = 0, nb = 0;
  for (let y = 0; y < Math.max(a.h, b.h); y++) for (let x = 0; x < Math.max(a.w, b.w); x++) { const p = a.on(x, y), q = b.on(x, y); if (p) na++; if (q) nb++; if (p && q) i++; if (p || q) u++; }
  return { iou: u ? i / u : 1, a: na, b: nb, inter: i };
}
