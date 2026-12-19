// Block 8 (F2-8, C02, C03): complete keyboard routes of the passenger view — Tab to reach a control, Enter or Space to press
// it, W/A/S/D to walk — with the focus indicator, focus order and an axe-core scan at each screen. A/B and check-in;
// selection, change, confirmation, stop, resume, the adaptive wait and its recovery, and success. The exported JSON is
// checked for the conditions and the build commit. This is a scoped review, not a WCAG conformance claim.
import { test, expect, type Page } from '@playwright/test';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { snapshot, ready, dist, walkTowards, robotPos, zoneOf, focusInfo, expectFocusShown, tabTo, expectNoAxeViolations } from './a11yHelpers.ts';

const HEAD = execSync('git rev-parse HEAD').toString().trim();
const panelHasFocus = (p: Page) => p.evaluate(() => document.activeElement?.getAttribute('data-testid') === 'kiosk');

/** «Empezar» has the initial focus on the task card; Enter starts; the focus then rests on the robot panel. */
async function startByKeyboard(page: Page, label: string) {
  await expectFocusShown(page, 'Empezar');
  await expectNoAxeViolations(page, `${label}-task-card`);
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await snapshot(page)).attempt.status).toBe('open');
}
/** Follow the robot (≥ 2.2 m) until it waits at the destination, then 3 s in the target zone → success. */
async function followAndSucceed(page: Page, target: string) {
  await walkTowards(page, robotPos, (s) => s.robot.state === 'arrived', 120_000, 2.2);
  await walkTowards(page, (s) => zoneOf(s, target), (s) => s.passenger.inZoneOf === target, 30_000, 0.3);
  await expect.poll(async () => (await snapshot(page)).attempt.status, { timeout: 10_000 }).toBe('closed');
}

test('A/B, fixed guiding (default): the whole task by keyboard — choose, change, confirm, stop, resume, success', async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto('/'); await ready(page);
  await startByKeyboard(page, 'ab');
  expect(await panelHasFocus(page)).toBe(true); // the focus rests on the panel, no option highlighted
  // welcome → Tab reaches «Pedir ayuda»; Space presses it
  const order = await tabTo(page, 'Pedir ayuda');
  expect(order).toEqual(['Pedir ayuda']); // from the panel, the first Tab lands on its first button
  await expectNoAxeViolations(page, 'ab-welcome');
  await page.keyboard.press('Space');
  await expect.poll(async () => (await snapshot(page)).kiosk).toBe('choose');
  expect(await panelHasFocus(page)).toBe(true);
  expect((await focusInfo(page)).outline).toMatch(/^none/); // the panel shows no ring: nothing highlighted before the participant moves the focus
  // choose B, then «Cambiar» back to the list and choose A (selection + change + confirmation)
  await tabTo(page, 'Mostrador A'); await tabTo(page, 'Mostrador B');
  await expectNoAxeViolations(page, 'ab-choose');
  await page.screenshot({ path: 'docs/screenshots/b8-teclado-elegir.png' });
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await snapshot(page)).kiosk).toBe('confirm');
  await tabTo(page, 'Guíame'); await tabTo(page, 'Cambiar');
  await expectNoAxeViolations(page, 'ab-confirm');
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await snapshot(page)).kiosk).toBe('choose');
  await tabTo(page, 'Mostrador A'); await page.keyboard.press('Enter');
  await expect.poll(async () => (await snapshot(page)).kiosk).toBe('confirm');
  await tabTo(page, 'Guíame'); await page.keyboard.press('Enter');
  await expect.poll(async () => (await snapshot(page)).robot.state).toBe('guide');
  // stop and resume
  await tabTo(page, 'Detener');
  await expectNoAxeViolations(page, 'ab-guiding');
  await page.screenshot({ path: 'docs/screenshots/b8-teclado-detener.png' });
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await snapshot(page)).robot.state).toBe('paused');
  await tabTo(page, 'Reanudar');
  await expectNoAxeViolations(page, 'ab-paused');
  await page.keyboard.press('Space');
  await expect.poll(async () => (await snapshot(page)).robot.state).toBe('guide');
  // the camera and help controls are reachable too, and Tab never gets stuck (2.1.2): it leaves the panel and comes back
  const cycle: string[] = [];
  for (let i = 0; i < 8; i++) { await page.keyboard.press('Tab'); cycle.push((await focusInfo(page)).name || 'BODY'); }
  expect(cycle).toContain('Observar al robot (V)');
  expect(cycle.filter((n) => n === 'Detener').length).toBeGreaterThanOrEqual(1);
  await followAndSucceed(page, 'CK-A');
  const end = await snapshot(page);
  expect(end.attempt).toMatchObject({ status: 'closed', outcome: 'success_independent', errors: 0 });
  await expectNoAxeViolations(page, 'ab-success');
  const s = await page.evaluate(() => (window as unknown as { __hri: { exportSession: () => { meta: { conditions: unknown; build: { commit: string } } } } }).__hri.exportSession());
  expect(s.meta.conditions).toEqual({ following: 'fixed', collisions: 'off', control: 'scripted', channel: 'screen', graphics: 'legacy' });
  expect(s.meta.build.commit).toBe(HEAD);
  console.log(`[keyboard A/B] build ${s.meta.build.commit} conditions ${JSON.stringify(s.meta.conditions)}`);
});

