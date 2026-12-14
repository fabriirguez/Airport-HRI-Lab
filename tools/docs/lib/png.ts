// F.3 · PNG reading without dependencies: chunks, text metadata, removal of the text chunks, and a hash of the DECODED
// pixels, so that «same pixels» does not depend on how the encoder compressed, filtered or stored the image.
// F.3.1 (Codex review of F.3, F3R-7…F3R-10): every image is resolved to its real colors before it is hashed or compared:
// RGBA, 16 bits per sample (8-bit samples × 257), palette indices looked up in PLTE and tRNS, grey and color keys of tRNS
// turned into alpha, sub-byte samples unpacked (the padding bits of a row are ignored). Two files that display the same
// colors hash the same; a change of palette or transparency is a change of pixels. The text of tEXt, zTXt and iTXt is
// decoded (zTXt and compressed iTXt inflated). Not interlaced.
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
/** keyword and decoded text of every tEXt, zTXt and iTXt chunk (and tIME); a value that cannot be decoded is reported as
 *  «(undecodable)» rather than skipped */
export function textMetadata(b: Buffer): Array<{ chunk: string; keyword: string; value: string }> {
  return chunks(b).filter((c) => TEXT_CHUNKS.has(c.type)).map((c) => {
    if (c.type === 'tIME') return { chunk: 'tIME', keyword: 'tIME', value: `${c.data.readUInt16BE(0)}-${c.data[2]}-${c.data[3]} ${c.data[4]}:${c.data[5]}:${c.data[6]}` };
    const z = c.data.indexOf(0), keyword = c.data.toString('latin1', 0, z);
    try {
      if (c.type === 'tEXt') return { chunk: c.type, keyword, value: c.data.toString('latin1', z + 1) };
      if (c.type === 'zTXt') return { chunk: c.type, keyword, value: inflateSync(c.data.subarray(z + 2)).toString('latin1') };
      // iTXt: keyword \0 flag method language \0 translated keyword \0 text (UTF-8, inflated when flag = 1)
      const flag = c.data[z + 1], lang = c.data.indexOf(0, z + 3), tk = c.data.indexOf(0, lang + 1), text = c.data.subarray(tk + 1);
      return { chunk: c.type, keyword, value: (flag === 1 ? inflateSync(text) : text).toString('utf8') };
    } catch { return { chunk: c.type, keyword, value: '(undecodable)' }; }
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
function unfilter(b: Buffer): { width: number; height: number; colorType: number; bitDepth: number; channels: number; stride: number; data: Buffer; cs: Chunk[] } {
  const cs = chunks(b), ih = cs.find((c) => c.type === 'IHDR')!.data;
  const width = ih.readUInt32BE(0), height = ih.readUInt32BE(4), bitDepth = ih[8]!, colorType = ih[9]!, interlace = ih[12]!;
  if (interlace !== 0) throw new Error('interlaced PNG not supported');
  const channels = ({ 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 } as Record<number, number>)[colorType];
  const depthOk = colorType === 3 ? [1, 2, 4, 8].includes(bitDepth) : colorType === 0 ? [1, 2, 4, 8, 16].includes(bitDepth) : [8, 16].includes(bitDepth);
  if (!channels || !depthOk) throw new Error(`PNG color type ${colorType}, depth ${bitDepth} not supported`);
  const bpp = Math.max(1, (channels * bitDepth) >> 3), stride = Math.ceil((width * channels * bitDepth) / 8);
  const raw = inflateSync(Buffer.concat(cs.filter((c) => c.type === 'IDAT').map((c) => c.data)));
  if (raw.length !== height * (stride + 1)) throw new Error('IDAT size does not match the header');
  const out = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)]!, src = y * (stride + 1) + 1, row = y * stride, prev = row - stride;
    if (f > 4) throw new Error(`unknown PNG filter ${f}`);
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? out[row + x - bpp]! : 0, up = y > 0 ? out[prev + x]! : 0, c = x >= bpp && y > 0 ? out[prev + x - bpp]! : 0, v = raw[src + x]!;
      out[row + x] = (f === 0 ? v : f === 1 ? v + a : f === 2 ? v + up : f === 3 ? v + ((a + up) >> 1) : v + paeth(a, up, c)) & 0xff;
    }
  }
  return { width, height, colorType, bitDepth, channels, stride, data: out, cs };
}
/** the image resolved to RGBA, 16 bits per sample, row after row (what the file displays, whatever its storage) */
export function decode(b: Buffer): { width: number; height: number; colorType: number; bitDepth: number; rgba: Uint16Array } {
  const u = unfilter(b), { width, height, colorType, bitDepth, channels, stride, data } = u;
  const plte = u.cs.find((c) => c.type === 'PLTE')?.data, trns = u.cs.find((c) => c.type === 'tRNS')?.data;
  if (colorType === 3 && !plte) throw new Error('palette image without PLTE');
  const max = (1 << bitDepth) - 1, to16 = (v: number) => (bitDepth === 16 ? v : Math.round((v * 65535) / max));
  /** sample k (0-based, counted in samples) of row y, at the file's depth */
  const sample = (y: number, k: number): number => {
    const row = y * stride;
    if (bitDepth === 16) return data.readUInt16BE(row + k * 2);
    if (bitDepth === 8) return data[row + k]!;
    const bit = k * bitDepth, byte = data[row + (bit >> 3)]!, shift = 8 - bitDepth - (bit & 7);
    return (byte >> shift) & max;
  };
  const keyGrey = colorType === 0 && trns ? trns.readUInt16BE(0) : null;
  const keyRgb = colorType === 2 && trns ? [trns.readUInt16BE(0), trns.readUInt16BE(2), trns.readUInt16BE(4)] : null;
  const rgba = new Uint16Array(width * height * 4);
  for (let y = 0, o = 0; y < height; y++) {
    for (let x = 0; x < width; x++, o += 4) {
      const k = x * channels;
      if (colorType === 3) {
        const i = sample(y, k);
        if (i * 3 + 2 >= plte!.length) throw new Error(`palette index ${i} out of range`);
        rgba[o] = plte![i * 3]! * 257; rgba[o + 1] = plte![i * 3 + 1]! * 257; rgba[o + 2] = plte![i * 3 + 2]! * 257;
        rgba[o + 3] = (trns && i < trns.length ? trns[i]! : 255) * 257;
      } else if (colorType === 0 || colorType === 4) {
        const g = sample(y, k), a = colorType === 4 ? to16(sample(y, k + 1)) : keyGrey !== null && g === keyGrey ? 0 : 65535;
        rgba[o] = rgba[o + 1] = rgba[o + 2] = to16(g); rgba[o + 3] = a;
      } else {
        const r = sample(y, k), g = sample(y, k + 1), bl = sample(y, k + 2);
        rgba[o] = to16(r); rgba[o + 1] = to16(g); rgba[o + 2] = to16(bl);
        rgba[o + 3] = colorType === 6 ? to16(sample(y, k + 3)) : keyRgb && r === keyRgb[0] && g === keyRgb[1] && bl === keyRgb[2] ? 0 : 65535;
      }
    }
  }
  return { width, height, colorType, bitDepth, rgba };
}
/** width, height, color type and bit depth, and the SHA-256 of the resolved RGBA pixels (with the size) */
export function pixelHash(b: Buffer): { width: number; height: number; colorType: number; bitDepth: number; sha256: string } {
  const d = decode(b), h = createHash('sha256').update(`${d.width}x${d.height}:`);
  h.update(Buffer.from(d.rgba.buffer, d.rgba.byteOffset, d.rgba.byteLength));
  return { width: d.width, height: d.height, colorType: d.colorType, bitDepth: d.bitDepth, sha256: h.digest('hex') };
}
/** two images of the same size: share of differing RGBA samples, and the largest and mean difference on an 8-bit scale */
export function pixelDiff(a: Buffer, b: Buffer): { sameSize: boolean; differingShare?: number; maxDelta?: number; meanDelta?: number } {
  const x = decode(a), y = decode(b);
  if (x.width !== y.width || x.height !== y.height) return { sameSize: false };
  let n = 0, max = 0, sum = 0;
  for (let i = 0; i < x.rgba.length; i++) { const d = Math.abs(x.rgba[i]! - y.rgba[i]!) / 257; if (d) { n++; sum += d; if (d > max) max = d; } }
  return { sameSize: true, differingShare: n / x.rgba.length, maxDelta: Math.round(max * 100) / 100, meanDelta: sum / x.rgba.length };
}

// F.3.1 (F3R-10) · what counts as personal or as Blender's in a text chunk
/** a personal folder: macOS (/Users/name, /var/folders), Linux (/home/name), Windows (C:\Users\name, C:/Users/name) */
export const LOCAL_PATH = /\/Users\/[^/\s"']+|\/home\/[^/\s"']+|\/(?:private\/)?var\/folders\/|[A-Za-z]:[\\/]+(?:Users|Documents and Settings)[\\/]+[^\\/\s"']+/i;
/** the keywords Blender writes when its render stamps are on */
export const BLENDER_STAMP_KEYS = new Set(['File', 'Date', 'Time', 'Frame', 'FrameRange', 'Camera', 'Lens', 'Scene', 'RenderTime', 'Marker', 'Memory', 'Hostname', 'Note', 'Strip']);
/** Blender's metadata: its RenderTime keyword, or at least three of its stamp keywords; a lone date is not enough */
export const isBlenderMetadata = (keywords: string[]): boolean => keywords.includes('RenderTime') || new Set(keywords.filter((k) => BLENDER_STAMP_KEYS.has(k))).size >= 3;
