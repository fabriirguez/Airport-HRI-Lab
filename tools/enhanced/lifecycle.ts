// Enhanced G.6 · EG-8 (Master Plan v1.0 §11): GPU and memory lifecycle of the Enhanced kit. On ONE page of the development
// view (whole terminal, given tier), the kit is loaded and released N times (Enhanced ↔ Legacy); after each release the
// renderer memory (geometries, textures) must return to the Legacy baseline, the registry must hold nothing, and the JS heap
// (after a forced garbage collection) must not grow by more than 5 MB over the whole run. Headless Chrome, external requests
// blocked. Usage: node --no-warnings tools/enhanced/lifecycle.ts http://127.0.0.1:4174 [tier] [cycles] [out.json]
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';

const BASE = process.argv[2] ?? 'http://127.0.0.1:4174', TIER = process.argv[3] ?? 'balanced', N = Number(process.argv[4] ?? 10), OUT = process.argv[5] ?? null;
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-precise-memory-info', '--js-flags=--expose-gc'] });
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
const external: string[] = [];
await context.route('**/*', (route) => { const u = new URL(route.request().url()); if (u.hostname === '127.0.0.1' || u.hostname === 'localhost' || u.protocol === 'data:' || u.protocol === 'blob:') return route.continue(); external.push(u.href); return route.abort(); });
const page = await context.newPage();
type S = { ready: boolean; info: { geometries: number; textures: number } | null; held: Record<string, number> };
const state = () => page.evaluate(() => (window as unknown as { __hriPilot: { state(): unknown } }).__hriPilot.state()) as Promise<S>;
const waitReady = () => page.waitForFunction(() => (window as unknown as { __hriPilot?: { state(): { ready: boolean } } }).__hriPilot?.state().ready === true, undefined, { timeout: 90_000 });
const heap = async () => { await page.evaluate(() => { const g = (window as unknown as { gc?: () => void }).gc; for (let i = 0; i < 3; i++) g?.(); }); await page.waitForTimeout(300); return page.evaluate(() => (performance as unknown as { memory: { usedJSHeapSize: number } }).memory.usedJSHeapSize); };
const setVariant = async (v: 'enhanced' | 'legacy') => { await page.evaluate((x) => (window as unknown as { __hriPilot: { setVariant(v: string): void } }).__hriPilot.setVariant(x), v); await page.waitForTimeout(400); await waitReady(); await page.waitForTimeout(1200); };
await page.goto(`${BASE}/?view=enhanced-pilot&variant=legacy&station=G-1&tier=${TIER}&scope=terminal&ui=0`); await waitReady(); await page.waitForTimeout(1500);
// one warm-up cycle first: shaders, the lazily loaded scene code and the decoders are first-use costs, not leaks
await setVariant('enhanced'); await setVariant('legacy');
const base = await state(), heap0 = await heap();
const rows: unknown[] = [];
for (let k = 1; k <= N; k++) {
  await setVariant('enhanced'); const e = await state();
  await setVariant('legacy'); const l = await state(), h = await heap();
  rows.push({ cycle: k, enhanced: e.info, legacy: l.info, held: l.held, heapMB: +(h / 1048576).toFixed(2) });
}
const last = await state(), heapN = await heap(), growthMB = +((heapN - heap0) / 1048576).toFixed(2);
const checks = {
  memoryBackToBaseline: rows.every((r) => JSON.stringify((r as { legacy: unknown }).legacy) === JSON.stringify(base.info)),
  registryEmpty: Object.values(last.held).every((n) => n === 0),
  heapGrowthMB: growthMB, heapGrowthWithin5MB: growthMB <= 5, external: external.length,
};
console.log(JSON.stringify({ baseline: base.info, checks }));
if (OUT) writeFileSync(OUT, JSON.stringify({ note: `EG-8 lifecycle (tools/enhanced/lifecycle.ts): ${N} load/release cycles of the Enhanced kit (whole terminal, tier ${TIER}) on one page after one warm-up cycle; renderer memory after each release vs the Legacy baseline; JS heap after forced GC; headless Chrome, external requests blocked.`, date: new Date().toISOString(), chrome: browser.version(), baseline: base.info, heapStartMB: +(heap0 / 1048576).toFixed(2), rows, checks }, null, 2) + '\n');
await browser.close();
process.exit(checks.memoryBackToBaseline && checks.registryEmpty && checks.heapGrowthWithin5MB && checks.external === 0 ? 0 : 1);
