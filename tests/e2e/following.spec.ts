// Block 7 (D-031) with the normal controls: the adaptive-following cycle follow → fall behind → wait → approach → resume,
// with captures from the passenger's and the researcher's views; and the collision condition. Fixed guiding stays the default.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

type Vec = { x: number; y: number };
type Snap = { t: number; attempt: { status: string; errors: number }; kiosk: string; robot: { state: string; position: Vec; heading: number; path: Vec[] }; passenger: { position: Vec; heading: number }; follow: { mode: string; separationMs: number; recoveryMs: number; recovered: boolean }; collision: { mode: string; blocked: boolean }; meta: { conditions: { following: string; collisions: string } } };
type Ev = { type: string; t_elapsed: number; data: Record<string, unknown> };
const snapshot = (p: Page) => p.evaluate(() => (window as unknown as { __hri: { snapshot: () => unknown } }).__hri.snapshot() as Snap);
const events = (p: Page) => p.evaluate(() => (window as unknown as { __hri: { exportSession: () => { events: unknown[] } } }).__hri.exportSession().events as Ev[]);
const ready = (p: Page) => p.waitForFunction(() => Boolean((window as unknown as { __hri?: unknown }).__hri), undefined, { timeout: 20_000 });
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const dist = (s: Snap) => Math.hypot(s.robot.position.x - s.passenger.position.x, s.robot.position.y - s.passenger.position.y);

/** Turn (A/D held until aligned, on simulated headings) towards a point. */
async function face(page: Page, target: Vec) {
  for (let i = 0; i < 80; i++) {
    const s = await snapshot(page), e = wrap(Math.atan2(target.y - s.passenger.position.y, target.x - s.passenger.position.x) - s.passenger.heading);
    if (Math.abs(e) < 0.05) return;
    const key = e > 0 ? 'KeyD' : 'KeyA';
    await page.keyboard.down(key);
    for (let j = 0; j < 100; j++) { const t = await snapshot(page); const r = wrap(Math.atan2(target.y - t.passenger.position.y, target.x - t.passenger.position.x) - t.passenger.heading); if (Math.abs(r) < 0.05 || Math.sign(r) !== Math.sign(e)) break; await page.waitForTimeout(10); }
    await page.keyboard.up(key);
  }
}
/** Walk towards the robot (W, steering with A/D) until `done` holds, never closer than `keep` metres (W released then);
 *  keys follow the simulated positions. */
async function walkToRobot(page: Page, done: (s: Snap) => boolean, maxMs = 30_000, keep = 0) {
  const t0 = Date.now();
  for (let s = await snapshot(page); !done(s) && Date.now() - t0 < maxMs; s = await snapshot(page)) {
    const e = wrap(Math.atan2(s.robot.position.y - s.passenger.position.y, s.robot.position.x - s.passenger.position.x) - s.passenger.heading);
    const keys = Math.abs(e) > 0.12 ? [e > 0 ? 'KeyD' : 'KeyA'] : [];
    if (Math.abs(e) < 0.5 && dist(s) > keep) keys.push('KeyW');
    for (const k of keys) await page.keyboard.down(k);
    await page.waitForTimeout(40);
    for (const k of keys) await page.keyboard.up(k);
  }
}

