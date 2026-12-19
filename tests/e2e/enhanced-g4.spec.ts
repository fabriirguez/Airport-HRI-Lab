// Enhanced Edition G.4 (Master Plan v1.0 §10): the Enhanced profiles draw the whole terminal (proper modules) in context,
// offline; the researcher window stays within M-7 (≤ 60 calls). Short functional check (accelerated strategy, 2026-12-17).
import { test, expect, type Page } from '@playwright/test';

type InContext = { ready: boolean; error: string | null; scope: string; modules: Array<{ id: string; verified: boolean }> };
const inContext = (p: Page) => p.evaluate(() => (window as unknown as { __hriEnhancedPilot?: { state(): unknown } }).__hriEnhancedPilot?.state() ?? null) as Promise<InContext | null>;

test('G.4 Balanced in context: the whole terminal, fourteen verified modules, researcher within M-7, offline', async ({ context }) => {
  test.setTimeout(120_000);
  const attempted: string[] = [];
  await context.route('**/*', (route) => { const u = new URL(route.request().url()); if (['localhost', '127.0.0.1', '[::1]'].includes(u.hostname) || u.protocol === 'data:' || u.protocol === 'blob:') return route.continue(); attempted.push(u.href); return route.abort('blockedbyclient'); });
  const researcher = await context.newPage(); await researcher.goto('/?view=researcher&gfx=balanced');
  const page = await context.newPage(); await page.goto('/?scenario=facturacion&gfx=balanced'); await page.bringToFront();
  for (const p of [page, researcher]) await expect.poll(async () => (await inContext(p))?.ready, { timeout: 45_000 }).toBe(true);
  const st = (await inContext(page))!;
  expect(st.scope).toBe('terminal'); expect(st.error).toBeNull();
  expect(st.modules).toHaveLength(14); expect(st.modules.every((m) => m.verified)).toBe(true);
  await page.getByRole('button', { name: 'Empezar' }).click();
  await researcher.waitForTimeout(1500);
  const r = await researcher.evaluate(() => (window as unknown as { __hriRenderInfo?: Record<string, () => { calls: number }> }).__hriRenderInfo?.researcher?.() ?? null);
  console.log('researcher, G.4 terminal ·', JSON.stringify(r));
  expect(r!.calls).toBeLessThanOrEqual(60);
  expect(attempted).toEqual([]);
});
