// C · T4 sheets T4-001…T4-011. Drawings come from the REAL scene (hidden-line views of the geometry GLB exported from
// <Terminal> in C, tools/docs/t4/browser.ts), the floorplan JSON, the check-in configuration and the navigation computed
// with the simulator's own code (tools/docs/t4/data.ts). T4-001/T4-010 use only OWN measurements of T-12 (no image).
// Usage: node --no-warnings tools/docs/t4/sheets.ts [T4-001 T4-002 …]   (default: all)
import * as THREE from 'three';
import { closeBrowser } from '../sheet/export.ts';
import { lineOf } from '../lib/env.ts';
import { FRAME, INK, LW, line, rect, scaleBar, text, f, DASH } from '../sheet/sheet.ts';
import { centreLine, dimH, dimV, drawView, image, leader, place, table, viewLabel } from '../sheet/draw.ts';
import { crop, hatchRect, m3, sourceConst, groupBox, jpegUri, m1, m2, meshBox, meta, northArrow, pngUri, scene, SCENE_SRC, shapePath, V, view, writeRaster, writeSheet } from './common.ts';
import { hiddenLines } from '../lib/hlr.ts';
import { hlrInput, loadSceneGlb } from './scene.ts';
import { navigation, t12Schematic, gridStats, gridDiff, MEASUREMENTS, SCALE, NAV_SOURCES, ROUTES_REF, type ScenarioKey } from './data.ts';
import { record } from '../lib/manifest.ts';
import { PATHS } from '../lib/sources.ts';
import { readFileSync } from 'node:fs';
import { abs } from '../lib/env.ts';
import { cellCenter, type Grid } from '../../../src/sim/nav/grid.ts';
import { pointInShape } from '../../../src/sim/world/geometry.ts';
import { DEFAULT_MISSION_PARAMS } from '../../../src/sim/mission/mission.ts';
import type { PlanElement } from '../../../src/sim/world/floorplan.ts';

