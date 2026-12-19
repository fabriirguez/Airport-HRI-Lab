// Block 2 acceptance (revised after Work's audit on 0bf6268).
// ?speed=N accelerates the simulation for tests only; it is recorded in the session (simSpeed) and forces sessionType=demo.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { summarize } from '../../src/sim/mission/summary.ts';
import { EVENT_COLUMNS, POSE_COLUMNS, ATTEMPT_COLUMNS } from '../../src/sim/export/csv.ts';
import type { ExportedSession } from '../../src/sim/mission/mission.ts';

type Vec = { x: number; y: number };
type Snap = { t: number; attempt: { attempt: number; status: string; outcome: string | null; helps: number; errors: number }; robot: { state: string; position: Vec; heading: number; path: Vec[] }; passenger: { position: Vec; heading: number; inZoneOf: string | null }; kiosk: string; meta: { sessionId: string; simSpeed: number; sessionType: string } };
const snapshot = (page: Page) => page.evaluate(() => (window as unknown as { __hri: { snapshot: () => unknown } }).__hri.snapshot() as Snap);
const exportSession = (page: Page) => page.evaluate(() => (window as unknown as { __hri: { exportSession: () => unknown } }).__hri.exportSession() as ExportedSession);
const ZONE_A = { x: 45, y: 16 }; // WZ-CK-A centre (floorplan v2 JSON)
/** The passenger window owns a session only after acquiring the single-session lock. */
const ready = (page: Page) => page.waitForFunction(() => Boolean((window as unknown as { __hri?: unknown }).__hri), undefined, { timeout: 15_000 });

async function startGuideTo(page: Page, label: 'Mostrador A' | 'Mostrador B', shot?: string) {
  await page.getByRole('button', { name: 'Empezar' }).click();
  await page.getByRole('button', { name: 'Pedir ayuda' }).click();
  await expect(page.getByRole('button', { name: 'Mostrador B' })).toBeVisible();
  if (shot) { await page.waitForTimeout(500); await page.screenshot({ path: shot }); }
  await page.getByRole('button', { name: label }).click();
  await page.getByRole('button', { name: 'Guíame' }).click();
  await expect(page.getByTestId('kiosk')).toHaveAttribute('data-screen', 'guiding');
}

/** Follows the robot with the NORMAL keyboard controls (W + A/D), reading positions only to decide which key to press. */
async function followRobotWithKeyboard(page: Page, finalTarget: Vec, onTick?: (s: Snap) => Promise<void>, timeoutMs = 120_000) {
  const t0 = Date.now(); let k = 1; let pathSeen: Vec[] = [];
  while (Date.now() - t0 < timeoutMs) {
    const s = await snapshot(page);
    if (s.attempt.status === 'closed') return s;
    await onTick?.(s);
    if (s.robot.path.length > 1) pathSeen = s.robot.path;
    const P = s.passenger.position, R = s.robot.position, arrived = s.robot.state === 'arrived';
    while (k < pathSeen.length && Math.hypot(pathSeen[k]!.x - P.x, pathSeen[k]!.y - P.y) < 0.8) k++;
    const target = k < pathSeen.length ? pathSeen[k]! : finalTarget;
    const tooClose = !arrived && Math.hypot(R.x - P.x, R.y - P.y) < 1.8; // keep a following distance
    const err = Math.atan2(Math.sin(Math.atan2(target.y - P.y, target.x - P.x) - s.passenger.heading), Math.cos(Math.atan2(target.y - P.y, target.x - P.x) - s.passenger.heading));
    const near = Math.hypot(finalTarget.x - P.x, finalTarget.y - P.y) < 0.4 && k >= pathSeen.length;
    const keys: string[] = [];
    if (Math.abs(err) > 0.12) keys.push(err > 0 ? 'KeyD' : 'KeyA');
    if (!tooClose && !near && Math.abs(err) < 0.5) keys.push('KeyW');
    for (const key of keys) await page.keyboard.down(key);
    await page.waitForTimeout(110);
    for (const key of keys) await page.keyboard.up(key);
  }
  throw new Error('passenger did not finish the route in time');
}

