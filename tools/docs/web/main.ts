// Browser side of the robot documentation: the REAL builders (imported read-only from src/), with canvas textures.
// Exposes window.__docs for tools/docs/robot/browser.ts (Playwright): GLB export, textures, WebGL renders, masks.
// Renderer and lights replicate the app's own robot view (src/apps/concepts/RobotConceptsApp.tsx L28–33): R3F defaults
// (ACES Filmic tone mapping, sRGB output, antialias), background #f3f4f6, hemisphere #ffffff/#c9c4bb 1.4, directional
// (2.5, 4, 3) 1.6 and (−2.5, 3, −3) 0.8, floor disc r 3 m #dcd8d0, perspective fov 30°.
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import mermaid from 'mermaid';
import { buildConceptB } from '../../../src/scene/robot/concepts/conceptB.ts';
import { buildConceptA } from '../../../src/scene/robot/concepts/conceptA.ts';
import type { ConceptRobot, ConceptState, LookDetail } from '../../../src/scene/robot/concepts/common.ts';

type Variant = { state: ConceptState; choices?: string[]; detail?: LookDetail };
type Model = 'companero' | 'faro';
const build = (m: Model): ConceptRobot => (m === 'companero' ? buildConceptB() : buildConceptA());

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

function appScene(robot: THREE.Object3D, o: { floor?: boolean; background?: string } = {}) {
  const s = new THREE.Scene(); s.background = new THREE.Color(o.background ?? '#f3f4f6');
  s.add(new THREE.HemisphereLight('#ffffff', '#c9c4bb', 1.4));
  const d1 = new THREE.DirectionalLight('#ffffff', 1.6); d1.position.set(2.5, 4, 3); s.add(d1);
  const d2 = new THREE.DirectionalLight('#ffffff', 0.8); d2.position.set(-2.5, 3, -3); s.add(d2);
  if (o.floor !== false) { const fl = new THREE.Mesh(new THREE.CircleGeometry(3, 48), new THREE.MeshStandardMaterial({ color: '#dcd8d0' })); fl.rotation.x = -Math.PI / 2; s.add(fl); }
  s.add(robot); return s;
}
function robotFor(m: Model, v?: Variant): ConceptRobot { const r = build(m); if (v) r.setState(v.state, 'A', v.choices, v.detail); return r; }
const toB64 = (buf: ArrayBuffer) => { let s = ''; const b = new Uint8Array(buf); for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };

const api = {
  /** GLB of a model in a given state (only visible parts, as in the simulator for that state), canvas textures included. */
  async glb(m: Model, v: Variant, allVisible = false): Promise<string> {
    const r = robotFor(m, v); if (allVisible) r.group.traverse((o) => { o.visible = true; });
    const out = await new GLTFExporter().parseAsync(r.group, { binary: true, onlyVisible: true });
    return toB64(out as ArrayBuffer);
  },
  /** Canvas textures actually applied to the screens, label and pennant after setState(). */
  textures(m: Model, v: Variant): Record<string, string | null> {
    const r = robotFor(m, v), g = r.group; const out: Record<string, string | null> = {};
    for (const n of ['frontScreen', 'rearDisplay', 'helpLabel', 'flagFront']) {
      const mesh = g.getObjectByName(n) as THREE.Mesh | undefined; const map = (mesh?.material as THREE.MeshBasicMaterial | undefined)?.map as THREE.CanvasTexture | null | undefined;
      out[n] = map?.image instanceof HTMLCanvasElement ? map.image.toDataURL('image/png') : null;
    }
    return out;
  },
  /** Perspective render with the app's camera presets (RobotConceptsApp CAM): front, back, frontQ, backQ. */
  render(m: Model, v: Variant, cam: [number, number, number], w: number, h: number, look: [number, number, number] = [0, 1.0, 0], fov = 30): string {
    renderer.setPixelRatio(1); renderer.setSize(w, h, false);
    const r = robotFor(m, v); const s = appScene(r.group);
    const c = new THREE.PerspectiveCamera(fov, w / h, 0.05, 50); c.position.set(...cam); c.lookAt(...look);
    renderer.render(s, c); return renderer.domElement.toDataURL('image/png');
  },
  /** Orthographic render at `mmPerPx` (1 → 1 px = 1 mm), all parts visible. mask = black silhouette on white. */
  ortho(m: Model, view: 'front' | 'leftSide' | 'top', mmPerPx: number, mask: boolean, extent: { l: number; r: number; b: number; t: number }): string {
    const r = robotFor(m, { state: 'arrived' }); r.group.traverse((o) => { o.visible = true; });
    const s = appScene(r.group, { floor: false, background: mask ? '#ffffff' : '#f3f4f6' });
    if (mask) s.overrideMaterial = new THREE.MeshBasicMaterial({ color: '#000000', side: THREE.DoubleSide });
    const w = Math.round(((extent.r - extent.l) * 1000) / mmPerPx), h = Math.round(((extent.t - extent.b) * 1000) / mmPerPx);
    renderer.setPixelRatio(1); renderer.setSize(w, h, false);
    const c = new THREE.OrthographicCamera(extent.l, extent.r, extent.t, extent.b, 0.01, 50);
    if (view === 'front') { c.position.set(0, 0, 10); c.up.set(0, 1, 0); c.lookAt(0, 0, 0); }
    if (view === 'leftSide') { c.position.set(-10, 0, 0); c.up.set(0, 1, 0); c.lookAt(0, 0, 0); }
    if (view === 'top') { c.position.set(0, 10, 0); c.up.set(0, 0, -1); c.lookAt(0, 0, 0); }
    const tm = renderer.toneMapping; if (mask) renderer.toneMapping = THREE.NoToneMapping;
    renderer.render(s, c); renderer.toneMapping = tm;
    return renderer.domElement.toDataURL('image/png');
  },
  /** Mermaid → standalone SVG (pure SVG text labels, no foreignObject, so it prints and embeds in the A3 sheets). */
  async mermaid(def: string): Promise<string> {
    mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', htmlLabels: false, flowchart: { htmlLabels: false, curve: 'basis', nodeSpacing: 28, rankSpacing: 42 }, theme: 'base', themeVariables: { fontFamily: 'Helvetica, Arial, sans-serif', fontSize: '13px', primaryColor: '#ffffff', primaryBorderColor: '#111111', lineColor: '#111111', textColor: '#111111', clusterBkg: '#fbfaf8', clusterBorder: '#111111' } });
    const { svg } = await mermaid.render(`m${Math.random().toString(36).slice(2)}`, def);
    return svg;
  },
  info: () => ({ three: THREE.REVISION, renderer: (() => { const gl = renderer.getContext(); const ext = gl.getExtension('WEBGL_debug_renderer_info'); return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown'; })() }),
};
(window as unknown as { __docs: typeof api }).__docs = api;
(window as unknown as { __docsReady: boolean }).__docsReady = true;
