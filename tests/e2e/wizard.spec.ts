// Block 9 (C09 «Mago de Oz», F3-1…F3-3, D-033): passenger and operator in separate windows. The four branches of the
// script, the participant's own «Guíame», operator errors apart from participant errors, command isolation (duplicates,
// other session, other attempt, reloaded passenger), no operator hint in the participant's view, the final explanation and
// the exports. Every session here is an AUTOMATED TEST (`test=automated`, participant PRUEBA-AUTOMATICA).
import { test, expect, type Page, type BrowserContext } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { snapshot, ready, walkTowards, robotPos, zoneOf, expectNoAxeViolations, tabTo } from './a11yHelpers.ts';

const PASSENGER = '/?mode=wizard&test=automated&participant=PRUEBA-AUTOMATICA';
const HEAD = execSync('git rev-parse HEAD').toString().trim();
type Ev = { type: string; actor: string; attempt: number; data: Record<string, unknown> };
const eventsOf = (p: Page) => p.evaluate(() => (window as unknown as { __hri: { exportSession: () => { events: unknown[] } } }).__hri.exportSession().events as Ev[]);
const wiz = (p: Page) => p.evaluate(() => (window as unknown as { __hri: { snapshot: () => { wizard: { turn: number; responded: boolean; category: string | null; turnOpen: boolean } } } }).__hri.snapshot().wizard);

async function open(context: BrowserContext, extra = '') {
  const op = await context.newPage(); await op.goto('/?view=operator');
  const p = await context.newPage(); await p.goto(PASSENGER + extra); await p.bringToFront(); await ready(p);
  await expect(op.getByTestId('operator-conn')).toContainText('Conectado', { timeout: 15_000 });
  await p.getByRole('button', { name: 'Empezar' }).click();
  await expect.poll(async () => (await snapshot(p)).attempt.status).toBe('open');
  return { op, p };
}
/** One turn through the operator view: marks, transcription, classification, response (`pick` = a non-scripted choice). */
async function turn(op: Page, p: Page, category: string, heard: string, pick?: string) {
  const before = (await wiz(p)).turn;
  await op.getByTestId('op-turn-start').click();
  await expect.poll(async () => (await wiz(p)).turn).toBe(before + 1);
  await op.getByTestId('op-transcript').fill(heard);
  await op.getByTestId('op-turn-end').click();
  await expect.poll(async () => (await wiz(p)).turnOpen).toBe(false);
  await op.getByTestId('op-transcribe').click();
  await op.getByTestId(`op-cat-${category}`).click();
  await expect(op.getByTestId(`op-cat-${category}`)).toHaveAttribute('aria-pressed', 'true');
  if (pick) { await op.getByTestId(`op-resp-${pick}`).click(); await expect(op.getByTestId('op-deviation-warning')).toBeVisible(); await op.getByTestId(`op-resp-${pick}`).click(); }
  else await op.locator('.operator-responses button.primary').click();
  await expect.poll(async () => (await wiz(p)).responded).toBe(true);
  await expect(op.getByTestId('op-result')).toHaveAttribute('data-status', 'applied');
  // the passenger panel confirms the painting of this turn's response, exactly once
  await expect.poll(async () => (await eventsOf(p)).filter((e) => e.type === 'robot.response_presented' && e.data['turn'] === before + 1).length, { timeout: 10_000 }).toBe(1);
}
const kioskTitle = (p: Page) => p.getByTestId('kiosk').locator('h2');

