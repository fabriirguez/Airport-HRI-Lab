// Realistic check-in scenario (D-028): boarding card → board → Compañero confirms the flight → queue entrance of the
// right block. One route test per flight, the desk route, and the three review captures from the passenger's view.
import { test, expect, type Page } from '@playwright/test';

type Vec = { x: number; y: number };
type Snap = { canUseKiosk: boolean; attempt: { status: string; outcome: string | null; errors: number; guideRequestedFor: string | null }; robot: { state: string; position: Vec; heading: number; path: Vec[] }; passenger: { position: Vec; heading: number; inZoneOf: string | null }; kiosk: string };
type RobotInfo = { look: string; front: { title: string; big: string | null; sub: string | null }; rear: { title: string; big: string | null }; flag: string | null };
const snapshot = (p: Page) => p.evaluate(() => (window as unknown as { __hri: { snapshot: () => unknown } }).__hri.snapshot() as Snap);
const ready = (p: Page) => p.waitForFunction(() => Boolean((window as unknown as { __hri?: unknown }).__hri), undefined, { timeout: 15_000 });
const robotSays = (p: Page) => p.evaluate(() => (window as unknown as { __hriRenderInfo?: Record<string, () => { robot: unknown }> }).__hriRenderInfo?.['passenger']?.().robot ?? null) as Promise<RobotInfo | null>;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const STOP_A = { x: 43, y: 16 }, STOP_B = { x: 79, y: 45 }; // floorplan robot stops of the block queue zones WZ-CK-A / WZ-CK-B
const ZONE_A = { x: 45, y: 16 };

async function face(page: Page, target: Vec) {
  for (let i = 0; i < 80; i++) {
    const s = await snapshot(page), P = s.passenger.position;
    const e = wrap(Math.atan2(target.y - P.y, target.x - P.x) - s.passenger.heading);
    if (Math.abs(e) < 0.06) return;
    const key = e > 0 ? 'KeyD' : 'KeyA';
    await page.keyboard.down(key); await page.waitForTimeout(Math.min(120, Math.max(25, Math.abs(e) * 400))); await page.keyboard.up(key);
  }
}
async function follow(page: Page, finalTarget: Vec) {
  let k = 1, path: Vec[] = [];
  for (let i = 0; i < 1500; i++) {
    const s = await snapshot(page);
    if (s.attempt.status === 'closed') return s;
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
async function askFor(page: Page, choice: string) {
  await page.getByRole('button', { name: 'Pedir ayuda' }).click();
  await page.getByRole('button', { name: choice, exact: true }).click();
  await expect(page.getByTestId('kiosk')).toHaveAttribute('data-screen', 'confirm');
}

test('entrance: boarding card without counters, board readable with the range of the flight (capture 1)', async ({ page }) => {
  await page.goto('/?scenario=facturacion'); await ready(page);
  const card = page.getByTestId('boarding-card');
  await expect(card).toBeVisible();
  await expect(card.getByTestId('bc-flight')).toHaveText('ZM 2041');
  await expect(card.getByTestId('bc-destination')).toHaveText('Londres · LHR');
  await expect(card).not.toContainText('796'); // the card does not say where to check in: the board does
  await page.getByRole('button', { name: 'Empezar' }).click();
  await expect(page.getByTestId('boarding-chip')).toHaveText('ZM 2041 · Londres');
  await page.keyboard.press('KeyF');
  const panel = page.getByTestId('fids-panel');
  await expect(panel).toHaveAttribute('data-readable', 'yes'); // START-1 is within reading distance of the board
  await expect(panel.locator('[data-testid="fids-row"][data-flight="ZM2041"]')).toHaveAttribute('data-range', '796–799');
  await expect(panel.locator('[data-testid="fids-row"][data-flight="ZK1187"]')).toHaveAttribute('data-range', '840–843');
  await expect(panel.locator('[data-testid="fids-row"][data-flight="ZM2043"]')).toHaveAttribute('data-range', '796–799'); // shares the queue of block A
  await expect(panel).toContainText('Aerovías Meridiano');
  await page.waitForTimeout(800);
  await page.screenshot({ path: 'docs/screenshots/f1-entrada-panel.png' });
  await page.keyboard.press('KeyF'); await expect(panel).toHaveCount(0);
});

test('Compañero confirms the flight and its counters, then guides to the queue entrance of block A (capture 2)', async ({ page }) => {
  await page.goto('/?scenario=facturacion&speed=8'); await ready(page);
  await page.getByRole('button', { name: 'Empezar' }).click();
  await page.getByRole('button', { name: 'Pedir ayuda' }).click();
  await expect(page.getByTestId('kiosk')).toContainText('¿Qué vuelo facturas?');
  await expect(page.getByTestId('kiosk-choice')).toHaveCount(4); // three flights (two share block A) and one desk
  await page.getByRole('button', { name: 'ZM 2041 · Londres', exact: true }).click();
  const kiosk = page.getByTestId('kiosk');
  await expect(kiosk).toContainText('¿Te acompaño a la cola de tus mostradores?');
  await expect(kiosk.getByTestId('kiosk-place')).toHaveText('Mostradores 796–799 · Isla R3');
  // the robot's own front screen confirms the same flight and counters (one configuration)
  await expect.poll(() => robotSays(page)).toMatchObject({ look: 'help', front: { title: '¿Te acompaño a la cola de tus mostradores?', big: 'ZM', sub: 'Mostradores 796–799 · pulsa «Guíame»' } });
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'docs/screenshots/f2-confirmacion-companero.png' });
  await page.getByRole('button', { name: 'Guíame' }).click();
  const s = await snapshot(page);
  expect(s.robot.path.at(-1)).toEqual(STOP_A);
  expect(s.attempt.errors).toBe(0);
  await expect.poll(() => robotSays(page)).toMatchObject({ look: 'guiding', rear: { title: 'Sígueme', big: 'ZM' }, flag: 'ZM' });
  await expect.poll(async () => (await snapshot(page)).robot.state, { timeout: 60_000 }).toBe('arrived');
  await expect(kiosk).toContainText('Mostradores 796–799 · Te espero aquí');
  await expect(kiosk).not.toContainText('Has llegado');
});

