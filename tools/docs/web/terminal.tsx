// Browser side of the T4 documentation: mounts the REAL React scene component <Terminal> (src/scene/Terminal.tsx, with
// Checkin.tsx for the check-in scenario) exactly as the passenger view does — without StaticBatch, which only merges draw
// calls (D-026) — and exposes window.__t4 for tools/docs/t4/browser.ts: inventory, GLB export, WebGL renders, masks.
// Canvas settings replicate the passenger view (src/apps/passenger/PassengerApp.tsx L419–420): fov 70, near 0.05,
// far 400, antialias, background #dfe6ec, R3F defaults (ACES Filmic, sRGB); eye height 1.60 m (L106).
import { useEffect } from 'react';
import * as THREE from 'three';
import { createRoot, useThree, events, extend, type RootState } from '@react-three/fiber';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { Terminal } from '../../../src/scene/Terminal.tsx';
import { PassengerAvatar } from '../../../src/scene/Actors.tsx';
import { PLAN, CHECKIN } from '../../../src/data/mission.ts';

type ScenarioKey = 'ab' | 'facturacion';
let state: RootState | null = null;
function Grab({ onReady }: { onReady: (s: RootState) => void }) { const s = useThree(); useEffect(() => { onReady(s); }, [s, onReady]); return null; }

extend(THREE as unknown as Parameters<typeof extend>[0]); // what <Canvas> does internally: register the THREE namespace
const canvas = document.getElementById('c') as HTMLCanvasElement;
const root = createRoot(canvas);
const frames = (n: number) => new Promise<void>((r) => { let k = 0; const f = () => (++k >= n ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); });

async function mount(scenario: ScenarioKey, w = 1600, h = 1000): Promise<void> {
  state = null;
  canvas.width = w; canvas.height = h;
  await root.configure({ events, size: { width: w, height: h, top: 0, left: 0 }, dpr: 1, camera: { fov: 70, near: 0.05, far: 400, position: [21, 1.6, 55] }, gl: { antialias: true, preserveDrawingBuffer: true } });
  await new Promise<void>((resolve) => {
    root.render(<><color attach="background" args={['#dfe6ec']} /><Terminal plan={PLAN} checkin={scenario === 'facturacion' ? CHECKIN : undefined} /><Grab onReady={(s) => { state = s; resolve(); }} /></>);
  });
  await frames(3);
}
const terminalGroup = () => state!.scene.getObjectByName('terminal')!;

/** The passenger avatar of the observation/researcher views (Actors.tsx), alone, at the origin with rotation.y = 0
 *  (heading π/2 → nose towards +z, headingToRotY in Actors.tsx). */
async function mountAvatar(): Promise<void> {
  state = null;
  await new Promise<void>((resolve) => { root.render(<><PassengerAvatar pose={() => ({ x: 0, y: 0, heading: Math.PI / 2 })} /><Grab onReady={(s) => { state = s; resolve(); }} /></>); });
  await frames(3);
}

/** Every mesh of the terminal with its named ancestry (plan element ids, 'roof', 'board', 'desks-…', 'block-…'). */
function inventory() {
  const g = terminalGroup(); g.updateMatrixWorld(true);
  const out: Array<{ path: string; top: string; triangles: number; bbox: number[][]; type: string }> = [];
  g.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    const names: string[] = []; for (let p: THREE.Object3D | null = m; p && p !== g; p = p.parent) if (p.name) names.unshift(p.name);
    const geo = m.geometry, tris = (geo.index ? geo.index.count : geo.attributes['position']!.count) / 3;
    const b = new THREE.Box3().setFromObject(m);
    out.push({ path: names.join('/') || '(sin nombre)', top: names[0] ?? '(sin nombre)', triangles: tris, bbox: [b.min.toArray(), b.max.toArray()], type: geo.type });
  });
  const lights: string[] = []; g.traverse((o) => { if ((o as THREE.Light).isLight) lights.push(`${o.type} ${(o as THREE.Light).intensity}`); });
  return { meshes: out, lights };
}

