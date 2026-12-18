// Enhanced G.6 · renderer counters of the graphics profiles in context (Master Plan v1.0 §8.2): draw calls, triangles,
// shader programs, estimated texture/geometry memory of what is DRAWN (FrameProbe.memoryEstimate) and the JS heap, in both
// windows (passenger + researcher), during the check-in escort. Headless Chrome (no visible windows), every external
// request blocked. Counters only: GPU/CPU/presentation TIMES are not taken here (they need the §8.3 protocol).
// Usage: npx vite build && npx vite preview --port 4174 --host 127.0.0.1 &
//        node --no-warnings tools/enhanced/counters.ts http://127.0.0.1:4174 [legacy,performance,balanced,cinematic] [seconds] [out.json]
import { chromium, type Page } from '@playwright/test';
import { writeFileSync } from 'node:fs';

const BASE = process.argv[2] ?? 'http://127.0.0.1:4174';
const MODES = (process.argv[3] ?? 'legacy,performance,balanced,cinematic').split(',');
const SECONDS = Number(process.argv[4] ?? 8);
const OUT = process.argv[5] ?? null;
type Probe = { calls: { max: number }; triangles: { max: number }; programs: number | null; memory: { textureBytes: number; geometryBytes: number; largestTextures: unknown[]; allMeshes: { textureBytes: number; geometryBytes: number } } };
const probe = (p: Page, name: string) => p.evaluate((n) => (window as unknown as { __hriFrameStats: Record<string, { snapshot(): unknown }> }).__hriFrameStats[n]!.snapshot(), name) as Promise<Probe>;
const reset = (p: Page, name: string) => p.evaluate((n) => (window as unknown as { __hriFrameStats: Record<string, { reset(): void }> }).__hriFrameStats[n]!.reset(), name);
const heap = (p: Page) => p.evaluate(() => (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? null);
const MB = (b: number) => Math.round((b / 1048576) * 10) / 10;

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-precise-memory-info'] });
const rows: unknown[] = [];
for (const mode of MODES) {
  const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  const external: string[] = [];
  await context.route('**/*', (route) => { const u = new URL(route.request().url()); if (u.hostname === '127.0.0.1' || u.hostname === 'localhost' || u.protocol === 'data:' || u.protocol === 'blob:') return route.continue(); external.push(u.href); return route.abort(); });
  const q = mode === 'legacy' ? '' : `&gfx=${mode}`;
  const researcher = await context.newPage(); await researcher.goto(`${BASE}/?view=researcher&probe=frame${q}`);
  const page = await context.newPage(); await page.goto(`${BASE}/?participant=COUNTERS&test=automated&scenario=facturacion&probe=frame${q}`); await page.bringToFront();
  await page.waitForFunction(() => Boolean((window as unknown as { __hri?: unknown }).__hri), undefined, { timeout: 30_000 });
  // a disabled profile draws the v1.0 scene: no Enhanced kit to wait for
  const enhanced = mode !== 'legacy' && await page.waitForFunction(() => Boolean((window as unknown as { __hriEnhancedPilot?: unknown }).__hriEnhancedPilot), undefined, { timeout: 15_000 }).then(() => true, () => false);
  if (enhanced) for (const p of [page, researcher]) await p.waitForFunction(() => (window as unknown as { __hriEnhancedPilot?: { state(): { ready: boolean } } }).__hriEnhancedPilot?.state().ready === true, undefined, { timeout: 60_000 });
  await page.getByRole('button', { name: 'Empezar' }).click();
  await page.getByRole('button', { name: 'Pedir ayuda' }).click();
  await page.getByRole('button', { name: 'ZM 2041 · Londres', exact: true }).click();
  await page.getByRole('button', { name: 'Guíame' }).click();
  await page.waitForTimeout(1500);
  for (const [p, n] of [[page, 'passenger'], [researcher, 'researcher']] as const) await reset(p, n);
  await page.waitForTimeout(SECONDS * 1000);
  const view = async (p: Page, n: string) => { const s = await probe(p, n); return { calls: s.calls.max, tris: s.triangles.max, programs: s.programs, texMB: MB(s.memory.textureBytes), geoMB: MB(s.memory.geometryBytes), allMeshesTexMB: MB(s.memory.allMeshes.textureBytes), allMeshesGeoMB: MB(s.memory.allMeshes.geometryBytes), largestTextures: s.memory.largestTextures }; };
  const row = { mode, enhanced, passenger: await view(page, 'passenger'), researcher: await view(researcher, 'researcher'), heapMB: MB((await heap(page)) ?? 0), external: external.length };
  rows.push(row); console.log(JSON.stringify({ ...row, passenger: { ...row.passenger, largestTextures: undefined }, researcher: { ...row.researcher, largestTextures: undefined } }));
  await context.close();
}
if (OUT) writeFileSync(OUT, JSON.stringify({ note: `Renderer counters (tools/enhanced/counters.ts): ${SECONDS} s of the check-in escort, both windows, headless Chrome, external requests blocked; memory = estimate of what is drawn (visible meshes; allMeshes = whole graph, the G.2–G.5 figure). Not the §8.3 timing protocol.`, date: new Date().toISOString(), chrome: browser.version(), rows }, null, 2) + '\n');
await browser.close();
