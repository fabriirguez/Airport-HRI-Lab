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
type Cat = 'clear_A' | 'clear_B' | 'ambiguous' | 'out_of_catalogue' | 'off_task';
/** one operator turn, as the operator view does it; `pick` overrides the scripted response (a deviation) */
const turn = (sim: MissionSim, cat: Cat, pick?: string) => {
  const t = sim.wizardTurnStart(); if (!t.ok) throw new Error(t.reason);
  run(sim, 1); expect(sim.wizardTurnEnd(t.turn).ok).toBe(true);
  expect(sim.wizardTranscribe(t.turn, `lo que dijo (${cat})`).ok).toBe(true);
  expect(sim.wizardClassify(t.turn, cat).ok).toBe(true);
  const r = sim.wizardRespond(t.turn, pick ?? sim.snapshot().wizard!.expectedResponseId!); expect(r.ok, r.reason).toBe(true);
  run(sim, 0.2);
  // the UI confirms the painting (here the test does, after 0.2 s of simulation)
  const aw = sim.snapshot().wizard!.awaitingPresentation; if (aw) expect(sim.confirmResponsePresented(aw.attempt, aw.turn, aw.responseId, 'test').ok).toBe(true);
  return t.turn;
};
const types = (sim: MissionSim) => sim.events().map((e) => e.type);
const shown = (sim: MissionSim) => kioskModel(sim.snapshot());