test('complete C09 session: out of catalogue, two clarifications, clear A, the participant presses «Guíame», success, final explanation; exports (sample)', async ({ context }) => {
  test.setTimeout(240_000);
  const researcher = await context.newPage(); await researcher.goto('/?view=researcher');
  const { op, p } = await open(context);
  // the participant's view: the instruction and the separate card, no «Pedir ayuda» (the request is oral)
  await expect(p.getByTestId('task-strip')).toContainText('Tienes que facturar. Pídele al robot de viva voz que te ayude a llegar a tu mostrador.');
  await expect(p.getByTestId('wizard-chip')).toHaveText('Mostrador A');
  await expect(p.getByTestId('kiosk').getByRole('button')).toHaveCount(0);
  await p.screenshot({ path: 'docs/screenshots/b9-pasajero-1-peticion-oral.png' });
  await turn(op, p, 'off_task', '¿dónde está el baño?');
  await expect(kioskTitle(p)).toHaveText('Puedo ayudarte a llegar a un mostrador. ¿A qué mostrador quieres ir?');
  await turn(op, p, 'out_of_catalogue', 'quiero ir a la puerta de embarque');
  await expect(kioskTitle(p)).toHaveText('En esta prueba puedo acompañarte al mostrador A o al B. ¿A cuál quieres ir?');
  await turn(op, p, 'ambiguous', 'pues al mío');
  await expect(kioskTitle(p)).toHaveText('¿A qué mostrador quieres ir?');
  await p.screenshot({ path: 'docs/screenshots/b9-pasajero-2-aclaracion.png' });
  await turn(op, p, 'ambiguous', 'al de facturar');
  await expect(kioskTitle(p)).toHaveText('Dime la letra de tu mostrador');
  await turn(op, p, 'clear_A', 'a la A');
  await op.screenshot({ path: 'docs/screenshots/b9-operador-1-tramitado.png' });
  // routing shows the existing confirmation; the operator view has no «Guíame»
  await expect(kioskTitle(p)).toHaveText('¿Te acompaño a este mostrador?');
  await expect(op.getByRole('button', { name: 'Guíame' })).toHaveCount(0);
  await p.bringToFront(); await p.screenshot({ path: 'docs/screenshots/b9-pasajero-3-confirmacion.png' });
  expect((await snapshot(p)).attempt).toMatchObject({ status: 'open' });
  await p.getByRole('button', { name: 'Guíame' }).click();
  await walkTowards(p, robotPos, (s) => s.robot.state === 'arrived', 120_000, 2.2);
  await walkTowards(p, (s) => zoneOf(s, 'CK-A'), (s) => s.passenger.inZoneOf === 'CK-A', 30_000, 0.3);
  await expect.poll(async () => (await snapshot(p)).attempt.status, { timeout: 10_000 }).toBe('closed');
  // final explanation of C09
  await op.bringToFront(); await op.getByTestId('op-debrief').click();
  await expect(p.getByTestId('debrief')).toBeVisible();
  await expect(p.getByTestId('debrief')).toContainText('si prefieres que no utilicemos tus datos, comunicárselo ahora a quien modera');
  await p.bringToFront(); await p.screenshot({ path: 'docs/screenshots/b9-pasajero-4-explicacion-final.png' });
  await op.bringToFront(); await op.screenshot({ path: 'docs/screenshots/b9-operador-2-registro.png' });
  // researcher: condition shown; JSON and the four CSV downloaded → the sample session of this block
  await researcher.bringToFront();
  await expect(researcher.getByTestId('control')).toContainText('Mago de Oz (C09) · voz simulada');
  await expect(researcher.getByTestId('control')).toContainText('prueba automática');
  await researcher.screenshot({ path: 'docs/screenshots/b9-investigador.png' });
  mkdirSync('docs/samples/c09', { recursive: true });
  const dl = async (click: () => Promise<void>, name: string) => { const [d] = await Promise.all([researcher.waitForEvent('download'), click()]); copyFileSync((await d.path())!, `docs/samples/c09/${name}`); return readFileSync(`docs/samples/c09/${name}`, 'utf8'); };
  const json = JSON.parse(await dl(() => researcher.getByRole('button', { name: 'Exportar JSON' }).click(), 'sesion-prueba-automatica.json')) as { meta: Record<string, any>; params: Record<string, any>; events: Ev[] };
  await dl(() => researcher.getByTestId('export-csv-events').click(), 'sesion-prueba-automatica_eventos.csv');
  await dl(() => researcher.getByTestId('export-csv-poses').click(), 'sesion-prueba-automatica_poses.csv');
  const attempts = await dl(() => researcher.getByTestId('export-csv-attempts').click(), 'sesion-prueba-automatica_intentos.csv');
  const turns = await dl(() => researcher.getByTestId('export-csv-turns').click(), 'sesion-prueba-automatica_turnos.csv');
  expect(json.meta.automatedTest).toBe(true);
  expect(json.meta.sessionType).toBe('demo');
  expect(json.meta.participantCode).toBe('PRUEBA-AUTOMATICA');
  expect(json.meta.conditions).toEqual({ following: 'fixed', collisions: 'off', control: 'wizard', channel: 'oral_request_written_response', graphics: 'legacy' });
  expect(json.meta.config.wizardScriptId).toBe('c09-v2');
  expect(json.meta.appVersion).toBe('0.4.0-b9');
  expect(json.params.control).toEqual({ mode: 'wizard', channel: 'oral_request_written_response', scriptId: 'c09-v2' });
  expect(json.meta.build.commit).toBe(HEAD);
  const types = json.events.map((e) => e.type);
  expect(types.filter((t) => t === 'operator.response_selected')).toHaveLength(5);
  const presented = json.events.filter((e) => e.type === 'robot.response_presented');
  expect(presented.map((e) => e.data['turn'])).toEqual([1, 2, 3, 4, 5]);
  expect(presented.every((e) => e.data['confirmedBy'] === 'passenger_panel' && (e.data['presentationLatencyFromDecisionRealMs'] as number) >= 0)).toBe(true);
  for (const e of presented) { const dec = json.events.find((d) => d.type === 'operator.response_selected' && d.data['turn'] === e.data['turn'])!; expect((e as unknown as { t_real: number }).t_real).toBeGreaterThan((dec as unknown as { t_real: number }).t_real); }
  expect(types).not.toContain('robot.presentation_confirmation_rejected');
  expect(json.events.filter((e) => e.type === 'operator.turn_started').every((e) => e.data['boundary'] === 'manual')).toBe(true);
  expect(json.events.find((e) => e.type === 'participant.guide_requested')!.actor).toBe('participant');
  expect(json.events.find((e) => e.type === 'system.attempt_closed')!.data).toMatchObject({ outcome: 'success_independent', errors: 0 });
  expect(types).toContain('operator.debrief_shown');
  expect(attempts).toContain('wizard'); expect(turns.trim().split('\r\n')).toHaveLength(6);
  const th = turns.split('\r\n')[0]!.split(','), tr = turns.split('\r\n')[1]!.split(',');
  expect([tr[th.indexOf('applied_kind')], tr[th.indexOf('presented_confirmed')], tr[th.indexOf('presented_confirmed_by')]]).toEqual(['redirect', 'true', 'passenger_panel']);
  writeFileSync('docs/samples/c09/LEEME.md', `# Sesión de prueba C09 (Mago de Oz)\n\nGenerada por la prueba automática \`tests/e2e/wizard.spec.ts\` sobre el commit \`${HEAD}\`. **No son datos de participantes:** \`meta.automatedTest = true\`, \`sessionType = demo\` y participante \`PRUEBA-AUTOMATICA\`. Las transcripciones las escribe la prueba.\n\nRecorrido: petición ajena a la tarea → destino fuera del catálogo → dos aclaraciones → petición clara de A → confirmación → «Guíame» del participante → éxito → explicación final. Cada respuesta lleva su decisión (\`operator.response_selected\`) y la confirmación de pintado del panel del pasajero (\`robot.response_presented\`). Formato: \`docs/DATA_DICTIONARY.md\` (§1, §2.5 y §5).\n`);
});

