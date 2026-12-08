// Block 6 (F1-13, R11, R15): the app starts from the local server with every external host blocked, runs the mission
// and exports JSON and CSV. Any request to a host other than the local server is aborted and recorded; the test requires
// that none was even attempted.
import { test, expect, type BrowserContext } from '@playwright/test';

async function blockExternal(context: BrowserContext): Promise<string[]> {
  const attempted: string[] = [];
  await context.route('**/*', (route) => {
    const u = new URL(route.request().url());
    const local = (u.hostname === 'localhost' || u.hostname === '127.0.0.1' || u.hostname === '[::1]') || u.protocol === 'data:' || u.protocol === 'blob:';
    if (local) return route.continue();
    attempted.push(route.request().url()); return route.abort('blockedbyclient');
  });
  return attempted;
}
const ready = (p: import('@playwright/test').Page) => p.waitForFunction(() => Boolean((window as unknown as { __hri?: unknown }).__hri), undefined, { timeout: 20_000 });

for (const scenario of ['ab', 'facturacion'] as const) {
  test(`offline (${scenario}): starts from the local server, runs the mission and exports JSON and CSV with external access blocked`, async ({ context }) => {
    test.setTimeout(120_000);
    const attempted = await blockExternal(context);
    const researcher = await context.newPage(); await researcher.goto('/?view=researcher');
    const page = await context.newPage(); await page.goto(`/?scenario=${scenario}&speed=8`); await page.bringToFront(); await ready(page);
    await expect(researcher.getByTestId('conn')).toHaveText(/Conectado/, { timeout: 15_000 });
    await page.getByRole('button', { name: 'Empezar' }).click();
    await page.getByRole('button', { name: 'Pedir ayuda' }).click();
    await page.getByTestId('kiosk-choice').first().click(); // Mostrador A (A/B) or ZM 2041 (check-in)
    await page.getByRole('button', { name: 'Guíame' }).click();
    await expect.poll(async () => page.evaluate(() => (window as unknown as { __hri: { snapshot: () => { robot: { state: string } } } }).__hri.snapshot().robot.state), { timeout: 60_000 }).toBe('arrived');
    const [json] = await Promise.all([researcher.waitForEvent('download'), researcher.getByRole('button', { name: 'Exportar JSON' }).click()]);
    expect(json.suggestedFilename()).toMatch(/\.json$/);
    for (const id of ['export-csv-events', 'export-csv-poses', 'export-csv-attempts']) {
      const [csv] = await Promise.all([researcher.waitForEvent('download'), researcher.getByTestId(id).click()]);
      expect(csv.suggestedFilename()).toMatch(/\.csv$/);
    }
    expect(attempted, `requests to external hosts: ${attempted.join(', ')}`).toEqual([]);
  });
}
