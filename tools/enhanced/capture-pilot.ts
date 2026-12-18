// Enhanced G.2 · before/after captures of the architectural pilot in the browser (headless Google Chrome since G.3, real GPU), from a
// served production build, every external request blocked: the same camera station and resolution for `legacy` (v1.0)
// and the pilot (§14.4 matched comparisons). Also records, per capture, the renderer counters and the kit state, and a
// release check (enhanced → legacy → enhanced → legacy: kit held count and renderer memory). Read-only on the app.
// Usage: npx vite build && npx vite preview --port 4174 --host 127.0.0.1 &
//        node --no-warnings tools/enhanced/capture-pilot.ts http://127.0.0.1:4174 [stations, e.g. CS-1,CS-5,CS-6,G-1]
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

const BASE = process.argv[2] ?? 'http://127.0.0.1:4174';
const STATIONS = (process.argv[3] ?? 'CS-1,CS-2,CS-3,CS-4,CS-5,CS-6,G-1,G-2').split(',');
const TIER = process.argv[4] ?? 'g2';
const OUT = process.argv[5] ?? 'docs/enhanced/g2';
const SCOPE = process.argv[6] ?? 'section'; // G.4: 'terminal' for the whole terminal
const W = 1600, H = 1000;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--window-position=0,0', `--window-size=${W},${H}`] });
const DPR = Number(process.env['CAPTURE_DPR'] ?? 1); // G.6: release captures at DPR 1.5 (the canvas allows up to 2)
const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR });
const external: string[] = [];
await context.route('**/*', (route) => { const u = new URL(route.request().url()); if (u.hostname === '127.0.0.1' || u.hostname === 'localhost' || u.protocol === 'data:' || u.protocol === 'blob:') return route.continue(); external.push(u.href); return route.abort(); });
const page = await context.newPage();
type PilotState = { ready: boolean; info: { geometries: number; textures: number } | null; held: Record<string, number>; [k: string]: unknown };
const state = () => page.evaluate(() => (window as unknown as { __hriPilot: { state(): unknown } }).__hriPilot.state()) as Promise<PilotState>;
const waitReady = () => page.waitForFunction(() => (window as unknown as { __hriPilot?: { state(): { ready: boolean } } }).__hriPilot?.state().ready === true, undefined, { timeout: 60_000 });

const captures: unknown[] = [];
for (const station of STATIONS) for (const variant of ['legacy', 'enhanced']) {
  await page.goto(`${BASE}/?view=enhanced-pilot&variant=${variant}&station=${station}&tier=${TIER}&scope=${SCOPE}&ui=0`);
  await waitReady(); await page.waitForTimeout(2500);
  const file = `${OUT}/pilot-${station}-${variant === 'enhanced' && TIER !== 'g2' ? TIER : variant}.jpg`;
  await page.screenshot({ path: file, type: 'jpeg', quality: 90 });
  captures.push({ station, variant, file, state: await state() });
  console.log(station, variant, JSON.stringify((await state()).info));
}
// release check on one page: the kit is acquired for the enhanced variant and released when switching to legacy
await page.goto(`${BASE}/?view=enhanced-pilot&variant=legacy&station=CS-1&ui=0`); await waitReady(); await page.waitForTimeout(1500);
const cycle: unknown[] = [{ step: 'legacy', ...(await state()) }];
for (const v of ['enhanced', 'legacy', 'enhanced', 'legacy'] as const) {
  await page.evaluate((x) => (window as unknown as { __hriPilot: { setVariant(v: string): void } }).__hriPilot.setVariant(x), v);
  await page.waitForTimeout(400); await waitReady(); await page.waitForTimeout(1500);
  cycle.push({ step: v, ...(await state()) });
}
const renderer = await page.evaluate(() => { const c = document.createElement('canvas').getContext('webgl2'); const e = c?.getExtension('WEBGL_debug_renderer_info'); return e && c ? String(c.getParameter(e.UNMASKED_RENDERER_WEBGL)) : null; });
writeFileSync(`${OUT}/pilot-browser.json`, JSON.stringify({ note: `Captured by tools/enhanced/capture-pilot.ts on a served production build, headless Chrome with the real GPU, ${W} × ${H} @ DPR ${DPR}, every external request blocked; each capture on a fresh page load.`, date: new Date().toISOString(), chrome: browser.version(), renderer, externalRequests: external, captures, releaseCycle: cycle }, null, 2) + '\n');
console.log(JSON.stringify({ external, cycle: cycle.map((c) => { const s = c as PilotState & { step: string }; return [s.step, s.info?.geometries, s.info?.textures, JSON.stringify(s.held)]; }) }));
await browser.close();
