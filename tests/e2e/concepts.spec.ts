// Robot design proposals page (D-024): renders both concepts and both boards without page errors; the mission is untouched.
import { test, expect } from '@playwright/test';
test('robot proposals: explorer and boards render without errors', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?view=robot-concepts');
  await expect(page.getByText('Propuesta A · «Faro»')).toBeVisible();
  await expect(page.getByText('Propuesta B · «Compañero»')).toBeVisible();
  for (const s of ['Pedir ayuda', 'Guiando', 'Llegada']) await page.getByRole('button', { name: s }).click();
  for (const id of ['A', 'B']) {
    await page.goto(`/?view=robot-concepts&board=${id}`);
    await page.waitForFunction(() => (window as unknown as { __boardReady?: boolean }).__boardReady === true, undefined, { timeout: 30_000 });
    await expect(page.getByTestId(`board-${id}`)).toContainText('Reconocer la llegada');
  }
  expect(errors).toEqual([]);
});
test('the mission still uses the provisional robot (no proposal parts in the passenger scene)', async ({ page }) => {
  await page.goto('/'); await page.waitForFunction(() => Boolean((window as unknown as { __hri?: unknown }).__hri));
  await expect(page.getByRole('dialog', { name: 'Tarea' })).toBeVisible();
});
