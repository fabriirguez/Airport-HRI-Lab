// Block 6: build identity, reproducible configuration hashes, CSV tables and session@0.1 compatibility.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { floorPlanSchema } from '../../src/sim/world/floorplan.ts';
import { scenarioSchema } from '../../src/sim/world/scenario.ts';
import { checkinConfigSchema, resolveCheckin } from '../../src/sim/world/checkin.ts';
import { MissionSim, DEFAULT_MISSION_PARAMS, SESSION_SCHEMA, configIdentity, type ExportedSession } from '../../src/sim/mission/mission.ts';
import { sha256Hex, canonicalJson, hashOf } from '../../src/sim/build/hash.ts';
import { UNKNOWN_BUILD, buildLabel } from '../../src/sim/build/buildInfo.ts';
import { eventsCsv, posesCsv, attemptsCsv, csvCell, sessionIds, UNKNOWN } from '../../src/sim/export/csv.ts';
import { summarize } from '../../src/sim/mission/summary.ts';
import { isFree, toCell } from '../../src/sim/nav/grid.ts';

const plan = floorPlanSchema.parse(JSON.parse(readFileSync('src/data/floorplans/t4-p2-checkin.json', 'utf8')));
const ab = scenarioSchema.parse(JSON.parse(readFileSync('src/data/scenarios/t4-p2-checkin.scenario.json', 'utf8')));
const fact = scenarioSchema.parse(JSON.parse(readFileSync('src/data/scenarios/t4-p2-facturacion.scenario.json', 'utf8')));
const checkin = resolveCheckin(plan, checkinConfigSchema.parse(JSON.parse(readFileSync('src/data/checkin/t4-p2.checkin.json', 'utf8'))));
const clocks = { wall: () => '2026-12-08T00:00:00.000Z', real: () => 0 };
const run = (sim: MissionSim, s: number) => { for (let i = 0; i < Math.round(s / 0.05); i++) sim.step(0.05); };
/** A/B mission that closes attempt 1 with success and leaves attempt 2 open. */
function abSession(): ExportedSession {
  const sim = new MissionSim(plan, ab, { sessionId: 'S-CSV', participantCode: 'P-07' }, DEFAULT_MISSION_PARAMS, clocks, checkin);
  sim.acceptTask('T-A'); sim.openDestinations(); sim.selectDestination('CK-B'); sim.requestGuide(); // 1 error
  run(sim, 1); sim.stopRobot(); // the kiosk accepts a new destination only with the robot stopped or arrived
  if (!sim.openDestinations() || !sim.selectDestination('CK-A') || !sim.requestGuide()) throw new Error('rectification failed');
  const z = plan.waitZones.find((w) => w.counterId === 'CK-A')!.shape; if (z.kind !== 'circle') throw new Error();
  run(sim, 1); sim.passenger.position = { x: z.cx, y: z.cy }; run(sim, 3.5);
  sim.resetAttempt(); sim.acceptTask('T-A'); run(sim, 1);
  return sim.exportSession();
}
const parse = (csv: string) => { const [h, ...rows] = csv.trimEnd().split('\r\n'); const cols = h!.split(','); return rows.map((r) => Object.fromEntries(splitCsv(r).map((v, i) => [cols[i]!, v]))); };
function splitCsv(line: string): string[] { const out: string[] = []; let cur = '', q = false; for (let i = 0; i < line.length; i++) { const c = line[i]!; if (q) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; } else if (c === '"') q = true; else if (c === ',') { out.push(cur); cur = ''; } else cur += c; } out.push(cur); return out; }

describe('reproducible hashes', () => {
  it('sha256Hex equals node:crypto for ASCII, accented text, empty and multi-block inputs', () => {
    for (const t of ['', 'abc', 'Mostradores 796–799 · Isla R3 · París', 'x'.repeat(1000), JSON.stringify(plan)]) expect(sha256Hex(t)).toBe(createHash('sha256').update(t, 'utf8').digest('hex'));
  });
  it('canonical JSON does not depend on key order and drops undefined', () => {
    expect(canonicalJson({ b: 1, a: { d: [1, { z: 2, y: 3 }], c: undefined } })).toBe('{"a":{"d":[1,{"y":3,"z":2}]},"b":1}');
    expect(hashOf({ x: 1, y: 2 })).toBe(hashOf({ y: 2, x: 1 }));
  });
});

