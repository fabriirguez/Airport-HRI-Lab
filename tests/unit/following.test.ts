// Block 7 (D-031): adaptive following and passenger–robot collisions, two independent conditions. Fixed guiding without
// collisions stays the default and keeps the historical behaviour.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { floorPlanSchema } from '../../src/sim/world/floorplan.ts';
import { scenarioSchema } from '../../src/sim/world/scenario.ts';
import { MissionSim, DEFAULT_MISSION_PARAMS, type MissionParams } from '../../src/sim/mission/mission.ts';
import { summarize } from '../../src/sim/mission/summary.ts';
import type { Vec2 } from '../../src/sim/world/geometry.ts';

const plan = floorPlanSchema.parse(JSON.parse(readFileSync('src/data/floorplans/t4-p2-checkin.json', 'utf8')));
const ab = scenarioSchema.parse(JSON.parse(readFileSync('src/data/scenarios/t4-p2-checkin.scenario.json', 'utf8')));
const DT = 0.05;
const params = (following: 'fixed' | 'adaptive', collisions: 'off' | 'on'): MissionParams => ({ ...DEFAULT_MISSION_PARAMS, following: { ...DEFAULT_MISSION_PARAMS.following, mode: following }, collisions: { ...DEFAULT_MISSION_PARAMS.collisions, mode: collisions } });
const newSim = (following: 'fixed' | 'adaptive' = 'adaptive', collisions: 'off' | 'on' = 'off') => new MissionSim(plan, ab, { sessionId: 'S-B7' }, params(following, collisions), { wall: () => 'x', real: () => 0 });
const step = (sim: MissionSim, n = 1) => { for (let i = 0; i < n; i++) sim.step(DT); };
const startGuide = (sim: MissionSim) => { sim.acceptTask('T-A'); sim.openDestinations(); sim.selectDestination('CK-A'); expect(sim.requestGuide()).toBe(true); };
const d = (sim: MissionSim) => Math.hypot(sim.robot.position.x - sim.passenger.position.x, sim.robot.position.y - sim.passenger.position.y);
const events = (sim: MissionSim, type: string) => sim.events().filter((e) => e.type === type);
/** keep the passenger exactly `k` metres behind the robot along its heading (sim tests may place the passenger directly) */
const behind = (sim: MissionSim, k: number) => { const h = sim.robot.heading; sim.passenger.position = { x: sim.robot.position.x - Math.cos(h) * k, y: sim.robot.position.y - Math.sin(h) * k }; };
/** run until the robot is at least `m` metres from the (static) passenger */
function untilFarther(sim: MissionSim, m: number) { for (let i = 0; i < 2000 && d(sim) <= m; i++) step(sim); expect(d(sim)).toBeGreaterThan(m); }

describe('adaptive following: losing the passenger (more than 6 m for 2 s continuous)', () => {
  it('the robot stops and waits exactly when the separation has lasted 2 s; not before', () => {
    const sim = newSim(); startGuide(sim);
    untilFarther(sim, 6); // the robot has just moved beyond 6 m; thresholds are evaluated before the robot moves, so the
    const t0 = sim.now;      // separation is counted from the NEXT step (documented in D-031)
    step(sim, 39); // 39 steps counted = 1.95 s
    expect(sim.snapshot().robot.state).toBe('guide');
    expect(sim.snapshot().follow.separationMs).toBe(1950);
    step(sim, 1); // 40 steps = 2.0 s
    expect(sim.snapshot().robot.state).toBe('waiting_passenger');
    const lost = events(sim, 'robot.follow_lost')[0]!;
    expect(lost.t_elapsed - t0).toBe(2000);
    expect(lost.data).toMatchObject({ thresholdM: 6, sustainedMs: 2000 });
    expect(lost.data['distanceM'] as number).toBeGreaterThan(6);
    expect(sim.snapshot().kiosk).toBe('follow_wait');
    // waits in place: it does not move, nor go back for the passenger
    const p = { ...sim.robot.position }; step(sim, 100);
    expect(sim.robot.position).toEqual(p);
    expect(sim.snapshot().robot.state).toBe('waiting_passenger');
  });
  it('the separation timer is continuous: 1.9 s away, back within 6 m, then it needs a full 2 s again', () => {
    const sim = newSim(); startGuide(sim);
    untilFarther(sim, 6); step(sim, 37); // 1.9 s counted
    behind(sim, 2); step(sim, 1); // back within 6 m → timer to 0
    expect(sim.snapshot().follow.separationMs).toBe(0);
    sim.passenger.position = { x: sim.robot.position.x, y: sim.robot.position.y + 7 }; // > 6 m again
    step(sim, 39); expect(sim.snapshot().robot.state).toBe('guide');
    step(sim, 1); expect(sim.snapshot().robot.state).toBe('waiting_passenger');
    expect(events(sim, 'robot.follow_lost')).toHaveLength(1);
  });
  it('a wait adds no error, does not close the attempt and does not change the success rule', () => {
    const sim = newSim(); startGuide(sim); untilFarther(sim, 6); step(sim, 40);
    expect(sim.attempt()).toMatchObject({ status: 'open', errors: 0, outcome: null });
  });
});