test('flight ZK 1187 → queue entrance of block B (west face of R4)', async ({ page }) => {
  await page.goto('/?scenario=facturacion&task=T-ZK1187&speed=8'); await ready(page);
  await expect(page.getByTestId('boarding-card').getByTestId('bc-flight')).toHaveText('ZK 1187');
  await page.getByRole('button', { name: 'Empezar' }).click();
  await askFor(page, 'ZK 1187 · Lisboa');
  await expect(page.getByTestId('kiosk').getByTestId('kiosk-place')).toHaveText('Mostradores 840–843 · Isla R4');
  await page.getByRole('button', { name: 'Guíame' }).click();
  expect((await snapshot(page)).robot.path.at(-1)).toEqual(STOP_B);
  await expect.poll(async () => (await snapshot(page)).robot.state, { timeout: 60_000 }).toBe('arrived');
  await expect(page.getByTestId('kiosk')).toContainText('Mostradores 840–843 · Te espero aquí');
});

test('a task that cites a desk number guides to that desk, not to the block queue', async ({ page }) => {
  await page.goto('/?scenario=facturacion&task=T-D785&speed=8'); await ready(page);
  await page.getByRole('button', { name: 'Empezar' }).click();
  await askFor(page, 'Mostrador 785');
  await expect(page.getByTestId('kiosk').getByTestId('kiosk-place')).toHaveText('Mostrador 785 · Isla R3');
  await page.getByRole('button', { name: 'Guíame' }).click();
  const end = (await snapshot(page)).robot.path.at(-1)!;
  expect(end.x).toBe(43); // 4 m in front of the west face of I2
  expect(end).not.toEqual(STOP_A);
  expect(Math.abs(end.y - 37.35)).toBeLessThan(0.01); // desk 785: 6th desk from the south end of the face (1.8 m pitch)
  await expect.poll(() => robotSays(page)).toMatchObject({ look: 'guiding', flag: '785' });
});

