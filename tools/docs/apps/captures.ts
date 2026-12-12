// D.3 · Captures of the HTML interface of the FINAL version, for docs/technical/interfaces/. Two sources, both real:
//  (1) REUSED: valid captures that already exist of build 7976663 (clean tree): the check-in media pack made on
//      2026-12-11 (`medios-7976663-facturacion`, outside the repository; copied here as JPEG, provenance recorded);
//  (2) NEW, only for what is missing: the production build of 7976663 (dist compiled from the tag with a clean tree,
//      stamp 79766630…, treeClean true) served locally and driven with Playwright as the e2e tests do (same selectors).
// The application code is not touched; every page is opened with `test=automated` (sessions are tests, not data).
// Usage: node --no-warnings tools/docs/apps/captures.ts [--dist <dir>] [--media <dir>]
import { spawn, execFileSync, type ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { chromium, type Page } from '@playwright/test';
import { abs, REPO, sha256File } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';

const arg = (k: string) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : undefined; };
const OUT = 'docs/technical/interfaces/captures';
const DIST = arg('--dist') ?? 'tools/docs/.cache/final-dist';
const MEDIA = arg('--media') ?? `${homedir()}/Desktop/Airport-HRI-Lab-entrega/medios-7976663-facturacion/capturas`;
const REF_DIST = `${homedir()}/Desktop/Airport-HRI-Lab-entrega/ref-7976663/dist`;
mkdirSync(abs(OUT), { recursive: true });

// ------------------------------------------------------------------ the final build (copied once into the ignored cache)
if (!existsSync(abs(DIST))) { if (!existsSync(REF_DIST)) { console.error(`Falta ${DIST} y ${REF_DIST}`); process.exit(2); } execFileSync('cp', ['-R', REF_DIST, abs(DIST)]); }
const js = readdirSync(abs(`${DIST}/assets`)).find((f) => f.endsWith('.js'))!, bundle = readFileSync(abs(`${DIST}/assets/${js}`), 'utf8');
const commit = /79766630[0-9a-f]{32}/.exec(bundle)?.[0], clean = /treeClean:!0/.test(bundle) && /dirtyPaths:0/.test(bundle);
if (!commit || !clean) { console.error('El dist no es la compilación de 7976663 con árbol limpio: no se usa'); process.exit(2); }
const DIST_PROV = { path: `${DIST}/assets/${js}`, sha256: sha256File(`${DIST}/assets/${js}`) };
const tools = { chrome: '', build: `7976663 (${commit.slice(0, 12)}), árbol limpio, dist del paquete de entrega` };

