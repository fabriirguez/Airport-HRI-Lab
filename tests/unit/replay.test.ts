// Block 10 (F3-4, F3-5, C10): the replay rebuilds from the exported file what the live simulation showed. Live snapshots
// are recorded every step and compared with the frame the replay gives for the same instant.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { floorPlanSchema } from '../../src/sim/world/floorplan.ts';
import { scenarioSchema } from '../../src/sim/world/scenario.ts';
import { checkinConfigSchema, resolveCheckin } from '../../src/sim/world/checkin.ts';
import { MissionSim, DEFAULT_MISSION_PARAMS, type Snapshot } from '../../src/sim/mission/mission.ts';
import { SessionReplay } from '../../src/sim/replay/replay.ts';
import { kioskModel } from '../../src/apps/shared/kioskModel.ts';
import { robotLookFor } from '../../src/apps/shared/robotLook.ts';
import { wizardScriptSchema, WIZARD_CHANNEL } from '../../src/sim/wizard/script.ts';

const plan = floorPlanSchema.parse(JSON.parse(readFileSync('src/data/floorplans/t4-p2-checkin.json', 'utf8')));
const ab = scenarioSchema.parse(JSON.parse(readFileSync('src/data/scenarios/t4-p2-checkin.scenario.json', 'utf8')));
const fact = scenarioSchema.parse(JSON.parse(readFileSync('src/data/scenarios/t4-p2-facturacion.scenario.json', 'utf8')));
const checkin = resolveCheckin(plan, checkinConfigSchema.parse(JSON.parse(readFileSync('src/data/checkin/t4-p2.checkin.json', 'utf8'))));
const script = wizardScriptSchema.parse(JSON.parse(readFileSync('src/data/wizard/c09.script.json', 'utf8')));
const clocks = () => { let r = 0; return { wall: () => '2026-12-11T00:00:00.000Z', real: () => (r += 50) }; };
const behind = (sim: MissionSim, k: number) => { const h = sim.robot.heading; sim.passenger.position = { x: sim.robot.position.x - Math.cos(h) * k, y: sim.robot.position.y - Math.sin(h) * k }; sim.passenger.heading = h; };
const za = plan.waitZones.find((w) => w.counterId === 'CK-A')!.shape; if (za.kind !== 'circle') throw new Error();

/** Runs a session step by step, recording the live snapshot after every step. */
/** live[i] = state at t = i·50 ms after the actions of iteration i (whose events carry that t) and before the next step.
 *  The passenger WALKS with the normal input (no teleports), so the pose samples are what a participant would produce. */
function record(sim: MissionSim, script: Array<(sim: MissionSim, i: number) => void>, steps: number): Snapshot[] {
  const live: Snapshot[] = [];
  for (let i = 0; i < steps; i++) { for (const f of script) f(sim, i); live.push(sim.snapshot()); sim.step(0.05); }
  live.push(sim.snapshot());
  return live;
}
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const toward = (sim: MissionSim, target: { x: number; y: number }, keep: number) => {
  const P = sim.passenger.position, d = Math.hypot(target.x - P.x, target.y - P.y), e = wrap(Math.atan2(target.y - P.y, target.x - P.x) - sim.passenger.heading);
  sim.setPassengerInput({ forward: Math.abs(e) < 0.5 && d > keep ? 1 : 0, turn: Math.abs(e) > 0.1 ? Math.sign(e) : 0, strafe: 0 });
};
const still = (sim: MissionSim) => sim.setPassengerInput({ forward: 0, turn: 0, strafe: 0 });
const back = (sim: MissionSim) => sim.setPassengerInput({ forward: -1, turn: 0, strafe: 0 });
const zoneA = { x: za.cx, y: za.cy };
/** the pose samples themselves are reproduced exactly at their instants */
const samplesExact = (replay: SessionReplay) => { for (const p of replay.session.poses) { const f = replay.at(p.t); if (f.snapshot.attempt.attempt !== p.attempt) continue; /* sample taken just before a reset at the same instant */ expect(f.fidelity.pose).toBe('exact'); expect(f.snapshot.robot.position).toEqual({ x: p.robot.x, y: p.robot.y }); expect(f.snapshot.passenger.position).toEqual({ x: p.passenger.x, y: p.passenger.y }); } };
const compare = (live: Snapshot, frame: ReturnType<SessionReplay['at']>, tol: number) => {
  const r = frame.snapshot;
  expect(r.kiosk).toBe(live.kiosk);
  expect(r.robot.state).toBe(live.robot.state);
  expect(r.attempt).toMatchObject({ attempt: live.attempt.attempt, status: live.attempt.status, outcome: live.attempt.outcome, selectedCounterId: live.attempt.selectedCounterId, guideRequestedFor: live.attempt.guideRequestedFor, errors: live.attempt.errors, helps: live.attempt.helps });
  expect(Math.hypot(r.robot.position.x - live.robot.position.x, r.robot.position.y - live.robot.position.y)).toBeLessThanOrEqual(tol);
  expect(Math.hypot(r.passenger.position.x - live.passenger.position.x, r.passenger.position.y - live.passenger.position.y)).toBeLessThanOrEqual(tol);
  expect(r.follow.recovered).toBe(live.follow.recovered);
  // what the panel says
  const lm = kioskModel(live), rm = kioskModel(r);
  expect(rm.view).toBe(lm.view); expect(rm.title).toBe(lm.title); expect(rm.buttons.map((b) => b.label)).toEqual(lm.buttons.map((b) => b.label));
  expect(robotLookFor(r).state).toBe(robotLookFor(live).state);
};

