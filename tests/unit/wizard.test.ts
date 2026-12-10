// Block 9 (C09, F3-1…F3-3, D-033): «Mago de Oz» mode — the four branches of the script, the participant keeps «Guíame»,
// operator data apart from participant data, command isolation, configuration identity and exports.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { floorPlanSchema } from '../../src/sim/world/floorplan.ts';
import { scenarioSchema } from '../../src/sim/world/scenario.ts';
import { MissionSim, DEFAULT_MISSION_PARAMS, wizardConfigProblem, type MissionParams } from '../../src/sim/mission/mission.ts';
import { wizardScriptSchema, WIZARD_CHANNEL, expectedResponse } from '../../src/sim/wizard/script.ts';
import { applyWizardCommand, type WizardMsg } from '../../src/apps/shared/session.ts';
import { summarize } from '../../src/sim/mission/summary.ts';
import { attemptsCsv, turnsCsv, sessionIds, sessionCsvFiles, NOT_APPLICABLE, UNKNOWN } from '../../src/sim/export/csv.ts';
import { kioskModel } from '../../src/apps/shared/kioskModel.ts';
import { hashOf } from '../../src/sim/build/hash.ts';

const plan = floorPlanSchema.parse(JSON.parse(readFileSync('src/data/floorplans/t4-p2-checkin.json', 'utf8')));
const ab = scenarioSchema.parse(JSON.parse(readFileSync('src/data/scenarios/t4-p2-checkin.scenario.json', 'utf8')));
const fact = scenarioSchema.parse(JSON.parse(readFileSync('src/data/scenarios/t4-p2-facturacion.scenario.json', 'utf8')));
const script = wizardScriptSchema.parse(JSON.parse(readFileSync('src/data/wizard/c09.script.json', 'utf8')));
const WIZ: MissionParams = { ...DEFAULT_MISSION_PARAMS, control: { mode: 'wizard', channel: WIZARD_CHANNEL, scriptId: script.id } };
const clocks = () => { let r = 0; return { wall: () => '2026-12-10T00:00:00.000Z', real: () => (r += 7) }; };
const newSim = (id = 'S-WIZ') => { const s = new MissionSim(plan, ab, { sessionId: id, automatedTest: true }, WIZ, clocks(), undefined, script); s.acceptTask('T-A'); return s; };
const run = (sim: MissionSim, sec: number) => { for (let i = 0; i < Math.round(sec / 0.05); i++) sim.step(0.05); };
type Cat = 'clear_A' | 'clear_B' | 'ambiguous' | 'out_of_catalogue';
/** one operator turn, as the operator view does it; `pick` overrides the scripted response (a deviation) */
const turn = (sim: MissionSim, cat: Cat, pick?: string) => {
  const t = sim.wizardTurnStart(); if (!t.ok) throw new Error(t.reason);
  run(sim, 1); expect(sim.wizardTurnEnd(t.turn).ok).toBe(true);
  expect(sim.wizardTranscribe(t.turn, `lo que dijo (${cat})`).ok).toBe(true);
  expect(sim.wizardClassify(t.turn, cat).ok).toBe(true);
  const r = sim.wizardRespond(t.turn, pick ?? sim.snapshot().wizard!.expectedResponseId!); expect(r.ok, r.reason).toBe(true);
  run(sim, 0.2);
  return t.turn;
};
const types = (sim: MissionSim) => sim.events().map((e) => e.type);
const shown = (sim: MissionSim) => kioskModel(sim.snapshot());

