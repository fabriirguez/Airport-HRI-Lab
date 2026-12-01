// Researcher notice for open attempts (Work review on 433d6d0): passenger position, requested destination, 3 s dwell.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { floorPlanSchema } from '../../src/sim/world/floorplan.ts';
import { scenarioSchema } from '../../src/sim/world/scenario.ts';
import { MissionSim, DEFAULT_MISSION_PARAMS } from '../../src/sim/mission/mission.ts';
import { findPath } from '../../src/sim/nav/astar.ts';
import { arrivalNotice } from '../../src/apps/shared/arrivalNotice.ts';
import type { Vec2 } from '../../src/sim/world/geometry.ts';

const plan = floorPlanSchema.parse(JSON.parse(readFileSync('src/data/floorplans/t4-p2-checkin.json', 'utf8')));
const scenario = scenarioSchema.parse(JSON.parse(readFileSync('src/data/scenarios/t4-p2-checkin.scenario.json', 'utf8')));
const DT = 0.05;
const newSim = (kioskRange = DEFAULT_MISSION_PARAMS.kioskRange) => new MissionSim(plan, scenario, { sessionId: 'S-N' }, { ...DEFAULT_MISSION_PARAMS, kioskRange }, { wall: () => 'x', real: () => 0 });
const run = (sim: MissionSim, seconds: number, each?: () => void) => { for (let i = 0; i < Math.round(seconds / DT); i++) { each?.(); sim.step(DT); } };
const zone = (id: string): Vec2 => { const s = plan.waitZones.find((w) => w.counterId === id)!.shape; if (s.kind !== 'circle') throw new Error(); return { x: s.cx, y: s.cy }; };
function walkTo(sim: MissionSim, goal: Vec2): void {
  const path = findPath(sim.passengerGrid, sim.passenger.position, goal)!; let k = 1;
  run(sim, 120, () => {
    if (k >= path.points.length) { sim.setPassengerInput({ forward: 0, strafe: 0, turn: 0 }); return; }
    const t = path.points[k]!, p = sim.passenger.position;
    if (Math.hypot(t.x - p.x, t.y - p.y) < 0.3) { k++; return; }
    const d = Math.atan2(t.y - p.y, t.x - p.x) - sim.passenger.heading, err = Math.atan2(Math.sin(d), Math.cos(d));
    sim.setPassengerInput({ forward: Math.abs(err) < 0.5 ? 1 : 0, strafe: 0, turn: Math.max(-1, Math.min(1, err * 3)) });
  });
  sim.setPassengerInput({ forward: 0, strafe: 0, turn: 0 });
}
const guide = (sim: MissionSim, counter: string) => { sim.openDestinations(); sim.selectDestination(counter); expect(sim.requestGuide()).toBe(true); };
const notice = (sim: MissionSim) => { const s = sim.snapshot(); return arrivalNotice(s.attempt.status, s.arrival); };

describe('arrival notice for an open attempt', () => {
  it('robot arrived, passenger still at START-1 → names the requested counter and the passenger distance to its zone', () => {
    const sim = newSim(); sim.acceptTask('T-A'); guide(sim, 'CK-A'); run(sim, 90);
    const s = sim.snapshot();
    expect(s.arrival).toMatchObject({ robotArrived: true, requestedCounterId: 'CK-A', zoneCounterId: null, countsForSuccess: false });
    const n = notice(sim)!;
    expect(n.kind).toBe('robot_arrived_passenger_away');
    expect(n.text).toContain('El robot ha llegado al Mostrador A');
    expect(n.text).toContain(`a ${s.arrival.distanceToRequestedZone!.toFixed(1).replace('.', ',')} m de su zona de espera`);
    expect(n.text).toContain('3,0 s');
    expect(n.text).toContain('sigue abierto');
  });
  it('passenger inside the task zone with the right request → dwell progress counted from the request', () => {
    const sim = newSim(1000); sim.acceptTask('T-A');
    walkTo(sim, zone('CK-A')); run(sim, 5);         // inside A for a while, nothing requested yet
    guide(sim, 'CK-A'); run(sim, 1);                // 1 s since the request
    const s = sim.snapshot();
    expect(s.arrival).toMatchObject({ zoneCounterId: 'CK-A', countsForSuccess: true, dwellRequiredMs: 3000 });
    expect(s.arrival.dwellElapsedMs).toBe(1000);
    const n = notice(sim)!;
    expect(n.kind).toBe('dwelling');
    expect(n.text).toContain('Lleva 1,0 s de los 3,0 s de espera');
    expect(n.text).toContain('faltan 2,0 s');
    run(sim, 2.1);
    expect(notice(sim)).toBeNull(); // closed with success → no open-attempt notice
    expect(sim.attempt().outcome).toBe('success_independent');
  });
  it('passenger in the task zone but the last request was another counter → not a guided arrival', () => {
    const sim = newSim(); sim.acceptTask('T-A'); guide(sim, 'CK-B');
    walkTo(sim, zone('CK-A')); run(sim, 1);
    const n = notice(sim)!;
    expect(n.kind).toBe('in_target_zone_unguided');
    expect(n.text).toContain('el último destino pedido al robot es el Mostrador B');
  });
  it('passenger in the task zone without any request', () => {
    const sim = newSim(); sim.acceptTask('T-A');
    walkTo(sim, zone('CK-A')); run(sim, 1);
    expect(notice(sim)).toMatchObject({ kind: 'in_target_zone_unguided' });
    expect(notice(sim)!.text).toContain('no ha pedido guía');
  });
  it('passenger in a zone that is not the target', () => {
    const sim = newSim(); sim.acceptTask('T-A'); guide(sim, 'CK-B');
    walkTo(sim, zone('CK-B')); run(sim, 1);
    const n = notice(sim)!;
    expect(n.kind).toBe('in_wrong_zone');
    expect(n.text).toContain('zona del Mostrador B; el objetivo es el Mostrador A');
  });
  it('robot arrived at the wrong counter → the notice says so', () => {
    const sim = newSim(); sim.acceptTask('T-A'); guide(sim, 'CK-B'); run(sim, 90);
    expect(notice(sim)!.text).toContain('además, el objetivo es el Mostrador A');
  });
  it('no notice before anything happens or once the attempt is closed', () => {
    const sim = newSim(); expect(notice(sim)).toBeNull();
    sim.acceptTask('T-A'); expect(notice(sim)).toBeNull();
    sim.abandon('x'); expect(notice(sim)).toBeNull();
  });
});
