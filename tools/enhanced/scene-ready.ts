// Enhanced G.2 · scene-ready time and transfer of the pilot in context (Master Plan v1.0 §8.2: warm ≤ 6 s, cold ≤ 10 s for
// Balanced; runtime transfer ≤ 40 MB): navigation start → first commit with the nine modules verified (readyAtMs), cold
// (fresh browser context, empty cache) and warm (reload), 3 times each, plus the bytes of /enhanced/ (Resource Timing).
// Usage: node --no-warnings tools/enhanced/scene-ready.ts http://127.0.0.1:4174 [out.json] [modes, e.g. pilot,sector or balanced,cinematic]
// G.6: a mode that is a graphics profile is opened with ?gfx= (the whole terminal, as in sessions)
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';

const BASE = process.argv[2] ?? 'http://127.0.0.1:4174', OUT = process.argv[3] ?? 'docs/enhanced/g2/scene-ready.json';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--window-size=1600,1000'] });
const runs: unknown[] = [];
const MODES = (process.argv[4] ?? 'pilot,sector').split(',');
for (const mode of MODES) for (let i = 0; i < 3; i++) {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const measure = async () => {
    await page.waitForFunction(() => (window as unknown as { __hriEnhancedPilot?: { state(): { ready: boolean } } }).__hriEnhancedPilot?.state().ready === true, undefined, { timeout: 60_000 });
    return page.evaluate(() => ({ readyAtMs: (window as unknown as { __hriEnhancedPilot: { state(): { readyAtMs: number } } }).__hriEnhancedPilot.state().readyAtMs, enhancedBytes: performance.getEntriesByType('resource').filter((e) => (e as PerformanceResourceTiming).name.includes('/enhanced/')).reduce((s, e) => s + (e as PerformanceResourceTiming).transferSize, 0) }));
  };
  await page.goto(`${BASE}/?scenario=facturacion&${mode === 'pilot' || mode === 'sector' ? 'enhanced' : 'gfx'}=${mode}`); const cold = await measure();
  await page.reload(); const warm = await measure();
  runs.push({ mode, run: i + 1, cold, warm }); console.log(mode, i + 1, JSON.stringify({ cold, warm }));
  await ctx.close();
}
writeFileSync(OUT, JSON.stringify({ note: 'Scene ready = navigation start → first commit with the kit modules verified (window.__hriEnhancedPilot.readyAtMs); cold = fresh context, warm = reload; production build served locally; tools/enhanced/scene-ready.ts.', date: new Date().toISOString(), chrome: browser.version(), runs }, null, 2) + '\n');
await browser.close();
