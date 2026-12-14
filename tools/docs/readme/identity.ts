// E.1 · Visual identity of the repository, generated (nothing drawn by hand, nothing taken from third parties):
//   - the MARK: the front elevation of the real robot «Compañero», drawn from the per-part boxes that tools/docs/robot/
//     extract.ts measured on the real builder (docs/technical/robot/data/companero.geometry.json, mm), under the
//     undulating roof of T4 (colors of the scene's Y-shaped pillars) and over a guidance path that ends in a wait-zone
//     ring (blue of the scene's rings);
//   - the LOCKUP (mark + name) in a light and a dark version, for <picture> with prefers-color-scheme;
//   - the BADGES: local SVG, values read from docs/assets/readme/facts.json (facts.ts), nothing typed by hand;
//   - the PALETTE card used by docs/assets/readme/IDENTITY.md.
// Every color comes from the code: B_PALETTE (src/scene/robot/concepts/conceptB.ts), the sheet ink and title-block rule
// (tools/docs/sheet/sheet.ts) and the scene (src/scene/Terminal.tsx). Typography: the system sans-serif stack, as in the
// app's canvas labels and the sheets; no web font is loaded. Text lengths are fixed with textLength, so a different
// system font cannot overflow a badge.
// Usage: node --no-warnings tools/docs/readme/identity.ts
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { abs } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';
import { B_PALETTE } from '../../../src/scene/robot/concepts/conceptB.ts';
import { INK, ACCENT } from '../sheet/sheet.ts';

const DIR = 'docs/assets/readme', GEO = 'docs/technical/robot/data/companero.geometry.json', FACTS = `${DIR}/facts.json`;
const terminal = readFileSync(abs('src/scene/Terminal.tsx'), 'utf8');
const pick = (re: RegExp, what: string) => { const m = re.exec(terminal); if (!m) throw new Error(`Terminal.tsx: ${what} not found`); return m[1]!; };
/** colors read from the code, each with the place it comes from (IDENTITY.md shows the same list) */
export const PALETTE = {
  coral: { hex: B_PALETTE.accent, from: 'B_PALETTE.accent (robot ring, grip and pennant) = title-block rule of the sheets' },
  slate: { hex: B_PALETTE.base, from: 'B_PALETTE.base (robot plinth)' },
  shell: { hex: B_PALETTE.body, from: 'B_PALETTE.body (robot shell)' },
  screen: { hex: B_PALETTE.screenBg, from: 'B_PALETTE.screenBg (robot screens)' },
  ink: { hex: INK, from: 'INK (lines and text of the sheets)' },
  pillarFrom: { hex: pick(/COLUMN_FROM = new THREE\.Color\('(#[0-9a-f]{6})'\)/i, 'COLUMN_FROM'), from: 'COLUMN_FROM (Y-shaped pillars, first color of the gradient)' },
  pillarTo: { hex: pick(/COLUMN_TO = new THREE\.Color\('(#[0-9a-f]{6})'\)/i, 'COLUMN_TO'), from: 'COLUMN_TO (Y-shaped pillars, last color of the gradient)' },
  wayfinding: { hex: pick(/ringGeometry args=\{\[r - 0\.1, r, 48\]\} \/><meshBasicMaterial color="(#[0-9a-f]{6})"/i, 'wait-zone ring'), from: 'wait-zone ring of the floor (WaitZoneMark)' },
  arrive: { hex: B_PALETTE.arrive, from: 'B_PALETTE.arrive (arrival state)' },
  paused: { hex: B_PALETTE.paused, from: 'B_PALETTE.paused (paused and waiting states)' },
} as const;
if (PALETTE.coral.hex !== ACCENT) throw new Error('the sheet accent is no longer the robot accent');
const C = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, v.hex])) as Record<keyof typeof PALETTE, string>;
const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const n = (v: number) => String(Number(v.toFixed(1)));

