// Review of bd24dcd: every pose keeps the attempt it was captured in. Reproduces Work's case (accept T-A, 40 steps of
// 0.05 s, reset and accept again without another step: the pose at 2000 ms belongs to attempt 1) and its variants.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { floorPlanSchema } from '../../src/sim/world/floorplan.ts';
import { scenarioSchema } from '../../src/sim/world/scenario.ts';
import { MissionSim, DEFAULT_MISSION_PARAMS, type ExportedSession } from '../../src/sim/mission/mission.ts';
import { posesCsv, reconstructPoseAttempts, UNKNOWN } from '../../src/sim/export/csv.ts';

const plan = floorPlanSchema.parse(JSON.parse(readFileSync('src/data/floorplans/t4-p2-checkin.json', 'utf8')));
const ab = scenarioSchema.parse(JSON.parse(readFileSync('src/data/scenarios/t4-p2-checkin.scenario.json', 'utf8')));
const newSim = () => new MissionSim(plan, ab, { sessionId: 'S-POSE' }, DEFAULT_MISSION_PARAMS, { wall: () => 'x', real: () => 0 });
const steps = (sim: MissionSim, n: number) => { for (let i = 0; i < n; i++) sim.step(0.05); };
const csvRows = (s: ExportedSession) => { const [h, ...rows] = posesCsv(s).trimEnd().split('\r\n'); const cols = h!.split(','); return rows.map((r) => Object.fromEntries(r.split(',').map((v, i) => [cols[i]!, v]))); };
const attemptOf = (s: ExportedSession, t: number) => s.poses.filter((p) => p.t === t).map((p) => p.attempt);
/** a session@0.1-like copy: poses without their attempt */
const withoutPoseAttempts = (s: ExportedSession): ExportedSession => ({ ...s, poses: s.poses.map(({ attempt: _a, ...p }) => p as never) });

describe('poses keep the attempt they were captured in', () => {
  it("Work's case: reset exactly at a sampling instant, accept again without a step — the 2000 ms pose stays in attempt 1", () => {
    const sim = newSim(); sim.acceptTask('T-A'); steps(sim, 40);
    const before = sim.exportSession();
    expect(before.poses.at(-1)).toMatchObject({ t: 2000, attempt: 1 });
    sim.resetAttempt(); sim.acceptTask('T-A');
    const after = sim.exportSession();
    expect(attemptOf(after, 2000)).toEqual([1]);
    expect(csvRows(after).filter((r) => r['t_elapsed_ms'] === '2000').map((r) => [r['attempt'], r['attempt_basis']])).toEqual([['1', 'recorded']]);
    steps(sim, 4); // next sample at 2200 ms, in attempt 2
    expect(attemptOf(sim.exportSession(), 2200)).toEqual([2]);
  });
  it('reset between two samples: earlier poses stay in attempt 1, the next one is attempt 2', () => {
    const sim = newSim(); sim.acceptTask('T-A'); steps(sim, 41); // 2050 ms, last sample at 2000
    sim.resetAttempt(); sim.acceptTask('T-A'); steps(sim, 3); // 2200 ms
    const s = sim.exportSession();
    expect(s.poses.filter((p) => p.t <= 2000).every((p) => p.attempt === 1)).toBe(true);
    expect(attemptOf(s, 2200)).toEqual([2]);
  });
  it('several resets without advancing the clock: no earlier pose changes attempt; the next pose belongs to the last attempt', () => {
    const sim = newSim(); sim.acceptTask('T-A'); steps(sim, 40);
    const before = sim.exportSession().poses;
    sim.resetAttempt(); sim.resetAttempt(); sim.resetAttempt(); sim.acceptTask('T-A');
    const after = sim.exportSession();
    expect(after.attempts.at(-1)!.attempt).toBe(4);
    expect(after.poses.slice(0, before.length)).toEqual(before); // nothing captured earlier changed
    steps(sim, 4);
    expect(attemptOf(sim.exportSession(), 2200)).toEqual([4]);
  });
  it('the pose attempt never goes backwards and every pose carries one', () => {
    const sim = newSim(); sim.acceptTask('T-A'); steps(sim, 23); sim.resetAttempt(); steps(sim, 40); sim.resetAttempt(); sim.resetAttempt(); steps(sim, 9);
    const a = sim.exportSession().poses.map((p) => p.attempt);
    expect(a.every((x) => Number.isInteger(x) && x >= 1)).toBe(true);
    expect(a.every((x, i) => i === 0 || x >= a[i - 1]!)).toBe(true);
  });
});

describe('older files without the attempt of each pose (session@0.1): reconstruction', () => {
  it('poses strictly between resets are reconstructed; a pose stamped at the same instant as a reset is unknown', () => {
    const sim = newSim(); sim.acceptTask('T-A'); steps(sim, 40); sim.resetAttempt(); sim.acceptTask('T-A'); steps(sim, 8);
    const old = withoutPoseAttempts(sim.exportSession());
    const rec = reconstructPoseAttempts(old);
    const byT = new Map(old.poses.map((p, i) => [p.t, rec[i]]));
    expect(byT.get(1800)).toBe(1);
    expect(byT.get(2000)).toBe(UNKNOWN); // captured at the reset instant: before or after it cannot be told from the file
    expect(byT.get(2200)).toBe(2);
    const rows = csvRows(old);
    expect(rows.find((r) => r['t_elapsed_ms'] === '2000')).toMatchObject({ attempt: UNKNOWN, attempt_basis: 'unknown' });
    expect(rows.find((r) => r['t_elapsed_ms'] === '2200')).toMatchObject({ attempt: '2', attempt_basis: 'reconstructed' });
  });
  it('several resets at one instant: poses after it take the attempt of the last reset; the pose at that instant is unknown', () => {
    const sim = newSim(); sim.acceptTask('T-A'); steps(sim, 40); sim.resetAttempt(); sim.resetAttempt(); sim.acceptTask('T-A'); steps(sim, 4);
    const old = withoutPoseAttempts(sim.exportSession());
    const rec = reconstructPoseAttempts(old), byT = new Map(old.poses.map((p, i) => [p.t, rec[i]]));
    expect(byT.get(2000)).toBe(UNKNOWN); expect(byT.get(2200)).toBe(3);
  });
  it('a recorded attempt is used as is, never reconstructed', () => {
    const sim = newSim(); sim.acceptTask('T-A'); steps(sim, 40); sim.resetAttempt(); sim.acceptTask('T-A'); steps(sim, 4);
    expect(reconstructPoseAttempts(sim.exportSession())).toEqual(sim.exportSession().poses.map((p) => p.attempt));
  });
});
