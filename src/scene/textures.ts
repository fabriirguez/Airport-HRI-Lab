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
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#c9a46a'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 512; i += 8) { g.fillStyle = i % 16 === 0 ? '#b88f55' : '#d4b07a'; g.fillRect(i, 0, 5, 512); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function floorTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#d9d6cf'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#c6c2b9'; g.lineWidth = 2; g.strokeRect(1, 1, 254, 254);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
