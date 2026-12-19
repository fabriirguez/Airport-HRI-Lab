// Passenger view: first-person 3D, robot screen (kiosk) and task card. No telemetry or moderator hints are shown here.
import { useEffect, useLayoutEffect, useMemo, useRef, useCallback, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { PLAN, CHECKIN, C09_SCRIPT, scenarioByKey } from '../../data/mission.ts';
import { rangeLabel, type Flight } from '../../sim/world/checkin.ts';
import type { Scenario } from '../../sim/world/scenario.ts';
import { MissionSim, DEFAULT_MISSION_PARAMS, wizardConfigProblem, type SessionType, type MissionParams } from '../../sim/mission/mission.ts';
import { WIZARD_CHANNEL } from '../../sim/wizard/script.ts';
import { NO_INPUT } from '../../sim/passenger/passengerController.ts';
import { Terminal } from '../../scene/Terminal.tsx';
import { RobotActor, PassengerAvatar } from '../../scene/Actors.tsx';
import { RenderInfoProbe } from '../../scene/RenderInfoProbe.tsx'; import { FrameProbe, frameProbeRequested } from '../../scene/enhanced/FrameProbe.tsx'; import { ENHANCED_PILOT, ENHANCED_DPR, ENHANCED_SHADOWS, EnhancedPilotScene } from '../shared/enhancedPilot.tsx'; import { GraphicsSessionBridge } from '../shared/graphicsSession.tsx'; // Enhanced G.1/G.2 (pilot section only with ?enhanced=pilot): complete-frame probe only with ?probe=frame (same line: the line anchors cited by docs/ARCHITECTURE.md stay valid)
import { StaticBatch } from '../../scene/StaticBatch.tsx';
import { useMissionUi } from '../../state/missionStore.ts';
import { openChannel, PASSENGER_LOCK, type ChannelMsg } from '../shared/channel.ts';
import { applyCommand, applyWizardCommand } from '../shared/session.ts';
import { BUSY_NOTICE } from '../shared/kioskCopy.ts';
import { kioskModel, kioskFocusKey, kioskAnnouncement, runKioskAction, type KioskButton, type KioskLine } from '../shared/kioskModel.ts';
import { robotLookFor, IDLE_LOOK } from '../shared/robotLook.ts';
import type { SimEvent } from '../../sim/events/eventLog.ts';

const DT = 0.05; // fixed simulation step (s)
/** single-key shortcuts that the participant can switch off (block 8, WCAG 2.1.4); arrows, Shift+arrows, Tab, Enter, Space and Esc stay */
const LETTER_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyF', 'KeyV']);

function readUrl() {
  const q = new URLSearchParams(location.search);
  const speed = Math.min(16, Math.max(1, Math.round(Number(q.get('speed') ?? '1')) || 1));
  const type = (['demo', 'pilot', 'study'].includes(q.get('type') ?? '') ? q.get('type') : 'demo') as SessionType;
  const { key: scenarioKey, scenario } = scenarioByKey(q.get('scenario')); // default: the defense A/B mission (D-028)
  const wanted = q.get('task');
  const taskId = wanted && scenario.tasks.some((t) => t.id === wanted) ? wanted : scenario.tasks[0]!.id;
  // block 7 (D-031): two independent conditions; defaults keep the historical behaviour (fixed guiding, no collisions)
  const following = q.get('following') === 'adaptive' ? 'adaptive' : 'fixed';
  const collisions = q.get('collisions') === 'on' ? 'on' : 'off';
  // block 8 (WCAG 2.1.4): single-key shortcuts on by default; `shortcuts=off` starts the session with them off
  const shortcuts = q.get('shortcuts') === 'off' ? 'off' : 'on';
  // block 9 (D-033): C09 «Mago de Oz» only on request (`mode=wizard`); `test=automated` marks sessions of automated tests
  const wizard = q.get('mode') === 'wizard';
  const automatedTest = q.get('test') === 'automated';
  return { speed, scenarioKey, scenario, taskId, following, collisions, shortcuts, wizard, automatedTest, participantCode: q.get('participant') ?? 'P-DEMO', sessionType: speed === 1 && !automatedTest ? type : ('demo' as SessionType) } as const;
}
type PassengerConfig = ReturnType<typeof readUrl>;
/** Parameters of a passenger session; the C09 control only when requested. */
function paramsOf(cfg: PassengerConfig): MissionParams {
  const base: MissionParams = { ...DEFAULT_MISSION_PARAMS, following: { ...DEFAULT_MISSION_PARAMS.following, mode: cfg.following }, collisions: { ...DEFAULT_MISSION_PARAMS.collisions, mode: cfg.collisions } };
  return cfg.wizard ? { ...base, control: { mode: 'wizard', channel: WIZARD_CHANNEL, scriptId: C09_SCRIPT.id } } : base;
}
/** Why the requested C09 session cannot start (null when it can, or when C09 was not requested). */
function wizardProblemOf(cfg: PassengerConfig): string | null {
  if (!cfg.wizard) return null;
  // the same checks as the simulation (wizardConfigProblem), worded for the person preparing the session
  if (cfg.scenario.id !== C09_SCRIPT.scenarioId) return 'el escenario debe ser la misión A/B';
  if (cfg.following !== 'fixed') return 'el guiado debe ser fijo';
  if (cfg.collisions !== 'off') return 'las colisiones deben estar desactivadas';
  if (cfg.taskId !== C09_SCRIPT.taskId) return `la tarea debe ser ${C09_SCRIPT.taskId}`;
  return wizardConfigProblem(cfg.scenario, paramsOf(cfg), C09_SCRIPT);
}

const MAX_CATCHUP_S = 600; // longest real-time gap simulated in one update (e.g. laptop sleep); beyond it is logged as capped
const GAP_LOG_MS = 1500;   // gaps longer than this are recorded as system.time_gap

/**
 * Advances the simulation by elapsed REAL time with one shared accumulator. Called from every rendered frame and, as a
 * fallback, from a timer: browsers pause requestAnimationFrame in hidden tabs (e.g. when the moderator opens the
 * researcher view in another tab) and throttle timers, so each update catches up the whole real gap (up to
 * MAX_CATCHUP_S). Simulation time therefore tracks real time × simSpeed; long gaps are recorded (D-019).
 */
function makeStepper(sim: MissionSim, keys: React.RefObject<Set<string>>, speed: number, publish: (force: boolean) => void) {
  let acc = 0, last = performance.now();
  return { lastCall: () => last, advance(now: number) {
    const gapMs = Math.max(0, now - last); last = now;
    const real = Math.min(gapMs / 1000, MAX_CATCHUP_S);
    const k = keys.current!;
    const on = (...codes: string[]) => (codes.some((c) => k.has(c)) ? 1 : 0);
    const observing = useMissionUi.getState().camera !== 'firstPerson';
    // block 8: no movement while the task card (modal) is open; Shift+←/→ = side step, the alternative to Q/E
    const taskCardOpen = sim.attempt().status === 'not_started';
    const shift = on('ShiftLeft', 'ShiftRight');
    sim.setPassengerInput(observing || document.hidden || taskCardOpen ? NO_INPUT : {
      forward: on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'),
      turn: on('KeyD') - on('KeyA') + (shift ? 0 : on('ArrowRight') - on('ArrowLeft')),
      strafe: on('KeyE') - on('KeyQ') + (shift ? on('ArrowRight') - on('ArrowLeft') : 0),
    });
    if (gapMs > GAP_LOG_MS) sim.noteTimeGap(gapMs, real * 1000 * speed, gapMs / 1000 > MAX_CATCHUP_S);
    acc += real * speed;
    while (acc >= DT) { sim.step(DT); acc -= DT; }
    publish(false);
  } };
}
type Stepper = ReturnType<typeof makeStepper>;
function SimDriver({ stepper }: { stepper: Stepper }) {
  useFrame(() => stepper.advance(performance.now()));
  return null;
}

/** Anything with a robot and a passenger pose (the live simulation, or the replay's frame holder). */
export interface PoseSource { passenger: { position: { x: number; y: number }; heading: number }; robot: { position: { x: number; y: number }; heading: number } }
export function CameraRig({ sim }: { sim: PoseSource }) {
  const { camera } = useThree();
  const target = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    if (useMissionUi.getState().camera === 'firstPerson') {
      const p = sim.passenger.position, h = sim.passenger.heading;
      camera.position.set(p.x, 1.6, p.y); // eye height 1.60 m (assumption D-018)
      camera.lookAt(p.x + Math.cos(h), 1.45, p.y + Math.sin(h));
    } else if (useMissionUi.getState().camera === 'robotScreen') {
      // inspection only: 0.55 m in front of the robot's front screen (centre 1.03 m, D-024), looking at it
      const r = sim.robot.position, h = sim.robot.heading;
      camera.position.set(r.x + 0.75 * Math.cos(h), 1.03, r.y + 0.75 * Math.sin(h));
      camera.lookAt(r.x, 1.03, r.y);
    } else {
      const r = sim.robot.position, h = sim.robot.heading;
      target.set(r.x - 4.2 * Math.cos(h), 2.8, r.y - 4.2 * Math.sin(h));
      camera.position.lerp(target, 0.12);
      camera.lookAt(r.x, 1.0, r.y);
    }
  });
  return null;
}