test('decisive test: the robot arrives alone at CK-A and the attempt stays open (M-12)', async ({ page }) => {
  await page.goto('/?speed=8');
  await expect(page.getByRole('dialog', { name: 'Tarea' })).toContainText('Llega al Mostrador A');
  await startGuideTo(page, 'Mostrador A', 'docs/screenshots/b3-passenger-kiosk-choose.png');
  const start = (await snapshot(page)).passenger.position;
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'docs/screenshots/b3-passenger-guiding.png' });
  await expect.poll(async () => (await snapshot(page)).robot.state, { timeout: 60_000 }).toBe('arrived');
  const s = await snapshot(page);
  expect(s.attempt).toMatchObject({ status: 'open', outcome: null });
  expect(s.passenger.position).toEqual(start);
  expect(s.meta).toMatchObject({ simSpeed: 8, sessionType: 'demo' });
  await expect(page.getByTestId('kiosk')).toHaveAttribute('data-screen', 'arrived');
  await expect(page.getByTestId('kiosk')).toContainText('Mostrador A · Te espero aquí'); // robot arrival (D-025)
  await expect(page.getByTestId('kiosk')).not.toContainText('Has llegado');
  const types = (await exportSession(page)).events.map((e) => e.type);
  expect(types).toContain('robot.arrived');
  expect(types).not.toContain('system.attempt_closed');
});

test('full route with normal controls at ×1: Empezar → guide to A → follow → counter; JSON downloaded from the researcher view matches', async ({ context }) => {
  test.setTimeout(240_000);
  const researcher = await context.newPage();
  await researcher.goto('/?view=researcher');
  const page = await context.newPage(); // the passenger window is the visible one
  await page.goto('/');
  await page.bringToFront();
  await expect(researcher.getByTestId('conn')).toHaveText(/Conectado/, { timeout: 15_000 });
  const sessionId = (await snapshot(page)).meta.sessionId;
  await expect(researcher.getByTestId('bound-session')).toHaveText(sessionId);
  await startGuideTo(page, 'Mostrador A');
  // record what the researcher notice says while the passenger walks and while it waits inside the zone
  const seen: Array<{ kind: string; text: string; inZone: string | null }> = [];
  const end = await followRobotWithKeyboard(page, ZONE_A, async (s) => {
    if (s.passenger.inZoneOf !== 'CK-A') return; // sample the researcher notice only during the dwell (one cheap query)
    const n = await researcher.evaluate(() => { const el = document.querySelector<HTMLElement>('[data-testid="arrival-notice"]'); return el ? { kind: el.dataset['kind'] ?? '', text: el.textContent ?? '' } : null; });
    if (n) seen.push({ ...n, inZone: s.passenger.inZoneOf });
  });
  expect(end.attempt).toMatchObject({ status: 'closed', outcome: 'success_independent', errors: 0, helps: 0 });
  await expect(page.getByTestId('kiosk-success')).toBeVisible(); // passenger success, only after the 3 s rule
  await expect(page.getByTestId('kiosk')).toContainText('Has llegado ✓');
  const dwell = seen.filter((x) => x.kind === 'dwelling');
  expect(dwell.length, `notices seen: ${JSON.stringify(seen.map((x) => x.kind))}`).toBeGreaterThan(0);
  expect(dwell[0]!.text).toMatch(/zona del Mostrador A .*Lleva \d+,\d s de los 3,0 s de espera; faltan \d+,\d s/);
  await expect(researcher.getByTestId('arrival-notice')).toHaveCount(0); // closed attempt: no open-attempt notice
  await page.screenshot({ path: 'docs/screenshots/b3-passenger-full-route-at-counter-A.png' });
  await expect(researcher.getByTestId('attempt-state')).toHaveAttribute('data-outcome', 'success_independent');
  const [download] = await Promise.all([researcher.waitForEvent('download'), researcher.getByRole('button', { name: 'Exportar JSON' }).click()]);
  expect(download.suggestedFilename()).toContain(sessionId);
  const session = JSON.parse(readFileSync((await download.path())!, 'utf8')) as ExportedSession;
  expect(session.meta).toMatchObject({ sessionId, simSpeed: 1, sessionType: 'demo' });
  // the version shown in the researcher panel is the one written to the JSON, and it is the expected build identifier
  const shownVersion = (await researcher.getByTestId('app-version').textContent())?.trim();
  expect(shownVersion).toBe('0.4.0-b9');
  expect(session.meta.appVersion).toBe(shownVersion);
  expect(session.schema).toBe('airport-hri-lab/session@0.3'); // block 6: build and configuration identity added; 0.3: graphics identity
  // block 6: the build shown in the panel is the one exported, and it is the commit checked out; same configuration hash
  const ident = researcher.getByTestId('build-identity');
  const head = execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim();
  expect(session.meta.build.commit).toBe(head);
  expect(await ident.getAttribute('data-commit')).toBe(session.meta.build.commit);
  expect(await ident.getAttribute('data-built-at')).toBe(session.meta.build.builtAtUtc);
  expect(await ident.getAttribute('data-tree-clean')).toBe(String(session.meta.build.treeClean));
  expect(session.meta.build.treeClean).toBe(session.meta.build.dirtyPaths === 0);
  const age = Date.now() - Date.parse(session.meta.build.builtAtUtc);
  expect(age).toBeGreaterThanOrEqual(0); expect(age).toBeLessThan(6 * 3600_000); // built for this run (UTC timestamp)
  await expect(ident).toContainText(session.meta.build.commit.slice(0, 12));
  expect(await ident.getAttribute('data-effective-hash')).toBe(session.meta.config.effectiveHash);
  expect(session.meta.config).toMatchObject({ scenarioId: 't4-p2-checkin-mission-ab', checkinId: null, checkinHash: null });
  // the three CSV tables of the same session carry the same identity
  for (const [testId, suffix, columns] of [['export-csv-events', '_eventos.csv', EVENT_COLUMNS], ['export-csv-poses', '_poses.csv', POSE_COLUMNS], ['export-csv-attempts', '_intentos.csv', ATTEMPT_COLUMNS]] as const) {
    const [csvDl] = await Promise.all([researcher.waitForEvent('download'), researcher.getByTestId(testId).click()]);
    expect(csvDl.suggestedFilename()).toBe(`airport-hri-lab_P-DEMO_${sessionId}${suffix}`);
    const [header, first] = readFileSync((await csvDl.path())!, 'utf8').split('\r\n');
    expect(header).toBe(columns.join(','));
    const row = Object.fromEntries(header!.split(',').map((c, i) => [c, first!.split(',')[i]]));
    expect(row).toMatchObject({ session_id: sessionId, build_commit: head, config_effective_hash: session.meta.config.effectiveHash, schema: 'airport-hri-lab/session@0.3' });
  }
  expect(session.attempts.at(-1)).toMatchObject({ attempt: 1, outcome: 'success_independent', guideRequestedFor: 'CK-A' });
  const types = session.events.map((e) => e.type);
  for (const t of ['participant.task_accepted', 'participant.destination_selected', 'participant.guide_requested', 'robot.guide_started', 'participant.entered_wait_zone', 'system.attempt_closed']) expect(types).toContain(t);
  expect(session.events.find((e) => e.type === 'participant.entered_wait_zone')!.data).toEqual({ counterId: 'CK-A' });
  const [summary] = summarize(session);
  expect(summary).toMatchObject({ attempt: 1, outcome: 'success_independent', errors: 0, helps: 0, lastGuideRequestedFor: 'CK-A' });
  const closed = session.events.find((e) => e.type === 'system.attempt_closed')!;
  expect(summary!.timeOnTaskMs).toBe(closed.data['timeOnTaskMs']);
  expect(summary!.timeOnTaskRealMs).toBe(closed.data['timeOnTaskRealMs']);
  expect(Math.abs((summary!.timeOnTaskMs as number) - (summary!.timeOnTaskRealMs as number))).toBeLessThan(1500); // ×1, visible window
  expect(session.poses.length).toBeGreaterThan(100);
});

