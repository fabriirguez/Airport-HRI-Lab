// Block 10 (F3-4, F3-5, C10, R8): the replay view loads an exported session, plays, pauses and jumps to an instant, and
// rebuilds the same screen and message of the robot panel and the same robot state the live session showed. The
// ORIGINAL moments are captured from a live A/B session at ×1 (passenger + researcher); the file is the JSON the
// researcher downloads; the RECONSTRUCTED moments come from the replay at the same instants. Their comparison is
// written to docs/samples/c10/ for the report (F3-5).
import { test, expect, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync, copyFileSync, readFileSync } from 'node:fs';
import { snapshot, ready, walkTowards, robotPos, zoneOf, expectNoAxeViolations, tabTo } from './a11yHelpers.ts';

type Moment = { label: string; t: number; kiosk: string; view: string; title: string; robot: string; attempt: { attempt: number; status: string; outcome: string | null; errors: number }; rx: number; ry: number; px: number; py: number };
const kioskTitle = (p: Page) => p.locator('[data-testid="kiosk"] h2').textContent();
const capture = async (p: Page, label: string): Promise<Moment> => {
  // the panel redraws on the next publish (≤ 100 ms): wait until the DOM shows the screen of the current snapshot
  await expect.poll(async () => { const k = (await snapshot(p)).kiosk; return (await p.getByTestId('kiosk').getAttribute('data-screen')) === k; }, { timeout: 5_000 }).toBe(true);
  const s = await snapshot(p) as unknown as { t: number; kiosk: string; robot: { state: string; position: { x: number; y: number } }; passenger: { position: { x: number; y: number } }; attempt: Moment['attempt'] };
  return { label, t: s.t, kiosk: s.kiosk, view: (await p.getByTestId('kiosk').getAttribute('data-view'))!, title: (await kioskTitle(p)) ?? '', robot: s.robot.state, attempt: s.attempt, rx: s.robot.position.x, ry: s.robot.position.y, px: s.passenger.position.x, py: s.passenger.position.y };
};
const seek = (p: Page, t: number) => p.evaluate((ms) => (window as unknown as { __hriReplay: { seek: (ms: number) => void } }).__hriReplay.seek(ms), t);
const replayFrame = (p: Page) => p.evaluate(() => { const f = (window as unknown as { __hriReplay: { frame: () => { t: number; fidelity: Record<string, string>; snapshot: { kiosk: string; robot: { state: string; position: { x: number; y: number } }; passenger: { position: { x: number; y: number } }; attempt: Moment['attempt'] } } } }).__hriReplay.frame(); return { t: f.t, fidelity: f.fidelity, kiosk: f.snapshot.kiosk, robot: f.snapshot.robot.state, rx: f.snapshot.robot.position.x, ry: f.snapshot.robot.position.y, px: f.snapshot.passenger.position.x, py: f.snapshot.passenger.position.y, attempt: f.snapshot.attempt }; });