/**
 * The robot's passenger panel, rendered from `kioskModel` (block 8). Keyboard (WCAG 2.1.1, 2.4.3): when the panel offers a
 * new set of buttons and the focus was lost with the old ones (or was already in the panel), the focus moves to the PANEL
 * itself (tabindex -1, no visible ring), so the next Tab reaches its first button. It deliberately does not focus a button:
 * a highlighted first option (e.g. «Mostrador A», the target of T-A) could steer the participant's choice, and mouse users
 * would see a ring they did not ask for. The focus is never taken from another control. A polite status (4.1.3) carries the
 * title and the message of the screen, so changes are announced without moving the reading position.
 */
export function Kiosk({ run, manageFocus = true, inert = false }: { run: (b: KioskButton) => void; manageFocus?: boolean; inert?: boolean }) {
  const snap = useMissionUi((s) => s.snap);
  const ref = useRef<HTMLElement>(null);
  const model = snap ? kioskModel(snap) : null;
  const focusKey = model && snap ? `${snap.attempt.status}|${kioskFocusKey(model)}` : ''; // status: the task card closing frees the focus
  useEffect(() => {
    const root = ref.current, active = document.activeElement;
    if (!manageFocus || !root || !model || model.buttons.length === 0) return;
    if (active && active !== document.body && !root.contains(active)) return; // another control has the focus: leave it
    if (document.querySelector('.modal')) return; // the task card owns the focus while it is open
    root.focus({ preventScroll: true });
  }, [focusKey]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!snap || !model) return null;
  const line = (l: KioskLine, i: number) => <p key={i} className={l.style === 'big' ? 'kiosk-big' : l.style === 'place' ? 'kiosk-place' : l.style === 'muted' ? 'kiosk-muted' : undefined} data-testid={l.testid}>{l.text}</p>;
  const button = (b: KioskButton) => <button key={`${b.action}:${b.arg ?? b.label}`} className={b.primary ? 'primary' : undefined} data-testid={b.testid} data-destination={b.action === 'selectDestination' ? b.arg : undefined} onClick={() => run(b)}>{b.label}</button>;
  return (
    <section ref={ref} tabIndex={-1} inert={inert} className="kiosk" aria-label="Pantalla del robot" data-testid="kiosk" data-screen={snap.kiosk} data-view={model.view}>
      <header>Pantalla del robot</header>
      {/* the visible title and message ARE the polite status (atomic): a change, e.g. «Reanudar» becoming available while the
          title stays «Te espero aquí.», is announced once and read once; the remaining distance stays outside it */}
      <div role="status" aria-atomic="true" data-testid="kiosk-status" data-announcement={kioskAnnouncement(model)}>
        <h2>{model.title}</h2>
        {model.lines.filter((l) => l.announce !== false).map(line)}
      </div>
      {model.lines.filter((l) => l.announce === false).map(line)}
      {model.layout === 'list' ? <div className="kiosk-list">{model.buttons.map(button)}</div>
        : model.layout === 'row' ? <div className="kiosk-row">{model.buttons.map(button)}</div>
        : model.buttons.map(button)}
    </section>
  );
}