describe('C09 script (Work, 2026-12-10)', () => {
  it('the script file is valid and holds the approved texts', () => {
    expect(script.instruction['es']).toBe('Tienes que facturar. Pídele al robot de viva voz que te ayude a llegar a tu mostrador.');
    expect(script.card['es']).toBe('Mostrador A');
    expect(script.responses.map((r) => r.text?.['es']).filter(Boolean)).toEqual(['¿A qué mostrador quieres ir?', 'Dime la letra de tu mostrador', 'Puedes elegir tu mostrador en la pantalla', 'En esta prueba puedo acompañarte al mostrador A o al B. ¿A cuál quieres ir?']);
    expect(script.channel).toBe('oral_request_written_response');
  });
  it('clear request for A → A is routed without clarification: the existing confirmation; «Guíame» stays the participant\'s', () => {
    const sim = newSim();
    turn(sim, 'clear_A');
    expect(sim.snapshot().kiosk).toBe('confirm');
    expect(shown(sim).buttons.map((b) => b.label)).toEqual(['Guíame', 'Cambiar']);
    expect(sim.attempt().guideRequestedFor).toBeNull(); // the operator never starts the guidance
    expect(types(sim)).not.toContain('participant.guide_requested');
    expect(types(sim)).not.toContain('participant.destination_selected');
    expect(sim.requestGuide()).toBe(true); // the participant does
    expect(types(sim).filter((t) => t === 'operator.response_selected')).toHaveLength(1);
  });
  it('clear request for B → B is routed, NOT corrected to A; the discrepancy with the task is recorded', () => {
    const sim = newSim();
    turn(sim, 'clear_B');
    expect(sim.attempt().selectedCounterId).toBe('CK-B');
    const d = sim.events().find((e) => e.type === 'system.request_target_discrepancy')!;
    expect(d.data).toMatchObject({ requested: 'CK-B', target: 'CK-A', basis: 'operator_classification' });
    expect(sim.events().filter((e) => e.type === 'operator.error')).toEqual([]); // following the script is not an operator error
    expect(sim.attempt().errors).toBe(0); // and asking for B is not yet a participant error: «Guíame» towards B would be
    sim.requestGuide();
    expect(sim.attempt().errors).toBe(1);
  });
  it('ambiguous → «¿A qué…?», still ambiguous → «Dime la letra…», not concrete → «Puedes elegir… en la pantalla» with the list', () => {
    const sim = newSim();
    turn(sim, 'ambiguous'); expect(shown(sim)).toMatchObject({ view: 'wizard_reply', title: '¿A qué mostrador quieres ir?', buttons: [] });
    turn(sim, 'ambiguous'); expect(shown(sim)).toMatchObject({ view: 'wizard_reply', title: 'Dime la letra de tu mostrador', buttons: [] });
    turn(sim, 'ambiguous'); const m = shown(sim);
    expect(m.view).toBe('choose'); expect(m.title).toBe('Puedes elegir tu mostrador en la pantalla');
    expect(m.buttons.map((b) => b.label)).toEqual(['Mostrador A', 'Mostrador B']);
    // the participant chooses by touch: the existing flow
    expect(sim.selectDestination('CK-A')).toBe(true); expect(sim.snapshot().kiosk).toBe('confirm');
    expect(summarize(sim.exportSession())[0]!.wizard).toMatchObject({ turns: 3, clarifications: 3, reformulations: 2, operatorErrors: 0 });
  });
  it('out of catalogue → the A-or-B information; then the branches of C09 go on (ambiguous ladder not reset by it)', () => {
    const sim = newSim();
    turn(sim, 'ambiguous');
    turn(sim, 'out_of_catalogue'); expect(shown(sim).title).toBe('En esta prueba puedo acompañarte al mostrador A o al B. ¿A cuál quieres ir?');
    turn(sim, 'ambiguous'); expect(shown(sim).title).toBe('Dime la letra de tu mostrador'); // second clarification
    turn(sim, 'clear_A'); expect(sim.snapshot().kiosk).toBe('confirm');
    expect(expectedResponse(script, 'ambiguous', 0)).toBe('clarify_which');
    expect(summarize(sim.exportSession())[0]!.wizard).toMatchObject({ turns: 4, clarifications: 2, reformulations: 3 });
  });
});

