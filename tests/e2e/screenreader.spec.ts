// Review of 9266fc0 (4.1.3, 4.1.2): what a screen reader receives along a route — the accessibility tree that Chrome exposes
// (the one VoiceOver reads on macOS) and every change of the panel's polite status region, recorded with a MutationObserver.
// It is NOT a VoiceOver session: it checks the information offered to assistive technology, not how a reader speaks it.
import { test, expect, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { snapshot, ready, dist, walkTowards, robotPos, zoneOf, tabTo } from './a11yHelpers.ts';

const record = (p: Page) => p.evaluate(() => {
  const w = window as unknown as { __announced: string[] };
  w.__announced = [];
  const el = document.querySelector('[data-testid="kiosk-status"]')!;
  const text = () => (el as HTMLElement).innerText.replace(/\s+/g, ' ').trim();
  w.__announced.push(`[inicial] ${text()}`);
  new MutationObserver(() => { const t = text(); if (w.__announced.at(-1) !== t) w.__announced.push(t); }).observe(el, { childList: true, characterData: true, subtree: true });
});
const announced = (p: Page) => p.evaluate(() => (window as unknown as { __announced: string[] }).__announced);
const trees: Record<string, string> = {};
const tree = async (p: Page, label: string) => { trees[label] = await p.locator('body').ariaSnapshot(); return trees[label]!; };

test('A/B, adaptive following: task, selection, confirmation, wait, recovery (also withdrawn) and success reach assistive technology', async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto('/?following=adaptive'); await ready(page);
  // task: a modal dialog named by the instruction, with «Empezar»
  const t0 = await tree(page, '1-tarea');
  expect(t0).toContain('dialog "Tarea · intento 1 Llega al Mostrador A con ayuda del robot."');
  expect(t0).toContain('button "Empezar"');
  await record(page);
  await page.keyboard.press('Enter');
  await tabTo(page, 'Pedir ayuda'); await page.keyboard.press('Enter');
  const t1 = await tree(page, '2-seleccion');
  expect(t1).toContain('region "Pantalla del robot"');
  expect(t1).toMatch(/- status:\n\s+- heading "¿A qué mostrador vas\?"/);
  expect(t1).toContain('button "Mostrador A"');
  await tabTo(page, 'Mostrador A'); await page.keyboard.press('Enter');
  await tree(page, '3-confirmacion');
  await tabTo(page, 'Guíame'); await page.keyboard.press('Enter');
  // wait: the passenger stays; then comes within 4 m but not within 3 m
  await expect.poll(async () => (await snapshot(page)).robot.state, { timeout: 40_000 }).toBe('waiting_passenger');
  await walkTowards(page, robotPos, (s) => s.canUseKiosk && dist(s) > 3.3, 30_000);
  await page.waitForTimeout(300);
  const t4 = await tree(page, '4-espera');
  await expect(page.getByTestId('kiosk-status')).toHaveAttribute('data-announcement', 'Te espero aquí. Te has quedado atrás. Acércate para continuar.');
  expect(t4).toMatch(/- status:\n\s+- heading "Te espero aquí."[^\n]*\n\s+- paragraph: Te has quedado atrás/);
  expect(t4).not.toContain('button "Reanudar"');
  // recovery: within 3 m for 1 s → «Reanudar» appears and the status says so (the title does not change)
  await walkTowards(page, robotPos, (s) => dist(s) <= 2.4, 30_000);
  await expect(page.getByRole('button', { name: 'Reanudar' })).toBeVisible({ timeout: 10_000 });
  const t5 = await tree(page, '5-recuperacion');
  await expect(page.getByTestId('kiosk-status')).toHaveAttribute('data-announcement', 'Te espero aquí. Ya estás cerca. Pulsa «Reanudar» para seguir.');
  expect(t5).toMatch(/- status:\n\s+- heading "Te espero aquí."[^\n]*\n\s+- paragraph: Ya estás cerca. Pulsa «Reanudar» para seguir./);
  expect(t5.match(/Ya estás cerca/g)?.length, 'the message is read once').toBe(1);
  // withdrawn: back beyond 3 m → «Reanudar» disappears and the status says so
  await page.keyboard.down('KeyS');
  for (let i = 0; i < 200 && dist(await snapshot(page)) <= 3.15; i++) await page.waitForTimeout(15);
  await page.keyboard.up('KeyS');
  await expect(page.getByRole('button', { name: 'Reanudar' })).toHaveCount(0, { timeout: 5_000 });
  await tree(page, '6-recuperacion-retirada');
  await walkTowards(page, robotPos, (s) => dist(s) <= 2.4, 30_000);
  await expect(page.getByRole('button', { name: 'Reanudar' })).toBeVisible({ timeout: 10_000 });
  await tabTo(page, 'Reanudar'); await page.keyboard.press('Enter');
  // success
  await walkTowards(page, robotPos, (s) => s.robot.state === 'arrived', 120_000, 2.2);
  await walkTowards(page, (s) => zoneOf(s, 'CK-A'), (s) => s.passenger.inZoneOf === 'CK-A', 30_000, 0.3);
  await expect.poll(async () => (await snapshot(page)).attempt.status, { timeout: 10_000 }).toBe('closed');
  await expect(page.getByTestId('kiosk')).toHaveAttribute('data-view', 'success'); // the panel redraws on the next publish (≤ 100 ms)
  const t7 = await tree(page, '7-exito');
  expect(t7).toMatch(/- status:\n\s+- heading "Has llegado ✓"[^\n]*\n\s+- paragraph: Mostrador A/);
  expect(t7).toMatch(/status: Tarea finalizada/);
  const a = await announced(page);
  mkdirSync('test-results/a11y', { recursive: true });
  writeFileSync('test-results/a11y/screenreader-announcements.json', JSON.stringify(a, null, 2));
  writeFileSync('test-results/a11y/screenreader-trees.json', JSON.stringify(trees, null, 2));
  // the announcements, in order (others may sit in between: out of reach, guiding…)
  const expected = [
    'Hola. Puedo acompañarte a tu mostrador.',
    '¿A qué mostrador vas?',
    '¿Te acompaño a este mostrador? Mostrador A',
    'Sígueme. Mostrador A',
    'Te espero aquí. Te has quedado atrás. Acércate para continuar.',
    'Te espero aquí. Ya estás cerca. Pulsa «Reanudar» para seguir.',
    'Te espero aquí. Te has quedado atrás. Acércate para continuar.',
    'Te espero aquí. Ya estás cerca. Pulsa «Reanudar» para seguir.',
    'Sígueme. Mostrador A',
    'Mostrador A · Te espero aquí Mostrador A',
    'Has llegado ✓ Mostrador A',
  ];
  let i = 0; for (const x of a) if (x === expected[i]) i++;
  expect(i, JSON.stringify(a, null, 1)).toBe(expected.length);
  expect(a.length, 'no flood: the remaining distance is not announced').toBeLessThan(30);
});