describe('adaptive following: recovery (3 m or less for 1 s continuous) and «Reanudar»', () => {
  function waiting(): MissionSim { const sim = newSim(); startGuide(sim); untilFarther(sim, 6); step(sim, 40); expect(sim.snapshot().robot.state).toBe('waiting_passenger'); return sim; }
  it('«Reanudar» is refused before recovery, even within kiosk range', () => {
    const sim = waiting(); behind(sim, 3.5); step(sim, 40);
    expect(sim.snapshot().follow.recovered).toBe(false);
    expect(sim.resumeRobot()).toBe(false);
  });
  it('recovery needs 1 s continuous at 3 m or less; a step farther resets it', () => {
    const sim = waiting(); behind(sim, 2.5); step(sim, 18); // 0.9 s
    behind(sim, 3.2); step(sim, 1); // farther than 3 m: reset
    expect(sim.snapshot().follow).toMatchObject({ recovered: false, recoveryMs: 0 });
    behind(sim, 2.5); step(sim, 19); expect(sim.snapshot().follow.recovered).toBe(false);
    step(sim, 1); expect(sim.snapshot().follow.recovered).toBe(true);
    const rec = events(sim, 'robot.follow_recovered')[0]!;
    expect(rec.data).toMatchObject({ thresholdM: 3, sustainedMs: 1000 });
    expect(rec.data['waitedMs'] as number).toBeGreaterThan(0);
  });
  it('no automatic resume after recovery; «Reanudar» resumes, logs the resume and the wait time, and resets the timers', () => {
    const sim = waiting(); behind(sim, 2.5); step(sim, 20); step(sim, 100);
    expect(sim.snapshot().robot.state).toBe('waiting_passenger'); // still waiting 5 s later
    expect(sim.resumeRobot()).toBe(true);
    expect(sim.snapshot()).toMatchObject({ kiosk: 'guiding', robot: { state: 'guide' }, follow: { separationMs: 0, recoveryMs: 0, recovered: false } });
    expect(events(sim, 'participant.robot_resume_requested').at(-1)!.data).toEqual({ after: 'follow_wait' });
    expect(events(sim, 'robot.follow_resumed')[0]!.data['waitedMs'] as number).toBeGreaterThanOrEqual(6000);
    const p = { ...sim.robot.position }; step(sim, 10); expect(sim.robot.position).not.toEqual(p); // moving again
  });
  it('the waiting time stays inside the time on task and is reported separately in the summary', () => {
    const sim = waiting(); behind(sim, 2.5); step(sim, 20); sim.resumeRobot();
    for (let i = 0; i < 2000 && sim.snapshot().robot.state !== 'arrived'; i++) { behind(sim, 2); step(sim); }
    const z = plan.waitZones.find((w) => w.counterId === 'CK-A')!.shape; if (z.kind !== 'circle') throw new Error();
    sim.passenger.position = { x: z.cx, y: z.cy }; step(sim, 70);
    const a = sim.attempt();
    expect(a).toMatchObject({ status: 'closed', outcome: 'success_independent', errors: 0 });
    const [s] = summarize(sim.exportSession());
    expect(s).toMatchObject({ followWaits: 1, blocks: 0 });
    expect(s!.followWaitMs).toBeGreaterThan(0);
    expect(s!.timeOnTaskMs).toBe(a.closedAt! - a.acceptedAt!); // not discounted
  });
});

