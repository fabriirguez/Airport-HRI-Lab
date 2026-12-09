// Block 8 (review of 9266fc0): the robot's on-screen buttons use #c23f25 (5.21:1 with white, approved by Work). This test
// checks the RENDERED result in a close-up of the front screen, after lighting and tone mapping, not only the design value.
import { test, expect } from '@playwright/test';
import { measureRobotScreen } from './screenMeasure.ts';
import { writeFileSync, mkdirSync } from 'node:fs';

test.use({ viewport: { width: 1280, height: 800 } });
const results: Record<string, unknown> = {};
// screens with buttons (idle «Pedir ayuda», destination lists) and screens with a large destination letter (guiding, pause, wait)
const STATES = [['ST-02', 'buttons'], ['ST-03', 'buttons'], ['ST-04', 'buttons'], ['ST-07', 'big'], ['ST-10', 'big'], ['ST-15', 'big']] as const;
for (const [id, kind] of STATES) {
  test(`${id}: rendered robot screen colours in a close-up`, async ({ page }) => {
    await page.goto(`/?view=inspect&state=${id}`);
    await page.getByTestId('inspect-screen').click();
    await page.waitForTimeout(1500);
    const m = await measureRobotScreen(page, kind);
    results[id] = m;
    mkdirSync('test-results/a11y', { recursive: true });
    writeFileSync(`test-results/a11y/robot-screen-${id}.json`, JSON.stringify(m));
    console.log(`[robot screen ${id}] ${JSON.stringify(m)}`);
    await page.getByTestId('inspect-stage').screenshot({ path: `docs/screenshots/b8-pantalla-robot-${id.slice(3)}.png` });
    expect(m.titleContrast).toBeGreaterThanOrEqual(4.5);
    if (kind === 'buttons') expect(m.buttonContrast).toBeGreaterThanOrEqual(4.5);
    else expect(m.bigContrast).toBeGreaterThanOrEqual(3); // large text (≥ 24 px): 3:1
  });
}
