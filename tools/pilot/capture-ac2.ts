// Pilot view from the AC-2 entrance towards the islands, always from the SAME camera: START-1, facing north, eye at
// 1.6 m (the passenger's first-person camera right after «Empezar»). Used for the before/after pair of the visual pilot
// (D-029). Same renderer flags as the E2E suite (software rasteriser) so both images are comparable.
// Usage: node --no-warnings tools/pilot/capture-ac2.ts <baseURL> <out.png> [scenarioKey] [hud]
import { chromium } from '@playwright/test';
const [base = 'http://127.0.0.1:4173', out = 'docs/screenshots/pilot-ac2.png', scenario = 'ab', hud = 'off'] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(`${base}/?scenario=${scenario}`);
await page.waitForFunction(() => Boolean((window as unknown as { __hri?: unknown }).__hri), undefined, { timeout: 20_000 });
await page.getByRole('button', { name: 'Empezar' }).click();
if (hud === 'off') await page.addStyleTag({ content: '.task-strip, .kiosk, .controls-help, .disclaimer, .speed-badge { visibility: hidden !important; }' });
await page.waitForTimeout(2000); // textures and shaders
await page.screenshot({ path: out });
console.log('written', out);
await browser.close();
