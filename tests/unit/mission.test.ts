// Mission logic (F1-10, M-12, M-13 partial). The passenger is moved ONLY through its input (forward/turn), never teleported.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { floorPlanSchema } from '../../src/sim/world/floorplan.ts';
import { scenarioSchema } from '../../src/sim/world/scenario.ts';
import { MissionSim, DEFAULT_MISSION_PARAMS, APP_VERSION } from '../../src/sim/mission/mission.ts';
import { summarize } from '../../src/sim/mission/summary.ts';
import { findPath } from '../../src/sim/nav/astar.ts';
import { isFree, toCell } from '../../src/sim/nav/grid.ts';
import type { Vec2 } from '../../src/sim/world/geometry.ts';

const plan = floorPlanSchema.parse(JSON.parse(readFileSync('src/data/floorplans/t4-p2-checkin.json', 'utf8')));
const scenario = scenarioSchema.parse(JSON.parse(readFileSync('src/data/scenarios/t4-p2-checkin.scenario.json', 'utf8')));
const DT = 0.05;
const fixedClock = () => '2026-12-01T00:00:00.000Z';
// Each sim gets its own real-time clock driven by the test (1:1 with simulation time unless a test advances it).
const realClocks = new WeakMap<MissionSim, { t: number }>();
const newSim = (params = DEFAULT_MISSION_PARAMS) => {
  const clock = { t: 0 };
  const sim = new MissionSim(plan, scenario, { sessionId: 'S-TEST' }, params, { wall: fixedClock, real: () => clock.t });
  realClocks.set(sim, clock); return sim;
};
const advanceReal = (sim: MissionSim, ms: number) => { realClocks.get(sim)!.t += ms; };
const run = (sim: MissionSim, seconds: number, each?: () => void) => { for (let i = 0; i < seconds / DT; i++) { each?.(); advanceReal(sim, DT * 1000); sim.step(DT); } };
const types = (sim: MissionSim) => sim.events().map((e) => e.type);
const zoneCentre = (id: string): Vec2 => { const w = plan.waitZones.find((z) => z.counterId === id)!; if (w.shape.kind !== 'circle') throw new Error(); return { x: w.shape.cx, y: w.shape.cy }; };

/** Steers the passenger with keyboard-like input along an A* path on the passenger grid. */
function walkTo(sim: MissionSim, goal: Vec2, maxSeconds = 120): void {
  const path = findPath(sim.passengerGrid, sim.passenger.position, goal)!;
  expect(path, 'passenger path').not.toBeNull();
  let k = 1;
  run(sim, maxSeconds, () => {
    if (k >= path.points.length) { sim.setPassengerInput({ forward: 0, strafe: 0, turn: 0 }); return; }
    const t = path.points[k]!, p = sim.passenger.position;
    if (Math.hypot(t.x - p.x, t.y - p.y) < 0.3) { k++; return; }
    const err = Math.atan2(Math.sin(Math.atan2(t.y - p.y, t.x - p.x) - sim.passenger.heading), Math.cos(Math.atan2(t.y - p.y, t.x - p.x) - sim.passenger.heading));
    sim.setPassengerInput({ forward: Math.abs(err) < 0.5 ? 1 : 0, strafe: 0, turn: Math.max(-1, Math.min(1, err * 3)) });
  });
  sim.setPassengerInput({ forward: 0, strafe: 0, turn: 0 });
}
function startGuide(sim: MissionSim, taskId: string, counterId: string): void {
  expect(sim.acceptTask(taskId)).toBe(true);
  expect(sim.openDestinations()).toBe(true);
  expect(sim.selectDestination(counterId)).toBe(true);
  expect(sim.requestGuide()).toBe(true);
}

