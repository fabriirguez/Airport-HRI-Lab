// A3 technical sheet standard of Airport HRI Lab (docs branch). SVG in millimetres: viewBox 0 0 420 297.
// Frame per ISO 5457 (20 mm filing margin on the left, 10 mm elsewhere), title block 180 mm wide at the bottom right
// (ISO 7200 fields), line types per ISO 128-2 (wide 0.5 / narrow 0.25), lettering approximating ISO 3098 type B with
// system sans-serif fonts. Everything is deterministic: no generation time inside the drawing (the revision date is
// part of the sheet metadata).
export const A3 = { w: 420, h: 297 } as const;
export const FRAME = { x0: 20, y0: 10, x1: 410, y1: 287 } as const;
export const TB = { w: 180, h: 56, x: FRAME.x1 - 180, y: FRAME.y1 - 56 } as const;
export const LW = { wide: 0.5, narrow: 0.25, thin: 0.18 } as const;
export const FONT = 'Helvetica, Arial, sans-serif';
export const INK = '#111111';
export const ACCENT = '#ff6a4d'; // Compañero accent (B_PALETTE.accent), used only for the title-block rule

export interface SheetMeta {
  id: string; title: string; /** no longer drawn (English-only title block); kept so callers compile */ titleEn?: string; subtitle?: string;
  revision: string; revisionDate: string;
  /** e.g. '1:10'; 'not to scale' when views are not to a printable scale */ scale: string;
  units: 'mm' | 'm'; projection: 'first-angle' | null;
  sourceGeometry: string[]; sourceCommit: string; script: string;
  sheetNo: number; sheetCount: number;
  notes?: string[];
  /** T4 sheets carry the mandatory disclaimer */ disclaimer?: string;
  /** notes to the LEFT of the title block (bottom band) instead of above it: frees the right column for wide plans */ notesLeft?: boolean;
}

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const f = (n: number, d = 3) => Number(n.toFixed(d)).toString();

export function text(x: number, y: number, s: string, o: { size?: number; anchor?: 'start' | 'middle' | 'end'; weight?: number; fill?: string; rotate?: number; italic?: boolean; family?: string } = {}): string {
  const tr = o.rotate ? ` transform="rotate(${o.rotate} ${f(x)} ${f(y)})"` : '';
  return `<text x="${f(x)}" y="${f(y)}" font-family="${o.family ?? FONT}" font-size="${o.size ?? 2.5}" text-anchor="${o.anchor ?? 'start'}"${o.weight ? ` font-weight="${o.weight}"` : ''}${o.italic ? ' font-style="italic"' : ''} fill="${o.fill ?? INK}"${tr}>${esc(s)}</text>`;
}
export const line = (x1: number, y1: number, x2: number, y2: number, w: number = LW.narrow, extra = '') => `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${INK}" stroke-width="${w}"${extra}/>`;
export const rect = (x: number, y: number, w: number, h: number, sw: number = LW.narrow, fill = 'none') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${fill}" stroke="${INK}" stroke-width="${sw}"/>`;

/** ISO 128-2 line types as stroke-dasharray (mm, for the narrow width). */
export const DASH = { visible: '', hidden: '3 1.5', centre: '8 1.5 1 1.5', phantom: '8 1.5 1 1.5 1 1.5', dimension: '' } as const;

/** ISO 5456-2 first-angle projection symbol (truncated cone: trapezoid on the left, circles on the right). */
export function firstAngleSymbol(x: number, y: number, s = 1): string {
  const h = 6 * s, l = 7 * s, d1 = 3 * s;
  return `<g stroke="${INK}" stroke-width="${LW.narrow}" fill="none">
    <polygon points="${f(x)},${f(y - d1 / 2)} ${f(x + l)},${f(y - h / 2)} ${f(x + l)},${f(y + h / 2)} ${f(x)},${f(y + d1 / 2)}"/>
    ${line(x - 1 * s, y, x + l + 1 * s, y, LW.thin, ` stroke-dasharray="${DASH.centre}"`)}
    <circle cx="${f(x + l + 6 * s)}" cy="${f(y)}" r="${f(h / 2)}"/><circle cx="${f(x + l + 6 * s)}" cy="${f(y)}" r="${f(d1 / 2)}"/>
  </g>`;
}

