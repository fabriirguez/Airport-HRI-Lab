// B3 · Browser exports of the real robot (Playwright + Chrome with GPU): per-state GLB with canvas textures, the textures
// themselves, WebGL renders with the app's renderer settings, orthographic silhouettes for the comparison, and
// captures of the real application view (?view=robot-concepts) served from a build of the unchanged src/.
// Usage: node --no-warnings tools/docs/robot/browser.ts
import { spawn, execFileSync, type ChildProcess } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium, type Page } from '@playwright/test';
import { abs, REPO, sha256 } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';
import { STATE_VARIANTS } from './extract.ts';

const DIRS = { models: 'docs/technical/models/robot', tex: 'docs/technical/robot/textures', webgl: 'docs/technical/renders/webgl', app: 'docs/technical/renders/app', val: 'docs/technical/validation/robot' };
for (const d of Object.values(DIRS)) mkdirSync(abs(d), { recursive: true });
const CAM = { front: [0, 1.05, 4.9], back: [0, 1.05, -4.9], frontQ: [2.5, 1.55, 3.6], backQ: [-2.4, 1.65, -3.7] } as const; // RobotConceptsApp.tsx CAM
const EXTENT = { front: { l: -0.6, r: 0.6, b: -0.05, t: 2.0 }, leftSide: { l: -0.65, r: 0.35, b: -0.05, t: 2.0 }, top: { l: -0.6, r: 0.6, b: -0.3, t: 0.65 } } as const;

async function serve(args: string[], url: string): Promise<ChildProcess> {
  const p = spawn('npx', args, { cwd: REPO, stdio: 'ignore' });
  for (let i = 0; i < 120; i++) { try { const r = await fetch(url); if (r.ok) return p; } catch { /* not yet */ } await new Promise((r) => setTimeout(r, 500)); }
  p.kill(); throw new Error(`server did not start: ${url}`);
}
const fromDataUrl = (u: string) => Buffer.from(u.split(',')[1]!, 'base64');
function jpeg(pngPath: string, quality = 90): string {
  const out = pngPath.replace(/\.png$/, '.jpg');
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', String(quality), abs(pngPath), '--out', abs(out)], { stdio: 'ignore' });
  execFileSync('rm', [abs(pngPath)]);
  return out;
}