// Review of 32121b4: at ×8 the robot left the 4 m reach of the screen (and arrived) before «Detener» could be pressed, so the
// button became unstable and disappeared. Now at ×1, and the participant walks after the robot while pressing «Detener»,
// as a person would: the stop does not depend on how fast the click lands. The checks are the same.
test('asking for the other flight counts as an error; the right one is then guided', async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('/?scenario=facturacion'); await ready(page);
  await page.getByRole('button', { name: 'Empezar' }).click();
  await askFor(page, 'ZK 1187 · Lisboa');
  await page.getByRole('button', { name: 'Guíame' }).click();
  expect((await snapshot(page)).attempt.errors).toBe(1);
  await expect.poll(async () => (await snapshot(page)).robot.state).toBe('guide');
  const stop = page.getByRole('button', { name: 'Detener' });
  for (let i = 0; i < 300 && (await snapshot(page)).robot.state === 'guide'; i++) {
    const s = await snapshot(page);
    if (s.canUseKiosk && (await stop.count()) > 0) { await stop.click({ timeout: 1_000 }).catch(() => undefined); continue; }
    // out of reach: step towards the robot (the passenger is faster than the robot)
    await face(page, s.robot.position);
    await page.keyboard.down('KeyW'); await page.waitForTimeout(150); await page.keyboard.up('KeyW');
  }
  await expect.poll(async () => (await snapshot(page)).robot.state).toBe('paused');
  await page.getByRole('button', { name: 'Cambiar destino' }).click();
  await page.getByRole('button', { name: 'ZM 2041 · Londres', exact: true }).click();
  await page.getByRole('button', { name: 'Guíame' }).click();
  const s = await snapshot(page);
  expect(s.robot.path.at(-1)).toEqual(STOP_A);
  expect(s.attempt.errors).toBe(1);
});

test('arrival at the queue: the passenger follows to block A and succeeds (capture 3)', async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('/?scenario=facturacion'); await ready(page);
  await page.getByRole('button', { name: 'Empezar' }).click();
  await askFor(page, 'ZM 2041 · Londres');
  await page.getByRole('button', { name: 'Guíame' }).click();
  const end = await follow(page, ZONE_A);
  expect(end.attempt).toMatchObject({ outcome: 'success_independent', guideRequestedFor: 'ZM2041' });
  const kiosk = page.getByTestId('kiosk');
  await expect(kiosk).toContainText('Has llegado ✓');
  await expect(kiosk.getByTestId('kiosk-success')).toHaveText('Mostradores 796–799 · Isla R3');
  await face(page, (await snapshot(page)).robot.position);
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'docs/screenshots/f3-llegada-cola.png' });
  await face(page, { x: 47, y: 14.5 }); // the open desks 796–799 of the block
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'docs/screenshots/f3b-llegada-mostradores.png' });
});

// ---- Review of d63cb71: isolation between the A/B mission and the check-in scenario in BOTH views, and the minimap
type Info = { hasCheckin: boolean; robot: { model: string } | null };
const info = (p: Page, view: 'passenger' | 'researcher') => p.evaluate((v) => (window as unknown as { __hriRenderInfo?: Record<string, () => Info> }).__hriRenderInfo?.[v]?.() ?? null, view);

test('A/B mission: no check-in furniture in the passenger view nor in the researcher view (researcher capture)', async ({ page, context }) => {
  const researcher = await context.newPage(); await researcher.goto('/?view=researcher');
  await page.goto('/?speed=8'); await page.bringToFront(); await ready(page);
  await expect(researcher.getByTestId('conn')).toHaveText(/Conectado/, { timeout: 15_000 });
  await expect(page.getByTestId('kiosk')).not.toContainText('vuelo');
  await expect(page.getByTestId('board-toggle')).toHaveCount(0); // the board belongs to the check-in scenario
  await expect.poll(() => info(page, 'passenger'), { timeout: 20_000 }).toMatchObject({ hasCheckin: false, robot: { model: 'ConceptB-Companero' } });
  await expect.poll(() => info(researcher, 'researcher'), { timeout: 20_000 }).toMatchObject({ hasCheckin: false, robot: { model: 'ConceptB-Companero' } });
  await page.getByRole('button', { name: 'Empezar' }).click();
  await askFor(page, 'Mostrador A');
  await page.getByRole('button', { name: 'Guíame' }).click();
  await expect.poll(async () => (await snapshot(page)).robot.state, { timeout: 60_000 }).toBe('arrived');
  // minimap: the task's zone (CK-A) is the highlighted one; only the A/B destinations are drawn
  await expect(researcher.locator('[data-testid="map-zone"]')).toHaveCount(2);
  await expect(researcher.locator('[data-testid="map-zone"][data-id="CK-A"]')).toHaveAttribute('data-target', 'yes');
  await researcher.waitForTimeout(800);
  await researcher.screenshot({ path: 'docs/screenshots/r-ab-investigador.png' });
});

