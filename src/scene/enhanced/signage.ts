// Enhanced Edition G.6 · typography of the raised block signs (T4-OBS-3 follow-up; perceptual change PC-G6-1, P-8).
// The v1.0 sign (src/scene/checkinTextures.ts, unchanged) draws «Mostradores 796–799» at a fixed 230 px from x 560 on a
// 2048 px canvas, so the range runs past the right edge, and «Isla R3» is right-aligned over the end of the airline pill. Here
// the SAME content (letter, range, airline, island), colours and canvas size are laid out from measured text widths: the
// word «Mostradores» over the range in large digits (the range is never cut), every text inside its box, nothing overlapping;
// a long airline name shrinks (≥ 60 %) and only then is cut with an ellipsis. Pure layout,
// Node-testable with any text measure; the canvas drawing is a thin wrapper.
import * as THREE from 'three';
import type { Block } from '../../sim/world/checkin.ts';
import { rangeLabel } from '../../sim/world/checkin.ts';

export type Measure = (px: number, weight: number, text: string) => number;
export interface TextBox { text: string; px: number; weight: number; x: number; y: number; align: 'left' | 'right' | 'center'; width: number }
export interface SignLayout { w: number; h: number; badge: { x: number; y: number; size: number }; letter: TextBox; caption: TextBox; range: TextBox; pill: { x: number; y: number; w: number; h: number }; airline: TextBox; island: TextBox }
export const SIGN = { w: 2048, h: 680, pad: 70, badgeX: 60, badgeY: 90, badge: 420, textX: 560, gap: 60, pillY: 380, pillH: 180, pillPad: 44 } as const;

/** Largest size ≤ base (and ≥ min · base) at which `text` fits `max` px; below that, the text is cut with an ellipsis. */
function fit(measure: Measure, text: string, base: number, weight: number, max: number, min = 0.6): { text: string; px: number; width: number } {
  for (let px = base; px >= Math.round(base * min); px -= 2) { const wd = measure(px, weight, text); if (wd <= max) return { text, px, width: wd }; }
  const px = Math.round(base * min); let t = text;
  while (t.length > 1 && measure(px, weight, `${t}…`) > max) t = t.slice(0, -1);
  return { text: `${t.trimEnd()}…`, px, width: measure(px, weight, `${t.trimEnd()}…`) };
}
export function blockSignLayout(block: Pick<Block, 'letter' | 'range' | 'airline' | 'islandRef'>, measure: Measure): SignLayout {
  const S = SIGN, right = S.w - S.pad, avail = right - S.textX;
  const caption = fit(measure, 'Mostradores', 104, 700, avail, 0.3);
  const range = fit(measure, rangeLabel(block.range.first, block.range.last), 196, 800, avail, 0.3);
  const island = fit(measure, `Isla ${block.islandRef}`, 110, 700, avail * 0.3);
  const pillMax = avail - island.width - S.gap;
  const airline = fit(measure, block.airline.name, 120, 700, pillMax - 2 * S.pillPad);
  const pillW = Math.min(pillMax, airline.width + 2 * S.pillPad);
  const midY = S.pillY + S.pillH / 2;
  return {
    w: S.w, h: S.h, badge: { x: S.badgeX, y: S.badgeY, size: S.badge },
    letter: { text: block.letter, px: 320, weight: 800, x: S.badgeX + S.badge / 2, y: S.badgeY + S.badge / 2 + 12, align: 'center', width: measure(320, 800, block.letter) },
    caption: { ...caption, weight: 700, x: S.textX, y: 128, align: 'left' },
    range: { ...range, weight: 800, x: S.textX, y: 282, align: 'left' },
    pill: { x: S.textX, y: S.pillY, w: pillW, h: S.pillH },
    airline: { ...airline, weight: 700, x: S.textX + S.pillPad, y: midY, align: 'left' },
    island: { ...island, weight: 700, x: right, y: midY, align: 'right' },
  };
}

const FONT = 'system-ui, -apple-system, Helvetica, Arial, sans-serif';
const INK = '#10203a', BADGE = '#f2c14e';
/** The corrected texture (same colours and canvas as v1.0). */
export function blockSignTextureEnhanced(block: Block): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = SIGN.w; c.height = SIGN.h; const g = c.getContext('2d')!;
  const L = blockSignLayout(block, (px, weight, text) => { g.font = `${weight} ${px}px ${FONT}`; return g.measureText(text).width; });
  const rr = (x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const text = (t: TextBox, color: string) => { g.fillStyle = color; g.font = `${t.weight} ${t.px}px ${FONT}`; g.textAlign = t.align; g.textBaseline = 'middle'; g.fillText(t.text, t.x, t.y); };
  g.fillStyle = INK; g.fillRect(0, 0, L.w, L.h);
  g.fillStyle = block.airline.color; g.fillRect(0, 0, L.w, 22);
  g.fillStyle = BADGE; rr(L.badge.x, L.badge.y, L.badge.size, L.badge.size, 40); g.fill();
  text(L.letter, INK);
  text(L.caption, 'rgba(255,255,255,.82)');
  text(L.range, '#ffffff');
  g.fillStyle = block.airline.color; rr(L.pill.x, L.pill.y, L.pill.w, L.pill.h, 30); g.fill();
  text(L.airline, '#ffffff');
  text(L.island, BADGE);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.name = `blocksign-enhanced-${block.id}`; return t;
}