describe('decisive test (M-12): the robot arriving alone keeps the attempt open', () => {
  it('robot reaches CK-A while the passenger stays at START-1 → no success, attempt still open', () => {
    const sim = newSim();
    startGuide(sim, 'T-A', 'CK-A');
    run(sim, 90); // the robot needs ~40 s; the passenger never moves
    const arrived = sim.events().find((e) => e.type === 'robot.arrived');
    expect(arrived, 'robot.arrived').toBeDefined();
    expect(arrived!.data['passengerInTargetZone']).toBe(false);
    expect(sim.attempt().status).toBe('open');
    expect(types(sim)).not.toContain('system.attempt_closed');
    const p = sim.passenger.position;
    expect(Math.hypot(p.x - plan.start.position.x, p.y - plan.start.position.y)).toBeLessThan(1e-9);
    expect(sim.snapshot().kiosk).toBe('arrived');
    // the exported summary agrees
    expect(summarize(sim.exportSession())[0]).toMatchObject({ outcome: 'open', robotArrivedBeforeClose: true, timeOnTaskMs: null });
  });
  it('the robot stops at the robot stop, outside the passenger wait zone', () => {
    const sim = newSim(); startGuide(sim, 'T-A', 'CK-A'); run(sim, 90);
    const stop = plan.waitZones.find((w) => w.counterId === 'CK-A')!.robotStop;
    expect(Math.hypot(sim.robot.position.x - stop.x, sim.robot.position.y - stop.y)).toBeLessThanOrEqual(0.25);
    expect(sim.snapshot().passenger.inZoneOf).toBeNull();
  });
});

describe('success only when the passenger reaches the wait zone after asking for guidance', () => {
  it('passenger follows to CK-A and dwells → success_independent with time on task', () => {
    const sim = newSim(); startGuide(sim, 'T-A', 'CK-A');
    walkTo(sim, zoneCentre('CK-A'));
    run(sim, 5);
    expect(sim.attempt()).toMatchObject({ status: 'closed', outcome: 'success_independent', errors: 0, helps: 0 });
    const closed = sim.events().find((e) => e.type === 'system.attempt_closed')!;
    expect(closed.data['timeOnTaskMs']).toBeGreaterThan(10_000);
  });
  it('walking into the zone without having asked for guidance does not close the attempt', () => {
    const sim = newSim(); expect(sim.acceptTask('T-A')).toBe(true);
    walkTo(sim, zoneCentre('CK-A')); run(sim, 5);
    expect(sim.attempt().status).toBe('open');
    expect(types(sim)).toContain('participant.entered_wait_zone');
  });
  it('a moderator help before arrival yields success_assisted', () => {
    const sim = newSim(); startGuide(sim, 'T-A', 'CK-A');
    run(sim, 3); expect(sim.markHelp('pointed at the robot')).toBe(true);
    walkTo(sim, zoneCentre('CK-A')); run(sim, 5);
    expect(sim.attempt().outcome).toBe('success_assisted');
  });
  it('abandonment closes the attempt and later actions are ignored', () => {
    const sim = newSim(); startGuide(sim, 'T-A', 'CK-A'); run(sim, 5);
    expect(sim.abandon('test')).toBe(true);
    expect(sim.attempt().outcome).toBe('abandoned');
    walkTo(sim, zoneCentre('CK-A')); run(sim, 5);
    expect(sim.attempt().outcome).toBe('abandoned');
    expect(sim.events().filter((e) => e.type === 'system.attempt_closed')).toHaveLength(1);
  });
});

describe('guided success requires the LAST requested destination to be the task counter (Work audit on 0bf6268)', () => {
  it('task A, guidance to B, passenger walks to A alone → recorded as unguided, NOT a success', () => {
    const sim = newSim(); startGuide(sim, 'T-A', 'CK-B');
    walkTo(sim, zoneCentre('CK-A')); run(sim, 6);
    expect(sim.attempt().status).toBe('open');
    const unguided = sim.events().filter((e) => e.type === 'participant.reached_target_unguided');
    expect(unguided).toHaveLength(1);
    expect(unguided[0]!.data).toMatchObject({ counterId: 'CK-A', lastGuideRequestedFor: 'CK-B' });
    expect(sim.attempt().errors).toBe(1); // wrong_destination_requested is kept
    expect(summarize(sim.exportSession())[0]).toMatchObject({ outcome: 'open', reachedTargetUnguided: 1, lastGuideRequestedFor: 'CK-B' });
  });
  it('…then the passenger goes back to the robot, asks for A, follows it and succeeds; the earlier error is preserved', () => {
    const sim = newSim(); startGuide(sim, 'T-A', 'CK-B');
    walkTo(sim, zoneCentre('CK-A')); run(sim, 6);           // unguided arrival at A (recorded, no success)
    run(sim, 40);                                            // the robot finishes its trip to B
    expect(sim.snapshot().robot.state).toBe('arrived');
    walkTo(sim, { x: 76.5, y: 47 });                         // next to the robot (stop at 79,45), outside B's wait zone
    expect(sim.canUseKiosk()).toBe(true);
    expect(sim.openDestinations()).toBe(true);
    expect(sim.selectDestination('CK-A')).toBe(true);
    expect(sim.requestGuide()).toBe(true);
    walkTo(sim, zoneCentre('CK-A')); run(sim, 5);
    expect(sim.attempt()).toMatchObject({ status: 'closed', outcome: 'success_independent', errors: 1, guideRequestedFor: 'CK-A' });
    const types = sim.events().map((e) => e.type);
    expect(types.indexOf('participant.reached_target_unguided')).toBeLessThan(types.indexOf('system.attempt_closed'));
    expect(summarize(sim.exportSession())[0]).toMatchObject({ outcome: 'success_independent', errors: 1, reachedTargetUnguided: 1, lastGuideRequestedFor: 'CK-A' });
  });
  it('the 3 s dwell counts from the moment the last request is the task counter, not from entering the zone', () => {
    const sim = newSim({ ...DEFAULT_MISSION_PARAMS, kioskRange: 1000 }); // test-only: screen usable from anywhere
    expect(sim.acceptTask('T-A')).toBe(true);
    walkTo(sim, zoneCentre('CK-A')); run(sim, 10);           // already inside A, no request yet
    expect(sim.attempt().status).toBe('open');
    sim.openDestinations(); sim.selectDestination('CK-A'); sim.requestGuide();
    const requestedAt = sim.now;
    run(sim, 2.9); expect(sim.attempt().status).toBe('open');
    run(sim, 0.3); expect(sim.attempt().outcome).toBe('success_independent');
    const closed = sim.events().find((e) => e.type === 'system.attempt_closed')!;
    expect(closed.t_elapsed - requestedAt).toBeGreaterThanOrEqual(3000);
  });
});