const want = new Set(process.argv.slice(2));
const run = (id: string) => want.size === 0 || want.has(id);
const { plan, checkin, nav } = navigation();
const gridDiffs = { robot: gridDiff(nav.ab.robotGrid, nav.facturacion.robotGrid), passenger: gridDiff(nav.ab.passengerGrid, nav.facturacion.passengerGrid) };
const routesRef = JSON.parse(readFileSync(abs(ROUTES_REF), 'utf8')) as { routes: Record<string, { robotM: number; passengerM: number }> };
const el = (id: string) => { const e = plan.elements.find((x) => x.id === id); if (!e) throw new Error(id); return e; };
const R = (id: string) => { const s = el(id).shape; if (s.kind !== 'rect') throw new Error(id); return s; };
const C = (id: string) => { const s = el(id).shape; if (s.kind !== 'circle') throw new Error(id); return s; };
const PROV: Record<string, { fill: string; label: string }> = {
  'documented-relative': { fill: '#d9e6f2', label: 'Documentada (proporciones medidas en T-12/T-13/T-14)' },
  didactic: { fill: '#fbdcc4', label: 'Didáctica (decisión de diseño de la simulación)' },
  mixed: { fill: '#e4d7f1', label: 'Mixta (situación aproximada de una fuente + ajuste didáctico)' },
};
const ROOF_BASE = sourceConst('src/scene/Terminal.tsx', 'ROOF_BASE'), ROOF_AMPLITUDE = sourceConst('src/scene/Terminal.tsx', 'ROOF_AMPLITUDE');
const DESK = sourceConst('src/scene/Checkin.tsx', 'DESK', true);
const roofY = (x: number) => ROOF_BASE + ROOF_AMPLITUDE * Math.cos((2 * Math.PI * (x - 6)) / 18); // = Terminal.tsx L15
const CUT_H = 1.5; // plan cut height (m)
const planCut = (k: ScenarioKey) => view(k, V.top, { key: 'cut1.5', keep: (m) => m.top !== 'roof', clip: { point: [0, CUT_H, 0], normal: [0, -1, 0] } });
const dot = (x: number, y: number, r = 0.7) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${INK}"/>`;
const cross = (x: number, y: number, s = 1.6) => line(x - s, y, x + s, y, LW.narrow) + line(x, y - s, x, y + s, LW.narrow);
function legend(x: number, y: number, rows: Array<[string, string]>, title = 'LEYENDA'): string {
  let s = `<g data-role="legend">${text(x, y, title, { size: 2.4, weight: 700 })}`;
  rows.forEach(([sym, label], i) => { s += sym.replace(/\{x\}/g, f(x)).replace(/\{y\}/g, f(y + 3 + i * 5)) + text(x + 9, y + 5.6 + i * 5, label, { size: 2.1 }); });
  return s + '</g>';
}
const swatch = (fill: string, stroke = INK) => `<rect x="{x}" y="{y}" width="7" height="3.6" fill="${fill}" stroke="${stroke}" stroke-width="${LW.thin}"/>`;
const lineSym = (w: number, dash = '', color = INK) => `<line x1="{x}" y1="{y}" x2="{x}" y2="{y}" data-sym="1" stroke="${color}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
// line symbols: draw a 7 mm horizontal stroke centred in the swatch cell
const fixSym = (s: string) => s.replace(/<line x1="([\d.]+)" y1="([\d.]+)" x2="[\d.]+" y2="[\d.]+" data-sym="1"/g, (_m, x, y) => `<line x1="${x}" y1="${f(Number(y) + 1.8)}" x2="${f(Number(x) + 7)}" y2="${f(Number(y) + 1.8)}"`);

// ------------------------------------------------------------------------------------------------ T4-001
if (run('T4-001')) {
  const t = t12Schematic(), k = 1; // 1:1000 → 1 mm per m
  const ox = 42, oy = 64, X = (x: number) => ox + x * k, Y = (y: number) => oy + y * k;
  let c = '';
  // hall outline (wall centre lines) and core band with the accesses as openings
  c += rect(X(0), Y(0), t.hall.length * k, t.hall.depth * k, LW.wide);
  const acc = [...t.accesses].sort((a, b) => a.x0 - b.x0); let bx = 0;
  for (const a of [...acc, { id: 'end', x0: t.hall.length, x1: t.hall.length }]) {
    if (a.x0 > bx) c += hatchRect(X(bx), Y(t.coreBand.y0), (a.x0 - bx) * k, (t.coreBand.y1 - t.coreBand.y0) * k) + rect(X(bx), Y(t.coreBand.y0), (a.x0 - bx) * k, (t.coreBand.y1 - t.coreBand.y0) * k, LW.narrow);
    bx = a.x1;
  }
  for (const a of acc) c += text(X((a.x0 + a.x1) / 2), Y(t.coreBand.y1) + 5.4, a.id, { size: 2, anchor: 'middle' });
  // islands R1–R10 (R6 dotted in the source) and the drawn Y-pillar glyph row
  for (const r of t.islands) c += `<rect x="${f(X(r.x0))}" y="${f(Y(r.y0))}" width="${f((r.x1 - r.x0) * k)}" height="${f((r.y1 - r.y0) * k)}" fill="#ffffff" stroke="${INK}" stroke-width="${LW.narrow}"${r.id === 'R6' ? ` stroke-dasharray="1 0.8"` : ''}/>` + text(X((r.x0 + r.x1) / 2), Y((r.y0 + r.y1) / 2) + 1, r.id, { size: 2.4, anchor: 'middle', weight: 700 });
  for (const x of t.pillars.x) c += `<g data-role="pillar-glyph">${line(X(x) - 1.2, Y(t.pillars.y) + 1.2, X(x), Y(t.pillars.y), LW.narrow)}${line(X(x) + 1.2, Y(t.pillars.y) + 1.2, X(x), Y(t.pillars.y), LW.narrow)}${line(X(x), Y(t.pillars.y), X(x), Y(t.pillars.y) - 1.4, LW.narrow)}</g>`;
  // security control reference (label position and the two passages drawn with arrows in the source)
  c += text(X(t.security.label.x), Y(t.security.label.y), 'Control de seguridad (rótulo central)', { size: 2.2, anchor: 'middle', italic: true });
  for (const x of t.security.passagesX) c += line(X(x), Y(-9), X(x), Y(-1.5), LW.narrow) + `<polygon points="${f(X(x))},${f(Y(-0.5))} ${f(X(x) - 0.9)},${f(Y(-2.9))} ${f(X(x) + 0.9)},${f(Y(-2.9))}" fill="${INK}"/>`;
  c += text(X(t.security.passagesX[1]!) + 2, Y(-6), 'pasos con flecha', { size: 2, italic: true });
  // simulated sector: R1/R2 aisle → R5/R6 aisle (hall centre), down to the end of the core band
  const s0 = t.section.west, s1 = t.section.east;
  c += `<rect x="${f(X(s0))}" y="${f(Y(-3))}" width="${f((s1 - s0) * k)}" height="${f((t.coreBand.y1 + 4.5) * k)}" fill="none" stroke="#c2410c" stroke-width="0.7" stroke-dasharray="${DASH.phantom}"/>`;
  c += text(X(s0) + 1.5, Y(-3) - 1.5, 'SECTOR SIMULADO · islas del modelo I1–I4 = R2–R5', { size: 2.6, weight: 700, fill: '#c2410c' });
  // dimensions (values in metres at the reference scale; ranges in the notes and on T4-010)
  const M = t.metres;
  c += dimH(X(0), X(t.hall.length), Y(-33), Y(0), Y(0), `${m2(M['hallLength']!.mAtRef)} (${m1(M['hallLength']!.rangeByAxes[0])}–${m1(M['hallLength']!.rangeByAxes[1])})`);
  c += dimH(X(s0), X(s1), Y(-14), Y(-3), Y(-3), `${m2(t.section.length)} (${m1(t.section.lengthRange[0])}–${m1(t.section.lengthRange[1])}) → modelo 144,00`);
  c += dimV(Y(0), Y(t.hall.depth), X(-10), X(0), X(0), `${m2(M['hallDepth']!.mAtRef)}`);
  c += dimV(Y(t.coreBand.y0), Y(t.coreBand.y1), X(-10), X(0), X(0), m2(t.coreBand.y1 - t.coreBand.y0));
  const r2i = t.islands.find((r) => r.id === 'R2')!, r3i = t.islands.find((r) => r.id === 'R3')!;
  c += dimH(X(r2i.x0), X(r2i.x1), Y(r2i.y0) - 6.5, Y(r2i.y0), Y(r2i.y0), m2(M['islandWidth']!.mAtRef));
  c += dimH(X(r3i.x0), X(t.islands.find((r) => r.id === 'R4')!.x0), Y(r3i.y0) - 6.5, Y(r3i.y0), Y(r3i.y0), `paso ${m2(M['islandPitch']!.mAtRef)}`);
  c += dimV(Y(r2i.y0), Y(r2i.y1), X(r2i.x0) - 4, X(r2i.x0), X(r2i.x0), m2(M['islandLength']!.mAtRef));
  c += dimV(Y(0), Y(r2i.y0), X(r2i.x0) - 4, X(r2i.x0), X(r2i.x0), m2(M['northClear']!.mAtRef));
  c += dimV(Y(r2i.y1), Y(t.hall.depth), X(r2i.x0) - 4, X(r2i.x0), X(r2i.x0), m2(M['southClear']!.mAtRef));
  c += leader(X(t.pillars.x[3]!), Y(t.pillars.y), X(t.pillars.x[3]!) + 5, Y(t.pillars.y) + 21, 'pilar en Y dibujado (fila única)');
  c += northArrow(FRAME.x1 - 14, 34);
  c += viewLabel(X(t.hall.length / 2), Y(t.coreBand.y1) + 16, 'ESQUEMA DEL VESTÍBULO DE FACTURACIÓN · PLANTA 2', 'redibujado a partir de mediciones propias; no reproduce el plano de T-12');
  c += fixSym(legend(X(222), Y(t.coreBand.y1) + 28, [
    [swatch('#ffffff'), 'Isla de mostradores R1–R10 (R6, contorno de puntos en la fuente)'],
    [`<g data-hatch="1" x="{x}" y="{y}"/>`, 'Banda de núcleos/huecos entre vestíbulo y vial; las aberturas son los accesos AC-1…AC-8'],
    [lineSym(0.7, DASH.phantom, '#c2410c'), 'Límite del sector simulado (ejes de los pasillos R1/R2 y R5/R6)'],
  ])).replace(/<g data-hatch="1" x="([\d.]+)" y="([\d.]+)"\/>/g, (_m, x, y) => hatchRect(Number(x), Number(y), 7, 3.6, 1.2) + rect(Number(x), Number(y), 7, 3.6, LW.thin));
  c += scaleBar(X(222), Y(t.coreBand.y1) + 52, 100, 1000, 'm');
  // own measurements converted (px on the T-12 raster → m at the reference scale and with both scales)
  const names: Record<string, string> = { hallLength: 'Largo del vestíbulo (ejes de muro)', hallDepth: 'Fondo del vestíbulo', islandWidth: 'Ancho de isla', islandLength: 'Largo de isla (N–S)', islandPitch: 'Paso entre islas', pillarPitch: 'Paso de los pilares dibujados', northClear: 'Holgura norte de las islas', southClear: 'Holgura sur de las islas', southBand: 'Banda de núcleos/huecos', accessWidthAC2: 'Ancho de AC-2', accessWidthMean: 'Ancho medio de los 8 accesos' };
  const rows = [['Medida propia sobre T-12', 'px', 'm (0,2716)', 'rango por escalas', 'rango con lectura'], ...Object.entries(names).map(([key, n]) => { const v = M[key]!; return [n, String(v.px).replace('.', ','), m2(v.mAtRef), `${m2(v.rangeByAxes[0])}–${m2(v.rangeByAxes[1])}`, `${m2(v.rangeWithReading[0])}–${m2(v.rangeWithReading[1])}`]; })];
  c += table(X(0), Y(t.coreBand.y1) + 24, [62, 14, 20, 30, 30], rows).svg;
  await writeSheet(meta('T4-001', 'T4 P2 · esquema general y sector', 'T4 level 2 · overall diagram and modelled sector', 1, {
    scale: '1:1000', sourceGeometry: ['docs/floorplans/comparison/t12-p14-measurements.json', 'docs/floorplans/comparison/t4-p2-scale.json'],
    notes: [
      `Dibujo propio a partir de mediciones propias en píxeles sobre el ráster de T-12 p. 14 (catálogo Aena / Exterior Plus), convertidas a metros con la escala de referencia ${String(t.scaleMPerPx).replace('.', ',')} m/px (rango observado ${String(t.scaleRangeMPerPx[0]).replace('.', ',')}–${String(t.scaleRangeMPerPx[1]).replace('.', ',')}, D-021). La imagen de T-12 no se reproduce (T-11).`,
      'Cotas en m entre ejes de muro, con el rango de las dos escalas entre paréntesis. T-12 no tiene escala ni cotas: la escala se deduce identificando los muros con el edificio de 350 × 57 m de T-14 (supuesto de identificación, D-021). Lectura ±2 px ≈ ±0,54 m por borde.',
      'Los pilares se dibujan como aparecen en T-12 (una fila de símbolos en Y cada ≈ 36 m); no se afirma el número real de soportes (T-13 describe una modulación de 9 × 18 m).',
      'El sector simulado (144 × 57 m más la banda de 20,5 m, D-021) cubre R2–R5. El simulador no modela el resto del vestíbulo, el control de seguridad ni el vial.',
    ],
  }), c, [MEASUREMENTS, SCALE, 'tools/docs/t4/data.ts'], { mPerPx: t.scaleMPerPx });
}

// ------------------------------------------------------------------------------------------------ T4-002
if (run('T4-002')) {
  const k = 2; // 1:500
  const P = place(planCut('ab'), 62, 38, k), { px, py } = { px: (x: number) => P.X(x), py: (y: number) => P.Y(-y) };
  let c = '';
  // provenance underlay from the plan JSON (the geometric source of the scene, D-013)
  const order = (e: PlanElement) => (e.type === 'footprint' ? 0 : 1);
  for (const e of [...plan.elements].sort((a, b) => order(a) - order(b))) {
    if (e.type === 'start' || e.type === 'waitZone') continue;
    c += `<path d="${shapePath(e.shape, P.X(0), P.Y(0), k)}" fill="${e.type === 'footprint' ? '#f3f6f9' : PROV[e.provenance]!.fill}" stroke="none"/>`;
  }
  c += drawView(P, { hidden: false, lw: LW.narrow, cutLw: 0.6 });
  // dimension chains from the GEOMETRY (island bodies, pillar trunks, facade panes, band floors)
  const isl = ['I1', 'I2', 'I3', 'I4'].map((id) => meshBox('ab', id, 0));
  const xs = [0, ...isl.flatMap((b) => [b.min.x, b.max.x]), 144];
  for (let i = 0; i + 1 < xs.length; i++) c += dimH(px(xs[i]!), px(xs[i + 1]!), py(0) - 8, py(0), py(0), m2(xs[i + 1]! - xs[i]!));
  c += dimH(px(0), px(144), py(0) - 15, py(0), py(0), m2(144));
  const glass = meshBox('ab', 'S-3', 0), facadeAxis = (glass.min.z + glass.max.z) / 2;
  const band = meshBox('ab', 'BAND-3', 0);
  const ys = [0, isl[0]!.min.z, isl[0]!.max.z, facadeAxis, band.max.z];
  for (let i = 0; i + 1 < ys.length; i++) c += dimV(py(ys[i]!), py(ys[i + 1]!), px(0) - 8, px(0), px(0), m2(ys[i + 1]! - ys[i]!));
  c += dimV(py(0), py(facadeAxis), px(0) - 15, px(0), px(0), m2(facadeAxis));
  // accesses (gaps of the band) at the bottom
  const bands = ['BAND-1', 'BAND-2', 'BAND-3', 'BAND-4', 'BAND-5'].map((id) => meshBox('ab', id, 0));
  for (let i = 0; i + 1 < bands.length; i++) c += dimH(px(bands[i]!.max.x), px(bands[i + 1]!.min.x), py(band.max.z) + 7, py(bands[i]!.max.z), py(bands[i + 1]!.max.z), m2(bands[i + 1]!.min.x - bands[i]!.max.x), { textSide: 'below' });
  // pillars: axis positions along x on the right side and their row
  const trunks = ['PY-1', 'PY-2', 'PY-3', 'PY-4', 'PY-5'].map((id) => meshBox('ab', id, 1));
  const pz = (trunks[0]!.min.z + trunks[0]!.max.z) / 2;
  c += dimV(py(0), py(pz), px(0) - 22, px(0), px(0), m2(pz));
  c += centreLine(px(-2), py(pz), px(146), py(pz));
  for (const tb of trunks) c += centreLine(px((tb.min.x + tb.max.x) / 2), py(pz) - 4, px((tb.min.x + tb.max.x) / 2), py(pz) + 4);
  c += dimH(px((trunks[1]!.min.x + trunks[1]!.max.x) / 2), px((trunks[2]!.min.x + trunks[2]!.max.x) / 2), py(6), py(pz), py(pz), `ejes ${m2((trunks[2]!.min.x + trunks[2]!.max.x) / 2 - (trunks[1]!.min.x + trunks[1]!.max.x) / 2)}`);
  // labels: element ids
  const lab = (x: number, y: number, s: string, o: { size?: number; anchor?: 'start' | 'middle' | 'end'; weight?: number } = {}) => text(px(x), py(y), s, { size: o.size ?? 2.1, anchor: o.anchor ?? 'middle', weight: o.weight });
  for (const id of ['I1', 'I2', 'I3', 'I4']) { const r = R(id); c += lab(r.x + 3.6, r.y + r.h / 2 - 2, id, { size: 3, weight: 700 }) + lab(r.x + 3.6, r.y + r.h / 2 + 2.5, `= ${el(id).attrs['ref']}`); }
  for (const id of ['PY-1', 'PY-2', 'PY-3', 'PY-4', 'PY-5']) { const s = C(id); c += lab(s.cx + (s.cx < 2 ? 2.2 : s.cx > 142 ? -2.2 : 0), s.cy + 4.2, id, { anchor: s.cx < 2 ? 'start' : s.cx > 142 ? 'end' : 'middle' }); }
  for (const id of ['CK-A', 'CK-B', 'CK-C']) { const s = R(id), down = id === 'CK-B'; c += leader(px(s.x), py(s.y + s.h / 2), px(s.x + (down ? 6 : -9)), py(s.y + s.h / 2 + (down ? 7 : -5)), `${id} (cara ${el(id).attrs['face'] === 'west' ? 'oeste' : 'este'})`, down ? 'start' : 'end'); }
  for (const w of plan.waitZones) { const s = w.shape; if (s.kind !== 'circle') continue; c += cross(px(w.robotStop.x), py(w.robotStop.y), 1.2) + text(px(s.cx), py(s.cy) + 5.4, w.id, { size: 1.8, anchor: 'middle' }); }
  const st = plan.start.position, home = nav.ab.home;
  c += dot(px(st.x), py(st.y), 0.8) + text(px(st.x) + 2, py(st.y) + 0.8, 'START-1 (44; 54)', { size: 2 });
  c += cross(px(home.x), py(home.y), 1.4) + text(px(home.x) + 2, py(home.y) - 0.8, `robot en reposo (${m1(home.x)}; ${m1(home.y)})`, { size: 2 });
  c += lab(65, 43.5, 'POI-INFO-1') + lab(129, 4.8, 'POI-SECURITY-1 →', { anchor: 'middle' });
  c += lab(72, 66, 'BAND-1…5 · banda de huecos (suelo oscuro + barandilla de vidrio)', { size: 2.1 });
  c += text(px(72), py(facadeAxis) - 1.2, 'S-1…S-5 · fachada acristalada (eje)', { size: 2.1, anchor: 'middle' });
  c += text(px(72), py(0.4) + 3.2, 'W-NORTH · muro norte', { size: 2.1, anchor: 'middle' });
  c += text(px(0.4) + 1.2, py(30) + 18, 'W-WEST', { size: 2.1, rotate: -90 }) + text(px(143.7) - 1.2, py(30) + 18, 'W-EAST', { size: 2.1, rotate: -90, anchor: 'start' });
  c += northArrow(FRAME.x1 - 14, 34);
  c += fixSym(legend(358, 60, [
    [swatch(PROV['documented-relative']!.fill), 'Documentada'],
    [swatch(PROV['didactic']!.fill), 'Didáctica'],
    [swatch(PROV['mixed']!.fill), 'Mixta'],
    [lineSym(0.6), `Corte horizontal a ${m2(CUT_H)} m`],
    [lineSym(LW.narrow), 'Arista vista bajo el corte'],
    [`<path d="M{x},{y}" data-cross="1"/>`, 'Parada del robot / reposo'],
  ], 'PROCEDENCIA (JSON)')).replace(/<path d="M([\d.]+),([\d.]+)" data-cross="1"\/>/g, (_m, x, y) => cross(Number(x) + 3.5, Number(y) + 1.8, 1.4));
  c += text(358, 101, 'documented-relative, didactic,', { size: 1.9, italic: true }) + text(358, 104, 'mixed = campo provenance', { size: 1.9, italic: true });
  c += viewLabel(px(72), py(80) + 18, `PLANTA GENERAL · ESCENARIO A/B · CORTE A ${m2(CUT_H)} m`, 'geometría de <Terminal> exportada en GLB; cotas en m');
  c += scaleBar(px(0), py(80) + 24, 50, 500, 'm');
  await writeSheet(meta('T4-002', 'T4 P2 · planta general acotada', 'T4 level 2 · dimensioned general plan', 2, {
    scale: '1:500',
    notes: [
      `Planta: corte horizontal a ${m2(CUT_H)} m de la escena real (<Terminal plan>, escenario A/B, sin cubierta) con eliminación de líneas ocultas; trazo grueso = elementos cortados. Cotas en m medidas sobre las mallas (cuerpo de isla, fuste de pilar, vidrio de fachada, suelo de banda).`,
      'Colores de fondo: procedencia declarada en el JSON del plano (campo provenance). Documentada = proporciones de T-12 × escala (D-021), no posiciones medidas una a una; didáctica = decisión de la simulación (mostradores, zonas de espera, muros de corte).',
      'Muros W-WEST y W-EAST: límites del sector modelado (tabiques translúcidos), no muros reales. Altura de pilares, cubierta, vidrio y mobiliario: supuestos de simulación (D-018, D-029).',
      'Cruces: parada del robot de cada zona de espera (robotStop) y posición de reposo del robot (robotHome del escenario). Origen de coordenadas: esquina noroeste del sector; x hacia el este, y hacia el sur.',
    ],
  }), c, [...SCENE_SRC, 'docs/technical/models/t4/terminal_ab_geometry.glb', 'src/data/scenarios/t4-p2-checkin.scenario.json'], { cutHeight: CUT_H, hlrRes: 0.05 });
}


// ------------------------------------------------------------------------------------------------ helpers (views)
const flipY = (r: ReturnType<typeof planCut>) => { const fl = (ls: Array<Array<[number, number]>>) => ls.map((l) => l.map(([x, y]) => [x, -y] as [number, number])); return { ...r, visible: fl(r.visible), hidden: fl(r.hidden), phantom: fl(r.phantom), cut: fl(r.cut), bounds: { ...r.bounds, minY: -r.bounds.maxY, maxY: -r.bounds.minY } }; };
/** Roof height at x from the roof SURFACE mesh vertices (1 m spacing in x; linear between vertices). */
function roofHeightAt(x: number): number {
  const p = scene('ab').filter((m) => m.path === 'roof')[0]!.mesh.geometry.attributes['position']!; const h = new Map<number, number>();
  for (let i = 0; i < p.count; i++) h.set(Math.round(p.getX(i) * 1000) / 1000, p.getY(i));
  const x0 = Math.floor(x), x1 = Math.ceil(x), y0 = h.get(x0), y1 = h.get(x1);
  if (y0 === undefined || y1 === undefined) throw new Error(`roof vertices at ${x}`);
  return x0 === x1 ? y0 : y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
}
const isRoof = (m: { top: string }) => m.top === 'roof', isCol = (m: { top: string }) => m.top.startsWith('PY-');
const roofMesh = (i: number) => scene('ab').filter((m) => m.path === 'roof')[i]!;
const vcount = (i: number) => roofMesh(i).mesh.geometry.attributes['position']!.count;
const T = 'src/scene/Terminal.tsx', CK = 'src/scene/Checkin.tsx';
const L = (file: string, needle: string) => `${file.split('/').at(-1)} L${lineOf(file, needle) ?? '?'}`;

// ------------------------------------------------------------------------------------------------ T4-003
if (run('T4-003')) {
  let c = '';
  // (a) reflected ceiling plan 1:1000: roof group + pillars seen from below, mirrored to plan orientation (north up)
  const rcp = flipY(view('ab', { id: 'up', dir: [0, 1, 0], up: [0, 0, 1] }, { key: 'rcp', keep: (m) => isRoof(m) || isCol(m) }));
  const A = place(rcp, 40, 34, 1);
  c += drawView(A, { hidden: false, lw: LW.narrow });
  const ax = (x: number) => A.X(x), ay = (y: number) => A.Y(-y);
  const surf = new THREE.Box3().setFromBufferAttribute(roofMesh(0).mesh.geometry.attributes['position'] as THREE.BufferAttribute);
  // crests and troughs from the roof surface vertices (1 m spacing along x): local extrema of the height
  const pos = roofMesh(0).mesh.geometry.attributes['position']!; const hx = new Map<number, number>();
  for (let i = 0; i < pos.count; i++) hx.set(Math.round(pos.getX(i) * 1000) / 1000, pos.getY(i));
  const xs = [...hx.keys()].sort((a, b) => a - b), crest: number[] = [], trough: number[] = [];
  xs.forEach((x, i) => { const y = hx.get(x)!, a = hx.get(xs[i - 1] ?? NaN), b = hx.get(xs[i + 1] ?? NaN); if (a !== undefined && b !== undefined) { if (y > a && y >= b) crest.push(x); if (y < a && y <= b) trough.push(x); } else if (i === 0 && b !== undefined && y > b) crest.push(x); });
  for (const x of crest) c += centreLine(ax(x), ay(-2), ax(x), ay(82));
  for (const x of trough) c += line(ax(x), ay(-2), ax(x), ay(82), LW.thin, ` stroke-dasharray="${DASH.hidden}"`);
  const nSky = vcount(1) / 26, nRib = vcount(2) / ((144 + 1) * (8 + 1));
  c += text(ax(crest[2]!), ay(-3), `cresta ${m2(surf.max.y)}`, { size: 2, anchor: 'middle' }) + text(ax(trough[3]!), ay(-3), `valle ${m2(surf.min.y)}`, { size: 2, anchor: 'middle' });
  c += viewLabel(ax(72), ay(80) + 8, 'PLANTA DE TECHOS (REFLEJADA) · 1:1000', 'cubierta y pilares vistos desde abajo; norte arriba');
  c += scaleBar(ax(0), ay(80) + 16, 50, 1000, 'm');
  // (b) longitudinal roof profile 1:500: south elevation of the roof and the pillars only
  const B = place(view('ab', V.south, { key: 'struct', keep: (m) => isRoof(m) || isCol(m) }), 60, 205, 2);
  c += drawView(B, { hidden: false, lw: LW.narrow });
  c += line(B.X(-4), B.Y(0), B.X(148), B.Y(0), LW.wide);
  const trunk = meshBox('ab', 'PY-2', 1);
  c += dimV(B.Y(0), B.Y(trunk.max.y), B.X(0) - 7, B.X(trunk.min.x), B.X(trunk.min.x), m2(trunk.max.y));
  c += dimV(B.Y(0), B.Y(surf.min.y), B.X(0) - 14, B.X(trough[0]!), B.X(trough[0]!), m2(surf.min.y));
  c += dimV(B.Y(0), B.Y(surf.max.y), B.X(0) - 21, B.X(crest[0]!), B.X(crest[0]!), m2(surf.max.y));
  c += centreLine(B.X(-2), B.Y(ROOF_BASE), B.X(149), B.Y(ROOF_BASE)) + text(B.X(149) + 1, B.Y(ROOF_BASE) + 0.8, `eje ${m2(ROOF_BASE)}`, { size: 2 });
  c += dimH(B.X(crest[1]!), B.X(crest[2]!), B.Y(surf.max.y) - 5, B.Y(surf.max.y), B.Y(surf.max.y), `periodo ${m2(crest[2]! - crest[1]!)}`);
  c += viewLabel(B.X(72), B.Y(0) + 8, 'PERFIL LONGITUDINAL DE CUBIERTA Y PILARES · ALZADO SUR · 1:500', 'solo cubierta y pilares; la cubierta solo varía con x');
  c += scaleBar(B.X(0), B.Y(0) + 15, 20, 500, 'm');
  // (c) column detail 1:200: elevation from the south and plan, PY-2
  const pc = C('PY-2');
  const E = place(view('ab', V.south, { key: 'py2', keep: (m) => m.top === 'PY-2' }), 300 - pc.cx * 5, 112, 5);
  c += drawView(E, { hidden: false });
  const base = meshBox('ab', 'PY-2', 0), knot = meshBox('ab', 'PY-2', 2), arms = [3, 4, 5, 6].map((i) => meshBox('ab', 'PY-2', i));
  c += line(E.X(pc.cx - 5), E.Y(0), E.X(pc.cx + 5), E.Y(0), LW.wide) + centreLine(E.X(pc.cx), E.Y(-0.5), E.X(pc.cx), E.Y(14));
  c += dimV(E.Y(0), E.Y(base.max.y), E.X(pc.cx) - 22, E.X(base.min.x), E.X(base.min.x), m2(base.max.y));
  c += dimV(E.Y(0), E.Y((knot.min.y + knot.max.y) / 2), E.X(pc.cx) - 29, E.X(base.min.x), E.X(knot.min.x), m2((knot.min.y + knot.max.y) / 2));
  const armE = arms.reduce((a, b) => (b.max.x > a.max.x ? b : a)), armW = arms.reduce((a, b) => (b.min.x < a.min.x ? b : a));
  c += dimV(E.Y(0), E.Y(armE.max.y), E.X(armE.max.x) + 6, E.X(armE.max.x), E.X(armE.max.x), m2(armE.max.y));
  c += dimV(E.Y(0), E.Y(armW.max.y), E.X(pc.cx) - 36, E.X(armW.min.x), E.X(armW.min.x), m2(armW.max.y));
  c += dimH(E.X(base.min.x), E.X(base.max.x), E.Y(0) + 6, E.Y(0), E.Y(0), `Ø${m2(base.max.x - base.min.x)}`, { textSide: 'below' });
  c += dimH(E.X(armW.min.x), E.X(armE.max.x), E.Y(armE.max.y) - 6, E.Y(armW.max.y), E.Y(armE.max.y), m2(armE.max.x - armW.min.x));
  // trunk diameters from the vertices of its bottom and top rings
  const tp = scene('ab').filter((m) => m.path === 'PY-2')[1]!.mesh.geometry.attributes['position']!;
  const ring = (y: number) => { let x0 = Infinity, x1 = -Infinity; for (let i = 0; i < tp.count; i++) if (Math.abs(tp.getY(i) - y) < 1e-4) { x0 = Math.min(x0, tp.getX(i)); x1 = Math.max(x1, tp.getX(i)); } return x1 - x0; };
  c += leader(E.X(pc.cx + 0.3), E.Y(4), E.X(pc.cx) + 14, E.Y(4) + 6, `fuste Ø${m2(ring(trunk.min.y))} → Ø${m2(ring(trunk.max.y))}`);
  c += leader(E.X(pc.cx + 0.3), E.Y((knot.min.y + knot.max.y) / 2), E.X(pc.cx) + 14, E.Y(8.5), `nudo Ø${m2(knot.max.x - knot.min.x)}`);
  c += viewLabel(E.X(pc.cx), E.Y(0) + 15, 'PILAR EN Y · PY-2 · ALZADO SUR · 1:200', 'cuatro brazos hacia la cubierta (altura según la onda)');
  const Pp = place(flipY(flipY(view('ab', V.top, { key: 'py2', keep: (m) => m.top === 'PY-2' }))), 375 - pc.cx * 5, 70 - pc.cy * 5, 5);
  c += drawView(Pp, { hidden: false, lw: LW.narrow });
  c += centreLine(Pp.X(pc.cx - 4.5), Pp.Y(-pc.cy), Pp.X(pc.cx + 4.5), Pp.Y(-pc.cy)) + centreLine(Pp.X(pc.cx), Pp.Y(-pc.cy + 4.5), Pp.X(pc.cx), Pp.Y(-pc.cy - 4.5));
  c += viewLabel(Pp.X(pc.cx), Pp.Y(-pc.cy) + 26, 'PY-2 · PLANTA · 1:200');
  c += scaleBar(330, 120, 5, 200, 'm');
  // parameters read from the code (with the geometry counts above)
  const rows = [['Parámetro (supuesto D-018/D-029)', 'Valor', 'Código'],
    ['Eje de la onda de cubierta', `${m2(ROOF_BASE)} m`, L(T, 'export const ROOF_BASE')],
    ['Amplitud de la onda', `±${m2(ROOF_AMPLITUDE)} m`, L(T, 'export const ROOF_AMPLITUDE')],
    ['Periodo · fase (cresta en x = 6)', `${m2(crest[1]! - crest[0]!)} m · ${m2(crest[0]!)}`, L(T, 'const roofY')],
    ['Lucernarios Ø2,50 (malla)', `${nSky}`, L(T, 'const skylights = useMemo')],
    ['Costillas Ø0,18 cada 9 m (malla)', `${nRib}`, L(T, 'const ribs = useMemo')],
    ['Bandas de luz 2,20 m', `${scene('ab').filter((m) => m.path === 'roof').length - 3}`, L(T, 'function lightStrips')],
    ['Pilares en Y (plano)', `${plan.elements.filter((e) => e.type === 'column').length}`, L(T, 'function Column')]];
  c += table(240, 140, [70, 30, 44], rows, { size: 2.1, rowH: 4.4 }).svg;
  c += northArrow(196, 40);
  await writeSheet(meta('T4-003', 'T4 P2 · estructura y cubierta', 'T4 level 2 · structure and roof', 3, {
    scale: '1:1000 · 1:500 · 1:200',
    notes: [
      'Geometría de los grupos «roof» y PY-1…PY-5 de la escena (GLB de <Terminal>). Crestas y valles se obtienen de los vértices de la superficie de cubierta (paso de 1 m en x); los recuentos, de las mallas fusionadas.',
      `La cubierta es una superficie que solo varía con x (h = ${m2(ROOF_BASE)} + ${m2(ROOF_AMPLITUDE)}·cos(2π(x − 6)/18)): no reproduce la cubierta real. T-13 describe vigas en ala de gaviota de 72 m cada 9 m y puntales cada 18 m; el modelo es un acabado procedural (D-029).`,
      'Pilares: una fila de 5 árboles en Y cada 36 m, como aparecen dibujados en T-12 (D-021), no el número real de soportes. El color pasa de amarillo a naranja con x dentro del sector (supuesto).',
      `Los brazos de PY-1 y PY-5 sobresalen del sector (hasta x = ${m2(groupBox('ab', (m) => m.top === 'PY-1').min.x)} y ${m2(groupBox('ab', (m) => m.top === 'PY-5').max.x)} m) y el brazo este de PY-5 queda fuera de la cubierta: se documenta (T4-OBS-1), no se corrige.`,
    ],
  }), c, [...SCENE_SRC, 'docs/technical/models/t4/terminal_ab_geometry.glb'], { hlrRes: 0.05 });
}

// ------------------------------------------------------------------------------------------------ T4-004
if (run('T4-004')) {
  const k = 2;
  const P = place(planCut('facturacion'), 62, 38, k), px = (x: number) => P.X(x), py = (y: number) => P.Y(-y);
  let c = '';
  for (const e of plan.elements) if (e.type === 'island') c += `<path d="${shapePath(e.shape, P.X(0), P.Y(0), k)}" fill="#f1f5f9" stroke="none"/>`;
  for (const o of checkin.obstacles) c += `<path d="${shapePath(o.shape, P.X(0), P.Y(0), k)}" fill="#f3b27a" stroke="none"/>`;
  c += drawView(P, { hidden: false, lw: LW.narrow, cutLw: 0.6 });
  // desk numbering per face: range along the face, numbers increase northwards
  for (const fr of checkin.faceRanges) {
    const isl = R(fr.islandId), x = fr.face === 'west' ? isl.x - 1.6 : isl.x + isl.w + 1.6;
    c += text(px(x), py(isl.y + isl.h / 2), `${fr.first} → ${fr.last}`, { size: 2.2, anchor: 'middle', rotate: -90, weight: 700 });
  }
  for (const b of checkin.blocks) {
    const xb = b.faceX - 0.9, flights = b.flights.map((fl) => fl.id).join(', ');
    c += `<path d="M${f(px(xb + 0.5))},${f(py(b.yMin))}H${f(px(xb))}V${f(py(b.yMax))}H${f(px(xb + 0.5))}" fill="none" stroke="#c2410c" stroke-width="0.6"/>`;
    c += leader(px(xb), py((b.yMin + b.yMax) / 2), px(xb - 8), py(b.id === 'CK-A' ? 6 : 52), `Bloque ${b.letter} · ${b.range.first}–${b.range.last} · ${b.airline.code} (${flights})`, 'end');
  }
  const d785 = checkin.deskByNumber(785)!, wz785 = checkin.deskWaitZones.find((w) => w.counterId === 'DESK-785')!;
  if (wz785.shape.kind === 'circle') c += `<circle cx="${f(px(wz785.shape.cx))}" cy="${f(py(wz785.shape.cy))}" r="${f(wz785.shape.r * k)}" fill="none" stroke="#c2410c" stroke-width="0.35" stroke-dasharray="1.2 0.8"/>`;
  // left-hand callouts end in the margin WEST of the plan (paper x < px(0)), short text plus a second line: no text runs
  // over the plan; the details are in the notes
  const note2 = (x: number, y: number, t: string) => text(x - 4, y + 4.1, t, { size: 2.1, anchor: 'end' });
  c += cross(px(wz785.robotStop.x), py(wz785.robotStop.y), 1.2) + leader(px(d785.position.x), py(d785.position.y), px(0) - 2, py(33), 'Mostrador 785', 'end') + note2(px(0) - 2, py(33), 'destino por número');
  for (const w of plan.waitZones) if (w.shape.kind === 'circle' && checkin.blocks.some((b) => b.queueZone.id === w.id)) c += cross(px(w.robotStop.x), py(w.robotStop.y), 1.2);
  const board = checkin.config.board, bb = groupBox('facturacion', (m) => m.path.startsWith('checkin/board'));
  c += leader(px(board.position.x), py(board.position.y), px(0) - 2, py(39.5), 'Panel de salidas', 'end') + note2(px(0) - 2, py(39.5), `${m2(board.width)} m · borde a ${m2(board.height)} m`);
  c += leader(px(checkin.kiosks[0]!.x), py(checkin.kiosks[0]!.y), px(0) - 2, py(46.5), `${checkin.kiosks.length} quioscos`, 'end') + note2(px(0) - 2, py(46.5), '0,55 × 0,55 m');
  c += leader(px(checkin.blocks[0]!.barriers[0]!.x0), py(checkin.blocks[0]!.barriers[0]!.y), px(0) - 2, py(13), 'Cintas de fila', 'end') + note2(px(0) - 2, py(13), 'obstáculo de navegación');
  const st = plan.start.position; c += dot(px(st.x), py(st.y), 0.8) + text(px(st.x) + 2, py(st.y) + 0.8, 'START-1', { size: 2 });
  c += cross(px(nav.facturacion.home.x), py(nav.facturacion.home.y), 1.4);
  const rows = [['Destino (pantalla del robot)', 'Tipo', 'Lugar al que guía', 'Parada robot'], ...nav.facturacion.routes.map((r) => [r.label, r.kind === 'flight' ? 'vuelo' : r.kind === 'desk' ? 'mostrador' : 'mostrador', r.place, `(${m1(r.robotStop.x)}; ${m1(r.robotStop.y)})`])];
  c += table(62, 208, [62, 20, 62, 26], rows, { size: 2, rowH: 4.1 }).svg; // below the title band, left of the scale bar
  c += fixSym(legend(358, 60, [
    [swatch('#f3b27a'), 'Mobiliario obstáculo'],
    [lineSym(0.6, '', '#c2410c'), 'Bloque de mostradores'],
    [lineSym(0.6), `Corte a ${m2(CUT_H)} m`],
    [lineSym(LW.narrow), 'Arista vista'],
  ], 'LEYENDA'));
  c += text(358, 86, '780 → 799: numeración', { size: 2 }) + text(358, 89, 'creciente hacia el norte', { size: 2 }) + text(358, 92, '(paso 1,80 m, 20 por cara)', { size: 2 });
  c += northArrow(FRAME.x1 - 14, 34);
  c += viewLabel(px(72), py(80) + 5.5, `PLANTA DE FACTURACIÓN · ESCENARIO FACTURACIÓN · CORTE A ${m2(CUT_H)} m · 1:500`);
  c += scaleBar(244, 216, 50, 500, 'm');
  await writeSheet(meta('T4-004', 'T4 P2 · planta de facturación', 'T4 level 2 · check-in plan', 4, {
    scale: '1:500', sourceGeometry: ['src/scene/Terminal.tsx + Checkin.tsx (<Terminal checkin>)', 'src/data/checkin/t4-p2.checkin.json'],
    notes: [
      'Escenario facturación: la misma terminal con el mobiliario de la configuración de facturación (D-028): frentes de mostrador y tiras de números en las 8 caras, rótulos elevados de bloque, cintas de fila, quioscos y panel de salidas. Corte a 1,50 m con eliminación de líneas ocultas.',
      'Numeración de mostradores, aerolíneas (Aerovías Meridiano ZM, Línea Cantábrica ZK) y vuelos: ficticios y didácticos (configuración de facturación), no los de Barajas.',
      'Las cintas de fila y los quioscos son obstáculos de navegación solo en este escenario (planWithFurniture, mission.ts); en el escenario A/B no existen (ver T4-008 y T4-009).',
      `Cruces: parada del robot de cada destino; START-1 y reposo del robot como en A/B. Mostrador 785: destino por número, cuya zona de espera (círculo discontinuo) no se dibuja en la escena. Panel de salidas: ${m2(board.width)} m de ancho, borde inferior a ${m2(board.height)} m y postes hasta ${m2(bb.max.y)} m. Dimensiones del mobiliario: supuestos de simulación (Checkin.tsx, DESK).`,
    ],
  }), c, [...SCENE_SRC, 'src/data/checkin/t4-p2.checkin.json', 'src/data/scenarios/t4-p2-facturacion.scenario.json', 'docs/technical/models/t4/terminal_facturacion_geometry.glb'], { cutHeight: CUT_H });
}

// ------------------------------------------------------------------------------------------------ T4-005
if (run('T4-005')) {
  let c = '';
  // south elevation 1:500 (facade as a surface; what lies behind the glazing is not drawn)
  const S = place(view('ab', V.south, { key: 'elev' }), 62, 62, 2);
  c += drawView(S, { hidden: false, lw: LW.narrow });
  c += line(S.X(-3), S.Y(0), S.X(147), S.Y(0), LW.wide);
  const g1 = meshBox('ab', 'S-1', 0), g4 = meshBox('ab', 'S-4', 0);
  c += dimV(S.Y(0), S.Y(g1.max.y), S.X(0) - 7, S.X(g1.min.x), S.X(g1.min.x), m2(g1.max.y));
  c += dimV(S.Y(0), S.Y(g4.max.y), S.X(144) + 7, S.X(g4.max.x), S.X(g4.max.x), m2(g4.max.y));
  c += viewLabel(S.X(72), S.Y(0) + 8, 'ALZADO SUR (FACHADA ACRISTALADA) · 1:500', 'S-1…S-5, barandillas de la banda y cubierta; altura del vidrio = cubierta en su extremo oeste − 1 m');
  // west elevation 1:500
  const W = place(view('ab', V.west, { key: 'elev' }), 62, 118, 2);
  c += drawView(W, { hidden: false, lw: LW.narrow });
  c += line(W.X(-2), W.Y(0), W.X(82), W.Y(0), LW.wide);
  const ww = meshBox('ab', 'W-WEST', 0);
  c += dimV(W.Y(0), W.Y(ww.max.y), W.X(0) - 7, W.X(ww.min.z), W.X(ww.min.z), m2(ww.max.y));
  c += text(W.X(0), W.Y(0) + 4, 'N', { size: 2.4, weight: 700, anchor: 'middle' }) + text(W.X(80), W.Y(0) + 4, 'S', { size: 2.4, weight: 700, anchor: 'middle' });
  c += viewLabel(W.X(40), W.Y(0) + 9, 'ALZADO OESTE · 1:500', 'W-WEST: tabique de corte del sector (4 m), no un muro real');
  c += scaleBar(W.X(100), W.Y(0) - 4, 20, 500, 'm');
  // interior elevation of the west face of I2 (block 796–799 and desks 780–799), 1:200, from the R2/R3 aisle
  const ie = crop(view('facturacion', V.west, { key: 'i2west', clip: { point: [42.5, 0, 0], normal: [1, 0, 0] } }), { x0: 9, x1: 49.5, y0: -0.2, y1: 7.2 });
  const I = place(ie, 62 - 9 * 5, 200, 5);
  c += drawView(I, { hidden: false, lw: LW.narrow, cutLw: 0.5 });
  c += line(I.X(9), I.Y(0), I.X(49.5), I.Y(0), LW.wide);
  const strip = meshBox('facturacion', 'checkin/desks-I2-west/strip-I2-west', 0), fronts = meshBox('facturacion', 'checkin/desks-I2-west', 0), gantry = meshBox('facturacion', 'checkin/desks-I2-west', 2), sign = meshBox('facturacion', 'checkin/block-CK-A/blocksign-CK-A', 0);
  c += dimV(I.Y(0), I.Y(fronts.max.y), I.X(9) - 6, I.X(fronts.min.z), I.X(fronts.min.z), m2(fronts.max.y));
  c += dimV(I.Y(0), I.Y(gantry.max.y), I.X(9) - 13, I.X(fronts.min.z), I.X(fronts.min.z), m2(gantry.max.y));
  c += dimV(I.Y(strip.min.y), I.Y(strip.max.y), I.X(9) - 6, I.X(strip.min.z), I.X(strip.min.z), m2(strip.max.y - strip.min.y));
  c += dimV(I.Y(0), I.Y(sign.max.y), I.X(9) - 27, I.X(sign.min.z), I.X(sign.min.z), m2(sign.max.y));
  c += dimV(I.Y(0), I.Y(sign.min.y), I.X(9) - 20, I.X(sign.min.z), I.X(sign.min.z), m2(sign.min.y));
  const we = meshBox('facturacion', 'W-EAST', 0);
  c += leader(I.X(40), I.Y(we.max.y), I.X(40) + 3, I.Y(we.max.y) + 3.2, `borde superior de W-EAST al fondo (x = 143,70 m), ${m2(we.max.y)} m`);
  c += leader(I.X(30), I.Y((strip.min.y + strip.max.y) / 2), I.X(30) + 3, I.Y(5.4), 'tira de números 780 → 799 (textura no dibujada)');
  c += leader(I.X(sign.max.z), I.Y(sign.max.y - 0.4), I.X(sign.max.z) + 4, I.Y(6.6), 'rótulo del bloque 796–799 (de canto en esta vista)');
  c += text(I.X(9), I.Y(0) + 4, 'N', { size: 2.4, weight: 700, anchor: 'middle' }) + text(I.X(49.5), I.Y(0) + 4, 'S', { size: 2.4, weight: 700, anchor: 'middle' });
  c += viewLabel(I.X(29), I.Y(0) + 9, 'ALZADO INTERIOR · CARA OESTE DE I2 (R3) · ESCENARIO FACTURACIÓN · 1:200', `sección por x = 42,50 m mirando al este; recortado a 7,20 m de altura`);
  c += scaleBar(I.X(52), I.Y(0) - 4, 5, 200, 'm');
  await writeSheet(meta('T4-005', 'T4 P2 · alzados', 'T4 level 2 · elevations', 5, {
    scale: '1:500 · 1:200',
    notes: [
      'Alzados ortográficos de la escena real con eliminación de líneas ocultas; solo líneas vistas. El vidrio y las barandillas, translúcidos en el simulador (opacidad 0,28 y 0,35), se dibujan como superficies.',
      'Altura de cada paño de fachada = altura de la cubierta en su extremo oeste − 1 m (Terminal.tsx, Glass): el borde superior es recto mientras la cubierta ondula, por eso hay huecos o solapes entre vidrio y cubierta (T4-OBS-2, documentado, no corregido).',
      'Alzado interior recortado a 7,20 m: los postes de los rótulos de bloque suben 8,40 m sobre el rótulo (Checkin.tsx) y no se dibujan completos.',
      'Alturas: supuestos de simulación (D-018, D-028, D-029); cotas medidas sobre las mallas.',
    ],
  }), c, [...SCENE_SRC, 'docs/technical/models/t4/terminal_ab_geometry.glb', 'docs/technical/models/t4/terminal_facturacion_geometry.glb'], { hlrRes: 0.05 });
}

// ------------------------------------------------------------------------------------------------ T4-006
if (run('T4-006')) {
  let c = '';
  // A-A: x = 54 (through I2 and the CK-A block aisle side), looking west, 1:250
  const xa = 54, A = place(view('facturacion', V.east, { key: 'AA', clip: { point: [xa, 0, 0], normal: [-1, 0, 0] } }), 58 + 80 * 4, 98, 4);
  c += drawView(A, { hidden: false, lw: LW.narrow, cutLw: 0.6 });
  c += line(A.X(-81), A.Y(0), A.X(1), A.Y(0), LW.wide);
  const isl = meshBox('facturacion', 'I2', 0), spine = meshBox('facturacion', 'I2', 2);
  const roofAt = roofHeightAt(xa);
  c += dimV(A.Y(0), A.Y(roofAt), A.X(-80) - 7, A.X(-80), A.X(-80), m2(roofAt));
  c += dimV(A.Y(0), A.Y(spine.max.y), A.X(-spine.max.z) - 4, A.X(-spine.max.z), A.X(-spine.max.z), m2(spine.max.y));
  c += dimH(A.X(-isl.max.z), A.X(-isl.min.z), A.Y(0) + 6, A.Y(0), A.Y(0), m2(isl.max.z - isl.min.z), { textSide: 'below' });
  c += text(A.X(-80), A.Y(0) + 4, 'S', { size: 2.4, weight: 700, anchor: 'middle' }) + text(A.X(0), A.Y(0) + 4, 'N', { size: 2.4, weight: 700, anchor: 'middle' });
  c += viewLabel(A.X(-40), A.Y(0) + 15, `SECCIÓN A-A · x = ${m2(xa)} m · MIRANDO AL OESTE · ESCENARIO FACTURACIÓN · 1:250`, `la cubierta, que solo varía con x, aparece horizontal a ${m2(roofAt)} m`);
  c += scaleBar(A.X(-80), A.Y(0) + 24, 20, 250, 'm');
  // B-B: plan y = 29 (pillar row), looking north, 1:500
  const yb = C('PY-1').cy, B = place(view('ab', V.south, { key: 'BB', clip: { point: [0, 0, yb], normal: [0, 0, -1] } }), 62, 180, 2);
  c += drawView(B, { hidden: false, lw: LW.narrow, cutLw: 0.6 });
  c += line(B.X(-4), B.Y(0), B.X(148), B.Y(0), LW.wide);
  const tr = meshBox('ab', 'PY-3', 1);
  c += dimV(B.Y(0), B.Y(tr.max.y), B.X(0) - 7, B.X(0), B.X(0), m2(tr.max.y));
  c += viewLabel(B.X(72), B.Y(0) + 8, `SECCIÓN B-B · y = ${m2(yb)} m (FILA DE PILARES) · MIRANDO AL NORTE · ESCENARIO A/B · 1:500`, 'pilares, islas, costillas y lucernarios por encima del corte');
  c += scaleBar(B.X(0), B.Y(0) + 15, 20, 500, 'm');
  // key plan with the section lines
  const kx = 352, ky = 196, kk = 0.35;
  c += `<path d="${shapePath(el('SECTOR').shape, kx, ky, kk)}" fill="#f3f6f9" stroke="${INK}" stroke-width="${LW.narrow}"/>`;
  for (const id of ['I1', 'I2', 'I3', 'I4']) c += `<path d="${shapePath(el(id).shape, kx, ky, kk)}" fill="#ffffff" stroke="${INK}" stroke-width="${LW.thin}"/>`;
  c += line(kx + xa * kk, ky - 2, kx + xa * kk, ky + 80 * kk, 0.5, ` stroke-dasharray="${DASH.centre}"`) + text(kx + xa * kk + 1, ky - 2.5, 'A', { size: 2.6, weight: 700 });
  c += line(kx - 2, ky + yb * kk, kx + 144 * kk + 2, ky + yb * kk, 0.5, ` stroke-dasharray="${DASH.centre}"`) + text(kx + 144 * kk + 3, ky + yb * kk + 1, 'B', { size: 2.6, weight: 700 });
  c += text(kx, ky + 80 * kk + 5, 'Situación de los cortes (sin escala)', { size: 2, italic: true });
  await writeSheet(meta('T4-006', 'T4 P2 · secciones', 'T4 level 2 · sections', 6, {
    scale: '1:250 · 1:500',
    notes: [
      'Secciones de la escena real: plano de corte vertical con eliminación de líneas ocultas; trazo grueso = elementos cortados (cubierta, isla, espina, pilares, vidrio, tabiques), fino = elementos vistos más allá del corte.',
      'A-A en x = 54 m atraviesa la isla I2 (R3) por su centro; B-B en y = 29 m pasa por los ejes de los cinco pilares en Y.',
      'Escala 1:250 en A-A para que la isla (1,10 m de cuerpo, 2,80 m de espina) sea legible; es una escala de arquitectura habitual aunque no figura entre las recomendadas por ISO 5455.',
      'Las alturas son supuestos de simulación (D-018, D-029): no proceden de planos de la T4.',
    ],
  }), c, [...SCENE_SRC, 'docs/technical/models/t4/terminal_ab_geometry.glb', 'docs/technical/models/t4/terminal_facturacion_geometry.glb'], { hlrRes: 0.05, sections: { AA: { x: xa }, BB: { y: yb } } });
}


// ------------------------------------------------------------------------------------------------ helpers (grids)
const FURN = (id: string) => id.startsWith('QB-') || id.startsWith('KIOSK-');
/** Occupancy grid as an RGB raster (1 cell = `px` pixels), optionally cropped to a plan window (metres). */
function gridPng(path: string, g: Grid, navPlanEls: PlanElement[], o: { px?: number; win?: { x0: number; y0: number; x1: number; y1: number }; light?: boolean } = {}): string {
  const px = o.px ?? 4, w = o.win ?? { x0: 0, y0: 0, x1: g.cols * g.cellSize, y1: g.rows * g.cellSize };
  const c0 = Math.round(w.x0 / g.cellSize), r0 = Math.round(w.y0 / g.cellSize), cols = Math.round((w.x1 - w.x0) / g.cellSize), rows = Math.round((w.y1 - w.y0) / g.cellSize);
  const byId = new Map(navPlanEls.map((e) => [e.id, e]));
  const colour = (c: number, r: number): [number, number, number] => {
    const i = r * g.cols + c; if (!g.blocked[i]) return [255, 255, 255];
    const id = g.blockedBy[i]!; if (id === 'footprint') return o.light ? [232, 235, 239] : [199, 204, 210];
    const e = byId.get(id), inside = e ? pointInShape(cellCenter(g, c, r), e.shape) : false;
    if (FURN(id)) return inside ? [194, 65, 12] : [246, 185, 138];
    return o.light ? (inside ? [150, 158, 168] : [214, 219, 225]) : inside ? [75, 85, 99] : [156, 163, 175];
  };
  return writeRaster(path, cols * px, rows * px, (x, y) => colour(c0 + Math.floor(x / px), r0 + Math.floor(y / px)));
}
const GRID_DIR = 'docs/technical/validation/t4';
const pct = (a: number, b: number) => `${((100 * a) / b).toFixed(1).replace('.', ',')} %`;
const nf = (n: number) => n.toLocaleString('es-ES');

// ------------------------------------------------------------------------------------------------ T4-007
if (run('T4-007')) {
  let c = '';
  const iso = view('facturacion', V.iso, { key: 'iso', keep: (m) => m.top !== 'roof', res: 0.06 });
  const bw = 222, bh = 132, k = Math.min(bw / (iso.bounds.maxX - iso.bounds.minX), bh / (iso.bounds.maxY - iso.bounds.minY));
  const P = place(iso, 26 - iso.bounds.minX * k, 24 + iso.bounds.maxY * k, k);
  c += drawView(P, { hidden: false, lw: 0.2 });
  c += viewLabel(26 + bw / 2, 24 + bh + 8, 'AXONOMETRÍA DESDE EL SUROESTE · ESCENARIO FACTURACIÓN · SIN CUBIERTA', 'líneas vistas de la geometría real; sin escala');
  const img = (x: number, y: number, w: number, h: number, p: string, title: string, sub: string) => image(x, y, w, h, jpegUri(p, 1000, 80)) + text(x, y + h + 3.4, title, { size: 2.3, weight: 700 }) + text(x, y + h + 6.6, sub, { size: 1.9, italic: true });
  c += img(254, 22, 150, 93.75, 'docs/technical/renders/webgl/t4_facturacion_cutaway.jpg', 'WebGL · componente real <Terminal checkin>', 'misma cámara oblicua (−30; 55; 110) → (72; 0; 28), fov 40°, cubierta oculta');
  c += img(254, 128, 150, 93.75, 'docs/technical/renders/cycles/t4_facturacion_cutaway_cycles.jpg', 'Blender Cycles · GLB texturizado importado', 'misma cámara; soles con la dirección de las luces de la escena; render de presentación');
  c += img(26, 176, 72, 45, 'docs/technical/renders/webgl/t4_facturacion_ck-a.jpg', 'WebGL · ojo a 1,60 m', 'hacia el bloque 796–799');
  c += img(102, 176, 72, 45, 'docs/technical/renders/cycles/t4_facturacion_ck-a_cycles.jpg', 'Cycles · misma cámara', '');
  c += img(178, 176, 72, 45, 'docs/technical/renders/app/app_passenger_facturacion_start.jpg', 'Aplicación real · tras «Empezar»', 'build de src/ sin cambios');
  await writeSheet(meta('T4-007', 'T4 P2 · axonometría y vistas', 'T4 level 2 · axonometric and rendered views', 7, {
    scale: 'sin escala',
    notes: [
      'Axonometría: proyección paralela desde el suroeste y por encima (dirección 1; −1,15; −1) de la escena de facturación sin cubierta, con eliminación de líneas ocultas. Sin escala.',
      'Comparación simulador / modelo / Blender: WebGL es el componente React real montado en una página documental; Cycles renderiza el GLB texturizado exportado de esa escena; la captura es la aplicación construida desde src/ (7976663). Las cámaras coinciden.',
      'El rótulo elevado del bloque 796–799 aparece en blanco (solo el marco) en WebGL y en Cycles: sus dos caras con textura quedan dentro de la caja del marco (T4-OBS-3, documentado, no corregido).',
      'Renders de presentación: no son mediciones. Materiales de Cycles convertidos por el importador glTF; iluminación equivalente en dirección, no en intensidad.',
    ],
  }), c, [...SCENE_SRC, 'docs/technical/models/t4/terminal_facturacion_geometry.glb', 'docs/technical/renders/webgl/t4_facturacion_cutaway.jpg', 'docs/technical/renders/cycles/t4_facturacion_cutaway_cycles.jpg', 'docs/technical/renders/webgl/t4_facturacion_ck-a.jpg', 'docs/technical/renders/cycles/t4_facturacion_ck-a_cycles.jpg', 'docs/technical/renders/app/app_passenger_facturacion_start.jpg'], { isoDir: V.iso.dir });
}

// ------------------------------------------------------------------------------------------------ T4-008
if (run('T4-008')) {
  let c = '';
  const cells: Array<[ScenarioKey, 'robot' | 'passenger', number, number]> = [['ab', 'robot', 30, 26], ['facturacion', 'robot', 188, 26], ['ab', 'passenger', 30, 128], ['facturacion', 'passenger', 188, 128]];
  for (const [sc, who, x, y] of cells) {
    const n = nav[sc], g = who === 'robot' ? n.robotGrid : n.passengerGrid, st = gridStats(g);
    const one = gridPng(`${GRID_DIR}/grid_${who}_${sc}.png`, g, n.navPlan.elements, { px: 1 });
    record(one, { format: 'png', reproducibility: 'visual', command: 'node --no-warnings tools/docs/t4/sheets.ts T4-008', variant: `rejilla de ocupación · ${who} · ${sc} (1 px = 1 celda de 0,25 m)`, units: '1 px = 0,25 m', sources: [...NAV_SOURCES, 'tools/docs/t4/sheets.ts'], params: { cols: st.cols, rows: st.rows, blocked: st.blocked, inflation: st.inflation } });
    const big = gridPng(`tools/docs/.cache/grid_${who}_${sc}_x4.png`, g, n.navPlan.elements, { px: 4 });
    c += image(x, y, 144, 80, pngUri(big));
    for (const e of n.navPlan.elements) if (!['start', 'waitZone', 'footprint'].includes(e.type)) c += `<path d="${shapePath(e.shape, x, y, 1)}" fill="none" stroke="${INK}" stroke-width="0.1"/>`;
    c += `<path d="${shapePath(el('SECTOR').shape, x, y, 1)}" fill="none" stroke="${INK}" stroke-width="0.2"/>`;
    c += dot(x + n.start.x, y + n.start.y, 0.6) + cross(x + n.home.x, y + n.home.y, 1);
    c += text(x, y + 84, `${who === 'robot' ? 'ROBOT' : 'PASAJERO'} · ESCENARIO ${sc === 'ab' ? 'A/B' : 'FACTURACIÓN'}`, { size: 2.6, weight: 700 });
    c += text(x, y + 87.6, `${nf(st.blocked)} de ${nf(st.cells)} celdas bloqueadas (${pct(st.blocked, st.cells)}) · huella ${m3(who === 'robot' ? DEFAULT_MISSION_PARAMS.robotNav.footprintRadius : DEFAULT_MISSION_PARAMS.passengerNav.footprintRadius)} + holgura ${m3(who === 'robot' ? DEFAULT_MISSION_PARAMS.robotNav.clearance : DEFAULT_MISSION_PARAMS.passengerNav.clearance)} + discretización ${m3(st.discretisationMargin)} = inflado ${m3(st.inflation)} m`, { size: 1.9 });
  }
  c += scaleBar(30, 222, 50, 1000, 'm');
  const fe = JSON.parse(JSON.stringify({ r: gridDiffs.robot, p: gridDiffs.passenger })) as { r: { newlyBlocked: number }; p: { newlyBlocked: number } };
  c += fixSym(legend(340, 30, [
    [swatch('#ffffff'), 'Celda libre'],
    [swatch('#c7ccd2'), 'Fuera del sector o junto a su borde'],
    [swatch('#4b5563'), 'Obstáculo del plano (dentro)'],
    [swatch('#9ca3af'), 'Inflado alrededor del obstáculo'],
    [swatch('#c2410c'), 'Mobiliario de facturación'],
    [swatch('#f6b98a'), 'Inflado del mobiliario'],
  ], 'LEYENDA'));
  c += text(340, 68, 'Efecto del mobiliario (facturación − A/B):', { size: 2, weight: 700 }) + text(340, 71.4, `robot +${nf(fe.r.newlyBlocked)} celdas · pasajero +${nf(fe.p.newlyBlocked)}`, { size: 2 }) + text(340, 74.8, '7 obstáculos: 4 cintas de fila, 3 quioscos', { size: 2 });
  c += text(340, 80, '● START-1 · × reposo del robot', { size: 2 });
  // inset 1:250 around block A (robot grid, check-in scenario): the inflation band becomes visible
  const iw = { x0: 36, y0: 8, x1: 51, y1: 28 }, ik = 4, ix = 342, iy = 98;
  c += image(ix, iy, (iw.x1 - iw.x0) * ik, (iw.y1 - iw.y0) * ik, pngUri(gridPng('tools/docs/.cache/grid_robot_facturacion_inset.png', nav.facturacion.robotGrid, nav.facturacion.navPlan.elements, { px: 8, win: iw })));
  c += `<clipPath id="inset"><rect x="${ix}" y="${iy}" width="${(iw.x1 - iw.x0) * ik}" height="${(iw.y1 - iw.y0) * ik}"/></clipPath><g clip-path="url(#inset)">`;
  for (const e of nav.facturacion.navPlan.elements) if (!['start', 'footprint'].includes(e.type)) c += `<path d="${shapePath(e.shape, ix - iw.x0 * ik, iy - iw.y0 * ik, ik)}" fill="none" stroke="${INK}" stroke-width="${e.type === 'waitZone' ? 0.2 : 0.15}"${e.type === 'waitZone' ? ' stroke-dasharray="1 0.6"' : ''}/>`;
  c += '</g>' + rect(ix, iy, (iw.x1 - iw.x0) * ik, (iw.y1 - iw.y0) * ik, LW.narrow);
  c += text(ix, iy + (iw.y1 - iw.y0) * ik + 4, 'DETALLE · BLOQUE A · ROBOT · FACTURACIÓN', { size: 2.2, weight: 700 }) + text(ix, iy + (iw.y1 - iw.y0) * ik + 7.4, '1:250 · x 36–51 m, y 8–28 m', { size: 2 });
  c += scaleBar(ix, iy + (iw.y1 - iw.y0) * ik + 14, 10, 250, 'm', 4);
  await writeSheet(meta('T4-008', 'T4 P2 · mapas de ocupación', 'T4 level 2 · occupancy grids', 8, {
    scale: '1:1000', sourceGeometry: ['src/sim/nav/grid.ts (buildGrid)', 'src/data/floorplans/t4-p2-checkin.json · src/data/checkin/t4-p2.checkin.json'],
    notes: [
      `Rejillas calculadas con buildGrid del simulador (sin modificarlo), celda de ${m2(plan.cellSize)} m (${nav.ab.robotGrid.cols} × ${nav.ab.robotGrid.rows}). Una celda está bloqueada si su centro queda a menos del inflado de un obstáculo o del borde del sector.`,
      'Facturación usa planWithFurniture (cintas de fila y quioscos como obstáculos) solo porque su escenario declara la configuración de facturación (mission.ts); A/B navega sin mobiliario.',
      'Huella y holgura del robot (0,275 + 0,15 m): supuestos de simulación (D-005). Pasajero: huella 0,25 m sin holgura (DEFAULT_MISSION_PARAMS).',
      `Ráster: 1 celda = 0,25 m = 0,25 mm a 1:1000. Las rejillas a 1 px por celda se guardan en ${GRID_DIR}/grid_*.png; los recuentos, en docs/technical/t4/data/navigation.json.`,
    ],
  }), c, [...NAV_SOURCES, 'tools/docs/t4/data.ts'], {});
}

// ------------------------------------------------------------------------------------------------ T4-009
if (run('T4-009')) {
  let c = '';
  const win = { x0: 28, y0: 6, x1: 104, y1: 58 }, k = 2, W = (win.x1 - win.x0) * k, H = (win.y1 - win.y0) * k;
  const COL = ['#1d4ed8', '#c2410c', '#15803d', '#7e22ce'];
  const panel = (sc: ScenarioKey, x: number, y: number) => {
    const n = nav[sc]; let s = '';
    const bg = gridPng(`tools/docs/.cache/grid_robot_${sc}_win.png`, n.robotGrid, n.navPlan.elements, { px: 4, win, light: true });
    s += image(x, y, W, H, pngUri(bg));
    const X = (v: number) => x + (v - win.x0) * k, Y = (v: number) => y + (v - win.y0) * k;
    s += `<clipPath id="w-${sc}"><rect x="${f(x)}" y="${f(y)}" width="${f(W)}" height="${f(H)}"/></clipPath><g clip-path="url(#w-${sc})">`;
    for (const e of n.navPlan.elements) if (!['start', 'footprint'].includes(e.type)) s += `<path d="${shapePath(e.shape, X(0), Y(0), k)}" fill="none" stroke="${INK}" stroke-width="${e.type === 'waitZone' ? 0.25 : 0.15}"${e.type === 'waitZone' ? ` stroke-dasharray="1 0.6"` : ''}/>`;
    n.routes.forEach((r, i) => {
      const col = COL[i % COL.length]!;
      if (r.robot) s += `<polyline points="${r.robot.points.map((p) => `${f(X(p.x))},${f(Y(p.y))}`).join(' ')}" fill="none" stroke="${col}" stroke-width="0.55" stroke-linejoin="round"/>`;
      if (r.passenger) s += `<polyline points="${r.passenger.points.map((p) => `${f(X(p.x))},${f(Y(p.y))}`).join(' ')}" fill="none" stroke="${col}" stroke-width="0.35" stroke-dasharray="1.6 0.9"/>`;
      const first = n.routes.findIndex((q) => q.robotStop.x === r.robotStop.x && q.robotStop.y === r.robotStop.y);
      if (first === i) s += cross(X(r.robotStop.x), Y(r.robotStop.y), 1.1) + text(X(r.robotStop.x) - 1.4, Y(r.robotStop.y) - 1.4, n.routes.filter((q) => q.robotStop.x === r.robotStop.x && q.robotStop.y === r.robotStop.y).map((q) => q.id).join(' / '), { size: 1.9, anchor: 'end', fill: col, weight: 700 });
    });
    s += '</g>' + rect(x, y, W, H, LW.narrow);
    s += dot(X(n.start.x), Y(n.start.y), 0.7) + text(X(n.start.x) + 1.5, Y(n.start.y) + 2.6, 'START-1', { size: 1.9 }) + cross(X(n.home.x), Y(n.home.y), 1.2) + text(X(n.home.x) + 1.5, Y(n.home.y) - 0.8, 'reposo', { size: 1.9 });
    s += text(x, y + H + 4, `ESCENARIO ${sc === 'ab' ? 'A/B (sin mobiliario)' : 'FACTURACIÓN (con mobiliario)'} · 1:500`, { size: 2.6, weight: 700 });
    return s;
  };
  c += panel('ab', 26, 24) + panel('facturacion', 26 + W + 10, 24);
  const ref = (id: string) => nav.ab.routes.find((r) => r.id === id);
  const rows = [['Escenario', 'Destino', 'Parada del robot', 'Robot (m)', 'Pasajero (m)', 'Nodos A* (robot)', 'Referencia A/B (m)'],
    ...(['ab', 'facturacion'] as const).flatMap((sc) => nav[sc].routes.map((r) => [sc === 'ab' ? 'A/B' : 'facturación', `${r.label}${r.kind === 'flight' ? ` → ${r.place}` : ''}`, `(${m1(r.robotStop.x)}; ${m1(r.robotStop.y)})`, r.robot ? m2(r.robot.length) : '—', r.passenger ? m2(r.passenger.length) : '—', r.robot ? nf(r.robot.expanded) : '—', sc === 'ab' ? `${m2(routesRef.routes[r.id]!.robotM)} / ${m2(routesRef.routes[r.id]!.passengerM)}` : ref(r.id) ? '—' : '—']))];
  c += table(26, 24 + H + 12, [24, 92, 30, 20, 22, 26, 34], rows, { size: 2, rowH: 4.3 }).svg;
  c += fixSym(legend(330, 140, [
    [lineSym(0.55, '', '#1d4ed8'), 'Ruta A* del robot (reposo → parada)'],
    [lineSym(0.35, '1.6 0.9', '#1d4ed8'), 'Ruta A* de referencia del pasajero'],
    [swatch('#d6dbe1'), 'Celda bloqueada (rejilla del robot)'],
    [swatch('#f6b98a'), 'Mobiliario y su inflado'],
  ], 'LEYENDA'));
  c += northArrow(FRAME.x1 - 12, 150);
  c += scaleBar(330, 186, 20, 500, 'm');
  await writeSheet(meta('T4-009', 'T4 P2 · navegación A* (A/B frente a facturación)', 'T4 level 2 · A* navigation (A/B vs check-in)', 9, {
    scale: '1:500', sourceGeometry: ['src/sim/nav/astar.ts (findPath) · src/sim/nav/grid.ts', 'src/sim/world/scenario.ts (resolveDestinations)'],
    notes: [
      'Rutas calculadas con findPath del simulador (A* de 8 vecinos con suavizado por línea de visión) sobre las rejillas de T4-008: robot desde su reposo hasta la parada de cada destino; pasajero desde START-1 hasta el centro de la zona de espera (referencia, el pasajero real lo conduce la persona participante).',
      'A/B: dos mostradores (CK-A, CK-B) sin mobiliario; las longitudes coinciden con docs/floorplans/t4-p2-checkin-routes.json (D-022). Facturación: tres vuelos (dos comparten la cola de CK-A) y el mostrador 785, con cintas y quioscos como obstáculos.',
      'Mismo destino físico, distinta ruta: la ruta de referencia del pasajero a la cola de CK-A pasa de 38,37 m (A/B) a 38,77 m (facturación) por las cintas de fila; la del robot no cambia (35,87 m).',
      'Ventana del plano: x 28–104 m, y 6–58 m (resto del sector en T4-002/T4-004).',
    ],
  }), c, [...NAV_SOURCES, ROUTES_REF, 'tools/docs/t4/data.ts'], { window: win });
}

// ------------------------------------------------------------------------------------------------ T4-010
if (run('T4-010')) {
  let c = '';
  const t = t12Schematic(), M = t.metres, kk = 1, ox = 34, oy = 40; // 1:1000
  const X = (x: number) => ox + x * kk, Y = (y: number) => oy + y * kk, off = t.section.west;
  const ORANGE = '#c2410c', dash = '1.2 0.7';
  // own T-12 measurements in section coordinates (dashed) under the model (solid); origin as in D-021
  for (const r of t.islands) { const x0 = r.x0 - off, x1 = r.x1 - off; if (x1 < 0 || x0 > 144) continue; c += `<rect x="${f(X(x0))}" y="${f(Y(r.y0))}" width="${f((x1 - x0) * kk)}" height="${f((r.y1 - r.y0) * kk)}" fill="none" stroke="${ORANGE}" stroke-width="0.3" stroke-dasharray="${dash}"/>` + text(X((x0 + x1) / 2), Y(r.y0) - 1.5, r.id, { size: 2.2, anchor: 'middle', fill: ORANGE, weight: 700 }); }
  for (const x of t.pillars.x.map((v) => v - off)) if (x > -2 && x < 146) c += `<circle cx="${f(X(x))}" cy="${f(Y(t.pillars.y))}" r="0.9" fill="none" stroke="${ORANGE}" stroke-width="0.3"/>`;
  for (const y of [t.coreBand.y0, t.coreBand.y1]) c += `<line x1="${f(X(0))}" y1="${f(Y(y))}" x2="${f(X(144))}" y2="${f(Y(y))}" stroke="${ORANGE}" stroke-width="0.3" stroke-dasharray="${dash}"/>`;
  const accIn = t.accesses.map((a) => ({ ...a, x0: a.x0 - off, x1: a.x1 - off })).filter((a) => a.x1 > 0 && a.x0 < 144);
  for (const a of accIn) c += `<rect x="${f(X(a.x0))}" y="${f(Y(t.coreBand.y0))}" width="${f((a.x1 - a.x0) * kk)}" height="${f((t.coreBand.y1 - t.coreBand.y0) * kk)}" fill="#fde7d6" stroke="${ORANGE}" stroke-width="0.25"/>` + text(X((a.x0 + a.x1) / 2), Y(t.coreBand.y1) + 3.6, a.id, { size: 2, anchor: 'middle', fill: ORANGE });
  for (const e of plan.elements) if (['island', 'column', 'blocked', 'glass', 'wall', 'footprint'].includes(e.type)) c += `<path d="${shapePath(e.shape, X(0), Y(0), kk)}" fill="none" stroke="${INK}" stroke-width="${e.type === 'footprint' ? 0.2 : 0.3}"/>`;
  c += viewLabel(X(72), Y(80) + 8, 'MODELO SOBRE LAS MEDICIONES PROPIAS DE T-12 · 1:1000', 'origen común: eje del pasillo R1/R2 (x) y eje del muro norte (y), D-021');
  c += scaleBar(X(0), Y(80) + 17, 50, 1000, 'm');
  c += fixSym(legend(X(0), Y(80) + 26, [[lineSym(0.3), 'Modelo (plano del simulador)'], [lineSym(0.3, dash, ORANGE), 'Mediciones propias de T-12 (islas, banda)'], [swatch('#fde7d6', ORANGE), 'Accesos medidos en T-12 (AC-n)']], 'LEYENDA'));
  // comparison table: model values measured on the GEOMETRY of the scene (GLB A/B)
  const ab = (id: string, i = 0) => meshBox('ab', id, i);
  const i1 = ab('I1'), i2 = ab('I2'), b3 = ab('BAND-3'), py2 = ab('PY-2', 1), py3 = ab('PY-3', 1);
  const axis = (b: THREE.Box3) => (b.min.x + b.max.x) / 2;
  const fp = el('SECTOR').shape; const fpDepth = fp.kind === 'polygon' ? Math.max(...fp.points.filter((p) => p.x === 144).map((p) => p.y)) : NaN;
  type Row = [string, string, number | null, [number, number] | null, [number, number] | null, number];
  const rowsData: Row[] = [
    ['Ancho de isla', 'cuerpo de I2', M['islandWidth']!.mAtRef, M['islandWidth']!.rangeByAxes, M['islandWidth']!.rangeWithReading, i2.max.x - i2.min.x],
    ['Largo de isla (N–S)', 'cuerpo de I2', M['islandLength']!.mAtRef, M['islandLength']!.rangeByAxes, M['islandLength']!.rangeWithReading, i2.max.z - i2.min.z],
    ['Paso entre islas', 'borde oeste I1 → I2', M['islandPitch']!.mAtRef, M['islandPitch']!.rangeByAxes, M['islandPitch']!.rangeWithReading, i2.min.x - i1.min.x],
    ['Paso de pilares', 'ejes de fuste PY-2 → PY-3', M['pillarPitch']!.mAtRef, M['pillarPitch']!.rangeByAxes, M['pillarPitch']!.rangeWithReading, axis(py3) - axis(py2)],
    ['Holgura norte', 'y = 0 → borde norte de isla', M['northClear']!.mAtRef, M['northClear']!.rangeByAxes, M['northClear']!.rangeWithReading, i2.min.z],
    ['Holgura sur', 'borde sur de isla → y = 57', M['southClear']!.mAtRef, M['southClear']!.rangeByAxes, M['southClear']!.rangeWithReading, fpDepth - i2.max.z],
    ['Fondo del vestíbulo', 'límite del sector', M['hallDepth']!.mAtRef, M['hallDepth']!.rangeByAxes, M['hallDepth']!.rangeWithReading, fpDepth],
    ['Banda de huecos', 'y = 57 → fin de BAND-3', M['southBand']!.mAtRef, M['southBand']!.rangeByAxes, M['southBand']!.rangeWithReading, b3.max.z - fpDepth],
    ['Largo de la sección', 'ejes de pasillo R1/R2 → R5/R6', t.section.length, t.section.lengthRange as [number, number], null, 144],
  ];
  const inR = (v: number, r: [number, number] | null) => (r ? (v >= r[0] - 0.005 && v <= r[1] + 0.005 ? 'sí' : 'no') : '—');
  const rows = [['Medida', 'Definición en el modelo', 'T-12', 'Rango escalas', 'Rango + lectura', 'Modelo', 'Δ', 'En rango'],
    ...rowsData.map(([n, d, v, ra, rr, mv]) => [n, d, v === null ? '—' : m2(v), ra ? `${m2(ra[0])}–${m2(ra[1])}` : '—', rr ? `${m2(rr[0])}–${m2(rr[1])}` : '—', m2(mv), v === null ? '—' : (mv - v >= 0 ? '+' : '') + m2(mv - v), `${inR(mv, ra)} / ${inR(mv, rr)}`])];
  c += table(186, 30, [30, 44, 13, 23, 23, 14, 13, 16], rows, { size: 1.95, rowH: 4.3 }).svg;
  // accesses: own measurement in section coordinates vs the gaps between the band floors of the model
  const bands = ['BAND-1', 'BAND-2', 'BAND-3', 'BAND-4', 'BAND-5'].map((id) => ab(id));
  const gaps = bands.slice(0, -1).map((b, i) => ({ x0: b.max.x, x1: bands[i + 1]!.min.x }));
  const arows = [['Acceso', 'T-12 x (m)', 'ancho', 'Modelo: hueco x (m)', 'ancho', 'Δ bordes (m)'], ...accIn.map((a) => { const g = gaps.reduce((best, q) => (Math.abs((q.x0 + q.x1) / 2 - (a.x0 + a.x1) / 2) < Math.abs((best.x0 + best.x1) / 2 - (a.x0 + a.x1) / 2) ? q : best)); return [a.id, `${m2(a.x0)}–${m2(a.x1)}`, m2(a.x1 - a.x0), `${m2(g.x0)}–${m2(g.x1)}`, m2(g.x1 - g.x0), `${m2(g.x0 - a.x0)} / ${m2(g.x1 - a.x1)}`]; })];
  c += text(186, 82, 'ACCESOS DE LA BANDA DENTRO DEL SECTOR', { size: 2.4, weight: 700 }) + table(186, 84, [16, 34, 14, 40, 14, 30], arows, { size: 1.95, rowH: 4.3 }).svg;
  c += text(186, 112, `Los cuatro huecos del modelo (5,00 m) coinciden con AC-1…AC-4 medidos (${m2(Math.min(...accIn.map((a) => a.x1 - a.x0)))}–${m2(Math.max(...accIn.map((a) => a.x1 - a.x0)))} m) con desplazamientos de bordes por debajo de 0,5 m (lectura ±0,54 m).`, { size: 2 });
  await writeSheet(meta('T4-010', 'T4 P2 · comparación con las referencias', 'T4 level 2 · comparison with the references', 10, {
    scale: '1:1000', sourceGeometry: ['docs/floorplans/comparison/t12-p14-measurements.json · t4-p2-scale.json', 'escena <Terminal> (GLB A/B)'],
    notes: [
      'Valores en m. Rangos: «escalas» usa las dos escalas observadas (0,27149–0,27536 m/px); «+ lectura» añade ±2 px por borde. Los valores del modelo se miden sobre las mallas de la escena (GLB), no se copian del JSON del plano.',
      'Las holguras se miden desde los límites del sector (y = 0 y y = 57), como en la propuesta C aprobada (D-021); el eje de la fachada acristalada está en y = 56,80 (T4-002).',
      'Ancho de isla y holgura sur quedan fuera del rango por escalas pero dentro del rango con lectura: el ancho se redondeó a 14 m y la holgura sur se ajustó para que el fondo sume 57 m (D-021).',
      'T-12 es un catálogo comercial sin escala ni cotas (© Aena / Exterior Plus): solo proporciones; la imagen no se reproduce (T-11). La correspondencia I1–I4 = R2–R5 es la aprobada en D-021.',
    ],
  }), c, [MEASUREMENTS, SCALE, PATHS.plan, 'docs/technical/models/t4/terminal_ab_geometry.glb', 'tools/docs/t4/data.ts'], {});
}

// ------------------------------------------------------------------------------------------------ T4-011
if (run('T4-011')) {
  let c = '';
  const blk = checkin.blocks.find((b) => b.id === 'CK-A')!, wz = blk.queueZone, k = 10; // 1:100
  const win = { x0: 40, x1: 50, y0: 10, y1: 20 };
  // (a) plan detail: horizontal cut at 1.5 m, cropped
  const planR = crop(planCut('facturacion'), { x0: win.x0, x1: win.x1, y0: -win.y1, y1: -win.y0 });
  const P = place(planR, 30 - win.x0 * k, 28 - win.y0 * k, k), px = (x: number) => P.X(x), py = (y: number) => P.Y(-y);
  c += `<path d="${shapePath({ kind: 'rect', x: 47, y: 10, w: 3, h: 10 }, P.X(0), P.Y(0), k)}" fill="#f1f5f9" stroke="none"/>`;
  c += drawView(P, { hidden: false, lw: LW.narrow, cutLw: 0.6 }) + rect(px(win.x0), py(win.y0), (win.x1 - win.x0) * k, (win.y1 - win.y0) * k, LW.thin);
  // robot footprint and clearance at the robot stop (navigation model, D-005), queue wait zone
  const rs = wz.robotStop, fpR = DEFAULT_MISSION_PARAMS.robotNav.footprintRadius, cl = DEFAULT_MISSION_PARAMS.robotNav.clearance;
  c += `<circle cx="${f(px(rs.x))}" cy="${f(py(rs.y))}" r="${f(fpR * k)}" fill="none" stroke="#1d4ed8" stroke-width="0.4"/><circle cx="${f(px(rs.x))}" cy="${f(py(rs.y))}" r="${f((fpR + cl) * k)}" fill="none" stroke="#1d4ed8" stroke-width="0.25" stroke-dasharray="1.2 0.8"/>`;
  c += leader(px(rs.x - fpR * 0.7), py(rs.y - fpR * 0.7), px(40.4), py(13.6), `robot: huella r ${m3(fpR)} + holgura ${m3(cl)} (D-005)`);
  // desk numbers and dimensions from the desk-front geometry (merged boxes, 24 vertices each)
  const fronts = scene('facturacion').filter((m) => m.path === 'checkin/desks-I2-west')[0]!.mesh.geometry.attributes['position']!;
  const boxes: THREE.Box3[] = []; for (let i = 0; i < fronts.count; i += 24) { const b = new THREE.Box3(); for (let j = i; j < i + 24; j++) b.expandByPoint(new THREE.Vector3(fronts.getX(j), fronts.getY(j), fronts.getZ(j))); boxes.push(b); }
  const inWin = boxes.filter((b) => b.max.z > win.y0 && b.min.z < win.y1).sort((a, b) => a.min.z - b.min.z);
  for (const d of blk.desks) c += text(px(d.position.x) + 4.5, py(d.position.y) + 0.9, String(d.number), { size: 2.6, weight: 700 });
  const d0 = inWin[1]!, d1 = inWin[2]!;
  c += dimV(py(d0.min.z), py(d0.max.z), px(win.x1) + 6, px(d0.max.x), px(d0.max.x), m2(d0.max.z - d0.min.z));
  c += dimV(py(d0.max.z), py(d1.min.z), px(win.x1) + 6, px(d0.max.x), px(d1.max.x), m2(d1.min.z - d0.max.z));
  c += dimV(py((d0.min.z + d0.max.z) / 2), py((d1.min.z + d1.max.z) / 2), px(win.x1) + 13, px(d0.max.x), px(d1.max.x), `paso ${m2((d1.min.z + d1.max.z) / 2 - (d0.min.z + d0.max.z) / 2)}`);
  const face = blk.faceX, bar = blk.barriers[0]!;
  const sign = meshBox('facturacion', 'checkin/block-CK-A', 1);
  c += dimH(px(bar.x1), px(face), py(bar.y) - 4, py(bar.y), py(bar.y), m2(face - bar.x1)) + dimH(px(bar.x0), px(face), py(bar.y) - 9, py(bar.y), py(bar.y), `cintas ${m2(face - bar.x0)}`);
  c += dimH(px(rs.x), px(face), py(win.y1) + 7, py(rs.y), py(win.y1), `parada del robot ${m2(face - rs.x)}`, { textSide: 'below' });
  if (wz.shape.kind === 'circle') { c += dimH(px(wz.shape.cx), px(face), py(win.y1) + 13, py(wz.shape.cy), py(win.y1), `centro de la zona de espera ${m2(face - wz.shape.cx)} · r ${m2(wz.shape.r)}`, { textSide: 'below' }); }
  c += dimH(px((sign.min.x + sign.max.x) / 2), px(face), py(win.y0) - 5, py(win.y0), py(win.y0), `eje del rótulo ${m2(face - (sign.min.x + sign.max.x) / 2)}`);
  c += viewLabel(px(45), py(win.y1) + 24, 'PLANTA DE DETALLE · BLOQUE 796–799 · CORTE A 1,50 m · 1:100');
  // (b) elevation from the aisle looking east (section at x = 42.0), cropped
  const el2 = crop(view('facturacion', V.west, { key: 'blkE', clip: { point: [42, 0, 0], normal: [1, 0, 0] }, res: 0.01 }), { x0: win.y0, x1: win.y1, y0: -0.05, y1: 5.4 });
  const E = place(el2, 178 - win.y0 * k, 92, k);
  c += drawView(E, { hidden: false, lw: LW.narrow, cutLw: 0.6 }) + line(E.X(win.y0), E.Y(0), E.X(win.y1), E.Y(0), LW.wide);
  const top = scene('facturacion').filter((m) => m.path === 'checkin/desks-I2-west')[1]!, topB = new THREE.Box3().setFromBufferAttribute(top.mesh.geometry.attributes['position'] as THREE.BufferAttribute);
  const strip = meshBox('facturacion', 'checkin/desks-I2-west/strip-I2-west', 0), gant = meshBox('facturacion', 'checkin/desks-I2-west', 2);
  const hs: Array<[number, string]> = [[DESK['height']!, 'frente'], [topB.max.y, 'encimera'], [gant.max.y, 'pórtico'], [strip.max.y, 'tira'], [sign.min.y, 'rótulo inf.'], [sign.max.y, 'rótulo sup.']];
  hs.forEach(([h], i) => { c += dimV(E.Y(0), E.Y(h), E.X(win.y1) + 5 + i * 6.5, E.X(win.y1), E.X(win.y1), m2(h)); });
  c += viewLabel(E.X(15), E.Y(0) + 8, 'ALZADO DESDE EL PASILLO (x = 42,00 m, mirando al este) · 1:100', 'el rótulo se ve de canto; cintas de fila delante del frente');
  // (c) section C-C across the face through desk 797, looking north
  const zc = blk.desks.find((d) => d.number === 797)!.position.y;
  const cc = crop(view('facturacion', V.south, { key: 'blkC', clip: { point: [0, 0, zc], normal: [0, 0, -1] }, res: 0.01 }), { x0: 40, x1: 50, y0: -0.05, y1: 5.4 });
  const S = place(cc, 178 - 40 * k, 180, k);
  c += drawView(S, { hidden: false, lw: LW.narrow, cutLw: 0.6 }) + line(S.X(40), S.Y(0), S.X(50), S.Y(0), LW.wide);
  c += dimH(S.X((gant.min.x + gant.max.x) / 2), S.X(face), S.Y(gant.max.y) - 4, S.Y(gant.max.y), S.Y(gant.max.y), `eje del pórtico ${m2(face - (gant.min.x + gant.max.x) / 2)}`);
  c += dimH(S.X(face - DESK['depth']!), S.X(face), S.Y(0) + 5, S.Y(0), S.Y(0), m2(DESK['depth']!), { textSide: 'below' });
  c += viewLabel(S.X(45), S.Y(0) + 13, `SECCIÓN C-C POR EL MOSTRADOR 797 (y = ${m2(zc)} m), MIRANDO AL NORTE · 1:100`);
  c += scaleBar(30, 222, 5, 100, 'm');
  const rows = [['Elemento (supuesto, Checkin.tsx)', 'Medida (m)'],
    ['Paso de mostradores', m2(checkin.config.numbering.pitch)], ['Frente: largo × fondo × alto', `${m2(d0.max.z - d0.min.z)} × ${m2(d0.max.x - d0.min.x)} × ${m2(d0.max.y)}`],
    ['Pórtico: altura · separación del frente', `${m2(gant.max.y)} · ${m2(face - (gant.min.x + gant.max.x) / 2)}`], ['Tira de números', `${m2(strip.min.y)}–${m2(strip.max.y)}`],
    ['Rótulo de bloque (marco)', `${m2(sign.max.x - sign.min.x)} × ${m2(sign.max.y - sign.min.y)} a ${m2(sign.min.y)}`],
    ['Cintas de fila desde el frente', `${m2(face - bar.x1)}–${m2(face - bar.x0)}`], ['Zona de espera: centro · radio', wz.shape.kind === 'circle' ? `${m2(face - wz.shape.cx)} · ${m2(wz.shape.r)}` : '—'],
    ['Parada del robot desde el frente', m2(face - rs.x)]];
  c += table(290, 120, [76, 38], rows, { size: 2, rowH: 4.4 }).svg;
  // (d) passenger avatar of the observation / researcher views (Actors.tsx), 1:50, from its exported GLB
  const avMs = loadSceneGlb('docs/technical/models/t4/passenger_avatar.glb'), avIn = hlrInput(avMs);
  const AF = place(hiddenLines(avIn, V.south, { res: 0.002 }), 318, 212, 20), AS = place(hiddenLines(avIn, V.west, { res: 0.002 }), 362, 212, 20);
  const bx = (i: number) => new THREE.Box3().setFromBufferAttribute(avMs[i]!.mesh.geometry.attributes['position'] as THREE.BufferAttribute);
  const body = bx(0), head = bx(1), nose = bx(2), pr = DEFAULT_MISSION_PARAMS.passengerNav.footprintRadius;
  c += drawView(AF, { hidden: false }) + drawView(AS, { hidden: false }) + line(AF.X(-0.4), AF.Y(0), AF.X(0.4), AF.Y(0), LW.wide) + line(AS.X(-0.4), AS.Y(0), AS.X(0.45), AS.Y(0), LW.wide);
  c += dimV(AF.Y(0), AF.Y(head.max.y), AF.X(body.min.x) - 9, AF.X(body.min.x), AF.X(head.min.x), m2(head.max.y));
  c += dimV(AF.Y(0), AF.Y((head.min.y + head.max.y) / 2), AF.X(body.min.x) - 4, AF.X(body.min.x), AF.X(head.min.x), m2((head.min.y + head.max.y) / 2));
  c += leader(AS.X(0), AS.Y(body.min.y), AS.X(0.4), AS.Y(0.5), `cápsula a ${m2(body.min.y)} del suelo`);
  c += dimH(AF.X(body.min.x), AF.X(body.max.x), AF.Y(0) + 4, AF.Y(0), AF.Y(0), `Ø${m2(body.max.x - body.min.x)}`, { textSide: 'below' });
  c += dimH(AS.X(-pr), AS.X(pr), AS.Y(0) + 4, AS.Y(0), AS.Y(0), `huella Ø${m2(2 * pr)}`, { textSide: 'below' });
  c += text(318, 212 - 1.9 * 20 - 3, 'AVATAR DEL PASAJERO · 1:50', { size: 2.4, weight: 700 }) + text(318, 212 - 1.9 * 20 + 0.4, 'frente y perfil (nariz a la derecha) · Actors.tsx', { size: 1.9, italic: true });
  c += scaleBar(318, 222, 1, 50, 'm', 4);
  void nose;
  await writeSheet(meta('T4-011', 'T4 P2 · detalle del bloque 796–799', 'T4 level 2 · detail of counters 796–799', 11, {
    scale: '1:100 · 1:50', sourceGeometry: ['src/scene/Checkin.tsx (DeskFace, BlockSignage)', 'src/data/checkin/t4-p2.checkin.json'],
    notes: [
      'Detalle del destino de la tarea de facturación (vuelos ZM2041 y ZM2043 → cola WZ-CK-A, cara oeste de I2 = R3): planta, alzado desde el pasillo y sección por el mostrador 797, de la escena real con eliminación de líneas ocultas. Cotas medidas sobre las mallas.',
      'Dimensiones de mostradores, pórticos, tiras, rótulos y cintas: supuestos de simulación (D-028); numeración ficticia. No representan el mobiliario real de Barajas.',
      'La huella del robot (r 0,275 m) y la holgura (0,15 m) son el modelo de navegación (D-005), no la forma del robot (ROB-005). El robot se detiene en la parada (robotStop) y el participante espera en la zona.',
      'Rótulo de bloque: sus caras con textura quedan dentro del marco de 0,04 m y no se ven en la escena (T4-OBS-3). Avatar del pasajero (solo vistas de observación e investigador): la cápsula empieza a 0,08 m del suelo (T4-OBS-4).',
    ],
  }), c, [...SCENE_SRC, PATHS.checkin, 'docs/technical/models/t4/terminal_facturacion_geometry.glb', 'docs/technical/models/t4/passenger_avatar.glb', 'src/scene/Actors.tsx'], { hlrRes: 0.01 });
}

await closeBrowser();
void [THREE, image, table, crop, groupBox, jpegUri, pngUri, scene, writeRaster, gridStats, NAV_SOURCES, DESK, checkin, roofY];