test('one passenger session per researcher: a second passenger window is blocked; reloading rebinds and commands hit the visible attempt', async ({ context }) => {
  const researcher = await context.newPage();
  await researcher.goto('/?view=researcher');
  const p1 = await context.newPage(); await p1.goto('/?speed=4'); await ready(p1);
  const s1 = (await snapshot(p1)).meta.sessionId;
  await expect(researcher.getByTestId('bound-session')).toHaveText(s1, { timeout: 15_000 });
  // a second passenger window cannot start a session
  const p2 = await context.newPage(); await p2.goto('/');
  await expect(p2.getByTestId('passenger-blocked')).toHaveAttribute('data-state', 'busy', { timeout: 10_000 });
  await expect(researcher.getByTestId('ignored-sessions')).toHaveCount(0);
  await expect(researcher.getByTestId('bound-session')).toHaveText(s1);
  await p2.close();
  // commands reach the bound session and its visible attempt
  await p1.bringToFront();
  await p1.getByRole('button', { name: 'Empezar' }).click();
  await expect(researcher.getByTestId('attempt-state')).toHaveAttribute('data-status', 'open');
  await researcher.getByRole('button', { name: 'Marcar ayuda' }).click();
  await expect(researcher.getByTestId('command-result')).toContainText(`aplicada a ${s1}`);
  expect((await snapshot(p1)).attempt.helps).toBe(1);
  // reloading the passenger starts a NEW session; the researcher rebinds and archives the previous one
  await p1.reload(); await ready(p1);
  await expect.poll(async () => (await snapshot(p1)).meta.sessionId, { timeout: 15_000 }).not.toBe(s1);
  const s2 = (await snapshot(p1)).meta.sessionId;
  await expect(researcher.getByTestId('bound-session')).toHaveText(s2, { timeout: 15_000 });
  await expect(researcher.getByTestId('session-switch')).toContainText(s1);
  await expect(researcher.getByTestId('session-switch')).toContainText('se cerró o recargó');
  await expect(researcher.getByTestId('archived-sessions')).toContainText(s1);
  await expect(researcher.getByTestId('archived-sessions')).toContainText('sesión completa'); // full session handed over on pagehide
  await expect(researcher.getByTestId('attempt-state')).toHaveAttribute('data-status', 'not_started');
  await expect(researcher.getByTestId('events')).not.toContainText('moderator.help_given'); // events shown belong to s2
  await p1.getByRole('button', { name: 'Empezar' }).click();
  await researcher.getByRole('button', { name: 'Marcar abandono' }).click();
  await expect(researcher.getByTestId('command-result')).toContainText(`aplicada a ${s2}`);
  expect((await snapshot(p1)).attempt).toMatchObject({ attempt: 1, outcome: 'abandoned', helps: 0 });
  await researcher.screenshot({ path: 'docs/screenshots/b3-researcher-session-switch.png' });
});