test('original vs reconstructed: an A/B session at ×1 with stop, resume, arrival and success; play, pause and jump in the replay', async ({ page, context }) => {
  test.setTimeout(300_000);
  const researcher = await context.newPage(); await researcher.goto('/?view=researcher');
  await page.goto('/?participant=PRUEBA-AUTOMATICA&test=automated'); await page.bringToFront(); await ready(page);
  await expect(researcher.getByTestId('conn')).toHaveText(/Conectado/, { timeout: 15_000 });
  const moments: Moment[] = [];
  await page.getByRole('button', { name: 'Empezar' }).click();
  moments.push(await capture(page, 'bienvenida'));
  await page.getByRole('button', { name: 'Pedir ayuda' }).click(); moments.push(await capture(page, 'elegir'));
  await page.getByRole('button', { name: 'Mostrador A' }).click(); moments.push(await capture(page, 'confirmar'));
  await page.getByRole('button', { name: 'Guíame' }).click();
  await expect.poll(async () => (await snapshot(page)).robot.state).toBe('guide');
  await page.waitForTimeout(800); moments.push(await capture(page, 'guiando'));
  await page.getByRole('button', { name: 'Detener' }).click();
  await expect.poll(async () => (await snapshot(page)).robot.state).toBe('paused'); moments.push(await capture(page, 'pausa'));
  await page.getByRole('button', { name: 'Reanudar' }).click();
  await expect.poll(async () => (await snapshot(page)).robot.state).toBe('guide');
  await walkTowards(page, robotPos, (s) => s.robot.state === 'arrived', 120_000, 2.2); moments.push(await capture(page, 'robot en destino'));
  await walkTowards(page, (s) => zoneOf(s, 'CK-A'), (s) => s.passenger.inZoneOf === 'CK-A', 30_000, 0.3); moments.push(await capture(page, 'en la zona'));
  await expect.poll(async () => (await snapshot(page)).attempt.status, { timeout: 10_000 }).toBe('closed');
  await expect(page.getByTestId('kiosk')).toHaveAttribute('data-view', 'success'); moments.push(await capture(page, 'éxito'));
  // the file: what the researcher downloads
  await researcher.bringToFront();
  const [download] = await Promise.all([researcher.waitForEvent('download'), researcher.getByRole('button', { name: 'Exportar JSON' }).click()]);
  mkdirSync('docs/samples/c10', { recursive: true });
  const file = 'docs/samples/c10/sesion-ab-prueba-automatica.json'; copyFileSync((await download.path())!, file);
  mkdirSync('test-results/replay', { recursive: true }); writeFileSync('test-results/replay/moments.json', JSON.stringify(moments, null, 2)); // evidence if a comparison fails
  // the replay
  const r = await context.newPage(); await r.goto('/?view=replay'); await r.bringToFront();
  await r.getByTestId('replay-file').setInputFiles(file);
  await expect(r.getByTestId('replay-time')).toBeVisible();
  await expectNoAxeViolations(r, 'replay');
  const rows: Array<Record<string, unknown>> = [];
  for (const m of moments) {
    await seek(r, m.t);
    await expect.poll(async () => Number(await r.getByTestId('replay-time').getAttribute('data-t'))).toBe(Math.round(m.t));
    const f = await replayFrame(r);
    const view = await r.getByTestId('kiosk').getAttribute('data-view'), title = await kioskTitle(r);
    const dRobot = Math.hypot(f.rx - m.rx, f.ry - m.ry), dPass = Math.hypot(f.px - m.px, f.py - m.py);
    rows.push({ momento: m.label, t_ms: m.t, pantalla: { original: m.kiosk, reconstruida: f.kiosk }, vista: { original: m.view, reconstruida: view }, titulo: { original: m.title, reconstruido: title }, robot: { original: m.robot, reconstruido: f.robot }, intento: { original: m.attempt, reconstruido: f.attempt }, desviacion_m: { robot: +dRobot.toFixed(3), pasajero: +dPass.toFixed(3) }, fidelidad_poses: f.fidelity['pose'] });
    expect(f.kiosk, `${m.label}: live ${JSON.stringify(m)} vs replay ${JSON.stringify(f)}`).toBe(m.kiosk); expect(view, m.label).toBe(m.view); expect(title, m.label).toBe(m.title); expect(f.robot, m.label).toBe(m.robot);
    expect(f.attempt, m.label).toMatchObject(m.attempt);
    expect(dRobot, `${m.label}: robot`).toBeLessThanOrEqual(0.3); expect(dPass, `${m.label}: pasajero`).toBeLessThanOrEqual(0.3); // ≤ 0.2 s between samples at ≤ 1.4 m/s
  }
  writeFileSync('docs/samples/c10/comparacion-original-reconstruido.json', JSON.stringify({ archivo: file, nota: 'Momentos capturados en la sesión en vivo (×1) y el mismo instante reconstruido por el reproductor desde el JSON exportado. Las poses del archivo van a 5 Hz: entre muestras se interpolan, de ahí la desviación tolerada de 0,3 m.', momentos: rows }, null, 2));
  // first-person view of a reconstructed moment, for the report
  await seek(r, moments[3]!.t); await r.getByTestId('replay-camera').click(); await r.waitForTimeout(1500);
  await r.screenshot({ path: 'docs/screenshots/b10-reproductor-pasajero.png' });
  await r.getByTestId('replay-camera').click(); await r.waitForTimeout(800);
  await r.screenshot({ path: 'docs/screenshots/b10-reproductor-isometrica.png' });
  // play / pause on the real clock, jump to events
  await seek(r, 0);
  const real0 = Date.now();
  await r.getByTestId('replay-play').click(); await r.waitForTimeout(2000); await r.getByTestId('replay-play').click();
  const realElapsed = Date.now() - real0;
  const t1 = Number(await r.getByTestId('replay-time').getAttribute('data-t'));
  expect(t1).toBeGreaterThan(1000); expect(t1).toBeLessThanOrEqual(realElapsed + 100); // ×1: never ahead of the real clock
  await r.waitForTimeout(800); expect(Number(await r.getByTestId('replay-time').getAttribute('data-t'))).toBe(t1); // paused
  const tOf = async () => Number(await r.getByTestId('replay-time').getAttribute('data-t'));
  await r.getByTestId('replay-next').click();
  await expect.poll(tOf).toBeGreaterThan(t1); const tFirst = await tOf(); // «Empezar», the first mark
  await r.getByTestId('replay-next').click();
  await expect.poll(tOf).toBeGreaterThan(tFirst); const tSecond = await tOf();
  await r.getByTestId('replay-prev').click();
  await expect.poll(tOf).toBeLessThan(tSecond); expect(await tOf()).toBe(tFirst); // back to the previous mark (React commits asynchronously)
  // keyboard: Tab reaches «Reproducir»
  await r.getByTestId('replay-file').focus(); await tabTo(r, /Reproducir|Pausa/, 5); // from the file input, Tab reaches «Reproducir»
});

