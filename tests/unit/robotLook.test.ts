// Integration of robot B (D-025): mission → robot look, robot arrival vs passenger success, facing the wait zone.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { floorPlanSchema } from '../../src/sim/world/floorplan.ts';
import { scenarioSchema } from '../../src/sim/world/scenario.ts';
import { MissionSim, DEFAULT_MISSION_PARAMS } from '../../src/sim/mission/mission.ts';
import { findPath } from '../../src/sim/nav/astar.ts';
import { robotLookFor } from '../../src/apps/shared/robotLook.ts';
import { buildConceptB } from '../../src/scene/robot/concepts/conceptB.ts';
import { named } from '../../src/scene/robot/concepts/common.ts';
import { KIOSK_TITLE } from '../../src/apps/shared/kioskCopy.ts';
import type { Vec2 } from '../../src/sim/world/geometry.ts';

const plan = floorPlanSchema.parse(JSON.parse(readFileSync('src/data/floorplans/t4-p2-checkin.json', 'utf8')));
const scenario = scenarioSchema.parse(JSON.parse(readFileSync('src/data/scenarios/t4-p2-checkin.scenario.json', 'utf8')));
const DT = 0.05;
const newSim = (kioskRange = DEFAULT_MISSION_PARAMS.kioskRange) => new MissionSim(plan, scenario, { sessionId: 'S-L' }, { ...DEFAULT_MISSION_PARAMS, kioskRange }, { wall: () => 'x', real: () => 0 });
const run = (sim: MissionSim, s: number, each?: () => void) => { for (let i = 0; i < Math.round(s / DT); i++) { each?.(); sim.step(DT); } };
const zone = (id: string): Vec2 => { const z = plan.waitZones.find((w) => w.counterId === id)!.shape; if (z.kind !== 'circle') throw new Error(); return { x: z.cx, y: z.cy }; };
/** Walks with keyboard-like input; stops as soon as `until` is true (checked every step). */
function walkTo(sim: MissionSim, goal: Vec2, until: () => boolean = () => false) {
  const p = findPath(sim.passengerGrid, sim.passenger.position, goal)!; let k = 1;
  for (let i = 0; i < 120 / DT && !until(); i++) stepToward();
  sim.setPassengerInput({ forward: 0, strafe: 0, turn: 0 });
  function stepToward() { steer(); sim.step(DT); }
  function steer() {
    if (k >= p.points.length) { sim.setPassengerInput({ forward: 0, strafe: 0, turn: 0 }); return; }
    const t = p.points[k]!, q = sim.passenger.position;
    if (Math.hypot(t.x - q.x, t.y - q.y) < 0.3) { k++; return; }
    const d = Math.atan2(t.y - q.y, t.x - q.x) - sim.passenger.heading, e = Math.atan2(Math.sin(d), Math.cos(d));
    sim.setPassengerInput({ forward: Math.abs(e) < 0.5 ? 1 : 0, strafe: 0, turn: Math.max(-1, Math.min(1, e * 3)) });
  }
}
const look = (sim: MissionSim) => robotLookFor(sim.snapshot());

describe('mission → robot B look', () => {
  it('idle → help → guiding → paused → guiding, with the destination letter and the configured choices', () => {
    const sim = newSim(); sim.acceptTask('T-A');
    expect(look(sim)).toMatchObject({ state: 'idle', choices: ['Mostrador A', 'Mostrador B'] });
    sim.openDestinations(); expect(look(sim).state).toBe('help');
    sim.selectDestination('CK-B'); expect(look(sim)).toMatchObject({ state: 'help', destination: 'B' });
    sim.requestGuide(); run(sim, 1); expect(look(sim)).toMatchObject({ state: 'guiding', destination: 'B' });
    sim.stopRobot(); expect(look(sim).state).toBe('paused');
    sim.resumeRobot(); expect(look(sim).state).toBe('guiding');
  });
  it('robot arrives alone → "waiting" (Te espero aquí), never the passenger success look', () => {
    const sim = newSim(); sim.acceptTask('T-A'); sim.openDestinations(); sim.selectDestination('CK-A'); sim.requestGuide();
    run(sim, 90);
    expect(sim.attempt().status).toBe('open');
    expect(look(sim)).toMatchObject({ state: 'waiting', destination: 'A' });
  });
  it('passenger dwells 3 s in the zone of the requested task counter → "arrived" (Has llegado ✓)', () => {
    const sim = newSim(); sim.acceptTask('T-A'); sim.openDestinations(); sim.selectDestination('CK-A'); sim.requestGuide();
    walkTo(sim, zone('CK-A'), () => sim.snapshot().passenger.inZoneOf === 'CK-A'); // stop the moment the zone is entered
    sim.setPassengerInput({ forward: 0, strafe: 0, turn: 0 });
    run(sim, 2.5); expect(look(sim).state).not.toBe('arrived'); // inside the zone but < 3 s: no success look yet
    expect(sim.attempt().status).toBe('open');
    run(sim, 1.0); expect(sim.attempt().outcome).toBe('success_independent');
    expect(look(sim).state).toBe('arrived');
  });
  it('abandonment returns the robot to idle (no success look)', () => {
    const sim = newSim(); sim.acceptTask('T-A'); sim.openDestinations(); sim.selectDestination('CK-A'); sim.requestGuide(); run(sim, 3);
    sim.abandon('x'); expect(look(sim).state).toBe('idle');
  });
});

