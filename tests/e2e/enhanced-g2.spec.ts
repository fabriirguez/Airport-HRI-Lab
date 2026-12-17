// Enhanced Edition G.2 (Master Plan v1.0 §13): the architectural pilot, offline. (1) Development view: the nine kit modules
// verified by SHA-256 and released (renderer memory back to the v1.0 baseline after every release). (2) In context
// (?enhanced=pilot): the escort mission A/B runs to the robot's arrival with the pilot section drawn, and the session is
// the v1.0 one. (3) In context, check-in scenario: passenger and researcher windows with the pilot, the researcher within
// the M-7 budget of 60 draw calls.
import { test, expect, type BrowserContext, type Page } from '@playwright/test';

async function blockExternal(context: BrowserContext): Promise<string[]> {
  const attempted: string[] = [];
  await context.route('**/*', (route) => {
    const u = new URL(route.request().url());
    const local = (u.hostname === 'localhost' || u.hostname === '127.0.0.1' || u.hostname === '[::1]') || u.protocol === 'data:' || u.protocol === 'blob:';
    if (local) return route.continue();
    attempted.push(route.request().url()); return route.abort('blockedbyclient');
  });
  return attempted;
}
type PilotState = { ready: boolean; variant: string; info: null | { geometries: number; textures: number; calls: number }; held: Record<string, number>; kit: { batchesCreated: number; batchesDisposed: number; materialsCreated: number; materialsDisposed: number } };
const pilot = (p: Page) => p.evaluate(() => (window as unknown as { __hriPilot?: { state(): unknown } }).__hriPilot?.state() ?? null) as Promise<PilotState | null>;
type InContext = { ready: boolean; error: string | null; modules: Array<{ id: string; verified: boolean }> };
const inContext = (p: Page) => p.evaluate(() => (window as unknown as { __hriEnhancedPilot?: { state(): unknown } }).__hriEnhancedPilot?.state() ?? null) as Promise<InContext | null>;
const MODULES = ['roof_bay', 'ytree_base', 'ytree_upper', 'facade_s2', 'facade_s3', 'checkin_island', 'checkin_desk', 'checkin_gantry', 'floor_section'];

test('G.2 pilot view: nine verified modules, released twice back to the v1.0 baseline, offline', async ({ context }) => {
  test.setTimeout(120_000);
  const attempted = await blockExternal(context);
  const page = await context.newPage();
  await page.goto('/?view=enhanced-pilot&variant=legacy&ui=0');
  await expect.poll(async () => (await pilot(page))?.ready, { timeout: 30_000 }).toBe(true);
  await page.waitForTimeout(800);
  const base = (await pilot(page))!.info!;
  for (let cycle = 0; cycle < 2; cycle++) {
    await page.evaluate(() => (window as unknown as { __hriPilot: { setVariant(v: string): void } }).__hriPilot.setVariant('enhanced'));
    await expect.poll(async () => { const s = await pilot(page); return s?.ready && MODULES.every((m) => (s.held[m] ?? 0) === 1); }, { timeout: 30_000 }).toBe(true);
    await page.waitForTimeout(800);
    expect((await pilot(page))!.info!.geometries).toBeGreaterThan(base.geometries);
    await page.evaluate(() => (window as unknown as { __hriPilot: { setVariant(v: string): void } }).__hriPilot.setVariant('legacy'));
    await expect.poll(async () => JSON.stringify((await pilot(page))?.held), { timeout: 10_000 }).toBe('{}');
    await page.waitForTimeout(800);
    const after = (await pilot(page))!;
    expect([after.info!.geometries, after.info!.textures]).toEqual([base.geometries, base.textures]);
    expect(after.kit.batchesDisposed).toBe(after.kit.batchesCreated);
    expect(after.kit.materialsDisposed).toBe(after.kit.materialsCreated);
  }
  expect(attempted).toEqual([]);
});