describe('C09 script (Work, 2026-12-10)', () => {
  it('the script file is valid and holds the approved texts', () => {
    expect(script.instruction['es']).toBe('Tienes que facturar. Pídele al robot de viva voz que te ayude a llegar a tu mostrador.');
    expect(script.card['es']).toBe('Mostrador A');
    expect(script.responses.map((r) => r.text?.['es']).filter(Boolean)).toEqual(['¿A qué mostrador quieres ir?', 'Dime la letra de tu mostrador', 'Puedes elegir tu mostrador en la pantalla', 'En esta prueba puedo acompañarte al mostrador A o al B. ¿A cuál quieres ir?', 'Puedo ayudarte a llegar a un mostrador. ¿A qué mostrador quieres ir?']);
    expect(script.id).toBe('c09-v2');
    expect(script.debrief.text['es']).toBe('En esta prueba, una persona del equipo escuchaba tus peticiones y seleccionaba las respuestas escritas y el destino del robot. El robot no reconocía tu voz automáticamente. Puedes hacer preguntas y, si prefieres que no utilicemos tus datos, comunicárselo ahora a quien modera.');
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
    expect(d.data).toMatchObject({ requested: 'CK-B', target: 'CK-A', basis: 'final_classification_of_turn' });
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
    expect(summarize(sim.exportSession())[0]!.wizard).toMatchObject({ turns: 3, clarifications: 2, screenChoiceOffers: 1, turnsAfterClarification: 2, operatorErrors: 0 });
  });
  it('out of catalogue → the A-or-B information; then the branches of C09 go on (ambiguous ladder not reset by it)', () => {
    const sim = newSim();
    turn(sim, 'ambiguous');
    turn(sim, 'out_of_catalogue'); expect(shown(sim).title).toBe('En esta prueba puedo acompañarte al mostrador A o al B. ¿A cuál quieres ir?');
    turn(sim, 'ambiguous'); expect(shown(sim).title).toBe('Dime la letra de tu mostrador'); // second clarification
    turn(sim, 'clear_A'); expect(sim.snapshot().kiosk).toBe('confirm');
    expect(expectedResponse(script, 'ambiguous', 0)).toBe('clarify_which');
    expect(summarize(sim.exportSession())[0]!.wizard).toMatchObject({ turns: 4, clarifications: 2, outOfCatalogueInfos: 1, turnsAfterClarification: 3 });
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
    expect(dec.data).toMatchObject({ responseId: 'clarify_which', expectedResponseId: 'clarify_which', followsScript: true, kind: 'clarification', text: '¿A qué mostrador quieres ir?', screen: 'wizard_reply' });
    expect(typeof dec.data['decisionLatencyFromTurnEndRealMs']).toBe('number');
    expect(pres.data).toMatchObject({ responseId: 'clarify_which', confirmedBy: 'test' });
    expect(pres.t_real).toBeGreaterThan(dec.t_real); // the presentation is confirmed AFTER the decision, by the UI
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
    expect(sim.confirmResponsePresented(1, 1, 'x')).toEqual({ ok: false, reason: 'not_wizard_session' });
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
    expect(wiz.meta.config.wizardScriptId).toBe('c09-v2');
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
    expect([v('control'), v('channel'), v('wizard_script_id'), v('automated_test')]).toEqual(['wizard', 'oral_request_written_response', 'c09-v2', 'true']);
    expect([v('wizard_turns'), v('wizard_clarifications'), v('turns_after_clarification'), v('operator_errors'), v('request_discrepancies'), v('responses_applied'), v('responses_presented')]).toEqual(['2', '1', '1', '0', '0', '2', '2']);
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
    expect([at(r1, 'turn'), at(r1, 'boundary'), at(r1, 'category'), at(r1, 'chosen_response_id'), at(r1, 'follows_script'), at(r1, 'applied_kind'), at(r1, 'presented_confirmed'), at(r1, 'presented_confirmed_by')]).toEqual(['1', 'manual', 'ambiguous', 'clarify_which', 'true', 'clarification', 'true', 'test']);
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

describe('review of PR #19 (Work, 2026-12-10)', () => {
  it('1. a late note for an earlier turn is refused with its reason; no note changes turn', () => {
    const sim = newSim();
    const t1 = turn(sim, 'clear_A'); sim.openDestinations();
    const t2 = sim.wizardTurnStart(); if (!t2.ok) throw new Error(); sim.wizardTurnEnd(t2.turn);
    const late: WizardMsg = { kind: 'wizard', commandId: 'late-note', sessionId: sim.meta.sessionId, attempt: 1, turn: t1, op: 'note', text: 'tarde' };
    expect(applyWizardCommand(sim, late)).toEqual({ status: 'rejected', reason: 'stale_turn' });
    expect(sim.events().find((e) => e.type === 'operator.command_rejected' && e.data['op'] === 'note')!.data).toMatchObject({ reason: 'stale_turn', commandTurn: t1 });
    expect(sim.wizardNote(t2.turn, 'a tiempo').ok).toBe(true);
    expect(sim.wizardNote(0, 'sin turno').ok).toBe(false);
    const notes = sim.events().filter((e) => e.type === 'operator.note');
    expect(notes.map((e) => [e.data['turn'], e.data['text']])).toEqual([[t2.turn, 'a tiempo']]);
  });
  it('1b. a note before the first turn goes to turn 0', () => {
    const sim = newSim();
    expect(sim.wizardNote(0, 'antes de empezar').ok).toBe(true);
    expect(sim.events().find((e) => e.type === 'operator.note')!.data['turn']).toBe(0);
  });
  it('2a. two clear requests for B in two turns are two discrepancies', () => {
    const sim = newSim();
    turn(sim, 'clear_B'); sim.openDestinations(); turn(sim, 'clear_B');
    expect(sim.events().filter((e) => e.type === 'system.request_target_discrepancy').map((e) => e.data['turn'])).toEqual([1, 2]);
    expect(summarize(sim.exportSession())[0]!.wizard!.requestDiscrepancies).toBe(2);
  });
  it('2b. B corrected to A before answering: both revisions kept, no discrepancy (final classification decides)', () => {
    const sim = newSim();
    const t = sim.wizardTurnStart(); if (!t.ok) throw new Error(); sim.wizardTurnEnd(t.turn);
    sim.wizardClassify(t.turn, 'clear_B'); sim.wizardClassify(t.turn, 'clear_A'); sim.wizardRespond(t.turn, 'route_CK-A');
    const cls = sim.events().filter((e) => e.type === 'operator.request_classified');
    expect(cls.map((e) => [e.data['category'], e.data['reclassified']])).toEqual([['clear_B', false], ['clear_A', true]]);
    expect(sim.events().filter((e) => e.type === 'system.request_target_discrepancy')).toEqual([]);
    expect(summarize(sim.exportSession())[0]!.wizard!.requestDiscrepancies).toBe(0);
    const row = turnsCsv(sim.exportSession()).split('\r\n'), head = row[0]!.split(','), r1 = row[1]!.split(',');
    expect([r1[head.indexOf('category')], r1[head.indexOf('classification_revisions')]]).toEqual(['clear_A', '2']);
    // the reverse: A corrected to B is a discrepancy
    const sim2 = newSim(); const t2 = sim2.wizardTurnStart(); if (!t2.ok) throw new Error(); sim2.wizardTurnEnd(t2.turn);
    sim2.wizardClassify(t2.turn, 'clear_A'); sim2.wizardClassify(t2.turn, 'clear_B'); sim2.wizardRespond(t2.turn, 'route_CK-B');
    expect(summarize(sim2.exportSession())[0]!.wizard!.requestDiscrepancies).toBe(1);
  });
  it('3. decision and presentation are separate records: delayed confirmation keeps its own time; duplicates are refused', () => {
    const sim = newSim();
    const t = sim.wizardTurnStart(); if (!t.ok) throw new Error(); run(sim, 1); sim.wizardTurnEnd(t.turn); sim.wizardClassify(t.turn, 'ambiguous');
    run(sim, 0.5); sim.wizardRespond(t.turn, 'clarify_which');
    const dec = sim.events().find((e) => e.type === 'operator.response_selected')!;
    expect(sim.events().find((e) => e.type === 'robot.response_presented')).toBeUndefined(); // nothing painted yet
    expect(sim.snapshot().wizard!.awaitingPresentation).toEqual({ attempt: 1, turn: 1, responseId: 'clarify_which', screen: 'wizard_reply' });
    run(sim, 0.3); // the view lags 300 ms (simulation) before confirming
    expect(sim.confirmResponsePresented(1, 1, 'clarify_which', 'test').ok).toBe(true);
    const pres = sim.events().find((e) => e.type === 'robot.response_presented')!;
    expect(pres.t_elapsed - dec.t_elapsed).toBe(300);
    expect(pres.data).toMatchObject({ confirmedBy: 'test', presentationLatencyFromDecisionMs: 300, presentationLatencyFromTurnEndMs: 800 });
    expect(dec.data['decisionLatencyFromTurnEndMs']).toBe(500);
    expect(pres.t_real).toBeGreaterThan(dec.t_real);
    // duplicates and confirmations for another response
    expect(sim.confirmResponsePresented(1, 1, 'clarify_which', 'test')).toEqual({ ok: false, reason: 'duplicate' });
    expect(sim.confirmResponsePresented(1, 1, 'clarify_letter', 'test')).toEqual({ ok: false, reason: 'nothing_pending' });
    expect(sim.events().filter((e) => e.type === 'robot.response_presented')).toHaveLength(1);
    expect(sim.events().filter((e) => e.type === 'robot.presentation_confirmation_rejected').map((e) => e.data['reason'])).toEqual(['duplicate', 'nothing_pending']);
    const w = summarize(sim.exportSession())[0]!.wizard!;
    expect(w).toMatchObject({ responsesApplied: 1, responsesPresented: 1, decisionLatencyMedianRealMs: dec.data['decisionLatencyFromTurnEndRealMs'], presentationLatencyMedianRealMs: pres.data['presentationLatencyFromTurnEndRealMs'] });
  });
  it('3b. a response replaced or a screen changed before confirmation stays unconfirmed (recorded)', () => {
    const sim = newSim();
    const t = sim.wizardTurnStart(); if (!t.ok) throw new Error(); sim.wizardTurnEnd(t.turn); sim.wizardClassify(t.turn, 'ambiguous'); sim.wizardRespond(t.turn, 'clarify_which');
    const t2 = sim.wizardTurnStart(); if (!t2.ok) throw new Error(); sim.wizardTurnEnd(t2.turn); sim.wizardClassify(t2.turn, 'clear_A'); sim.wizardRespond(t2.turn, 'route_CK-A');
    expect(sim.events().filter((e) => e.type === 'robot.presentation_unconfirmed').map((e) => [e.data['turn'], e.data['reason']])).toEqual([[1, 'replaced']]);
    expect(sim.confirmResponsePresented(1, 1, 'clarify_which', 'test')).toEqual({ ok: false, reason: 'other_response' });
    sim.openDestinations(); // the participant moves the screen on before the confirmation of turn 2
    expect(sim.events().filter((e) => e.type === 'robot.presentation_unconfirmed').map((e) => [e.data['turn'], e.data['reason']])).toEqual([[1, 'replaced'], [2, 'screen_changed']]);
    expect(summarize(sim.exportSession())[0]!.wizard).toMatchObject({ responsesApplied: 2, responsesPresented: 0, presentationLatencyMedianRealMs: null });
  });
  it('4. A asked, B routed by an operator deviation, «Guíame»: operator error + participant error WITH its provenance', () => {
    const sim = newSim();
    turn(sim, 'clear_A', 'route_CK-B');
    expect(sim.requestGuide()).toBe(true);
    const pe = sim.events().find((e) => e.type === 'participant.error')!;
    expect(pe.actor).toBe('participant'); // the observed action is kept
    expect(pe.data).toMatchObject({ kind: 'wrong_destination_requested', counterId: 'CK-B', provenance: 'operator_route_after_deviation', operatorTurn: 1 });
    expect(sim.events().filter((e) => e.type === 'system.request_target_discrepancy')).toEqual([]); // the participant did NOT ask for B
    expect(sim.attempt().errors).toBe(1);
    const w = summarize(sim.exportSession())[0]!.wizard!;
    expect(w).toMatchObject({ operatorErrors: 1, errorsAfterOperatorDeviation: 1, requestDiscrepancies: 0 });
  });
  it('4b. provenance of the other cases: B routed following the script (clear B) and B chosen by the participant on screen', () => {
    const a = newSim(); turn(a, 'clear_B'); a.requestGuide();
    expect(a.events().find((e) => e.type === 'participant.error')!.data).toMatchObject({ provenance: 'operator_route', operatorTurn: 1 });
    expect(summarize(a.exportSession())[0]!.wizard).toMatchObject({ errorsAfterOperatorDeviation: 0, requestDiscrepancies: 1 });
    const b = newSim(); for (let i = 0; i < 3; i++) turn(b, 'ambiguous'); b.selectDestination('CK-B'); b.requestGuide();
    expect(b.events().find((e) => e.type === 'participant.error')!.data).toMatchObject({ provenance: 'participant_choice', operatorTurn: null });
    // the scripted mission keeps its data shape: no provenance key
    const c = new MissionSim(plan, ab, { sessionId: 'S-SCR' }, DEFAULT_MISSION_PARAMS, clocks()); c.acceptTask('T-A'); c.openDestinations(); c.selectDestination('CK-B'); c.requestGuide();
    expect(Object.keys(c.events().find((e) => e.type === 'participant.error')!.data).sort()).toEqual(['counterId', 'kind', 'targetCounterId']);
  });
  it('5a. the screen-choice offer is not a clarification; 5b. turns after a clarification are counted under that name', () => {
    const sim = newSim();
    for (let i = 0; i < 3; i++) turn(sim, 'ambiguous');
    const w = summarize(sim.exportSession())[0]!.wizard!;
    expect(w).toMatchObject({ clarifications: 2, screenChoiceOffers: 1, turnsAfterClarification: 2 });
    expect(Object.keys(w)).not.toContain('reformulations');
    expect(sim.events().find((e) => e.type === 'operator.response_selected' && e.data['responseId'] === 'offer_screen_choice')!.data['kind']).toBe('screen_choice');
  });
  it('decisions: clarification cycle kept across out-of-catalogue and off-task requests, ended by a routing', () => {
    const sim = newSim();
    turn(sim, 'ambiguous'); turn(sim, 'off_task'); turn(sim, 'out_of_catalogue'); turn(sim, 'ambiguous');
    expect(shown(sim).title).toBe('Dime la letra de tu mostrador'); // 2nd rung, the cycle went on
    turn(sim, 'clear_A'); sim.openDestinations(); turn(sim, 'ambiguous');
    expect(shown(sim).title).toBe('¿A qué mostrador quieres ir?'); // new cycle after the routing
    expect(summarize(sim.exportSession())[0]!.wizard).toMatchObject({ offTaskRedirects: 1, outOfCatalogueInfos: 1, clarifications: 3 });
  });
  it('decisions: off-task request gets the redirect, recorded apart, no participant error; C09 welcome label on the robot', () => {
    const sim = newSim();
    turn(sim, 'off_task');
    expect(shown(sim)).toMatchObject({ view: 'wizard_reply', title: 'Puedo ayudarte a llegar a un mostrador. ¿A qué mostrador quieres ir?' });
    expect(sim.attempt().errors).toBe(0);
    expect(sim.events().filter((e) => e.type === 'operator.error' || e.type === 'participant.error')).toEqual([]);
  });
});

describe('review of 32121b4 (Work, 2026-12-10): the confirmation is bound to its attempt', () => {
  it("attempt 1 turn 1 route_CK-A pending → reset → attempt 2 turn 1 route_CK-A: the late confirmation of attempt 1 is refused, the new one is confirmed once", () => {
    const sim = newSim();
    const t1 = sim.wizardTurnStart(); if (!t1.ok) throw new Error(); sim.wizardTurnEnd(t1.turn); sim.wizardClassify(t1.turn, 'clear_A'); sim.wizardRespond(t1.turn, 'route_CK-A');
    expect(sim.snapshot().wizard!.awaitingPresentation).toEqual({ attempt: 1, turn: 1, responseId: 'route_CK-A', screen: 'confirm' });
    sim.resetAttempt(); sim.acceptTask('T-A');
    expect(sim.events().filter((e) => e.type === 'robot.presentation_unconfirmed').map((e) => [e.attempt, e.data['reason']])).toEqual([[1, 'attempt_reset']]);
    const t2 = sim.wizardTurnStart(); if (!t2.ok) throw new Error(); sim.wizardTurnEnd(t2.turn); sim.wizardClassify(t2.turn, 'clear_A'); sim.wizardRespond(t2.turn, 'route_CK-A');
    expect(sim.snapshot().wizard!.awaitingPresentation).toEqual({ attempt: 2, turn: 1, responseId: 'route_CK-A', screen: 'confirm' });
    // the late confirmation of attempt 1 (same turn number and response id)
    expect(sim.confirmResponsePresented(1, 1, 'route_CK-A', 'test')).toEqual({ ok: false, reason: 'other_attempt' });
    expect(sim.events().filter((e) => e.type === 'robot.response_presented')).toEqual([]);
    // the new one, once
    expect(sim.confirmResponsePresented(2, 1, 'route_CK-A', 'test').ok).toBe(true);
    expect(sim.confirmResponsePresented(2, 1, 'route_CK-A', 'test')).toEqual({ ok: false, reason: 'duplicate' });
    const presented = sim.events().filter((e) => e.type === 'robot.response_presented');
    expect(presented).toHaveLength(1); expect(presented[0]!.attempt).toBe(2);
    expect(sim.events().filter((e) => e.type === 'robot.presentation_confirmation_rejected').map((e) => [e.data['attempt'], e.data['reason']])).toEqual([[1, 'other_attempt'], [2, 'duplicate']]);
    const sums = summarize(sim.exportSession());
    expect(sums.map((x) => [x.attempt, x.wizard!.responsesApplied, x.wizard!.responsesPresented])).toEqual([[1, 1, 0], [2, 1, 1]]);
  });
});

