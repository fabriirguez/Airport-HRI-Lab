// D.2 · Drives the REAL MissionSim (src/sim, unchanged) with seeded random sequences of the public actions a session can
// perform — participant panel actions, moderator and C09 operator commands through the real apps/shared/session.ts
// handlers, passenger placements and fixed 50 ms steps — and records every transition that actually happens. Two modes:
//   'ui'  — the participant acts ONLY through the buttons the passenger panel shows for the current snapshot
//           (kioskModel + runKioskAction, exactly what PassengerApp renders and runs): the transitions of the application;
//   'api' — the five panel methods are called directly in any state: the transitions the MissionSim API accepts.
// Recorded:
//   robot FSM      from `robot.state_changed` {from, to} (+ the reset, which changes the state without an event);
//   panel screen   from `robot.screen_changed` {screen} (+ the reset back to `welcome`, also without an event);
//   attempt        from `participant.task_accepted`, `system.attempt_closed` {outcome} and `moderator.attempt_reset`.
// Each edge keeps, PER PUBLIC METHOD that produced it (the action: a panel button, a moderator or operator command, or
// `step` for the transitions the engine makes by itself), the events emitted by the SAME code path in the same instant
// (D6: the innermost MissionSim function on the call stack when the event was pushed, e.g. updateFollowing for
// robot.follow_lost; until D5 every event of the whole action batch was attributed, up to 900 steps), and the qualifiers
// of the transition (kind of the C09 response, outcome of the attempt). `acceptTask` is an observed action like the others
// (until D5 the not_started → open edge was added unconditionally). The architecture verifier compares these observed
// edges with the state diagrams: a diagram edge never observed, an observed edge missing from the diagram, or a label
// naming a method, event or qualifier that did not produce that edge, is a failure.
// Usage (report only): node --no-warnings tools/docs/diagrams/explore-mission.ts [--api]
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { abs } from '../lib/env.ts';
import { MissionSim, DEFAULT_MISSION_PARAMS, type MissionParams } from '../../../src/sim/mission/mission.ts';
import { WIZARD_CHANNEL, type RequestCategory } from '../../../src/sim/wizard/script.ts';
import { isFree, toCell } from '../../../src/sim/nav/grid.ts';
import { applyCommand, applyWizardCommand } from '../../../src/apps/shared/session.ts';
import type { ModeratorCmd, WizardOp } from '../../../src/apps/shared/channel.ts';
import { kioskModel, runKioskAction } from '../../../src/apps/shared/kioskModel.ts';
import type { Vec2 } from '../../../src/sim/world/geometry.ts';
import { loadCheckin, loadPlan, loadScenarios, loadWizardScript } from '../lib/sources.ts';

/** what one public method produced on one edge: same-path events, qualifiers (C09 response kind, attempt outcome), configs */
export interface MethodObs { events: string[]; qualifiers: string[]; configs: string[]; count: number }
export interface ObservedEdge { from: string; to: string; methods: string[]; byMethod: Record<string, MethodObs>; outcomes?: string[]; configs: string[]; count: number }
export interface ExploreConfig { id: string; scenario: 'ab' | 'facturacion'; following: 'fixed' | 'adaptive'; collisions: 'off' | 'on'; wizard?: boolean }
export type ExploreMode = 'ui' | 'api';
export interface Exploration {
  mode: ExploreMode; seed: number; episodes: number; actionsPerEpisode: number; configs: ExploreConfig[]; actions: number;
  robot: ObservedEdge[]; kiosk: ObservedEdge[]; attempt: ObservedEdge[];
  eventTypes: string[]; actionsUsed: Record<string, number>;
}

export const CONFIGS: ExploreConfig[] = [
  { id: 'ab · guiado fijo · colisiones off', scenario: 'ab', following: 'fixed', collisions: 'off' },
  { id: 'ab · adaptativo · colisiones off', scenario: 'ab', following: 'adaptive', collisions: 'off' },
  { id: 'ab · guiado fijo · colisiones on', scenario: 'ab', following: 'fixed', collisions: 'on' },
  { id: 'ab · adaptativo · colisiones on', scenario: 'ab', following: 'adaptive', collisions: 'on' },
  { id: 'facturación · adaptativo · colisiones on', scenario: 'facturacion', following: 'adaptive', collisions: 'on' },
  { id: 'ab · C09 Mago de Oz', scenario: 'ab', following: 'fixed', collisions: 'off', wizard: true },
];