/** Flight of a task: the task's own flightId, or its target when the target is a flight (check-in scenario, D-028). */
const flightForTask = (task: Scenario['tasks'][number]): Flight | null => CHECKIN.flightById(task.flightId ?? task.targetCounterId) ?? null;

/** Simulated boarding card: airline, flight, destination and time; it does NOT say where to check in (the board does). */
export function BoardingCard({ flight, participant }: { flight: Flight; participant: string }) {
  const airline = CHECKIN.airlineByCode(flight.airline)!;
  return (
    <div className="boarding-card" data-testid="boarding-card" style={{ borderColor: airline.color }}>
      <div className="bc-head" style={{ background: airline.color }}><b>{airline.name}</b><span>Tarjeta de embarque · simulada</span></div>
      <div className="bc-body">
        <div><small>Vuelo</small><b data-testid="bc-flight">{flight.airline} {flight.number}</b></div>
        <div><small>Destino</small><b data-testid="bc-destination">{flight.destination.city['es']} · {flight.destination.iata}</b></div>
        <div><small>Salida</small><b>{flight.std}</b></div>
        <div><small>Asiento</small><b>{flight.seat}</b></div>
        <div><small>Pasajero</small><b>{participant}</b></div>
        <div><small>Facturación</small><b>Consulta el panel</b></div>
      </div>
    </div>
  );
}

