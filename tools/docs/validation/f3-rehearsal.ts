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
//   - the five interfaces (passenger, researcher, operator C09, replay C10, inspection C01), each through an element of
//     its own, and the check-in scenario start, as screenshots.
// F.3.1 (Codex review of F.3, F3R-15…F3R-17, and the URLs of the defense guide): the export must carry the automated-test
// flag, the session schema and the closed attempt; the replayed attempt must equal the live one field by field; each
// interface is recognized by its own element (operator heading, the 32 links of the inspection catalogue, the replay
// controls, the researcher's attempt outcome); the check-in destinations are its own and the A/B ones stay apart. Then
// every URL of docs/DEFENSE_GUIDE.md is opened and its effect read from the application (conditions, scenario, view),
// combinations with «?» and «&» included, and adaptive following is checked by its BEHAVIOR: with ?following=adaptive the
// robot stops to wait for a passenger who stays behind; with fixed guiding it does not.
// The movement helpers are a copy of those of the frozen E2E suite (tests/e2e/a11yHelpers.ts of 7976663: snapshot,
// ready, walkTowards, robotPos, zoneOf); importing that file would load a second @playwright/test, which Playwright refuses.
// Usage: node --no-warnings tools/docs/validation/f3-rehearsal.ts --clone <clean clone> --out <evidence folder> [--base http://127.0.0.1:4173]
import { chromium, type Page } from '@playwright/test';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkinIsolated, exportOk, inspectionOk, operatorOk, replayControlsOk, replaySame } from './f3-checks.ts';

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
  const outcomeAttr = await researcher.getByTestId('attempt-state').getAttribute('data-outcome'), commitAttr = await researcher.getByTestId('build-identity').getAttribute('data-commit');
  check('researcher view: attempt-state carries the outcome success_independent; build identity of 7976663', outcomeAttr === 'success_independent' && /^7976663/.test(commitAttr ?? '') && /7976663/.test(shown['build-identity']!), { shown, eventRows, outcomeAttr, commitAttr });
  // export (the backup session of the defense)
  const [download] = await Promise.all([researcher.waitForEvent('download'), researcher.getByRole('button', { name: 'Exportar JSON' }).click()]);
  const backup = join(OUT, 'defense-backup-session-ab.json'); copyFileSync((await download.path())!, backup);
  const exp = JSON.parse(readFileSync(backup, 'utf8')) as { schema: string; meta: { sessionId: string; appVersion: string; build?: { commit: string; treeClean: boolean | null; builtAtUtc?: string }; conditions?: { following: string; collisions: string; control: string; channel: string }; automatedTest?: boolean; participantId?: string }; events: Array<{ type: string; attempt: number }>; attempts?: Array<{ attempt: number; outcome: string | null; errors: number; helps: number; status?: string }> };
  check('export: schema session@0.2, build of 7976663 (clean tree), meta.automatedTest = true, attempt 1 closed success_independent with 0 errors and 0 helps, its events', exportOk(exp as never), { schema: exp.schema, meta: exp.meta, attempts: exp.attempts, events: exp.events.length, file: download.suggestedFilename() });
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
    const same = replaySame(m, { kiosk: f.kiosk, view: view ?? '', title, robot: f.robot, attempt: f.attempt, rx: f.rx, ry: f.ry, px: f.px, py: f.py }); // the whole attempt, field by field (F3R-16)
    rows.push({ moment: m.label, t: m.t, screen: [m.kiosk, f.kiosk], view: [m.view, view], title: [m.title, title], robot: [m.robot, f.robot], attempt: [m.attempt, f.attempt], robotDeltaM: +dR.toFixed(3), passengerDeltaM: +dP.toFixed(3), same });
  }
  check(`replay: the ${moments.length} live moments are rebuilt (screen, view, title, robot state, the whole attempt object; poses ≤ 0.3 m)`, rows.every((x) => x.same), rows);
  // ×1: the replay never runs ahead of the real time measured between the two clicks (as replay.spec.ts:21 of 7976663);
  // F.3.1: a fixed upper bound of 2200 ms ignored the latency of the clicks
  await seek(0); const real0 = Date.now(); await r.getByTestId('replay-play').click(); await r.waitForTimeout(2000); await r.getByTestId('replay-play').click(); const realMs = Date.now() - real0;
  const tPlay = Number(await r.getByTestId('replay-time').getAttribute('data-t')); await r.waitForTimeout(800);
  const tPaused = Number(await r.getByTestId('replay-time').getAttribute('data-t'));
  await r.getByTestId('replay-next').click(); const tNext = await poll(async () => Number(await r.getByTestId('replay-time').getAttribute('data-t')), (v) => v > tPaused);
  check('replay: play advances at ×1 (never ahead of the real clock), pause holds, «next mark» jumps forward', tPlay > 1000 && tPlay <= realMs + 100 && tPaused === tPlay && tNext > tPaused, { tPlay, realMs, tPaused, tNext });
  await shot(r, 'replay-isometric');
  // the other interfaces, each by an element of its own, and the check-in start (F3R-17)
  const replayControls = await Promise.all(['replay-play', 'replay-next', 'replay-prev', 'replay-time'].map((id) => r.getByTestId(id).count()));
  check('replay view: its own controls (play, next and previous event, time) are present', replayControlsOk(replayControls), { replayControls });
  const op = await context.newPage(); await op.goto(`${BASE}/?view=operator`); await op.waitForTimeout(2500); await shot(op, 'operator');
  const opHeading = ((await op.locator('h1').first().textContent()) ?? '').trim(), opNotWizard = await op.getByTestId('operator-not-wizard').count();
  check('operator view: heading «Operador · C09 Mago de Oz»; it reports that the connected session is not in C09 mode', operatorOk(opHeading, opNotWizard), { opHeading, opNotWizard });
  const ins = await context.newPage(); await ins.goto(`${BASE}/?view=inspect`); await ins.waitForTimeout(3000); await shot(ins, 'inspect');
  const insLinks = await ins.getByTestId('inspect-link').count(), insIndex = await ins.getByTestId('inspect-index').count();
  check('inspection view: the catalogue index with its 32 state links', inspectionOk(insIndex, insLinks), { insIndex, insLinks });
  const abDest = (await H.snapshot(page)).destinations.map((d) => d.counterId);
  const other = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const ck = await other.newPage(); await ck.goto(`${BASE}/?scenario=facturacion&participant=ENSAYO-F3-CK&test=automated`); await H.ready(ck); await ck.waitForTimeout(3000);
  const ckSnap = await H.snapshot(ck); await shot(ck, 'passenger-checkin-start');
  const ckDest = ckSnap.destinations.map((d) => d.counterId);
  check('check-in scenario: its own destinations (flights ZM 2041, ZM 2043, ZK 1187) and none of A/B; the A/B session has CK-A and CK-B and no flight', checkinIsolated(ckDest, abDest), { checkin: ckDest, ab: abDest });
  await other.close();
  // the URLs of the defense guide, read from the application (F.3.1, guide fix)
  type Cond = { following: string; collisions: string; control: string; channel: string };
  const openUrl = async (path: string) => {
    const c = await browser.newContext({ viewport: { width: 1440, height: 900 } }), pg = await c.newPage();
    const resp = await pg.goto(`${BASE}${path}`); await pg.waitForTimeout(1500);
    const hri = await pg.evaluate(() => Boolean((window as unknown as { __hri?: unknown }).__hri));
    const snap = hri ? await pg.evaluate(() => (window as unknown as { __hri: { snapshot: () => { meta: { conditions: Cond }; destinations: Array<{ counterId: string }> } } }).__hri.snapshot()) : null;
    const mark = async (id: string) => pg.getByTestId(id).count();
    // read an element only if it is there (textContent/getAttribute would otherwise wait for it)
    const textOf = async (l: ReturnType<typeof pg.locator>) => ((await l.count()) ? ((await l.first().textContent()) ?? '').trim() : '');
    const bar = pg.getByTestId('inspect-bar');
    const res = { path, status: resp?.status() ?? null, search: new URL(pg.url()).search, conditions: snap?.meta.conditions ?? null, destinations: snap?.destinations.map((d) => d.counterId) ?? null,
      views: { conn: await mark('conn'), replayFile: await mark('replay-file'), inspectIndex: await mark('inspect-index'), inspectBar: await mark('inspect-bar'), operatorHeading: await textOf(pg.locator('h1')), wizardError: await textOf(pg.getByTestId('wizard-config-error')) },
      inspectState: (await bar.count()) ? await bar.getAttribute('data-state') : null };
    await c.close(); return res;
  };
  const urls = [
    { path: '/', expect: (u: Awaited<ReturnType<typeof openUrl>>) => u.conditions?.following === 'fixed' && u.conditions.collisions === 'off' && u.conditions.control === 'scripted' && !!u.destinations?.includes('CK-A') },
    { path: '/?following=adaptive', expect: (u: Awaited<ReturnType<typeof openUrl>>) => u.conditions?.following === 'adaptive' && u.conditions.collisions === 'off' },
    { path: '/?collisions=on', expect: (u: Awaited<ReturnType<typeof openUrl>>) => u.conditions?.following === 'fixed' && u.conditions.collisions === 'on' },
    { path: '/?following=adaptive&collisions=on', expect: (u: Awaited<ReturnType<typeof openUrl>>) => u.conditions?.following === 'adaptive' && u.conditions.collisions === 'on' },
    { path: '/?scenario=facturacion', expect: (u: Awaited<ReturnType<typeof openUrl>>) => !!u.destinations?.includes('ZM2041') && u.conditions?.following === 'fixed' },
    { path: '/?scenario=facturacion&following=adaptive&collisions=on', expect: (u: Awaited<ReturnType<typeof openUrl>>) => !!u.destinations?.includes('ZM2041') && u.conditions?.following === 'adaptive' && u.conditions.collisions === 'on' },
    { path: '/?mode=wizard', expect: (u: Awaited<ReturnType<typeof openUrl>>) => u.conditions?.control === 'wizard' && u.conditions.following === 'fixed' },
    { path: '/?mode=wizard&following=adaptive', expect: (u: Awaited<ReturnType<typeof openUrl>>) => u.conditions === null && /Configuración no válida para el modo C09/.test(u.views.wizardError) },
    { path: '/?view=researcher', expect: (u: Awaited<ReturnType<typeof openUrl>>) => u.views.conn === 1 },
    { path: '/?view=operator', expect: (u: Awaited<ReturnType<typeof openUrl>>) => u.views.operatorHeading === 'Operador · C09 Mago de Oz' },
    { path: '/?view=replay', expect: (u: Awaited<ReturnType<typeof openUrl>>) => u.views.replayFile === 1 },
    { path: '/?view=inspect', expect: (u: Awaited<ReturnType<typeof openUrl>>) => u.views.inspectIndex === 1 },
    { path: '/?view=inspect&state=ST-07', expect: (u: Awaited<ReturnType<typeof openUrl>>) => u.inspectState === 'ST-07' },
    // the form the guide used to give: without «?» the parameter is not read (a path, not a query)
    { path: '/&following=adaptive', expect: (u: Awaited<ReturnType<typeof openUrl>>) => u.search === '' && u.conditions?.following === 'fixed' },
  ];
  const urlRows: Array<Record<string, unknown>> = [];
  for (const u of urls) { const res = await openUrl(u.path); urlRows.push({ ...res, ok: u.expect(res) }); }
  check(`guide URLs: ${urls.length} URLs opened, each with the effect read from the application (conditions, scenario, view)`, urlRows.every((x) => x.ok), urlRows);
  // adaptive following by its behavior: the passenger stays where it is after «Guíame»
  const behind = async (query: string, waitMs: number) => {
    const c = await browser.newContext({ viewport: { width: 1440, height: 900 } }), pg = await c.newPage();
    await pg.goto(`${BASE}/${query}${query.includes('?') ? '&' : '?'}participant=ENSAYO-F3.1&test=automated`); await H.ready(pg);
    for (const b of ['Empezar', 'Pedir ayuda', 'Mostrador A', 'Guíame']) await pg.getByRole('button', { name: b }).click();
    const seen = new Set<string>(); let maxDist = 0, screen: string | null = null; const t0b = Date.now();
    while (Date.now() - t0b < waitMs) {
      const sn = await H.snapshot(pg) as SnapH & { follow?: { mode?: string } };
      seen.add(sn.robot.state); maxDist = Math.max(maxDist, Math.hypot(sn.robot.position.x - sn.passenger.position.x, sn.robot.position.y - sn.passenger.position.y));
      if (sn.robot.state === 'waiting_passenger') {
        // the panel redraws on the next publish (≤ 100 ms), as in the E2E suite: wait for the screen of the current state
        screen = await poll(() => pg.getByTestId('kiosk').getAttribute('data-screen'), (v) => v === 'follow_wait', 3_000).catch(async () => pg.getByTestId('kiosk').getAttribute('data-screen'));
        await shot(pg, `behind-${query.includes('adaptive') ? 'adaptive' : 'fixed'}`); break;
      }
      await new Promise((res) => setTimeout(res, 200));
    }
    const conditions = (await pg.evaluate(() => (window as unknown as { __hri: { snapshot: () => { meta: { conditions: Cond } } } }).__hri.snapshot().meta.conditions));
    await c.close(); return { query, conditions, statesSeen: [...seen], waited: seen.has('waiting_passenger'), kioskScreen: screen, maxDistanceM: +maxDist.toFixed(2), observedMs: Date.now() - t0b };
  };
  const adaptive = await behind('?following=adaptive', 30_000), fixed = await behind('', 20_000);
  check('adaptive following by behavior: with ?following=adaptive the robot stops in waiting_passenger («Te espero aquí» screen) when the passenger stays behind; with fixed guiding it goes on beyond 6 m without waiting', adaptive.waited && adaptive.kioskScreen === 'follow_wait' && adaptive.conditions.following === 'adaptive' && !fixed.waited && fixed.maxDistanceM > 6 && fixed.conditions.following === 'fixed', { adaptive, fixed });
  writeFileSync(join(OUT, 'rehearsal.json'), JSON.stringify({ note: 'F.3.4 functional rehearsal (checks hardened in F.3.1) on the production build of a clean clone of 7976663 (vite preview), headed Google Chrome. The backup session was produced by this automated run (meta.automatedTest), not by a participant.', base: BASE, startedAt: t0, finishedAt: new Date().toISOString(), webglRenderer: renderer, robotStates: states, researcherShown: shown, researcherEventRows: eventRows, researcherTimingEvents: timing?.events?.length ?? null, exported: { file: 'defense-backup-session-ab.json', schema: exp.schema, sessionId: exp.meta.sessionId, appVersion: exp.meta.appVersion, build: exp.meta.build, conditions: exp.meta.conditions, automatedTest: exp.meta.automatedTest, events: exp.events.length }, replay: rows, guideUrls: urlRows, adaptiveBehavior: { adaptive, fixed }, checks, passed: checks.every((c) => c.ok) }, null, 2) + '\n');
} finally { await browser.close(); }
console.log(checks.every((c) => c.ok) ? 'REHEARSAL OK' : 'REHEARSAL FAILED');
if (!checks.every((c) => c.ok)) process.exitCode = 1;