describe('robot faces the wait zone after arriving', () => {
  it.each(['CK-A', 'CK-B'])('%s: heading points to the wait-zone centre within 3°', (ck) => {
    const sim = newSim(); sim.acceptTask(ck === 'CK-A' ? 'T-A' : 'T-B'); sim.openDestinations(); sim.selectDestination(ck); sim.requestGuide();
    run(sim, 90);
    const z = zone(ck), p = sim.robot.position, want = Math.atan2(z.y - p.y, z.x - p.x);
    expect(Math.abs(Math.atan2(Math.sin(want - sim.robot.heading), Math.cos(want - sim.robot.heading)))).toBeLessThan((3 * Math.PI) / 180);
  });
});

describe('robot B looks used by the mission', () => {
  const emissive = (r: ReturnType<typeof buildConceptB>, n: string) => (named(r.group, n).material as THREE.MeshStandardMaterial).emissive.getHexString();
  it('has the front «Pedir ayuda» label', () => { expect(named(buildConceptB().group, 'helpLabel')).toBeTruthy(); });
  it('waiting shows the floor arc and the destination banner in coral; arrived turns them green', () => {
    const r = buildConceptB();
    r.setState('waiting', 'B'); const waitArc = emissive(r, 'arrivalArc'), waitBand = emissive(r, 'band');
    expect(named(r.group, 'arrivalArc').visible).toBe(true); expect(named(r.group, 'flag').visible).toBe(true);
    r.setState('arrived', 'B'); const okArc = emissive(r, 'arrivalArc'), okBand = emissive(r, 'band');
    expect(waitArc).not.toBe(okArc); expect(waitBand).not.toBe(okBand); expect(okBand).toBe('3bb273');
  });
  it('paused uses its own band colour', () => {
    const r = buildConceptB(); r.setState('guiding'); const g = emissive(r, 'band'); r.setState('paused'); expect(emissive(r, 'band')).not.toBe(g);
  });
});