test('adaptive following, full cycle with the normal controls: follow → fall behind → wait → approach → «Reanudar» (captures)', async ({ page, context }) => {
  test.setTimeout(180_000);
  const researcher = await context.newPage(); await researcher.goto('/?view=researcher');
  await page.goto('/?following=adaptive'); await page.bringToFront(); await ready(page);
  await expect(researcher.getByTestId('conn')).toHaveText(/Conectado/, { timeout: 15_000 });
  await expect(researcher.getByTestId('conditions')).toHaveAttribute('data-following', 'adaptive');
  await expect(researcher.getByTestId('conditions')).toHaveAttribute('data-collisions', 'off');
  await page.getByRole('button', { name: 'Empezar' }).click();
  await page.getByRole('button', { name: 'Pedir ayuda' }).click();
  await page.getByRole('button', { name: 'Mostrador A' }).click();
  await page.getByRole('button', { name: 'Guíame' }).click();
  // 1 · follow: keep ~2 m behind the robot for a few metres
  const home = (await snapshot(page)).robot.position;
  await walkToRobot(page, (s) => Math.hypot(s.robot.position.x - home.x, s.robot.position.y - home.y) > 6 && dist(s) > 2 && dist(s) < 3.2, 30_000, 2.5);
  await page.screenshot({ path: 'docs/screenshots/c7-1-siguiendo.png' });
  // 2 · fall behind: the passenger stops; the robot goes on beyond 6 m
  await expect.poll(async () => dist(await snapshot(page)), { timeout: 30_000 }).toBeGreaterThan(5.5);
  await page.screenshot({ path: 'docs/screenshots/c7-2-quedandose-atras.png' });
  // 3 · wait: after 2 s beyond 6 m the robot stops and shows «Te espero aquí»; it does not come back
  await expect.poll(async () => (await snapshot(page)).robot.state, { timeout: 30_000 }).toBe('waiting_passenger');
  const waitAt = (await snapshot(page)).robot.position;
  await page.waitForTimeout(800);
  expect((await snapshot(page)).robot.position).toEqual(waitAt);
  await page.screenshot({ path: 'docs/screenshots/c7-3-esperando.png' });
  await expect(researcher.getByTestId('robot-state')).toContainText('waiting_passenger');
  await expect(researcher.getByTestId('follow-status')).toContainText('esperando');
  await researcher.screenshot({ path: 'docs/screenshots/c7-3r-investigador-esperando.png' });
  // 4 · approach to 3 m or less and stay 1 s: «Reanudar» becomes available (no automatic resume)
  await walkToRobot(page, (s) => dist(s) <= 2.4);
  await expect.poll(async () => (await snapshot(page)).follow.recovered, { timeout: 10_000 }).toBe(true);
  await page.waitForTimeout(800);
  expect((await snapshot(page)).robot.state).toBe('waiting_passenger');
  const kiosk = page.getByTestId('kiosk');
  await expect(kiosk).toHaveAttribute('data-screen', 'follow_wait');
  await expect(kiosk.getByTestId('follow-wait-text')).toContainText('Pulsa «Reanudar»');
  await face(page, (await snapshot(page)).robot.position);
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'docs/screenshots/c7-4-acercandose-reanudar.png' });
  // 5 · «Reanudar»: the robot guides again
  await kiosk.getByRole('button', { name: 'Reanudar' }).click();
  await expect.poll(async () => (await snapshot(page)).robot.state).toBe('guide');
  await page.waitForTimeout(1500);
  expect(Math.hypot((await snapshot(page)).robot.position.x - waitAt.x, (await snapshot(page)).robot.position.y - waitAt.y)).toBeGreaterThan(0.3);
  await page.screenshot({ path: 'docs/screenshots/c7-5-reanudado.png' });
  // the record: lost → recovered → resumed, in this order; the wait is no error and the attempt is still open
  const ev = (await events(page)).filter((e) => /^robot\.follow_|participant\.robot_resume_requested/.test(e.type));
  expect(ev.map((e) => e.type)).toEqual(['robot.follow_lost', 'robot.follow_recovered', 'participant.robot_resume_requested', 'robot.follow_resumed']);
  expect(ev[0]!.data).toMatchObject({ thresholdM: 6, sustainedMs: 2000 });
  expect(ev[1]!.data).toMatchObject({ thresholdM: 3, sustainedMs: 1000 });
  expect((await snapshot(page)).attempt).toMatchObject({ status: 'open', errors: 0 });
});

test('collisions on: walking into the robot with the normal controls stops at its footprint, and the passenger can back away', async ({ page }) => {
  await page.goto('/?collisions=on'); await ready(page);
  await page.getByRole('button', { name: 'Empezar' }).click();
  const s0 = await snapshot(page);
  expect(s0.meta.conditions).toEqual({ following: 'fixed', collisions: 'on', control: 'scripted', channel: 'screen', graphics: 'legacy' });
  await face(page, s0.robot.position);
  await page.keyboard.down('KeyW'); await page.waitForTimeout(3500); await page.keyboard.up('KeyW'); // 2.5 m to the robot: would walk through it
  const s1 = await snapshot(page);
  expect(dist(s1)).toBeGreaterThanOrEqual(0.275 + 0.25 - 1e-6); // footprints never overlap
  expect(dist(s1)).toBeLessThan(0.9); // it did walk up to the robot
  await page.screenshot({ path: 'docs/screenshots/c7-6-colision-frente-al-robot.png' });
  await page.keyboard.down('KeyS'); await page.waitForTimeout(800); await page.keyboard.up('KeyS');
  expect(dist(await snapshot(page))).toBeGreaterThan(dist(s1)); // stepping back is always possible
});

test('fixed guiding is the default: no following condition, no wait when the passenger stays behind', async ({ page }) => {
  await page.goto('/?speed=8'); await ready(page);
  const s0 = await snapshot(page);
  expect(s0.meta.conditions).toEqual({ following: 'fixed', collisions: 'off', control: 'scripted', channel: 'screen', graphics: 'legacy' });
  await page.getByRole('button', { name: 'Empezar' }).click();
  await page.getByRole('button', { name: 'Pedir ayuda' }).click();
  await page.getByRole('button', { name: 'Mostrador A' }).click();
  await page.getByRole('button', { name: 'Guíame' }).click();
  await expect.poll(async () => (await snapshot(page)).robot.state, { timeout: 60_000 }).toBe('arrived');
  expect((await events(page)).filter((e) => /follow_|blocked/.test(e.type))).toEqual([]);
  expect((await snapshot(page)).attempt.status).toBe('open');
});

