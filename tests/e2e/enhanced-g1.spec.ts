// Enhanced Edition G.1 (Master Plan v1.0 §10): the Hello Module end to end in the browser, offline — the GLB built by
// Blender is fetched from the local server, its SHA-256 checked against the manifest, rendered, released and loaded again,
// with renderer.info.memory back to its value after each release — and the graphics-profile skeleton (legacy by default,
// no notice; the three Enhanced profiles declared as not implemented yet). Captures in docs/enhanced/g1/ only when asked.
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
type HelloState = { manifest: { ok: boolean; sha256: string | null }; module: null | { verified: boolean; triangles: number; materials: number; actualSha256: string; expectedSha256: string }; mounted: boolean; mode: 'studio' | 'sector'; instances: number; info: null | { geometries: number; textures: number; calls: number }; held: Record<string, number>; kit: { instancedCreated: number; instancedDisposed: number } };
const hello = (p: Page) => p.evaluate(() => (window as unknown as { __hriEnhanced?: { state(): unknown } }).__hriEnhanced?.state() ?? null) as Promise<HelloState | null>;
const settledInfo = async (p: Page) => { await p.waitForTimeout(600); return (await hello(p))!.info!; };

test('G.1 Hello Module: Blender GLB verified, rendered, released and reloaded in the browser, offline', async ({ context }) => {
  test.setTimeout(90_000);
  const attempted = await blockExternal(context);
  const page = await context.newPage();
  await page.goto('/?view=enhanced-hello');
  await expect(page.getByTestId('hello-verified')).toBeVisible({ timeout: 30_000 });
  const s1 = (await hello(page))!;
  expect(s1.manifest.ok).toBe(true);
  expect(s1.module!.verified).toBe(true);
  expect(s1.module!.actualSha256).toBe(s1.module!.expectedSha256);
  expect(s1.module!.triangles).toBeGreaterThan(0); expect(s1.module!.materials).toBe(2);
  expect(s1.held).toEqual({ ytree_base: 1 });
  const loaded = await settledInfo(page);
  expect(loaded.calls).toBeGreaterThan(0);
  // release: the module leaves the scene and its geometries/materials are disposed
  await page.getByTestId('hello-release').click();
  await expect(page.getByTestId('hello-released')).toBeVisible();
  await expect.poll(async () => (await hello(page))!.held).toEqual({});
  const released = await settledInfo(page);
  expect(released.geometries).toBeLessThan(loaded.geometries);
  // load again: same counts; release again: back to the same baseline (no leak)
  await page.getByTestId('hello-load').click();
  await expect(page.getByTestId('hello-verified')).toBeVisible({ timeout: 30_000 });
  expect((await settledInfo(page)).geometries).toBe(loaded.geometries);
  await page.getByTestId('hello-release').click();
  await expect(page.getByTestId('hello-released')).toBeVisible();
  const released2 = await settledInfo(page);
  expect(released2.geometries).toBe(released.geometries); expect(released2.textures).toBe(released.textures);
  // placement from the plan: five instances on PY-1…PY-5
  await page.getByTestId('hello-load').click();
  await expect(page.getByTestId('hello-verified')).toBeVisible({ timeout: 30_000 });
  await page.getByTestId('hello-mode').click();
  await expect.poll(async () => (await hello(page))!.instances).toBe(5);
  // Enhanced resources are freed even after the sector (legacy <Terminal>) was shown: back to the studio and release —
  // the kit geometries return exactly to the baseline and every InstancedMesh created is disposed. Legacy textures that
  // <Terminal> leaves after unmounting are a documented v1.0 behaviour (EN-OBS-1, for G.4) and are not asserted here.
  await page.getByTestId('hello-mode').click();
  await expect.poll(async () => (await hello(page))!.mode).toBe('studio');
  await page.getByTestId('hello-release').click();
  await expect(page.getByTestId('hello-released')).toBeVisible();
  await expect.poll(async () => (await hello(page))!.held).toEqual({});
  const afterSector = await settledInfo(page), kit = (await hello(page))!.kit;
  expect(afterSector.geometries).toBe(released.geometries);
  expect(kit.instancedCreated).toBeGreaterThan(0); expect(kit.instancedDisposed).toBe(kit.instancedCreated);
  await page.getByTestId('hello-load').click();
  await expect(page.getByTestId('hello-verified')).toBeVisible({ timeout: 30_000 });
  await page.getByTestId('hello-mode').click();
  await expect.poll(async () => (await hello(page))!.instances).toBe(5);
  // complete-frame probe of this view
  const fs = await page.evaluate(() => (window as unknown as { __hriFrameStats?: Record<string, { snapshot(): { frames: number; calls: { max: number } | null } }> }).__hriFrameStats?.['enhanced-hello']?.snapshot() ?? null);
  expect(fs!.frames).toBeGreaterThan(10); expect(fs!.calls!.max).toBeGreaterThan(0);
  if (process.env['HRI_CAPTURE']) await page.screenshot({ path: 'docs/enhanced/g1/hello-module-browser-sector-e2e.png' });
  expect(attempted, `requests to external hosts: ${attempted.join(', ')}`).toEqual([]);
});

