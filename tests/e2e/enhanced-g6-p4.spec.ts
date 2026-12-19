// Enhanced Edition G.6 · P-4 (Master Plan v1.0 §5.10): the exported session records the graphics profile selected and
// effective, its version, the SHA-256 of the resources actually loaded, the render conditions and any fallback with its
// moment; the researcher view checks that it renders with the session's profile; Replay uses the recorded profile, detects
// version or resource differences, reproduces a recorded fallback and reads Academic Edition files with the v1.0 scene.
import { test, expect, type Page, type BrowserContext } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { ready } from './a11yHelpers.ts';
import type { ExportedSession } from '../../src/sim/mission/mission.ts';
import { GRAPHICS_PROFILES } from '../../src/scene/enhanced/profiles.ts';

const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex');
const exportJson = async (researcher: Page): Promise<ExportedSession> => {
  const [download] = await Promise.all([researcher.waitForEvent('download'), researcher.getByRole('button', { name: 'Exportar JSON' }).click()]);
  return JSON.parse(readFileSync((await download.path())!, 'utf8')) as ExportedSession;
};
const offline = async (context: BrowserContext, attempted: string[]) => context.route('**/*', (route) => { const u = new URL(route.request().url()); if (['localhost', '127.0.0.1', '[::1]'].includes(u.hostname) || u.protocol === 'data:' || u.protocol === 'blob:') return route.continue(); attempted.push(u.href); return route.abort(); });
const pilotReady = (p: Page) => expect.poll(() => p.evaluate(() => (window as unknown as { __hriEnhancedPilot?: { state(): { ready: boolean } } }).__hriEnhancedPilot?.state().ready ?? false), { timeout: 60_000 }).toBe(true);
const replay = async (context: BrowserContext, s: unknown, name: string) => {
  const r = await context.newPage(); await r.goto('/?view=replay');
  await r.getByTestId('replay-file').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(s)) });
  return r;
};

test('P-4 Balanced: identity with verified resources, researcher coherence, Replay exact / approximate / fallback', async ({ context }) => {
  test.setTimeout(240_000);
  const attempted: string[] = []; await offline(context, attempted);
  const researcher = await context.newPage(); await researcher.goto('/?view=researcher&gfx=balanced');
  const other = await context.newPage(); await other.goto('/?view=researcher');                      // a researcher window with another profile
  const page = await context.newPage(); await page.goto('/?participant=PRUEBA-AUTOMATICA&test=automated&scenario=facturacion&gfx=balanced'); await page.bringToFront(); await ready(page);
  await pilotReady(page);
  await page.getByRole('button', { name: 'Empezar' }).click(); await page.waitForTimeout(1000);
  const cond = researcher.getByTestId('graphics-condition');
  await expect(cond).toHaveAttribute('data-session', 'balanced', { timeout: 15_000 });
  await expect(cond).toHaveAttribute('data-coherent', 'true'); await expect(cond).toHaveAttribute('data-broken', 'false');
  await expect(other.getByTestId('graphics-condition')).toHaveAttribute('data-coherent', 'false', { timeout: 15_000 });
  await expect(other.getByTestId('graphics-condition')).toContainText('esta ventana usa otro perfil');
  const s = await exportJson(researcher);
  expect(s.schema).toBe('airport-hri-lab/session@0.3');
  const g = s.meta.graphics!;
  expect(g).toMatchObject({ selected: 'balanced', effective: 'balanced', profileVersion: GRAPHICS_PROFILES.balanced.version, source: 'url', status: 'available', fallbacks: [] });
  expect(s.meta.conditions.graphics).toBe('balanced');
  // the hashes recorded are those of the files served (public/enhanced/ is copied as is into the build)
  expect(g.assets!.manifestSha256).toBe(sha(readFileSync('public/enhanced/manifest.json')));
  expect(g.assets!.files).toHaveLength(14);
  for (const f of g.assets!.files) expect(f.sha256, f.path).toBe(sha(readFileSync(`public/enhanced/${f.path}`)));
  expect(g.render!.dpr).toBeLessThanOrEqual(1.5); expect(g.render!.bufferWidth).toBeGreaterThan(0); expect(g.render!.fov).toBe(70);
  expect(s.events.filter((e) => e.type === 'system.graphics_identity')).toHaveLength(1);
  // Replay: the recorded profile, exact (the live windows are closed first: one Enhanced scene at a time)
  await page.close(); await other.close(); await researcher.close();
  const r1 = await replay(context, s, 'balanced.json');
  await expect(r1.getByTestId('replay-graphics')).toHaveAttribute('data-fidelity', 'exacto', { timeout: 20_000 });
  await expect(r1.getByTestId('replay-graphics')).toHaveAttribute('data-profile', 'balanced');
  await pilotReady(r1);
  // a resource of another version: approximate, named
  const changed = structuredClone(s); changed.meta.graphics!.assets!.files[0]!.sha256 = '0'.repeat(64);
  const r2 = await replay(context, changed, 'cambiado.json');
  await expect(r2.getByTestId('replay-graphics')).toHaveAttribute('data-fidelity', 'aproximado', { timeout: 20_000 });
  await expect(r2.getByTestId('replay-graphics')).toContainText(changed.meta.graphics!.assets!.files[0]!.path);
  // a recorded fallback is reproduced from its moment
  const fb = structuredClone(s); fb.meta.graphics!.effective = 'legacy'; fb.meta.graphics!.fallbacks = [{ t_elapsed: 500, from: 'balanced', to: 'legacy', reason: 'webgl_context_lost' }];
  const r3 = await replay(context, fb, 'fallback.json');
  await expect(r3.getByTestId('replay-graphics')).toHaveAttribute('data-fallback', 'false', { timeout: 20_000 });
  await r3.evaluate(() => (window as unknown as { __hriReplay: { seek(ms: number): void } }).__hriReplay.seek(800));
  await expect(r3.getByTestId('replay-graphics')).toHaveAttribute('data-fallback', 'true');
  await expect(r3.getByTestId('replay-graphics')).toContainText('webgl_context_lost');
  expect(attempted).toEqual([]);
});