test('closing the passenger window: the researcher can download that last session without opening another window', async ({ context }) => {
  const researcher = await context.newPage(); await researcher.goto('/?view=researcher');
  const page = await context.newPage(); await page.goto('/?speed=8'); await ready(page);
  const sessionId = (await snapshot(page)).meta.sessionId;
  await expect(researcher.getByTestId('bound-session')).toHaveText(sessionId, { timeout: 15_000 });
  await startGuideTo(page, 'Mostrador A');
  await expect.poll(async () => (await snapshot(page)).robot.state, { timeout: 60_000 }).toBe('arrived');
  await page.close({ runBeforeUnload: true }); // fires pagehide → the full session is handed to the researcher
  const closed = researcher.getByTestId('session-closed');
  await expect(closed).toBeVisible({ timeout: 10_000 });
  await expect(closed).toHaveAttribute('data-complete', 'yes');
  await expect(closed).toContainText('La ventana del pasajero se cerró');
  await expect(researcher.getByTestId('archived-sessions')).toHaveCount(0); // no other window was opened
  const [download] = await Promise.all([researcher.waitForEvent('download'), researcher.getByTestId('download-last-session').click()]);
  expect(download.suggestedFilename()).toContain(sessionId);
  expect(download.suggestedFilename()).not.toContain('PARCIAL');
  const session = JSON.parse(readFileSync((await download.path())!, 'utf8')) as ExportedSession;
  expect(session.schema).toBe('airport-hri-lab/session@0.3');
  expect(session.meta.sessionId).toBe(sessionId);
  expect(session.attempts.at(-1)).toMatchObject({ attempt: 1, status: 'open', guideRequestedFor: 'CK-A' });
  expect(session.events.map((e) => e.type)).toEqual(expect.arrayContaining(['participant.task_accepted', 'robot.guide_started', 'robot.arrived']));
  expect(session.poses.length).toBeGreaterThan(20);
  await researcher.screenshot({ path: 'docs/screenshots/b3-researcher-session-closed.png' });
});