// Review of 4b041ce: integrated run in the check-in scenario with BOTH conditions on, normal controls at ×1. The passenger
// falls behind (wait), approaches (recovered), steps back beyond 3 m (recovery revoked: «Reanudar» disappears), approaches
// again, resumes, follows to the queue of block A and succeeds. The JSON downloaded from the researcher carries the conditions.
test('check-in + adaptive following + collisions: wait, revoked recovery, resume, success; conditions in the downloaded JSON', async ({ page, context }) => {
  test.setTimeout(240_000);
  const researcher = await context.newPage(); await researcher.goto('/?view=researcher');
  await page.goto('/?scenario=facturacion&following=adaptive&collisions=on'); await page.bringToFront(); await ready(page);
  await expect(researcher.getByTestId('conn')).toHaveText(/Conectado/, { timeout: 15_000 });
  await page.getByRole('button', { name: 'Empezar' }).click();
  await page.getByRole('button', { name: 'Pedir ayuda' }).click();
  await page.getByRole('button', { name: 'ZM 2041 · Londres', exact: true }).click();
  await page.getByRole('button', { name: 'Guíame' }).click();
  await expect.poll(async () => (await snapshot(page)).robot.state, { timeout: 40_000 }).toBe('waiting_passenger');
  const kiosk = page.getByTestId('kiosk');
  await walkToRobot(page, (s) => dist(s) <= 2.4, 30_000);
  await expect.poll(async () => (await snapshot(page)).follow.recovered, { timeout: 10_000 }).toBe(true);
  await expect(kiosk.getByRole('button', { name: 'Reanudar' })).toBeVisible();
  // step back (S) beyond 3 m: recovery revoked, «Reanudar» no longer offered
  await face(page, (await snapshot(page)).robot.position);
  await page.keyboard.down('KeyS');
  for (let i = 0; i < 200 && dist(await snapshot(page)) <= 3.1; i++) await page.waitForTimeout(15);
  await page.keyboard.up('KeyS');
  await expect.poll(async () => (await snapshot(page)).follow.recovered, { timeout: 5_000 }).toBe(false);
  await expect(kiosk.getByRole('button', { name: 'Reanudar' })).toHaveCount(0);
  await walkToRobot(page, (s) => dist(s) <= 2.4, 30_000);
  await expect.poll(async () => (await snapshot(page)).follow.recovered, { timeout: 10_000 }).toBe(true);
  await kiosk.getByRole('button', { name: 'Reanudar' }).click();
  await expect.poll(async () => (await snapshot(page)).robot.state).toBe('guide');
  // follow (keeping ≥ 2.2 m) until the robot waits at the queue, then stand in the queue zone of block A for 3 s
  await walkToRobot(page, (s) => s.robot.state === 'arrived', 90_000, 2.2);
  const queue = { x: 45, y: 16 }; // WZ-CK-A centre (floorplan v2)
  for (let i = 0; i < 400 && (await snapshot(page)).attempt.status !== 'closed'; i++) {
    const s = await snapshot(page), e = wrap(Math.atan2(queue.y - s.passenger.position.y, queue.x - s.passenger.position.x) - s.passenger.heading);
    const near = Math.hypot(queue.x - s.passenger.position.x, queue.y - s.passenger.position.y) < 0.4;
    const keys = near ? [] : Math.abs(e) > 0.12 ? [e > 0 ? 'KeyD' : 'KeyA'] : [];
    if (!near && Math.abs(e) < 0.5) keys.push('KeyW');
    for (const k of keys) await page.keyboard.down(k);
    await page.waitForTimeout(near ? 100 : 40);
    for (const k of keys) await page.keyboard.up(k);
  }
  const end = await snapshot(page);
  expect(end.attempt).toMatchObject({ status: 'closed', errors: 0 });
  const [download] = await Promise.all([researcher.waitForEvent('download'), researcher.getByRole('button', { name: 'Exportar JSON' }).click()]);
  const session = JSON.parse(readFileSync((await download.path())!, 'utf8')) as { meta: { conditions: unknown; config: { checkinId: string | null } }; events: Ev[]; exportedAt: { t_elapsed: number } };
  expect(session.meta.conditions).toEqual({ following: 'adaptive', collisions: 'on', control: 'scripted', channel: 'screen', graphics: 'legacy' });
  expect(session.meta.config.checkinId).toBe('t4-p2-checkin-config');
  expect(session.exportedAt.t_elapsed).toBeGreaterThan(0);
  const types = session.events.map((e) => e.type);
  for (const t of ['robot.follow_lost', 'robot.follow_recovered', 'robot.follow_recovery_revoked', 'robot.follow_resumed', 'system.attempt_closed']) expect(types).toContain(t);
  expect(session.events.find((e) => e.type === 'system.attempt_closed')!.data).toMatchObject({ outcome: 'success_independent', errors: 0 });
});