test('P-4 legacy and fallback: Academic Edition scene recorded; a resource that fails is recorded as a fallback with its moment', async ({ context }) => {
  test.setTimeout(240_000);
  const researcher = await context.newPage(); await researcher.goto('/?view=researcher');
  const page = await context.newPage(); await page.goto('/?participant=PRUEBA-AUTOMATICA&test=automated'); await page.bringToFront(); await ready(page);
  await expect(researcher.getByTestId('graphics-condition')).toHaveAttribute('data-session', 'legacy', { timeout: 15_000 });
  await expect(researcher.getByTestId('graphics-condition')).toHaveAttribute('data-coherent', 'true');
  const s = await exportJson(researcher);
  expect(s.meta.graphics).toMatchObject({ selected: 'legacy', effective: 'legacy', status: 'reference', source: 'default', assets: null, fallbacks: [] });
  // an Academic Edition file (0.2, no graphics identity): the v1.0 scene
  const old = structuredClone(s) as unknown as { schema: string; meta: Record<string, unknown> }; old.schema = 'airport-hri-lab/session@0.2'; delete old.meta['graphics']; delete (old.meta['conditions'] as Record<string, unknown>)['graphics'];
  const r = await replay(context, old, 'academica.json');
  await expect(r.getByTestId('replay-graphics')).toHaveAttribute('data-fidelity', 'legacy', { timeout: 20_000 });
  await expect(r.getByTestId('replay-graphics')).toContainText('Academic Edition');
  await r.close(); await page.close(); await researcher.close();
  // Balanced with one kit file failing to load: the v1.0 scene, recorded as a fallback
  await context.route('**/enhanced/models/roof_bay.glb', (route) => route.abort());
  const res2 = await context.newPage(); await res2.goto('/?view=researcher&gfx=balanced');
  const p2 = await context.newPage(); await p2.goto('/?participant=PRUEBA-AUTOMATICA&test=automated&gfx=balanced'); await p2.bringToFront(); await ready(p2);
  const cond = res2.getByTestId('graphics-condition');
  await expect(cond).toHaveAttribute('data-broken', 'true', { timeout: 60_000 });
  await expect(cond).toContainText('condición visual rota');
  const f = await exportJson(res2);
  expect(f.meta.graphics).toMatchObject({ selected: 'balanced', effective: 'legacy', assets: null });
  expect(f.meta.graphics!.fallbacks).toHaveLength(1);
  expect(f.meta.graphics!.fallbacks[0]).toMatchObject({ from: 'balanced', to: 'legacy' });
  expect(f.meta.graphics!.fallbacks[0]!.reason).toMatch(/^assets: /);
  const ev = f.events.find((e) => e.type === 'system.graphics_fallback')!;
  expect(ev.t_elapsed).toBe(f.meta.graphics!.fallbacks[0]!.t_elapsed);
});
