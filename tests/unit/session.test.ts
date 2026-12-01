import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { bindingReducer, initialBinding, activeIgnored, applyCommand, STALE_MS, type CommandMsg } from '../../src/apps/shared/session.ts';
import { floorPlanSchema } from '../../src/sim/world/floorplan.ts';
import { scenarioSchema } from '../../src/sim/world/scenario.ts';
import { MissionSim } from '../../src/sim/mission/mission.ts';

const plan = floorPlanSchema.parse(JSON.parse(readFileSync('src/data/floorplans/t4-p2-checkin.json', 'utf8')));
const scenario = scenarioSchema.parse(JSON.parse(readFileSync('src/data/scenarios/t4-p2-checkin.scenario.json', 'utf8')));

describe('researcher binds to a single passenger session', () => {
  it('binds the first session and ignores a second one while the first is alive', () => {
    let b = bindingReducer(initialBinding, { kind: 'snapshot', sessionId: 'S-1', now: 0 });
    b = bindingReducer(b, { kind: 'snapshot', sessionId: 'S-2', now: 500 });
    b = bindingReducer(b, { kind: 'snapshot', sessionId: 'S-1', now: 600 });
    expect(b.boundId).toBe('S-1');
    expect(activeIgnored(b, 700)).toEqual(['S-2']);
  });
  it('rebinds immediately after a bye (reload or close of the bound tab)', () => {
    let b = bindingReducer(initialBinding, { kind: 'snapshot', sessionId: 'S-1', now: 0 });
    b = bindingReducer(b, { kind: 'bye', sessionId: 'S-1', now: 100 });
    b = bindingReducer(b, { kind: 'snapshot', sessionId: 'S-2', now: 200 });
    expect(b.boundId).toBe('S-2');
    expect(b.switches).toEqual([{ from: 'S-1', to: 'S-2', reason: 'closed', at: 200 }]);
  });
  it('rebinds when the bound session has been silent longer than STALE_MS, not before', () => {
    let b = bindingReducer(initialBinding, { kind: 'snapshot', sessionId: 'S-1', now: 0 });
    b = bindingReducer(b, { kind: 'snapshot', sessionId: 'S-2', now: STALE_MS });
    expect(b.boundId).toBe('S-1');
    b = bindingReducer(b, { kind: 'snapshot', sessionId: 'S-2', now: STALE_MS + 1 });
    expect(b.boundId).toBe('S-2');
    expect(b.switches.at(-1)!.reason).toBe('silent');
  });
  it('a late snapshot from a session that already said bye does not revive it', () => {
    let b = bindingReducer(initialBinding, { kind: 'snapshot', sessionId: 'S-1', now: 0 });
    b = bindingReducer(b, { kind: 'bye', sessionId: 'S-1', now: 100 });
    b = bindingReducer(b, { kind: 'snapshot', sessionId: 'S-1', now: 150 });
    b = bindingReducer(b, { kind: 'snapshot', sessionId: 'S-2', now: 5000 });
    expect(b.boundId).toBe('S-2');
    expect(b.switches.at(-1)!.reason).toBe('closed');
  });
  it('a bye from a session that is not bound changes nothing', () => {
    const b = bindingReducer(initialBinding, { kind: 'snapshot', sessionId: 'S-1', now: 0 });
    expect(bindingReducer(b, { kind: 'bye', sessionId: 'S-9', now: 1 })).toEqual(b);
  });
});

describe('commands apply only to their session and to the visible attempt', () => {
  const sim = () => { const s = new MissionSim(plan, scenario, { sessionId: 'S-A' }); s.acceptTask('T-A'); return s; };
  const cmd = (over: Partial<CommandMsg>): CommandMsg => ({ kind: 'command', commandId: 'c1', sessionId: 'S-A', attempt: 1, cmd: 'help', ...over });
  it('a command for another session is ignored and leaves no trace', () => {
    const s = sim(); const n = s.events().length;
    expect(applyCommand(s, cmd({ sessionId: 'S-B' }))).toEqual({ status: 'ignored' });
    expect(s.events().length).toBe(n);
  });
  it('a command for the visible attempt is applied', () => {
    const s = sim();
    expect(applyCommand(s, cmd({}))).toEqual({ status: 'applied' });
    expect(s.attempt().helps).toBe(1);
  });
  it('a command aimed at a previous attempt is rejected and the rejection is logged', () => {
    const s = sim(); s.resetAttempt(); s.acceptTask('T-A'); // attempt 2 is now visible
    expect(applyCommand(s, cmd({ attempt: 1, cmd: 'abandon' }))).toEqual({ status: 'rejected', reason: 'attempt_mismatch' });
    expect(s.attempt()).toMatchObject({ attempt: 2, status: 'open' });
    expect(s.events().at(-1)).toMatchObject({ type: 'moderator.command_rejected', attempt: 2, data: { cmd: 'abandon', commandAttempt: 1, currentAttempt: 2 } });
  });
  it('help on a closed attempt is rejected', () => {
    const s = sim(); s.abandon('x');
    expect(applyCommand(s, cmd({}))).toEqual({ status: 'rejected', reason: 'attempt_not_open' });
  });
});
