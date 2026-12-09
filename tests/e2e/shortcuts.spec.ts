// Review of 9266fc0 (WCAG 2.1.4): the single-key shortcuts (W/A/S/D, Q/E, F, V) can be switched off; every action keeps a
// keyboard alternative (arrows, Shift+arrows, Tab + Enter on the buttons, Esc); the setting at the start and every change
// are recorded in the session and shown to the researcher. Default: on.
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { snapshot, ready, tabTo, focusInfo } from './a11yHelpers.ts';

const hold = async (p: Page, key: string, ms: number) => { await p.keyboard.down(key); await p.waitForTimeout(ms); await p.keyboard.up(key); };
const moved = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
const eventsOf = (p: Page) => p.evaluate(() => (window as unknown as { __hri: { exportSession: () => { meta: { input: unknown }; events: Array<{ type: string; actor: string; data: Record<string, unknown> }> } } }).__hri.exportSession());

test('shortcuts=off: letters do nothing; arrows, Shift+arrows and the buttons do everything', async ({ page }) => {
  await page.goto('/?scenario=facturacion&shortcuts=off'); await ready(page);
  await page.keyboard.press('Enter'); // «Empezar»
  await expect(page.getByTestId('shortcuts-toggle')).not.toBeChecked();
  await expect(page.locator('.controls-help')).toContainText('Mayús+←/→ lateral');
  await expect(page.getByTestId('camera-toggle')).toHaveText('Observar al robot');
  const s0 = await snapshot(page);
  for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE']) await hold(page, k, 250);
  await page.keyboard.press('KeyF'); await page.keyboard.press('KeyV');
  const s1 = await snapshot(page);
  expect(moved(s0.passenger.position, s1.passenger.position)).toBeLessThan(1e-6);
  expect(s1.passenger.heading).toBeCloseTo(s0.passenger.heading, 6);
  await expect(page.getByTestId('fids-panel')).toHaveCount(0);
  await expect(page.getByTestId('camera-toggle')).toHaveText('Observar al robot');
  // alternatives: ↑ walks, → turns, Shift+→ steps sideways without turning
  await hold(page, 'ArrowUp', 400);
  const s2 = await snapshot(page); expect(moved(s1.passenger.position, s2.passenger.position)).toBeGreaterThan(0.2);
  await hold(page, 'ArrowRight', 300);
  const s3 = await snapshot(page); expect(Math.abs(s3.passenger.heading - s2.passenger.heading)).toBeGreaterThan(0.1);
  await page.keyboard.down('Shift'); await hold(page, 'ArrowRight', 400); await page.keyboard.up('Shift');
  const s4 = await snapshot(page);
  expect(s4.passenger.heading).toBeCloseTo(s3.passenger.heading, 6);
  expect(moved(s3.passenger.position, s4.passenger.position)).toBeGreaterThan(0.2);
  // board and camera through their buttons; Esc closes the board
  await tabTo(page, 'Panel de facturación'); await page.keyboard.press('Enter');
  await expect(page.getByTestId('fids-panel')).toContainText('Pulsa Esc para cerrar.');
  await page.keyboard.press('Escape'); await expect(page.getByTestId('fids-panel')).toHaveCount(0);
  await tabTo(page, 'Observar al robot'); await page.keyboard.press('Enter');
  await expect(page.getByTestId('camera-toggle')).toHaveText('Volver a mi vista');
  await page.keyboard.press('Enter');
  const s = await eventsOf(page);
  expect(s.meta.input).toEqual({ singleKeyShortcuts: 'off' });
  expect(s.events.filter((e) => e.type === 'participant.shortcuts_changed')).toEqual([]);
});

test('default on; switching them off and on by keyboard during the session is recorded and shown to the researcher', async ({ page, context }) => {
  const researcher = await context.newPage(); await researcher.goto('/?view=researcher');
  await page.goto('/'); await page.bringToFront(); await ready(page);
  await expect(researcher.getByTestId('conn')).toHaveText(/Conectado/, { timeout: 15_000 });
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('shortcuts-toggle')).toBeChecked();
  // reach the checkbox with Tab and switch it with Space
  for (let i = 0; i < 10 && (await focusInfo(page)).tag !== 'INPUT'; i++) await page.keyboard.press('Tab');
  expect((await focusInfo(page)).tag).toBe('INPUT');
  await page.keyboard.press('Space');
  await expect(page.getByTestId('shortcuts-toggle')).not.toBeChecked();
  await expect(researcher.getByTestId('shortcuts')).toHaveAttribute('data-shortcuts', 'off');
  await expect(researcher.getByTestId('shortcuts')).toContainText('desactivados (al empezar: activados)');
  const p0 = (await snapshot(page)).passenger.position; await hold(page, 'KeyW', 300);
  expect(moved(p0, (await snapshot(page)).passenger.position)).toBeLessThan(1e-6);
  await page.keyboard.press('Space');
  await expect(page.getByTestId('shortcuts-toggle')).toBeChecked();
  await hold(page, 'KeyW', 300);
  expect(moved(p0, (await snapshot(page)).passenger.position)).toBeGreaterThan(0.1);
  const [download] = await Promise.all([researcher.waitForEvent('download'), researcher.getByRole('button', { name: 'Exportar JSON' }).click()]);
  const s = JSON.parse(readFileSync((await download.path())!, 'utf8')) as { meta: { input: unknown; appVersion: string }; schema: string; events: Array<{ type: string; actor: string; data: Record<string, unknown> }> };
  expect(s.meta.input).toEqual({ singleKeyShortcuts: 'on' });
  expect(s.meta.appVersion).toBe('0.3.0-b8');
  expect(s.schema).toBe('airport-hri-lab/session@0.2');
  expect(s.events.filter((e) => e.type === 'participant.shortcuts_changed').map((e) => [e.actor, e.data['singleKeyShortcuts']])).toEqual([['participant', 'off'], ['participant', 'on']]);
});