/** Graphic scale bar: `modelLength` in model units, drawn at `scale` (e.g. 10 for 1:10, with model units = mm). */
export function scaleBar(x: number, y: number, modelLength: number, scaleDen: number, units: 'mm' | 'm', divisions = 5): string {
  const toMm = units === 'm' ? 1000 : 1;
  const len = (modelLength * toMm) / scaleDen; // paper mm
  const step = len / divisions;
  let s = `<g data-role="scale-bar" data-model-length="${modelLength}" data-units="${units}" data-scale="1:${scaleDen}" data-paper-mm="${f(len)}">`;
  for (let i = 0; i < divisions; i++) s += `<rect x="${f(x + i * step)}" y="${f(y)}" width="${f(step)}" height="1.6" fill="${i % 2 ? '#ffffff' : INK}" stroke="${INK}" stroke-width="${LW.thin}"/>`;
  for (let i = 0; i <= divisions; i++) s += text(x + i * step, y - 1.2, f((modelLength / divisions) * i, 2), { size: 2, anchor: 'middle' });
  s += text(x + len + 2, y + 1.5, `${units} · 1:${scaleDen}`, { size: 2.2 });
  return s + '</g>';
}

function titleBlock(m: SheetMeta): string {
  const { x, y, w, h } = TB;
  const r = [y, y + 9, y + 20, y + 28, y + 36, y + 44, y + h];
  let s = `<g data-role="title-block">${rect(x, y, w, h, LW.wide, '#ffffff')}`;
  s += `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="1.6" fill="${ACCENT}"/>`;
  for (const ry of r.slice(1, -1)) s += line(x, ry, x + w, ry);
  // row 1: project
  s += text(x + 3, y + 6.6, 'AIRPORT HRI LAB', { size: 4, weight: 700 }) + text(x + 56, y + 6.6, 'Engineering documentation', { size: 2.4 });
  // row 2: title
  s += text(x + 3, y + 14.5, m.title, { size: 4.2, weight: 700 });
  // row 3: id / revision / date / sheet
  const c3 = [x, x + 50, x + 80, x + 125, x + w];
  for (const cx of c3.slice(1, -1)) s += line(cx, r[2]!, cx, r[3]!);
  // F.2 (F-V04): field captions 2.2 mm (were 1.8 mm, 5.1 pt); (F-V02) a value too long for its cell keeps its main part in
  // bold and sets the parenthesized qualifier in regular 2.2 mm text after it, so that it never crosses the divider
  const CAPTION = 2.2;
  const lab = (cx: number, ry: number, l: string, v: string, size = 3.4, cellW = Infinity) => {
    const cap = text(cx + 2, ry + 2.6, l, { size: CAPTION });
    const q = /^(.*?)\s+(\(.*\))$/.exec(v);
    if (q && v.length * 0.62 * size > cellW - 4) {
      const mainW = q[1]!.length * 0.62 * size + 1.5;
      return cap + text(cx + 2, ry + 6.9, q[1]!, { size, weight: 700 }) + text(cx + 2 + mainW, ry + 6.9, q[2]!, { size: 2.2 });
    }
    return cap + text(cx + 2, ry + 6.9, v, { size, weight: 700 });
  };
  s += lab(c3[0]!, r[2]!, 'Drawing', m.id, 4.2) + lab(c3[1]!, r[2]!, 'Revision', m.revision) + lab(c3[2]!, r[2]!, 'Revision date', m.revisionDate) + lab(c3[3]!, r[2]!, 'Sheet', `${m.sheetNo} / ${m.sheetCount}`);
  // row 4: scale / units / format / projection
  const c4 = [x, x + 50, x + 80, x + 105, x + w];
  for (const cx of c4.slice(1, -1)) s += line(cx, r[3]!, cx, r[4]!);
  s += lab(c4[0]!, r[3]!, 'Scale', m.scale, 3.4, c4[1]! - c4[0]!) + lab(c4[1]!, r[3]!, 'Units', m.units) + lab(c4[2]!, r[3]!, 'Format', 'A3');
  s += text(c4[3]! + 2, r[3]! + 2.6, m.projection ? 'Projection ISO 5456-2 · first angle' : 'Projection', { size: CAPTION });
  s += m.projection ? firstAngleSymbol(c4[3]! + 52, r[3]! + 5.0, 0.75) : text(c4[3]! + 2, r[3]! + 6.9, '—', { size: 3 });
  // row 5: geometry source
  s += text(x + 2, r[4]! + 2.6, 'Geometry source', { size: CAPTION }) + text(x + 2, r[4]! + 6.6, m.sourceGeometry.join(' · '), { size: 2.2 });
  // row 6: provenance
  s += text(x + 2, r[5]! + 2.6, `Source commit ${m.sourceCommit} · generated by ${m.script}`, { size: CAPTION });
  s += text(x + 2, r[5]! + 6.4, 'Human review: pending · All rights reserved · Airport HRI Lab', { size: CAPTION });
  return s + '</g>';
}

