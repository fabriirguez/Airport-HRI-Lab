// Drawing primitives for the A3 sheets: placing a hidden-line view at a print scale, ISO 129 dimensions, leaders,
// balloons, view labels and tables. All coordinates in paper millimetres; model coordinates in metres.
import type { HlrResult, Pt } from '../lib/hlr.ts';
import { DASH, f, INK, LW, line, rect, text } from './sheet.ts';

export interface Placed { ox: number; oy: number; k: number; X: (x: number) => number; Y: (y: number) => number; r: HlrResult }
/** k = paper mm per model metre (1:10 → 100). (ox, oy) = paper position of the model point (0, 0) of the view. */
export function place(r: HlrResult, ox: number, oy: number, k: number): Placed {
  return { ox, oy, k, r, X: (x) => ox + x * k, Y: (y) => oy - y * k };
}
const path = (p: Placed, ls: Pt[][]) => ls.map((l) => 'M' + l.map((q) => `${f(p.X(q[0]), 3)},${f(p.Y(q[1]), 3)}`).join('L')).join('');
export function drawView(p: Placed, o: { hidden?: boolean; phantom?: boolean; lw?: number; cutLw?: number } = {}): string {
  let s = `<g data-role="view">`;
  if (o.hidden !== false && p.r.hidden.length) s += `<path d="${path(p, p.r.hidden)}" fill="none" stroke="${INK}" stroke-width="${LW.narrow}" stroke-dasharray="${DASH.hidden}" stroke-linecap="butt" data-line="hidden"/>`;
  if (o.phantom !== false && p.r.phantom.length) s += `<path d="${path(p, p.r.phantom)}" fill="none" stroke="${INK}" stroke-width="${LW.narrow}" stroke-dasharray="${DASH.phantom}" data-line="phantom"/>`;
  s += `<path d="${path(p, p.r.visible)}" fill="none" stroke="${INK}" stroke-width="${o.lw ?? LW.wide}" stroke-linejoin="round" stroke-linecap="round" data-line="visible"/>`;
  if (p.r.cut?.length) s += `<path d="${path(p, p.r.cut)}" fill="none" stroke="${INK}" stroke-width="${o.cutLw ?? 0.7}" stroke-linejoin="round" stroke-linecap="round" data-line="cut"/>`;
  return s + '</g>';
}
export function centreLine(x1: number, y1: number, x2: number, y2: number): string { return line(x1, y1, x2, y2, LW.narrow, ` stroke-dasharray="${DASH.centre}"`); }

