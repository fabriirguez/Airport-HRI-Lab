// Block 8: helpers for the keyboard routes and the scoped accessibility review (WCAG 2.2 criteria declared in the report).
import { expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdirSync, writeFileSync } from 'node:fs';

export type Vec = { x: number; y: number };
export type Snap = {
  t: number; kiosk: string; canUseKiosk: boolean;
  attempt: { status: string; outcome: string | null; errors: number };
  robot: { state: string; position: Vec; heading: number };
  passenger: { position: Vec; heading: number; inZoneOf: string | null };
  follow: { recovered: boolean };
  destinations: Array<{ counterId: string; waitZone: { shape: { kind: string; cx: number; cy: number; r: number } } }>;
  meta: { conditions: { following: string; collisions: string }; build: { commit: string; treeClean: boolean | null } };
};
export const snapshot = (p: Page) => p.evaluate(() => (window as unknown as { __hri: { snapshot: () => unknown } }).__hri.snapshot() as Snap);
export const ready = (p: Page) => p.waitForFunction(() => Boolean((window as unknown as { __hri?: unknown }).__hri), undefined, { timeout: 20_000 });
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const dist = (s: Snap) => Math.hypot(s.robot.position.x - s.passenger.position.x, s.robot.position.y - s.passenger.position.y);

/** Walk (W + A/D, simulated positions) towards a moving or fixed target until `done`; W is released within `keep` m. */
export async function walkTowards(page: Page, target: (s: Snap) => Vec, done: (s: Snap) => boolean, maxMs = 60_000, keep = 0) {
  const t0 = Date.now();
  for (let s = await snapshot(page); !done(s); s = await snapshot(page)) {
    if (Date.now() - t0 > maxMs) throw new Error(`walkTowards: not done after ${maxMs} ms (robot ${s.robot.state}, d=${dist(s).toFixed(2)})`);
    const t = target(s), e = wrap(Math.atan2(t.y - s.passenger.position.y, t.x - s.passenger.position.x) - s.passenger.heading);
    const far = Math.hypot(t.x - s.passenger.position.x, t.y - s.passenger.position.y) > keep;
    const keys = Math.abs(e) > 0.12 ? [e > 0 ? 'KeyD' : 'KeyA'] : [];
    if (Math.abs(e) < 0.5 && far) keys.push('KeyW');
    for (const k of keys) await page.keyboard.down(k);
    await page.waitForTimeout(keys.length ? 40 : 60);
    for (const k of keys) await page.keyboard.up(k);
  }
}
export const robotPos = (s: Snap) => s.robot.position;
export const zoneOf = (s: Snap, counterId: string): Vec => { const z = s.destinations.find((d) => d.counterId === counterId)!.waitZone.shape; return { x: z.cx, y: z.cy }; };

export interface FocusInfo { tag: string; name: string; testid: string | null; focusVisible: boolean; outline: string; halo: string; inView: boolean; unobscured: boolean }
/** What has the focus, whether its indicator is shown (2.4.7) and whether it is inside the view and not covered (2.4.11). */
export const focusInfo = (p: Page) => p.evaluate((): FocusInfo => {
  const el = document.activeElement as HTMLElement | null;
  if (!el || el === document.body) return { tag: 'BODY', name: '', testid: null, focusVisible: false, outline: '', halo: '', inView: false, unobscured: false };
  const cs = getComputedStyle(el), r = el.getBoundingClientRect();
  const pts = [[r.left + r.width / 2, r.top + r.height / 2], [r.left + 4, r.top + 4], [r.right - 4, r.bottom - 4]];
  const unobscured = pts.some(([x, y]) => { const top = document.elementFromPoint(x!, y!); return !!top && (top === el || el.contains(top)); });
  return {
    tag: el.tagName, name: (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().replace(/\s+/g, ' '), testid: el.dataset['testid'] ?? null,
    focusVisible: el.matches(':focus-visible'), outline: `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}`, halo: cs.boxShadow,
    inView: r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth, unobscured,
  };
});
/** The focused control shows the two-colour indicator, is inside the view and not hidden by another layer. */
export async function expectFocusShown(p: Page, name: string | RegExp) {
  const f = await focusInfo(p);
  expect(f.tag, JSON.stringify(f)).toBe('BUTTON');
  if (typeof name === 'string') expect(f.name).toBe(name); else expect(f.name).toMatch(name);
  expect(f.focusVisible, JSON.stringify(f)).toBe(true);
  expect(f.outline, JSON.stringify(f)).toMatch(/^solid 2px/);
  expect(f.halo, JSON.stringify(f)).toContain('3px');
  expect(f.inView && f.unobscured, JSON.stringify(f)).toBe(true);
  return f;
}
/** Tab (forwards) until the button named `name` has the focus; records the visited controls (focus order, 2.4.3). */
export async function tabTo(p: Page, name: string | RegExp, max = 12): Promise<string[]> {
  const seen: string[] = [];
  for (let i = 0; i < max; i++) {
    await p.keyboard.press('Tab');
    const f = await focusInfo(p);
    seen.push(f.name || f.tag);
    if (f.tag === 'BUTTON' && (typeof name === 'string' ? f.name === name : name.test(f.name))) { await expectFocusShown(p, name); return seen; }
  }
  throw new Error(`tabTo: «${String(name)}» not reached; visited ${JSON.stringify(seen)}`);
}

export const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
export interface AxeSummary { label: string; url: string; violations: Array<{ id: string; nodes: number; targets: string[] }>; incomplete: Array<{ id: string; nodes: number; items: Array<{ target: string; reason: string }> }>; passes: string[] }
/** axe-core scan (automated subset only; it cannot establish conformance). Saved under test-results/a11y for the report. */
export async function axeScan(p: Page, label: string): Promise<AxeSummary> {
  const r = await new AxeBuilder({ page: p }).withTags(WCAG_TAGS).analyze();
  const s: AxeSummary = {
    label, url: p.url(),
    violations: r.violations.map((v) => ({ id: v.id, nodes: v.nodes.length, targets: v.nodes.slice(0, 5).map((n) => n.target.join(' ')) })),
    // every undecided node with its target and axe's reason, so the report can say which manual check covers it
    incomplete: r.incomplete.map((v) => ({ id: v.id, nodes: v.nodes.length, items: v.nodes.map((n) => ({ target: n.target.join(' '), reason: [...n.any, ...n.all, ...n.none].map((c) => c.message).join(' | ') })) })),
    passes: r.passes.map((v) => v.id),
  };
  mkdirSync('test-results/a11y', { recursive: true });
  writeFileSync(`test-results/a11y/${label}.json`, JSON.stringify(s, null, 2));
  return s;
}
export async function expectNoAxeViolations(p: Page, label: string) {
  const s = await axeScan(p, label);
  expect(s.violations, JSON.stringify(s.violations)).toEqual([]);
  return s;
}
