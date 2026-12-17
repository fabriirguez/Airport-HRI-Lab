// Enhanced G.2 · real captures of the escort mission IN CONTEXT (Master Plan v1.0 §13.4): the passenger window with
// `legacy` and with the pilot section (?enhanced=pilot), check-in scenario (ZM 2041 → desks 796–799, island I2), at the same
// moments of the mission, plus the researcher window (CS-7: orthographic, roof hidden) connected to it. Headed Chrome, real
// GPU, 1600 × 1000 @ DPR 1, every external request blocked. The passenger does not move: the robot guides alone to the block
// (as in the decisive test of the mission), so both variants see the same robot path. Read-only on the app.
// Usage: npx vite build && npx vite preview --port 4174 --host 127.0.0.1 &
//        node --no-warnings tools/enhanced/capture-mission.ts http://127.0.0.1:4174 [variants, e.g. legacy,balanced,cinematic] [out dir]
import { chromium, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

const BASE = process.argv[2] ?? 'http://127.0.0.1:4174';
const VARIANTS = (process.argv[3] ?? 'legacy,pilot').split(',');
const OUT = process.argv[4] ?? 'docs/enhanced/g2';
const QUERY: Record<string, string> = { legacy: '', pilot: '&enhanced=pilot', performance: '&gfx=performance', balanced: '&gfx=balanced', cinematic: '&gfx=cinematic' };
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--window-position=0,0', '--window-size=1600,1000'] });
const record: unknown[] = [];
const snap = (p: Page) => p.evaluate(() => (window as unknown as { __hri: { snapshot(): { t: number; robot: { state: string; position: { x: number; y: number } } } } }).__hri.snapshot());
for (const variant of VARIANTS) {
  const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  const external: string[] = [];
  await context.route('**/*', (route) => { const u = new URL(route.request().url()); if (u.hostname === '127.0.0.1' || u.hostname === 'localhost' || u.protocol === 'data:' || u.protocol === 'blob:') return route.continue(); external.push(u.href); return route.abort(); });
  const q = QUERY[variant] ?? '';
  const researcher = await context.newPage(); await researcher.goto(`${BASE}/?view=researcher${q}`);
  const page = await context.newPage(); await page.goto(`${BASE}/?participant=CAPTURE&scenario=facturacion${q}`); await page.bringToFront();
  await page.waitForFunction(() => Boolean((window as unknown as { __hri?: unknown }).__hri), undefined, { timeout: 20_000 });
  if (variant !== 'legacy') for (const p of [page, researcher]) await p.waitForFunction(() => (window as unknown as { __hriEnhancedPilot?: { state(): { ready: boolean } } }).__hriEnhancedPilot?.state().ready === true, undefined, { timeout: 30_000 });
  const shots: Array<{ file: string; t: number; robot: unknown }> = [];
  const shot = async (p: Page, name: string) => { const file = `${OUT}/mission-${name}-${variant}.jpg`; await p.screenshot({ path: file, type: 'jpeg', quality: 90 }); const s = p === page ? await snap(page) : null; shots.push({ file, t: s?.t ?? -1, robot: s?.robot ?? null }); };
  await page.getByRole('button', { name: 'Empezar' }).click(); await page.waitForTimeout(1500);
  await shot(page, '1-start');                                                   // START-1, first person: board, I2, robot
  await page.getByRole('button', { name: 'Pedir ayuda' }).click();
  await page.getByRole('button', { name: 'ZM 2041 · Londres', exact: true }).click();
  await page.getByRole('button', { name: 'Guíame' }).click();
  await page.waitForTimeout(3500); await shot(page, '2-guiding');               // the robot leads away along the aisle
  await page.getByTestId('camera-toggle').click(); await page.waitForTimeout(5000);
  await shot(page, '3-escort-chase');                                            // chase camera during the escort (CS-4 pose)
  await researcher.bringToFront(); await researcher.waitForTimeout(800); await shot(researcher, 'researcher');  // CS-7
  await page.bringToFront();
  await page.waitForFunction(() => ['waiting', 'arrived'].includes((window as unknown as { __hri: { snapshot(): { robot: { state: string } } } }).__hri.snapshot().robot.state), undefined, { timeout: 120_000 });
  await page.waitForTimeout(2500); await shot(page, '4-at-block-chase');        // the robot waits at block 796–799 (I2 west)
  record.push({ variant, external, shots, pilot: variant !== 'legacy' ? await page.evaluate(() => (window as unknown as { __hriEnhancedPilot: { state(): unknown } }).__hriEnhancedPilot.state()) : null });
  console.log(variant, shots.map((s) => s.file.split('/').pop()).join(' '), 'external', external.length);
  await context.close();
}
writeFileSync(`${OUT}/mission-captures.json`, JSON.stringify({ note: 'Captured by tools/enhanced/capture-mission.ts on a served production build, headed Chrome with the real GPU, 1600 × 1000 @ DPR 1, every external request blocked; check-in scenario, ZM 2041, the passenger stays at START-1 while the robot guides.', date: new Date().toISOString(), chrome: browser.version(), runs: record }, null, 2) + '\n');
await browser.close();
