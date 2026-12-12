// C · Browser exports of the REAL T4 scene (<Terminal> + <CheckinFurniture>, mounted in tools/docs/web/terminal.html):
// per-scenario inventory, geometry GLB (git) and textured GLB (release staging), WebGL views with the passenger camera
// model, orthographic silhouettes for the validation, and captures of the real application (built from the unchanged src/).
// Usage: node --no-warnings tools/docs/t4/browser.ts
import { spawn, execFileSync, type ChildProcess } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium, type Page } from '@playwright/test';
import { abs, REPO } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';

export const T4 = { data: 'docs/technical/t4/data', models: 'docs/technical/models/t4', webgl: 'docs/technical/renders/webgl', app: 'docs/technical/renders/app', val: 'docs/technical/validation/t4', release: 'tools/docs/.cache/release' };
for (const d of Object.values(T4)) mkdirSync(abs(d), { recursive: true });
const SCEN = ['ab', 'facturacion'] as const;
export const TOP_EXTENT = { l: 0, r: 144, b: -80, t: 0 }; // top view: x east → right, plan y (south) → down (camera up = −Z)

async function serve(args: string[], url: string): Promise<ChildProcess> {
  const p = spawn('npx', args, { cwd: REPO, stdio: 'ignore' });
  for (let i = 0; i < 120; i++) { try { if ((await fetch(url)).ok) return p; } catch { /* starting */ } await new Promise((r) => setTimeout(r, 500)); }
  p.kill(); throw new Error(`server did not start: ${url}`);
}
const fromDataUrl = (u: string) => Buffer.from(u.split(',')[1]!, 'base64');
function jpeg(png: string, q = 88): string { const out = png.replace(/\.png$/, '.jpg'); execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', String(q), abs(png), '--out', abs(out)], { stdio: 'ignore' }); execFileSync('rm', [abs(png)]); return out; }

const SRC = ['src/scene/Terminal.tsx', 'src/scene/Checkin.tsx', 'src/scene/textures.ts', 'src/scene/checkinTextures.ts', 'src/data/floorplans/t4-p2-checkin.json', 'src/data/checkin/t4-p2.checkin.json', 'tools/docs/web/terminal.tsx', 'tools/docs/t4/browser.ts'];
const docsServer = await serve(['vite', '--config', 'tools/docs/web/vite.config.ts'], 'http://127.0.0.1:5199/terminal.html');
const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--window-position=0,0', '--window-size=1280,900', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'] });
try {
  const page: Page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto('http://127.0.0.1:5199/terminal.html');
  await page.waitForFunction(() => (window as unknown as { __t4Ready?: boolean }).__t4Ready === true, undefined, { timeout: 60_000 });
  const ev = <T>(fn: string, ...args: unknown[]) => page.evaluate(([f, a]) => (window as unknown as { __t4: Record<string, (...x: unknown[]) => unknown> }).__t4[f as string]!(...(a as unknown[])), [fn, args] as const) as Promise<T>;
  const tools = { chrome: browser.version(), gpu: '' };
  for (const sc of SCEN) {
    await ev('mount', sc);
    if (!tools.gpu) tools.gpu = String((await ev<{ renderer: string }>('info')).renderer);
    const inv = await ev<{ meshes: unknown[]; lights: string[] }>('inventory');
    const invPath = `${T4.data}/scene-${sc}.inventory.json`;
    writeFileSync(abs(invPath), JSON.stringify({ schema: 'airport-hri-lab/t4-scene-inventory@1', scenario: sc, axes: 'three.js: x = plano x (este), y = altura, z = plano y (sur); metros', note: 'Mallas de <Terminal> tal como las monta la vista del pasajero (sin StaticBatch, que solo agrupa llamadas de dibujo, D-026).', ...inv }, null, 2) + '\n');
    record(invPath, { format: 'json', reproducibility: 'geometric', command: 'node --no-warnings tools/docs/t4/browser.ts', units: 'm', variant: sc, sources: SRC });
    // geometry GLB (git) — canvas maps stripped; textured GLB (release staging)
    const g = `${T4.models}/terminal_${sc}_geometry.glb`;
    writeFileSync(abs(g), Buffer.from(await ev<string>('glb', false), 'base64'));
    record(g, { format: 'glb', reproducibility: 'geometric', command: 'node --no-warnings tools/docs/t4/browser.ts', units: 'm', axes: 'glTF 2.0: +Y arriba; x = plano x (este), z = plano y (sur)', variant: `${sc} · geometría y colores base, sin texturas canvas`, sources: SRC, tools, limitations: ['Sin texturas (suelo, bambú, rótulos, tiras de números, panel de vuelos): ver la versión texturizada en la release privada.', 'Las luces hemisférica y ambiental no existen en glTF y no se exportan.'] });
    const t = `${T4.release}/terminal_${sc}_textured.glb`;
    writeFileSync(abs(t), Buffer.from(await ev<string>('glb', true), 'base64'));
    // WebGL views with the passenger camera model (eye 1.60 m, fov 70) and an oblique overview
    // (cutaway = same oblique camera without the roof group, to show the interior; the application always shows the roof)
    const views: Array<[string, [number, number, number], [number, number, number], number, boolean]> = [
      ['start', [44, 1.6, 54], [44, 1.45, 53], 70, true], ['ck-a', [44, 1.6, 30], [45, 1.45, 16], 70, true], ['overview', [-30, 55, 110], [72, 0, 28], 40, true], ['cutaway', [-30, 55, 110], [72, 0, 28], 40, false],
    ];
    for (const [name, pos, look, fov, roof] of views) {
      const p = `${T4.webgl}/t4_${sc}_${name}.png`;
      writeFileSync(abs(p), fromDataUrl(await ev<string>('render', pos, look, 1600, 1000, fov, roof)));
      record(jpeg(p), { format: 'jpeg', reproducibility: 'visual', command: 'node --no-warnings tools/docs/t4/browser.ts', variant: `${sc} · ${name}${roof ? '' : ' (sin cubierta, vista seccionada)'}`, sources: SRC, tools, params: { camera: pos, look, fov, size: [1600, 1000], roof } });
    }
    // orthographic plan views without the roof at 0.1 m/px: silhouette WITHOUT the floor plane (with it the mask is all
    // black) for the WebGL ↔ Blender ↔ plan comparison, and a shaded view with the floor (JPEG) for reading
    for (const mask of [true, false]) {
      const p = `${T4.val}/webgl_${sc}_top_${mask ? 'mask' : 'shaded'}.png`;
      writeFileSync(abs(p), fromDataUrl(await ev<string>('ortho', 'top', 0.1, mask, false, TOP_EXTENT, !mask)));
      const out = mask ? p : jpeg(p, 85);
      record(out, { format: mask ? 'png' : 'jpeg', reproducibility: 'visual', command: 'node --no-warnings tools/docs/t4/browser.ts', variant: `${sc} · planta ortográfica sin cubierta · ${mask ? 'silueta sin el plano del suelo' : 'sombreado'}`, units: '1 px = 0,1 m', sources: SRC, tools, params: { extent: TOP_EXTENT, floor: !mask } });
    }
    console.log('escenario', sc, 'mallas', (inv.meshes as unknown[]).length);
  }
  // passenger avatar of the observation and researcher views (Actors.tsx PassengerAvatar), geometry only
  await ev('mountAvatar');
  const av = `${T4.models}/passenger_avatar.glb`;
  writeFileSync(abs(av), Buffer.from(await ev<string>('glb', false, 'passenger'), 'base64'));
  record(av, { format: 'glb', reproducibility: 'geometric', command: 'node --no-warnings tools/docs/t4/browser.ts', units: 'm', axes: 'glTF 2.0: +Y arriba; nariz hacia +Z (rumbo π/2)', variant: 'avatar del pasajero (vistas de observación e investigador)', sources: ['src/scene/Actors.tsx', 'tools/docs/web/terminal.tsx', 'tools/docs/t4/browser.ts'], tools });
  await page.close();
  // captures of the REAL application (passenger view right after «Empezar») built from src/ identical to the tag
  execFileSync('npx', ['vite', 'build', '--outDir', 'tools/docs/.cache/app-dist', '--emptyOutDir'], { cwd: REPO, stdio: 'ignore' });
  const app = await serve(['vite', 'preview', '--outDir', 'tools/docs/.cache/app-dist', '--port', '4183', '--strictPort', '--host', '127.0.0.1'], 'http://127.0.0.1:4183/');
  try {
    for (const sc of SCEN) {
      const ap = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
      await ap.goto(`http://127.0.0.1:4183/?scenario=${sc}&participant=DOC-7976663&type=demo&test=automated`);
      await ap.getByRole('button', { name: 'Empezar' }).click();
      await ap.waitForTimeout(2500);
      const p = `${T4.app}/app_passenger_${sc}_start.png`; await ap.screenshot({ path: abs(p) });
      record(jpeg(p, 90), { format: 'jpeg', reproducibility: 'visual', command: 'node --no-warnings tools/docs/t4/browser.ts', variant: `captura de la aplicación: vista del pasajero tras «Empezar» · ${sc}`, sources: ['src/apps/passenger/PassengerApp.tsx', 'src/scene/Terminal.tsx'], tools });
      await ap.close();
    }
  } finally { app.kill(); }
} finally { await browser.close(); docsServer.kill(); }
console.log('done');
