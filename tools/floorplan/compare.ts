// Own schematic comparison (distributable): reference proportions measured on T-12 p.14 vs the current didactic model.
// Both are normalised so that ONE ISLAND LENGTH = 1 (the reference has no scale). No pixel of the reference is reproduced.
// Usage: node tools/floorplan/compare.ts → docs/floorplans/comparison/t4-p2-comparison.svg + ratios JSON
import { readFileSync, writeFileSync } from 'node:fs';
import { floorPlanSchema } from '../../src/sim/world/floorplan.ts';

interface Box { id: string; x0: number; x1: number; y0: number; y1: number }
const M = JSON.parse(readFileSync('docs/floorplans/comparison/t12-p14-measurements.json', 'utf8')) as {
  hall: { west: number; east: number; north: number; south: number }; islands: Box[]; pillars: { y: number; x: number[] };
  coreBand: { north: number; south: number }; accesses: Array<{ id: string; x0: number; x1: number }>; raster: { readingErrorPx: number }; carSymbolLengthPx: number;
};
const plan = floorPlanSchema.parse(JSON.parse(readFileSync('docs/floorplans/comparison/t4-p2-checkin-v1.json', 'utf8')));

// ---------- reference ratios
const isl = M.islands;
const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
const W = mean(isl.map((b) => b.x1 - b.x0)), L = mean(isl.map((b) => b.y1 - b.y0));
const pitches = isl.slice(1).map((b, i) => (b.x0 + b.x1) / 2 - (isl[i]!.x0 + isl[i]!.x1) / 2), P = mean(pitches);
const pillarPitch = mean(M.pillars.x.slice(1).map((x, i) => x - M.pillars.x[i]!));
const hallDepth = M.hall.south - M.hall.north, coreDepth = M.coreBand.south - M.coreBand.north;
const accessW = mean(M.accesses.map((a) => a.x1 - a.x0));
const ref = {
  islandAspectLW: L / W, pitchOverLength: P / L, aisleOverWidth: (P - W) / W, hallDepthOverLength: hallDepth / L,
  northClearOverLength: (isl[0]!.y0 - M.hall.north) / L, southClearOverLength: (M.hall.south - isl[0]!.y1) / L,
  coreBandOverLength: coreDepth / L, accessWidthOverPitch: accessW / P, pillarPitchOverIslandPitch: pillarPitch / P,
  pillarRowAtIslandMidDepth: Math.abs(M.pillars.y - (isl[0]!.y0 + isl[0]!.y1) / 2) / L,
  pitchSpreadPx: Math.max(...pitches) - Math.min(...pitches),
};
// ---------- model ratios (current floorplan JSON)
const mIsl = plan.elements.filter((e) => e.type === 'island').map((e) => { if (e.shape.kind !== 'rect') throw new Error(); return e.shape; }).sort((a, b) => a.x - b.x);
const mW = mIsl[0]!.w, mL = mIsl[0]!.h, mP = mIsl[1]!.x - mIsl[0]!.x;
const sec = plan.elements.find((e) => e.id === 'W-SECURITY')!.shape, glass = plan.elements.filter((e) => e.type === 'glass' && !e.id.includes('DOOR'));
if (sec.kind !== 'rect') throw new Error();
const mNorth = sec.y + sec.h, mSouth = Math.min(...glass.map((g) => (g.shape.kind === 'rect' ? g.shape.y : 99)));
const cols = plan.elements.filter((e) => e.type === 'column').map((e) => (e.shape.kind === 'circle' ? e.shape : null)!);
const colRows = new Set(cols.map((c) => c.cy)).size, colX = [...new Set(cols.map((c) => c.cx))].sort((a, b) => a - b);
const model = {
  islandAspectLW: mL / mW, pitchOverLength: mP / mL, aisleOverWidth: (mP - mW) / mW, hallDepthOverLength: (mSouth - mNorth) / mL,
  northClearOverLength: (mIsl[0]!.y - mNorth) / mL, southClearOverLength: (mSouth - (mIsl[0]!.y + mIsl[0]!.h)) / mL,
  coreBandOverLength: 0, accessWidthOverPitch: 4 / mP, pillarPitchOverIslandPitch: (colX[1]! - colX[0]!) / mP, pillarRows: colRows,
};
const scale = { carMetres: [4.2, 4.8], mPerPx: [4.2 / M.carSymbolLengthPx, 4.8 / M.carSymbolLengthPx] };
const approx = (px: number) => `${(px * scale.mPerPx[0]!).toFixed(1)}–${(px * scale.mPerPx[1]!).toFixed(1)} m`;
const approxMetres = { islandWidth: approx(W), islandLength: approx(L), islandPitch: approx(P), aisle: approx(P - W), hallDepth: approx(hallDepth), coreBand: approx(coreDepth), accessWidth: approx(accessW), hallEastWest: approx(M.hall.east - M.hall.west) };
writeFileSync('docs/floorplans/comparison/t4-p2-ratios.json', JSON.stringify({ unitsNote: 'ratios are dimensionless (island length = 1)', reference: ref, model, carSymbolScale: scale, approxMetresFromCarSymbol: approxMetres }, null, 2) + '\n');