const FIDS_COLUMNS = ['Salida', 'Vuelo', 'Destino', 'Compañía', 'Mostradores', 'Estado'] as const;
/** Readable check-in board (same rows as the 3D board). Opened with F or the button; readable only near the board. */
export function FidsPanel({ open, near, shortcuts = true, inert = false }: { open: boolean; near: boolean; shortcuts?: boolean; inert?: boolean }) {
  if (!open) return null;
  return (
    <section inert={inert} className="fids" role="dialog" aria-label="Panel de facturación" data-testid="fids-panel" data-readable={near ? 'yes' : 'no'}>
      <header><b>Facturación · Check-in</b><span>Salidas · Departures</span></header>
      {near ? (
        // explicit table roles: the narrow layout turns rows into cards with CSS, the semantics stay those of a table
        <table role="table" aria-label="Vuelos en facturación">
          <thead role="rowgroup"><tr role="row">{FIDS_COLUMNS.map((c) => <th key={c} role="columnheader">{c}</th>)}</tr></thead>
          <tbody role="rowgroup">{CHECKIN.rows.map((r) => (
            <tr key={r.flight.id} role="row" data-testid="fids-row" data-flight={r.flight.id} data-range={rangeLabel(r.block.range.first, r.block.range.last)}>
              <td role="cell" data-label="Salida">{r.flight.std}</td>
              <td role="cell" data-label="Vuelo"><b>{r.flight.airline} {r.flight.number}</b></td>
              <td role="cell" data-label="Destino">{r.flight.destination.city['es']} · {r.flight.destination.iata}</td>
              <td role="cell" data-label="Compañía"><span className="al-dot" style={{ background: r.airline.color }} />{r.airline.name}</td>
              <td role="cell" data-label="Mostradores"><b>{rangeLabel(r.block.range.first, r.block.range.last)}</b> · Isla {r.block.islandRef}</td>
              <td role="cell" data-label="Estado" data-testid="fids-status">{r.flight.status['es']}</td>
            </tr>
          ))}</tbody>
        </table>
      ) : <p className="kiosk-muted" data-testid="fids-far">Acércate al panel de facturación de la entrada para leerlo.</p>}
      <p className="kiosk-muted">{shortcuts ? 'Pulsa F o Esc para cerrar.' : 'Pulsa Esc para cerrar.'}</p>
    </section>
  );
}

/** Keeps Tab / Shift+Tab inside a modal dialog: cycles between its first and last focusable controls. */
function trapTab(e: React.KeyboardEvent<HTMLElement>) {
  if (e.key !== 'Tab') return;
  const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'));
  e.preventDefault();
  if (items.length === 0) return;
  const i = items.indexOf(document.activeElement as HTMLElement);
  const next = e.shiftKey ? (i <= 0 ? items.length - 1 : i - 1) : (i === -1 || i === items.length - 1 ? 0 : i + 1);
  items[next]!.focus();
}

/** C09 final explanation (debriefing), shown when the operator presents it after the attempt (block 9). */
export function Debrief() {
  return (
    <div className="modal debrief" data-testid="debrief"><section className="card" role="dialog" aria-labelledby="debrief-title" aria-describedby="debrief-text">
      <h1 id="debrief-title">{C09_SCRIPT.debrief.title['es']}</h1>
      <p id="debrief-text">{C09_SCRIPT.debrief.text['es']}</p>
    </section></div>
  );
}

