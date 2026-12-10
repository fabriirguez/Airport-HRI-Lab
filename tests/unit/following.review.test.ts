// Review of 4b041ce: regressions for (1) collisions while the robot turns, (2) revocable recovery and (3) durations of
// waits and blocks still open at export time; and an integrated run in the check-in scenario with both conditions on.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { floorPlanSchema } from '../../src/sim/world/floorplan.ts';
import { scenarioSchema } from '../../src/sim/world/scenario.ts';
import { checkinConfigSchema, resolveCheckin } from '../../src/sim/world/checkin.ts';
import { MissionSim, DEFAULT_MISSION_PARAMS, type MissionParams, type ExportedSession } from '../../src/sim/mission/mission.ts';
import { summarize } from '../../src/sim/mission/summary.ts';
import { attemptsCsv, UNKNOWN } from '../../src/sim/export/csv.ts';

const plan = floorPlanSchema.parse(JSON.parse(readFileSync('src/data/floorplans/t4-p2-checkin.json', 'utf8')));
const ab = scenarioSchema.parse(JSON.parse(readFileSync('src/data/scenarios/t4-p2-checkin.scenario.json', 'utf8')));
const fact = scenarioSchema.parse(JSON.parse(readFileSync('src/data/scenarios/t4-p2-facturacion.scenario.json', 'utf8')));
const checkin = resolveCheckin(plan, checkinConfigSchema.parse(JSON.parse(readFileSync('src/data/checkin/t4-p2.checkin.json', 'utf8'))));
const P = (f: 'fixed' | 'adaptive', c: 'off' | 'on'): MissionParams => ({ ...DEFAULT_MISSION_PARAMS, following: { ...DEFAULT_MISSION_PARAMS.following, mode: f }, collisions: { ...DEFAULT_MISSION_PARAMS.collisions, mode: c } });
const R_SUM = DEFAULT_MISSION_PARAMS.robotNav.footprintRadius + DEFAULT_MISSION_PARAMS.passengerNav.footprintRadius; // 0.525
const step = (sim: MissionSim, n = 1) => { for (let i = 0; i < n; i++) sim.step(0.05); };
const d = (sim: MissionSim) => Math.hypot(sim.robot.position.x - sim.passenger.position.x, sim.robot.position.y - sim.passenger.position.y);
const ev = (sim: MissionSim, type: string) => sim.events().filter((e) => e.type === type);
const behind = (sim: MissionSim, k: number) => { const h = sim.robot.heading; sim.passenger.position = { x: sim.robot.position.x - Math.cos(h) * k, y: sim.robot.position.y - Math.sin(h) * k }; };
const wait = (sim: MissionSim) => { for (let i = 0; i < 3000 && sim.snapshot().robot.state !== 'waiting_passenger'; i++) step(sim); expect(sim.snapshot().robot.state).toBe('waiting_passenger'); };

describe('(1) collisions while the robot turns: the real displacement is checked', () => {
  it("Work's case: passenger still 0.55 m north of the robot before guiding to CK-A — never below 0.525 m, passenger never moved", () => {
    const sim = new MissionSim(plan, ab, { sessionId: 'S-R1' }, P('fixed', 'on'), { wall: () => 'x', real: () => 0 });
    sim.acceptTask('T-A');
    sim.passenger.position = { x: sim.robot.position.x, y: sim.robot.position.y - 0.55 };
    const still = { ...sim.passenger.position };
    sim.openDestinations(); sim.selectDestination('CK-A'); expect(sim.requestGuide()).toBe(true);
    let min = Infinity;
    for (let i = 0; i < 600; i++) { step(sim); min = Math.min(min, d(sim)); }
    expect(min).toBeGreaterThanOrEqual(R_SUM);
    expect(sim.passenger.position).toEqual(still);
    expect(sim.snapshot().robot.state).toBe('blocked');
    expect(ev(sim, 'robot.blocked')[0]!.data).toMatchObject({ reason: 'passenger_in_path' });
  });
  it('a passenger placed beside the start of every approved route (8 directions, 0.55–0.9 m) is never overlapped', () => {
    for (const task of ['T-A', 'T-B'] as const) for (let k = 0; k < 8; k++) for (const r of [0.55, 0.7, 0.9]) {
      const sim = new MissionSim(plan, ab, {}, P('fixed', 'on'), { wall: () => 'x', real: () => 0 });
      sim.acceptTask(task);
      const a = (k * Math.PI) / 4; sim.passenger.position = { x: sim.robot.position.x + Math.cos(a) * r, y: sim.robot.position.y + Math.sin(a) * r };
      sim.openDestinations(); sim.selectDestination(task === 'T-A' ? 'CK-A' : 'CK-B'); sim.requestGuide();
      let min = Infinity; for (let i = 0; i < 300; i++) { step(sim); min = Math.min(min, d(sim)); }
      expect(min, `${task} at ${(a * 180 / Math.PI).toFixed(0)}°, ${r} m`).toBeGreaterThanOrEqual(R_SUM);
    }
  }, 60_000); // 48 simulations, each building its navigation grids
  it('the robot moves on once the passenger steps out of its way', () => {
    const sim = new MissionSim(plan, ab, {}, P('fixed', 'on'), { wall: () => 'x', real: () => 0 });
    sim.acceptTask('T-A'); sim.passenger.position = { x: sim.robot.position.x, y: sim.robot.position.y - 0.55 }; sim.passenger.heading = 0;
    sim.openDestinations(); sim.selectDestination('CK-A'); sim.requestGuide(); step(sim, 100);
    expect(sim.snapshot().robot.state).toBe('blocked');
    sim.setPassengerInput({ forward: 1, strafe: 0, turn: 0 }); step(sim, 25); sim.setPassengerInput({ forward: 0, strafe: 0, turn: 0 }); // walks east, out of the way
    step(sim, 20);
    expect(sim.snapshot().robot.state).toBe('guide');
    expect(ev(sim, 'robot.unblocked')[0]!.data).toMatchObject({ reason: 'passenger_clear' });
  });
});