/** GLB of the terminal group. textures=false strips the canvas maps (geometry + base colours only, deterministic). */
async function glb(textures: boolean, name = 'terminal'): Promise<string> {
  const g = state!.scene.getObjectByName(name)!; const saved: Array<[THREE.Material & { map?: THREE.Texture | null; emissiveMap?: THREE.Texture | null }, THREE.Texture | null, THREE.Texture | null]> = [];
  if (!textures) g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; for (const mat of ([] as THREE.Material[]).concat(m.material)) { const a = mat as THREE.Material & { map?: THREE.Texture | null; emissiveMap?: THREE.Texture | null }; saved.push([a, a.map ?? null, a.emissiveMap ?? null]); if ('map' in a) a.map = null; if ('emissiveMap' in a) a.emissiveMap = null; } });
  try {
    const out = await new GLTFExporter().parseAsync(g, { binary: true, onlyVisible: true, maxTextureSize: 2048 });
    const b = new Uint8Array(out as ArrayBuffer); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
    return btoa(s);
  } finally { for (const [m, map, em] of saved) { if ('map' in m) m.map = map; if ('emissiveMap' in m) m.emissiveMap = em; } }
}

/** Perspective render with the passenger camera model (eye 1.60 m, fov 70), or any camera. */
async function render(pos: [number, number, number], look: [number, number, number], w: number, h: number, fov = 70, roof = true): Promise<string> {
  const s = state!; s.gl.setPixelRatio(1); s.gl.setSize(w, h, false);
  const roofObj = terminalGroup().getObjectByName('roof'); if (roofObj) roofObj.visible = roof;
  const c = new THREE.PerspectiveCamera(fov, w / h, 0.05, 400); c.position.set(...pos); c.lookAt(...look);
  s.gl.render(s.scene, c); if (roofObj) roofObj.visible = true; return s.gl.domElement.toDataURL('image/png');
}

/** Orthographic silhouette or shaded view of the terminal at `mPerPx` (plan top view / elevations), roof optional. */
async function ortho(view: 'top' | 'south' | 'west', mPerPx: number, mask: boolean, roof: boolean, ext: { l: number; r: number; b: number; t: number }, floor = true): Promise<string> {
  const s = state!; const g = terminalGroup(); const roofObj = g.getObjectByName('roof'); if (roofObj) roofObj.visible = roof;
  const floorObj = g.getObjectByName('floor'); if (floorObj) floorObj.visible = floor; // a mask with the floor is all black
  const w = Math.round((ext.r - ext.l) / mPerPx), h = Math.round((ext.t - ext.b) / mPerPx);
  s.gl.setPixelRatio(1); s.gl.setSize(w, h, false);
  const c = new THREE.OrthographicCamera(ext.l, ext.r, ext.t, ext.b, 0.1, 1000);
  if (view === 'top') { c.position.set(0, 200, 0); c.up.set(0, 0, -1); c.lookAt(0, 0, 0); }
  if (view === 'south') { c.position.set(0, 0, 500); c.up.set(0, 1, 0); c.lookAt(0, 0, 0); }
  if (view === 'west') { c.position.set(-500, 0, 0); c.up.set(0, 1, 0); c.lookAt(0, 0, 0); }
  const prevBg = s.scene.background, prevOv = s.scene.overrideMaterial, tm = s.gl.toneMapping;
  if (mask) { s.scene.background = new THREE.Color('#ffffff'); s.scene.overrideMaterial = new THREE.MeshBasicMaterial({ color: '#000000', side: THREE.DoubleSide }); s.gl.toneMapping = THREE.NoToneMapping; }
  s.gl.render(s.scene, c);
  const url = s.gl.domElement.toDataURL('image/png');
  s.scene.background = prevBg; s.scene.overrideMaterial = prevOv; s.gl.toneMapping = tm; if (roofObj) roofObj.visible = true; if (floorObj) floorObj.visible = true;
  return url;
}

const info = () => { const gl = state!.gl.getContext(); const ext = gl.getExtension('WEBGL_debug_renderer_info'); return { three: THREE.REVISION, renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown', toneMapping: state!.gl.toneMapping, colorSpace: state!.gl.outputColorSpace }; };
(window as unknown as { __t4: unknown }).__t4 = { mount, mountAvatar, inventory, glb, render, ortho, info };
(window as unknown as { __t4Ready: boolean }).__t4Ready = true;