test('G.2 in context: the escort mission A/B reaches CK-A with the pilot section, and the session is the v1.0 one', async ({ context }) => {
  test.setTimeout(120_000);
  const attempted = await blockExternal(context);
  const page = await context.newPage();
  await page.goto('/?speed=8&enhanced=pilot');
  await expect.poll(async () => (await inContext(page))?.ready, { timeout: 30_000 }).toBe(true);
  const st = (await inContext(page))!;
  expect(st.error).toBeNull();
  expect(st.modules.map((m) => m.id).sort()).toEqual([...MODULES].sort());
  expect(st.modules.every((m) => m.verified)).toBe(true);
  await page.getByRole('button', { name: 'Empezar' }).click();
  await page.getByRole('button', { name: 'Pedir ayuda' }).click();
  await page.getByRole('button', { name: 'Mostrador A' }).click();
  await page.getByRole('button', { name: 'Guíame' }).click();
  await expect(page.getByTestId('kiosk')).toHaveAttribute('data-screen', 'guiding');
  await expect.poll(async () => page.evaluate(() => (window as unknown as { __hri: { snapshot(): { robot: { state: string } } } }).__hri.snapshot().robot.state), { timeout: 60_000 }).toBe('arrived');
  await expect(page.getByTestId('kiosk')).toContainText('Mostrador A · Te espero aquí');
  // the robot of the scene carries the K6 finish; its signal parts keep their v1.0 materials (checked by the invariance tool)
  const finish = await page.evaluate(() => (window as unknown as { __hriRenderInfo?: Record<string, () => { robot: { model: string } | null }> }).__hriRenderInfo?.passenger?.().robot?.model);
  expect(finish).toBe('ConceptB-Companero');
  const types = (await page.evaluate(() => (window as unknown as { __hri: { exportSession(): { events: Array<{ type: string }> } } }).__hri.exportSession())).events.map((e) => e.type);
  expect(types).toContain('robot.arrived');
  expect(attempted).toEqual([]);
});

test('G.2 in context, check-in: passenger and researcher draw the pilot; the researcher stays within M-7 (≤ 60 calls)', async ({ context }) => {
  test.setTimeout(120_000);
  const attempted = await blockExternal(context);
  const researcher = await context.newPage(); await researcher.goto('/?view=researcher&enhanced=pilot');
  const page = await context.newPage(); await page.goto('/?scenario=facturacion&enhanced=pilot'); await page.bringToFront();
  await expect.poll(async () => (await inContext(page))?.ready, { timeout: 30_000 }).toBe(true);
  await expect(researcher.getByTestId('conn')).toHaveText(/Conectado/, { timeout: 15_000 });
  await expect.poll(async () => (await inContext(researcher))?.ready, { timeout: 30_000 }).toBe(true);
  await page.getByRole('button', { name: 'Empezar' }).click();
  await researcher.waitForTimeout(1500);
  const r = await researcher.evaluate(() => (window as unknown as { __hriRenderInfo?: Record<string, () => { calls: number; triangles: number }> }).__hriRenderInfo?.researcher?.() ?? null);
  console.log('researcher in context ·', JSON.stringify(r));
  expect(r!.calls).toBeLessThanOrEqual(60);
  expect(attempted).toEqual([]);
});

test('G.2 sector cost proxy in context (development): the nine modules over the whole sector, researcher within M-7', async ({ context }) => {
  test.setTimeout(120_000);
  const attempted = await blockExternal(context);
  const researcher = await context.newPage(); await researcher.goto('/?view=researcher&enhanced=sector');
  const page = await context.newPage(); await page.goto('/?scenario=facturacion&enhanced=sector'); await page.bringToFront();
  await expect.poll(async () => (await inContext(page))?.ready, { timeout: 30_000 }).toBe(true);
  await expect.poll(async () => (await inContext(researcher))?.ready, { timeout: 30_000 }).toBe(true);
  expect(await page.evaluate(() => (window as unknown as { __hriEnhancedPilot: { state(): { scope: string } } }).__hriEnhancedPilot.state().scope)).toBe('sector');
  await researcher.waitForTimeout(1500);
  const r = await researcher.evaluate(() => (window as unknown as { __hriRenderInfo?: Record<string, () => { calls: number }> }).__hriRenderInfo?.researcher?.() ?? null);
  console.log('researcher, sector proxy ·', JSON.stringify(r));
  expect(r!.calls).toBeLessThanOrEqual(60);
  expect(attempted).toEqual([]);
});