function mulberry32(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function exploreMission(mode: ExploreMode = 'ui', seed = 20261212, episodes = 150, actionsPerEpisode = 45): Exploration {
  const plan = loadPlan(), scenarios = loadScenarios(), checkin = loadCheckin(plan), script = loadWizardScript();
  const rnd = mulberry32(seed), pick = <T>(xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)]!;
  const robot = new Map<string, ObservedEdge>(), kiosk = new Map<string, ObservedEdge>(), attempt = new Map<string, ObservedEdge>();
  const eventTypes = new Set<string>(), actionsUsed: Record<string, number> = {};
  let actions = 0, wall = 0, real = 0;
  const add = (m: Map<string, ObservedEdge>, from: string, to: string, method: string, events: string[], config: string, qualifiers: string[] = [], outcome?: string) => {
    const k = `${from}->${to}`, e = m.get(k) ?? { from, to, methods: [], byMethod: {}, configs: [], count: 0 };
    if (!e.methods.includes(method)) e.methods.push(method);
    const o = (e.byMethod[method] ??= { events: [], qualifiers: [], configs: [], count: 0 });
    for (const t of events) if (!o.events.includes(t)) o.events.push(t);
    for (const q of qualifiers) if (!o.qualifiers.includes(q)) o.qualifiers.push(q);
    if (!o.configs.includes(config)) o.configs.push(config);
    if (!e.configs.includes(config)) e.configs.push(config);
    if (outcome) { e.outcomes ??= []; if (!e.outcomes.includes(outcome)) e.outcomes.push(outcome); }
    o.count++; e.count++; m.set(k, e);
  };
  // D6 · code path of each event: the innermost function of mission.ts / session.ts on the stack when it was pushed, other
  // than the shared helpers that only log (setRobotState, setKiosk, endBlock, close)
  const HELPERS = new Set(['push', 'setRobotState', 'setKiosk', 'endBlock', 'close']);
  Error.stackTraceLimit = 40;
  const originOf = (stack: string): string => {
    for (const line of stack.split('\n').slice(1)) {
      const f = /at (?:\w+\.)?(\w+) \(.*\/src\/(?:sim\/mission\/mission|apps\/shared\/session)\.ts:/.exec(line);
      if (f && !HELPERS.has(f[1]!)) return f[1]!;
    }
    return 'desconocido';
  };

  for (const cfg of CONFIGS) {
    const scenario = scenarios[cfg.scenario];
    const base: MissionParams = { ...DEFAULT_MISSION_PARAMS, following: { ...DEFAULT_MISSION_PARAMS.following, mode: cfg.following }, collisions: { ...DEFAULT_MISSION_PARAMS.collisions, mode: cfg.collisions } };
    const params: MissionParams = cfg.wizard ? { ...base, control: { mode: 'wizard', channel: WIZARD_CHANNEL, scriptId: script.id } } : base;
    const sim = new MissionSim(plan, scenario, { sessionId: 'S-EXPLORE', automatedTest: true }, params,
      { wall: () => new Date(Date.UTC(2026, 11, 12) + wall).toISOString(), real: () => real }, checkin, cfg.wizard ? script : undefined);
    const taskId = cfg.wizard ? script.taskId : scenario.tasks[0]!.id;
    let cmdSeq = 0, lastCmd = '';
    const free = (p: Vec2) => { const c = toCell(sim.passengerGrid, p); return isFree(sim.passengerGrid, c.c, c.r); };
    const place = (dMin: number, dMax: number, ahead = false): boolean => {
      const r = sim.robot.position, h = sim.robot.heading;
      for (let i = 0; i < 24; i++) {
        const d = dMin + rnd() * (dMax - dMin), a = ahead ? h + (rnd() - 0.5) * 0.4 : rnd() * Math.PI * 2;
        const p = { x: r.x + d * Math.cos(a), y: r.y + d * Math.sin(a) };
        if (free(p)) { sim.passenger.position = p; return true; }
      }
      return false;
    };
    const step = (n: number, follow: boolean) => {
      for (let i = 0; i < n; i++) {
        if (follow) { const r = sim.robot.position, h = sim.robot.heading, p = { x: r.x - 1.5 * Math.cos(h), y: r.y - 1.5 * Math.sin(h) }; if (free(p)) sim.passenger.position = p; }
        sim.step(0.05); wall += 50; real += 50;
      }
    };
    const moderator = (cmd: ModeratorCmd) => { const a = sim.attempt().attempt; applyCommand(sim, { kind: 'command', commandId: `c${++cmdSeq}`, sessionId: sim.meta.sessionId, attempt: rnd() < 0.9 ? a : a - 1, cmd }); };
    const wizard = (op: WizardOp, extra: { text?: string; category?: string; responseId?: string } = {}) => {
      const w = sim.snapshot().wizard!, id = rnd() < 0.05 && lastCmd ? lastCmd : `w${++cmdSeq}`; lastCmd = id;
      applyWizardCommand(sim, { kind: 'wizard', commandId: id, sessionId: sim.meta.sessionId, attempt: sim.attempt().attempt, turn: rnd() < 0.92 ? w.turn : w.turn - 1, op, ...extra });
    };
    // action name → [MissionSim method that it calls, applicability weight, run]
    type Act = [string, string, () => number, () => void];
    let lastPanel = '';
    const panelActs: Act[] = mode === 'ui' ? [
      // what the participant can press now: the buttons of the panel model for this snapshot (none when out of range)
      ['panel', '', () => (kioskModel(sim.snapshot()).buttons.length ? 12 : 0), () => {
        const s = sim.snapshot(), bs = kioskModel(s).buttons, target = bs.find((b) => b.arg === s.attempt.targetCounterId);
        const b = target && rnd() < 0.5 ? target : pick(bs); lastPanel = b.action; runKioskAction(sim, b);
      }],
    ] : [
      ['openDestinations', 'openDestinations', () => 3, () => sim.openDestinations()],
      ['selectDestination', 'selectDestination', () => (sim.snapshot().kiosk === 'choose' ? 6 : 0), () => { const s = sim.snapshot(); sim.selectDestination(rnd() < 0.6 && s.attempt.targetCounterId ? s.attempt.targetCounterId : pick(s.destinations).counterId); }],
      ['requestGuide', 'requestGuide', () => (sim.snapshot().kiosk === 'confirm' ? 6 : 1), () => sim.requestGuide()],
      ['stopRobot', 'stopRobot', () => 2, () => sim.stopRobot()],
      ['resumeRobot', 'resumeRobot', () => 2, () => sim.resumeRobot()],
    ];
    const acts: Act[] = [
      ...panelActs,
      ['moderator:help', 'markHelp', () => 0.5, () => moderator('help')],
      ['moderator:abandon', 'abandon', () => 0.3, () => moderator('abandon')],
      ['moderator:reset', 'resetAttempt', () => 0.3, () => moderator('reset')],
      ['passenger:near', '', () => 3, () => place(1.2, 2.5)],
      ['passenger:mid', '', () => 1, () => place(3.2, 3.9)],
      ['passenger:far', '', () => 1.5, () => place(7, 9)],
      ['passenger:front', '', () => (cfg.collisions === 'on' ? 2 : 0), () => place(0.55, 0.85, true)],
      ['passenger:zone', '', () => 1.5, () => { const s = sim.snapshot(), d = rnd() < 0.6 ? s.destinations.find((x) => x.counterId === s.attempt.targetCounterId) ?? pick(s.destinations) : pick(s.destinations); const z = d.waitZone.shape; if (z.kind === 'circle') sim.passenger.position = { x: z.cx, y: z.cy }; }],
      ['step:1', 'step', () => 1, () => step(1, false)],
      ['step:40', 'step', () => 3, () => step(40, false)],
      ['step:120', 'step', () => 2, () => step(120, false)],
      ['follow:300', 'step', () => 3, () => step(300, true)],
      ['follow:900', 'step', () => 2, () => step(900, true)],
      ['logCamera', 'logCamera', () => 0.2, () => sim.logCamera(rnd() < 0.5 ? 'observeRobot' : 'firstPerson')],
      ['noteBoard', 'noteBoard', () => (scenario.checkinId ? 0.2 : 0), () => sim.noteBoard(rnd() < 0.5)],
      ['setSingleKeyShortcuts', 'setSingleKeyShortcuts', () => 0.2, () => sim.setSingleKeyShortcuts(rnd() < 0.5)],
      ['noteVisibility', 'noteVisibility', () => 0.1, () => sim.noteVisibility(rnd() < 0.5)],
      ['noteTimeGap', 'noteTimeGap', () => 0.1, () => sim.noteTimeGap(2000, 2000, false)],
    ];
    if (cfg.wizard) {
      const cats = script.categories.map((c) => c.id) as RequestCategory[];
      acts.push(
        ['wizard:turn_start', 'wizardTurnStart', () => 3, () => wizard('turn_start')],
        ['wizard:turn_end', 'wizardTurnEnd', () => 3, () => wizard('turn_end')],
        ['wizard:transcribe', 'wizardTranscribe', () => 2, () => wizard('transcribe', { text: rnd() < 0.9 ? 'petición oral' : ' ' })],
        ['wizard:classify', 'wizardClassify', () => 3, () => wizard('classify', { category: pick(cats) })],
        ['wizard:respond', 'wizardRespond', () => 4, () => { const w = sim.snapshot().wizard!; wizard('respond', { responseId: rnd() < 0.7 && w.expectedResponseId ? w.expectedResponseId : pick(script.responses).id }); }],
        // the passenger view confirms a response once the panel shows its screen (PassengerApp, double rAF); 'api' also
        // sends confirmations that do not match, to exercise the refusals
        ['wizard:confirm', 'confirmResponsePresented', () => (sim.snapshot().wizard?.awaitingPresentation ? 5 : mode === 'api' ? 0.3 : 0), () => {
          const s = sim.snapshot(), aw = s.wizard?.awaitingPresentation;
          if (aw && (mode === 'api' ? rnd() < 0.9 : kioskModel(s).view === aw.screen)) sim.confirmResponsePresented(aw.attempt, aw.turn, aw.responseId, mode === 'ui' ? 'passenger_panel' : 'test');
          else if (mode === 'api') sim.confirmResponsePresented(sim.attempt().attempt, 99, 'nothing', 'test');
        }],
        // one complete operator turn (start, end, transcription, classification, response): the screen changes in the response
        ['wizard:turn', 'wizardRespond', () => 6, () => {
          wizard('turn_start'); wizard('turn_end'); wizard('transcribe', { text: 'petición oral' }); wizard('classify', { category: pick(cats) });
          const w = sim.snapshot().wizard!; wizard('respond', { responseId: rnd() < 0.7 && w.expectedResponseId ? w.expectedResponseId : pick(script.responses).id });
        }],
        ['wizard:note', 'wizardNote', () => 0.5, () => wizard('note', { text: 'nota' })],
        ['wizard:debrief', 'wizardDebrief', () => 0.5, () => wizard('debrief')],
      );
    }
    // the task card: «Empezar» exists only while the attempt has not started ('ui'); the API accepts the call at any time
    acts.push(['taskCard:Empezar', 'acceptTask', () => (sim.attempt().status === 'not_started' ? 20 : mode === 'api' ? 0.5 : 0), () => sim.acceptTask(taskId)]);
    const origin = new Map<number, string>();
    sim.log.subscribe((e) => origin.set(e.seq, originOf(new Error().stack ?? '')));
    const doAct = ([name, method, , run]: Act) => {
      const before = sim.snapshot(), n0 = sim.events().length;
      run(); actions++; actionsUsed[name] = (actionsUsed[name] ?? 0) + 1;
      const batch = sim.events().slice(n0);
      for (const e of batch) eventTypes.add(e.type);
      let screen: string = before.kiosk, status: string = before.attempt.status;
      const m = name === 'panel' ? lastPanel : method || 'step';
      // events of the same code path and instant as the transition event (the transition event itself excluded)
      const same = (t: { seq: number; t_elapsed: number }) => batch.filter((x) => x.seq !== t.seq && x.t_elapsed === t.t_elapsed && origin.get(x.seq) === origin.get(t.seq));
      const kindOf = (t: { seq: number; t_elapsed: number }) => same(t).filter((x) => x.type === 'operator.response_selected').map((x) => String(x.data['kind']));
      for (const e of batch) {
        if (e.type === 'robot.state_changed') add(robot, String(e.data['from']), String(e.data['to']), m, same(e).map((x) => x.type), cfg.id, kindOf(e));
        if (e.type === 'robot.screen_changed') { add(kiosk, screen, String(e.data['screen']), m, same(e).map((x) => x.type), cfg.id, kindOf(e)); screen = String(e.data['screen']); }
        if (e.type === 'participant.task_accepted') { add(attempt, status, 'open', m, [e.type, ...same(e).map((x) => x.type)], cfg.id); status = 'open'; }
        if (e.type === 'system.attempt_closed') { const out = String(e.data['outcome']); add(attempt, status, 'closed', m, [e.type, ...same(e).map((x) => x.type)], cfg.id, [out], out); status = 'closed'; }
        if (e.type === 'moderator.attempt_reset') { add(attempt, status, 'not_started', m, [e.type, ...same(e).map((x) => x.type)], cfg.id); status = 'not_started'; }
      }
      const reset = batch.find((e) => e.type === 'moderator.attempt_reset');
      if (reset) {
        // the reset puts the robot in `idle` and the panel on `welcome` by assignment: no state_changed / screen_changed
        if (before.robot.state !== 'idle') add(robot, before.robot.state, 'idle', m, ['moderator.attempt_reset'], cfg.id);
        if (screen !== 'welcome') add(kiosk, screen, 'welcome', m, ['moderator.attempt_reset'], cfg.id);
      }
    };
    const pickAct = () => { const weights = acts.map((a) => a[2]()), total = weights.reduce((s, w) => s + w, 0); let r = rnd() * total, i = 0; while (r >= weights[i]!) { r -= weights[i]!; i++; } return acts[i]!; };
    for (let ep = 0; ep < (cfg.wizard ? episodes * 3 : episodes); ep++) {
      if (ep > 0) doAct(['moderator:reset', 'resetAttempt', () => 1, () => moderator('reset')]);
      place(1.2, 2.5);
      doAct(acts.find((a) => a[0] === 'taskCard:Empezar')!);
      for (let k = 0; k < actionsPerEpisode; k++) doAct(pickAct());
    }
  }
  const sortObs = (o: MethodObs): MethodObs => ({ events: [...o.events].sort(), qualifiers: [...o.qualifiers].sort(), configs: [...o.configs].sort(), count: o.count });
  const sorted = (m: Map<string, ObservedEdge>) => [...m.values()].map((e) => ({ ...e, methods: e.methods.sort(), byMethod: Object.fromEntries(Object.keys(e.byMethod).sort().map((k) => [k, sortObs(e.byMethod[k]!)])), configs: e.configs.sort(), ...(e.outcomes ? { outcomes: e.outcomes.sort() } : {}) })).sort((a, b) => `${a.from}->${a.to}`.localeCompare(`${b.from}->${b.to}`));
  return { mode, seed, episodes, actionsPerEpisode, configs: CONFIGS, actions, robot: sorted(robot), kiosk: sorted(kiosk), attempt: sorted(attempt), eventTypes: [...eventTypes].sort(), actionsUsed };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const t0 = performance.now(), x = exploreMission(process.argv.includes('--api') ? 'api' : 'ui');
  console.log(`modo ${x.mode}`);
  const show = (title: string, es: ObservedEdge[]) => { console.log(`\n${title} (${es.length})`); for (const e of es) { console.log(`  ${e.from} → ${e.to}  ×${e.count}`); for (const [m, o] of Object.entries(e.byMethod)) console.log(`      ${m}${o.qualifiers.length ? ` {${o.qualifiers.join(', ')}}` : ''} ×${o.count}  ev=${o.events.filter((t) => t !== 'robot.screen_changed' && t !== 'robot.state_changed').join(',') || '—'}  [${o.configs.length} conf.]`); } };
  show('Robot', x.robot); show('Panel', x.kiosk); show('Intento', x.attempt);
  const all = (readFileSync(abs('src/sim/mission/mission.ts'), 'utf8') + readFileSync(abs('src/apps/shared/session.ts'), 'utf8')).match(/'(participant|robot|moderator|operator|system)\.[a-z_]+'/g) ?? [];
  console.log('tipos de evento no observados:', [...new Set(all.map((t) => t.slice(1, -1)))].filter((t) => !x.eventTypes.includes(t)).join(', ') || '—');
  console.log(`\n${x.actions} acciones · ${x.eventTypes.length} tipos de evento observados · ${((performance.now() - t0) / 1000).toFixed(1)} s`);
}
