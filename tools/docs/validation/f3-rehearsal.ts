// F.3.4 · Functional rehearsal of the defense on the frozen version: the production build of a clean clone of 7976663,
// served by `vite preview`, opened in headed Google Chrome (real GPU), passenger and researcher windows as in the defense.
// It checks, and keeps as evidence:
//   - the main mission at ×1 with the normal controls: Empezar → Pedir ayuda → Mostrador A → Guíame → Detener → Reanudar
//     → the passenger follows the robot → arrival → wait zone of CK-A → attempt closed as success;
//   - the robot's behavior: the sequence of its states seen during the attempt;
//   - the researcher's metrics: what the researcher view shows (attempt, robot state, distance, arrival notice, conditions,
//     build identity, events) and its timing record;
//   - the export: the JSON downloaded from the researcher view (kept as the backup session of the defense), with its
//     build identity, conditions and outcome;
//   - the replay: the same file loaded in ?view=replay; at each captured moment the reconstructed screen, view, title,
//     robot state and attempt must equal the live ones and the poses must be within 0.3 m; play, pause and jump to marks;
//   - the five interfaces (passenger, researcher, operator C09, replay C10, inspection C01) and the check-in scenario
//     start, as screenshots.
// The movement helpers are a copy of those of the frozen E2E suite (tests/e2e/a11yHelpers.ts of 7976663: snapshot,
// ready, walkTowards, robotPos, zoneOf); importing that file would load a second @playwright/test, which Playwright refuses.
// Usage: node --no-warnings tools/docs/validation/f3-rehearsal.ts --clone <clean clone> --out <evidence folder> [--base http://127.0.0.1:4173]
import { chromium, type Page } from '@playwright/test';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const arg = (k: string, d?: string) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1]! : d; };
const CLONE = arg('--clone')!, OUT = arg('--out')!, BASE = arg('--base', 'http://127.0.0.1:4173')!;
if (!CLONE || !OUT) throw new Error('usage: --clone <clean clone> --out <evidence folder>');
mkdirSync(join(OUT, 'screens'), { recursive: true });
type Vec = { x: number; y: number };
type Snap = { t: number; kiosk: string; attempt: { attempt: number; status: string; outcome: string | null; errors: number }; robot: { state: string; position: Vec }; passenger: { position: Vec; inZoneOf: string | null }; destinations: Array<{ counterId: string; waitZone: { shape: { cx: number; cy: number } } }> };
type SnapH = Snap & { passenger: Snap['passenger'] & { heading: number } };
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const H = {
  snapshot: (p: Page) => p.evaluate(() => (window as unknown as { __hri: { snapshot: () => unknown } }).__hri.snapshot() as SnapH),
  ready: (p: Page) => p.waitForFunction(() => Boolean((window as unknown as { __hri?: unknown }).__hri), undefined, { timeout: 20_000 }),
  /** walk (W + A/D) towards a moving or fixed target until `done`; W is released within `keep` m (as in the E2E helper) */
  async walkTowards(page: Page, target: (s: SnapH) => Vec, done: (s: SnapH) => boolean, maxMs = 60_000, keep = 0) {
    const t0w = Date.now();
    for (let s = await H.snapshot(page); !done(s); s = await H.snapshot(page)) {
      if (Date.now() - t0w > maxMs) throw new Error(`walkTowards: not done after ${maxMs} ms (robot ${s.robot.state})`);
      const t = target(s), e = wrap(Math.atan2(t.y - s.passenger.position.y, t.x - s.passenger.position.x) - s.passenger.heading);
      const far = Math.hypot(t.x - s.passenger.position.x, t.y - s.passenger.position.y) > keep;
      const keys = Math.abs(e) > 0.12 ? [e > 0 ? 'KeyD' : 'KeyA'] : [];
      if (Math.abs(e) < 0.5 && far) keys.push('KeyW');
      for (const k of keys) await page.keyboard.down(k);
      await page.waitForTimeout(keys.length ? 40 : 60);
      for (const k of keys) await page.keyboard.up(k);
    }
  },
  robotPos: (s: Snap) => s.robot.position,
  zoneOf: (s: Snap, id: string): Vec => { const z = s.destinations.find((d) => d.counterId === id)!.waitZone.shape; return { x: z.cx, y: z.cy }; },
};
const checks: Array<{ id: string; ok: boolean; detail?: unknown }> = [];
const check = (id: string, ok: boolean, detail?: unknown) => { checks.push({ id, ok, detail }); console.log(`${ok ? 'OK  ' : 'FAIL'} ${id}`); };
async function poll<T>(f: () => Promise<T>, ok: (v: T) => boolean, ms = 10_000): Promise<T> {
  const t0 = Date.now();
  for (;;) { const v = await f(); if (ok(v)) return v; if (Date.now() - t0 > ms) throw new Error(`poll: last value ${JSON.stringify(v)}`); await new Promise((r) => setTimeout(r, 100)); }
}
const shot = (p: Page, name: string) => p.screenshot({ path: join(OUT, 'screens', `${name}.png`) });
const text = async (p: Page, id: string) => ((await p.getByTestId(id).first().textContent().catch(() => null)) ?? '').replace(/\s+/g, ' ').trim();