describe('session replay (block 10)', () => {
  it('A/B with stop, resume, a wrong destination, a reset and a success: every state and message at every pose instant; positions within 0.15 m between samples', () => {
    const sim = new MissionSim(plan, ab, { sessionId: 'S-REPLAY' }, DEFAULT_MISSION_PARAMS, clocks());
    const live = record(sim, [
      (s, i) => { if (i === 2) s.acceptTask('T-A'); if (i === 10) s.openDestinations(); if (i === 14) s.selectDestination('CK-B'); if (i === 20) s.requestGuide(); },
      (s, i) => { if (i > 20 && i < 60) toward(s, s.robot.position, 2); if (i === 60) { still(s); s.stopRobot(); } if (i === 80) s.openDestinations(); if (i === 84) s.selectDestination('CK-A'); if (i === 90) s.requestGuide(); },
      (s, i) => { if (i > 90 && i < 700) toward(s, s.robot.position, 2); },
      (s, i) => { if (i === 700) { still(s); s.resetAttempt(); } if (i === 710) s.acceptTask('T-A'); if (i === 720) s.openDestinations(); if (i === 724) s.selectDestination('CK-A'); if (i === 730) s.requestGuide(); },
      (s, i) => { if (i > 730) { if (s.snapshot().robot.state === 'arrived' || s.attempt().status === 'closed') toward(s, zoneA, 0.2); else toward(s, s.robot.position, 2); } },
    ], 2400);
    expect(sim.attempt()).toMatchObject({ attempt: 2, status: 'closed', outcome: 'success_independent' });
    const replay = new SessionReplay(sim.exportSession(), plan, ab);
    expect(replay.duration).toBe(2400 * 50);
    samplesExact(replay);
    for (let i = 0; i < live.length; i++) compare(live[i]!, replay.at(i * 50), i % 4 === 0 ? 0.001 : 0.15); // 0.15 m: interpolation between 200 ms samples (D-016)
    expect(replay.session.poses.length).toBeGreaterThan(300);
    // what is declared as not recorded / estimated
    const f = replay.at(100 * 50);
    expect(f.fidelity).toMatchObject({ screen: 'exact', robotState: 'exact', attempt: 'exact', route: 'missing', arrival: 'missing', remaining: 'estimated' });
    expect(f.snapshot.robot.path).toEqual([]);
    // marks: the jumps a reviewer can make
    expect(replay.marks.map((m) => m.label)).toEqual(expect.arrayContaining(['Empezar', 'Guíame', 'Detener', 'Reinicio', 'Cierre del intento', 'Error del participante']));
  });
  it('adaptive following: wait, recovery and its withdrawal are rebuilt with the same panel texts', () => {
    const sim = new MissionSim(plan, ab, { sessionId: 'S-R2' }, { ...DEFAULT_MISSION_PARAMS, following: { ...DEFAULT_MISSION_PARAMS.following, mode: 'adaptive' } }, clocks());
    sim.acceptTask('T-A'); sim.openDestinations(); sim.selectDestination('CK-A'); sim.requestGuide();
    // the passenger stays, approaches once the robot waits, steps back after recovering (withdrawal), approaches again, resumes
    let phase = 0;
    const live = record(sim, [
      (s, i) => {
        const w = s.snapshot();
        if (phase === 0) { still(s); if (w.robot.state === 'waiting_passenger' && i >= 200) phase = 1; }
        else if (phase === 1) { toward(s, s.robot.position, 2.5); if (w.follow.recovered) phase = 2; }
        else if (phase === 2) { back(s); if (!w.follow.recovered) phase = 3; }
        else if (phase === 3) { toward(s, s.robot.position, 2.5); if (w.follow.recovered) { phase = 4; still(s); } }
        else if (phase === 4) { if (i % 20 === 0) { s.resumeRobot(); phase = 5; } }
        else toward(s, s.robot.position, 2);
      },
    ], 700);
    expect(phase).toBe(5);
    expect(sim.events().map((e) => e.type)).toEqual(expect.arrayContaining(['robot.follow_lost', 'robot.follow_recovered', 'robot.follow_recovery_revoked', 'robot.follow_resumed']));
    const replay = new SessionReplay(sim.exportSession(), plan, ab);
    samplesExact(replay);
    for (let i = 0; i < live.length; i++) compare(live[i]!, replay.at(i * 50), i % 4 === 0 ? 0.001 : 0.15);
  });
  it('check-in scenario: flight labels and the queue confirmation are rebuilt (destinations resolved with the check-in configuration)', () => {
    const sim = new MissionSim(plan, fact, { sessionId: 'S-R3' }, DEFAULT_MISSION_PARAMS, clocks(), checkin);
    sim.acceptTask('T-ZM2041'); sim.openDestinations(); sim.selectDestination('ZM2041');
    const live = record(sim, [(s, i) => { if (i === 5) s.requestGuide(); if (i > 5) toward(s, s.robot.position, 2); }], 200);
    const replay = new SessionReplay(sim.exportSession(), plan, fact, checkin);
    samplesExact(replay);
    for (let i = 0; i < live.length; i++) compare(live[i]!, replay.at(i * 50), i % 4 === 0 ? 0.001 : 0.15);
    expect(kioskModel(replay.at(0).snapshot).lines.map((l) => l.text)).toEqual(['ZM 2041 · Londres', 'Mostradores 796–799 · Isla R3']);
  });
  it('C09 session: the operator replies, the routed confirmation and the final explanation are rebuilt; what the operator typed is not shown on the panel', () => {
    const sim = new MissionSim(plan, ab, { sessionId: 'S-R4', condition: 'wizard-oral-request-written-response', automatedTest: true }, { ...DEFAULT_MISSION_PARAMS, control: { mode: 'wizard', channel: WIZARD_CHANNEL, scriptId: script.id } }, clocks(), undefined, script);
    sim.acceptTask('T-A');
    const turn = (cat: 'clear_A' | 'ambiguous') => { const t = sim.wizardTurnStart(); if (!t.ok) throw new Error(); sim.step(0.05); sim.wizardTurnEnd(t.turn); sim.wizardTranscribe(t.turn, 'SECRETO'); sim.wizardClassify(t.turn, cat); sim.wizardRespond(t.turn, sim.snapshot().wizard!.expectedResponseId!); const aw = sim.snapshot().wizard!.awaitingPresentation!; sim.step(0.05); sim.confirmResponsePresented(aw.attempt, aw.turn, aw.responseId, 'test'); };
    turn('ambiguous'); const tReply = sim.now; sim.step(0.05); turn('clear_A'); const tConfirm = sim.now; sim.step(0.05);
    sim.requestGuide(); for (let i = 0; i < 900 && sim.snapshot().robot.state !== 'arrived'; i++) { behind(sim, 2); sim.step(0.05); }
    sim.passenger.position = { x: za.cx, y: za.cy }; for (let i = 0; i < 70; i++) sim.step(0.05); sim.wizardDebrief();
    const replay = new SessionReplay(sim.exportSession(), plan, ab, undefined, script);
    const r1 = replay.at(tReply); expect(r1.snapshot.kiosk).toBe('wizard_reply'); expect(kioskModel(r1.snapshot).title).toBe('¿A qué mostrador quieres ir?');
    expect(robotLookFor(r1.snapshot)).toMatchObject({ state: 'help', chooseTitle: '¿A qué mostrador quieres ir?', oral: true });
    const r2 = replay.at(tConfirm); expect(r2.snapshot.kiosk).toBe('confirm'); expect(kioskModel(r2.snapshot).buttons.map((b) => b.label)).toEqual(['Guíame', 'Cambiar']);
    expect(JSON.stringify(kioskModel(r2.snapshot))).not.toContain('SECRETO');
    const end = replay.at(replay.duration); expect(end.snapshot.attempt.outcome).toBe('success_independent'); expect(end.snapshot.wizard?.debrief).toBe(true);
    expect(kioskModel(replay.at(0).snapshot).buttons).toEqual([]); // oral request: no «Pedir ayuda»
  });
  it('an old file without exportedAt or poses[].attempt still replays (duration from the last event/pose; no interpolation across a reset)', () => {
    const sim = new MissionSim(plan, ab, { sessionId: 'S-R5' }, DEFAULT_MISSION_PARAMS, clocks());
    sim.acceptTask('T-A'); sim.openDestinations(); sim.selectDestination('CK-A'); sim.requestGuide(); for (let i = 0; i < 20; i++) sim.step(0.05); sim.resetAttempt(); for (let i = 0; i < 20; i++) sim.step(0.05);
    const s = JSON.parse(JSON.stringify(sim.exportSession())) as Record<string, unknown>; delete s['exportedAt'];
    for (const p of s['poses'] as Array<Record<string, unknown>>) delete p['attempt'];
    const replay = new SessionReplay(s as unknown as ReturnType<MissionSim['exportSession']>, plan, ab);
    expect(replay.duration).toBe(2000);
    expect(replay.at(1100).snapshot.attempt.attempt).toBe(2);
    expect(replay.at(1100).snapshot.robot.state).toBe('idle');
  });
});