function notesBlock(m: SheetMeta): string {
  const notes = [...(m.notes ?? [])];
  if (notes.length === 0) return '';
  if (m.notesLeft) {
    const x = FRAME.x0 + 3, w = TB.x - FRAME.x0 - 6, chars = Math.floor((NOTE_CHARS * (w - 4)) / 176), y = TB.y + 1;
    let s = `<g data-role="notes">${rect(x, y, w, TB.h - 2, LW.narrow, '#ffffff')}` + text(x + 2, y + 4.4, 'NOTES', { size: 2.4, weight: 700 });
    let cy = y + 8.6;
    notes.forEach((t, i) => { wrap(`${i + 1}. ${t}`, chars).forEach((ln, j) => { s += text(x + (j ? 5 : 2), cy, ln, { size: 2.2 }); cy += 3.3; }); });
    if (cy - 3.3 > y + TB.h - 3) throw new Error(`notes of ${m.id} overflow the left notes box`);
    return s + '</g>';
  }
  const lineH = 3.3, h = 7 + notes.reduce((n, t, i) => n + wrap(`${i + 1}. ${t}`, NOTE_CHARS).length, 0) * lineH;
  const x = TB.x, y = TB.y - h - 2;
  let s = `<g data-role="notes">${rect(x, y, TB.w, h, LW.narrow, '#ffffff')}` + text(x + 2, y + 4.4, 'NOTES', { size: 2.4, weight: 700 });
  let cy = y + 8.6;
  notes.forEach((t, i) => { wrap(`${i + 1}. ${t}`, NOTE_CHARS).forEach((ln, j) => { s += text(x + (j ? 5 : 2), cy, ln, { size: 2.2 }); cy += lineH; }); });
  return s + '</g>';
}

/** Characters per note line: 2.2 mm Helvetica averages ≈ 1.2 mm per character across the 176 mm of the notes box. */
export const NOTE_CHARS = 128;
/** Naive word wrap by character count. */
export function wrap(t: string, n: number): string[] {
  const out: string[] = []; let cur = '';
  for (const w of t.split(' ')) { if ((cur + ' ' + w).trim().length > n) { out.push(cur.trim()); cur = w; } else cur += ' ' + w; }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
export const notesHeight = (m: SheetMeta) => (m.notes?.length ? 7 + m.notes.reduce((n, t, i) => n + wrap(`${i + 1}. ${t}`, NOTE_CHARS).length, 0) * 3.3 + 2 : 0);

/** Complete A3 sheet: frame, centring marks, optional disclaimer band, notes, title block and the drawing content. */
export function sheet(m: SheetMeta, content: string): string {
  const { x0, y0, x1, y1 } = FRAME;
  const marks = [[A3.w / 2, 0, A3.w / 2, y0], [A3.w / 2, y1, A3.w / 2, A3.h], [0, A3.h / 2, x0, A3.h / 2], [x1, A3.h / 2, A3.w, A3.h / 2]].map(([a, b, c, d]) => line(a!, b!, c!, d!, LW.wide)).join('');
  const disc = m.disclaimer ? `<g data-role="disclaimer">${rect(x0 + 4, y0 + 3, 200, 6, LW.narrow, '#fff4f0')}${text(x0 + 6, y0 + 7.2, m.disclaimer, { size: 2.4, weight: 700 })}</g>` : '';
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${A3.w}mm" height="${A3.h}mm" viewBox="0 0 ${A3.w} ${A3.h}" data-sheet="${esc(m.id)}" data-revision="${esc(m.revision)}" data-scale="${esc(m.scale)}" data-units="${m.units}" data-source-commit="${esc(m.sourceCommit)}">
<title>${esc(`${m.id} · ${m.title}`)}</title>
<rect x="0" y="0" width="${A3.w}" height="${A3.h}" fill="#ffffff"/>
${rect(x0, y0, x1 - x0, y1 - y0, LW.wide)}
${marks}
${disc}
<g data-role="drawing">${content}</g>
${notesBlock(m)}
${titleBlock(m)}
</svg>
`;
}
