// Shared pieces for the robot design concepts (D-024): states, screen textures and cost metrics.
// Own industrial design and interface; Incheon is only the FUNCTIONAL reference. All dimensions are design assumptions.
import * as THREE from 'three';

/** The three moments the concepts must make legible, plus the waiting state (proposal boards use these four). */
export type ConceptState = 'idle' | 'help' | 'guiding' | 'arrived' | 'paused' | 'waiting' | 'follow_wait' | 'blocked';
export const CONCEPT_STATES: ConceptState[] = ['idle', 'help', 'guiding', 'arrived'];
/** Mission states of the integrated robot (D-025): 'waiting' = the ROBOT has arrived and waits for the passenger;
 *  'arrived' = the PASSENGER succeeded (3 s in the right zone). 'paused' = stop requested during the escort. */
export const MISSION_LOOKS: ConceptState[] = ['idle', 'help', 'guiding', 'paused', 'follow_wait', 'blocked', 'waiting', 'arrived'];
export interface ConceptRobot {
  id: 'A' | 'B';
  name: string;
  group: THREE.Group;
  /** destination letter shown on screens / identifiers (A, B, C…); `choices` = destination letters offered on 'help' */
  setState(state: ConceptState, destination?: string, choices?: string[], detail?: LookDetail): void;
  state: ConceptState;
}
/** Extra detail while the passenger chooses again on 'help' (D-025 rectification):
 *  `confirming` = letter being confirmed on the FRONT screen (kiosk 'confirm'), null while choosing;
 *  `route` = the active route that the REAR screen, banner, band and floor arc keep showing until «Guíame» replaces it. */
export interface LookDetail { /** block 9: C09 oral request — no button on the idle screen */ oral?: boolean; confirming?: string | null; confirmingPlace?: string | null; place?: string; chooseTitle?: string; confirmTitle?: string; route?: { state: 'paused' | 'waiting' | 'follow_wait'; destination: string; place?: string } | null; recovered?: boolean }
/** `buttonBg`: fill of the on-screen buttons (white text); defaults to `accent`. Block 8: robot B uses a darker coral so that
 *  white button text reaches 4.5:1 (approved by Work). */
export interface ScreenSpec { title: string; big?: string; sub?: string; buttons?: string[]; bg: string; fg: string; accent: string; buttonBg?: string; check?: boolean }

const hasDom = typeof document !== 'undefined';
/** Canvas texture for a robot screen (own UI design, system fonts, offline). Returns null outside the browser (tests). */
export function screenTexture(spec: ScreenSpec, w = 512, h = 352): THREE.CanvasTexture | null {
  if (!hasDom) return null;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = spec.bg; g.fillRect(0, 0, w, h);
  g.fillStyle = spec.accent; g.fillRect(0, 0, w, 10);
  g.fillStyle = spec.fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  const font = (wt: number, px: number) => `${wt} ${px}px system-ui, -apple-system, Helvetica, Arial, sans-serif`;
  const hasBig = Boolean(spec.big), hasButtons = Boolean(spec.buttons?.length);
  g.font = font(700, Math.round(h * (hasBig || hasButtons ? 0.1 : 0.13)));
  wrap(g, spec.title, w / 2, hasBig || hasButtons ? h * 0.2 : h * 0.4, w * 0.88, h * 0.12);
  if (spec.big) {
    g.fillStyle = spec.accent; g.font = font(800, Math.round(h * 0.42));
    g.fillText(spec.big, w / 2, h * 0.58);
  }
  if (spec.check) {
    g.strokeStyle = spec.accent; g.lineWidth = h * 0.05; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(w * 0.36, h * 0.56); g.lineTo(w * 0.46, h * 0.68); g.lineTo(w * 0.66, h * 0.44); g.stroke();
  }
  if (spec.buttons) {
    const n = spec.buttons.length, bw = (w * 0.86) / n - 10;
    spec.buttons.forEach((b, i) => {
      const x = w * 0.07 + i * (bw + 10 + 10 / n);
      g.fillStyle = spec.buttonBg ?? spec.accent; roundRect(g, x, h * 0.42, bw, h * 0.32, 18); g.fill();
      g.fillStyle = '#ffffff'; g.font = font(700, Math.round(h * 0.09)); wrap(g, b, x + bw / 2, h * 0.58, bw * 0.9, h * 0.1);
    });
  }
  if (spec.sub) { g.fillStyle = spec.fg; g.globalAlpha = 0.75; g.font = font(500, Math.round(h * 0.075)); wrap(g, spec.sub, w / 2, h * 0.88, w * 0.9, h * 0.08); g.globalAlpha = 1; }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lineH: number) {
  const words = text.split(' '); const lines: string[] = []; let cur = '';
  for (const wd of words) { const t = cur ? `${cur} ${wd}` : wd; if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = wd; } else cur = t; }
  lines.push(cur);
  lines.forEach((l, i) => g.fillText(l, x, y + (i - (lines.length - 1) / 2) * lineH));
}
function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
export function setScreen(mesh: THREE.Mesh, spec: ScreenSpec) {
  const m = mesh.material as THREE.MeshBasicMaterial;
  const t = screenTexture(spec);
  m.map?.dispose(); m.map = t; m.color.set(t ? '#ffffff' : spec.bg); m.needsUpdate = true;
  // what the screen says, readable without a canvas (unit tests, read-only render probe)
  mesh.userData['screen'] = { title: spec.title, big: spec.big ?? null, sub: spec.sub ?? null, buttons: spec.buttons ?? [], colours: { bg: spec.bg, fg: spec.fg, accent: spec.accent, button: spec.buttonBg ?? spec.accent } };
}
export function setLight(mesh: THREE.Mesh, color: string, intensity: number) {
  const m = mesh.material as THREE.MeshStandardMaterial;
  m.color.set(color); m.emissive.set(color); m.emissiveIntensity = intensity;
}
/** Draw calls ≈ visible meshes; triangles from geometry indices/positions. Used to compare concepts against M-7. */
export function conceptCost(group: THREE.Object3D) {
  let meshes = 0, triangles = 0;
  group.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.visible) return;
    let visible = true; for (let p: THREE.Object3D | null = m; p; p = p.parent) if (!p.visible) visible = false;
    if (!visible) return;
    meshes++; const g = m.geometry; triangles += (g.index ? g.index.count : g.attributes['position']!.count) / 3;
  });
  return { drawCalls: meshes, triangles: Math.round(triangles) };
}
export const named = (g: THREE.Object3D, name: string) => { const o = g.getObjectByName(name); if (!o) throw new Error(`missing part ${name}`); return o as THREE.Mesh; };
