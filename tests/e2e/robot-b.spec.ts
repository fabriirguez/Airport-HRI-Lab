// Integration of robot B «Compañero» (D-024/D-025): review captures from the passenger's perspective and the
// robot-arrives-alone case. Captures are written to docs/screenshots/b4-*.png.
import { test, expect, type Page } from '@playwright/test';

type Vec = { x: number; y: number };
type Snap = { t: number; attempt: { status: string; outcome: string | null; errors: number }; robot: { state: string; position: Vec; heading: number; path: Vec[] }; passenger: { position: Vec; heading: number; inZoneOf: string | null } };
const snapshot = (p: Page) => p.evaluate(() => (window as unknown as { __hri: { snapshot: () => unknown } }).__hri.snapshot() as Snap);
const ready = (p: Page) => p.waitForFunction(() => Boolean((window as unknown as { __hri?: unknown }).__hri), undefined, { timeout: 15_000 });
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

async function askFor(page: Page, label: 'Mostrador A' | 'Mostrador B') {
  await page.getByRole('button', { name: 'Pedir ayuda' }).click();
  await page.getByRole('button', { name: label }).click();
  await page.getByRole('button', { name: 'Guíame' }).click();
}
/** Normal keyboard controls: turn the passenger until it faces `target`. */
async function face(page: Page, target: Vec) {
  for (let i = 0; i < 80; i++) {
    const s = await snapshot(page), P = s.passenger.position;
    const e = wrap(Math.atan2(target.y - P.y, target.x - P.x) - s.passenger.heading);
    if (Math.abs(e) < 0.06) return;
    const key = e > 0 ? 'KeyD' : 'KeyA';
    await page.keyboard.down(key); await page.waitForTimeout(Math.min(120, Math.max(25, Math.abs(e) * 400))); await page.keyboard.up(key);
  }
}
/** Follows the robot with W + A/D (same strategy as the full-route E2E). `onTick` may stop the walk by returning true. */
async function follow(page: Page, finalTarget: Vec, onTick?: (s: Snap) => Promise<boolean>) {
  let k = 1, path: Vec[] = [];
  for (let i = 0; i < 1500; i++) {
    const s = await snapshot(page);
    if (s.attempt.status === 'closed') return s;
    if (await onTick?.(s)) return s;
    if (s.robot.path.length > 1) path = s.robot.path;
    const P = s.passenger.position, R = s.robot.position, arrived = s.robot.state === 'arrived';
    while (k < path.length && Math.hypot(path[k]!.x - P.x, path[k]!.y - P.y) < 0.8) k++;
    const t = k < path.length ? path[k]! : finalTarget;
    const e = wrap(Math.atan2(t.y - P.y, t.x - P.x) - s.passenger.heading);
    const keys: string[] = [];
    if (Math.abs(e) > 0.12) keys.push(e > 0 ? 'KeyD' : 'KeyA');
    if (!(!arrived && Math.hypot(R.x - P.x, R.y - P.y) < 1.8) && !(Math.hypot(finalTarget.x - P.x, finalTarget.y - P.y) < 0.4 && k >= path.length) && Math.abs(e) < 0.5) keys.push('KeyW');
    for (const key of keys) await page.keyboard.down(key);
    await page.waitForTimeout(110);
    for (const key of keys) await page.keyboard.up(key);
  }
  throw new Error('route not finished');
}

test('capture 1 · first contact: robot B in front of START-1 with the front «Pedir ayuda» button', async ({ page }) => {
  await page.goto('/'); await ready(page);
  await page.getByRole('button', { name: 'Empezar' }).click();
  await expect(page.getByTestId('kiosk')).toContainText('Pedir ayuda');
  await page.waitForTimeout(800);
  await page.screenshot({ path: 'docs/screenshots/b4-1-primer-contacto.png' });
});