test('hidden passenger window: after a 12 s stall the simulation catches up, and both clocks are exported (D-019)', async ({ page }) => {
  // Headless Chrome does not mark background tabs as hidden; it only throttles them (~2.5 frames/s, handled by the timer
  // fallback). This test reproduces the WORST case: the window is reported hidden and its main thread gets no frame and
  // no timer at all for 12 s (blocked), as with intensive background throttling. Then it becomes visible again.
  await page.goto('/'); await ready(page);
  await startGuideTo(page, 'Mostrador A');
  const setHidden = (hidden: boolean) => page.evaluate((h) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (h ? 'hidden' : 'visible') });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
  await setHidden(true);
  await page.evaluate(() => { const t = performance.now(); while (performance.now() - t < 12_000) { /* no frames, no timers */ } });
  await page.waitForTimeout(300);
  await setHidden(false);
  await page.waitForTimeout(500);
  const s = await exportSession(page);
  const hid = s.events.find((e) => e.type === 'system.visibility_changed' && e.data['hidden'] === true)!;
  const back = s.events.find((e) => e.type === 'system.visibility_changed' && e.data['hidden'] === false && e.seq > hid.seq)!;
  expect(hid, 'hidden event').toBeTruthy(); expect(back, 'visible event').toBeTruthy();
  const realHidden = back.t_real - hid.t_real, simHidden = back.t_elapsed - hid.t_elapsed;
  console.log(`realHidden=${realHidden} simHidden=${simHidden}`);
  expect(realHidden).toBeGreaterThan(11_500);
  expect(Math.abs(simHidden - realHidden)).toBeLessThan(1000);
  const gap = s.events.find((e) => e.type === 'system.time_gap' && e.seq > hid.seq && e.seq < back.seq);
  expect(gap?.data).toMatchObject({ capped: false });
  expect(gap!.data['realGapMs'] as number).toBeGreaterThan(11_000);
  expect(s.poses.filter((p) => p.t > hid.t_elapsed && p.t < back.t_elapsed).length).toBeGreaterThan(50); // the robot moved during the gap
  expect(s.meta.timeModel).toMatch(/t_real/);
});

test('observing the robot does not move the passenger, and keyboard movement does (M-8)', async ({ page }) => {
  await page.goto('/?speed=4');
  await startGuideTo(page, 'Mostrador A');
  const before = (await snapshot(page)).passenger.position;
  await page.getByTestId('camera-toggle').click();
  await expect(page.getByText('Observando al robot')).toBeVisible();
  await page.keyboard.down('KeyW'); await page.waitForTimeout(800); await page.keyboard.up('KeyW');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'docs/screenshots/b3-observe-robot.png' });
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
  await startGuideTo(page, 'Mostrador A');
  await expect.poll(async () => (await snapshot(page)).robot.state, { timeout: 60_000 }).toBe('arrived');
  const notice = researcher.getByTestId('arrival-notice');
  await expect(notice).toHaveAttribute('data-kind', 'robot_arrived_passenger_away');
  await expect(notice).toContainText('El robot ha llegado al Mostrador A');
  await expect(notice).toHaveText(/El pasajero está a 3\d,\d m de su zona de espera \(necesita 3,0 s dentro\)\. El intento sigue abierto\./);
  await expect(researcher.getByTestId('attempt-state')).toHaveAttribute('data-status', 'open');
  await expect(researcher.getByTestId('passenger-pos')).toContainText('(44.0, 54.0)');
  await expect(researcher.getByTestId('events')).toContainText('robot.arrived');
  await researcher.waitForTimeout(800);
  await researcher.screenshot({ path: 'docs/screenshots/b3-researcher-robot-arrived.png' });
  await researcher.getByRole('button', { name: 'Marcar abandono' }).click();
  await expect(researcher.getByTestId('attempt-state')).toHaveAttribute('data-outcome', 'abandoned');
  await expect(page.getByText('Tarea finalizada')).toBeVisible();
});

test('view from the AC-2 entrance bridge into the check-in hall (plan v2)', async ({ page }) => {
  await page.goto('/'); await ready(page);
  await page.getByRole('button', { name: 'Empezar' }).click();
  await page.keyboard.down('KeyS'); await page.waitForTimeout(4500); await page.keyboard.up('KeyS'); // walk back onto the bridge
  const s = await snapshot(page);
  expect(s.passenger.position.x).toBeGreaterThan(41.5); expect(s.passenger.position.x).toBeLessThan(46.5);
  expect(s.passenger.position.y).toBeGreaterThan(57); // on the AC-2 bridge, beyond the hall's south wall
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'docs/screenshots/b3-view-from-AC-2.png' });
});

test('the kiosk is unusable from far away', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Empezar' }).click();
  await page.keyboard.down('KeyS'); await page.waitForTimeout(2500); await page.keyboard.up('KeyS');
  await page.keyboard.down('KeyA'); await page.waitForTimeout(1000); await page.keyboard.up('KeyA');
  await page.keyboard.down('KeyW'); await page.waitForTimeout(3000); await page.keyboard.up('KeyW');
  await expect(page.getByTestId('kiosk-out-of-range')).toBeVisible();
});
