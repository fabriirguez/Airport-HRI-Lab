// Block 8 (review of 9266fc0): measures the RENDERED colours of the robot's front screen in a close-up (inspection view,
// «Pantalla del robot de cerca»): screen background, title text, button fill and button text, with the WCAG contrast.
import type { Page } from '@playwright/test';
export interface ScreenColours { screenBg: number[]; titleText: number[]; buttonBg: number[] | null; buttonText: number[] | null; bigLetter: number[] | null; titleContrast: number; buttonContrast: number | null; bigContrast: number | null }
/** `kind`: 'buttons' = the screen shows buttons (white text on the button fill); 'big' = a large destination letter on the screen background. */
export const measureRobotScreen = (p: Page, kind: 'buttons' | 'big') => p.evaluate((kind): ScreenColours => {
  const c = document.querySelector('canvas')!; const w = c.width, h = c.height;
  const o = document.createElement('canvas'); o.width = w; o.height = h; const g = o.getContext('2d')!; g.drawImage(c, 0, 0);
  const d = g.getImageData(0, 0, w, h).data;
  const px = (x: number, y: number) => { const i = (y * w + x) * 4; return [d[i]!, d[i + 1]!, d[i + 2]!]; };
  const lum = ([r, gg, b]: number[]) => { const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r!) + 0.7152 * f(gg!) + 0.0722 * f(b!); };
  const cr = (a: number[], b: number[]) => { const la = lum(a), lb = lum(b); return Math.round(((Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)) * 100) / 100; };
  const mode = (cols: number[][]) => { const m = new Map<string, number>(); for (const q of cols) { const k = q.map((v) => v >> 1).join(','); m.set(k, (m.get(k) ?? 0) + 1); } const k = [...m.entries()].sort((a, b) => b[1] - a[1])[0]![0]; return k.split(',').map((v) => Number(v) * 2 + 1); };
  // the screen: the largest dark area around the centre column
  let x0 = w, y0 = h, x1 = 0, y1 = 0; const dark: number[][] = [];
  // central band only: the close-up puts the screen in the middle; signs above the robot are excluded
  for (let y = Math.floor(h * 0.25); y < h * 0.75; y++) for (let x = Math.floor(w * 0.3); x < w * 0.7; x++) { const q = px(x, y); if (Math.max(...q) < 40) { dark.push(q); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
  const screenBg = mode(dark);
  const red: number[][] = []; let bx0 = w, by0 = h, bx1 = 0, by1 = 0;
  const whiteTop: number[][] = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const q = px(x, y); if (q[0]! - Math.max(q[1]!, q[2]!) > 60 && y > y0 + (y1 - y0) * 0.1) { red.push(q); bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); } if (y < y0 + (y1 - y0) * 0.35 && Math.min(...q) > 150) whiteTop.push(q); }
  const p90 = (cols: number[][]) => cols.sort((a, b) => lum(a) - lum(b))[Math.floor(cols.length * 0.99)]!;
  const titleText = p90(whiteTop);
  if (kind === 'big') { const sat: number[][] = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const q = px(x, y); if (Math.max(...q) - Math.min(...q) > 80) sat.push(q); } const big = sat.length > 50 ? mode(sat) : null; return { screenBg, titleText, buttonBg: null, buttonText: null, bigLetter: big, titleContrast: cr(titleText, screenBg), buttonContrast: null, bigContrast: big ? cr(big, screenBg) : null }; }
  if (red.length < 50) return { screenBg, titleText, buttonBg: null, buttonText: null, bigLetter: null, titleContrast: cr(titleText, screenBg), buttonContrast: null, bigContrast: null };
  const buttonBg = mode(red); const inBtn: number[][] = [];
  for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) { const q = px(x, y); if (Math.min(...q) > 150) inBtn.push(q); }
  const buttonText = p90(inBtn);
  return { screenBg, titleText, buttonBg, buttonText, bigLetter: null, titleContrast: cr(titleText, screenBg), buttonContrast: cr(buttonText, buttonBg), bigContrast: null };
}, kind);
