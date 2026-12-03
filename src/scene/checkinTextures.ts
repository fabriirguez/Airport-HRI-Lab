// Canvas textures of the check-in signage (D-028): desk number strips, elevated block signs and the departures board.
// Own visual identity, system fonts, offline. All text comes from the check-in configuration (one source).
import * as THREE from 'three';
import type { Block, Desk, FidsRow, Airline } from '../sim/world/checkin.ts';
import { rangeLabel } from '../sim/world/checkin.ts';

const FONT = 'system-ui, -apple-system, Helvetica, Arial, sans-serif';
const INK = '#10203a', PAPER = '#f6f7f9', BADGE = '#f2c14e', CLOSED = '#2b2f36', CLOSED_INK = '#9aa1aa';
function finish(c: HTMLCanvasElement): THREE.CanvasTexture { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function canvas(w: number, h: number) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; }
function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

/** One cell per desk, in the order given (the caller sorts them as seen from the aisle, left to right). */
export const STRIP_CELL = 192, STRIP_H = 144;
export function numberStripTexture(desks: Desk[], airlineOf: (blockId: string | null) => Airline | undefined): THREE.CanvasTexture {
  const [c, g] = canvas(STRIP_CELL * desks.length, STRIP_H);
  desks.forEach((d, i) => {
    const x = i * STRIP_CELL, al = d.enabled ? airlineOf(d.blockId) : undefined;
    g.fillStyle = al ? al.color : CLOSED; g.fillRect(x, 0, STRIP_CELL, STRIP_H);
    g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x + STRIP_CELL - 2, 0, 2, STRIP_H); // cell separator
    g.fillStyle = al ? '#ffffff' : CLOSED_INK; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `800 ${Math.round(STRIP_H * 0.52)}px ${FONT}`; g.fillText(String(d.number), x + STRIP_CELL / 2, STRIP_H * 0.42);
    g.font = `600 ${Math.round(STRIP_H * 0.17)}px ${FONT}`; g.fillText(al ? 'Abierto' : 'Cerrado', x + STRIP_CELL / 2, STRIP_H * 0.8);
  });
  const t = finish(c); t.anisotropy = 16; return t;
}

