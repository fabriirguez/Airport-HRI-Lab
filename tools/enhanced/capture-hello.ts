// Enhanced G.1 · real captures of the Hello Module in the browser (headed Google Chrome, real GPU), from a served
// production build: studio view, the five instances placed on PY-1…PY-5 by the plan resolver, and the released state.
// Also stores the complete-frame statistics of the view on this machine. Read-only on the app.
// Usage: npx vite build && npx vite preview --port 4174 &  node --no-warnings tools/enhanced/capture-hello.ts http://127.0.0.1:4174
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

const BASE = process.argv[2] ?? 'http://127.0.0.1:4174';
const OUT = 'docs/enhanced/g1';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--window-position=0,0', '--window-size=1600,1000'] });
const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
const external: string[] = [];
await context.route('**/*', (route) => { const u = new URL(route.request().url()); if (u.hostname === '127.0.0.1' || u.hostname === 'localhost' || u.protocol === 'data:' || u.protocol === 'blob:') return route.continue(); external.push(u.href); return route.abort(); });
const page = await context.newPage();
const state = () => page.evaluate(() => (window as unknown as { __hriEnhanced: { state(): unknown } }).__hriEnhanced.state()) as Promise<Record<string, any>>;
await page.goto(`${BASE}/?view=enhanced-hello`);
await page.getByTestId('hello-verified').waitFor({ timeout: 30_000 });
await page.waitForTimeout(1500);
await page.screenshot({ path: `${OUT}/hello-module-browser-studio.jpg`, type: 'jpeg', quality: 90 });
const studio = await state();
await page.evaluate(() => (window as unknown as { __hriFrameStats: Record<string, { reset(): void }> }).__hriFrameStats['enhanced-hello']!.reset());
await page.waitForTimeout(5000);
const studioFrames = await page.evaluate(() => (window as unknown as { __hriFrameStats: Record<string, { snapshot(): unknown }> }).__hriFrameStats['enhanced-hello']!.snapshot());
await page.getByTestId('hello-mode').click();
await page.waitForFunction(() => (window as unknown as { __hriEnhanced: { state(): { instances: number } } }).__hriEnhanced.state().instances === 5, undefined, { timeout: 20_000 });
await page.waitForTimeout(2000);
await page.screenshot({ path: `${OUT}/hello-module-browser-sector.jpg`, type: 'jpeg', quality: 90 });
const sector = await state();
await page.getByTestId('hello-mode').click(); await page.waitForTimeout(800);
await page.getByTestId('hello-release').click();
await page.getByTestId('hello-released').waitFor();
await page.waitForTimeout(1200);
await page.screenshot({ path: `${OUT}/hello-module-browser-released.jpg`, type: 'jpeg', quality: 90 });
const released = await state();
const renderer = await page.evaluate(() => { const c = document.createElement('canvas').getContext('webgl2'); const e = c?.getExtension('WEBGL_debug_renderer_info'); return e && c ? String(c.getParameter(e.UNMASKED_RENDERER_WEBGL)) : null; });
writeFileSync(`${OUT}/hello-module-browser.json`, JSON.stringify({ note: 'Captured by tools/enhanced/capture-hello.ts on a served production build, headed Chrome with the real GPU, 1600 × 1000 @ DPR 1, every external request blocked.', date: new Date().toISOString(), chrome: browser.version(), renderer, externalRequests: external, studio, studioFrames, sector, released }, null, 2) + '\n');
console.log(JSON.stringify({ verified: studio['module']?.verified, triangles: studio['module']?.triangles, studioInfo: studio['info'], sectorInfo: sector['info'], instances: sector['instances'], releasedInfo: released['info'], external }));
await browser.close();
