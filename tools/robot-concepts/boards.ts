// Renders the robot proposal boards and explorer views to PNG (review images; own design, distributable).
// Usage: node --no-warnings tools/robot-concepts/boards.ts [baseUrl]   (requires the production build served)
import { chromium } from '@playwright/test';
const BASE = process.argv[2] ?? 'http://127.0.0.1:4173';
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 960 }, deviceScaleFactor: 1.5 });
const page = await ctx.newPage();
const errors: string[] = []; page.on('pageerror', (e) => errors.push(String(e)));
for (const id of ['A', 'B']) {
  await page.goto(`${BASE}/?view=robot-concepts&board=${id}`);
  await page.waitForFunction(() => (window as unknown as { __boardReady?: boolean }).__boardReady === true, undefined, { timeout: 30_000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `docs/design/robot-concepts/board-${id}.png`, fullPage: true });
  console.log('board', id);
}
for (const [label, state] of [['espera', 'En espera'], ['ayuda', 'Pedir ayuda'], ['guiando', 'Guiando'], ['llegada', 'Llegada']] as const) {
  await page.goto(`${BASE}/?view=robot-concepts`);
  await page.getByRole('button', { name: state }).click();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `docs/design/robot-concepts/explorer-${label}.png` });
}
await browser.close();
if (errors.length) { console.error('page errors:', errors); process.exit(1); }
console.log('done');
