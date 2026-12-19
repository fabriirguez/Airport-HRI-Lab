// Enhanced G.6 · EG-1b (Master Plan v1.0 §11): cross-version Replay. (1) An Enhanced session@0.3 (Balanced) exported by this build loads in the
// FROZEN Academic replayer (academic-edition-v1.0 build) and gives the same frames as the Enhanced replayer; (2) the Academic
// sample sessions load in the Enhanced replayer with the same frames as in the Academic one.
// Usage: serve this build and a build of academic-edition-v1.0, then
//        node --no-warnings tools/enhanced/cross-replay.ts <enhanced base> <academic base> <out.json>
import { chromium, type Page, type BrowserContext } from '@playwright/test';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const [EN, AC, OUT] = process.argv.slice(2) as [string, string, string];
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true });
const external: string[] = [];
await ctx.route('**/*', (r) => { const u = new URL(r.request().url()); if (u.hostname === '127.0.0.1' || u.hostname === 'localhost' || u.protocol === 'data:' || u.protocol === 'blob:') return r.continue(); external.push(u.href); return r.abort(); });
// (1) an Enhanced session, Balanced, recorded by the app
const researcher = await ctx.newPage(); await researcher.goto(`${EN}/?view=researcher&gfx=balanced`);
const page = await ctx.newPage(); await page.goto(`${EN}/?participant=PRUEBA-AUTOMATICA&test=automated&gfx=balanced`); await page.bringToFront();
await page.waitForFunction(() => (window as unknown as { __hriEnhancedPilot?: { state(): { ready: boolean } } }).__hriEnhancedPilot?.state().ready === true, undefined, { timeout: 90_000 });
await page.getByRole('button', { name: 'Empezar' }).click();
await page.getByRole('button', { name: 'Pedir ayuda' }).click(); await page.getByRole('button', { name: 'Mostrador A' }).click(); await page.getByRole('button', { name: 'Guíame' }).click();
await page.waitForTimeout(6000);
const [dl] = await Promise.all([researcher.waitForEvent('download'), researcher.getByRole('button', { name: 'Exportar JSON' }).click()]);
const enhancedSession = readFileSync((await dl.path())!, 'utf8');
await page.close(); await researcher.close();
type Frame = { t: number; kiosk: string; robot: string; rx: number; ry: number; px: number; py: number; attempt: number };
async function frames(base: string, name: string, text: string): Promise<{ error: string | null; schema: string | null; frames: Frame[] }> {
  const r = await ctx.newPage(); await r.goto(`${base}/?view=replay`);
  await r.getByTestId('replay-file').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(text) });
  const err = await r.getByTestId('replay-error').textContent({ timeout: 1500 }).catch(() => null);
  if (err) { await r.close(); return { error: err, schema: null, frames: [] }; }
  await r.waitForFunction(() => Boolean((window as unknown as { __hriReplay?: unknown }).__hriReplay), undefined, { timeout: 20_000 });
  const out = await r.evaluate(() => {
    const R = (window as unknown as { __hriReplay: { duration: number; at(ms: number): { snapshot: { kiosk: string; robot: { state: string; position: { x: number; y: number } }; passenger: { position: { x: number; y: number } }; attempt: { attempt: number } } } } }).__hriReplay;
    return Array.from({ length: 21 }, (_, i) => { const t = Math.round((R.duration * i) / 20), s = R.at(t).snapshot; return { t, kiosk: s.kiosk, robot: s.robot.state, rx: +s.robot.position.x.toFixed(4), ry: +s.robot.position.y.toFixed(4), px: +s.passenger.position.x.toFixed(4), py: +s.passenger.position.y.toFixed(4), attempt: s.attempt.attempt }; });
  });
  await r.close(); return { error: null, schema: (JSON.parse(text) as { schema: string }).schema, frames: out };
}
const files: Array<[string, string]> = [['enhanced-balanced-session@0.3.json', enhancedSession], ...readdirSync('docs/samples', { recursive: true }).map(String).filter((f) => /sesion[^/]*\.json$/.test(f)).map((f) => [f, readFileSync(`docs/samples/${f}`, 'utf8')] as [string, string])];
const results = [];
for (const [name, text] of files) {
  const a = await frames(AC, name, text), e = await frames(EN, name, text);
  const same = !a.error && !e.error && JSON.stringify(a.frames) === JSON.stringify(e.frames);
  results.push({ file: name, schema: a.schema ?? e.schema, academicError: a.error, enhancedError: e.error, frames: a.frames.length, sameFrames: same });
  console.log(name, a.schema ?? e.schema, 'academic', a.error ?? 'ok', 'enhanced', e.error ?? 'ok', 'same frames', same);
}
writeFileSync(OUT, JSON.stringify({ note: 'EG-1b cross-version Replay (tools/enhanced/cross-replay.ts): each file loaded in the Academic replayer (build of academic-edition-v1.0) and in the Enhanced replayer (candidate); 21 frames sampled over the duration and compared (robot and passenger positions, robot state, robot screen, attempt). Headless Chrome, external requests blocked.', date: new Date().toISOString(), results, external: external.length }, null, 2) + '\n');
await browser.close();
