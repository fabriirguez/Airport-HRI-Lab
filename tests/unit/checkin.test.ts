// Check-in configuration (D-028): one source for numbering, blocks, flights, the FIDS rows and the robot's destinations.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { floorPlanSchema } from '../../src/sim/world/floorplan.ts';
import { scenarioSchema } from '../../src/sim/world/scenario.ts';
import { checkinConfigSchema, resolveCheckin, deskZoneId, flightLabel, placeOfBlock } from '../../src/sim/world/checkin.ts';
import { pointInShape } from '../../src/sim/world/geometry.ts';
import { MissionSim, DEFAULT_MISSION_PARAMS } from '../../src/sim/mission/mission.ts';
import { findPath } from '../../src/sim/nav/astar.ts';
import { isFree, toCell } from '../../src/sim/nav/grid.ts';
import type { Vec2 } from '../../src/sim/world/geometry.ts';

const plan = floorPlanSchema.parse(JSON.parse(readFileSync('src/data/floorplans/t4-p2-checkin.json', 'utf8')));
const config = checkinConfigSchema.parse(JSON.parse(readFileSync('src/data/checkin/t4-p2.checkin.json', 'utf8')));
const scenario = scenarioSchema.parse(JSON.parse(readFileSync('src/data/scenarios/t4-p2-facturacion.scenario.json', 'utf8')));
const ab = scenarioSchema.parse(JSON.parse(readFileSync('src/data/scenarios/t4-p2-checkin.scenario.json', 'utf8')));
const checkin = resolveCheckin(plan, config);
const DT = 0.05;
const newSim = (sc = scenario) => new MissionSim(plan, sc, { sessionId: 'S-CK' }, DEFAULT_MISSION_PARAMS, { wall: () => 'x', real: () => 0 }, checkin);
const run = (sim: MissionSim, s: number) => { for (let i = 0; i < Math.round(s / DT); i++) sim.step(DT); };
const islands = plan.elements.filter((e) => e.type === 'island');
const insideIsland = (p: Vec2) => islands.some((i) => pointInShape(p, i.shape));
function walkTo(sim: MissionSim, goal: Vec2, until: () => boolean) {
  const p = findPath(sim.passengerGrid, sim.passenger.position, goal)!; let k = 1;
  for (let i = 0; i < 180 / DT && !until(); i++) {
    if (k < p.points.length) {
      const t = p.points[k]!, q = sim.passenger.position;
      if (Math.hypot(t.x - q.x, t.y - q.y) < 0.3) k++;
      const d = Math.atan2(t.y - q.y, t.x - q.x) - sim.passenger.heading, e = Math.atan2(Math.sin(d), Math.cos(d));
      sim.setPassengerInput({ forward: Math.abs(e) < 0.5 ? 1 : 0, strafe: 0, turn: Math.max(-1, Math.min(1, e * 3)) });
    } else sim.setPassengerInput({ forward: 0, strafe: 0, turn: 0 });
    sim.step(DT);
  }
  sim.setPassengerInput({ forward: 0, strafe: 0, turn: 0 });
}