describe('operator data apart from participant data (F3-3)', () => {
  it('transcription, decision and presented response are three records; none is a participant event; the transcript never reaches the screen', () => {
    const sim = newSim();
    turn(sim, 'ambiguous');
    const ev = sim.events();
    const tr = ev.find((e) => e.type === 'operator.request_transcribed')!, dec = ev.find((e) => e.type === 'operator.response_selected')!, pres = ev.find((e) => e.type === 'robot.response_presented')!;
    expect([tr.actor, dec.actor, pres.actor]).toEqual(['operator', 'operator', 'robot']);
    expect(tr.data).toMatchObject({ origin: 'manual_transcription', text: 'lo que dijo (ambiguous)' });
    expect(dec.data).toMatchObject({ responseId: 'clarify_which', expectedResponseId: 'clarify_which', followsScript: true });
    expect(pres.data).toMatchObject({ responseId: 'clarify_which', kind: 'clarification', text: '¿A qué mostrador quieres ir?' });
    expect(typeof pres.data['latencyFromTurnEndRealMs']).toBe('number');
    expect(ev.filter((e) => e.actor === 'participant').map((e) => e.type)).toEqual(['participant.task_accepted']);
    expect(JSON.stringify(shown(sim))).not.toContain('lo que dijo');
  });
  it('turn boundaries are declared manual; a script deviation is an OPERATOR error, not a participant error', () => {
    const sim = newSim();
    turn(sim, 'ambiguous', 'clarify_letter'); // the script prescribes «¿A qué mostrador quieres ir?»
    const err = sim.events().find((e) => e.type === 'operator.error')!;
    expect(err.data).toMatchObject({ kind: 'script_deviation', expectedResponseId: 'clarify_which', chosenResponseId: 'clarify_letter' });
    expect(sim.attempt().errors).toBe(0);
    expect(sim.events().filter((e) => e.type.startsWith('operator.turn_')).every((e) => e.data['boundary'] === 'manual')).toBe(true);
    expect(summarize(sim.exportSession())[0]!.wizard!.operatorErrors).toBe(1);
  });
  it('only scripted responses: an id outside the script is refused and nothing is shown', () => {
    const sim = newSim();
    const t = sim.wizardTurnStart(); if (!t.ok) throw new Error();
    sim.wizardTurnEnd(t.turn); sim.wizardClassify(t.turn, 'ambiguous');
    expect(sim.wizardRespond(t.turn, 'texto improvisado')).toEqual({ ok: false, reason: 'not_in_script' });
    expect(sim.snapshot().kiosk).toBe('welcome');
  });
  it('steps out of order are refused: respond before the end of the turn, before classifying, twice; route after «Guíame»', () => {
    const sim = newSim();
    const t = sim.wizardTurnStart(); if (!t.ok) throw new Error();
    expect(sim.wizardRespond(t.turn, 'route_CK-A').reason).toBe('turn_not_ended');
    sim.wizardTurnEnd(t.turn);
    expect(sim.wizardRespond(t.turn, 'route_CK-A').reason).toBe('not_classified');
    sim.wizardClassify(t.turn, 'clear_A'); expect(sim.wizardRespond(t.turn, 'route_CK-A').ok).toBe(true);
    expect(sim.wizardRespond(t.turn, 'route_CK-A').reason).toBe('already_responded');
    sim.requestGuide();
    const t2 = sim.wizardTurnStart(); if (!t2.ok) throw new Error(); sim.wizardTurnEnd(t2.turn); sim.wizardClassify(t2.turn, 'clear_B');
    expect(sim.wizardRespond(t2.turn, 'route_CK-B').reason).toBe('guidance_already_requested');
  });
  it('the final explanation only once the attempt is closed, once', () => {
    const sim = newSim();
    expect(sim.wizardDebrief().reason).toBe('attempt_not_closed');
    sim.abandon('test');
    expect(sim.wizardDebrief().ok).toBe(true);
    expect(sim.snapshot().wizard!.debrief).toBe(true);
    expect(sim.wizardDebrief().reason).toBe('already_shown');
  });
});