test('clear request for B: routed without correction; discrepancy recorded; «Guíame» towards B is the participant\'s error', async ({ context }) => {
  const { op, p } = await open(context);
  await turn(op, p, 'clear_B', 'al mostrador B');
  await expect(p.getByTestId('kiosk')).toContainText('Mostrador B');
  await p.bringToFront(); await p.getByRole('button', { name: 'Guíame' }).click();
  const ev = await eventsOf(p);
  expect(ev.find((e) => e.type === 'system.request_target_discrepancy')!.data).toMatchObject({ requested: 'CK-B', target: 'CK-A' });
  expect(ev.filter((e) => e.type === 'participant.error').map((e) => e.data['kind'])).toEqual(['wrong_destination_requested']);
  expect(ev.filter((e) => e.type === 'operator.error')).toEqual([]);
});

test('still not concrete after two clarifications: «Puedes elegir tu mostrador en la pantalla» with the list; the participant chooses by touch', async ({ context }) => {
  const { op, p } = await open(context);
  for (const heard of ['no sé', 'el de la maleta', 'el que me toque']) await turn(op, p, 'ambiguous', heard);
  await expect(kioskTitle(p)).toHaveText('Puedes elegir tu mostrador en la pantalla');
  await p.bringToFront(); await p.getByRole('button', { name: 'Mostrador A' }).click();
  await expect(kioskTitle(p)).toHaveText('¿Te acompaño a este mostrador?');
  expect((await eventsOf(p)).find((e) => e.type === 'participant.destination_selected')!.actor).toBe('participant');
});

test('a response outside the branch needs a second click and is an OPERATOR error, not the participant\'s', async ({ context }) => {
  const { op, p } = await open(context);
  await turn(op, p, 'ambiguous', 'eh…', 'offer_screen_choice');
  const ev = await eventsOf(p);
  expect(ev.find((e) => e.type === 'operator.error')!.data).toMatchObject({ kind: 'script_deviation', expectedResponseId: 'clarify_which', chosenResponseId: 'offer_screen_choice' });
  expect((await snapshot(p)).attempt.errors).toBe(0);
});

