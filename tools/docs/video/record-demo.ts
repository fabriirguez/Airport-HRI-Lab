// Demonstration video · step 1 of 2: records the technical demonstration on the frozen version (tag final-2026-12-11,
// 7976663): the production build of a clean clone, served by `vite preview`, opened in headed Google Chrome (real GPU)
// with a 1280 × 720 CSS viewport emulated at device pixel ratio 1.5 (Playwright's deviceScaleFactor; Chrome's own zoom
// setting is not used). Every frame is then 1920 × 1080 pixels, the WebGL canvas draws 1920 × 1080, and the researcher
// and replay panels stay legible on video: the rendering of a 150 % zoom on a 1920 × 1080 screen. The passenger is driven by this script (keyboard and the buttons of the
// robot screen, as in validation/f3-rehearsal.ts), with ?test=automated, so the exported session carries
// meta.automatedTest = true: no participant takes part.
// Four takes of the page in front, as JPEG frames with their timestamps. Three are the screencast of Chrome (DevTools
// Protocol). The researcher take is a sequence of page screenshots (about 20 per second): its window is brought back to
// the front after the others were opened, and Chrome then screencasts only the visible part of it (1282 × 713 of its
// 1280 × 720 layout), while a page screenshot gives the whole 1920 × 1080.
//   - passenger: task card, «Empezar», a look around the terminal, the robot Compañero, the counter selection
//     (Pedir ayuda → Mostrador A → Guíame), the guiding at ×1, the arrival and the wait zone (the passenger turns to the
//     robot while it waits), the success screen;
//   - researcher: the researcher view with the closed attempt, then «Exportar JSON»;
//   - json: the downloaded file, as Chrome's JSON viewer shows it, with a CSS zoom of 110 % on that viewer page (not on
//     the simulator) so that it reads on video;
//   - replay: ?view=replay with that file: isometric view (its default), passenger view, playback at ×4 and the jumps
//     between events.
// Named marks (epoch seconds, the clock of the frame timestamps) place the titles in step 2 (compose-demo.ts).
// Writes <out>/takes/<take>/*.jpg, <out>/session.json (the export) and <out>/recording.json.
// Usage: node --no-warnings tools/docs/video/record-demo.ts --out <folder> [--base http://127.0.0.1:4173]
import { chromium, type Page } from '@playwright/test';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, statfsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const arg = (k: string, d?: string) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1]! : d; };
const OUT = arg('--out')!, BASE = arg('--base', 'http://127.0.0.1:4173')!, PARTICIPANT = 'DEMO-VIDEO';
if (!OUT) throw new Error('usage: --out <folder>');
type Vec = { x: number; y: number };
type Snap = { t: number; kiosk: string; attempt: { attempt: number; status: string; outcome: string | null; errors: number; helps: number }; robot: { state: string; position: Vec }; passenger: { position: Vec; heading: number; inZoneOf: string | null }; destinations: Array<{ counterId: string; waitZone: { shape: { cx: number; cy: number } } }> };
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const snapshot = (p: Page) => p.evaluate(() => (window as unknown as { __hri: { snapshot: () => unknown } }).__hri.snapshot() as Snap);
async function poll<T>(f: () => Promise<T>, ok: (v: T) => boolean, ms = 15_000): Promise<T> {
  const t0 = Date.now();
  for (;;) { const v = await f(); if (ok(v)) return v; if (Date.now() - t0 > ms) throw new Error(`poll: last value ${JSON.stringify(v)}`); await sleep(100); }
}

