// Defense rehearsal benchmark (M-9 / F1-14) on the REAL GPU: headed Google Chrome, passenger + researcher windows open,
// fixed 2-minute mission script at ×1, frame intervals recorded with requestAnimationFrame in BOTH windows.
// Usage: node --no-warnings tools/bench/defense-rehearsal.ts [baseUrl] [runsPerConfig]
// Requires the production build served (npm run build && npx vite preview --port 4173).
import { chromium, type Page, type BrowserContext } from '@playwright/test';
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { loadavg } from 'node:os';
import { execSync } from 'node:child_process';

const BASE = process.argv[2] ?? 'http://127.0.0.1:4173';
const RUNS = Number(process.argv[3] ?? '2');
const ONLY = process.env.BENCH_ONLY; // optional: run only configs whose name contains this text
const OUT = process.env.BENCH_OUT;   // optional: output file name
const DURATION_MS = Number(process.env.BENCH_MS ?? 120_000);
const SCENARIO = process.env.BENCH_SCENARIO ?? 'ab';          // scenario key (?scenario=); 'facturacion' = realistic check-in (D-028)
const CHOICE = process.env.BENCH_CHOICE ?? 'Mostrador A';      // button the passenger presses on the robot's screen
const ZONE_ID = process.env.BENCH_ZONE_ID ?? 'CK-A';          // destination id whose wait zone is the goal (CK-A or ZM2041)
const EXTRA_QUERY = process.env.BENCH_QUERY ?? '';             // extra passenger URL parameters, e.g. '&following=adaptive&collisions=on' (block 7)
// Enhanced G.1 (Master Plan v1.0 §8.3), optional and off by default, so the Academic protocol is unchanged:
// BENCH_RESEARCHER_QUERY: extra researcher URL parameters (e.g. '&probe=frame'); BENCH_CHROME_ARGS: extra Chrome switches
// (e.g. to lift the frame-rate limit for a headroom run). With ?probe=frame the complete-frame statistics are collected.
const RESEARCHER_QUERY = process.env.BENCH_RESEARCHER_QUERY ?? '';
const CHROME_ARGS = (process.env.BENCH_CHROME_ARGS ?? '').split(' ').filter(Boolean);
// Enhanced G.6 (opt-in, off by default so the Academic protocol is unchanged): BENCH_HEADLESS=1 runs without visible windows.
// Draw calls, triangles, programs, memory and the CPU/GPU time of complete frames stay valid; the presentation interval is
// paced by headless Chrome, not by the display, and is NOT comparable with headed runs (recorded in `machine.headless`).
const HEADLESS = process.env.BENCH_HEADLESS === '1';
const CONFIGS = [
  { name: '1920x1080 @ DPR 1', viewport: { width: 1920, height: 1080 }, dpr: 1 },
  { name: 'nativa 1440x932 @ DPR 2 (2880x1864 px)', viewport: { width: 1440, height: 932 }, dpr: 2 },
];
const ZONE_A = { x: 45, y: 16 };
type Vec = { x: number; y: number };
type Snap = { attempt: { status: string; outcome: string | null; attempt: number }; robot: { state: string; position: Vec; path: Vec[] }; passenger: { position: Vec; heading: number; inZoneOf: string | null }; kiosk: string };
/** Timing record exposed by the researcher window (src/apps/shared/researcherTiming.ts). */
type Timing = { received: Array<{ at: number; sentAt: number | null; simT: number; attempt: number; inZoneOf: string | null }>; events: Array<{ at: number; type: string; attempt: number; t_wall: string }>; displayed: Array<{ at: number; kind: string | null; attempt: number | null }> };
type Exported = { schema: string; meta: { sessionId: string; appVersion: string; build?: { commit: string; treeClean: boolean | null }; conditions?: { following: string; collisions: string } }; events: Array<{ type: string; attempt: number; t_elapsed: number; t_wall: string; data: Record<string, unknown> }> };
const timingOf = (p: Page) => p.evaluate(() => (window as unknown as { __hriResearcherTiming?: () => Timing }).__hriResearcherTiming?.() ?? null);
const snap = (p: Page) => p.evaluate(() => (window as unknown as { __hri: { snapshot: () => unknown } }).__hri.snapshot() as Snap);

