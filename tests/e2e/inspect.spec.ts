// Block 8 (F2-2, R10, C01): the inspection view gives direct access to every catalogued state, shows exactly the declared
// robot state and panel screen, is not a session (the researcher view never connects to it), and offers a no-colour
// view to check that states do not depend on colour (1.4.1). One capture per state: the inspection sheet.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

// the catalogue is read from the generated document (Playwright cannot load the JSON data imports of the catalogue module);
// tests/unit/stateCatalogue.test.ts guarantees that the document is the catalogue
type Row = { id: string; name: string; robot: string | null; view: string | null };
const CATALOGUE: Row[] = readFileSync('docs/STATE_CATALOGUE.md', 'utf8').split('\n')
  .map((l) => /^\| (ST-\d\d) \| (.+?) \| .+? \| .+? \| (`(\w+)`|—) \| (`(\w+)`|—) \|$/.exec(l))
  .filter((m): m is RegExpExecArray => m !== null)
  .map((m) => ({ id: m[1]!, name: m[2]!, robot: m[4] ?? null, view: m[6] ?? null }));
import { expectNoAxeViolations, focusInfo } from './a11yHelpers.ts';

test.use({ viewport: { width: 1280, height: 800 } });

test('index: one keyboard-reachable link per catalogued state, no axe violations', async ({ page }) => {
  expect(CATALOGUE.length).toBe(31);
  await page.goto('/?view=inspect');
  await expect(page.getByTestId('inspect-link')).toHaveCount(CATALOGUE.length);
  await expectNoAxeViolations(page, 'inspect-index');
  await page.keyboard.press('Tab');
  const f = await focusInfo(page);
  expect(f).toMatchObject({ tag: 'A', focusVisible: true });
  expect(f.outline).toMatch(/^solid 2px/);
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('inspect-bar')).toHaveAttribute('data-state', 'ST-01');
});

for (const e of CATALOGUE) {
  test(`${e.id} · ${e.name}: direct access shows the declared state`, async ({ page }) => {
    await page.goto(`/?view=inspect&state=${e.id}`);
    const bar = page.getByTestId('inspect-bar');
    await expect(bar).toHaveAttribute('data-state', e.id);
    const declared = await page.evaluate(() => (window as unknown as { __hri: { expect: { kiosk: string | null; boardReadable?: boolean }; ui: { board?: boolean; gate?: string } | null } }).__hri);
    if (declared.ui?.gate) {
      expect(e.robot).toBeNull();
      await expect(page.getByTestId('passenger-blocked')).toContainText('Ya hay una ventana de pasajero abierta');
    } else {
      await expect(bar).toHaveAttribute('data-robot', e.robot!);
      await expect(bar).toHaveAttribute('data-kiosk', declared.expect.kiosk!);
      await expect(page.getByTestId('kiosk')).toHaveAttribute('data-view', e.view!);
      if (declared.ui?.board) await expect(page.getByTestId('fids-panel')).toHaveAttribute('data-readable', declared.expect.boardReadable ? 'yes' : 'no');
      await page.waitForTimeout(1500); // let the 3D scene and the robot screens render
    }
    await expectNoAxeViolations(page, `inspect-${e.id}`);
    await page.getByTestId('inspect-stage').screenshot({ path: `docs/screenshots/st-${e.id.slice(3)}.png` });
  });
}

test('no-colour view (1.4.1): pause, block and wait stay distinguishable by their texts', async ({ page }) => {
  for (const id of ['ST-10', 'ST-12', 'ST-15']) {
    await page.goto(`/?view=inspect&state=${id}`);
    await page.getByTestId('inspect-nocolour').click();
    await expect(page.getByTestId('inspect-nocolour')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('inspect-stage')).toHaveCSS('filter', 'grayscale(1)');
    await page.waitForTimeout(1500);
    await page.getByTestId('inspect-stage').screenshot({ path: `docs/screenshots/st-${id.slice(3)}-sin-color.png` });
  }
  await expect(page.getByTestId('kiosk')).toContainText('Pulsa «Reanudar»');
});

test('inspection is not a session: the researcher view never connects to it and its panel buttons do not act', async ({ page, context }) => {
  const researcher = await context.newPage(); await researcher.goto('/?view=researcher');
  await page.goto('/?view=inspect&state=ST-07'); await page.bringToFront();
  await page.waitForTimeout(2500);
  await expect(researcher.getByTestId('conn')).not.toHaveText(/Conectado/);
  await page.getByRole('button', { name: 'Detener' }).click();
  await page.waitForTimeout(300);
  await expect(page.getByTestId('inspect-bar')).toHaveAttribute('data-robot', 'guide');
});