function arrow(x: number, y: number, dx: number, dy: number): string {
  const L = 2.5, W = 0.45, n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n;
  return `<polygon points="${f(x)},${f(y)} ${f(x - ux * L - uy * W)},${f(y - uy * L + ux * W)} ${f(x - ux * L + uy * W)},${f(y - uy * L - ux * W)}" fill="${INK}"/>`;
}
/** Horizontal dimension between paper x1 and x2 at paper height yd; extension lines from the feature heights ya/yb. */
export function dimH(x1: number, x2: number, yd: number, ya: number, yb: number, label: string, o: { textSide?: 'above' | 'below' } = {}): string {
  const gap = 1, over = 2, sgnA = yd < ya ? -1 : 1, sgnB = yd < yb ? -1 : 1;
  let s = '<g data-role="dimension">';
  s += line(x1, ya + sgnA * gap, x1, yd + sgnA * over, LW.thin) + line(x2, yb + sgnB * gap, x2, yd + sgnB * over, LW.thin);
  s += line(x1, yd, x2, yd, LW.thin) + arrow(x1, yd, x1 - x2, 0) + arrow(x2, yd, x2 - x1, 0);
  s += text((x1 + x2) / 2, yd + (o.textSide === 'below' ? 3.4 : -1), label, { size: 2.5, anchor: 'middle' });
  return s + '</g>';
}
/** Vertical dimension between paper y1 and y2 at paper x xd; extension lines from the feature x positions xa/xb. */
export function dimV(y1: number, y2: number, xd: number, xa: number, xb: number, label: string): string {
  const gap = 1, over = 2, sgnA = xd < xa ? -1 : 1, sgnB = xd < xb ? -1 : 1;
  let s = '<g data-role="dimension">';
  s += line(xa + sgnA * gap, y1, xd + sgnA * over, y1, LW.thin) + line(xb + sgnB * gap, y2, xd + sgnB * over, y2, LW.thin);
  s += line(xd, y1, xd, y2, LW.thin) + arrow(xd, y1, 0, y1 - y2) + arrow(xd, y2, 0, y2 - y1);
  s += text(xd - 1, (y1 + y2) / 2, label, { size: 2.5, anchor: 'middle', rotate: -90 });
  return s + '</g>';
}
/** Leader with a text label (narrow line, dot on the feature). */
export function leader(x: number, y: number, tx: number, ty: number, label: string, anchor: 'start' | 'end' = 'start'): string {
  return `<g data-role="leader"><circle cx="${f(x)}" cy="${f(y)}" r="0.45" fill="${INK}"/>${line(x, y, tx, ty, LW.thin)}${line(tx, ty, tx + (anchor === 'start' ? 3 : -3), ty, LW.thin)}${text(tx + (anchor === 'start' ? 4 : -4), ty + 0.9, label, { size: 2.4, anchor })}</g>`;
}
/** Part balloon (ISO 6433): circle with the item number and a leader to the part. */
export function balloon(n: string, cx: number, cy: number, x: number, y: number): string {
  const r = 3.2, d = Math.hypot(x - cx, y - cy) || 1;
  return `<g data-role="balloon"><circle cx="${f(cx)}" cy="${f(cy)}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="${LW.narrow}"/>${text(cx, cy + 1.1, n, { size: 3, anchor: 'middle', weight: 700 })}${line(cx + ((x - cx) / d) * r, cy + ((y - cy) / d) * r, x, y, LW.thin)}<circle cx="${f(x)}" cy="${f(y)}" r="0.5" fill="${INK}"/></g>`;
}
export function viewLabel(x: number, y: number, title: string, sub?: string): string {
  return text(x, y, title, { size: 3.2, weight: 700, anchor: 'middle' }) + (sub ? text(x, y + 3.6, sub, { size: 2.2, anchor: 'middle', italic: true }) : '');
}
/** Simple table: column widths in mm, first row = header. Returns the svg and its height. */
export function table(x: number, y: number, widths: number[], rows: string[][], o: { size?: number; rowH?: number } = {}): { svg: string; h: number } {
  const size = o.size ?? 2.2, rowH = o.rowH ?? 4.6, W = widths.reduce((a, b) => a + b, 0);
  let s = `<g data-role="table">${rect(x, y, W, rowH * rows.length, LW.narrow, '#ffffff')}`;
  rows.forEach((r, i) => {
    const yy = y + i * rowH;
    if (i === 0) s += `<rect x="${f(x)}" y="${f(yy)}" width="${f(W)}" height="${f(rowH)}" fill="#eceae5"/>`;
    if (i > 0) s += line(x, yy, x + W, yy, LW.thin);
    let xx = x;
    r.forEach((c, j) => { s += text(xx + 1.2, yy + rowH * 0.68, c, { size, weight: i === 0 ? 700 : undefined }); xx += widths[j]!; if (j < r.length - 1) s += line(xx, y, xx, y + rowH * rows.length, LW.thin); });
  });
  return { svg: s + '</g>', h: rowH * rows.length };
}
/** Embedded raster image (base64 data URI) with a thin frame. */
export function image(x: number, y: number, w: number, h: number, dataUri: string, frame = true): string {
  return `<image x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" href="${dataUri}" preserveAspectRatio="xMidYMid meet"/>${frame ? rect(x, y, w, h, LW.thin) : ''}`;
}