// ── keyboard driving: keys are held while needed and released on change, so that the motion on screen is continuous
// (the E2E helper taps W and A/D every 40 ms, which is enough for a test but reads as stutter on video)
async function drive(page: Page, step: (s: Snap) => { turn: number; forward: boolean; done: boolean }, maxMs: number) {
  const held = new Set<string>();
  const set = async (k: string, on: boolean) => { if (on && !held.has(k)) { await page.keyboard.down(k); held.add(k); } else if (!on && held.has(k)) { await page.keyboard.up(k); held.delete(k); } };
  const t0 = Date.now();
  try {
    for (;;) {
      const s = await snapshot(page), c = step(s);
      if (c.done) return s;
      if (Date.now() - t0 > maxMs) throw new Error(`drive: not done after ${maxMs} ms (robot ${s.robot.state})`);
      await set('KeyD', c.turn > 0); await set('KeyA', c.turn < 0); await set('KeyW', c.forward);
      await sleep(25);
    }
  } finally { for (const k of [...held]) await page.keyboard.up(k); }
}
/** heading error to a point, with hysteresis: start turning above 0.12 rad, stop below 0.05 rad */
const steer = (s: Snap, t: Vec, turning: { on: boolean }) => {
  const e = wrap(Math.atan2(t.y - s.passenger.position.y, t.x - s.passenger.position.x) - s.passenger.heading);
  turning.on = turning.on ? Math.abs(e) > 0.05 : Math.abs(e) > 0.12;
  return { e, turn: turning.on ? Math.sign(e) : 0 };
};
/** walk towards a moving or fixed target, holding W while farther than `keep` m and roughly facing it */
const walkTowards = (page: Page, target: (s: Snap) => Vec, done: (s: Snap) => boolean, keep: number, maxMs = 120_000) => {
  const turning = { on: false };
  return drive(page, (s) => {
    const t = target(s), { e, turn } = steer(s, t, turning), d = Math.hypot(t.x - s.passenger.position.x, t.y - s.passenger.position.y);
    return { turn, forward: d > keep && Math.abs(e) < 0.5, done: done(s) };
  }, maxMs);
};
/** turn in place to an absolute heading */
const turnTo = (page: Page, heading: number) => drive(page, (s) => { const e = wrap(heading - s.passenger.heading); return { turn: Math.sign(e), forward: false, done: Math.abs(e) < 0.04 }; }, 15_000);

// ── recording: the screencast of one page; each frame is written with the swap timestamp that Chrome gives it
type Frame = { file: string; ts: number };
const takes: Array<{ name: string; mode: string; frames: Frame[]; startedAt: number; stoppedAt: number }> = [];
const marks: Array<{ name: string; take: string; t: number }> = [];
let current = '';
const mark = (name: string) => { marks.push({ name, take: current, t: Date.now() / 1000 }); console.log(`  mark ${current}/${name}`); };
async function record(page: Page, name: string, mode: 'screencast' | 'screenshots' = 'screencast') {
  const dir = join(OUT, 'takes', name); mkdirSync(dir, { recursive: true });
  const frames: Frame[] = [];
  current = name; const startedAt = Date.now() / 1000;
  if (mode === 'screenshots') {
    let on = true;
    const loop = (async () => { while (on) { const t0 = Date.now(); const jpg = await page.screenshot({ type: 'jpeg', quality: 90 }); const file = `${String(frames.length).padStart(6, '0')}.jpg`; writeFileSync(join(dir, file), jpg); frames.push({ file, ts: (t0 + Date.now()) / 2000 }); } })();
    console.log(`take ${name} (screenshots)`);
    return async () => { on = false; await loop; const take = { name, mode, frames, startedAt, stoppedAt: Date.now() / 1000 }; takes.push(take); return take; };
  }
  const cdp = await page.context().newCDPSession(page);
  cdp.on('Page.screencastFrame', (f: { data: string; sessionId: number; metadata: { timestamp?: number } }) => {
    const file = `${String(frames.length).padStart(6, '0')}.jpg`;
    writeFileSync(join(dir, file), Buffer.from(f.data, 'base64'));
    frames.push({ file, ts: f.metadata.timestamp ?? Date.now() / 1000 });
    void cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => undefined);
  });
  // every second compositor frame (about 30 per second, the rate of the video) at JPEG quality 90: about 8 MB per second
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 2 });
  console.log(`take ${name}`);
  return async () => {
    await cdp.send('Page.stopScreencast'); await sleep(200); await cdp.detach();
    const take = { name, mode, frames, startedAt, stoppedAt: Date.now() / 1000 }; takes.push(take); return take;
  };
}