export function TaskCard({ sim, scenario, taskId, participant, act, trap = true }: { sim: { acceptTask: (taskId: string) => unknown }; scenario: Scenario; taskId: string; participant: string; act: (fn: () => unknown) => void; trap?: boolean }) {
  const snap = useMissionUi((s) => s.snap);
  const task = scenario.tasks.find((t) => t.id === taskId)!;
  const flight = flightForTask(task);
  const airline = flight ? CHECKIN.airlineByCode(flight.airline) : undefined;
  if (!snap) return null;
  const keys = snap.input.singleKeyShortcuts === 'on';
  // block 9 (C09): the instruction and the separate card come from the script (Work): «Mostrador A» is only on the card
  const wizard = snap.control.mode === 'wizard';
  const instruction = wizard ? C09_SCRIPT.instruction['es']! : task.instruction['es'];
  const wizardCard = wizard ? <div className="wizard-card" data-testid="wizard-card"><b>{C09_SCRIPT.card['es']}</b></div> : null;
  // block 8 (review of 9266fc0): a real modal dialog — the focus stays inside (Tab and Shift+Tab cycle its controls) and
  // everything behind it is inert (see PassengerApp). Escape does not close it: the task starts only with «Empezar».
  if (snap.attempt.status === 'not_started') return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="task-eyebrow task-title" data-testid="task-dialog" onKeyDown={trap ? trapTab : undefined}><div className="card">
      <p className="eyebrow" id="task-eyebrow">Tarea · intento {snap.attempt.attempt}</p>
      {flight && <BoardingCard flight={flight} participant={participant} />}
      <h1 id="task-title">{instruction}</h1>
      {wizardCard}
      <p>{keys ? 'Muévete con W/S o ↑/↓ y gira con A/D o ←/→.' : 'Muévete con ↑/↓ y gira con ←/→ (Mayús + ←/→ para un paso lateral).'} {wizard ? 'Acércate al robot y pídele ayuda de viva voz: te responderá por escrito en su pantalla.' : 'Usa la pantalla del robot cuando estés cerca.'}{flight ? (keys ? ' Pulsa F junto al panel de facturación para leerlo.' : ' Abre el panel de facturación con su botón para leerlo.') : ''}</p>
      <button className="primary" autoFocus onClick={() => act(() => sim.acceptTask(taskId))}>Empezar</button>
    </div></div>
  );
  // non-blocking end strip: the robot's confirmation stays visible (D-025)
  if (snap.attempt.status === 'closed') return <>
    <div className="task-strip done" role="status"><b>Tarea finalizada</b> · Espera las indicaciones de la persona que modera la sesión.</div>
    {wizard && snap.wizard?.debrief && <Debrief />}
  </>;
  return (
    <div className="task-strip" data-testid="task-strip">
      {flight && airline && <span className="bc-chip" style={{ background: airline.color }} data-testid="boarding-chip">{flight.airline} {flight.number} · {flight.destination.city['es']}</span>}
      {wizard && <span className="bc-chip wizard-chip" data-testid="wizard-chip">{C09_SCRIPT.card['es']}</span>}
      Tarea: {instruction}
    </div>
  );
}

/**
 * Only ONE passenger tab may run a session (Web Locks API). A second tab shows a notice and neither simulates nor emits.
 * The lock is released when the tab closes or reloads; the reloaded tab starts a NEW session (new sessionId).
 */
/** Second-window notice (also shown by the inspection view, ST-23). */
export function BusyNotice({ onRetry }: { onRetry: () => void }) {
  return <><h1>{BUSY_NOTICE.title}</h1><p>{BUSY_NOTICE.text}</p><button className="primary" onClick={onRetry}>{BUSY_NOTICE.button}</button></>;
}