const toJpeg = (src: string, out: string, width = 1280, q = 82) => { execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', String(q), '--resampleWidth', String(width), src, '--out', abs(out)], { stdio: 'ignore' }); return out; };

// ------------------------------------------------------------------ (1) reused captures of the media pack (7976663)
const REUSE: Array<[string, string, string]> = [
  ['demo_7976663_F00_investigador_facturacion.png', 'ui_researcher_facturacion_start.jpg', 'vista del investigador conectada a una sesión de facturación, antes de empezar'],
  ['demo_7976663_F01_tarjeta-embarque.png', 'ui_taskcard_facturacion_boarding.jpg', 'tarjeta de tarea con tarjeta de embarque simulada (facturación), antes de «Empezar»'],
  ['demo_7976663_F02_panel-vuelos.png', 'ui_controls_board_overlay.jpg', 'panel de facturación abierto con F (controles del pasajero)'],
  ['demo_7976663_F03_bienvenida_pedir-ayuda.png', 'ui_kiosk_welcome.jpg', 'pantalla del robot: bienvenida con «Pedir ayuda»'],
  ['demo_7976663_F05_confirmacion-mostradores.png', 'ui_kiosk_confirm.jpg', 'pantalla del robot: confirmación con «Guíame» y «Cambiar»'],
  ['demo_7976663_F06b_vista-observar.png', 'ui_controls_observe_mode.jpg', 'modo «Observar al robot» (V): aviso de que la posición no cambia'],
  ['demo_7976663_F09_investigador_intento-cerrado.png', 'ui_researcher_attempt_closed.jpg', 'vista del investigador con el intento cerrado (success_independent) y sus eventos'],
];
for (const [src, out, what] of REUSE) {
  const p = `${MEDIA}/${src}`; if (!existsSync(p)) { console.error(`Falta ${p}`); process.exit(2); }
  // the media-pack file is outside the repository: its SHA-256 goes in params (sources are repository paths checked by manifest-check)
  record(toJpeg(p, `${OUT}/${out}`), { format: 'jpeg', reproducibility: 'visual', command: 'node --no-warnings tools/docs/apps/captures.ts', variant: `reutilizada · ${what}`, sources: ['tools/docs/apps/captures.ts'], params: { origin: 'paquete de medios del 2026-12-11, compilación 7976663 con árbol limpio', width: 1280, externalSource: { path: `medios-7976663-facturacion/capturas/${src} (paquete de entrega, fuera del repositorio)`, sha256: sha256File(p) } } });
  console.log('reutilizada', out);
}

// ------------------------------------------------------------------ (2) new captures from the final build
async function serve(): Promise<ChildProcess> {
  const url = 'http://127.0.0.1:4191/';
  const p = spawn('npx', ['vite', 'preview', '--outDir', abs(DIST), '--port', '4191', '--strictPort', '--host', '127.0.0.1'], { cwd: REPO, stdio: 'ignore' });
  for (let i = 0; i < 120; i++) { try { if ((await fetch(url)).ok) return p; } catch { /* starting */ } await new Promise((r) => setTimeout(r, 500)); }
  p.kill(); throw new Error('preview did not start');
}
const BASE = 'http://127.0.0.1:4191';
const ready = (p: Page) => p.waitForFunction(() => Boolean((window as unknown as { __hri?: unknown }).__hri), undefined, { timeout: 30_000 });
const wiz = (p: Page) => p.evaluate(() => (window as unknown as { __hri: { snapshot: () => { wizard: { turn: number; turnOpen: boolean; responded: boolean } } } }).__hri.snapshot().wizard);
const until = async (f: () => Promise<boolean>, ms = 15_000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return; await new Promise((r) => setTimeout(r, 150)); } throw new Error('timeout'); };
const NEW: Array<[string, string]> = [];
async function shot(p: Page, name: string, what: string) {
  const png = abs(`tools/docs/.cache/${name}.png`); await p.screenshot({ path: png }); toJpeg(png, `${OUT}/${name}.jpg`); rmSync(png); NEW.push([`${OUT}/${name}.jpg`, what]); console.log('nueva', `${name}.jpg`);
}

