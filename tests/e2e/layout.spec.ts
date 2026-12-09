// Review of PR #17: in check-in at 1280 × 720, after «Empezar», the robot panel covered part of the «Atajos de una tecla…»
// label. The controls now stop before the panel and wrap upwards. This test checks COMPLETE visibility of every control,
// the task strip and the robot panel — inside the window, no overlap between them, and nothing on top of them at their
// corners and centre — at 1280 × 720 and at the other widths that were affected (641–1440 px; narrower uses one column).
import { test, expect, type Page } from '@playwright/test';
import { ready } from './a11yHelpers.ts';

const fullyVisible = (p: Page) => p.evaluate(() => {
  const els = [...Array.from(document.querySelectorAll('.controls-help > *')), document.querySelector('[data-testid="task-strip"]'), document.querySelector('[data-testid="kiosk"]')].filter(Boolean) as HTMLElement[];
  const boxes = els.map((el) => { const r = el.getBoundingClientRect(); return { el, name: (el.getAttribute('data-testid') ?? el.textContent ?? '').trim().slice(0, 40), r }; });
  const problems: string[] = [];
  for (const { el, name, r } of boxes) {
    if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) problems.push(`outside the window: ${name}`);
    // 8 px in from each corner: inside the rounded shape (radii 8–18 px), where hit-testing reaches the element itself
    const d = 8, pts = [[r.left + d, r.top + d], [r.right - d, r.top + d], [r.left + d, r.bottom - d], [r.right - d, r.bottom - d], [r.left + r.width / 2, r.top + r.height / 2]];
    for (const [x, y] of pts) { const top = document.elementFromPoint(x!, y!); if (!top || !(top === el || el.contains(top))) problems.push(`covered at (${Math.round(x!)}, ${Math.round(y!)}): ${name} by ${top ? `${top.tagName}.${typeof top.className === 'string' ? top.className : ''}` : 'nothing'}`); }
  }
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i]!.r, b = boxes[j]!.r;
    if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) problems.push(`overlap: ${boxes[i]!.name} × ${boxes[j]!.name}`);
  }
  return problems;
});

const WIDTHS = [641, 800, 1024, 1280, 1440, 1920];
for (const scenario of ['facturacion', 'ab'] as const) for (const width of WIDTHS) {
  test(`${scenario} at ${width} × 720: controls, task strip and robot panel fully visible after «Empezar» (welcome and destination list)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 720 });
    await page.goto(`/?scenario=${scenario}`); await ready(page);
    await page.getByRole('button', { name: 'Empezar' }).click();
    await expect(page.getByTestId('kiosk')).toHaveAttribute('data-view', 'welcome');
    await page.waitForTimeout(300);
    expect(await fullyVisible(page)).toEqual([]);
    if (scenario === 'facturacion' && width === 1280) await page.screenshot({ path: 'docs/screenshots/b8-controles-1280x720-facturacion.png' });
    await page.getByRole('button', { name: 'Pedir ayuda' }).click();
    await expect(page.getByTestId('kiosk')).toHaveAttribute('data-view', 'choose');
    await page.waitForTimeout(300);
    expect(await fullyVisible(page)).toEqual([]);
  });
}

test('check-in at 1280 × 720 with the shortcuts off: shorter labels, same complete visibility', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/?scenario=facturacion&shortcuts=off'); await ready(page);
  await page.getByRole('button', { name: 'Empezar' }).click();
  await page.waitForTimeout(300);
  expect(await fullyVisible(page)).toEqual([]);
});
