// Block 8 (WCAG 1.4.10 Reflow, 2.4.11 Focus not obscured): the passenger view at 320 CSS px wide (1280 px at 400 % zoom).
// The 3D view itself needs a two-dimensional layout (exception of 1.4.10); the panels must stay usable: no horizontal
// scrolling, no overlap between the task, the controls and the robot panel, and every control reachable and visible.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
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

// Review of 9266fc0: connected to a real session, the researcher panel measured 840 px at 320 px — the 3D canvas kept the
// width it had before the window narrowed (or before zooming to 400 %) and held the grid column open. Both ways in:
for (const how of ['opened at 320 px', 'narrowed from 1280 px to 320 px']) {
  test(`researcher view, ${how}: connected session with events fits 320 px; «Exportar JSON» reached and pressed by keyboard`, async ({ page, context }) => {
    const narrowFirst = how.startsWith('opened');
    await page.setViewportSize(narrowFirst ? { width: 320, height: 640 } : { width: 1280, height: 800 });
    await page.goto('/?view=researcher');
    const passenger = await context.newPage(); await passenger.goto('/'); await ready(passenger);
    await passenger.getByRole('button', { name: 'Empezar' }).click();
    await passenger.getByRole('button', { name: 'Pedir ayuda' }).click();
    await passenger.getByRole('button', { name: 'Mostrador A' }).click();
    await page.bringToFront();
    await expect(page.getByTestId('conn')).toHaveText(/Conectado/, { timeout: 15_000 });
    if (!narrowFirst) await page.setViewportSize({ width: 320, height: 640 });
    await page.waitForTimeout(800);
    await expect(page.locator('.events li').first()).toBeVisible();
    expect(await page.locator('.events li').count()).toBeGreaterThan(3);
    const layout = await page.evaluate(() => {
      const W = document.documentElement.clientWidth;
      const wide = Array.from(document.querySelectorAll('.researcher-panel, .researcher-panel *, .researcher-3d, canvas')).filter((el) => el.getBoundingClientRect().right > W + 1 || el.getBoundingClientRect().width > W + 1).map((el) => `${el.tagName}.${typeof el.className === 'string' ? el.className : ''}`);
      return { W, panel: document.querySelector('.researcher-panel')!.getBoundingClientRect().width, scroll: document.documentElement.scrollWidth, wide: wide.slice(0, 6) };
    });
    expect(layout.panel, JSON.stringify(layout)).toBeLessThanOrEqual(320);
    expect(layout.wide, JSON.stringify(layout)).toEqual([]);
    await page.screenshot({ path: `docs/screenshots/b8-investigador-320-${narrowFirst ? 'abierto' : 'estrechado'}.png` });
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await tabTo(page, 'Exportar JSON', 30);
    const [download] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Enter')]);
    const s = JSON.parse(readFileSync((await download.path())!, 'utf8')) as { schema: string; events: unknown[] };
    expect(s.schema).toBe('airport-hri-lab/session@0.3');
    expect(s.events.length).toBeGreaterThan(3);
  });
}
