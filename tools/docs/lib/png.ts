// F.3 · PNG reading without dependencies: chunks, text metadata, removal of the text chunks, and a hash of the DECODED
// pixels (IDAT inflated and unfiltered), so that «same pixels» does not depend on how the encoder compressed or filtered
// the image. Supports what the documentation produces: 8-bit and 16-bit, grey, grey+alpha, RGB, RGBA and palette (the
// palette and transparency entries are part of the pixel hash), not interlaced.
import { createHash } from 'node:crypto';
import { inflateSync } from 'node:zlib';

const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
/** text metadata chunks (and the modification time), the only ones removed */
export const TEXT_CHUNKS = new Set(['tEXt', 'iTXt', 'zTXt', 'tIME']);
export interface Chunk { type: string; data: Buffer; raw: Buffer }

export function chunks(b: Buffer): Chunk[] {
  if (!b.subarray(0, 8).equals(SIGNATURE)) throw new Error('not a PNG file');
  const out: Chunk[] = [];
  for (let i = 8; i < b.length;) {
    const n = b.readUInt32BE(i), type = b.toString('latin1', i + 4, i + 8);
    out.push({ type, data: b.subarray(i + 8, i + 8 + n), raw: b.subarray(i, i + 12 + n) });
    i += 12 + n;
    if (type === 'IEND') break;
  }
  return out;
}
/** keyword → value of the tEXt chunks; iTXt and zTXt are listed by keyword with their compressed value omitted */
export function textMetadata(b: Buffer): Array<{ chunk: string; keyword: string; value: string | null }> {
  return chunks(b).filter((c) => TEXT_CHUNKS.has(c.type)).map((c) => {
    if (c.type === 'tIME') return { chunk: 'tIME', keyword: 'tIME', value: `${c.data.readUInt16BE(0)}-${c.data[2]}-${c.data[3]} ${c.data[4]}:${c.data[5]}:${c.data[6]}` };
    const z = c.data.indexOf(0), keyword = c.data.toString('latin1', 0, z);
    return { chunk: c.type, keyword, value: c.type === 'tEXt' ? c.data.toString('latin1', z + 1) : null };
  });
}
/** the same file without its text chunks: every other chunk is copied byte for byte (IDAT included) */
export function stripText(b: Buffer): Buffer {
  return Buffer.concat([SIGNATURE, ...chunks(b).filter((c) => !TEXT_CHUNKS.has(c.type)).map((c) => c.raw)]);
}

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}
/** the unfiltered scanlines, with what is needed to read them */
export function decode(b: Buffer): { width: number; height: number; colorType: number; bitDepth: number; channels: number; stride: number; data: Buffer; ihdr: Buffer; extra: Buffer[] } {
  const cs = chunks(b), ih = cs.find((c) => c.type === 'IHDR')!.data;
  const width = ih.readUInt32BE(0), height = ih.readUInt32BE(4), bitDepth = ih[8]!, colorType = ih[9]!, interlace = ih[12]!;
  if (interlace !== 0) throw new Error('interlaced PNG not supported');
  const channels = ({ 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 } as Record<number, number>)[colorType];
  if (!channels || (bitDepth !== 8 && bitDepth !== 16 && !(colorType === 3 && bitDepth <= 8))) throw new Error(`PNG color type ${colorType}, depth ${bitDepth} not supported`);
  const bpp = Math.max(1, (channels * bitDepth) >> 3), stride = Math.ceil((width * channels * bitDepth) / 8);
  const raw = inflateSync(Buffer.concat(cs.filter((c) => c.type === 'IDAT').map((c) => c.data)));
  if (raw.length !== height * (stride + 1)) throw new Error('IDAT size does not match the header');
  const out = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)]!, src = y * (stride + 1) + 1, row = y * stride, prev = row - stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? out[row + x - bpp]! : 0, up = y > 0 ? out[prev + x]! : 0, c = x >= bpp && y > 0 ? out[prev + x - bpp]! : 0, v = raw[src + x]!;
      out[row + x] = (f === 0 ? v : f === 1 ? v + a : f === 2 ? v + up : f === 3 ? v + ((a + up) >> 1) : f === 4 ? v + paeth(a, up, c) : NaN) & 0xff;
      if (f > 4) throw new Error(`unknown PNG filter ${f}`);
    }
  }
  const extra = ['PLTE', 'tRNS'].flatMap((t) => { const c = cs.find((x) => x.type === t); return c ? [Buffer.concat([Buffer.from(t, 'latin1'), c.data])] : []; });
  return { width, height, colorType, bitDepth, channels, stride, data: out, ihdr: ih.subarray(0, 13), extra };
}
/** width, height, color type and bit depth, and the SHA-256 of the unfiltered scanlines (plus PLTE and tRNS if present) */
export function pixelHash(b: Buffer): { width: number; height: number; colorType: number; bitDepth: number; sha256: string } {
  const d = decode(b), h = createHash('sha256').update(d.ihdr).update(d.data);
  for (const e of d.extra) h.update(e);
  return { width: d.width, height: d.height, colorType: d.colorType, bitDepth: d.bitDepth, sha256: h.digest('hex') };
}
/** two images of the same size and format: share of differing samples and the largest difference of one sample (8-bit) */
export function pixelDiff(a: Buffer, b: Buffer): { sameSize: boolean; differingShare?: number; maxDelta?: number; meanDelta?: number } {
  const x = decode(a), y = decode(b);
  if (x.width !== y.width || x.height !== y.height || x.colorType !== y.colorType || x.bitDepth !== y.bitDepth) return { sameSize: false };
  let n = 0, max = 0, sum = 0;
  for (let i = 0; i < x.data.length; i++) { const d = Math.abs(x.data[i]! - y.data[i]!); if (d) { n++; sum += d; if (d > max) max = d; } }
  return { sameSize: true, differingShare: n / x.data.length, maxDelta: max, meanDelta: sum / x.data.length };
}