async function startRecorder(p: Page) {
  await p.evaluate(() => {
    const w = window as unknown as { __frames: number[]; __rec: boolean };
    w.__frames = []; w.__rec = true;
    const f = (t: number) => { if (!w.__rec) return; w.__frames.push(t); requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });
}
async function stopRecorder(p: Page) {
  return p.evaluate(() => { const w = window as unknown as { __frames: number[]; __rec: boolean }; w.__rec = false; return w.__frames; });
}
/** Frame intervals longer than `ms`, with their time relative to t0 (to correlate with scripted actions). */
function slowFrames(frames: number[], t0Perf: number, ms = 50) {
  return frames.slice(1).map((t, i) => ({ atS: +((t - t0Perf) / 1000).toFixed(2), ms: +(t - frames[i]!).toFixed(1) })).filter((f) => f.ms > ms);
}
function stats(frames: number[]) {
  const d = frames.slice(1).map((t, i) => t - frames[i]!).sort((a, b) => a - b);
  const q = (p: number) => d[Math.min(d.length - 1, Math.floor(p * d.length))]!;
  const span = frames[frames.length - 1]! - frames[0]!;
  return { frames: frames.length, seconds: +(span / 1000).toFixed(1), avgFps: +(((frames.length - 1) / span) * 1000).toFixed(1), p50Ms: +q(0.5).toFixed(2), p95Ms: +q(0.95).toFixed(2), p99Ms: +q(0.99).toFixed(2), maxMs: +d[d.length - 1]!.toFixed(1), over33msPct: +((d.filter((x) => x > 33.4).length / d.length) * 100).toFixed(2), over50msPct: +((d.filter((x) => x > 50).length / d.length) * 100).toFixed(2) };
}
async function glRenderer(p: Page) {
  return p.evaluate(() => { const c = document.createElement('canvas').getContext('webgl2'); const e = c?.getExtension('WEBGL_debug_renderer_info'); return e && c ? String(c.getParameter(e.UNMASKED_RENDERER_WEBGL)) : 'unknown'; });
}
// Enhanced G.1: complete-frame statistics of src/scene/enhanced/FrameProbe.tsx (null when the page has no ?probe=frame)
const frameStats = (p: Page, name: string) => p.evaluate((n) => ((window as unknown as { __hriFrameStats?: Record<string, { snapshot(): unknown }> }).__hriFrameStats?.[n]?.snapshot() ?? null), name);
const resetFrameStats = (p: Page, name: string) => p.evaluate((n) => { (window as unknown as { __hriFrameStats?: Record<string, { reset(): void }> }).__hriFrameStats?.[n]?.reset(); }, name);
const renderInfo = (p: Page, name: string) => p.evaluate((n) => (window as unknown as { __hriRenderInfo?: Record<string, () => unknown> }).__hriRenderInfo?.[n]?.() ?? null, name);

/** One guided attempt with the NORMAL keyboard controls (same driver as the E2E full-route test). */
async function guidedAttempt(page: Page, researcher: Page, deadline: number) {
  // dwell check: when the bench first sees the passenger inside WZ-CK-A, and when it first sees the researcher's 'dwelling' notice
  let benchFirstInZoneAt: number | null = null, benchFirstDwellingSeenAt: number | null = null, zoneSamples = 0;
  const done = (status: 'closed' | 'timeout') => ({ status, benchFirstInZoneAt, benchFirstDwellingSeenAt, zoneSamples });
  await page.getByRole('button', { name: 'Empezar' }).click();
  await page.getByRole('button', { name: 'Pedir ayuda' }).click();
  await page.getByRole('button', { name: CHOICE, exact: true }).click();
  await page.getByRole('button', { name: 'Guíame' }).click();
  let k = 1, path: Vec[] = [];
  while (Date.now() < deadline) {
    const s = await snap(page);
    if (s.attempt.status === 'closed') return done('closed');
    if (s.passenger.inZoneOf === ZONE_ID) {
      if (benchFirstInZoneAt === null) benchFirstInZoneAt = await page.evaluate(() => Date.now());
      zoneSamples++;
      const seen = await researcher.evaluate(() => ({ kind: document.querySelector<HTMLElement>('[data-testid="arrival-notice"]')?.dataset['kind'] ?? null, now: Date.now() }));
      if (seen.kind === 'dwelling' && benchFirstDwellingSeenAt === null) benchFirstDwellingSeenAt = seen.now;
    }
    if (s.robot.path.length > 1) path = s.robot.path;
    const P = s.passenger.position, R = s.robot.position, arrived = s.robot.state === 'arrived';
    while (k < path.length && Math.hypot(path[k]!.x - P.x, path[k]!.y - P.y) < 0.8) k++;
    const t = k < path.length ? path[k]! : ZONE_A;
    const tooClose = !arrived && Math.hypot(R.x - P.x, R.y - P.y) < 1.8;
    const d = Math.atan2(t.y - P.y, t.x - P.x) - s.passenger.heading, err = Math.atan2(Math.sin(d), Math.cos(d));
    const near = Math.hypot(ZONE_A.x - P.x, ZONE_A.y - P.y) < 0.4 && k >= path.length;
    const keys: string[] = [];
    if (Math.abs(err) > 0.12) keys.push(err > 0 ? 'KeyD' : 'KeyA');
    if (!tooClose && !near && Math.abs(err) < 0.5) keys.push('KeyW');
    for (const key of keys) await page.keyboard.down(key);
    await page.waitForTimeout(110);
    for (const key of keys) await page.keyboard.up(key);
  }
  return done('timeout');
}

async function runOnce(cfg: (typeof CONFIGS)[number], run: number) {
  const browser = await chromium.launch({ channel: 'chrome', headless: HEADLESS, args: ['--window-position=0,0', '--window-size=1440,900', ...CHROME_ARGS] });
  const loadAvgStart = loadavg().map((x) => +x.toFixed(2));
  const context: BrowserContext = await browser.newContext({ viewport: cfg.viewport, deviceScaleFactor: cfg.dpr, acceptDownloads: true });
  const page = await context.newPage();
  await page.goto(`${BASE}/?participant=BENCH&scenario=${SCENARIO}${EXTRA_QUERY}`);
  await page.waitForFunction(() => Boolean((window as unknown as { __hri?: unknown }).__hri), undefined, { timeout: 20_000 });
  // researcher in its OWN window (popup), as in a session: both views visible and rendering
  const [researcher] = await Promise.all([
    context.waitForEvent('page'),
    page.evaluate((q) => { window.open(`/?view=researcher${q}`, 'researcher', 'popup,width=1000,height=760,left=440,top=80'); }, RESEARCHER_QUERY),
  ]);
  await researcher.setViewportSize({ width: 1000, height: 760 });
  // the popup opens on top; at native size it can fully cover the passenger window, which then stops publishing
  await page.bringToFront();
  await researcher.getByTestId('conn').filter({ hasText: 'Conectado' }).waitFor({ timeout: 30_000 });
  await page.waitForTimeout(3000); // warm-up: shaders, textures
  const env = { passengerRenderer: await glRenderer(page), researcherRenderer: await glRenderer(researcher), passengerVisible: await page.evaluate(() => document.visibilityState), researcherVisible: await researcher.evaluate(() => document.visibilityState) };
  await startRecorder(page); await startRecorder(researcher);
  await resetFrameStats(page, 'passenger'); await resetFrameStats(researcher, 'researcher'); // complete-frame probe (if on): measure from here
  const t0 = Date.now(), deadline = t0 + DURATION_MS;
  const t0PerfP = await page.evaluate(() => performance.now()), t0PerfR = await researcher.evaluate(() => performance.now());
  const log: string[] = [];
  const at = () => `${((Date.now() - t0) / 1000).toFixed(1)} s`;
  let attempts = 0;
  const dwellChecks: Array<Record<string, unknown>> = [];
  while (Date.now() < deadline) {
    attempts++;
    const r = await guidedAttempt(page, researcher, deadline);
    log.push(`attempt ${attempts}: ${r.status} at ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    if (r.status !== 'closed' || Date.now() > deadline - 8000) break;
    // moderator: export and reset from the researcher window, then the next attempt
    const dl = researcher.waitForEvent('download', { timeout: 10_000 }).catch(() => null);
    log.push(`export click at ${at()}`);
    await researcher.getByRole('button', { name: 'Exportar JSON' }).click();
    const download = await dl;
    log.push(`download done at ${at()}`);
    // dwell + version check for THIS attempt and THIS session: the exported JSON, the researcher's timing record and the bench's own samples
    const file = download ? await download.path() : null;
    const exported = file ? (JSON.parse(readFileSync(file, 'utf8')) as Exported) : null;
    const timing = await timingOf(researcher);
    const n = attempts;
    const entered = exported?.events.filter((e) => e.type === 'participant.entered_wait_zone' && e.attempt === n && e.data['counterId'] === ZONE_ID).at(-1) ?? null;
    const enteredWall = entered ? Date.parse(entered.t_wall) : null;
    const after = (x: number | null) => enteredWall === null || x === null || x >= enteredWall - 5;
    const rx = timing?.received.find((x) => x.attempt === n && x.inZoneOf === ZONE_ID && after(x.sentAt)) ?? null;
    const evRx = timing?.events.find((x) => x.attempt === n && x.type === 'participant.entered_wait_zone' && after(Date.parse(x.t_wall))) ?? null;
    const shown = timing?.displayed.find((x) => x.attempt === n && x.kind === 'dwelling' && after(x.at)) ?? null;
    const d = (x: number | null | undefined) => (enteredWall !== null && x != null ? x - enteredWall : null);
    // review of ed2e313 (Work): keep the EXACT closing of this attempt from its system.attempt_closed event, not just "closed"
    const closedEv = exported?.events.find((e) => e.type === 'system.attempt_closed' && e.attempt === n) ?? null;
    const closed = closedEv ? { outcome: closedEv.data['outcome'] ?? null, errors: closedEv.data['errors'] ?? null, helps: closedEv.data['helps'] ?? null, timeOnTaskMs: closedEv.data['timeOnTaskMs'] ?? null, lastGuideRequestedFor: closedEv.data['lastGuideRequestedFor'] ?? null, t_elapsed: closedEv.t_elapsed } : null;
    dwellChecks.push({
      attempt: n, sessionId: exported?.meta.sessionId ?? null, appVersion: exported?.meta.appVersion ?? null, schema: exported?.schema ?? null,
      // review of 4b041ce: what the EXPORTED session says about the measured code and the conditions
      buildCommit: exported?.meta.build?.commit ?? null, buildTreeClean: exported?.meta.build?.treeClean ?? null, conditions: exported?.meta.conditions ?? null,
      closed,
      passengerEnteredZoneWall: enteredWall, zoneSnapshotSentAt: rx?.sentAt ?? null, zoneSnapshotReceivedAt: rx?.at ?? null, zoneEventReceivedAt: evRx?.at ?? null, dwellingShownAt: shown?.at ?? null,
      benchFirstInZoneAt: r.benchFirstInZoneAt, benchFirstDwellingSeenAt: r.benchFirstDwellingSeenAt, zoneSamples: r.zoneSamples,
      deltaMs: { enteredToSnapshotReceived: d(rx?.at), enteredToEventReceived: d(evRx?.at), enteredToDwellingShown: d(shown?.at), snapshotReceivedToShown: rx && shown ? shown.at - rx.at : null, enteredToBenchSawDwelling: d(r.benchFirstDwellingSeenAt) },
    });
    log.push(`attempt ${n}: researcher showed the 3 s dwell ${shown && enteredWall !== null ? `${shown.at - enteredWall} ms after zone entry` : 'NOT shown'}; bench saw it ${r.benchFirstDwellingSeenAt !== null ? 'yes' : 'no'} (${r.zoneSamples} samples); exported appVersion ${exported?.meta.appVersion ?? 'none'}, build ${exported?.meta.build?.commit?.slice(0, 12) ?? 'none'} (tree clean: ${exported?.meta.build?.treeClean ?? 'unknown'}), conditions ${JSON.stringify(exported?.meta.conditions ?? null)}; closed ${closed ? `${String(closed.outcome)} (errors ${String(closed.errors)}, helps ${String(closed.helps)})` : 'NOT FOUND'}`);
    await researcher.getByRole('button', { name: 'Reiniciar intento' }).click();
    log.push(`reset click at ${at()}`);
    await page.getByRole('button', { name: 'Empezar' }).waitFor({ timeout: 10_000 });
  }
  while (Date.now() < deadline) await page.waitForTimeout(250); // keep rendering until the 2 minutes are over
  const pf = await stopRecorder(page), rf = await stopRecorder(researcher);
  const result = {
    config: cfg.name, run, viewport: cfg.viewport, dpr: cfg.dpr, ...env,
    passengerRender: await renderInfo(page, 'passenger'), researcherRender: await renderInfo(researcher, 'researcher'),
    jsHeapMB: await page.evaluate(() => { const m = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory; return m ? +(m.usedJSHeapSize / 1048576).toFixed(1) : null; }),
    passenger: stats(pf), researcher: stats(rf), script: log,
    slowFramesOver50ms: { passenger: slowFrames(pf, t0PerfP), researcher: slowFrames(rf, t0PerfR) },
    dwellChecks,
    frameStats: { passenger: await frameStats(page, 'passenger'), researcher: await frameStats(researcher, 'researcher') },
    loadAvg: { start: loadAvgStart, end: loadavg().map((x) => +x.toFixed(2)) },
  };
  await browser.close();
  return result;
}

const machine = {
  scenario: SCENARIO, choice: CHOICE, query: EXTRA_QUERY, researcherQuery: RESEARCHER_QUERY, chromeArgs: CHROME_ARGS, headless: HEADLESS, loadAvgAtStart: loadavg().map((x) => +x.toFixed(2)),
  model: execSync("system_profiler SPHardwareDataType | awk -F': ' '/Model Name|Chip|Memory/{print $2}'").toString().trim().split('\n').join(' · '),
  display: execSync("system_profiler SPDisplaysDataType | awk -F': ' '/Resolution/{print $2}' | head -1").toString().trim(),
  macos: execSync('sw_vers -productVersion').toString().trim(),
  chrome: execSync("'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' --version").toString().trim(),
  power: execSync('pmset -g batt | head -2').toString().trim().replace(/\s+/g, ' '),
  commit: execSync('git rev-parse --short HEAD').toString().trim(), // HEAD of the checkout running the bench; the served build's own commit is in dwellChecks[].buildCommit
  treeClean: execSync('git status --porcelain').toString().trim() === '',
  date: new Date().toISOString(),
};
const results: unknown[] = [];
mkdirSync('bench/results', { recursive: true });
const file = OUT ?? `bench/results/${machine.date.slice(0, 10)}-defense-rehearsal-m2.json`;
const save = () => writeFileSync(file, JSON.stringify({ protocol: 'M-9 / F1-14: 2-minute defense rehearsal at x1, passenger + researcher windows, rAF frame intervals', machine, results }, null, 2) + '\n');
for (const cfg of CONFIGS.filter((c) => !ONLY || c.name.includes(ONLY))) for (let run = 1; run <= RUNS; run++) {
  console.log(`▶ ${cfg.name} · run ${run}`);
  const r = await runOnce(cfg, run);
  console.log(`  passenger ${r.passenger.avgFps} fps, p95 ${r.passenger.p95Ms} ms · researcher ${r.researcher.avgFps} fps, p95 ${r.researcher.p95Ms} ms · ${r.passengerRenderer}`);
  results.push(r);
  save(); // after every run, so a failed run does not lose the finished ones
}
// Review of 4b041ce: state which code was really measured and under which conditions, from the EXPORTED sessions.
const expectCond = { following: /following=adaptive/.test(EXTRA_QUERY) ? 'adaptive' : 'fixed', collisions: /collisions=on/.test(EXTRA_QUERY) ? 'on' : 'off' };
const checks = (results as Array<{ dwellChecks: Array<{ buildCommit: string | null; buildTreeClean: boolean | null; conditions: { following: string; collisions: string } | null; closed: { outcome: unknown } | null }> }>).flatMap((r) => r.dwellChecks);
const commits = [...new Set(checks.map((c) => c.buildCommit))];
const verification = {
  expectedConditions: expectCond,
  exportedSessions: checks.length,
  buildCommits: commits,
  allTreesClean: checks.every((c) => c.buildTreeClean === true),
  buildMatchesHead: commits.length === 1 && typeof commits[0] === 'string' && commits[0].startsWith(machine.commit),
  allConditionsMatch: checks.length > 0 && checks.every((c) => c.conditions?.following === expectCond.following && c.conditions?.collisions === expectCond.collisions),
  // exact closings from system.attempt_closed (review of ed2e313)
  outcomes: checks.reduce<Record<string, number>>((acc, c) => { const k = c.closed ? String(c.closed.outcome) : 'missing'; acc[k] = (acc[k] ?? 0) + 1; return acc; }, {}),
};
writeFileSync(file, JSON.stringify({ protocol: 'M-9 / F1-14: 2-minute defense rehearsal at x1, passenger + researcher windows, rAF frame intervals', machine, verification, results }, null, 2) + '\n');
console.log('verification', JSON.stringify(verification));
console.log('written', file);