test('isolation: duplicate command, another session, another attempt and a reloaded passenger are refused and recorded', async ({ context }) => {
  const { op, p } = await open(context);
  const raw = (msg: Record<string, unknown>) => op.evaluate((m) => { const c = new BroadcastChannel('airport-hri-lab/v2'); c.postMessage(m); c.close(); }, msg);
  const s0 = await snapshot(p) as unknown as { meta: { sessionId: string }; attempt: { attempt: number } };
  const base = { kind: 'wizard', sessionId: s0.meta.sessionId, attempt: s0.attempt.attempt, turn: null, op: 'turn_start' };
  await raw({ ...base, commandId: 'dup-1' }); await raw({ ...base, commandId: 'dup-1' });
  await raw({ ...base, commandId: 'x-1', sessionId: 'S-OTRA' });
  await raw({ ...base, commandId: 'x-2', attempt: 9 });
  await expect.poll(async () => (await eventsOf(p)).filter((e) => e.type === 'operator.command_rejected').map((e) => e.data['reason'])).toEqual(['duplicate', 'other_session', 'other_attempt']);
  expect((await wiz(p)).turn).toBe(1); // the duplicated turn_start applied once
  // reload: a NEW session; the operator binds to it; a command for the old session is refused by the new one
  await p.reload(); await ready(p);
  await expect.poll(async () => op.getByTestId('operator-conn').textContent(), { timeout: 15_000 }).not.toContain(s0.meta.sessionId);
  await raw({ ...base, commandId: 'old-1' });
  await expect.poll(async () => (await eventsOf(p)).filter((e) => e.type === 'operator.command_rejected').map((e) => e.data['reason'])).toEqual(['other_session']);
});

test('the participant\'s view shows no trace of the operator; transcripts and notes never reach it', async ({ context }) => {
  const { op, p } = await open(context);
  await turn(op, p, 'ambiguous', 'TRANSCRIPCION-SECRETA');
  await op.getByTestId('op-note').fill('NOTA-SECRETA'); await op.getByTestId('op-note-add').click();
  await expect.poll(async () => (await eventsOf(p)).some((e) => e.type === 'operator.note')).toBe(true);
  const text = (await p.locator('body').innerText()).toLowerCase();
  for (const w of ['operador', 'mago de oz', 'voz simulada', 'transcripcion-secreta', 'nota-secreta', 'guion']) expect(text).not.toContain(w);
});

test('review of PR #19: a late note for an earlier turn is refused; the task card does not invite to touch the screen; presentation pending while out of reach', async ({ context }) => {
  const op = await context.newPage(); await op.goto('/?view=operator');
  const p = await context.newPage(); await p.goto(PASSENGER); await p.bringToFront(); await ready(p);
  await expect(p.getByTestId('task-dialog')).toContainText('pídele ayuda de viva voz');
  await expect(p.getByTestId('task-dialog')).not.toContainText('Usa la pantalla del robot');
  await expect(op.getByTestId('operator-conn')).toContainText('Conectado', { timeout: 15_000 });
  await p.getByRole('button', { name: 'Empezar' }).click();
  await expect.poll(async () => (await snapshot(p)).attempt.status).toBe('open');
  const s0 = await snapshot(p) as unknown as { meta: { sessionId: string } };
  const raw = (msg: Record<string, unknown>) => op.evaluate((m) => { const c = new BroadcastChannel('airport-hri-lab/v2'); c.postMessage(m); c.close(); }, msg);
  await turn(op, p, 'clear_A', 'a la A');
  await op.getByTestId('op-turn-start').click(); await expect.poll(async () => (await wiz(p)).turn).toBe(2);
  await raw({ kind: 'wizard', commandId: 'late-note', sessionId: s0.meta.sessionId, attempt: 1, turn: 1, op: 'note', text: 'nota atrasada' });
  await expect.poll(async () => (await eventsOf(p)).filter((e) => e.type === 'operator.command_rejected').map((e) => [e.data['op'], e.data['reason']])).toEqual([['note', 'stale_turn']]);
  expect((await eventsOf(p)).filter((e) => e.type === 'operator.note')).toEqual([]);
  // the operator view sends notes for the current turn
  await op.getByTestId('op-note').fill('nota del turno 2'); await op.getByTestId('op-note-add').click();
  await expect.poll(async () => (await eventsOf(p)).filter((e) => e.type === 'operator.note').map((e) => e.data['turn'])).toEqual([2]);
});

