// Canvas textures of the check-in signage (D-028): desk number strips, elevated block signs and the departures board.
// Own visual identity, system fonts, offline. All text comes from the check-in configuration (one source).
import * as THREE from 'three';
import type { Block, Desk, FidsRow, Airline } from '../sim/world/checkin.ts';
import { rangeLabel } from '../sim/world/checkin.ts';
import { BOARD, HEADERS, layoutBoard, checkBoardLayout, type Measure, type BoardRowText } from './boardLayout.ts';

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
 *  Layout in `boardLayout.ts`: columns from the measured text widths with a gap visible from AC-2; flight numbers share
 *  one left edge and destinations start under the DESTINO header; time, flight and range keep their base size, long
 *  destination and airline names shrink (≥ 70 %) and are then cut with an ellipsis. The bounds check result travels with
 *  the texture (`userData.layout.violations`) and is logged if not empty. */
export const BOARD_TOP = 210, BOARD_ROW = 170, BOARD_PAD = 50;
export function boardTexture(rows: FidsRow[]): THREE.CanvasTexture {
  const w = BOARD.width, M = BOARD.margin, h = BOARD_TOP + rows.length * BOARD_ROW + BOARD_PAD, [c, g] = canvas(w, h);
  const measure: Measure = (px, weight, text) => { g.font = `${weight} ${px}px ${FONT}`; return g.measureText(text).width; };
  const font = (f: { px: number; weight: number }) => `${f.weight} ${f.px}px ${FONT}`;
  const texts: BoardRowText[] = rows.map((r) => ({
    std: r.flight.std, flight: `${r.flight.airline} ${r.flight.number}`, dest: `${r.flight.destination.city['es']} · ${r.flight.destination.iata}`,
    air: r.airline.name, range: rangeLabel(r.block.range.first, r.block.range.last), sub: `Isla ${r.block.islandRef} · ${r.flight.status['es']}`,
  }));
  const L = layoutBoard(texts, measure), violations = checkBoardLayout(L, measure);
  if (violations.length) console.error('[board] layout out of bounds:', violations);
  g.fillStyle = INK; g.fillRect(0, 0, w, h);
  g.fillStyle = BADGE; g.fillRect(0, 0, w, 14);
  g.fillStyle = '#ffffff'; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.font = `800 92px ${FONT}`; g.fillText('Facturación · Check-in', M, 92);
  g.font = `500 52px ${FONT}`; g.fillStyle = 'rgba(255,255,255,.75)'; g.textAlign = 'right'; g.fillText('Salidas · Departures', w - M, 92);
  g.fillStyle = 'rgba(255,255,255,.55)'; g.font = font(L.fonts.head); g.textAlign = 'left';
  HEADERS.forEach((t, i) => g.fillText(t, L.cols[i]!, 170));
  g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(M, 196, w - 2 * M, 3);
  L.rows.forEach((r, i) => {
    const y = BOARD_TOP + i * BOARD_ROW + BOARD_ROW / 2;
    g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'transparent'; g.fillRect(30, y - BOARD_ROW / 2, w - 60, BOARD_ROW);
    g.fillStyle = '#ffffff'; g.textAlign = 'left';
    g.font = font(L.fonts.std); g.fillText(r.std, L.cols[0]!, y);
    g.font = font(L.fonts.flight); g.fillText(r.flight, L.cols[1]!, y);
    g.font = font(L.fonts.dest); g.fillText(r.dest, L.cols[2]!, y);
    g.fillStyle = rows[i]!.airline.color; g.beginPath(); g.arc(L.cols[3]! + 18, y, 18, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.font = font(L.fonts.air); g.fillText(r.air, L.cols[3]! + BOARD.dot, y);
    g.fillStyle = BADGE; g.font = font(L.fonts.range); g.fillText(r.range, L.cols[4]!, y - 14);
    g.fillStyle = 'rgba(255,255,255,.75)'; g.font = font(L.fonts.sub); g.fillText(r.sub, L.cols[4]!, y + 56);
  });
  const t = finish(c); t.userData['layout'] = { ...L, violations }; return t;
}
export const BOARD_ASPECT = (rows: number) => BOARD.width / (BOARD_TOP + rows * BOARD_ROW + BOARD_PAD);
export { PAPER };
