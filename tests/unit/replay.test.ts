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
    const replay = new SessionReplay(sim.exportSession(), plan, ab);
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