describe('configuration identity of a session', () => {
  it('A/B mission: no check-in in its identity even when the app passes the configuration (isolation fix)', () => {
    const sim = new MissionSim(plan, ab, { sessionId: 'S-1' }, DEFAULT_MISSION_PARAMS, clocks, checkin);
    expect(sim.meta.config).toMatchObject({ scenarioId: ab.id, checkinId: null, checkinHash: null, floorplanHash: plan.floorplanHash });
    expect(sim.checkin).toBeNull();
    // and the queue belts / kiosks of the check-in configuration do not block its grids (they are not drawn in A/B)
    const belt = checkin.blockById('CK-A')!.barriers[0]!, kiosk = checkin.kiosks[0]!;
    for (const p of [{ x: (belt.x0 + belt.x1) / 2, y: belt.y }, kiosk]) { const c = toCell(sim.passengerGrid, p); expect(isFree(sim.passengerGrid, c.c, c.r)).toBe(true); }
  });
  it('check-in scenario: check-in id and hash present; the effective hash changes with any part', () => {
    const a = new MissionSim(plan, fact, { sessionId: 'S-2' }, DEFAULT_MISSION_PARAMS, clocks, checkin).meta.config;
    expect(a.checkinId).toBe('t4-p2-checkin-config'); expect(a.checkinHash).toBe(hashOf(checkin.config));
    const abId = new MissionSim(plan, ab, { sessionId: 'S-3' }, DEFAULT_MISSION_PARAMS, clocks).meta.config;
    expect(a.effectiveHash).not.toBe(abId.effectiveHash);
    const slower = configIdentity(plan, fact, { ...DEFAULT_MISSION_PARAMS, robotMotion: { ...DEFAULT_MISSION_PARAMS.robotMotion, cruiseSpeed: 0.8 } }, checkin);
    expect(slower.paramsHash).not.toBe(a.paramsHash); expect(slower.effectiveHash).not.toBe(a.effectiveHash);
    expect(slower.scenarioHash).toBe(a.scenarioHash);
  });
  it('is reproducible: two sessions with the same configuration have the same hashes; the session id does not enter', () => {
    const x = new MissionSim(plan, fact, { sessionId: 'S-A' }, DEFAULT_MISSION_PARAMS, clocks, checkin).meta.config;
    const y = new MissionSim(plan, fact, { sessionId: 'S-B', participantCode: 'P-99' }, DEFAULT_MISSION_PARAMS, clocks, checkin).meta.config;
    expect(x).toEqual(y);
  });
  it('outside a Vite build the build identity is unknown, and the session says so', () => {
    const s = new MissionSim(plan, ab, {}, DEFAULT_MISSION_PARAMS, clocks).exportSession();
    expect(s.schema).toBe(SESSION_SCHEMA);
    expect(s.meta.build).toEqual(UNKNOWN_BUILD);
    expect(buildLabel(UNKNOWN_BUILD)).toBe('compilación desconocida');
    expect(buildLabel({ commit: 'a'.repeat(40), builtAtUtc: '2026-12-08T10:15:30.000Z', treeClean: false, dirtyPaths: 3 })).toBe('aaaaaaaaaaaa · 2026-12-08 10:15 UTC · árbol con 3 cambios sin confirmar');
  });
});

describe('CSV tables', () => {
  const s = abSession();
  it('events: one row per event, identifiers in every row, origin = actor, data kept as JSON', () => {
    const rows = parse(eventsCsv(s));
    expect(rows.length).toBe(s.events.length);
    expect(new Set(rows.map((r) => r['session_id']))).toEqual(new Set(['S-CSV']));
    expect(new Set(rows.map((r) => r['origin']))).toEqual(new Set(s.events.map((e) => e.actor)));
    const err = rows.find((r) => r['type'] === 'participant.error')!;
    expect(err['destination_id']).toBe('CK-B');
    expect(JSON.parse(err['data_json']!)).toEqual({ kind: 'wrong_destination_requested', counterId: 'CK-B', targetCounterId: 'CK-A' });
    expect(rows[0]!['config_effective_hash']).toBe(s.meta.config.effectiveHash);
    expect(rows[0]!['build_commit']).toBe('unknown'); // node: no Vite build
  });
  it('poses: units in metres and radians, origin sim, attempt derived from the events', () => {
    const rows = parse(posesCsv(s));
    expect(rows.length).toBe(s.poses.length);
    expect(rows.every((r) => r['origin'] === 'sim')).toBe(true);
    expect(Number(rows[0]!['robot_x_m'])).toBe(s.poses[0]!.robot.x);
    expect(new Set(rows.map((r) => r['attempt']))).toEqual(new Set(['1', '2']));
  });
  it('attempts: the summary recomputed from the events (R4), one row per started attempt', () => {
    const rows = parse(attemptsCsv(s)), sum = summarize(s);
    expect(rows.map((r) => [r['attempt'], r['outcome'], r['errors'], r['origin']])).toEqual([['1', 'success_independent', '1', 'derived'], ['2', 'open', '0', 'derived']]);
    expect(Number(rows[0]!['time_on_task_ms'])).toBe(sum[0]!.timeOnTaskMs);
    expect(rows[1]!['time_on_task_ms']).toBe('');
  });
  it('cells with commas, quotes or line breaks are quoted (RFC 4180)', () => {
    expect(csvCell('a,b')).toBe('"a,b"'); expect(csvCell('say "hi"')).toBe('"say ""hi"""'); expect(csvCell('x\ny')).toBe('"x\ny"');
    expect(csvCell(null)).toBe(''); expect(csvCell(3.5)).toBe('3.5'); expect(csvCell(true)).toBe('true');
  });
  it('a session@0.1 file converts with the missing build and configuration as unknown, not guessed', () => {
    const old = JSON.parse(JSON.stringify(s)) as ExportedSession;
    (old as unknown as { schema: string }).schema = 'airport-hri-lab/session@0.1';
    const meta = old.meta as unknown as Record<string, unknown>; delete meta['build']; delete meta['config'];
    const ids = sessionIds(old);
    expect(ids).toMatchObject({ schema: 'airport-hri-lab/session@0.1', build_commit: UNKNOWN, build_built_at_utc: UNKNOWN, build_tree_clean: UNKNOWN, config_effective_hash: UNKNOWN, scenario_hash: UNKNOWN, params_hash: UNKNOWN, checkin_id: UNKNOWN, checkin_hash: UNKNOWN });
    expect(ids.floorplan_hash).toBe(plan.floorplanHash); // still known in 0.1 (meta.floorplanHash)
    const rows = parse(eventsCsv(old));
    expect(rows.every((r) => r['build_commit'] === UNKNOWN && r['config_effective_hash'] === UNKNOWN)).toBe(true);
    expect(parse(attemptsCsv(old)).map((r) => r['outcome'])).toEqual(['success_independent', 'open']);
  });
  it('A/B in 0.2: no check-in is written as empty, distinguishable from unknown', () => {
    const ids = sessionIds(s);
    expect(ids.checkin_id).toBe(''); expect(ids.checkin_hash).toBe('');
  });
});