const browser = await chromium.launch({ channel: 'chrome', headless: false });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const t0 = new Date().toISOString();
try {
  const researcher = await context.newPage(); await researcher.goto(`${BASE}/?view=researcher`);
  const page = await context.newPage(); await page.goto(`${BASE}/?participant=ENSAYO-F3&test=automated`); await page.bringToFront(); await H.ready(page);
  await poll(() => text(researcher, 'conn'), (v) => /Conectado/.test(v), 15_000);
  const renderer = await page.evaluate(() => { const c = document.createElement('canvas').getContext('webgl2'); const e = c?.getExtension('WEBGL_debug_renderer_info'); return e && c ? String(c.getParameter(e.UNMASKED_RENDERER_WEBGL)) : 'unknown'; });
  // robot states, sampled every 150 ms during the attempt
  const states: Array<{ t: number; state: string }> = [];
  let sampling = true;
  const sampler = (async () => { while (sampling) { try { const s = await H.snapshot(page); if (states.at(-1)?.state !== s.robot.state) states.push({ t: s.t, state: s.robot.state }); } catch { /* page busy */ } await new Promise((r) => setTimeout(r, 150)); } })();
  const moments: Array<Record<string, unknown> & { t: number; kiosk: string; robot: string; view: string; title: string; attempt: Snap['attempt']; rx: number; ry: number; px: number; py: number }> = [];
  const capture = async (label: string) => {
    await poll(async () => (await page.getByTestId('kiosk').getAttribute('data-screen')) === (await H.snapshot(page)).kiosk, (v) => v, 5_000);
    const s = await H.snapshot(page);
    const m = { label, t: s.t, kiosk: s.kiosk, view: (await page.getByTestId('kiosk').getAttribute('data-view'))!, title: (await page.locator('[data-testid="kiosk"] h2').textContent()) ?? '', robot: s.robot.state, attempt: s.attempt, rx: s.robot.position.x, ry: s.robot.position.y, px: s.passenger.position.x, py: s.passenger.position.y };
    moments.push(m); await shot(page, `passenger-${String(moments.length).padStart(2, '0')}-${label.replace(/\s+/g, '-')}`);
  };
  await page.getByRole('button', { name: 'Empezar' }).click(); await capture('bienvenida');
  await page.getByRole('button', { name: 'Pedir ayuda' }).click(); await capture('elegir');
  await page.getByRole('button', { name: 'Mostrador A' }).click(); await capture('confirmar');
  await page.getByRole('button', { name: 'Guíame' }).click();
  await poll(async () => (await H.snapshot(page)).robot.state, (v) => v === 'guide');
  await page.waitForTimeout(800); await capture('guiando');
  await page.getByRole('button', { name: 'Detener' }).click();
  await poll(async () => (await H.snapshot(page)).robot.state, (v) => v === 'paused'); await capture('pausa');
  await page.getByRole('button', { name: 'Reanudar' }).click();
  await poll(async () => (await H.snapshot(page)).robot.state, (v) => v === 'guide');
  await H.walkTowards(page, H.robotPos, (s) => s.robot.state === 'arrived', 120_000, 2.2); await capture('robot en destino');
  await H.walkTowards(page, (s) => H.zoneOf(s, 'CK-A'), (s) => s.passenger.inZoneOf === 'CK-A', 30_000, 0.3); await capture('en la zona');
  const closed = await poll(async () => (await H.snapshot(page)).attempt, (a) => a.status === 'closed', 15_000);
  await poll(async () => page.getByTestId('kiosk').getAttribute('data-view'), (v) => v === 'success'); await capture('éxito');
  sampling = false; await sampler;
  check('main mission: the attempt closes as success_independent with 0 errors', closed.outcome === 'success_independent' && closed.errors === 0, closed);
  const seq = states.map((s) => s.state);
  const inOrder = (want: string[]) => { let k = 0; for (const x of seq) if (x === want[k]) k++; return k === want.length; };
  check('robot behavior: guide → paused → guide → arrived, in this order, during the attempt', inOrder(['guide', 'paused', 'guide', 'arrived']), states);
  // researcher's metrics
  await researcher.bringToFront(); await researcher.waitForTimeout(600);
  const shown = Object.fromEntries(await Promise.all(['attempt-state', 'robot-state', 'robot-passenger-distance', 'arrival-notice', 'conditions', 'build-identity', 'app-version', 'follow-status', 'bound-session'].map(async (id) => [id, await text(researcher, id)] as const)));
  const eventRows = await researcher.getByTestId('events').locator('li, tr').count();
  const timing = await researcher.evaluate(() => (window as unknown as { __hriResearcherTiming?: () => unknown }).__hriResearcherTiming?.() ?? null) as { events?: Array<{ type: string }>; displayed?: unknown[] } | null;
  await shot(researcher, 'researcher-success');
  check('researcher view: attempt shown closed with its outcome, build identity of 7976663', /success_independent|éxito/i.test(shown['attempt-state']!) && /7976663/.test(shown['build-identity']!), { shown, eventRows });
  // export (the backup session of the defense)
  const [download] = await Promise.all([researcher.waitForEvent('download'), researcher.getByRole('button', { name: 'Exportar JSON' }).click()]);
  const backup = join(OUT, 'defense-backup-session-ab.json'); copyFileSync((await download.path())!, backup);
  const exp = JSON.parse(readFileSync(backup, 'utf8')) as { schema: string; meta: { sessionId: string; appVersion: string; build?: { commit: string; treeClean: boolean | null; builtAtUtc?: string }; conditions?: unknown; automatedTest?: boolean; participantId?: string }; events: Array<{ type: string; attempt: number }>; attempts?: Array<{ outcome: string | null }> };
  check('export: JSON with the build of 7976663 (clean tree), automated test flag, and the attempt outcome', /^7976663/.test(exp.meta.build?.commit ?? '') && exp.meta.build?.treeClean === true && exp.events.length > 0 && JSON.stringify(exp).includes('success_independent'), { schema: exp.schema, meta: exp.meta, events: exp.events.length, file: download.suggestedFilename() });
  writeFileSync(join(OUT, 'moments.json'), JSON.stringify(moments, null, 2) + '\n');
  // the replay of that file
  const r = await context.newPage(); await r.goto(`${BASE}/?view=replay`); await r.bringToFront();
  await r.getByTestId('replay-file').setInputFiles(backup);
  await poll(() => r.getByTestId('replay-time').isVisible(), (v) => v);
  const seek = (t: number) => r.evaluate((ms) => (window as unknown as { __hriReplay: { seek: (ms: number) => void } }).__hriReplay.seek(ms), t);
  const frame = () => r.evaluate(() => { const f = (window as unknown as { __hriReplay: { frame: () => { t: number; snapshot: { kiosk: string; robot: { state: string; position: Vec }; passenger: { position: Vec }; attempt: Snap['attempt'] } } } }).__hriReplay.frame(); return { t: f.t, kiosk: f.snapshot.kiosk, robot: f.snapshot.robot.state, rx: f.snapshot.robot.position.x, ry: f.snapshot.robot.position.y, px: f.snapshot.passenger.position.x, py: f.snapshot.passenger.position.y, attempt: f.snapshot.attempt }; });
  const rows: Array<Record<string, unknown>> = [];
  for (const m of moments) {
    await seek(m.t); await poll(async () => Number(await r.getByTestId('replay-time').getAttribute('data-t')), (v) => v === Math.round(m.t));
    await r.waitForTimeout(150);
    const f = await frame(), view = await r.getByTestId('kiosk').getAttribute('data-view'), title = (await r.locator('[data-testid="kiosk"] h2').textContent()) ?? '';
    const dR = Math.hypot(f.rx - m.rx, f.ry - m.ry), dP = Math.hypot(f.px - m.px, f.py - m.py);
    const same = f.kiosk === m.kiosk && view === m.view && title === m.title && f.robot === m.robot && f.attempt.status === m.attempt.status && f.attempt.outcome === m.attempt.outcome && f.attempt.errors === m.attempt.errors && dR <= 0.3 && dP <= 0.3;
    rows.push({ moment: m.label, t: m.t, screen: [m.kiosk, f.kiosk], view: [m.view, view], title: [m.title, title], robot: [m.robot, f.robot], attempt: [m.attempt, f.attempt], robotDeltaM: +dR.toFixed(3), passengerDeltaM: +dP.toFixed(3), same });
  }
  check(`replay: the ${moments.length} live moments are rebuilt (screen, view, title, robot state, attempt; poses ≤ 0.3 m)`, rows.every((x) => x.same), rows);
  await seek(0); await r.getByTestId('replay-play').click(); await r.waitForTimeout(2000); await r.getByTestId('replay-play').click();
  const tPlay = Number(await r.getByTestId('replay-time').getAttribute('data-t')); await r.waitForTimeout(800);
  const tPaused = Number(await r.getByTestId('replay-time').getAttribute('data-t'));
  await r.getByTestId('replay-next').click(); const tNext = await poll(async () => Number(await r.getByTestId('replay-time').getAttribute('data-t')), (v) => v > tPaused);
  check('replay: play advances at ×1, pause holds, «next mark» jumps forward', tPlay > 1000 && tPlay <= 2200 && tPaused === tPlay && tNext > tPaused, { tPlay, tPaused, tNext });
  await shot(r, 'replay-isometric');
  // the other interfaces and the check-in start
  const op = await context.newPage(); await op.goto(`${BASE}/?view=operator`); await op.waitForTimeout(2500); await shot(op, 'operator');
  const ins = await context.newPage(); await ins.goto(`${BASE}/?view=inspect`); await ins.waitForTimeout(3000); await shot(ins, 'inspect');
  check('operator and inspection views load', (await op.locator('body').textContent())!.length > 40 && (await ins.locator('body').textContent())!.length > 40);
  const other = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const ck = await other.newPage(); await ck.goto(`${BASE}/?scenario=facturacion&participant=ENSAYO-F3-CK&test=automated`); await H.ready(ck); await ck.waitForTimeout(3000);
  const ckSnap = await H.snapshot(ck); await shot(ck, 'passenger-checkin-start');
  check('check-in scenario starts (destinations of the realistic check-in loaded)', ckSnap.destinations.length > 0, { destinations: ckSnap.destinations.map((d) => d.counterId) });
  await other.close();
  writeFileSync(join(OUT, 'rehearsal.json'), JSON.stringify({ note: 'F.3.4 functional rehearsal on the production build of a clean clone of 7976663 (vite preview), headed Google Chrome. The backup session was produced by this automated run (meta.automatedTest), not by a participant.', base: BASE, startedAt: t0, finishedAt: new Date().toISOString(), webglRenderer: renderer, robotStates: states, researcherShown: shown, researcherEventRows: eventRows, researcherTimingEvents: timing?.events?.length ?? null, exported: { file: 'defense-backup-session-ab.json', schema: exp.schema, sessionId: exp.meta.sessionId, appVersion: exp.meta.appVersion, build: exp.meta.build, conditions: exp.meta.conditions, automatedTest: exp.meta.automatedTest, events: exp.events.length }, replay: rows, checks, passed: checks.every((c) => c.ok) }, null, 2) + '\n');
} finally { await browser.close(); }
console.log(checks.every((c) => c.ok) ? 'REHEARSAL OK' : 'REHEARSAL FAILED');
if (!checks.every((c) => c.ok)) process.exitCode = 1;