test('the C09 sample session replays the operator replies and the final explanation; a file of another floorplan is refused', async ({ page }) => {
  await page.goto('/?view=replay');
  await page.getByTestId('replay-file').setInputFiles('docs/samples/c09/sesion-prueba-automatica.json');
  await expect(page.getByTestId('replay-time')).toBeVisible();
  const marks = await page.evaluate(() => (window as unknown as { __hriReplay: { marks: Array<{ label: string; t: number }> } }).__hriReplay.marks);
  const reply = marks.find((m) => m.label === 'Respuesta en pantalla')!;
  await seek(page, reply.t);
  await expect(page.getByTestId('replay-stage')).toHaveAttribute('data-kiosk', 'wizard_reply');
  await expect(page.locator('[data-testid="kiosk"] h2')).toHaveText('Puedo ayudarte a llegar a un mostrador. ¿A qué mostrador quieres ir?');
  await page.screenshot({ path: 'docs/screenshots/b10-reproductor-c09.png' });
  await seek(page, marks.find((m) => m.label === 'Explicación final')!.t);
  await expect(page.getByTestId('debrief')).toBeVisible();
  // another floorplan: refused with the reason
  await page.getByTestId('replay-file').setInputFiles({ name: 'otra.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ schema: 'airport-hri-lab/session@0.2', meta: { scenarioId: 't4-p2-checkin-mission-ab', floorplanId: 'otro', floorplanHash: 'ffff' }, events: [], poses: [] })) });
  await expect(page.getByTestId('replay-error')).toContainText('plano');
  await page.getByTestId('replay-file').setInputFiles({ name: 'no.json', mimeType: 'application/json', buffer: Buffer.from('{"x":1}') });
  await expect(page.getByTestId('replay-error')).toContainText('no es una sesión');
  // review of PR #20: a file of an older version (same floorplan, other interface) loads with its limitation declared
  const sample = JSON.parse(readFileSync('docs/samples/c09/sesion-prueba-automatica.json', 'utf8')) as { meta: Record<string, unknown>; poses: Array<Record<string, unknown>> };
  sample.meta['appVersion'] = '0.2.2-b2'; delete sample.meta['build']; for (const p of sample.poses) delete p['attempt'];
  await page.getByTestId('replay-file').setInputFiles({ name: 'antigua.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(sample)) });
  await expect(page.getByTestId('replay-time')).toBeVisible();
  await expect(page.getByTestId('replay-compat').first()).toContainText('0.2.2-b2');
  await expect(page.getByTestId('replay-compat').first()).toContainText('No son evidencia histórica exacta');
  await expect(page.getByTestId('replay-texts')).toContainText('no comprobados');
  await page.screenshot({ path: 'docs/screenshots/b10-reproductor-version-antigua.png' });
  // review of e468fe5: same identifiers but another configuration (hash) → refused; no hashes → declared unverified
  const c10 = JSON.parse(readFileSync('docs/samples/c10/sesion-ab-prueba-automatica.json', 'utf8')) as { meta: { config: Record<string, unknown> } };
  const tampered = JSON.parse(JSON.stringify(c10)) as typeof c10; tampered.meta.config['scenarioHash'] = 'f'.repeat(64);
  await page.getByTestId('replay-file').setInputFiles({ name: 'otra-config.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(tampered)) });
  await expect(page.getByTestId('replay-error')).toContainText('Reproducción incompatible');
  await expect(page.getByTestId('replay-error')).toContainText('aunque el identificador sea el mismo');
  await expect(page.getByTestId('replay-time')).toHaveCount(0);
  const noHashes = JSON.parse(JSON.stringify(c10)) as { meta: Record<string, unknown> }; delete noHashes.meta['config'];
  await page.getByTestId('replay-file').setInputFiles({ name: 'sin-hashes.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(noHashes)) });
  await expect(page.getByTestId('replay-time')).toBeVisible();
  await expect(page.getByTestId('replay-compat').first()).toContainText('No se ha podido verificar');
  await expect(page.getByTestId('replay-texts')).toContainText('no comprobados');
});