describe('manual pause is not a wait and is never removed by the distance', () => {
  it('a manually paused robot does not start waiting when the passenger is far, and is not resumed when the passenger comes back', () => {
    const sim = newSim(); startGuide(sim); step(sim, 30);
    expect(sim.stopRobot()).toBe(true);
    sim.passenger.position = { x: sim.robot.position.x, y: sim.robot.position.y + 9 }; step(sim, 120);
    expect(sim.snapshot().robot.state).toBe('paused');
    expect(events(sim, 'robot.follow_lost')).toHaveLength(0);
    behind(sim, 1.5); step(sim, 60);
    expect(sim.snapshot().robot.state).toBe('paused');
    expect(sim.resumeRobot()).toBe(true);
    expect(events(sim, 'participant.robot_resume_requested').at(-1)!.data).toEqual({ after: 'manual_pause' });
  });
  it('after resuming from a manual pause the separation timer starts from zero', () => {
    const sim = newSim(); startGuide(sim); untilFarther(sim, 6); step(sim, 30);
    behind(sim, 1.5); sim.stopRobot(); sim.resumeRobot();
    expect(sim.snapshot().follow.separationMs).toBe(0);
  });
});

describe('timers are reset by a new destination and by a new attempt', () => {
  it('changing destination from the wait starts a fresh guide; reset clears everything', () => {
    const sim = newSim(); startGuide(sim); untilFarther(sim, 6); step(sim, 40);
    behind(sim, 1.5); step(sim, 1);
    expect(sim.openDestinations()).toBe(true); sim.selectDestination('CK-A'); expect(sim.requestGuide()).toBe(true);
    expect(sim.snapshot()).toMatchObject({ robot: { state: 'guide' }, follow: { separationMs: 0, recovered: false } });
    sim.resetAttempt();
    expect(sim.snapshot()).toMatchObject({ robot: { state: 'idle' }, follow: { separationMs: 0, recoveryMs: 0, recovered: false }, collision: { blocked: false } });
  });
});

describe('fixed guiding (default) keeps the historical behaviour', () => {
  it('the robot reaches its stop alone and the attempt stays open (M-12); no following event', () => {
    const sim = new MissionSim(plan, ab, { sessionId: 'S-FIX' }, DEFAULT_MISSION_PARAMS, { wall: () => 'x', real: () => 0 });
    expect(sim.meta.conditions).toEqual({ following: 'fixed', collisions: 'off', control: 'scripted', channel: 'screen' });
    startGuide(sim);
    for (let i = 0; i < 1200 && sim.snapshot().robot.state !== 'arrived'; i++) step(sim);
    expect(sim.snapshot().robot.state).toBe('arrived');
    expect(sim.attempt()).toMatchObject({ status: 'open', outcome: null });
    expect(sim.events().filter((e) => /follow_|blocked|unblocked/.test(e.type))).toEqual([]);
  });
  it('each condition is its own setting and enters the parameters hash', () => {
    const h = (f: 'fixed' | 'adaptive', c: 'off' | 'on') => newSim(f, c).meta.config.paramsHash;
    expect(new Set([h('fixed', 'off'), h('adaptive', 'off'), h('fixed', 'on'), h('adaptive', 'on')]).size).toBe(4);
    expect(newSim('fixed', 'on').meta.conditions).toEqual({ following: 'fixed', collisions: 'on', control: 'scripted', channel: 'screen' });
  });
});

