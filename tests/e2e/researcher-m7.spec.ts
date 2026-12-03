// M-7 in the researcher view: static batching of the terminal keeps the draw calls within the budget of 60 and the image
// equal to the unbatched scene. Captures in docs/screenshots/m7-*.png.
import { test, expect, type Page } from '@playwright/test';

type Info = { calls: number; triangles: number; robot: { model: string } | null };
const info = (p: Page, view: 'passenger' | 'researcher') => p.evaluate((v) => {
  const w = window as unknown as { __hriRenderInfo?: Record<string, () => Info> };
  return w.__hriRenderInfo?.[v]?.() ?? null;
}, view);
const ready = (p: Page) => p.waitForFunction(() => Boolean((window as unknown as { __hri?: unknown }).__hri), undefined, { timeout: 15_000 });

test('researcher view: draw calls within the M-7 budget with the robot and the passenger in the scene', async ({ page, context }) => {
  const researcher = await context.newPage(); await researcher.goto('/?view=researcher');
  await page.goto('/'); await page.bringToFront(); await ready(page);
  await expect(researcher.getByTestId('conn')).toHaveText(/Conectado/, { timeout: 15_000 });
  await page.getByRole('button', { name: 'Empezar' }).click();
  await page.getByRole('button', { name: 'Pedir ayuda' }).click();
  await page.getByRole('button', { name: 'Mostrador A' }).click();
  await page.getByRole('button', { name: 'Guíame' }).click(); // robot guiding: the route line is drawn too
  await expect.poll(async () => (await info(researcher, 'researcher'))?.robot?.model).toBe('ConceptB-Companero');
  await researcher.waitForTimeout(800);
  const r = (await info(researcher, 'researcher'))!;
  console.log('researcher render info ·', JSON.stringify({ calls: r.calls, triangles: r.triangles }));
  expect(r.calls).toBeLessThanOrEqual(60);
  const stats = await researcher.evaluate(() => {
    const w = window as unknown as { __hriBatchStats?: () => unknown };
    return w.__hriBatchStats?.() ?? null;
  });
  console.log('batch stats ·', JSON.stringify(stats));
  await researcher.screenshot({ path: 'docs/screenshots/m7-investigador-con-lotes.png' });
});

test('researcher view: the batched image matches the unbatched scene', async ({ page, context }) => {
  const batched = await context.newPage(); await batched.goto('/?view=researcher');
  const plain = await context.newPage(); await plain.goto('/?view=researcher&batch=off');
  await page.goto('/'); await page.bringToFront(); await ready(page); // passenger untouched: robot at home, static scene
  for (const r of [batched, plain]) await expect(r.getByTestId('conn')).toHaveText(/Conectado/, { timeout: 15_000 });
  for (const r of [batched, plain]) await expect.poll(async () => (await info(r, 'researcher'))?.robot?.model).toBe('ConceptB-Companero');
  await batched.waitForTimeout(800); await plain.waitForTimeout(800);
  const calls = { batched: (await info(batched, 'researcher'))!.calls, plain: (await info(plain, 'researcher'))!.calls };
  const shot = async (p: Page) => (await p.locator('.researcher-3d canvas').screenshot()).toString('base64');
  const [a, b] = [await shot(batched), await shot(plain)];
  await batched.locator('.researcher-3d').screenshot({ path: 'docs/screenshots/m7-paridad-con-lotes.png' });
  await plain.locator('.researcher-3d').screenshot({ path: 'docs/screenshots/m7-paridad-sin-lotes.png' });
  // pixel comparison in the browser (no image library in the project)
  const diff = await page.evaluate(async ([pa, pb]) => {
    const load = async (b64: string) => createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
    const [ia, ib] = await Promise.all([load(pa!), load(pb!)]);
    const w = Math.min(ia.width, ib.width), h = Math.min(ia.height, ib.height);
    const px = (img: ImageBitmap) => { const c = new OffscreenCanvas(w, h); const g = c.getContext('2d')!; g.drawImage(img, 0, 0); return g.getImageData(0, 0, w, h).data; };
    const da = px(ia), db = px(ib);
    let sum = 0, over = 0;
    for (let i = 0; i < da.length; i += 4) {
      const d = Math.max(Math.abs(da[i]! - db[i]!), Math.abs(da[i + 1]! - db[i + 1]!), Math.abs(da[i + 2]! - db[i + 2]!));
      sum += d; if (d > 32) over++;
    }
    const n = da.length / 4;
    return { width: w, height: h, meanAbs: +(sum / n).toFixed(3), over32Pct: +((over / n) * 100).toFixed(3) };
  }, [a, b]);
  console.log('parity ·', JSON.stringify({ calls, diff }));
  expect(calls.batched).toBeLessThan(calls.plain);
  expect(diff.over32Pct).toBeLessThan(1); // fewer than 1 % of pixels differ visibly (max channel difference > 32/255)
});

test('passenger view keeps its unbatched scene (no change outside the researcher view)', async ({ page }) => {
  await page.goto('/'); await ready(page);
  const batches = await page.evaluate(() => {
    const w = window as unknown as { __hriBatchStats?: () => unknown };
    return w.__hriBatchStats?.() ?? null;
  });
  expect(batches).toBeNull();
});