export function PassengerGate() {
  const [state, setState] = useState<'checking' | 'owner' | 'busy'>('checking');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!('locks' in navigator)) { setState('owner'); return; }
    let release = () => {}; let cancelled = false;
    const tryAcquire = (left: number): void => {
      void navigator.locks.request(PASSENGER_LOCK, { ifAvailable: true }, (lock) => {
        if (cancelled) return;
        if (!lock) { if (left > 0) window.setTimeout(() => tryAcquire(left - 1), 250); else setState('busy'); return; }
        setState('owner');
        return new Promise<void>((resolve) => { release = resolve; });
      });
    };
    setState('checking'); tryAcquire(8);
    return () => { cancelled = true; release(); };
  }, [retry]);
  const problem = useMemo(() => wizardProblemOf(readUrl()), []);
  if (problem) return (
    <div className="app blocked" data-testid="wizard-config-error"><div className="card">
      <h1>Configuración no válida para el modo C09</h1>
      <p>El modo C09 (Mago de Oz) solo funciona con la misión A/B, la tarea T-A, guiado fijo y colisiones desactivadas: {problem}. No se ha iniciado ninguna sesión.</p>
    </div></div>
  );
  if (state === 'owner') return <PassengerApp />;
  return (
    <div className="app blocked" data-testid="passenger-blocked" data-state={state}>
      <div className="card">
        {state === 'checking' ? <p>Comprobando la sesión…</p> : <BusyNotice onRetry={() => setRetry((n) => n + 1)} />}
      </div>
    </div>
  );
}