test('graphics profiles: legacy by default without notice; Balanced without notice, Cinematic for demonstrations, Performance disabled (G.6)', async ({ page }) => {
  await page.goto('/?participant=G1');
  await page.waitForFunction(() => Boolean((window as unknown as { __hri?: unknown; __hriGraphics?: unknown }).__hri && (window as unknown as { __hriGraphics?: unknown }).__hriGraphics), undefined, { timeout: 20_000 });
  expect(await page.evaluate(() => (window as unknown as { __hriGraphics: { id: string; source: string } }).__hriGraphics)).toMatchObject({ id: 'legacy', source: 'default', status: 'reference', implemented: true });
  await expect(page.getByTestId('graphics-profile-notice')).toHaveCount(0);
  await page.goto('/?participant=G1&gfx=balanced');
  await page.waitForFunction(() => Boolean((window as unknown as { __hri?: unknown; __hriGraphics?: unknown }).__hri && (window as unknown as { __hriGraphics?: unknown }).__hriGraphics), undefined, { timeout: 20_000 });
  expect(await page.evaluate(() => (window as unknown as { __hriGraphics: unknown }).__hriGraphics)).toMatchObject({ id: 'balanced', source: 'url', status: 'available', implemented: true });
  await expect(page.getByTestId('graphics-profile-notice')).toHaveCount(0);
  for (const [gfx, expected, notice] of [['cinematic', { id: 'cinematic', status: 'demo' }, 'para demostraciones'], ['performance', { id: 'legacy', status: 'reference', disabled: 'performance' }, 'deshabilitado']] as const) {
    await page.goto(`/?participant=G1&gfx=${gfx}`);
    await page.waitForFunction(() => Boolean((window as unknown as { __hri?: unknown; __hriGraphics?: unknown }).__hri && (window as unknown as { __hriGraphics?: unknown }).__hriGraphics), undefined, { timeout: 20_000 });
    expect(await page.evaluate(() => (window as unknown as { __hriGraphics: unknown }).__hriGraphics)).toMatchObject(expected);
    await expect(page.getByTestId('graphics-profile-notice')).toContainText(notice);
  }
});

test('G.1 complete-frame probe: only on request, and its counts match the v1.0 render probe for single-pass frames', async ({ page }) => {
  await page.goto('/?participant=G1');
  await page.waitForFunction(() => Boolean((window as unknown as { __hri?: unknown }).__hri), undefined, { timeout: 20_000 });
  expect(await page.evaluate(() => Boolean((window as unknown as { __hriFrameStats?: Record<string, unknown> }).__hriFrameStats?.['passenger']))).toBe(false);
  await page.goto('/?participant=G1&probe=frame');
  await page.waitForFunction(() => Boolean((window as unknown as { __hriFrameStats?: Record<string, unknown> }).__hriFrameStats?.['passenger']), undefined, { timeout: 20_000 });
  await page.waitForTimeout(1500); // steady state, then measure one more second from a clean start
  await page.evaluate(() => (window as unknown as { __hriFrameStats: Record<string, { reset(): void }> }).__hriFrameStats['passenger']!.reset());
  await page.waitForTimeout(1000);
  const r = await page.evaluate(() => {
    const w = window as unknown as { __hriFrameStats: Record<string, { snapshot(): { frames: number; calls: { max: number; p50: number }; cpuMs: { max: number } | null; gpuTimer: { available: boolean } } }>; __hriRenderInfo: Record<string, () => { calls: number }> };
    return { fs: w.__hriFrameStats['passenger']!.snapshot(), info: w.__hriRenderInfo['passenger']!() };
  });
  expect(r.fs.frames).toBeGreaterThan(10);
  expect(r.fs.calls.p50).toBe(r.info.calls); // one render pass per frame in legacy: same draw calls as the v1.0 probe
  expect(r.fs.calls.max).toBe(r.info.calls);
  expect(r.fs.cpuMs!.max).toBeGreaterThan(0);
});