describe('check-in configuration → desks, blocks, flights', () => {
  it('derives one numbered desk per slot of every island face, with unique numbers inside the island faces', () => {
    expect(checkin.desks.length).toBe(config.numbering.faces.length * config.numbering.perFace);
    expect(new Set(checkin.desks.map((d) => d.number)).size).toBe(checkin.desks.length);
    for (const d of checkin.desks) {
      const island = islands.find((i) => i.id === d.islandId)!.shape; if (island.kind !== 'rect') throw new Error();
      expect(d.position.x).toBe(d.face === 'west' ? island.x : island.x + island.w);
      expect(d.position.y).toBeGreaterThan(island.y); expect(d.position.y).toBeLessThan(island.y + island.h);
    }
    // numbers grow towards the north (away from AC-2): the first desk of a face is its southernmost
    const i2w = checkin.desks.filter((d) => d.islandId === 'I2' && d.face === 'west').sort((a, b) => a.number - b.number);
    expect(i2w[0]!.number).toBe(780); expect(i2w.at(-1)!.number).toBe(799);
    expect(i2w[0]!.position.y).toBeGreaterThan(i2w.at(-1)!.position.y);
    expect(checkin.islandRanges.map((r) => `${r.islandRef}:${r.first}-${r.last}`)).toEqual(['R2:720-769', 'R3:780-829', 'R4:840-889', 'R5:900-949']);
    // Aena's omitted tens fall between faces: no desk is numbered 770-779, 800-809, 830-839, 860-869, 890-899
    for (const gap of [740, 770, 800, 830, 860, 890, 920]) expect(checkin.desks.some((d) => d.number >= gap && d.number < gap + 10)).toBe(false);
  });
  it('blocks keep CK-A / CK-B as ids, own their desks and reuse the floorplan queue zones', () => {
    const a = checkin.blockById('CK-A')!, b = checkin.blockById('CK-B')!;
    expect(a).toMatchObject({ letter: 'A', islandRef: 'R3', face: 'west', range: { first: 796, last: 799 }, airline: { code: 'ZM' } });
    expect(b).toMatchObject({ letter: 'B', islandRef: 'R4', face: 'west', range: { first: 840, last: 843 }, airline: { code: 'ZK' } });
    expect(a.queueZone.id).toBe('WZ-CK-A'); expect(b.queueZone.id).toBe('WZ-CK-B');
    // the queue zone sits in front of the block, within its extent along the face
    for (const blk of [a, b]) {
      const z = blk.queueZone.shape; if (z.kind !== 'circle') throw new Error();
      expect(z.cy).toBeGreaterThan(blk.yMin); expect(z.cy).toBeLessThan(blk.yMax);
      expect(Math.abs(z.cx - blk.faceX)).toBeLessThan(3);
    }
    expect(checkin.desks.filter((d) => d.enabled).map((d) => d.number)).toEqual([796, 797, 798, 799, 840, 841, 842, 843]);
    expect(checkin.desks.filter((d) => d.enabled).every((d) => d.blockId)).toBe(true);
  });
  it('flights resolve to blocks and the FIDS rows carry the same range as the signs and the robot', () => {
    expect(checkin.rows.map((r) => [r.flight.id, r.block.label['es'], r.block.islandRef])).toEqual([['ZM2041', 'Mostradores 796–799', 'R3'], ['ZK1187', 'Mostradores 840–843', 'R4'], ['ZM2043', 'Mostradores 796–799', 'R3']]);
    expect(flightLabel(checkin.flightById('ZM2041')!)).toBe('ZM 2041 · Londres');
    expect(placeOfBlock(checkin.blockById('CK-B')!)).toBe('Mostradores 840–843 · Isla R4');
  });
  it('desk wait zones and robot stops lie in the aisle in front of each desk, outside the islands', () => {
    for (const z of checkin.deskWaitZones) {
      const s = z.shape; if (s.kind !== 'circle') throw new Error();
      expect(insideIsland({ x: s.cx, y: s.cy })).toBe(false);
      expect(insideIsland(z.robotStop)).toBe(false);
      expect(pointInShape({ x: s.cx, y: s.cy }, plan.elements.find((e) => e.type === 'footprint')!.shape)).toBe(true);
    }
    expect(checkin.deskWaitZones.find((z) => z.counterId === deskZoneId(785))!.shape).toMatchObject({ kind: 'circle', cx: 45, r: 1.2 });
  });
  it('rejects a block whose desk is on another face and a flight with an unknown block', () => {
    expect(() => resolveCheckin(plan, { ...config, blocks: [{ ...config.blocks[0]!, counters: [905] }] })).toThrow(/not on I2 west/);
    expect(() => resolveCheckin(plan, { ...config, flights: [{ ...config.flights[0]!, blockId: 'CK-Z' }] })).toThrow(/unknown block/);
  });
});