export function PassengerApp() {
  const cfg = useMemo(readUrl, []);
  const [board, setBoard] = useState(false); const boardRef = useRef(false);
  const sim = useMemo(() => new MissionSim(PLAN, cfg.scenario, { sessionId: `S-${crypto.randomUUID().slice(0, 8)}`, participantCode: cfg.participantCode, sessionType: cfg.sessionType, simSpeed: cfg.speed, condition: cfg.wizard ? 'wizard-oral-request-written-response' : 'screen-only', input: { singleKeyShortcuts: cfg.shortcuts }, automatedTest: cfg.automatedTest }, paramsOf(cfg), undefined, CHECKIN, cfg.wizard ? C09_SCRIPT : undefined), [cfg]);
  const sessionId = sim.meta.sessionId;
  const keys = useRef(new Set<string>());
  const shortcutsRef = useRef(cfg.shortcuts === 'on');
  const chan = useRef<ReturnType<typeof openChannel> | null>(null);
  const lastPub = useRef(0);
  const camera = useMissionUi((s) => s.camera);
  const snap = useMissionUi((s) => s.snap);

  const publish = useCallback((force: boolean) => {
    const now = performance.now();
    if (!force && now - lastPub.current < 100) return;
    lastPub.current = now;
    const s = sim.snapshot();
    useMissionUi.getState().setSnap(s);
    chan.current?.post({ kind: 'snapshot', sessionId, snap: s, sentAt: Date.now() });
  }, [sim, sessionId]);
  const act = useCallback((fn: () => unknown) => { fn(); publish(true); }, [publish]);
  const stepper = useMemo(() => makeStepper(sim, keys, cfg.speed, publish), [sim, cfg.speed, publish]);
  useEffect(() => {
    const iv = window.setInterval(() => { const now = performance.now(); if (now - stepper.lastCall() > 200) stepper.advance(now); }, 100);
    return () => window.clearInterval(iv);
  }, [stepper]);

  useEffect(() => {
    const pending: SimEvent[] = [];
    let flush = 0;
    const flushNow = () => { if (pending.length) chan.current?.post({ kind: 'events', sessionId, events: pending.splice(0) }); if (flush) { window.clearTimeout(flush); flush = 0; } };
    const unsub = sim.log.subscribe((e) => { pending.push(e); if (!flush) flush = window.setTimeout(flushNow, 100); });
    chan.current = openChannel((m: ChannelMsg) => {
      if (m.kind === 'hello') { flushNow(); chan.current?.post({ kind: 'events', sessionId, events: [...sim.events()] }); publish(true); }
      if (m.kind === 'command') {
        const r = applyCommand(sim, m);
        if (r.status === 'ignored') return; // addressed to another passenger session
        if (m.cmd === 'reset' && r.status === 'applied') useMissionUi.getState().setCamera('firstPerson');
        flushNow();
        chan.current?.post({ kind: 'command_result', commandId: m.commandId, sessionId, status: r.status, reason: r.status === 'rejected' ? r.reason : undefined });
        if (m.cmd === 'export') chan.current?.post({ kind: 'export', commandId: m.commandId, sessionId, session: sim.exportSession() });
        publish(true);
      }
      if (m.kind === 'wizard' && sim.script) { // C09 operator (block 9): validated and recorded in this session
        const r = applyWizardCommand(sim, m);
        flushNow();
        chan.current?.post({ kind: 'wizard_result', commandId: m.commandId, sessionId, status: r.status, reason: r.status === 'rejected' ? r.reason : undefined });
        publish(true);
      }
    });
    chan.current.post({ kind: 'events', sessionId, events: [...sim.events()] });
    publish(true);
    // Leaving (close/reload): hand the complete session to the researcher view before the tab disappears.
    const bye = () => { flushNow(); chan.current?.post({ kind: 'bye', sessionId, session: sim.exportSession() }); };
    const vis = () => { sim.noteVisibility(document.hidden); publish(true); };
    window.addEventListener('pagehide', bye);
    document.addEventListener('visibilitychange', vis);
    (window as unknown as { __hri: unknown }).__hri = { snapshot: () => sim.snapshot(), exportSession: () => sim.exportSession() };
    const down = (e: KeyboardEvent) => {
      // block 8: nothing behind the task card reacts while it is open; single-key shortcuts can be switched off (2.1.4)
      if (sim.attempt().status === 'not_started') return;
      if (LETTER_KEYS.has(e.code) && !shortcutsRef.current) return;
      if (e.code === 'KeyF' && !e.repeat && cfg.scenario.checkinId) { const next = !boardRef.current; boardRef.current = next; setBoard(next); sim.noteBoard(next); publish(true); return; }
      if (e.code === 'Escape' && boardRef.current) { boardRef.current = false; setBoard(false); sim.noteBoard(false); publish(true); return; }
      if (e.code === 'KeyV' && !e.repeat) { const next = useMissionUi.getState().camera === 'firstPerson' ? 'observeRobot' : 'firstPerson'; useMissionUi.getState().setCamera(next); sim.logCamera(next); publish(true); return; }
      keys.current.add(e.code);
      if (e.code.startsWith('Arrow')) e.preventDefault();
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.code);
    const blur = () => keys.current.clear();
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', blur);
    return () => { unsub(); window.removeEventListener('pagehide', bye); document.removeEventListener('visibilitychange', vis); chan.current?.close(); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur); };
  }, [sim, publish, sessionId]);

  const shortcutsOn = (snap?.input.singleKeyShortcuts ?? cfg.shortcuts) === 'on';
  const setShortcuts = (on: boolean) => { shortcutsRef.current = on; if (!on) for (const k of LETTER_KEYS) keys.current.delete(k); sim.setSingleKeyShortcuts(on); publish(true); };
  const taskOpen = snap?.attempt.status === 'not_started'; // the task card is a modal dialog: the rest is inert
  // C09 (review of PR #19): the PASSENGER PANEL confirms that the operator's response is painted. After the DOM shows the
  // expected screen (and the reply text), the confirmation is sent after the frame that paints it (double rAF). Once per
  // response; the simulation refuses duplicates. It does not show that the participant read it; the 3D screen is not measured.
  // The key and the confirmation carry the ATTEMPT (review of 32121b4): a callback scheduled for a response of a previous
  // attempt is cancelled when the pending response changes, and the simulation refuses it anyway.
  const confirming = useRef<{ key: string; raf: number } | null>(null);
  useLayoutEffect(() => {
    const aw = snap?.wizard?.awaitingPresentation;
    const key = aw ? `${aw.attempt}/${aw.turn}/${aw.responseId}` : null;
    if (confirming.current && confirming.current.key !== key) { cancelAnimationFrame(confirming.current.raf); confirming.current = null; } // obsolete callback
    if (!aw || !key || confirming.current) return;
    const el = document.querySelector('[data-testid="kiosk"]');
    const reply = snap?.wizard?.reply;
    if (!el || el.getAttribute('data-view') !== aw.screen || (reply && !(el.textContent ?? '').includes(reply.text))) return; // e.g. out of range: not painted yet
    const entry = { key, raf: 0 };
    confirming.current = entry;
    entry.raf = requestAnimationFrame(() => { entry.raf = requestAnimationFrame(() => {
      if (confirming.current !== entry) return; // cancelled meanwhile
      const now = sim.snapshot().wizard?.awaitingPresentation;
      if (!now || now.attempt !== aw.attempt || now.turn !== aw.turn || now.responseId !== aw.responseId) return;
      sim.confirmResponsePresented(aw.attempt, aw.turn, aw.responseId, 'passenger_panel'); publish(true);
    }); });
  }, [snap, sim, publish]);
  const toggleCamera = () => { const next = camera === 'firstPerson' ? 'observeRobot' : 'firstPerson'; useMissionUi.getState().setCamera(next); sim.logCamera(next); publish(true); };
  const toggleBoard = useCallback(() => { const next = !boardRef.current; boardRef.current = next; setBoard(next); sim.noteBoard(next); publish(true); }, [sim, publish]);
  const nearBoard = snap ? Math.hypot(snap.passenger.position.x - CHECKIN.config.board.position.x, snap.passenger.position.y - CHECKIN.config.board.position.y) <= CHECKIN.config.board.readableWithin : false;

  return (
    <div className="app passenger">
      <Canvas camera={{ fov: 70, near: 0.05, far: 400, position: [21, 1.6, 55] }} dpr={ENHANCED_DPR} shadows={ENHANCED_SHADOWS} gl={{ antialias: true, preserveDrawingBuffer: true }} data-testid="passenger-canvas">
        <color attach="background" args={['#dfe6ec']} />
        {ENHANCED_PILOT ? <EnhancedPilotScene checkin={cfg.scenario.checkinId ? CHECKIN : undefined} /> : <StaticBatch><Terminal plan={PLAN} checkin={cfg.scenario.checkinId ? CHECKIN : undefined} /></StaticBatch>}
        <RobotActor pose={() => ({ x: sim.robot.position.x, y: sim.robot.position.y, heading: sim.robot.heading })} look={snap ? robotLookFor(snap) : IDLE_LOOK} />
        {camera === 'observeRobot' && <PassengerAvatar pose={() => ({ x: sim.passenger.position.x, y: sim.passenger.position.y, heading: sim.passenger.heading })} />}
        <SimDriver stepper={stepper} />
        <CameraRig sim={sim} />
        <RenderInfoProbe name="passenger" />{frameProbeRequested(location.search) && <FrameProbe name="passenger" />}<GraphicsSessionBridge sim={sim} />
      </Canvas>
      <div className="disclaimer" role="note">Prototipo académico · escenario hipotético T4-P2 · no es la interfaz real del robot de Incheon</div>
      {/* overlays in reading order (block 8, WCAG 2.4.3 / 1.3.2): task, controls (bottom left), board, robot panel (bottom
          right); on narrow screens the same order becomes one column (1.4.10) */}
      <div className="hud">
        <TaskCard sim={sim} scenario={cfg.scenario} taskId={cfg.taskId} participant={cfg.participantCode} act={act} />
        <div className="controls-help" inert={taskOpen}>
          {shortcutsOn
            ? <><span>W/S · ↑/↓ avanzar</span><span>A/D · ←/→ girar</span><span>Q/E · Mayús+←/→ lateral</span></>
            : <><span>↑/↓ avanzar</span><span>←/→ girar</span><span>Mayús+←/→ lateral</span></>}
          <button onClick={toggleCamera} data-testid="camera-toggle">{camera === 'firstPerson' ? `Observar al robot${shortcutsOn ? ' (V)' : ''}` : `Volver a mi vista${shortcutsOn ? ' (V)' : ''}`}</button>
          {cfg.scenario.checkinId && <button onClick={toggleBoard} data-testid="board-toggle">{board ? `Cerrar panel${shortcutsOn ? ' (F)' : ''}` : `Panel de facturación${shortcutsOn ? ' (F)' : ''}`}</button>}
          <label className="shortcut-toggle"><input type="checkbox" checked={shortcutsOn} onChange={(e) => setShortcuts(e.target.checked)} data-testid="shortcuts-toggle" /> Atajos de una tecla (W/A/S/D, Q/E, F, V)</label>
        </div>
        {cfg.scenario.checkinId && <FidsPanel open={board} near={nearBoard} shortcuts={shortcutsOn} inert={taskOpen} />}
        <Kiosk run={(b) => act(() => runKioskAction(sim, b))} inert={taskOpen} />
      </div>
      {camera === 'observeRobot' && <div className="observe-badge">Observando al robot · tu posición no cambia</div>}
      {cfg.speed !== 1 && <div className="speed-badge">Velocidad de simulación ×{cfg.speed} (solo pruebas)</div>}
    </div>
  );
}
