// Procedural canvas textures (signage, bamboo ceiling). System fonts only: works offline (R15). Own visual identity:
// no Aena or Incheon branding.
import * as THREE from 'three';
export interface SignOptions { width?: number; height?: number; bg?: string; fg?: string; accent?: string; big?: string }
export function signTexture(lines: string[], o: SignOptions = {}): THREE.CanvasTexture {
  const w = o.width ?? 1024, h = o.height ?? 256;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = o.bg ?? '#1f2b3a'; g.fillRect(0, 0, w, h);
  let x = 40;
  if (o.big) {
    g.fillStyle = o.accent ?? '#f2c14e'; g.fillRect(24, 24, h - 48, h - 48);
    g.fillStyle = '#1f2b3a'; g.font = `800 ${Math.round(h * 0.62)}px system-ui, -apple-system, Helvetica, Arial, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.big, 24 + (h - 48) / 2, h / 2 + h * 0.03);
    x = h + 16;
  }
  g.fillStyle = o.fg ?? '#ffffff'; g.textAlign = 'left'; g.textBaseline = 'middle';
  const size = lines.length > 1 ? h * 0.3 : h * 0.42;
  lines.forEach((t, i) => {
    g.font = `${i === 0 ? 700 : 500} ${Math.round(i === 0 ? size : size * 0.8)}px system-ui, -apple-system, Helvetica, Arial, sans-serif`;
    g.fillText(t, x, h / 2 + (i - (lines.length - 1) / 2) * size * 1.15);
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function bambooTexture(): THREE.CanvasTexture {
  // one tile = 3 m × 3 m of ceiling: 30 laminated slats of 100 mm (MOSO), warm honey tones with darker joints (estimate)
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#c8a266'; g.fillRect(0, 0, 512, 512);
  const slat = 512 / 30;
  for (let i = 0; i < 30; i++) {
    const t = ((i * 7919) % 13) / 13; // deterministic variation
    g.fillStyle = `rgb(${Math.round(196 + t * 24)}, ${Math.round(158 + t * 22)}, ${Math.round(98 + t * 20)})`; g.fillRect(i * slat, 0, slat - 1.2, 512);
    g.fillStyle = 'rgba(70,45,20,.55)'; g.fillRect(i * slat + slat - 1.6, 0, 1.6, 512);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function floorTexture(): THREE.CanvasTexture {
  // one tile = 2 × 2 stone slabs of 1.5 m with a subtle per-slab tint and narrow joints (estimate, D-029)
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d')!;
  // block 10 visual pass: cooler light-grey stone, a 3 px darker joint and a faint veining so the slabs read at eye height
  g.fillStyle = '#a9a8a4'; g.fillRect(0, 0, 512, 512);
  [[0, 0, '#d6d6d3'], [256, 0, '#d1d1ce'], [0, 256, '#d3d3d0'], [256, 256, '#d8d8d5']].forEach(([x, y, col]) => { g.fillStyle = col as string; g.fillRect((x as number) + 3, (y as number) + 3, 250, 250); });
  for (let i = 0; i < 90; i++) { const t = (i * 7919) % 97; g.fillStyle = `rgba(${120 + (t % 30)},${118 + (t % 30)},${114 + (t % 30)},.12)`; g.fillRect((i * 97) % 512, (i * 193) % 512, 40 + (t % 50), 2); }
  g.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 40; i++) g.fillRect((i * 131) % 512, (i * 211) % 512, 70, 2);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