/** One sample of the turn capture: simulation time, robot state, heading, and the passenger relative to the robot. */
type TurnSample = { t: number; state: string; heading: number; offAxis: number; gap: number };
/**
 * Capture criterion of «capture 2» (review of bd24dcd). The robot must be turning NOW: its heading changes between this
 * sample and the previous sample with a DIFFERENT simulation time (consecutive samples can share t when no frame ran in
 * between). The accumulated turn since the passenger stopped must also exceed 6°, the robot must still be guiding, and the
 * passenger must stand behind the robot (< 90°), clearly off its axis (> 20°) and within 6 m.
 * A robot that has finished turning (same heading at two different times) is rejected whatever the accumulated turn.
 */
export function turnCaptureOk(prevDistinct: TurnSample | null, cur: TurnSample, startHeading: number): boolean {
  if (cur.state !== 'guide' || !prevDistinct || prevDistinct.t === cur.t) return false;
  const turningNow = Math.abs(wrap(cur.heading - prevDistinct.heading)) > 0.005;
  const turned = Math.abs(wrap(cur.heading - startHeading)) > 0.1;
  return turningNow && turned && cur.offAxis > 0.35 && cur.offAxis < 1.5 && cur.gap < 6;
}

test('turn criterion: accepts a robot turning now; rejects one that finished turning, a repeated sample and an aligned passenger', () => {
  const base: TurnSample = { t: 41_000, state: 'guide', heading: -0.18, offAxis: 0.6, gap: 3.6 };
  const turning = { ...base, t: 41_050, heading: -0.26 };
  expect(turnCaptureOk({ ...base, heading: -0.21 }, turning, -0.18 + 0.0)).toBe(false); // accumulated 4.6° only
  expect(turnCaptureOk({ ...base, t: 41_000, heading: -0.25 }, { ...turning, heading: -0.33 }, -0.18)).toBe(true); // turning now, 8.6° so far
  // finished turning: 41° accumulated but the same heading at two different simulation times
  expect(turnCaptureOk({ ...base, t: 41_400, heading: -0.89 }, { ...base, t: 41_450, heading: -0.89 }, -0.18)).toBe(false);
  // two samples with the same simulation time say nothing about turning
  expect(turnCaptureOk({ ...base, t: 41_450, heading: -0.80 }, { ...base, t: 41_450, heading: -0.89 }, -0.18)).toBe(false);
  // passenger aligned behind the robot (off axis < 20°), or no longer guiding
  expect(turnCaptureOk({ ...base, heading: -0.25 }, { ...turning, heading: -0.33, offAxis: 0.2 }, -0.18)).toBe(false);
  expect(turnCaptureOk({ ...base, heading: -0.25 }, { ...turning, heading: -0.33, state: 'arrived' }, -0.18)).toBe(false);
});