describe('collisions (declared footprints)', () => {
  const rSum = DEFAULT_MISSION_PARAMS.robotNav.footprintRadius + DEFAULT_MISSION_PARAMS.passengerNav.footprintRadius;
  it('the robot stops in front of the passenger and moves on by itself when the passenger steps aside', () => {
    const sim = newSim('fixed', 'on'); startGuide(sim);
    step(sim, 60); // under way
    const h = sim.robot.heading; sim.passenger.position = { x: sim.robot.position.x + Math.cos(h) * 1.2, y: sim.robot.position.y + Math.sin(h) * 1.2 };
    let minD = Infinity;
    for (let i = 0; i < 80; i++) { step(sim); minD = Math.min(minD, d(sim)); }
    expect(sim.snapshot().robot.state).toBe('blocked');
    expect(minD).toBeGreaterThanOrEqual(rSum);
    const p = { ...sim.robot.position }; step(sim, 40); expect(sim.robot.position).toEqual(p);
    expect(events(sim, 'robot.blocked')[0]!.data).toMatchObject({ reason: 'passenger_in_path' });
    // the passenger steps aside with normal input (strafe), the robot is released and continues
    sim.setPassengerInput({ forward: 0, strafe: 1, turn: 0 }); step(sim, 30); sim.setPassengerInput({ forward: 0, strafe: 0, turn: 0 });
    step(sim, 5);
    expect(sim.snapshot().robot.state).toBe('guide');
    expect(events(sim, 'robot.unblocked')[0]!.data).toMatchObject({ reason: 'passenger_clear' });
    expect(events(sim, 'robot.unblocked')[0]!.data['blockedMs'] as number).toBeGreaterThan(0);
  });
  it('the passenger cannot walk into the robot, is never pushed, and can always step away', () => {
    const sim = newSim('fixed', 'on'); sim.acceptTask('T-A');
    sim.passenger.position = { x: sim.robot.position.x, y: sim.robot.position.y + 1.5 }; sim.passenger.heading = -Math.PI / 2; // facing the robot
    sim.setPassengerInput({ forward: 1, strafe: 0, turn: 0 });
    let minD = Infinity; for (let i = 0; i < 60; i++) { step(sim); minD = Math.min(minD, d(sim)); }
    expect(minD).toBeGreaterThanOrEqual(rSum - 1e-9);
    sim.setPassengerInput({ forward: 0, strafe: 0, turn: 0 });
    const still = { ...sim.passenger.position }; step(sim, 40);
    expect(sim.passenger.position).toEqual(still); // the robot never moves the passenger
    sim.setPassengerInput({ forward: -1, strafe: 0, turn: 0 }); step(sim, 10);
    expect(d(sim)).toBeGreaterThan(minD); // stepping back is allowed
  });
  it('a passenger already overlapping (collisions switched on mid-overlap) can only move away', () => {
    const sim = newSim('fixed', 'on'); sim.acceptTask('T-A');
    sim.passenger.position = { x: sim.robot.position.x, y: sim.robot.position.y + 0.3 }; sim.passenger.heading = -Math.PI / 2;
    const d0 = d(sim);
    sim.setPassengerInput({ forward: 1, strafe: 0, turn: 0 }); step(sim, 5); expect(d(sim)).toBeCloseTo(d0, 9); // cannot get closer
    sim.setPassengerInput({ forward: -1, strafe: 0, turn: 0 }); step(sim, 5); expect(d(sim)).toBeGreaterThan(d0);
  });
  it('a manual pause replaces a block, and the three stops are distinct states', () => {
    const sim = newSim('adaptive', 'on'); startGuide(sim); step(sim, 60);
    const h = sim.robot.heading; sim.passenger.position = { x: sim.robot.position.x + Math.cos(h) * 1.0, y: sim.robot.position.y + Math.sin(h) * 1.0 };
    for (let i = 0; i < 80 && sim.snapshot().robot.state !== 'blocked'; i++) step(sim);
    expect(sim.snapshot().robot.state).toBe('blocked');
    expect(sim.stopRobot()).toBe(true);
    expect(sim.snapshot().robot.state).toBe('paused');
    expect(events(sim, 'robot.unblocked').at(-1)!.data['reason']).toBe('manual_pause');
    const states = new Set(sim.events().filter((e) => e.type === 'robot.state_changed').map((e) => e.data['to']));
    expect([...states]).toEqual(expect.arrayContaining(['blocked', 'paused']));
  });
  it('collisions off (default): the passenger may overlap the robot, as before', () => {
    const sim = newSim('fixed', 'off'); sim.acceptTask('T-A');
    sim.passenger.position = { x: sim.robot.position.x, y: sim.robot.position.y + 1.5 }; sim.passenger.heading = -Math.PI / 2;
    sim.setPassengerInput({ forward: 1, strafe: 0, turn: 0 }); step(sim, 25);
    expect(d(sim)).toBeLessThan(rSum);
  });
});

void ({} as Vec2);