// Regression (Work review of ec23c4e): when the passenger changes destination, the robot's FRONT screen must show what the
// panel is confirming, while the rest of the robot keeps the active route; the route changes only on «Guíame» and the
// previous errors are kept.
describe('rectifying the destination: panel and front screen coherent, route replaced only on «Guíame» (D-025)', () => {
  const stopOf = (id: string) => plan.waitZones.find((w) => w.counterId === id)!.robotStop;
  const pathEnd = (sim: MissionSim) => sim.snapshot().robot.path.at(-1)!;
  /** Applies the mission look to a fresh robot B and returns what its screens and banner say. */
  const robotSays = (sim: MissionSim) => {
    const l = look(sim), r = buildConceptB();
    r.setState(l.state, l.destination, l.choices, { confirming: l.confirming, route: l.route });
    const screen = (n: string) => named(r.group, n).userData['screen'] as { title: string; big: string | null; sub: string | null; buttons: string[] };
    return { front: screen('frontScreen'), rear: screen('rearDisplay'), flag: r.group.userData['flag'] as string | null };
  };

  it('task A: asks for B, reaches B, then rectifies to A', () => {
    const sim = newSim(); sim.acceptTask('T-A'); sim.openDestinations(); sim.selectDestination('CK-B'); sim.requestGuide();
    expect(sim.attempt().errors).toBe(1); // wrong_destination_requested
    walkTo(sim, zone('CK-B'), () => sim.snapshot().passenger.inZoneOf === 'CK-B');
    for (let i = 0; i < 60 && sim.snapshot().robot.state !== 'arrived'; i++) run(sim, 1);
    run(sim, 3.5); // 3 s in the wrong zone → wrong_counter_reached
    expect(sim.snapshot().robot.state).toBe('arrived');
    expect(robotSays(sim).front.title).toBe('Mostrador B · Te espero aquí');
    const errors = sim.attempt().errors, oldPath = sim.snapshot().robot.path;
    expect(errors).toBe(2);

    expect(sim.openDestinations()).toBe(true);
    expect(look(sim)).toMatchObject({ state: 'help', confirming: null, route: { state: 'waiting', destination: 'B' } });
    expect(robotSays(sim).front.title).toBe(KIOSK_TITLE.choose);
    expect(sim.selectDestination('CK-A')).toBe(true);
    // the moment of rectification: the front confirms A (same question as the panel); the rest still shows the route to B
    const says = robotSays(sim);
    expect(says.front).toMatchObject({ title: KIOSK_TITLE.confirm, big: 'A' });
    expect(says.rear.title).toBe('Mostrador B · Te espero aquí');
    expect(says.flag).toBe('B');
    run(sim, 2);
    expect(sim.snapshot().robot.state).toBe('arrived');
    expect(sim.snapshot().robot.path).toEqual(oldPath); // nothing replaced before «Guíame»
    expect(sim.attempt().errors).toBe(errors);

    expect(sim.requestGuide()).toBe(true);
    expect(pathEnd(sim)).toEqual(stopOf('CK-A'));
    expect(sim.attempt().errors).toBe(errors); // the earlier errors are kept; asking for the task counter adds none
    expect(look(sim)).toMatchObject({ state: 'guiding', destination: 'A', route: null });
    expect(robotSays(sim).flag).toBe('A');
    walkTo(sim, zone('CK-A'), () => sim.attempt().status === 'closed');
    expect(sim.attempt()).toMatchObject({ status: 'closed', outcome: 'success_independent', errors, guideRequestedFor: 'CK-A' });
    expect(robotSays(sim).front.title).toBe('Has llegado ✓');
  });

  it('task A: asks for B, pauses the robot on the way, then changes to A', () => {
    const sim = newSim(); sim.acceptTask('T-A'); sim.openDestinations(); sim.selectDestination('CK-B'); sim.requestGuide();
    run(sim, 3);
    expect(sim.stopRobot()).toBe(true);
    run(sim, 1);
    const pos = sim.snapshot().robot.position, oldPath = sim.snapshot().robot.path, errors = sim.attempt().errors;
    expect(errors).toBe(1);
    expect(robotSays(sim).front).toMatchObject({ title: 'Me he detenido', sub: 'Pulsa «Reanudar» para seguir' });

    expect(sim.openDestinations()).toBe(true);
    expect(sim.selectDestination('CK-A')).toBe(true);
    expect(look(sim)).toMatchObject({ state: 'help', destination: 'A', confirming: 'A', route: { state: 'paused', destination: 'B' } });
    const says = robotSays(sim);
    expect(says.front).toMatchObject({ title: KIOSK_TITLE.confirm, big: 'A' });
    expect(says.rear).toMatchObject({ title: 'Parado', big: 'B' });
    expect(says.flag).toBe('B');
    run(sim, 2);
    expect(sim.snapshot().robot).toMatchObject({ state: 'paused', position: pos, path: oldPath }); // still paused on the old route
    expect(sim.attempt().errors).toBe(errors);

    expect(sim.requestGuide()).toBe(true);
    expect(pathEnd(sim)).toEqual(stopOf('CK-A'));
    expect(sim.snapshot().robot.state).toBe('guide');
    expect(sim.attempt().errors).toBe(errors);
    expect(robotSays(sim)).toMatchObject({ front: { title: 'Vamos al Mostrador A', sub: 'Pulsa «Detener» en la pantalla' }, rear: { title: 'Sígueme', big: 'A' }, flag: 'A' });
  });
});