// ---------- schematic SVG: two panels, island length = 1 → S px
const S = 120, pad = 40, panelH = 2.3 * S;
const out: string[] = [];
const refX = (x: number) => ((x - isl[1]!.x0) / L) * S; // origin at R2 west edge
const refY = (y: number) => ((y - M.hall.north) / L) * S;
const modX = (x: number) => ((x - mIsl[0]!.x) / mL) * S; // origin at I1 west edge
const modY = (y: number) => ((y - mNorth) / mL) * S;
const width = Math.max(1180, Math.max(refX(isl[4]!.x1 + 70), modX(plan.width)) + 2 * pad + 60);
const height = 2 * panelH + 3 * pad + 150;
out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="Inter, Helvetica, Arial, sans-serif" font-size="12"><rect width="100%" height="100%" fill="#fff"/>`);
out.push(`<text x="${pad}" y="24" font-size="16" font-weight="700">Comparación esquemática · sector de facturación T4-P2 · elaboración propia</text>`);
out.push(`<text x="${pad}" y="42" fill="#555">Ambos paneles normalizados a la longitud de una isla = 1 (la referencia no tiene escala). No reproduce la imagen de la fuente: son proporciones medidas (±${M.raster.readingErrorPx} px).</text>`);
function panel(y0: number, title: string, sub: string, draw: (g: string[]) => void) {
  out.push(`<g transform="translate(${pad + 20},${y0})"><text y="-10" font-weight="700" font-size="14">${title}</text><text y="6" fill="#555" font-size="11">${sub}</text><g transform="translate(0,22)">`);
  const g: string[] = []; draw(g); out.push(...g); out.push('</g></g>');
}
// reference panel: R2..R5, AC-1..AC-3, pillars, hall, core band
panel(80, 'Referencia T-12 p. 14 (proporciones medidas): islas R2–R5, acceso AC-2', 'Fila única de pilares en Y entre islas · banda de huecos (aspas) con pasos de acceso entre el vestíbulo y el vial', (g) => {
  const x1 = refX(isl[4]!.x1 + 70);
  g.push(`<rect x="${refX(isl[1]!.x0 - 60)}" y="0" width="${x1 - refX(isl[1]!.x0 - 60)}" height="${refY(M.hall.south)}" fill="#f6f7f8" stroke="#333"/>`);
  g.push(`<rect x="${refX(isl[1]!.x0 - 60)}" y="${refY(M.coreBand.north)}" width="${x1 - refX(isl[1]!.x0 - 60)}" height="${refY(M.coreBand.south) - refY(M.coreBand.north)}" fill="#e3e6ea" stroke="#999"/>`);
  for (const a of M.accesses.filter((a) => a.x1 < isl[4]!.x1 + 70 && a.x0 > isl[1]!.x0 - 60)) {
    const hl = a.id === 'AC-2';
    g.push(`<rect x="${refX(a.x0)}" y="${refY(M.coreBand.north)}" width="${refX(a.x1) - refX(a.x0)}" height="${refY(M.coreBand.south) - refY(M.coreBand.north)}" fill="${hl ? '#e53935' : '#fff'}" stroke="${hl ? '#e53935' : '#999'}"/>`);
    g.push(`<text x="${refX((a.x0 + a.x1) / 2)}" y="${refY(M.coreBand.south) + 16}" text-anchor="middle" font-weight="${hl ? 700 : 400}" fill="${hl ? '#e53935' : '#555'}">${a.id}</text>`);
  }
  for (const b of isl.slice(1, 5)) {
    const hl = b.id === 'R3' || b.id === 'R4';
    g.push(`<rect x="${refX(b.x0)}" y="${refY(b.y0)}" width="${refX(b.x1) - refX(b.x0)}" height="${refY(b.y1) - refY(b.y0)}" fill="${hl ? '#cfe0fb' : '#c9d2dc'}" stroke="${hl ? '#2f6fdb' : '#666'}" stroke-width="${hl ? 2.5 : 1}"/>`);
    g.push(`<text x="${refX((b.x0 + b.x1) / 2)}" y="${refY(b.y0) - 6}" text-anchor="middle" font-weight="700">${b.id}</text>`);
  }
  for (const x of M.pillars.x.filter((x) => x > isl[1]!.x0 - 60 && x < isl[4]!.x1 + 70)) g.push(`<circle cx="${refX(x)}" cy="${refY(M.pillars.y)}" r="5" fill="#f2c14e" stroke="#7a4fb3"/>`);
  g.push(`<text x="${refX(isl[2]!.x0) - 4}" y="${refY(isl[2]!.y0 + 40)}" text-anchor="end" fill="#2f6fdb" font-size="11">↔ CK-A</text><text x="${refX(isl[3]!.x1) + 4}" y="${refY(isl[3]!.y1 - 30)}" fill="#2f6fdb" font-size="11">CK-B ↔</text>`);
  g.push(`<text x="${refX(isl[1]!.x0 - 60) + 4}" y="${refY(M.hall.north) + 14}" fill="#555" font-size="11">▲ control de seguridad (centrado al norte, fuera del recorte)</text>`);
  g.push(`<text x="${refX(isl[1]!.x0 - 60) + 4}" y="${refY(M.coreBand.south) + 34}" fill="#555" font-size="11">▼ vial</text>`);
});
// model panel
panel(80 + panelH + pad + 40, 'Modelo actual (floorplan t4-p2-checkin v1, D-014/D-017): islas I1–I4, acceso A-1 y START-1', 'Retícula de pilares 18 × 9 m (6 filas) · fachada acristalada directa · cotas supuestas (D-014)', (g) => {
  const x0 = modX(-1), x1 = modX(plan.width);
  g.push(`<rect x="${x0}" y="0" width="${x1 - x0}" height="${modY(mSouth)}" fill="#f6f7f8" stroke="#333"/>`);
  for (const e of plan.elements.filter((e) => e.type === 'glass' && e.shape.kind === 'rect' && !e.id.includes('DOOR'))) { const s = e.shape as { x: number; y: number; w: number; h: number }; g.push(`<rect x="${modX(s.x)}" y="${modY(s.y)}" width="${modX(s.x + s.w) - modX(s.x)}" height="${modY(s.y + s.h) - modY(s.y)}" fill="#9ec9e2"/>`); }
  g.push(`<rect x="${modX(10)}" y="${modY(57)}" width="${modX(14) - modX(10)}" height="${modY(60) - modY(57)}" fill="#e53935"/><text x="${modX(12)}" y="${modY(60) + 16}" text-anchor="middle" fill="#e53935" font-weight="700">A-1</text>`);
  mIsl.forEach((s, i) => { const hl = i === 1 || i === 2; g.push(`<rect x="${modX(s.x)}" y="${modY(s.y)}" width="${modX(s.x + s.w) - modX(s.x)}" height="${modY(s.y + s.h) - modY(s.y)}" fill="${hl ? '#cfe0fb' : '#c9d2dc'}" stroke="${hl ? '#2f6fdb' : '#666'}" stroke-width="${hl ? 2.5 : 1}"/><text x="${modX(s.x + s.w / 2)}" y="${modY(s.y) - 6}" text-anchor="middle" font-weight="700">I${i + 1}</text>`); });
  for (const c of cols) g.push(`<circle cx="${modX(c.cx)}" cy="${modY(c.cy)}" r="4" fill="#f2c14e" stroke="#7a4fb3"/>`);
  g.push(`<circle cx="${modX(plan.start.position.x)}" cy="${modY(plan.start.position.y)}" r="6" fill="#e0663a"/><text x="${modX(plan.start.position.x) + 9}" y="${modY(plan.start.position.y) + 4}" fill="#e0663a" font-size="11">START-1</text>`);
  g.push(`<text x="${modX(30.5) - 4}" y="${modY(22)}" text-anchor="end" fill="#2f6fdb" font-size="11">↔ CK-A</text><text x="${modX(53.5) + 4}" y="${modY(36)}" fill="#2f6fdb" font-size="11">CK-B ↔</text>`);
});
// legend
const ly = 2 * panelH + 3 * pad + 70;
out.push(`<g transform="translate(${pad + 20},${ly})" font-size="11"><rect width="14" height="14" fill="#cfe0fb" stroke="#2f6fdb" stroke-width="2"/><text x="20" y="11">las dos islas comparadas (destinos CK-A y CK-B)</text>
<rect x="300" width="14" height="14" fill="#e53935"/><text x="320" y="11">el acceso comparado</text>
<circle cx="487" cy="7" r="5" fill="#f2c14e" stroke="#7a4fb3"/><text x="497" y="11">pilar en Y</text>
<rect x="580" width="14" height="14" fill="#e3e6ea" stroke="#999"/><text x="600" y="11">banda de huecos con pasos de acceso (referencia)</text></g>`);
out.push('</svg>');
writeFileSync('docs/floorplans/comparison/t4-p2-comparison.svg', out.join('\n'));
console.log(JSON.stringify({ reference: Object.fromEntries(Object.entries(ref).map(([k, v]) => [k, +v.toFixed(3)])), model: Object.fromEntries(Object.entries(model).map(([k, v]) => [k, +(+v).toFixed(3)])), approxMetres }, null, 1));