test('capture 2 · following diagonally while the robot turns (final approach of the route to B)', async ({ page }) => {
  // What it must show: the passenger following behind the robot and OFF its axis (diagonal) while the robot turns, with the
  // rear signage («Sígueme · B») in view. Both approved routes are straight after the first step (D-022), so the only turn
  // with the passenger behind is the final approach to the stop of B, a LEFT turn of ~41° lasting ~0.2 s.
  // Why it was intermittent (31/32 on 2026-12-08): (a) the follower sampled every ~0.15 s and caught the short turn only
  // sometimes; (b) a passenger on the robot's RIGHT gets more aligned as the robot turns left; (c) key presses shorter than
  // a frame of the software renderer could be lost. Stabilised, with the normal controls only:
  //  1. follow until the robot is 9 m from its stop;
  //  2. hold W+Q (forward + left side-step) until the passenger is ≥ 1.5 m to the robot's LEFT, then keep pace with W
  //     (only while > 2.6 m behind) until the robot is at its stop; keys are held/released on the SIMULATION's positions;
  //  3. stand still, sample every frame and capture when `turnCaptureOk` holds (turning NOW, passenger diagonal behind).
  // The capture goes to b6-giro-estabilizado.png; the approved b4-2 capture is not overwritten.
  test.setTimeout(180_000);
  await page.goto('/?task=T-B'); await ready(page);
  await page.getByRole('button', { name: 'Empezar' }).click();
  await askFor(page, 'Mostrador B');
  const STOP = { x: 79, y: 45 }; // WZ-CK-B robot stop (floorplan v2)
  await follow(page, { x: 81, y: 45 }, async (s) => s.robot.state === 'guide' && Math.hypot(s.robot.position.x - STOP.x, s.robot.position.y - STOP.y) < 9);
  /** passenger position in the robot's frame: `back` metres behind it, `left` metres to its left (plan y points south) */
  const rel = (s: Snap) => { const dx = s.passenger.position.x - s.robot.position.x, dy = s.passenger.position.y - s.robot.position.y, c = Math.cos(s.robot.heading), n = Math.sin(s.robot.heading); return { back: -(dx * c + dy * n), left: dx * n - dy * c }; };
  const holdUntil = async (keys: string[], done: (s: Snap) => boolean, maxMs = 8000) => {
    for (const k of keys) await page.keyboard.down(k);
    const t0 = Date.now(); let s = await snapshot(page);
    while (!done(s) && s.robot.state === 'guide' && Date.now() - t0 < maxMs) { await page.waitForTimeout(15); s = await snapshot(page); }
    for (const k of keys) await page.keyboard.up(k);
    return s;
  };
  const nearStop = (s: Snap) => Math.hypot(s.robot.position.x - STOP.x, s.robot.position.y - STOP.y) < 0.7;
  await holdUntil(['KeyW', 'KeyQ'], (s) => rel(s).left >= 1.5 || nearStop(s));
  // keep pace (W only while more than 2.6 m behind) until the robot is about to turn at its stop
  for (let s = await snapshot(page), held = false, t0 = Date.now(); s.robot.state === 'guide' && !nearStop(s) && Date.now() - t0 < 15_000; s = await snapshot(page)) {
    const want = rel(s).back > 2.6;
    if (want !== held) { if (want) await page.keyboard.down('KeyW'); else await page.keyboard.up('KeyW'); held = want; }
    await page.waitForTimeout(15);
  }
  await page.keyboard.up('KeyW');
  const start = await snapshot(page);
  const sample = (s: Snap): TurnSample => {
    const R = s.robot.position, P = s.passenger.position;
    return { t: s.t, state: s.robot.state, heading: s.robot.heading, offAxis: Math.abs(wrap(Math.atan2(P.y - R.y, P.x - R.x) - (s.robot.heading + Math.PI))), gap: Math.hypot(R.x - P.x, R.y - P.y) };
  };
  let hit: (TurnSample & { stepDeg: number; turnDeg: number }) | null = null, prevDistinct: TurnSample | null = null, last: TurnSample | null = null;
  const seen: Array<{ t: number; headingDeg: number; offDeg: number; gap: number; state: string }> = [];
  for (let i = 0; i < 600 && !hit; i++) {
    const cur = sample(await snapshot(page));
    seen.push({ t: cur.t, headingDeg: Math.round((cur.heading * 180) / Math.PI), offDeg: Math.round((cur.offAxis * 180) / Math.PI), gap: +cur.gap.toFixed(2), state: cur.state });
    if (last && last.t !== cur.t) prevDistinct = last; // previous sample with a different simulation time
    if (turnCaptureOk(prevDistinct, cur, start.robot.heading)) hit = { ...cur, stepDeg: (Math.abs(wrap(cur.heading - prevDistinct!.heading)) * 180) / Math.PI, turnDeg: (Math.abs(wrap(cur.heading - start.robot.heading)) * 180) / Math.PI };
    else if (cur.state !== 'guide') break;
    else { last = cur; await page.waitForTimeout(10); }
  }
  expect(hit, `the robot was turning with the passenger diagonal behind it; start ${JSON.stringify(rel(start))}; samples: ${JSON.stringify(seen.slice(-8))}`).not.toBeNull();
  console.log('capture 2 ·', JSON.stringify({ stepDeg: +hit!.stepDeg.toFixed(1), turnDeg: +hit!.turnDeg.toFixed(1), offAxisDeg: +((hit!.offAxis * 180) / Math.PI).toFixed(1), gap: +hit!.gap.toFixed(2), t: hit!.t }));
  await page.screenshot({ path: 'docs/screenshots/b6-giro-estabilizado.png' });
});