describe('review of PR #20 (Work, 2026-12-11)', () => {
  it('1. old file without poses[].attempt: the second attempt moves (attempt reconstructed from the resets); no interpolation across the reset; home only exact AT the reset', () => {
    const sim = new MissionSim(plan, ab, { sessionId: 'S-R6' }, DEFAULT_MISSION_PARAMS, clocks());
    sim.acceptTask('T-A'); sim.openDestinations(); sim.selectDestination('CK-A'); sim.requestGuide();
    const live = record(sim, [
      (s, i) => { if (i < 40) toward(s, s.robot.position, 2); if (i === 40) { still(s); s.resetAttempt(); } if (i === 44) s.acceptTask('T-A'); if (i === 48) s.openDestinations(); if (i === 50) s.selectDestination('CK-A'); if (i === 52) s.requestGuide(); if (i > 52) toward(s, s.robot.position, 2); },
    ], 160);
    const old = JSON.parse(JSON.stringify(sim.exportSession())) as Record<string, unknown>; delete old['exportedAt'];
    for (const p of old['poses'] as Array<Record<string, unknown>>) delete p['attempt'];
    const replay = new SessionReplay(old as unknown as ReturnType<MissionSim['exportSession']>, plan, ab);
    expect(replay.compat.poseAttemptRecorded).toBe(false);
    // movement in the second attempt is reproduced
    const late = replay.at(150 * 50).snapshot;
    expect(Math.hypot(late.robot.position.x - 44, late.robot.position.y - 51.5)).toBeGreaterThan(1.5); // the robot left home (≈ 5 s of guiding)
    expect(late.attempt.attempt).toBe(2);
    for (let i = 0; i < live.length; i++) compare(live[i]!, replay.at(i * 50), i % 4 === 0 ? 0.001 : 0.15);
    // at the reset: exact home; 50 ms later (before the first sample of attempt 2): held, not exact; no sample of attempt 1 used
    expect(replay.at(2000).fidelity.pose).toBe('exact'); expect(replay.at(2000).snapshot.robot.position).toEqual({ x: 44, y: 51.5 });
    expect(replay.at(2050).fidelity.pose).toBe('held');
    // the sample taken at the instant of the reset (attempt 1) is never attributed to attempt 2
    expect(replay.at(2199).snapshot.passenger.position).toEqual({ x: 44, y: 54 });
  });
  it('2. shared queue: task T-ZM2043, request ZM2041, passenger inside the shared queue → zone ZM2043 (target first), as the simulation', () => {
    const sim = new MissionSim(plan, fact, { sessionId: 'S-R7' }, DEFAULT_MISSION_PARAMS, clocks(), checkin);
    sim.acceptTask('T-ZM2043'); sim.openDestinations(); sim.selectDestination('ZM2041');
    const live = record(sim, [(s, i) => { if (i === 2) s.requestGuide(); if (i > 2) { if (s.snapshot().robot.state === 'arrived') toward(s, zoneA, 0.2); else toward(s, s.robot.position, 2); } }], 1200);
    const inZone = live.filter((l) => l.passenger.inZoneOf !== null);
    expect(inZone.length).toBeGreaterThan(10);
    expect(new Set(inZone.map((l) => l.passenger.inZoneOf))).toEqual(new Set(['ZM2043'])); // the simulation names the task's flight
    const replay = new SessionReplay(sim.exportSession(), plan, fact, checkin);
    // at the pose samples the zone is the simulation's; between samples the interpolated position may cross the boundary a
    // few centimetres earlier or later, but the zone NAMED is never the other flight of the shared queue
    const seen = new Set<string | null>();
    for (let i = 0; i < live.length; i++) { const f = replay.at(i * 50).snapshot; seen.add(f.passenger.inZoneOf); if (i % 4 === 0) { expect(f.passenger.inZoneOf, `t=${i * 50}`).toBe(live[i]!.passenger.inZoneOf); expect(f.arrival.zoneCounterId).toBe(live[i]!.arrival.zoneCounterId); } }
    expect(seen).toEqual(new Set([null, 'ZM2043']));
    // the other orders too: requested destination before another match
    const sim2 = new MissionSim(plan, fact, { sessionId: 'S-R8' }, DEFAULT_MISSION_PARAMS, clocks(), checkin);
    sim2.acceptTask('T-ZK1187'); sim2.openDestinations(); sim2.selectDestination('ZM2043'); sim2.requestGuide(); sim2.passenger.position = zoneA; for (let i = 0; i < 4; i++) sim2.step(0.05); // up to the next pose sample (t = 200)
    expect(sim2.snapshot().passenger.inZoneOf).toBe('ZM2043');
    expect(new SessionReplay(sim2.exportSession(), plan, fact, checkin).at(sim2.now).snapshot.passenger.inZoneOf).toBe('ZM2043');
  });
  it('3. compatibility: texts are exact only for 0.3.0-b8 and 0.4.0-b9; an older version loads with the limitation declared', () => {
    const sim = new MissionSim(plan, ab, { sessionId: 'S-R9' }, DEFAULT_MISSION_PARAMS, clocks()); sim.acceptTask('T-A'); sim.step(0.05);
    const current = new SessionReplay(sim.exportSession(), plan, ab);
    expect(current.compat).toMatchObject({ appVersion: '0.4.0-b9', faithfulTexts: true, poseAttemptRecorded: true, notes: [] });
    expect(current.at(50).fidelity.texts).toBe('exact');
    const old = JSON.parse(JSON.stringify(sim.exportSession())) as { meta: Record<string, unknown>; poses: Array<Record<string, unknown>> };
    old.meta['appVersion'] = '0.2.2-b2'; delete old.meta['build']; for (const p of old.poses) delete p['attempt'];
    const r = new SessionReplay(old as unknown as ReturnType<MissionSim['exportSession']>, plan, ab);
    expect(r.compat).toMatchObject({ appVersion: '0.2.2-b2', buildCommit: null, faithfulTexts: false, poseAttemptRecorded: false });
    expect(r.compat.notes).toHaveLength(2);
    expect(r.compat.notes[0]).toContain('No son evidencia histórica exacta');
    expect(r.at(50).fidelity.texts).toBe('estimated');
  });
});