describe('command isolation (sessions, attempts, duplicates)', () => {
  const cmd = (sim: MissionSim, over: Partial<WizardMsg>): WizardMsg => ({ kind: 'wizard', commandId: `c-${Math.random()}`, sessionId: sim.meta.sessionId, attempt: sim.attempt().attempt, turn: null, op: 'turn_start', ...over });
  it('rejects commands for another session, a repeated command id, another attempt and a stale turn — and records them as operator data', () => {
    const sim = newSim('S-ONE');
    expect(applyWizardCommand(sim, cmd(sim, { sessionId: 'S-OTHER' }))).toEqual({ status: 'rejected', reason: 'other_session' });
    const c = cmd(sim, { commandId: 'same' });
    expect(applyWizardCommand(sim, c)).toEqual({ status: 'applied' });
    expect(applyWizardCommand(sim, c)).toEqual({ status: 'rejected', reason: 'duplicate' });
    expect(sim.snapshot().wizard!.turn).toBe(1); // applied once
    expect(applyWizardCommand(sim, cmd(sim, { attempt: 2 }))).toEqual({ status: 'rejected', reason: 'other_attempt' });
    expect(applyWizardCommand(sim, cmd(sim, { op: 'turn_end', turn: 7 }))).toEqual({ status: 'rejected', reason: 'stale_turn' });
    const rej = sim.events().filter((e) => e.type === 'operator.command_rejected');
    expect(rej.map((e) => e.data['reason'])).toEqual(['other_session', 'duplicate', 'other_attempt', 'stale_turn']);
    expect(rej.every((e) => e.actor === 'operator')).toBe(true);
  });
  it('after «Reiniciar intento» the turns start again and commands for the previous attempt are refused', () => {
    const sim = newSim();
    turn(sim, 'ambiguous'); const before = sim.attempt().attempt;
    sim.resetAttempt(); sim.acceptTask('T-A');
    expect(sim.snapshot().wizard).toMatchObject({ turn: 0, reply: null, debrief: false });
    expect(applyWizardCommand(sim, cmd(sim, { attempt: before }))).toEqual({ status: 'rejected', reason: 'other_attempt' });
  });
  it('a scripted session ignores operator commands', () => {
    const sim = new MissionSim(plan, ab, { sessionId: 'S-SCRIPTED' }, DEFAULT_MISSION_PARAMS, clocks());
    expect(applyWizardCommand(sim, cmd(sim, {}))).toEqual({ status: 'rejected', reason: 'not_wizard_session' });
    expect(sim.wizardTurnStart()).toEqual({ ok: false, reason: 'not_wizard_session' });
  });
});

describe('configuration and identity', () => {
  it('only A/B with fixed guiding and no collisions; anything else is refused before a session exists', () => {
    expect(wizardConfigProblem(ab, WIZ, script)).toBeNull();
    expect(wizardConfigProblem(fact, WIZ, script)).toMatch(/scenario/);
    expect(wizardConfigProblem(ab, { ...WIZ, following: { ...WIZ.following, mode: 'adaptive' } }, script)).toMatch(/fixed/);
    expect(wizardConfigProblem(ab, { ...WIZ, collisions: { ...WIZ.collisions, mode: 'on' } }, script)).toMatch(/collisions/);
    expect(() => new MissionSim(plan, fact, {}, WIZ, clocks(), undefined, script)).toThrow(/C09/);
  });
  it('mode, channel and script enter the configuration identity; scripted sessions keep their hashes', () => {
    const scripted = new MissionSim(plan, ab, {}, DEFAULT_MISSION_PARAMS, clocks()), wiz = newSim();
    expect(scripted.meta.conditions).toMatchObject({ control: 'scripted', channel: 'screen' });
    expect(scripted.meta.config).toMatchObject({ wizardScriptId: null, wizardScriptHash: null });
    const c = scripted.meta.config;
    expect(c.effectiveHash).toBe(hashOf({ scenarioHash: c.scenarioHash, floorplanHash: c.floorplanHash, checkinHash: c.checkinHash, paramsHash: c.paramsHash })); // as before block 9
    expect('control' in scripted.params).toBe(false);
    expect(wiz.meta.conditions).toMatchObject({ control: 'wizard', channel: 'oral_request_written_response' });
    expect(wiz.meta.config.wizardScriptId).toBe('c09-v1');
    expect(wiz.meta.config.wizardScriptHash).toBe(hashOf(script));
    expect(wiz.meta.config.paramsHash).not.toBe(c.paramsHash);
    expect(wiz.meta.config.effectiveHash).not.toBe(c.effectiveHash);
    const edited = { ...script, responses: script.responses.map((r) => (r.id === 'clarify_which' ? { ...r, text: { es: 'otro texto' } } : r)) };
    const wiz2 = new MissionSim(plan, ab, {}, WIZ, clocks(), undefined, edited);
    expect(wiz2.meta.config.effectiveHash).not.toBe(wiz.meta.config.effectiveHash); // a change of the script changes the identity
  });
});