/** Elevated sign hung over the aisle in front of a block: letter badge, range, airline and island. */
export function blockSignTexture(block: Block): THREE.CanvasTexture {
  const w = 2048, h = 680, [c, g] = canvas(w, h);
  g.fillStyle = INK; g.fillRect(0, 0, w, h);
  g.fillStyle = block.airline.color; g.fillRect(0, 0, w, 22);
  // letter badge
  g.fillStyle = BADGE; roundRect(g, 60, 90, 420, 420, 40); g.fill();
  g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 320px ${FONT}`; g.fillText(block.letter, 270, 312);
  // range + airline + island
  g.fillStyle = '#ffffff'; g.textAlign = 'left';
  g.font = `800 230px ${FONT}`; g.fillText(`Mostradores ${rangeLabel(block.range.first, block.range.last)}`, 560, 230);
  g.font = `700 120px ${FONT}`; g.fillStyle = block.airline.color; roundRect(g, 560, 380, 1100, 180, 30); g.fill();
  g.fillStyle = '#ffffff'; g.fillText(block.airline.name, 600, 472);
  g.fillStyle = BADGE; g.font = `700 110px ${FONT}`; g.textAlign = 'right'; g.fillText(`Isla ${block.islandRef}`, w - 70, 472);
  return finish(c);
}

/** Departures / check-in board (FIDS) at the entrance: one row per flight, with its counter range and island.
 *  Columns are laid out from the MEASURED width of their texts, with a gap between columns that stays visible from the
 *  AC-2 entrance (≥ GAP_MIN px on a 2048 px canvas = 10 m board); flight numbers share one left edge and destinations
 *  start exactly under the DESTINO header. Font sizes are kept (legibility from the passenger's position). */
export const BOARD_TOP = 210, BOARD_ROW = 170, BOARD_PAD = 50;
const BOARD_W = 2048, BOARD_MARGIN = 60, GAP_MIN = 70, GAP_TARGET = 110;
export function boardTexture(rows: FidsRow[]): THREE.CanvasTexture {
  const w = BOARD_W, h = BOARD_TOP + rows.length * BOARD_ROW + BOARD_PAD, [c, g] = canvas(w, h);
  const widest = (font: string, texts: string[]) => { g.font = font; return Math.max(0, ...texts.map((t) => g.measureText(t).width)); };
  const fonts = (k: number) => ({ std: `700 ${Math.round(80 * k)}px ${FONT}`, flight: `700 ${Math.round(80 * k)}px ${FONT}`, dest: `600 ${Math.round(68 * k)}px ${FONT}`, air: `500 ${Math.round(50 * k)}px ${FONT}`, range: `800 ${Math.round(96 * k)}px ${FONT}`, sub: `500 ${Math.round(40 * k)}px ${FONT}`, head: `600 ${Math.round(36 * k)}px ${FONT}` });
  const texts = {
    std: rows.map((r) => r.flight.std), flight: rows.map((r) => `${r.flight.airline} ${r.flight.number}`),
    dest: rows.map((r) => `${r.flight.destination.city['es']} · ${r.flight.destination.iata}`), air: rows.map((r) => r.airline.name),
    range: rows.map((r) => rangeLabel(r.block.range.first, r.block.range.last)), sub: rows.map((r) => `Isla ${r.block.islandRef} · ${r.flight.status['es']}`),
  };
  const DOT = 52; // airline colour dot + space before the name
  // widths of the five columns (headers included) at a font scale k; the texts must fit with at least GAP_MIN between columns
  const measure = (k: number) => { const F = fonts(k); return { F, widths: [Math.max(widest(F.std, texts.std), widest(F.head, ['SALIDA'])), Math.max(widest(F.flight, texts.flight), widest(F.head, ['VUELO'])),
    Math.max(widest(F.dest, texts.dest), widest(F.head, ['DESTINO'])), DOT + Math.max(widest(F.air, texts.air), widest(F.head, ['COMPAÑÍA']) - DOT),
    Math.max(widest(F.range, texts.range), widest(F.sub, texts.sub), widest(F.head, ['MOSTRADORES']))] }; };
  // the base sizes are the ones legible from START-1; they shrink only as much as the longest texts require (never below 80 %)
  let k = 1, m = measure(k);
  for (let i = 0; i < 12 && m.widths.reduce((a, b) => a + b, 0) + 4 * GAP_MIN > w - 2 * BOARD_MARGIN && k > 0.8; i++) { k = Math.max(0.8, k - 0.02); m = measure(k); }
  const { F, widths } = m;
  const avail = w - 2 * BOARD_MARGIN - widths.reduce((a, b) => a + b, 0);
  const gap = Math.max(GAP_MIN, Math.min(GAP_TARGET, avail / 4));
  const cols = widths.reduce<number[]>((acc, wi, i) => { acc.push(i === 0 ? BOARD_MARGIN : acc[i - 1]! + widths[i - 1]! + gap); void wi; return acc; }, []);
  g.fillStyle = INK; g.fillRect(0, 0, w, h);
  g.fillStyle = BADGE; g.fillRect(0, 0, w, 14);
  g.fillStyle = '#ffffff'; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.font = `800 92px ${FONT}`; g.fillText('Facturación · Check-in', BOARD_MARGIN, 92);
  g.font = `500 52px ${FONT}`; g.fillStyle = 'rgba(255,255,255,.75)'; g.textAlign = 'right'; g.fillText('Salidas · Departures', w - BOARD_MARGIN, 92);
  g.fillStyle = 'rgba(255,255,255,.55)'; g.font = F.head; g.textAlign = 'left';
  ['SALIDA', 'VUELO', 'DESTINO', 'COMPAÑÍA', 'MOSTRADORES'].forEach((t, i) => g.fillText(t, cols[i]!, 170));
  g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(BOARD_MARGIN, 196, w - 2 * BOARD_MARGIN, 3);
  rows.forEach((r, i) => {
    const y = BOARD_TOP + i * BOARD_ROW + BOARD_ROW / 2;
    g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'transparent'; g.fillRect(30, y - BOARD_ROW / 2, w - 60, BOARD_ROW);
    g.fillStyle = '#ffffff'; g.textAlign = 'left';
    g.font = F.std; g.fillText(texts.std[i]!, cols[0]!, y);
    g.font = F.flight; g.fillText(texts.flight[i]!, cols[1]!, y);
    g.font = F.dest; g.fillText(texts.dest[i]!, cols[2]!, y);
    g.fillStyle = r.airline.color; g.beginPath(); g.arc(cols[3]! + 18, y, 18, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.font = F.air; g.fillText(texts.air[i]!, cols[3]! + DOT, y);
    g.fillStyle = BADGE; g.font = F.range; g.fillText(texts.range[i]!, cols[4]!, y - 14);
    g.fillStyle = 'rgba(255,255,255,.75)'; g.font = F.sub; g.fillText(texts.sub[i]!, cols[4]!, y + 56);
  });
  const t = finish(c); t.userData['layout'] = { cols, widths, gap, fontScale: k }; return t;
}
export const BOARD_ASPECT = (rows: number) => 2048 / (BOARD_TOP + rows * BOARD_ROW + BOARD_PAD);
export { PAPER };