describe('review of e468fe5 (Work, 2026-12-11): configuration verified by hash, not by id', () => {
  const clk = () => ({ wall: () => 'x', real: () => 0 });
  const edited = <T,>(v: T, f: (x: T) => void): T => { const c = JSON.parse(JSON.stringify(v)) as T; f(c); return c; };
  it("same check-in id, other content («ZM 2043 · Roma» recorded, «París» here): the file is refused, not shown as exact", () => {
    const otherCfg = edited(checkin.config, (c) => { const f = (c as unknown as { flights: Array<{ id: string; destination: { city: Record<string, string> } }> }).flights.find((x) => x.id === 'ZM2043')!; f.destination.city['es'] = 'Roma'; });
    expect((otherCfg as unknown as { id: string }).id).toBe(checkin.config.id);
    const otherCheckin = resolveCheckin(plan, checkinConfigSchema.parse(otherCfg));
    const sim = new MissionSim(plan, fact, { sessionId: 'S-ROMA' }, DEFAULT_MISSION_PARAMS, clk(), otherCheckin);
    sim.acceptTask('T-ZM2043'); sim.openDestinations(); sim.selectDestination('ZM2043'); sim.step(0.05);
    expect(kioskModel(sim.snapshot()).lines[0]!.text).toBe('ZM 2043 · Roma');
    const file = sim.exportSession();
    expect(file.meta.config.checkinId).toBe(checkin.config.id);
    expect(() => new SessionReplay(file, plan, fact, checkin)).toThrow(/facturación.*no coincide.*identificador sea el mismo/);
    // with its own configuration it replays, and the text is the recorded one
    const ok = new SessionReplay(file, plan, fact, otherCheckin);
    expect(ok.compat.config).toMatchObject({ scenario: 'match', checkin: 'match', wizardScript: 'not_used' });
    expect(kioskModel(ok.at(50).snapshot).lines[0]!.text).toBe('ZM 2043 · Roma');
  });
  it('same scenario id with another destination list, and same script id with another text: refused', () => {
    const otherScenario = scenarioSchema.parse(edited(ab, (s) => { (s as unknown as { destinations: Array<{ label: Record<string, string> }> }).destinations[0]!.label['es'] = 'Mostrador Z'; }));
    const s1 = new MissionSim(plan, otherScenario, { sessionId: 'S-SC' }, DEFAULT_MISSION_PARAMS, clk()); s1.acceptTask('T-A'); s1.step(0.05);
    expect(() => new SessionReplay(s1.exportSession(), plan, ab)).toThrow(/escenario.*no coincide/);
    const otherScript = wizardScriptSchema.parse(edited(script, (sc) => { sc.responses.find((r) => r.id === 'clarify_which')!.text = { es: 'otro texto' }; }));
    const s2 = new MissionSim(plan, ab, { sessionId: 'S-WZ' }, { ...DEFAULT_MISSION_PARAMS, control: { mode: 'wizard', channel: WIZARD_CHANNEL, scriptId: otherScript.id } }, clk(), undefined, otherScript); s2.acceptTask('T-A'); s2.step(0.05);
    expect(() => new SessionReplay(s2.exportSession(), plan, ab, undefined, script)).toThrow(/guion C09.*no coincide/);
    expect(new SessionReplay(s2.exportSession(), plan, ab, undefined, otherScript).compat.config.wizardScript).toBe('match');
    expect(() => new SessionReplay(s2.exportSession(), plan, ab)).toThrow(/C09 y no se ha cargado el guion/);
  });
  it('a file without hashes (before block 6) loads, declares what could not be verified and does not call its texts exact', () => {
    const sim = new MissionSim(plan, fact, { sessionId: 'S-OLD' }, DEFAULT_MISSION_PARAMS, clk(), checkin); sim.acceptTask('T-ZM2041'); sim.step(0.05);
    const old = JSON.parse(JSON.stringify(sim.exportSession())) as { meta: Record<string, unknown> };
    delete old.meta['config']; old.meta['appVersion'] = '0.2.3-rehearsal.1';
    const r = new SessionReplay(old as unknown as ReturnType<MissionSim['exportSession']>, plan, fact, checkin);
    expect(r.compat.config).toEqual({ floorplan: 'match', scenario: 'unverified', checkin: 'unverified', wizardScript: 'not_used' });
    expect(r.compat.faithfulTexts).toBe(false);
    expect(r.compat.notes.some((n) => n.includes('No se ha podido verificar'))).toBe(true);
    // current version with hashes but an edited scenarioHash field: refused as well
    const tampered = JSON.parse(JSON.stringify(sim.exportSession())) as { meta: { config: Record<string, unknown> } };
    tampered.meta.config['scenarioHash'] = 'f'.repeat(64);
    expect(() => new SessionReplay(tampered as unknown as ReturnType<MissionSim['exportSession']>, plan, fact, checkin)).toThrow(/Reproducción incompatible/);
    // the sessions this version exports verify completely
    expect(new SessionReplay(sim.exportSession(), plan, fact, checkin).compat).toMatchObject({ faithfulTexts: true, config: { floorplan: 'match', scenario: 'match', checkin: 'match', wizardScript: 'not_used' } });
  });
});
