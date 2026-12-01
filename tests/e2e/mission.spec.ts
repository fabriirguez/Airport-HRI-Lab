// Block 2 acceptance: passenger mission in 3D, decisive test (M-12), observe camera (M-8), researcher view.
// ?speed=N accelerates the simulation for tests only; it is recorded in the session (simSpeed) and forces sessionType=demo.
import { test, expect, type Page } from '@playwright/test';

type Snap = { attempt: { status: string; outcome: string | null }; robot: { state: string; position: { x: number; y: number } }; passenger: { position: { x: number; y: number }; inZoneOf: string | null }; kiosk: string; meta: { simSpeed: number; sessionType: string } };
const snapshot = (page: Page) => page.evaluate(() => (window as unknown as { __hri: { snapshot: () => unknown } }).__hri.snapshot() as Snap);

async function startGuideToA(page: Page, shot?: string) {
  await page.getByRole('button', { name: 'Empezar' }).click();
  await page.getByRole('button', { name: 'Elegir mostrador' }).click();
  await expect(page.getByRole('button', { name: 'Mostrador B' })).toBeVisible();
  if (shot) { await page.waitForTimeout(500); await page.screenshot({ path: shot }); }
  await page.getByRole('button', { name: 'Mostrador A' }).click();
  await page.getByRole('button', { name: 'Guíame' }).click();
  await expect(page.getByTestId('kiosk')).toHaveAttribute('data-screen', 'guiding');
}

test('decisive test: the robot arrives alone at CK-A and the attempt stays open (M-12)', async ({ page }) => {
  await page.goto('/?speed=8');
  await expect(page.getByRole('dialog', { name: 'Tarea' })).toContainText('Llega al Mostrador A');
  await startGuideToA(page, 'docs/screenshots/b2-passenger-kiosk-choose.png');
  const start = (await snapshot(page)).passenger.position;
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'docs/screenshots/b2-passenger-guiding.png' });
  await expect.poll(async () => (await snapshot(page)).robot.state, { timeout: 60_000 }).toBe('arrived');
  const s = await snapshot(page);
  expect(s.attempt.status).toBe('open');
  expect(s.attempt.outcome).toBeNull();
  expect(s.passenger.position).toEqual(start);
  expect(s.passenger.inZoneOf).toBeNull();
  expect(s.meta).toMatchObject({ simSpeed: 8, sessionType: 'demo' });
  await expect(page.getByTestId('kiosk')).toHaveAttribute('data-screen', 'arrived');
  await expect(page.getByText('Tarea finalizada')).toHaveCount(0);
  const exported = await page.evaluate(() => (window as unknown as { __hri: { exportSession: () => { events: Array<{ type: string }> } } }).__hri.exportSession());
  const types = exported.events.map((e) => e.type);
  expect(types).toContain('robot.arrived');
  expect(types).not.toContain('system.attempt_closed');
});

test('observing the robot does not move the passenger, and keyboard movement does (M-8)', async ({ page }) => {
  await page.goto('/?speed=4');
  await startGuideToA(page);
  const before = (await snapshot(page)).passenger.position;
  await page.getByTestId('camera-toggle').click();
  await expect(page.getByText('Observando al robot')).toBeVisible();
  await page.keyboard.down('KeyW'); await page.waitForTimeout(800); await page.keyboard.up('KeyW');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'docs/screenshots/b2-observe-robot.png' });
  expect((await snapshot(page)).passenger.position).toEqual(before);
  await page.keyboard.press('KeyV');
  await page.keyboard.down('KeyW'); await page.waitForTimeout(500); await page.keyboard.up('KeyW');
  const after = (await snapshot(page)).passenger.position;
  expect(Math.hypot(after.x - before.x, after.y - before.y)).toBeGreaterThan(0.5);
});

test('researcher view shows robot and passenger separately and the open attempt after robot arrival', async ({ page, context }) => {
  await page.goto('/?speed=8');
  const researcher = await context.newPage();
  await researcher.goto('/?view=researcher');
  await expect(researcher.getByTestId('conn')).toHaveText(/Conectado/, { timeout: 15_000 });
  await startGuideToA(page);
  await expect.poll(async () => (await snapshot(page)).robot.state, { timeout: 60_000 }).toBe('arrived');
  await expect(researcher.getByTestId('robot-arrived-open')).toBeVisible();
  await expect(researcher.getByTestId('attempt-state')).toHaveAttribute('data-status', 'open');
  await expect(researcher.getByTestId('robot-state')).toContainText('arrived');
  await expect(researcher.getByTestId('passenger-pos')).toContainText('(21.0, 55.0)');
  await expect(researcher.getByTestId('events')).toContainText('robot.arrived');
  await researcher.waitForTimeout(800);
  await researcher.screenshot({ path: 'docs/screenshots/b2-researcher-robot-arrived.png' });
  await page.screenshot({ path: 'docs/screenshots/b2-passenger-robot-arrived.png' });
  // moderator abandon closes the attempt; passenger sees a neutral end card
  await researcher.getByRole('button', { name: 'Marcar abandono' }).click();
  await expect(researcher.getByTestId('attempt-state')).toHaveAttribute('data-outcome', 'abandoned');
  await expect(page.getByText('Tarea finalizada')).toBeVisible();
});

test('the kiosk is unusable from far away', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Empezar' }).click();
  await page.keyboard.down('KeyS'); await page.waitForTimeout(2500); await page.keyboard.up('KeyS'); // walk back towards the facade
  await page.keyboard.down('KeyA'); await page.waitForTimeout(1000); await page.keyboard.up('KeyA');
  await page.keyboard.down('KeyW'); await page.waitForTimeout(3000); await page.keyboard.up('KeyW');
  await expect(page.getByTestId('kiosk-out-of-range')).toBeVisible();
});