describe('check-in scenario: the robot takes the right route for each destination', () => {
  const stopOf = (zoneId: string) => plan.waitZones.find((w) => w.id === zoneId)!.robotStop;
  const guide = (sim: MissionSim, id: string) => { sim.openDestinations(); expect(sim.selectDestination(id)).toBe(true); expect(sim.requestGuide()).toBe(true); return sim.snapshot().robot.path; };
  it('offers the two flights and the desk with their labels and places', () => {
    const sim = newSim();
    expect(sim.snapshot().destinations.map((d) => [d.counterId, d.kind, d.label['es'], d.place['es'], d.short])).toEqual([
      ['ZM2041', 'flight', 'ZM 2041 · Londres', 'Mostradores 796–799 · Isla R3', 'ZM'],
      ['ZM2043', 'flight', 'ZM 2043 · París', 'Mostradores 796–799 · Isla R3', 'ZM'],
      ['ZK1187', 'flight', 'ZK 1187 · Lisboa', 'Mostradores 840–843 · Isla R4', 'ZK'],
      ['DESK-785', 'desk', 'Mostrador 785', 'Mostrador 785 · Isla R3', '785'],
    ]);
  });
  it('flight ZM 2041 → queue entrance of block CK-A (west face of R3)', () => {
    const sim = newSim(); sim.acceptTask('T-ZM2041');
    const path = guide(sim, 'ZM2041');
    expect(path.at(-1)).toEqual(stopOf('WZ-CK-A'));
    expect(sim.attempt().errors).toBe(0);
  });
  it('flight ZK 1187 → queue entrance of block CK-B (west face of R4)', () => {
    const sim = newSim(); sim.acceptTask('T-ZK1187');
    const path = guide(sim, 'ZK1187');
    expect(path.at(-1)).toEqual(stopOf('WZ-CK-B'));
  });
  it('desk 785 → the desk\'s own wait zone (block vs desk distinction)', () => {
    const sim = newSim(); sim.acceptTask('T-D785');
    const path = guide(sim, 'DESK-785');
    const z = checkin.deskWaitZones.find((w) => w.counterId === 'DESK-785')!;
    expect(path.at(-1)).toEqual(z.robotStop);
    expect(path.at(-1)).not.toEqual(stopOf('WZ-CK-A'));
  });
  it('asking for the other flight counts as a wrong destination; the attempt closes only when the passenger dwells 3 s at the right queue', () => {
    const sim = newSim(); sim.acceptTask('T-ZM2041');
    guide(sim, 'ZK1187');
    expect(sim.attempt().errors).toBe(1);
    run(sim, 2); expect(sim.stopRobot()).toBe(true); // the kiosk reopens only with the robot stopped or arrived
    sim.openDestinations(); expect(sim.selectDestination('ZM2041')).toBe(true); expect(sim.requestGuide()).toBe(true);
    for (let i = 0; i < 90 && sim.snapshot().robot.state !== 'arrived'; i++) run(sim, 1);
    const z = plan.waitZones.find((w) => w.id === 'WZ-CK-A')!.shape; if (z.kind !== 'circle') throw new Error();
    walkTo(sim, { x: z.cx, y: z.cy }, () => sim.snapshot().passenger.inZoneOf === 'ZM2041');
    expect(sim.attempt().status).toBe('open');
    run(sim, 3.5);
    expect(sim.attempt()).toMatchObject({ status: 'closed', outcome: 'success_independent', errors: 1, guideRequestedFor: 'ZM2041' });
  });
  it('the defense A/B scenario still resolves without the check-in configuration', () => {
    const sim = new MissionSim(plan, ab, { sessionId: 'S-AB' }, DEFAULT_MISSION_PARAMS, { wall: () => 'x', real: () => 0 });
    expect(sim.snapshot().destinations.map((d) => [d.counterId, d.kind, d.short])).toEqual([['CK-A', 'counter', 'A'], ['CK-B', 'counter', 'B']]);
  });
});