test('A/B, adaptive following: the wait and its recovery by keyboard («Reanudar» only after recovering)', async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('/?following=adaptive'); await ready(page);
  await startByKeyboard(page, 'ab-adaptive');
  await tabTo(page, 'Pedir ayuda'); await page.keyboard.press('Enter');
  await tabTo(page, 'Mostrador A'); await page.keyboard.press('Enter');
  await tabTo(page, 'Guíame'); await page.keyboard.press('Enter');
  // the passenger stays: > 6 m for 2 s → the robot waits; out of reach the panel has no buttons
  await expect.poll(async () => (await snapshot(page)).robot.state, { timeout: 40_000 }).toBe('waiting_passenger');
  await walkTowards(page, robotPos, (s) => s.canUseKiosk && dist(s) > 3.2, 30_000);
  await expect(page.getByTestId('kiosk')).toHaveAttribute('data-view', 'follow_wait');
  await expect(page.getByTestId('kiosk').getByRole('button', { name: 'Reanudar' })).toHaveCount(0);
  await tabTo(page, 'Cambiar destino'); // the only button before recovering
  await expectNoAxeViolations(page, 'ab-follow-wait');
  await walkTowards(page, robotPos, (s) => dist(s) <= 2.4, 30_000);
  await expect.poll(async () => (await snapshot(page)).follow.recovered, { timeout: 10_000 }).toBe(true);
  await expect(page.getByTestId('kiosk').getByRole('button', { name: 'Reanudar' })).toBeVisible(); // the panel redraws every 100 ms
  await tabTo(page, 'Reanudar');
  await expectNoAxeViolations(page, 'ab-follow-recovered');
  await page.screenshot({ path: 'docs/screenshots/b8-teclado-reanudar-espera.png' });
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await snapshot(page)).robot.state).toBe('guide');
  await followAndSucceed(page, 'CK-A');
  expect((await snapshot(page)).attempt).toMatchObject({ status: 'closed', outcome: 'success_independent', errors: 0 });
});