describe('exports', () => {
  it('attempt CSV: C09 columns filled; `na` in scripted sessions; `unknown` before block 9', () => {
    const sim = newSim(); turn(sim, 'ambiguous'); turn(sim, 'clear_A');
    const s = sim.exportSession();
    const csv = attemptsCsv(s).split('\r\n'), head = csv[0]!.split(','), row = csv[1]!.split(',');
    const v = (c: string) => row[head.indexOf(c)];
    expect([v('control'), v('channel'), v('wizard_script_id'), v('automated_test')]).toEqual(['wizard', 'oral_request_written_response', 'c09-v1', 'true']);
    expect([v('wizard_turns'), v('wizard_clarifications'), v('wizard_reformulations'), v('operator_errors'), v('request_discrepancies')]).toEqual(['2', '1', '1', '0', '0']);
    const scripted = new MissionSim(plan, ab, {}, DEFAULT_MISSION_PARAMS, clocks()); scripted.acceptTask('T-A');
    const sc = attemptsCsv(scripted.exportSession()).split('\r\n'); expect(sc[1]!.split(',')[sc[0]!.split(',').indexOf('wizard_turns')]).toBe(NOT_APPLICABLE);
    const old = JSON.parse(JSON.stringify(scripted.exportSession())) as { meta: { conditions: Record<string, unknown> } };
    delete old.meta.conditions['control']; delete old.meta.conditions['channel'];
    expect(sessionIds(old).control).toBe(UNKNOWN);
  });
  it('turns CSV: one row per turn with the manual boundaries, transcript, decision and presented response', () => {
    const sim = newSim(); turn(sim, 'ambiguous'); turn(sim, 'clear_A');
    const lines = turnsCsv(sim.exportSession()).trim().split('\r\n'); const head = lines[0]!.split(',');
    expect(lines).toHaveLength(3);
    const r1 = lines[1]!.split(','), at = (r: string[], c: string) => r[head.indexOf(c)];
    expect([at(r1, 'turn'), at(r1, 'boundary'), at(r1, 'category'), at(r1, 'chosen_response_id'), at(r1, 'follows_script'), at(r1, 'presented_kind')]).toEqual(['1', 'manual', 'ambiguous', 'clarify_which', 'true', 'clarification']);
    expect(sessionCsvFiles(sim.exportSession()).map((f) => f.name.split('_').at(-1))).toEqual(['eventos.csv', 'poses.csv', 'intentos.csv', 'turnos.csv']);
  });
});

describe('operator view state', () => {
  it('after answering, «según el guion» keeps the response prescribed at the decision (the ladder has moved on)', () => {
    const sim = newSim();
    turn(sim, 'ambiguous');
    expect(sim.snapshot().wizard).toMatchObject({ responded: true, expectedResponseId: 'clarify_which', ambiguousSoFar: 1 });
    const t = sim.wizardTurnStart(); if (!t.ok) throw new Error(); sim.wizardTurnEnd(t.turn); sim.wizardClassify(t.turn, 'ambiguous');
    expect(sim.snapshot().wizard).toMatchObject({ responded: false, expectedResponseId: 'clarify_letter' });
  });
});
