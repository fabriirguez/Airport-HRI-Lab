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

/** Departures / check-in board (FIDS) at the entrance: one row per flight, with its counter range and island. */
export const BOARD_TOP = 210, BOARD_ROW = 170, BOARD_PAD = 50;
export function boardTexture(rows: FidsRow[]): THREE.CanvasTexture {
  const w = 2048, h = BOARD_TOP + rows.length * BOARD_ROW + BOARD_PAD, [c, g] = canvas(w, h);
  g.fillStyle = INK; g.fillRect(0, 0, w, h);
  g.fillStyle = BADGE; g.fillRect(0, 0, w, 14);
  g.fillStyle = '#ffffff'; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.font = `800 92px ${FONT}`; g.fillText('Facturación · Check-in', 60, 92);
  g.font = `500 52px ${FONT}`; g.fillStyle = 'rgba(255,255,255,.75)'; g.textAlign = 'right'; g.fillText('Salidas · Departures', w - 60, 92);
  const cols = [60, 290, 620, 1080, 1560]; // salida, vuelo, destino, compañía, mostradores
  g.fillStyle = 'rgba(255,255,255,.55)'; g.font = `600 36px ${FONT}`; g.textAlign = 'left';
  ['SALIDA', 'VUELO', 'DESTINO', 'COMPAÑÍA', 'MOSTRADORES'].forEach((t, i) => g.fillText(t, cols[i]!, 170));
  g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(60, 196, w - 120, 3);
  rows.forEach((r, i) => {
    const y = BOARD_TOP + i * BOARD_ROW + BOARD_ROW / 2;
    g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'transparent'; g.fillRect(30, y - BOARD_ROW / 2, w - 60, BOARD_ROW);
    g.fillStyle = '#ffffff'; g.font = `700 80px ${FONT}`; g.textAlign = 'left';
    g.fillText(r.flight.std, cols[0]!, y);
    g.fillText(`${r.flight.airline} ${r.flight.number}`, cols[1]!, y);
    g.font = `600 68px ${FONT}`; g.fillText(`${r.flight.destination.city['es']} · ${r.flight.destination.iata}`, cols[2]!, y);
    g.fillStyle = r.airline.color; g.beginPath(); g.arc(cols[3]! + 18, y, 18, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.font = `500 50px ${FONT}`; g.fillText(r.airline.name, cols[3]! + 52, y);
    g.fillStyle = BADGE; g.font = `800 96px ${FONT}`; g.fillText(rangeLabel(r.block.range.first, r.block.range.last), cols[4]!, y - 14);
    g.fillStyle = 'rgba(255,255,255,.75)'; g.font = `500 40px ${FONT}`; g.fillText(`Isla ${r.block.islandRef} · ${r.flight.status['es']}`, cols[4]!, y + 56);
  });
  return finish(c);
}
export const BOARD_ASPECT = (rows: number) => 2048 / (BOARD_TOP + rows * BOARD_ROW + BOARD_PAD);
export { PAPER };