const docsServer = await serve(['vite', '--config', 'tools/docs/web/vite.config.ts'], 'http://127.0.0.1:5199/');
const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--window-position=0,0', '--window-size=1280,900', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'] });
try {
  const page: Page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto('http://127.0.0.1:5199/');
  await page.waitForFunction(() => (window as unknown as { __docsReady?: boolean }).__docsReady === true, undefined, { timeout: 60_000 });
  const info = await page.evaluate(() => (window as unknown as { __docs: { info(): unknown } }).__docs.info()) as { three: string; renderer: string };
  const chrome = await browser.version();
  const tools = { chrome, gpu: String(info.renderer), playwright: '1.65.2' };
  console.log('renderer', info.renderer, 'chrome', chrome);
  const ev = <T>(fn: string, ...args: unknown[]) => page.evaluate(([f, a]) => (window as unknown as { __docs: Record<string, (...x: unknown[]) => unknown> }).__docs[f as string]!(...(a as unknown[])), [fn, args] as const) as Promise<T>;
  const SRC = ['src/scene/robot/concepts/conceptB.ts', 'src/scene/robot/concepts/common.ts', 'tools/docs/web/main.ts', 'tools/docs/robot/browser.ts'];
  const texSeen = new Map<string, string>(); const texIndex: Record<string, Record<string, string>> = {};
  for (const v of STATE_VARIANTS) {
    const variant = { state: v.state, choices: v.choices, detail: v.detail };
    // GLB per state (only the parts visible in that state, as in the simulator), canvas textures embedded
    const glbPath = `${DIRS.models}/companero_${v.id}.glb`;
    writeFileSync(abs(glbPath), Buffer.from(await ev<string>('glb', 'companero', variant), 'base64'));
    record(glbPath, { format: 'glb', reproducibility: 'visual', command: 'node --no-warnings tools/docs/robot/browser.ts', units: 'm', axes: 'glTF 2.0: +Y up, +Z forward, metres', variant: `companero · ${v.id} (${v.label})`, sources: SRC, tools, limitations: ['Texturas canvas con fuentes del sistema: el binario puede variar entre equipos; la geometría es la de companero_geometry.glb.', 'Solo contiene las piezas visibles en ese estado (onlyVisible).'] });
    // textures (deduplicated by content)
    const tex = await ev<Record<string, string | null>>('textures', 'companero', variant);
    for (const [part, uri] of Object.entries(tex)) {
      if (!uri) continue; const buf = fromDataUrl(uri), h = sha256(buf);
      if (texSeen.has(h)) { (texIndex[v.id] ??= {})[part] = texSeen.get(h)!; continue; }
      const p = `${DIRS.tex}/${part}_${v.id}.png`; writeFileSync(abs(p), buf); texSeen.set(h, p); (texIndex[v.id] ??= {})[part] = p;
      record(p, { format: 'png', reproducibility: 'visual', command: 'node --no-warnings tools/docs/robot/browser.ts', variant: `${part} · ${v.id}`, sources: SRC, tools, limitations: ['Rasterizada por el navegador con fuentes del sistema.'] });
    }
    // state renders, front and back (app camera presets), for ROB-007
    for (const side of ['front', 'back'] as const) {
      const p = `${DIRS.webgl}/companero_${v.id}_${side}.png`;
      writeFileSync(abs(p), fromDataUrl(await ev<string>('render', 'companero', variant, CAM[side], 560, 840, [0, 1.0, 0], 30)));
      const j = jpeg(p, 88);
      record(j, { format: 'jpeg', reproducibility: 'visual', command: 'node --no-warnings tools/docs/robot/browser.ts', variant: `${v.id} · cámara ${side} de RobotConceptsApp`, sources: SRC, tools, params: { camera: CAM[side], fov: 30, lookAt: [0, 1, 0], size: [560, 840] } });
    }
    console.log('state', v.id);
  }
  writeFileSync(abs(`${DIRS.tex}/index.json`), JSON.stringify({ note: 'Textura canvas aplicada a cada pieza en cada variante de estado (archivos deduplicados por contenido). Resoluciones: pantallas 512×352, rótulo 512×104, banderín 192×256 px.', variants: texIndex }, null, 2) + '\n');
  record(`${DIRS.tex}/index.json`, { format: 'json', reproducibility: 'visual', command: 'node --no-warnings tools/docs/robot/browser.ts', sources: SRC, tools });
  // hero renders (3/4 front and back, guiding state) at higher resolution
  for (const [name, cam, state] of [['companero_guiding_3q-front', CAM.frontQ, 'guiding'], ['companero_guiding_3q-back', CAM.backQ, 'guiding'], ['companero_idle_3q-front', CAM.frontQ, 'idle'], ['companero_arrived_3q-front', CAM.frontQ, 'arrived']] as const) {
    const p = `${DIRS.webgl}/${name}.png`;
    writeFileSync(abs(p), fromDataUrl(await ev<string>('render', 'companero', { state, choices: ['Mostrador A', 'Mostrador B'] }, cam, 1600, 1600, [0, 1.0, 0], 30)));
    const j = jpeg(p, 90);
    record(j, { format: 'jpeg', reproducibility: 'visual', command: 'node --no-warnings tools/docs/robot/browser.ts', variant: name, sources: SRC, tools, params: { camera: cam, fov: 30, size: [1600, 1600] } });
  }
  // orthographic renders at 1 mm per pixel: shaded (reference) and silhouette masks (comparison with drawings and Blender)
  for (const view of ['front', 'leftSide', 'top'] as const) for (const mask of [false, true]) {
    const p = `${DIRS.val}/webgl_${view}_${mask ? 'mask' : 'shaded'}.png`;
    writeFileSync(abs(p), fromDataUrl(await ev<string>('ortho', 'companero', view, 1, mask, EXTENT[view])));
    record(p, { format: 'png', reproducibility: 'visual', command: 'node --no-warnings tools/docs/robot/browser.ts', variant: `ortográfica ${view} · ${mask ? 'silueta' : 'sombreado'} · todas las piezas visibles`, units: '1 px = 1 mm', sources: SRC, tools, params: { extent: EXTENT[view] } });
  }
  // faro: one front 3/4 render for the evolution sheet
  const pf = `${DIRS.webgl}/faro_idle_3q-front.png`;
  writeFileSync(abs(pf), fromDataUrl(await ev<string>('render', 'faro', { state: 'idle' }, CAM.frontQ, 1000, 1000, [0, 1.0, 0], 30)));
  record(jpeg(pf, 88), { format: 'jpeg', reproducibility: 'visual', command: 'node --no-warnings tools/docs/robot/browser.ts', variant: 'faro idle 3/4', sources: ['src/scene/robot/concepts/conceptA.ts', 'tools/docs/web/main.ts'], tools });
  await page.close();

  // captures of the REAL application view, built from src/ (identical to the tag, checked by tools/docs/lib/invariants.ts)
  execFileSync('npx', ['vite', 'build', '--outDir', 'tools/docs/.cache/app-dist', '--emptyOutDir'], { cwd: REPO, stdio: 'ignore' });
  const appServer = await serve(['vite', 'preview', '--outDir', 'tools/docs/.cache/app-dist', '--port', '4183', '--strictPort', '--host', '127.0.0.1'], 'http://127.0.0.1:4183/');
  try {
    const ap = await browser.newPage({ viewport: { width: 1600, height: 960 } });
    await ap.goto('http://127.0.0.1:4183/?view=robot-concepts&board=B');
    await ap.waitForFunction(() => (window as unknown as { __boardReady?: boolean }).__boardReady === true, undefined, { timeout: 60_000 });
    await ap.waitForTimeout(1500);
    const pb = `${DIRS.app}/app_robot-concepts_board-B.png`; await ap.screenshot({ path: abs(pb), fullPage: true });
    record(jpeg(pb, 90), { format: 'jpeg', reproducibility: 'visual', command: 'node --no-warnings tools/docs/robot/browser.ts', variant: 'captura de la aplicación: ?view=robot-concepts&board=B', sources: ['src/apps/concepts/RobotConceptsApp.tsx', 'src/scene/robot/concepts/conceptB.ts'], tools });
    await ap.close();
  } finally { appServer.kill(); }
} finally {
  await browser.close(); docsServer.kill();
}
console.log('done');