test('check-in, adaptive following + collisions: board (F, Esc, button), flight choice, stop/resume, wait/recovery, success; JSON exported by keyboard', async ({ page, context }) => {
  test.setTimeout(300_000);
  const researcher = await context.newPage(); await researcher.goto('/?view=researcher');
  await page.goto('/?scenario=facturacion&following=adaptive&collisions=on'); await page.bringToFront(); await ready(page);
  await expect(researcher.getByTestId('conn')).toHaveText(/Conectado/, { timeout: 15_000 });
  await startByKeyboard(page, 'checkin');
  // the check-in board: F opens it, Esc closes it; the toggle button works with Enter too
  await page.keyboard.press('KeyF');
  await expect(page.getByTestId('fids-panel')).toHaveAttribute('data-readable', 'yes');
  await expectNoAxeViolations(page, 'checkin-board');
  await page.screenshot({ path: 'docs/screenshots/b8-teclado-panel-facturacion.png' });
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('fids-panel')).toHaveCount(0);
  await tabTo(page, 'Panel de facturación (F)'); await page.keyboard.press('Enter');
  await expect(page.getByTestId('fids-panel')).toBeVisible();
  await tabTo(page, 'Cerrar panel (F)'); await page.keyboard.press('Enter');
  await expect(page.getByTestId('fids-panel')).toHaveCount(0);
  // flight: choose, confirm (the screen adds the block of counters), guide
  await tabTo(page, 'Pedir ayuda'); await page.keyboard.press('Enter');
  await tabTo(page, 'ZM 2041 · Londres');
  await expectNoAxeViolations(page, 'checkin-choose');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('kiosk-place')).toBeVisible();
  await tabTo(page, 'Guíame');
  await expectNoAxeViolations(page, 'checkin-confirm');
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await snapshot(page)).robot.state).toBe('guide');
  await tabTo(page, 'Detener'); await page.keyboard.press('Enter');
  await expect.poll(async () => (await snapshot(page)).robot.state).toBe('paused');
  await tabTo(page, 'Reanudar'); await page.keyboard.press('Enter');
  await expect.poll(async () => (await snapshot(page)).robot.state).toBe('guide');
  // wait and recovery
  await expect.poll(async () => (await snapshot(page)).robot.state, { timeout: 40_000 }).toBe('waiting_passenger');
  await walkTowards(page, robotPos, (s) => dist(s) <= 2.4, 40_000);
  await expect.poll(async () => (await snapshot(page)).follow.recovered, { timeout: 10_000 }).toBe(true);
  await expect(page.getByTestId('kiosk').getByRole('button', { name: 'Reanudar' })).toBeVisible(); // the panel redraws every 100 ms
  await tabTo(page, 'Reanudar');
  await expectNoAxeViolations(page, 'checkin-follow-recovered');
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await snapshot(page)).robot.state).toBe('guide');
  await followAndSucceed(page, 'ZM2041');
  expect((await snapshot(page)).attempt).toMatchObject({ status: 'closed', outcome: 'success_independent', errors: 0 });
  // researcher view by keyboard: Tab to «Exportar JSON», Enter → download
  await researcher.bringToFront();
  await researcher.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await tabTo(researcher, 'Exportar JSON', 30);
  await expectNoAxeViolations(researcher, 'researcher-connected');
  const [download] = await Promise.all([researcher.waitForEvent('download'), researcher.keyboard.press('Enter')]);
  const session = JSON.parse(readFileSync((await download.path())!, 'utf8')) as { meta: { conditions: unknown; build: { commit: string; treeClean: boolean | null }; config: { checkinId: string | null } }; events: Array<{ type: string; data: Record<string, unknown> }> };
  expect(session.meta.conditions).toEqual({ following: 'adaptive', collisions: 'on', control: 'scripted', channel: 'screen', graphics: 'legacy' });
  expect(session.meta.config.checkinId).toBe('t4-p2-checkin-config');
  expect(session.meta.build.commit).toBe(HEAD);
  expect(session.events.find((e) => e.type === 'system.attempt_closed')!.data).toMatchObject({ outcome: 'success_independent', errors: 0 });
  for (const t of ['robot.follow_lost', 'robot.follow_recovered', 'robot.follow_resumed', 'participant.board_consulted']) expect(session.events.map((e) => e.type)).toContain(t);
  console.log(`[keyboard check-in] build ${session.meta.build.commit} (tree clean: ${session.meta.build.treeClean}) conditions ${JSON.stringify(session.meta.conditions)}`);
});

// Review of 9266fc0: the task card is a modal dialog — Tab and Shift+Tab stay inside it, and the content behind it (controls,
// robot panel, check-in board) is inert: neither the keyboard focus nor the single-key shortcuts reach it.
for (const scenario of ['ab', 'facturacion'] as const) {
  test(`task card (${scenario}): Tab and Shift+Tab stay in the dialog; what is behind it is inert until «Empezar»`, async ({ page }) => {
    await page.goto(`/?scenario=${scenario}`); await ready(page);
    const dialog = page.getByTestId('task-dialog');
    await expect(dialog).toHaveAttribute('aria-modal', 'true');
    await expectFocusShown(page, 'Empezar');
    for (const key of ['Tab', 'Tab', 'Shift+Tab', 'Shift+Tab', 'Tab']) {
      await page.keyboard.press(key);
      const f = await focusInfo(page);
      expect(f.name, `${key} → ${JSON.stringify(f)}`).toBe('Empezar');
    }
    await expect(page.locator('.controls-help')).toHaveAttribute('inert', '');
    await expect(page.getByTestId('kiosk')).toHaveAttribute('inert', '');
    // nothing behind reacts: no camera change, no board, no movement
    const before = await snapshot(page);
    for (const k of ['KeyV', 'KeyF']) await page.keyboard.press(k);
    await page.keyboard.down('KeyW'); await page.waitForTimeout(500); await page.keyboard.up('KeyW');
    await page.keyboard.down('ArrowUp'); await page.waitForTimeout(300); await page.keyboard.up('ArrowUp');
    const after = await snapshot(page);
    expect(after.passenger.position).toEqual(before.passenger.position);
    await expect(page.getByTestId('camera-toggle')).toHaveText(/Observar al robot/);
    await expect(page.getByTestId('fids-panel')).toHaveCount(0);
    const evs = await page.evaluate(() => (window as unknown as { __hri: { exportSession: () => { events: Array<{ type: string }> } } }).__hri.exportSession().events.map((e) => e.type));
    expect(evs).not.toContain('participant.camera_changed');
    expect(evs).not.toContain('participant.board_consulted');
    // after «Empezar» the rest is active again
    await page.keyboard.press('Enter');
    await expect(page.locator('.controls-help')).not.toHaveAttribute('inert', '');
    await tabTo(page, 'Pedir ayuda');
  });
}