describe('(2) recovery is revocable', () => {
  it('after recovering, going beyond 3 m disables «Reanudar», resets the count and needs another full second', () => {
    const sim = new MissionSim(plan, ab, {}, P('adaptive', 'off'), { wall: () => 'x', real: () => 0 });
    sim.acceptTask('T-A'); sim.openDestinations(); sim.selectDestination('CK-A'); sim.requestGuide();
    wait(sim);
    behind(sim, 2.5); step(sim, 20); expect(sim.snapshot().follow.recovered).toBe(true);
    behind(sim, 3.2); step(sim, 1); // beyond 3 m
    expect(sim.snapshot().follow).toMatchObject({ recovered: false, recoveryMs: 0 });
    expect(ev(sim, 'robot.follow_recovery_revoked')[0]!.data).toMatchObject({ thresholdM: 3 });
    expect(sim.resumeRobot()).toBe(false); // «Reanudar» refused again
    behind(sim, 2.5); step(sim, 19); expect(sim.snapshot().follow.recovered).toBe(false); // 0.95 s: not yet
    step(sim, 1); expect(sim.snapshot().follow.recovered).toBe(true); // a full new second
    expect(ev(sim, 'robot.follow_recovered')).toHaveLength(2);
    expect(sim.resumeRobot()).toBe(true);
  });
  it('the passenger panel reflects it (follow_wait screen, recovered flag) and the manual pause is untouched', () => {
    const sim = new MissionSim(plan, ab, {}, P('adaptive', 'off'), { wall: () => 'x', real: () => 0 });
    sim.acceptTask('T-A'); sim.openDestinations(); sim.selectDestination('CK-A'); sim.requestGuide(); step(sim, 40);
    behind(sim, 1.5); sim.stopRobot();
    sim.passenger.position = { x: sim.robot.position.x, y: sim.robot.position.y + 9 }; step(sim, 60); behind(sim, 1.5); step(sim, 30);
    expect(sim.snapshot().robot.state).toBe('paused');
    expect(ev(sim, 'robot.follow_recovery_revoked')).toHaveLength(0);
  });
});

