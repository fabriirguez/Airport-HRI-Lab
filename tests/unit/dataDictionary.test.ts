// Block 6: every exported JSON field, every CSV column and every event type (with its data fields) is documented in
// docs/DATA_DICTIONARY.md. The session used to collect fields exercises every event type the simulator can emit.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { floorPlanSchema } from '../../src/sim/world/floorplan.ts';
import { scenarioSchema } from '../../src/sim/world/scenario.ts';
import { checkinConfigSchema, resolveCheckin } from '../../src/sim/world/checkin.ts';
import { MissionSim, DEFAULT_MISSION_PARAMS, type ExportedSession } from '../../src/sim/mission/mission.ts';
import { EVENT_COLUMNS, POSE_COLUMNS, ATTEMPT_COLUMNS, TURN_COLUMNS, eventsCsv, posesCsv, attemptsCsv, turnsCsv } from '../../src/sim/export/csv.ts';
import { wizardScriptSchema } from '../../src/sim/wizard/script.ts';
import { WIZARD_CHANNEL } from '../../src/sim/wizard/script.ts';
import type { GraphicsIdentity } from '../../src/sim/mission/graphics.ts';

const DICT = readFileSync('docs/DATA_DICTIONARY.md', 'utf8');
/** identifiers in backticks in the FIRST cell of table rows */
const documented = new Set([...DICT.matchAll(/^\|\s*`([^`]+)`/gm)].map((m) => m[1]!));
/** event type → data fields listed in the second cell of its row in §1.9 */
const eventData = new Map([...DICT.matchAll(/^\|\s*`((?:participant|robot|moderator|operator|system)\.[a-z_]+)`\s*\|([^|]*)\|/gm)].map((m) => [m[1]!, new Set([...m[2]!.matchAll(/`([A-Za-z_][A-Za-z0-9_]*)`/g)].map((x) => x[1]!))]));

const plan = floorPlanSchema.parse(JSON.parse(readFileSync('src/data/floorplans/t4-p2-checkin.json', 'utf8')));
const ab = scenarioSchema.parse(JSON.parse(readFileSync('src/data/scenarios/t4-p2-checkin.scenario.json', 'utf8')));
const fact = scenarioSchema.parse(JSON.parse(readFileSync('src/data/scenarios/t4-p2-facturacion.scenario.json', 'utf8')));
const checkin = resolveCheckin(plan, checkinConfigSchema.parse(JSON.parse(readFileSync('src/data/checkin/t4-p2.checkin.json', 'utf8'))));
const run = (sim: MissionSim, s: number) => { for (let i = 0; i < Math.round(s / 0.05); i++) sim.step(0.05); };
const script = wizardScriptSchema.parse(JSON.parse(readFileSync('src/data/wizard/c09.script.json', 'utf8')));
/** block 9: a C09 session through the four branches, a script deviation, a rejected command, a note and the debrief. */
function wizardSession(): ExportedSession {
  const sim = new MissionSim(plan, ab, { sessionId: 'S-DICT-C09', condition: 'wizard-oral-request-written-response', automatedTest: true }, { ...DEFAULT_MISSION_PARAMS, control: { mode: 'wizard', channel: WIZARD_CHANNEL, scriptId: script.id } }, { wall: () => 'x', real: () => 0 }, undefined, script);
  sim.acceptTask('T-A');
  const turn = (cat: 'clear_A' | 'clear_B' | 'ambiguous' | 'out_of_catalogue' | 'off_task', response?: string) => {
    const t = sim.wizardTurnStart(); if (!t.ok) throw new Error(t.reason);
    run(sim, 1); sim.wizardTurnEnd(t.turn); sim.wizardTranscribe(t.turn, `petición ${cat}`); sim.wizardClassify(t.turn, cat);
    sim.wizardRespond(t.turn, response ?? sim.snapshot().wizard!.expectedResponseId!); run(sim, 0.5);
  };
  turn('out_of_catalogue'); turn('off_task'); turn('ambiguous'); turn('ambiguous', 'offer_screen_choice'); // a deviation from the script
  sim.noteOperatorRejection('respond', 'duplicate', { commandId: 'c-1' }); sim.wizardNote(sim.snapshot().wizard!.turn, 'nota del operador');
  // presentation confirmed by the UI (here: the test), a duplicate confirmation, a response left unconfirmed
  const aw = sim.snapshot().wizard!.awaitingPresentation!; sim.confirmResponsePresented(aw.attempt, aw.turn, aw.responseId, 'test'); sim.confirmResponsePresented(aw.attempt, aw.turn, aw.responseId, 'test');
  turn('clear_B'); sim.openDestinations(); turn('clear_A', 'route_CK-B'); sim.requestGuide(); // error after an operator deviation
  sim.resetAttempt(); sim.acceptTask('T-A'); turn('clear_A');
  sim.requestGuide(); for (let i = 0; i < 90 && sim.snapshot().robot.state !== 'arrived'; i++) run(sim, 1);
  const za = plan.waitZones.find((w) => w.counterId === 'CK-A')!.shape; if (za.kind !== 'circle') throw new Error();
  sim.passenger.position = { x: za.cx, y: za.cy }; run(sim, 3.5); sim.wizardDebrief();
  return sim.exportSession();
}

/** A session that emits every event type of the simulator. */
function richSession(): ExportedSession {
  const sim = new MissionSim(plan, ab, { sessionId: 'S-DICT' }, DEFAULT_MISSION_PARAMS, { wall: () => '2026-12-08T00:00:00.000Z', real: () => 0 });
  sim.acceptTask('T-A'); sim.logCamera('observeRobot'); sim.logCamera('firstPerson'); sim.noteBoard(true); sim.noteBoard(false);
  sim.setSingleKeyShortcuts(false); sim.setSingleKeyShortcuts(true); // block 8
  sim.noteVisibility(true); sim.noteVisibility(false); sim.noteTimeGap(2000, 2000, false);
  // Enhanced P-4: graphics identity, a refused change of profile, a fallback
  const gfx: GraphicsIdentity = { selected: 'balanced', effective: 'balanced', profileVersion: 'v', source: 'url', status: 'development', devMode: 'pilot', render: { dpr: 1.5, bufferWidth: 3, bufferHeight: 2, viewportCss: [2, 1], fov: 70 }, assets: { kitVersion: 'k', manifestSha256: 'm', files: [{ path: 'models/a.glb', sha256: 'a' }] }, fallbacks: [] };
  sim.noteGraphics({ ...gfx, fallbacks: [] }); sim.noteGraphics({ ...gfx, selected: 'cinematic', fallbacks: [] }); sim.noteGraphics({ ...gfx, effective: 'legacy', assets: null, fallbacks: [] }, 'webgl_context_lost');
  sim.openDestinations(); sim.selectDestination('CK-B'); sim.requestGuide();       // error: wrong destination requested
  run(sim, 2); sim.stopRobot(); sim.resumeRobot(); sim.markHelp('test');
  sim.openDestinations(); sim.stopRobot(); sim.resumeRobot();
  // walk the passenger into zone A unguided for 3 s, then into zone B for 3 s (wrong counter reached)
  const za = plan.waitZones.find((w) => w.counterId === 'CK-A')!.shape, zb = plan.waitZones.find((w) => w.counterId === 'CK-B')!.shape;
  if (za.kind !== 'circle' || zb.kind !== 'circle') throw new Error();
  sim.passenger.position = { x: za.cx, y: za.cy }; run(sim, 3.5);
  sim.passenger.position = { x: zb.cx, y: zb.cy }; run(sim, 3.5);
  for (let i = 0; i < 90 && sim.snapshot().robot.state !== 'arrived'; i++) run(sim, 1);
  sim.abandon('test'); sim.resetAttempt();
  sim.acceptTask('T-A'); sim.openDestinations(); sim.selectDestination('CK-A'); sim.requestGuide();
  sim.passenger.position = { x: za.cx, y: za.cy }; run(sim, 3.5);                // closes with success
  // a destination the robot cannot reach → robot.no_route (test-only copy of the plan: the robot stop of A inside island I2)
  const unreachable = { ...plan, waitZones: plan.waitZones.map((w) => (w.counterId === 'CK-A' ? { ...w, robotStop: { x: 54, y: 29 } } : w)) };
  const blocked = new MissionSim(unreachable, ab, { sessionId: 'S-DICT2' }, DEFAULT_MISSION_PARAMS, { wall: () => 'x', real: () => 0 });
  blocked.acceptTask('T-A'); blocked.openDestinations(); blocked.selectDestination('CK-A');
  expect(blocked.requestGuide()).toBe(false);
  // block 7: adaptive following and collisions on → follow_lost / follow_recovered / follow_resumed / blocked / unblocked
  const b7 = new MissionSim(plan, ab, { sessionId: 'S-DICT4' }, { ...DEFAULT_MISSION_PARAMS, following: { ...DEFAULT_MISSION_PARAMS.following, mode: 'adaptive' }, collisions: { ...DEFAULT_MISSION_PARAMS.collisions, mode: 'on' } }, { wall: () => 'x', real: () => 0 });
  b7.acceptTask('T-A'); b7.openDestinations(); b7.selectDestination('CK-A'); b7.requestGuide();
  for (let i = 0; i < 2000 && b7.snapshot().robot.state !== 'waiting_passenger'; i++) b7.step(0.05);
  const behind = (k: number) => { const h = b7.robot.heading; b7.passenger.position = { x: b7.robot.position.x - Math.cos(h) * k, y: b7.robot.position.y - Math.sin(h) * k }; };
  behind(2); run(b7, 1.2); behind(3.5); run(b7, 0.1); behind(2); run(b7, 1.2); b7.resumeRobot(); run(b7, 1); // includes a revoked recovery
  const h = b7.robot.heading; b7.passenger.position = { x: b7.robot.position.x + Math.cos(h) * 1.2, y: b7.robot.position.y + Math.sin(h) * 1.2 };
  for (let i = 0; i < 200 && b7.snapshot().robot.state !== 'blocked'; i++) b7.step(0.05);
  b7.stopRobot();
  const extra = b7.exportSession().events.filter((e) => /^robot\.(follow_|blocked|unblocked)/.test(e.type));
  const s = sim.exportSession();
  const c09 = wizardSession().events.filter((e) => /^(operator\.|robot\.response_presented|robot\.presentation_|system\.request_target_discrepancy)/.test(e.type));
  return { ...s, events: [...s.events, ...blocked.exportSession().events.filter((e) => e.type === 'robot.no_route'), ...extra, ...c09] };
}
/** Leaf fields of the exported JSON (the dictionary documents leaves; `events[].data` is described per event type). */
function paths(v: unknown, prefix: string, out: Set<string>) {
  if (Array.isArray(v)) { for (const x of v) paths(x, `${prefix}[]`, out); return; }
  if (v && typeof v === 'object' && !(prefix === 'events[].data')) { for (const [k, x] of Object.entries(v)) paths(x, prefix ? `${prefix}.${k}` : k, out); return; }
  out.add(prefix);
}

describe('data dictionary coverage (block 6)', () => {
  const s = richSession();
  it('the rich session emits every event type that appears in the simulator source', () => {
    const src = readdirSync('src/sim', { recursive: true }).filter((f) => String(f).endsWith('.ts')).map((f) => readFileSync(join('src/sim', String(f)), 'utf8')).join('\n');
    const inSource = new Set([...src.matchAll(/'((?:participant|robot|moderator|operator|system)\.[a-z_]+)'/g)].map((m) => m[1]!));
    const emitted = new Set(s.events.map((e) => e.type));
    expect([...inSource].filter((t) => !emitted.has(t)).sort()).toEqual([]);
  });
  it('every JSON field of the exported session is documented', () => {
    const p = new Set<string>(); paths(s, '', p);
    expect([...p].filter((x) => !documented.has(x)).sort()).toEqual([]);
  });
  it('every event type and every key of its data are documented', () => {
    const missingTypes = new Set<string>(), missingKeys = new Set<string>();
    for (const e of s.events) {
      const keys = eventData.get(e.type);
      if (!keys) { missingTypes.add(e.type); continue; }
      if (e.type === 'system.session_created') continue; // its data is a copy of meta (documented in §1.2–§1.3)
      for (const k of Object.keys(e.data)) if (!keys.has(k)) missingKeys.add(`${e.type}.${k}`);
    }
    expect([...missingTypes].sort()).toEqual([]);
    expect([...missingKeys].sort()).toEqual([]);
  });
  it('every CSV column of the three tables is documented, and the files carry exactly those columns', () => {
    for (const cols of [EVENT_COLUMNS, POSE_COLUMNS, ATTEMPT_COLUMNS, TURN_COLUMNS]) expect(cols.filter((c) => !documented.has(c))).toEqual([]);
    expect(turnsCsv(wizardSession()).split('\r\n')[0]).toBe(TURN_COLUMNS.join(','));
    expect(eventsCsv(s).split('\r\n')[0]).toBe(EVENT_COLUMNS.join(','));
    expect(posesCsv(s).split('\r\n')[0]).toBe(POSE_COLUMNS.join(','));
    expect(attemptsCsv(s).split('\r\n')[0]).toBe(ATTEMPT_COLUMNS.join(','));
  });
  it('a C09 «Mago de Oz» session adds no undocumented field, event or data key (block 9)', () => {
    const w = wizardSession();
    const p = new Set<string>(); paths(w, '', p);
    expect([...p].filter((x) => !documented.has(x)).sort()).toEqual([]);
    const missing = new Set<string>();
    for (const e of w.events) { const keys = eventData.get(e.type); if (!keys) { missing.add(e.type); continue; } if (e.type === 'system.session_created') continue; for (const k of Object.keys(e.data)) if (!keys.has(k)) missing.add(`${e.type}.${k}`); }
    expect([...missing].sort()).toEqual([]);
  });
  it('the check-in scenario adds no undocumented field', () => {
    const sim = new MissionSim(plan, fact, { sessionId: 'S-DICT3' }, DEFAULT_MISSION_PARAMS, { wall: () => 'x', real: () => 0 }, checkin);
    sim.acceptTask('T-ZM2041'); sim.openDestinations(); sim.selectDestination('ZM2041'); sim.requestGuide(); run(sim, 1);
    const p = new Set<string>(); paths(sim.exportSession(), '', p);
    expect([...p].filter((x) => !documented.has(x)).sort()).toEqual([]);
  });
});