test('review of PR #19: a response decided while the participant is out of reach is confirmed only when the panel paints it', async ({ context }) => {
  const { op, p } = await open(context);
  // walk away beyond 4 m: the panel shows «Acércate…» and the response cannot be painted
  await p.bringToFront(); await p.keyboard.down('KeyS'); await p.waitForTimeout(3500); await p.keyboard.up('KeyS');
  await expect.poll(async () => (await snapshot(p)).canUseKiosk).toBe(false);
  await op.bringToFront();
  await op.getByTestId('op-turn-start').click(); await expect.poll(async () => (await wiz(p)).turn).toBe(1);
  await op.getByTestId('op-turn-end').click(); await op.getByTestId('op-cat-ambiguous').click(); await op.locator('.operator-responses button.primary').click();
  await expect.poll(async () => (await wiz(p)).responded).toBe(true);
  await expect(op.getByTestId('op-presentation')).toHaveAttribute('data-state', 'pending');
  await p.waitForTimeout(1500);
  expect((await eventsOf(p)).filter((e) => e.type === 'robot.response_presented')).toEqual([]);
  // the participant comes back within reach: the panel paints the reply and the confirmation is sent once
  await p.bringToFront(); await walkTowards(p, robotPos, (s) => s.canUseKiosk, 30_000, 2.5);
  await expect.poll(async () => (await eventsOf(p)).filter((e) => e.type === 'robot.response_presented').length, { timeout: 10_000 }).toBe(1);
  const dec = (await eventsOf(p)).find((e) => e.type === 'operator.response_selected')!, pres = (await eventsOf(p)).find((e) => e.type === 'robot.response_presented')!;
  expect(pres.data['presentationLatencyFromDecisionRealMs'] as number).toBeGreaterThan(1000);
  expect((pres as unknown as { t_real: number }).t_real - (dec as unknown as { t_real: number }).t_real).toBeGreaterThan(1000);
  await expect(op.getByTestId('op-presentation')).toHaveAttribute('data-state', 'confirmed');
  expect((await eventsOf(p)).filter((e) => e.type === 'robot.presentation_confirmation_rejected')).toEqual([]);
});

for (const [query, why] of [['&scenario=facturacion', 'escenario'], ['&following=adaptive', 'guiado fijo'], ['&collisions=on', 'colisiones'], ['&task=T-B', 'tarea']] as const) {
  test(`C09 refuses another configuration (${query}) before any session exists`, async ({ page }) => {
    await page.goto(PASSENGER + query);
    await expect(page.getByTestId('wizard-config-error')).toContainText('Configuración no válida para el modo C09');
    await expect(page.getByTestId('wizard-config-error')).toContainText(why === 'escenario' ? 'el escenario debe ser la misión A/B' : why === 'guiado fijo' ? 'el guiado debe ser fijo' : why === 'colisiones' ? 'las colisiones deben estar desactivadas' : 'la tarea debe ser T-A');
    expect(await page.evaluate(() => Boolean((window as unknown as { __hri?: unknown }).__hri))).toBe(false);
  });
}

test('the default mission is untouched: no wizard condition, «Pedir ayuda» on the robot screen, operator view reports it', async ({ context }) => {
  const op = await context.newPage(); await op.goto('/?view=operator');
  const p = await context.newPage(); await p.goto('/'); await ready(p);
  await p.getByRole('button', { name: 'Empezar' }).click();
  await expect(p.getByRole('button', { name: 'Pedir ayuda' })).toBeVisible();
  expect(((await snapshot(p)) as unknown as { meta: { conditions: unknown } }).meta.conditions).toEqual({ following: 'fixed', collisions: 'off', control: 'scripted', channel: 'screen', graphics: 'legacy' });
  await expect(op.getByTestId('operator-not-wizard')).toBeVisible({ timeout: 15_000 });
});

test('accessibility of the new screens: operator view, C09 reply and final explanation have no axe violations; the operator view works by keyboard', async ({ context }) => {
  const { op, p } = await open(context);
  await turn(op, p, 'ambiguous', 'no sé');
  await expectNoAxeViolations(op, 'b9-operator');
  await expectNoAxeViolations(p, 'b9-passenger-reply');
  // keyboard: Tab reaches «Inicio de turno» and Enter presses it
  await op.bringToFront(); await op.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await tabTo(op, 'Inicio de turno', 20); await op.keyboard.press('Enter');
  await expect.poll(async () => (await wiz(p)).turn).toBe(2);
});
