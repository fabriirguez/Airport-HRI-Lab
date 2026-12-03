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

test('capture 2 · following diagonally while the robot turns (final approach of the route to B)', async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('/?task=T-B'); await ready(page);
  await page.getByRole('button', { name: 'Empezar' }).click();
  await askFor(page, 'Mostrador B');
  const home = (await snapshot(page)).robot.position;
  let prev: number | null = null, hit: { turnRate: number; offAxisDeg: number; gap: number } | null = null;
  const seen: Array<{ t: number; rate: number; offDeg: number; gap: number }> = []; // diagnostics when no corner qualifies
  await follow(page, { x: 81, y: 45 }, async (s) => {
    const R = s.robot.position, P = s.passenger.position;
    const rate = prev === null ? 0 : Math.abs(wrap(s.robot.heading - prev)); prev = s.robot.heading;
    // Both approved routes are straight after the first step (LOS smoothing, D-022): while the passenger follows, the only
    // turn with the passenger behind is the final approach to the robot stop (the departure turn is in front of START-1).
    if (s.robot.state !== 'guide' || Math.hypot(R.x - home.x, R.y - home.y) < 4) return false;
    // passenger behind the robot but off its axis: bearing robot→passenger vs the robot's back direction
    const off = Math.abs(wrap(Math.atan2(P.y - R.y, P.x - R.x) - (s.robot.heading + Math.PI)));
    const gap = Math.hypot(R.x - P.x, R.y - P.y);
    if (rate > 0.02) seen.push({ t: s.t, rate: +rate.toFixed(3), offDeg: Math.round((off * 180) / Math.PI), gap: +gap.toFixed(2) });
    // diagonal behind the robot while it turns; the gap tolerates slower frames of the software rasteriser (the follower is keyboard-driven)
    if (rate > 0.04 && off > 0.4 && off < 1.3 && gap < 5.5) { hit = { turnRate: rate, offAxisDeg: (off * 180) / Math.PI, gap }; return true; }
    return false;
  });
  expect(hit, `a corner was captured with the passenger diagonal behind the robot; turning samples: ${JSON.stringify(seen.slice(-12))}`).not.toBeNull();
  console.log('capture 2 ·', JSON.stringify(hit));
  await page.screenshot({ path: 'docs/screenshots/b4-2-seguimiento-diagonal-giro.png' });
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
