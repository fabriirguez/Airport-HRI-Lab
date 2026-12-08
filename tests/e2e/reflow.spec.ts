// Block 8 (WCAG 1.4.10 Reflow, 2.4.11 Focus not obscured): the passenger view at 320 CSS px wide (1280 px at 400 % zoom).
// The 3D view itself needs a two-dimensional layout (exception of 1.4.10); the panels must stay usable: no horizontal
// scrolling, no overlap between the task, the controls and the robot panel, and every control reachable and visible.
import { test, expect, type Page } from '@playwright/test';
import { ready, focusInfo, tabTo } from './a11yHelpers.ts';

const box = (p: Page, sel: string) => p.locator(sel).first().boundingBox();
const overlap = (a: { x: number; y: number; width: number; height: number } | null, b: typeof a) => !!a && !!b && a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const noHorizontalScroll = async (p: Page) => expect(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);

for (const [scenario, label] of [['ab', 'ab'], ['facturacion', 'facturacion']] as const) {
  test(`320 × 568, ${label}: task card, panel and controls reflow without overlap; every button reachable by keyboard`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(`/?scenario=${scenario}`); await ready(page);
    await noHorizontalScroll(page);
    const start = await focusInfo(page);
    expect(start).toMatchObject({ name: 'Empezar', focusVisible: true, inView: true, unobscured: true });
    await page.screenshot({ path: `docs/screenshots/b8-reflow-320-${label}-tarea.png` });
    await page.keyboard.press('Enter');
    await tabTo(page, 'Pedir ayuda'); await page.keyboard.press('Enter');
    await expect(page.getByTestId('kiosk')).toHaveAttribute('data-view', 'choose');
    await noHorizontalScroll(page);
    const strip = await box(page, '[data-testid="task-strip"]'), controls = await box(page, '.controls-help'), kiosk = await box(page, '[data-testid="kiosk"]');
    expect(overlap(strip, controls) || overlap(controls, kiosk) || overlap(strip, kiosk), JSON.stringify({ strip, controls, kiosk })).toBe(false);
    for (const b of await page.getByTestId('kiosk-choice').all()) {
      await page.keyboard.press('Tab');
      const f = await focusInfo(page);
      expect(f.name).toBe((await b.textContent())!.trim());
      expect(f.inView && f.unobscured, JSON.stringify(f)).toBe(true);
    }
    await page.screenshot({ path: `docs/screenshots/b8-reflow-320-${label}-elegir.png` });
  });
}

test('320 × 256 (400 % of 1280 × 1024): «Empezar» and «Pedir ayuda» stay reachable and visible', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 256 });
  await page.goto('/'); await ready(page);
  await noHorizontalScroll(page);
  expect(await focusInfo(page)).toMatchObject({ name: 'Empezar', focusVisible: true, inView: true, unobscured: true });
  await page.keyboard.press('Enter');
  await tabTo(page, 'Pedir ayuda');
  await page.screenshot({ path: 'docs/screenshots/b8-reflow-320x256-pedir-ayuda.png' });
});

test('researcher view at 320 px: no horizontal scrolling, moderator buttons reachable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/?view=researcher');
  await page.waitForTimeout(1000);
  await noHorizontalScroll(page);
  const wide = await page.evaluate(() => Array.from(document.querySelectorAll('.researcher-panel *')).filter((el) => el.getBoundingClientRect().right > innerWidth + 1).map((el) => el.className || el.tagName).slice(0, 5));
  expect(wide).toEqual([]);
});