test('check-in scenario, desk task: furniture in both views and the minimap highlights the real zone of desk 785 (researcher capture)', async ({ page, context }) => {
  const researcher = await context.newPage(); await researcher.goto('/?view=researcher');
  await page.goto('/?scenario=facturacion&task=T-D785&speed=8'); await page.bringToFront(); await ready(page);
  await expect(researcher.getByTestId('conn')).toHaveText(/Conectado/, { timeout: 15_000 });
  await expect.poll(() => info(page, 'passenger'), { timeout: 20_000 }).toMatchObject({ hasCheckin: true });
  await expect.poll(() => info(researcher, 'researcher'), { timeout: 20_000 }).toMatchObject({ hasCheckin: true });
  await page.getByRole('button', { name: 'Empezar' }).click();
  await askFor(page, 'Mostrador 785');
  await page.getByRole('button', { name: 'Guíame' }).click();
  await expect.poll(async () => (await snapshot(page)).robot.state, { timeout: 60_000 }).toBe('arrived');
  const zone = researcher.locator('[data-testid="map-zone"][data-id="DESK-785"]');
  await expect(zone).toHaveAttribute('data-target', 'yes');
  await expect(zone).toHaveAttribute('data-requested', 'yes');
  await expect(zone).toHaveAttribute('data-zone', 'WZ-DESK-785'); // the desk's own derived zone, not the block queue
  await expect(researcher.locator('[data-testid="map-zone"]')).toHaveCount(4);
  await expect(researcher.getByTestId('arrival-notice')).toContainText('mostrador 785 (Isla R3)');
  await researcher.waitForTimeout(800);
  await researcher.screenshot({ path: 'docs/screenshots/r-785-investigador.png' });
});

// ---- Review of a959d29: the enlarged panel fits the window at 720, 820 and 1280 px; the 3D board passes its bounds check
for (const width of [720, 820, 1280]) {
  test(`enlarged panel at ${width} × 900 px: every field of the three rows is inside the window (capture)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/?scenario=facturacion'); await ready(page);
    await page.getByRole('button', { name: 'Empezar' }).click();
    await page.keyboard.press('KeyF');
    const panel = page.getByTestId('fids-panel');
    await expect(panel).toHaveAttribute('data-readable', 'yes');
    await expect(panel.getByTestId('fids-row')).toHaveCount(3);
    const box = await panel.evaluate((el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, scrollW: el.scrollWidth, clientW: el.clientWidth }; });
    expect(box.left).toBeGreaterThanOrEqual(0); expect(box.right).toBeLessThanOrEqual(width);
    expect(box.scrollW).toBeLessThanOrEqual(box.clientW + 1); // no horizontal overflow inside the panel
    const cells = await panel.locator('td').evaluateAll((tds) => tds.map((td) => { const r = td.getBoundingClientRect(); return { label: td.getAttribute('data-label'), text: td.textContent, left: r.left, right: r.right, w: r.width }; }));
    expect(cells.length).toBe(18);
    for (const c of cells) {
      expect(c.left, `${c.label} «${c.text}» starts inside the panel`).toBeGreaterThanOrEqual(box.left - 0.5);
      expect(c.right, `${c.label} «${c.text}» ends inside the panel`).toBeLessThanOrEqual(box.right + 0.5);
      expect(c.w).toBeGreaterThan(0);
    }
    for (const status of await panel.getByTestId('fids-status').all()) { await expect(status).toBeVisible(); await expect(status).toBeInViewport({ ratio: 1 }); }
    await page.screenshot({ path: `docs/screenshots/f1c-panel-ampliado-${width}.png` });
  });
}

test('3D board: bounds check passes in the browser; flight and counters at their base size, no name cut with the demo data', async ({ page }) => {
  await page.goto('/?scenario=facturacion'); await ready(page);
  const layout = await page.waitForFunction(() => (window as unknown as { __hriBoardLayout?: unknown }).__hriBoardLayout ?? null, undefined, { timeout: 20_000 }).then((h) => h.jsonValue()) as {
    violations: string[]; fonts: Record<string, { px: number }>; rows: Array<{ flight: string; range: string; cut: string[] }>; gap: number; destScale: number; airScale: number;
  };
  expect(layout.violations).toEqual([]);
  expect(layout.fonts['flight']!.px).toBe(80); expect(layout.fonts['range']!.px).toBe(96); expect(layout.fonts['std']!.px).toBe(80);
  expect(layout.rows.map((r) => r.flight)).toEqual(['ZM 2041', 'ZK 1187', 'ZM 2043']);
  expect(layout.rows.flatMap((r) => r.cut)).toEqual([]);
  expect(layout.gap).toBeGreaterThanOrEqual(70);
  expect(layout.destScale).toBeGreaterThanOrEqual(layout.airScale);
  console.log('board layout ·', JSON.stringify({ gap: Math.round(layout.gap), destScale: layout.destScale, airScale: layout.airScale }));
});