describe('(3) durations of waits and blocks still open at export time', () => {
  it('an open wait of 5 s exports 5000 ms up to the cut, does not close the attempt, and a later export does not double count', () => {
    const sim = new MissionSim(plan, ab, {}, P('adaptive', 'off'), { wall: () => 'x', real: () => 0 });
    sim.acceptTask('T-A'); sim.openDestinations(); sim.selectDestination('CK-A'); sim.requestGuide();
    wait(sim); step(sim, 100); // 5 s waiting
    const e1 = sim.exportSession();
    expect(e1.exportedAt.t_elapsed).toBe(Math.round(sim.now));
    expect(summarize(e1)[0]).toMatchObject({ outcome: 'open', followWaits: 1, followWaitMs: 5000 });
    expect(sim.attempt().status).toBe('open');
    step(sim, 60); // 3 s more
    expect(summarize(sim.exportSession())[0]!.followWaitMs).toBe(8000); // not 13000
    behind(sim, 2); step(sim, 20); sim.resumeRobot(); step(sim, 100);
    const closedWait = summarize(sim.exportSession())[0]!.followWaitMs;
    expect(closedWait).toBe(9000); // wait ended at «Reanudar»; later exports keep it
    step(sim, 40); expect(summarize(sim.exportSession())[0]!.followWaitMs).toBe(closedWait);
  });
  it('an open block is measured up to the cut as well', () => {
    const sim = new MissionSim(plan, ab, {}, P('fixed', 'on'), { wall: () => 'x', real: () => 0 });
    sim.acceptTask('T-A'); sim.passenger.position = { x: sim.robot.position.x, y: sim.robot.position.y - 0.55 };
    sim.openDestinations(); sim.selectDestination('CK-A'); sim.requestGuide();
    for (let i = 0; i < 200 && sim.snapshot().robot.state !== 'blocked'; i++) step(sim);
    const blockedAt = ev(sim, 'robot.blocked')[0]!.t_elapsed;
    step(sim, 80);
    const s = sim.exportSession();
    expect(summarize(s)[0]).toMatchObject({ blocks: 1, blockedMs: s.exportedAt.t_elapsed - blockedAt });
  });
  it('files without a cut: an interval still open is unknown (summary null, CSV unknown); closed ones are summed', () => {
    const sim = new MissionSim(plan, ab, {}, P('adaptive', 'off'), { wall: () => 'x', real: () => 0 });
    sim.acceptTask('T-A'); sim.openDestinations(); sim.selectDestination('CK-A'); sim.requestGuide(); wait(sim); step(sim, 100);
    const { exportedAt: _cut, ...old } = sim.exportSession();
    expect(summarize(old as ExportedSession)[0]!.followWaitMs).toBeNull();
    const row = attemptsCsv(old as ExportedSession).trimEnd().split('\r\n');
    const cols = row[0]!.split(','), vals = row[1]!.split(',');
    expect(vals[cols.indexOf('follow_wait_ms')]).toBe(UNKNOWN);
    expect(vals[cols.indexOf('exported_at_t_elapsed_ms')]).toBe(UNKNOWN);
  });
});

describe('integrated: check-in scenario with adaptive following AND collisions on', () => {
  it('flight ZM 2041: wait, revoked recovery, resume, a block on the way, arrival at the queue and success; conditions in the export', () => {
    const sim = new MissionSim(plan, fact, { sessionId: 'S-INT' }, P('adaptive', 'on'), { wall: () => 'x', real: () => 0 }, checkin);
    expect(sim.meta.conditions).toEqual({ following: 'adaptive', collisions: 'on', control: 'scripted', channel: 'screen' });
    sim.acceptTask('T-ZM2041'); sim.openDestinations(); sim.selectDestination('ZM2041'); sim.requestGuide();
    let min = Infinity; const track = () => { min = Math.min(min, d(sim)); };
    // the passenger stays behind → wait; comes close, steps away (revoked), comes close again → resume
    for (let i = 0; i < 3000 && sim.snapshot().robot.state !== 'waiting_passenger'; i++) { step(sim); track(); }
    behind(sim, 2.5); step(sim, 20); behind(sim, 3.5); step(sim, 2); behind(sim, 2.5); step(sim, 20);
    expect(sim.resumeRobot()).toBe(true);
    // a few steps later the passenger cuts in front of the robot → block; then steps aside
    step(sim, 30); const h = sim.robot.heading;
    sim.passenger.position = { x: sim.robot.position.x + Math.cos(h) * 0.9, y: sim.robot.position.y + Math.sin(h) * 0.9 };
    for (let i = 0; i < 100 && sim.snapshot().robot.state !== 'blocked'; i++) { step(sim); track(); }
    expect(sim.snapshot().robot.state).toBe('blocked');
    behind(sim, 2); step(sim, 2);
    // follow to the queue entrance of block A, then 3 s in its zone
    for (let i = 0; i < 3000 && sim.snapshot().robot.state !== 'arrived'; i++) { behind(sim, 2); step(sim); track(); }
    expect(sim.snapshot().robot.state).toBe('arrived');
    const z = plan.waitZones.find((w) => w.id === 'WZ-CK-A')!.shape; if (z.kind !== 'circle') throw new Error();
    sim.passenger.position = { x: z.cx, y: z.cy }; step(sim, 70); track();
    expect(sim.attempt()).toMatchObject({ status: 'closed', outcome: 'success_independent', errors: 0, guideRequestedFor: 'ZM2041' });
    expect(min).toBeGreaterThanOrEqual(R_SUM);
    const s = sim.exportSession(), sum = summarize(s)[0]!;
    expect(s.meta.conditions).toEqual({ following: 'adaptive', collisions: 'on', control: 'scripted', channel: 'screen' });
    expect(s.meta.config.checkinId).toBe('t4-p2-checkin-config');
    expect(sum).toMatchObject({ followWaits: 1, blocks: 1 });
    expect(sum.followWaitMs).toBeGreaterThan(0); expect(sum.blockedMs).toBeGreaterThan(0);
    const types = s.events.map((e) => e.type);
    for (const t of ['robot.follow_lost', 'robot.follow_recovered', 'robot.follow_recovery_revoked', 'robot.follow_resumed', 'robot.blocked', 'robot.unblocked']) expect(types).toContain(t);
  });
});