const server = await serve();
const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--window-position=0,0', '--window-size=1440,960', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling'] });
tools.chrome = browser.version();
try {
  // A/B task card (no boarding card in A/B) before «Empezar», and the disclaimer strip
  { const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 } }); const p = await ctx.newPage();
    await p.goto(`${BASE}/?scenario=ab&participant=DOC-7976663&test=automated`); await ready(p); await p.waitForTimeout(1500);
    await shot(p, 'ui_taskcard_ab', 'tarjeta de tarea del escenario A/B antes de «Empezar» (sin tarjeta de embarque), con la franja de aviso');
    await ctx.close(); }
  // C09: operator + passenger (mode=wizard) + researcher in ONE context (BroadcastChannel and Web Locks are per origin/profile)
  { const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
    const researcher = await ctx.newPage(); await researcher.goto(`${BASE}/?view=researcher`);
    const op = await ctx.newPage(); await op.goto(`${BASE}/?view=operator`);
    const p = await ctx.newPage(); await p.goto(`${BASE}/?mode=wizard&participant=DOC-7976663&test=automated`); await p.bringToFront(); await ready(p);
    await until(async () => (await op.getByTestId('operator-conn').textContent())?.includes('Conectado') ?? false);
    await p.getByRole('button', { name: 'Empezar' }).click(); await p.waitForTimeout(800);
    await shot(p, 'ui_passenger_c09_oral_request', 'vista del pasajero en C09: instrucción de petición oral y pantalla sin «Pedir ayuda»');
    await op.bringToFront();
    const before = (await wiz(p)).turn;
    await op.getByTestId('op-turn-start').click(); await until(async () => (await wiz(p)).turn === before + 1);
    await op.getByTestId('op-transcript').fill('quiero ir al mostrador A');
    await op.getByTestId('op-turn-end').click(); await until(async () => !(await wiz(p)).turnOpen);
    await op.getByTestId('op-transcribe').click();
    await op.getByTestId('op-cat-clear_A').click();
    await op.locator('.operator-responses button.primary').click(); await until(async () => (await wiz(p)).responded);
    await p.bringToFront(); await p.waitForTimeout(1200);
    await shot(p, 'ui_passenger_c09_confirm', 'vista del pasajero en C09 tras la respuesta del operador: confirmación con «Guíame» (lo pulsa el participante)');
    await op.bringToFront(); await op.waitForTimeout(800);
    await shot(op, 'ui_operator_c09', 'vista del operador C09 tras un turno: transcripción, categoría, respuesta según guion y registro');
    await researcher.bringToFront(); await researcher.waitForTimeout(1500);
    await shot(researcher, 'ui_researcher_c09', 'vista del investigador en una sesión C09: fila «Control» y exportación de turnos');
    await ctx.close(); }
  // C10 replay of the A/B sample session (docs/samples/c10)
  { const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 } }); const r = await ctx.newPage();
    await r.goto(`${BASE}/?view=replay`); await r.getByTestId('replay-file').setInputFiles(abs('docs/samples/c10/sesion-ab-prueba-automatica.json'));
    await r.getByTestId('replay-time').waitFor();
    const marks = await r.evaluate(() => (window as unknown as { __hriReplay: { marks: Array<{ label: string; t: number }> } }).__hriReplay.marks);
    const mid = marks[Math.floor(marks.length / 2)]!; await r.evaluate((ms) => (window as unknown as { __hriReplay: { seek: (ms: number) => void } }).__hriReplay.seek(ms), mid.t); await r.waitForTimeout(1200);
    await shot(r, 'ui_replay_isometric', `reproductor C10 con la sesión de muestra A/B, vista isométrica, marca «${mid.label}»`);
    await ctx.close(); }
  // inspection mode: index and one state
  { const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 } }); const i = await ctx.newPage();
    await i.goto(`${BASE}/?view=inspect`); await i.getByTestId('inspect-index').waitFor(); await i.waitForTimeout(500);
    await shot(i, 'ui_inspect_index', 'modo de inspección: índice del catálogo de estados ST-01…ST-32');
    await i.goto(`${BASE}/?view=inspect&state=ST-29`); await i.getByTestId('inspect-stage').waitFor(); await i.waitForTimeout(1500);
    await shot(i, 'ui_inspect_st29', 'modo de inspección: estado ST-29 reconstruido con la simulación real');
    await ctx.close(); }
} finally { await browser.close(); server.kill(); }
for (const [p, what] of NEW) record(p, { format: 'jpeg', reproducibility: 'visual', command: 'node --no-warnings tools/docs/apps/captures.ts', variant: `nueva · ${what}`, sources: [DIST_PROV, 'tools/docs/apps/captures.ts', ...(p.includes('replay') ? ['docs/samples/c10/sesion-ab-prueba-automatica.json'] : [])], tools, params: { origin: 'dist de 7976663 con árbol limpio servido en local', viewport: [1600, 1000], width: 1280 } });
console.log(`${REUSE.length} reutilizadas · ${NEW.length} nuevas`);
