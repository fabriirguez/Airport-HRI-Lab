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
test('the mission uses robot B «Compañero» in both views (D-025)', async ({ page, context }) => {
  type Info = { robot: { model: string; look: string | null } | null };
  const robotOf = (p: typeof page, view: 'passenger' | 'researcher') => p.evaluate((v) => {
    const w = window as unknown as { __hriRenderInfo?: Record<string, () => Info> };
    return w.__hriRenderInfo?.[v]?.().robot ?? null;
  }, view);
  const researcher = await context.newPage(); await researcher.goto('/?view=researcher');
  await page.goto('/'); await page.bringToFront(); // the researcher draws the robot once the visible passenger window publishes
  await page.waitForFunction(() => Boolean((window as unknown as { __hri?: unknown }).__hri));
  await expect(page.getByRole('dialog', { name: 'Tarea' })).toBeVisible();
  await expect(researcher.getByTestId('conn')).toHaveText(/Conectado/, { timeout: 15_000 });
  await expect.poll(() => robotOf(page, 'passenger'), { timeout: 20_000 }).toMatchObject({ model: 'ConceptB-Companero', look: 'idle' });
  await expect.poll(() => robotOf(researcher, 'researcher'), { timeout: 20_000 }).toMatchObject({ model: 'ConceptB-Companero', look: 'idle' });
});