test('capture 3 · arrival: the passenger reaches A, the robot faces the zone and shows «Has llegado ✓»', async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('/'); await ready(page);
  await page.getByRole('button', { name: 'Empezar' }).click();
  await askFor(page, 'Mostrador A');
  const end = await follow(page, { x: 45, y: 16 });
  expect(end.attempt.outcome).toBe('success_independent');
  await expect(page.getByTestId('kiosk')).toContainText('Has llegado ✓');
  await face(page, (await snapshot(page)).robot.position); // look at the robot (normal controls)
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'docs/screenshots/b4-3-llegada.png' });
});

test('robot arrives alone: "Mostrador A · Te espero aquí", attempt open, no success look', async ({ page, context }) => {
  await page.goto('/?speed=8'); await ready(page);
  const researcher = await context.newPage(); await researcher.goto('/?view=researcher');
  await page.bringToFront();
  await page.getByRole('button', { name: 'Empezar' }).click();
  await askFor(page, 'Mostrador A');
  await expect.poll(async () => (await snapshot(page)).robot.state, { timeout: 60_000 }).toBe('arrived');
  await expect(page.getByTestId('kiosk')).toContainText('Mostrador A · Te espero aquí');
  await expect(page.getByTestId('kiosk')).not.toContainText('Has llegado');
  const s = await snapshot(page);
  expect(s.attempt.status).toBe('open');
  expect(s.passenger.position).toEqual({ x: 44, y: 54 });
  await expect(researcher.getByTestId('arrival-notice')).toHaveAttribute('data-kind', 'robot_arrived_passenger_away');
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'docs/screenshots/b4-robot-solo-pasajero.png' });
  // «Observar al robot» (V): the robot's own signage while it waits alone; the passenger position does not change
  await page.keyboard.press('KeyV');
  await expect(page.getByText('Observando al robot')).toBeVisible();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: 'docs/screenshots/b4-robot-solo-observar.png' });
  await researcher.screenshot({ path: 'docs/screenshots/b4-robot-solo-investigador.png' });
});

// ---- Regression (Work review of ec23c4e): changing destination. The FRONT screen confirms what the panel confirms; the
// rest of the robot keeps the active route until «Guíame»; the route changes only then and earlier errors are kept.
type Screen = { title: string; big: string | null; sub: string | null };
type RobotInfo = { look: string; front: Screen; rear: Screen; flag: string | null };
const robotSays = (p: Page) => p.evaluate(() => {
  const w = window as unknown as { __hriRenderInfo?: Record<string, () => { robot: unknown }> };
  return w.__hriRenderInfo?.['passenger']?.().robot ?? null;
}) as Promise<RobotInfo | null>;
const CONFIRM = '¿Te acompaño a este mostrador?';
/** The robot's front instruction must name a button that the panel actually offers right now. */
async function expectInstructionMatchesPanel(page: Page, expected: string, button: string) {
  await expect.poll(async () => (await robotSays(page))?.front.sub).toBe(expected);
  const named = /«([^»]+)»/.exec(expected)?.[1];
  expect(named).toBe(button);
  await expect(page.getByTestId('kiosk').getByRole('button', { name: button, exact: true })).toBeVisible();
}
const STOP_A = { x: 43, y: 16 }; // WZ-CK-A robotStop (floorplan v2 JSON)