mkdirSync(OUT, { recursive: true });
{ const f = statfsSync(OUT); const free = f.bavail * f.bsize; if (free < 1.2 * 2 ** 30) throw new Error(`only ${(free / 2 ** 30).toFixed(2)} GiB free: the takes need about 1 GiB`); }
const VIEWPORT = { width: 1280, height: 720, deviceScaleFactor: 1.5 };
const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--lang=es-ES'] }); // Chrome's own labels (file input, JSON viewer) in Spanish, as the application
const context = await browser.newContext({ viewport: { width: VIEWPORT.width, height: VIEWPORT.height }, deviceScaleFactor: VIEWPORT.deviceScaleFactor, acceptDownloads: true });
const states: Array<{ t: number; state: string }> = [];
try {
  const researcher = await context.newPage(); await researcher.goto(`${BASE}/?view=researcher`);
  const page = await context.newPage(); await page.goto(`${BASE}/?participant=${PARTICIPANT}&test=automated`); await page.bringToFront();
  await page.waitForFunction(() => Boolean((window as unknown as { __hri?: unknown }).__hri), undefined, { timeout: 20_000 });
  await poll(async () => ((await researcher.getByTestId('conn').textContent()) ?? ''), (v) => /Conectado/.test(v));
  const renderer = await page.evaluate(() => { const c = document.createElement('canvas').getContext('webgl2'); const e = c?.getExtension('WEBGL_debug_renderer_info'); return e && c ? String(c.getParameter(e.UNMASKED_RENDERER_WEBGL)) : 'unknown'; });
  await sleep(2500); // the scene settles before the first frame
  let sampling = true;
  const sampler = (async () => { while (sampling) { try { const s = await snapshot(page); if (states.at(-1)?.state !== s.robot.state) states.push({ t: s.t, state: s.robot.state }); } catch { /* page busy */ } await sleep(150); } })();

  // ── take 1 · passenger
  let stop = await record(page, 'passenger');
  mark('welcome'); await sleep(4500);
  await page.getByRole('button', { name: 'Empezar' }).click(); mark('start'); await sleep(3500);
  const s0 = await snapshot(page), h0 = s0.passenger.heading;
  mark('look'); await turnTo(page, h0 + 0.75); await sleep(700); await turnTo(page, h0 - 0.75); await sleep(700); await turnTo(page, h0); mark('look-end'); await sleep(800);
  mark('approach'); await walkTowards(page, (s) => s.robot.position, (s) => Math.hypot(s.robot.position.x - s.passenger.position.x, s.robot.position.y - s.passenger.position.y) < 1.9, 1.8, 15_000); await sleep(1200);
  mark('select');
  await page.getByRole('button', { name: 'Pedir ayuda' }).click(); await sleep(2400);
  await page.getByRole('button', { name: 'Mostrador A' }).click(); await sleep(2400);
  await page.getByRole('button', { name: 'Guíame' }).click(); mark('guide-request');
  await poll(async () => (await snapshot(page)).robot.state, (v) => v === 'guide'); mark('guide');
  await sleep(1500);
  await walkTowards(page, (s) => s.robot.position, (s) => s.robot.state === 'arrived', 2.2); mark('arrived');
  await walkTowards(page, (s) => { const z = s.destinations.find((d) => d.counterId === 'CK-A')!.waitZone.shape; return { x: z.cx, y: z.cy }; }, (s) => s.passenger.inZoneOf === 'CK-A', 0.3, 30_000); mark('in-zone');
  // in the zone, the passenger turns in place to face the robot during the 3 s wait (it stays in the zone)
  { const s = await snapshot(page); await turnTo(page, Math.atan2(s.robot.position.y - s.passenger.position.y, s.robot.position.x - s.passenger.position.x)); }
  const closed = await poll(async () => (await snapshot(page)).attempt, (a) => a.status === 'closed');
  await poll(async () => page.getByTestId('kiosk').getAttribute('data-view'), (v) => v === 'success'); mark('success');
  await sleep(4000);
  sampling = false; await sampler;
  await stop();

  // ── take 2 · researcher
  await researcher.bringToFront(); await sleep(1200);
  const buildText = ((await researcher.getByTestId('build-identity').textContent()) ?? '').replace(/\s+/g, ' ').trim();
  const buildCommit = await researcher.getByTestId('build-identity').getAttribute('data-commit');
  const outcome = await researcher.getByTestId('attempt-state').getAttribute('data-outcome');
  stop = await record(researcher, 'researcher', 'screenshots');
  mark('panel'); await sleep(9000);
  const [download] = await Promise.all([researcher.waitForEvent('download'), researcher.getByRole('button', { name: 'Exportar JSON' }).click()]);
  mark('export'); const sessionFile = join(OUT, 'session.json'); await download.saveAs(sessionFile); await sleep(3000);
  await stop();
  const exp = JSON.parse(readFileSync(sessionFile, 'utf8')) as { schema: string; meta: { sessionId: string; participantCode: string; sessionType: string; build: { commit: string; treeClean: boolean }; automatedTest?: boolean; conditions?: unknown }; attempts: unknown[]; events: unknown[]; poses: unknown[] };

  // ── take 3 · the exported file as Chrome shows it
  const j = await context.newPage(); await j.goto(`file://${sessionFile}`); await j.evaluate(() => { document.body.style.zoom = '1.1'; }); await sleep(800);
  stop = await record(j, 'json');
  mark('file'); await sleep(4000);
  await j.evaluate(() => window.scrollTo({ top: 520, behavior: 'smooth' })); await sleep(3500);
  await stop(); await j.close();

  // ── take 4 · replay
  const r = await context.newPage(); await r.goto(`${BASE}/?view=replay`); await r.bringToFront(); await sleep(1500);
  stop = await record(r, 'replay');
  mark('empty'); await sleep(1500);
  await r.getByTestId('replay-file').setInputFiles(sessionFile);
  await poll(() => r.getByTestId('replay-time').isVisible(), (v) => v); mark('loaded'); await sleep(2500);
  await r.getByTestId('replay-speed').selectOption('4');
  await r.getByTestId('replay-play').click(); mark('play'); await sleep(6000);
  await r.getByTestId('replay-camera').click(); mark('passenger-view'); await sleep(7000);
  if ((await r.getByTestId('replay-play').getAttribute('aria-pressed')) === 'true') await r.getByTestId('replay-play').click();
  mark('pause'); await sleep(1200);
  for (let k = 0; k < 3; k++) { await r.getByTestId('replay-prev').click(); mark(`prev-${k + 1}`); await sleep(1500); }
  await sleep(1500);
  await stop();

  // the recording is valid only for the frozen build, with a clean tree, an automated test and the closed attempt; the
  // verdict is written into recording.json, and compose-demo.ts refuses a recording without it
  const checks = { build: /^7976663/.test(buildCommit ?? '') && /árbol limpio/.test(buildText), sessionBuild: /^7976663/.test(exp.meta.build.commit) && exp.meta.build.treeClean === true, automatedTest: exp.meta.automatedTest === true, outcome: closed.outcome === 'success_independent' };
  const ok = Object.values(checks).every(Boolean);
  const fps = (f: Frame[]) => { const g = f.slice(1).map((x, i) => x.ts - f[i]!.ts).sort((a, b) => a - b); return { frames: f.length, seconds: +(f.at(-1)!.ts - f[0]!.ts).toFixed(2), fps: +(f.length / (f.at(-1)!.ts - f[0]!.ts)).toFixed(1), p95GapMs: +(g[Math.floor(g.length * 0.95)]! * 1000).toFixed(1), maxGapMs: +(g.at(-1)! * 1000).toFixed(1) }; };
  writeFileSync(join(OUT, 'recording.json'), JSON.stringify({
    note: 'Technical demonstration recorded by tools/docs/video/record-demo.ts on the frozen version; the passenger is driven by the script (?test=automated), no participant takes part.',
    base: BASE, viewport: VIEWPORT, framePixels: { width: 1920, height: 1080 }, chrome: browser.version(), webglRenderer: renderer, recordedAt: new Date().toISOString(),
    build: { shown: buildText, commit: buildCommit }, attempt: closed, researcherOutcome: outcome, robotStates: states,
    session: { file: 'session.json', sha256: createHash('sha256').update(readFileSync(sessionFile)).digest('hex'), schema: exp.schema, sessionId: exp.meta.sessionId, participantCode: exp.meta.participantCode, sessionType: exp.meta.sessionType, build: exp.meta.build, automatedTest: exp.meta.automatedTest ?? null, attempts: exp.attempts.length, events: exp.events.length, poses: exp.poses.length },
    takes: takes.map((t) => ({ name: t.name, mode: t.mode, startedAt: t.startedAt, stoppedAt: t.stoppedAt, ...fps(t.frames), frames: t.frames })), marks,
    checks, passed: ok,
  }, null, 2) + '\n');
  console.log(takes.map((t) => `${t.name}: ${JSON.stringify(fps(t.frames))}`).join('\n'));
  console.log(ok ? 'RECORDING OK' : 'RECORDING: check build, outcome or automatedTest'); if (!ok) process.exitCode = 1;
} finally { await browser.close(); }