describe('two flights assigned to the same queue (review of d63cb71)', () => {
  const zoneA = plan.waitZones.find((w) => w.id === 'WZ-CK-A')!.shape; if (zoneA.kind !== 'circle') throw new Error();
  const closeAt = (sim: MissionSim, flightId: string) => {
    sim.openDestinations(); expect(sim.selectDestination(flightId)).toBe(true); expect(sim.requestGuide()).toBe(true);
    for (let i = 0; i < 90 && sim.snapshot().robot.state !== 'arrived'; i++) run(sim, 1);
    walkTo(sim, { x: zoneA.cx, y: zoneA.cy }, () => sim.snapshot().passenger.inZoneOf === flightId);
    expect(sim.snapshot().passenger.inZoneOf).toBe(flightId); // the shared zone is attributed to the task's flight
    run(sim, 3.5);
    return sim.attempt();
  };
  it('both flights of block CK-A share the queue zone and each task closes with success', () => {
    expect(checkin.blockById('CK-A')!.flights.map((f) => f.id)).toEqual(['ZM2041', 'ZM2043']);
    const a = newSim(); a.acceptTask('T-ZM2041');
    expect(closeAt(a, 'ZM2041')).toMatchObject({ status: 'closed', outcome: 'success_independent', errors: 0, guideRequestedFor: 'ZM2041' });
    const b = newSim(); b.acceptTask('T-ZM2043');
    expect(closeAt(b, 'ZM2043')).toMatchObject({ status: 'closed', outcome: 'success_independent', errors: 0, guideRequestedFor: 'ZM2043' });
  });
  it('asking for the sibling flight is still a wrong destination, even though the queue is the same', () => {
    const sim = newSim(); sim.acceptTask('T-ZM2043');
    sim.openDestinations(); sim.selectDestination('ZM2041'); sim.requestGuide();
    expect(sim.attempt().errors).toBe(1);
    for (let i = 0; i < 90 && sim.snapshot().robot.state !== 'arrived'; i++) run(sim, 1);
    walkTo(sim, { x: zoneA.cx, y: zoneA.cy }, () => sim.snapshot().passenger.inZoneOf === 'ZM2043'); // (the way north crosses the zone of desk 785 without dwelling)
    run(sim, 3.5);
    expect(sim.attempt().status).toBe('open'); // in the target's zone but the last request was another flight: no guided success
    expect(sim.snapshot().passenger.inZoneOf).toBe('ZM2043'); // reported as the task's own zone
  });
});

describe('queue barriers and kiosks are navigation obstacles (review of d63cb71)', () => {
  const blockedAt = (sim: MissionSim, p: Vec2) => { const c = toCell(sim.passengerGrid, p); return !isFree(sim.passengerGrid, c.c, c.r); };
  it('the belts of block A and the kiosks block the grids of the check-in mission, but not those of the A/B mission', () => {
    const ck = newSim(), abSim = new MissionSim(plan, ab, { sessionId: 'S-AB' }, DEFAULT_MISSION_PARAMS, { wall: () => 'x', real: () => 0 });
    const a = checkin.blockById('CK-A')!;
    expect(a.barriers.map((r) => [r.x0, r.x1, r.y])).toEqual([[44.6, 46.2, a.yMin], [44.6, 46.2, a.yMax]]);
    const onBelt = { x: 45.4, y: a.yMin }, kiosk = checkin.kiosks[0]!;
    expect(blockedAt(ck, onBelt)).toBe(true); expect(blockedAt(ck, kiosk)).toBe(true);
    expect(blockedAt(abSim, onBelt)).toBe(false); expect(blockedAt(abSim, kiosk)).toBe(false);
    expect(checkin.obstacles.length).toBe(2 * 2 + 3);
  });
  it('the queue entrances, the robot stops and the approved robot routes stay clear of the furniture', () => {
    const ck = newSim(), abSim = new MissionSim(plan, ab, { sessionId: 'S-AB' }, DEFAULT_MISSION_PARAMS, { wall: () => 'x', real: () => 0 });
    for (const [flight, zoneId] of [['ZM2041', 'WZ-CK-A'], ['ZK1187', 'WZ-CK-B']] as const) {
      const z = plan.waitZones.find((w) => w.id === zoneId)!;
      expect(blockedAt(ck, z.robotStop)).toBe(false);
      const c = z.shape; if (c.kind !== 'circle') throw new Error();
      expect(blockedAt(ck, { x: c.cx, y: c.cy })).toBe(false);
      const withFurniture = findPath(ck.robotGrid, ck.robot.position, z.robotStop)!, approved = findPath(abSim.robotGrid, abSim.robot.position, z.robotStop)!;
      expect(Math.abs(withFurniture.length - approved.length)).toBeLessThan(0.05); // D-022 routes unchanged
      void flight;
    }
  });
});