test('rectification at B: task A, asks for B, reaches B, then confirms A (capture of the moment)', async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('/'); await ready(page);
  await page.getByRole('button', { name: 'Empezar' }).click();
  await askFor(page, 'Mostrador B');
  // stand at the centre of B's wait zone, 2 m in front of the robot (it turns to face the zone on arrival)
  await follow(page, { x: 81, y: 45 }, async (s) => s.robot.state === 'arrived' && Math.hypot(s.passenger.position.x - 81, s.passenger.position.y - 45) < 0.45);
  await expect.poll(async () => (await snapshot(page)).attempt.errors, { timeout: 10_000 }).toBe(2); // wrong request + 3 s at B
  await expect(page.getByTestId('kiosk')).toContainText('Mostrador B · Te espero aquí');
  const before = await snapshot(page);

  await page.getByRole('button', { name: 'Elegir otro mostrador' }).click();
  await page.getByRole('button', { name: 'Mostrador A' }).click();
  const kiosk = page.getByTestId('kiosk');
  await expect(kiosk).toHaveAttribute('data-screen', 'confirm');
  await expect(kiosk).toContainText(CONFIRM);
  await expect(kiosk).toContainText('Mostrador A');
  await expect.poll(() => robotSays(page)).toMatchObject({ look: 'help', front: { title: CONFIRM, big: 'A' }, rear: { title: 'Mostrador B · Te espero aquí' }, flag: 'B' });
  const during = await snapshot(page);
  expect(during.robot.state).toBe('arrived');
  expect(during.robot.path).toEqual(before.robot.path); // the route is not replaced before «Guíame»
  expect(during.attempt.errors).toBe(2);
  await face(page, during.robot.position);
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'docs/screenshots/b4-rectificacion-en-B.png' });

  await page.getByRole('button', { name: 'Guíame' }).click();
  await expect(kiosk).toHaveAttribute('data-screen', 'guiding');
  const after = await snapshot(page);
  expect(after.robot.path.at(-1)).toEqual(STOP_A);
  expect(after.attempt.errors).toBe(2); // earlier errors kept; asking for the task counter adds none
  await expect.poll(() => robotSays(page)).toMatchObject({ look: 'guiding', front: { title: 'Vamos al Mostrador A' }, rear: { title: 'Sígueme', big: 'A' }, flag: 'A' });
});

test('rectification during a pause: task A, asks for B, stops the robot, changes to A', async ({ page }) => {
  await page.goto('/'); await ready(page);
  await page.getByRole('button', { name: 'Empezar' }).click();
  await askFor(page, 'Mostrador B');
  await expectInstructionMatchesPanel(page, 'Pulsa «Detener» en la pantalla', 'Detener'); // guiding
  const home = (await snapshot(page)).robot.position;
  await expect.poll(async () => { const r = (await snapshot(page)).robot.position; return Math.hypot(r.x - home.x, r.y - home.y); }, { timeout: 15_000 }).toBeGreaterThan(1);
  await page.getByRole('button', { name: 'Detener' }).click();
  const kiosk = page.getByTestId('kiosk');
  await expect(kiosk).toHaveAttribute('data-screen', 'paused');
  await expectInstructionMatchesPanel(page, 'Pulsa «Reanudar» para seguir', 'Reanudar'); // paused
  await page.waitForTimeout(1500); // let it come to rest
  const before = await snapshot(page);
  expect(before.attempt.errors).toBe(1);

  await page.getByRole('button', { name: 'Cambiar destino' }).click();
  await page.getByRole('button', { name: 'Mostrador A' }).click();
  await expect(kiosk).toContainText(CONFIRM);
  await expect(kiosk).toContainText('Mostrador A');
  await expect.poll(() => robotSays(page)).toMatchObject({ look: 'help', front: { title: CONFIRM, big: 'A' }, rear: { title: 'Parado', big: 'B' }, flag: 'B' });
  await page.waitForTimeout(1000);
  const during = await snapshot(page);
  await face(page, during.robot.position);
  expect(during.robot.state).toBe('paused');
  expect(during.robot.position).toEqual(before.robot.position); // still stopped on the old route
  expect(during.robot.path).toEqual(before.robot.path);
  expect(during.attempt.errors).toBe(1);
  await page.screenshot({ path: 'docs/screenshots/b4-rectificacion-en-pausa.png' });

  await page.getByRole('button', { name: 'Guíame' }).click();
  await expect(kiosk).toHaveAttribute('data-screen', 'guiding');
  const after = await snapshot(page);
  expect(after.robot.path.at(-1)).toEqual(STOP_A);
  expect(after.robot.state).toBe('guide');
  expect(after.attempt.errors).toBe(1);
  await expect.poll(() => robotSays(page)).toMatchObject({ look: 'guiding', rear: { title: 'Sígueme', big: 'A' }, flag: 'A' });
});