// ---------------------------------------------------------------- the mark (model millimetres, front elevation)
type Box = { min: number[]; max: number[] };
const parts = Object.fromEntries((JSON.parse(readFileSync(abs(GEO), 'utf8')) as { meshes: Array<{ name: string; bboxWorldMm: Box }> }).meshes.map((m) => [m.name, m.bboxWorldMm]));
const need = (k: string) => { const b = parts[k]; if (!b) throw new Error(`${GEO}: no part «${k}»`); return b; };
// viewBox in mm: x −1300…1300, y from 2250 (top) to −350 (below the floor); SVG y grows downward
const Y = (y: number) => 2250 - y;
const rect = (b: Box, fill: string, r = 0, extra = '') => `<rect x="${n(b.min[0]!)}" y="${n(Y(b.max[1]!))}" width="${n(b.max[0]! - b.min[0]!)}" height="${n(b.max[1]! - b.min[1]!)}" rx="${n(r)}" fill="${fill}"${extra}/>`;
/** `outline`: a thin light outline of the slate parts, used only on dark backgrounds (the fills keep the real colors) */
function mark(stroke: string, outline?: string): string {
  const ol = outline ? ` stroke="${outline}" stroke-width="16"` : '';
  const flag = need('flagFront'), notch = 60;
  const fx0 = flag.min[0]!, fx1 = flag.max[0]!, fy0 = flag.min[1]!, fy1 = flag.max[1]!;
  // T4 roof: one undulating line, period 900 mm and amplitude 70 mm in the mark (stylized: the scene uses 13 ± 1.4 m, 18 m)
  const wave = Array.from({ length: 53 }, (_, i) => { const x = -1150 + i * 45; return `${i ? 'L' : 'M'}${n(x)} ${n(Y(2140 + 70 * Math.sin((2 * Math.PI * (x + 225)) / 900)))}`; }).join(' ');
  return `<defs><linearGradient id="roof" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="${C.pillarFrom}"/><stop offset="1" stop-color="${C.pillarTo}"/></linearGradient></defs>
  <path d="${wave}" fill="none" stroke="url(#roof)" stroke-width="80" stroke-linecap="round"/>
  <line x1="-1150" y1="${Y(-170)}" x2="700" y2="${Y(-170)}" stroke="${C.coral}" stroke-width="44" stroke-dasharray="90 70" stroke-linecap="round"/>
  <ellipse cx="960" cy="${Y(-170)}" rx="230" ry="80" fill="none" stroke="${C.wayfinding}" stroke-width="44"/>
  ${rect(need('pole'), C.slate, 8, ol)}
  <polygon points="${n(fx0)},${n(Y(fy1))} ${n(fx1)},${n(Y(fy1))} ${n(fx1)},${n(Y(fy0))} ${n((fx0 + fx1) / 2)},${n(Y(fy0 + notch))} ${n(fx0)},${n(Y(fy0))}" fill="${C.coral}"/>
  ${rect(need('body'), C.shell, 120, ` stroke="${stroke}" stroke-width="22"`)}
  ${rect(need('plinth'), C.slate, 70, ol)}
  ${rect(need('band'), C.coral, 18)}
  ${rect(need('bezel'), C.screen, 20)}
  <rect x="${n(need('frontScreen').min[0]!)}" y="${n(Y(need('frontScreen').max[1]!))}" width="${n(need('frontScreen').max[0]! - need('frontScreen').min[0]!)}" height="16" fill="${C.coral}"/>
  ${rect(need('helpGrip'), C.coral, 25)}
  ${rect(need('helpLabel'), C.screen, 6)}`;
}
const svg = (w: number, h: number, body: string, title: string, viewBox = `0 0 ${w} ${h}`) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${viewBox}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title>${body}</svg>\n`;

const files: Array<[string, string, string]> = []; // path, content, variant
const MARK_TITLE = 'Airport HRI Lab mark: the robot «Compañero» in front elevation, under the T4 roof wave, on a guidance path to a wait zone';
files.push([`${DIR}/mark.svg`, svg(256, 256, mark(C.slate), MARK_TITLE, '-1300 -100 2600 2600'), 'mark (square)']);
// the lockup in English (README.md) and in Spanish (README.es.md)
const TAGLINE = { en: 'Passenger–service robot interaction · research simulator', es: 'Interacción pasajero–robot de servicio · simulador de investigación' } as const;
for (const lang of ['en', 'es'] as const) for (const theme of ['light', 'dark'] as const) {
  const fg = theme === 'light' ? C.ink : C.shell, sub = theme === 'light' ? '#4a4f57' : '#b9bdc4';
  const body = `<svg x="0" y="0" width="168" height="168" viewBox="-1300 -100 2600 2600">${mark(C.slate, theme === 'dark' ? '#9aa0a8' : undefined)}</svg>
  <text x="184" y="78" font-family="${FONT}" font-size="50" font-weight="700" fill="${fg}" textLength="408" lengthAdjust="spacingAndGlyphs">Airport HRI Lab</text>
  <rect x="186" y="96" width="56" height="6" rx="3" fill="${C.coral}"/>
  <text x="184" y="132" font-family="${FONT}" font-size="19" fill="${sub}" textLength="${lang === 'en' ? 560 : 566}" lengthAdjust="spacingAndGlyphs">${TAGLINE[lang]}</text>`;
  files.push([`${DIR}/logo-${theme}${lang === 'es' ? '.es' : ''}.svg`, svg(760, 168, body, `Airport HRI Lab: ${TAGLINE[lang].replace(' · ', ', ')}`), `lockup · ${theme} theme · ${lang}`]);
}

// ---------------------------------------------------------------- badges
// approximate advance widths (Helvetica, units per 1000 em) for the initial estimate; textLength fixes the drawn width
const W: Record<string, number> = { 'á': 556, 'é': 556, 'í': 278, 'ó': 556, 'ú': 556, 'ñ': 556, ' ': 278, '·': 278, '–': 556, '/': 278, '.': 278, ',': 278, '-': 333, ':': 278, '(': 333, ')': 333, '≤': 584, '%': 889, '0': 556, I: 278, i: 222, l: 222, j: 222, f: 278, t: 278, r: 333, m: 833, w: 722, M: 833, W: 944 };
const width = (s: string, px: number) => [...s].reduce((a, ch) => a + (W[ch] ?? (/[A-Z]/.test(ch) ? 667 : 556)), 0) * px / 1000;
function badge(label: string, value: string, bg: string, dark: boolean): string {
  const px = 11, pad = 7, lw = Math.ceil(width(label, px)), vw = Math.ceil(width(value, px));
  const a = lw + 2 * pad, b = vw + 2 * pad, h = 22, fg = dark ? '#111111' : '#ffffff';
  const body = `<clipPath id="r"><rect width="${a + b}" height="${h}" rx="4"/></clipPath><g clip-path="url(#r)"><rect width="${a}" height="${h}" fill="${C.slate}"/><rect x="${a}" width="${b}" height="${h}" fill="${bg}"/></g>
  <g font-family="${FONT}" font-size="${px}"><text x="${pad}" y="15" fill="#ffffff" textLength="${lw}" lengthAdjust="spacingAndGlyphs">${esc(label)}</text><text x="${a + pad}" y="15" fill="${fg}" font-weight="600" textLength="${vw}" lengthAdjust="spacingAndGlyphs">${esc(value)}</text></g>`;
  return svg(a + b, h, body, `${label}: ${value}`);
}
const F = JSON.parse(readFileSync(abs(FACTS), 'utf8')) as {
  version: { tag: string; commit: string }; unitTests: { passed: number; total: number }; e2e: { passed: number; total: number; commit: string };
  performance: { p95MinMs: number; p95MaxMs: number; callsMax: number }; coverage: { covered: number; total: number }; architecture: { passed: number; total: number };
  sheets: { total: number }; decisions: { count: number };
};
const es = (v: number) => String(v).replace('.', ',');
/** id, background, dark text, then [label, value] in English and in Spanish */
const BADGES: Array<[string, string, boolean, [string, string], [string, string]]> = [
  ['version', C.coral, true, ['final version', `${F.version.tag} · ${F.version.commit}`], ['versión final', `${F.version.tag} · ${F.version.commit}`]],
  ['unit-tests', C.arrive, true, ['unit tests', `${F.unitTests.passed}/${F.unitTests.total} passed`], ['pruebas unitarias', `${F.unitTests.passed}/${F.unitTests.total} superadas`]],
  ['e2e-tests', C.arrive, true, ['end-to-end tests', `${F.e2e.passed}/${F.e2e.total} passed · ${F.e2e.commit}`], ['pruebas de extremo a extremo', `${F.e2e.passed}/${F.e2e.total} superadas · ${F.e2e.commit}`]],
  ['performance', C.paused, true, ['p95 frame time · M2', `${F.performance.p95MinMs}–${F.performance.p95MaxMs} ms`], ['p95 por fotograma · M2', `${es(F.performance.p95MinMs)}–${es(F.performance.p95MaxMs)} ms`]],
  ['doc-coverage', C.wayfinding, false, ['documentation coverage', `${F.coverage.covered}/${F.coverage.total} visible elements`], ['cobertura documental', `${F.coverage.covered}/${F.coverage.total} elementos visibles`]],
  ['architecture', C.wayfinding, false, ['architecture checks', `${F.architecture.passed}/${F.architecture.total}`], ['comprobaciones de arquitectura', `${F.architecture.passed}/${F.architecture.total}`]],
  ['sheets', C.wayfinding, false, ['technical drawings', `${F.sheets.total} A3 sheets`], ['planos técnicos', `${F.sheets.total} láminas A3`]],
  ['participants', '#c9ccd1', true, ['HRI study with participants', 'not conducted'], ['estudio HRI con participantes', 'no realizado']],
  ['license', C.screen, false, ['license', 'all rights reserved'], ['licencia', 'todos los derechos reservados']],
];
for (const [id, bg, dark, en, sp] of BADGES) {
  files.push([`${DIR}/badges/${id}.svg`, badge(en[0], en[1], bg, dark), `badge · ${en[0]}: ${en[1]}`]);
  files.push([`${DIR}/badges/es/${id}.svg`, badge(sp[0], sp[1], bg, dark), `badge (Spanish) · ${sp[0]}: ${sp[1]}`]);
}

// ---------------------------------------------------------------- palette card (own white background: readable in both themes)
const swatches = Object.entries(PALETTE);
const card = swatches.map(([k, v], i) => { const x = 16 + (i % 5) * 148, y = 16 + Math.floor(i / 5) * 92;
  return `<rect x="${x}" y="${y}" width="132" height="44" rx="6" fill="${v.hex}" stroke="#d0d3d8"/><text x="${x}" y="${y + 62}" font-family="${FONT}" font-size="12" font-weight="600" fill="${C.ink}">${k}</text><text x="${x}" y="${y + 78}" font-family="${FONT}" font-size="12" fill="#4a4f57">${v.hex}</text>`; }).join('');
files.push([`${DIR}/palette.svg`, svg(756, 200, `<rect width="756" height="200" rx="10" fill="#ffffff"/>${card}`, `Airport HRI Lab palette: ${swatches.map(([k, v]) => `${k} ${v.hex}`).join(', ')}`), 'palette card']);

mkdirSync(abs(`${DIR}/badges/es`), { recursive: true });
for (const [p, content, variant] of files) {
  writeFileSync(abs(p), content);
  record(p, { format: 'svg', reproducibility: 'geometric', command: 'node --no-warnings tools/docs/readme/identity.ts', variant, sources: ['tools/docs/readme/identity.ts', GEO, 'src/scene/robot/concepts/conceptB.ts', 'src/scene/Terminal.tsx', 'tools/docs/sheet/sheet.ts', ...(p.includes('/badges/') ? [FACTS] : [])], limitations: ['System sans-serif fonts: the glyph shapes depend on the viewer; textLength keeps the text widths.'] });
}
console.log(`${files.length} files in ${DIR}: ${files.map(([p]) => p.split('/').slice(3).join('/')).join(', ')}`);