describe('wrong destination is recorded and can be corrected without erasing the error', () => {
  it('asking for CK-B on task T-A logs an error; switching to CK-A and arriving still succeeds with errors = 1', () => {
    const sim = newSim(); startGuide(sim, 'T-A', 'CK-B');
    expect(sim.events().some((e) => e.type === 'participant.error' && e.data['kind'] === 'wrong_destination_requested')).toBe(true);
    run(sim, 2);
    expect(sim.stopRobot()).toBe(true);
    expect(sim.openDestinations()).toBe(true);
    expect(sim.selectDestination('CK-A')).toBe(true);
    expect(sim.requestGuide()).toBe(true);
    walkTo(sim, zoneCentre('CK-A')); run(sim, 5);
    expect(sim.attempt()).toMatchObject({ outcome: 'success_independent', errors: 1 });
    expect(summarize(sim.exportSession())[0]).toMatchObject({ outcome: 'success_independent', errors: 1 });
  });
});

describe('kiosk, robot and passenger rules', () => {
  it('the kiosk cannot be used from farther than the kiosk range', () => {
    const sim = newSim(); sim.acceptTask('T-A');
    walkTo(sim, { x: 10, y: 50 }); // > 4 m from the robot home
    expect(sim.canUseKiosk()).toBe(false);
    expect(sim.openDestinations()).toBe(false);
  });
  it('stop and resume pause the robot and log the participant request', () => {
    const sim = newSim(); startGuide(sim, 'T-A', 'CK-A'); run(sim, 1);
    expect(sim.stopRobot()).toBe(true); const p = { ...sim.robot.position }; run(sim, 5);
    expect(Math.hypot(sim.robot.position.x - p.x, sim.robot.position.y - p.y)).toBeLessThan(0.5); // only braking distance
    expect(sim.resumeRobot()).toBe(true); run(sim, 3);
    expect(types(sim)).toEqual(expect.arrayContaining(['participant.robot_stop_requested', 'participant.robot_resume_requested']));
  });
  it('robot speed never exceeds the cruise speed', () => {
    const sim = newSim(); startGuide(sim, 'T-A', 'CK-B');
    let vmax = 0; run(sim, 80, () => { vmax = Math.max(vmax, sim.robot.speed); });
    expect(vmax).toBeLessThanOrEqual(sim.params.robotMotion.cruiseSpeed + 1e-9);
    expect(types(sim)).toContain('robot.arrived');
  });
  it('the passenger cannot walk into an island', () => {
    const sim = newSim(); sim.acceptTask('T-A');
    sim.passenger.heading = -Math.PI / 2; // facing north, island I2 ahead after turning east
    run(sim, 40, () => sim.setPassengerInput({ forward: 1, strafe: 0.4, turn: 0 }));
    const c = toCell(sim.passengerGrid, sim.passenger.position);
    expect(isFree(sim.passengerGrid, c.c, c.r)).toBe(true);
  });
  it('is deterministic: same inputs → same events and poses', () => {
    const a = newSim(), b = newSim();
    for (const s of [a, b]) { startGuide(s, 'T-A', 'CK-A'); walkTo(s, zoneCentre('CK-A')); run(s, 5); }
    expect(a.exportSession().events).toEqual(b.exportSession().events);
    expect(a.exportSession().poses).toEqual(b.exportSession().poses);
  });
  it('every event carries its attempt, simulation time and real time; closing reports both durations (D-019)', () => {
    const sim = newSim(); startGuide(sim, 'T-A', 'CK-A');
    walkTo(sim, zoneCentre('CK-A')); run(sim, 5);
    const s = sim.exportSession();
    expect(s.meta.sessionId).toBe('S-TEST');
    expect(s.meta.timeModel).toMatch(/t_real/);
    expect(s.events.every((e) => e.attempt === 1 && Number.isFinite(e.t_real))).toBe(true);
    const closed = s.events.find((e) => e.type === 'system.attempt_closed')!;
    expect(closed.data['timeOnTaskRealMs']).toBe(closed.data['timeOnTaskMs']); // test clock is 1:1
    sim.resetAttempt();
    expect(sim.events().at(-1)).toMatchObject({ type: 'moderator.attempt_reset', attempt: 2 });
  });
  it('closing durations equal the difference of the exported stamps exactly, even with a sub-millisecond real clock (R4)', () => {
    let t = 0.4; // fractional real clock, as performance.now() returns
    const sim = new MissionSim(plan, scenario, { sessionId: 'S-R4' }, DEFAULT_MISSION_PARAMS, { wall: fixedClock, real: () => (t += 0.37) });
    realClocks.set(sim, { t: 0 }); // run() helper bookkeeping; this sim reads its own fractional clock above
    startGuide(sim, 'T-A', 'CK-A'); walkTo(sim, zoneCentre('CK-A')); run(sim, 5);
    const s = sim.exportSession();
    const acc = s.events.find((e) => e.type === 'participant.task_accepted')!, closed = s.events.find((e) => e.type === 'system.attempt_closed')!;
    expect(closed.data['timeOnTaskRealMs']).toBe(closed.t_real - acc.t_real);
    expect(closed.data['timeOnTaskMs']).toBe(closed.t_elapsed - acc.t_elapsed);
    expect(summarize(s)[0]).toMatchObject({ timeOnTaskRealMs: closed.data['timeOnTaskRealMs'], timeOnTaskMs: closed.data['timeOnTaskMs'] });
  });
  it('real time and simulation time diverge only when the gap could not be simulated, and that is recorded', () => {
    const sim = newSim(); startGuide(sim, 'T-A', 'CK-A');
    advanceReal(sim, 900_000); sim.noteTimeGap(900_000, 600_000, true); // e.g. a 15-min sleep capped at 10 min
    run(sim, 1);
    const gap = sim.events().find((e) => e.type === 'system.time_gap')!;
    expect(gap.data).toMatchObject({ realGapMs: 900000, simulatedMs: 600000, capped: true });
  });
  it('exports session metadata, params and poses at the declared interval (R5, R7, R14)', () => {
    const sim = newSim(); startGuide(sim, 'T-A', 'CK-A'); run(sim, 10);
    const s = sim.exportSession();
    expect(s.meta).toMatchObject({ scenarioId: scenario.id, floorplanHash: plan.floorplanHash, sessionType: 'demo', simSpeed: 1 });
    expect(s.poses.length).toBeGreaterThanOrEqual(50);
    expect(s.poses[1]!.t - s.poses[0]!.t).toBeGreaterThanOrEqual(200);
    expect(s.events.map((e) => e.seq)).toEqual(s.events.map((_, i) => i + 1));
    expect(s.events.every((e, i) => i === 0 || e.t_elapsed >= s.events[i - 1]!.t_elapsed)).toBe(true);
  });
});

describe('exported session identifies the build', () => {
  it('carries the app version of this build and the unchanged session schema', () => {
    const sim = newSim();
    const s = sim.exportSession();
    expect(APP_VERSION).toBe('0.4.0-b9');
    expect(s.meta.appVersion).toBe(APP_VERSION);
    expect(s.schema).toBe('airport-hri-lab/session@0.3'); // block 6: build and config identity added; 0.3: graphics identity (Enhanced P-4)
  });
});
