// Passenger view: first-person 3D, robot screen (kiosk) and task card. No telemetry or moderator hints are shown here.
import { useEffect, useMemo, useRef, useCallback, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { PLAN, CHECKIN, scenarioByKey } from '../../data/mission.ts';
import { rangeLabel, type Flight } from '../../sim/world/checkin.ts';
import type { Scenario } from '../../sim/world/scenario.ts';
import { MissionSim, DEFAULT_MISSION_PARAMS, type SessionType } from '../../sim/mission/mission.ts';
import { NO_INPUT } from '../../sim/passenger/passengerController.ts';
import { Terminal } from '../../scene/Terminal.tsx';
import { RobotActor, PassengerAvatar } from '../../scene/Actors.tsx';
import { RenderInfoProbe } from '../../scene/RenderInfoProbe.tsx';
import { StaticBatch } from '../../scene/StaticBatch.tsx';
import { useMissionUi } from '../../state/missionStore.ts';
import { openChannel, PASSENGER_LOCK, type ChannelMsg } from '../shared/channel.ts';
import { applyCommand } from '../shared/session.ts';
import { KIOSK_TITLE, CHOOSE_TITLE, CONFIRM_TITLE, labelOf } from '../shared/kioskCopy.ts';
import { robotLookFor, IDLE_LOOK } from '../shared/robotLook.ts';
import type { SimEvent } from '../../sim/events/eventLog.ts';

const DT = 0.05; // fixed simulation step (s)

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
  return { speed, scenarioKey, scenario, taskId, following, collisions, participantCode: q.get('participant') ?? 'P-DEMO', sessionType: speed === 1 ? type : ('demo' as SessionType) } as const;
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
    sim.setPassengerInput(observing || document.hidden ? NO_INPUT : {
      forward: on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'),
      turn: on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'),
      strafe: on('KeyE') - on('KeyQ'),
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

function CameraRig({ sim }: { sim: MissionSim }) {
  const { camera } = useThree();
  const target = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    if (useMissionUi.getState().camera === 'firstPerson') {
      const p = sim.passenger.position, h = sim.passenger.heading;
      camera.position.set(p.x, 1.6, p.y); // eye height 1.60 m (assumption D-018)
      camera.lookAt(p.x + Math.cos(h), 1.45, p.y + Math.sin(h));
    } else {
      const r = sim.robot.position, h = sim.robot.heading;
      target.set(r.x - 4.2 * Math.cos(h), 2.8, r.y - 4.2 * Math.sin(h));
      camera.position.lerp(target, 0.12);
      camera.lookAt(r.x, 1.0, r.y);
    }
  });
  return null;
}

function Kiosk({ sim, act }: { sim: MissionSim; act: (fn: () => unknown) => void }) {
  const snap = useMissionUi((s) => s.snap);
  if (!snap) return null;
  const open = snap.attempt.status === 'open';
  const sel = snap.attempt.selectedCounterId, req = snap.attempt.guideRequestedFor;
  const L = (id: string | null, field: 'label' | 'place' = 'label') => labelOf(snap.destinations, id, field);
  const placeShort = (id: string | null) => L(id, 'place').split(' · ')[0] ?? '';
  const kindOf = (id: string | null) => snap.destinations.find((d) => d.counterId === id)?.kind ?? 'counter';
  const chooseKind = snap.destinations.some((d) => d.kind === 'flight') ? 'flight' : 'counter';
  let body: React.ReactNode;
  const success = snap.attempt.status === 'closed' && (snap.attempt.outcome === 'success_independent' || snap.attempt.outcome === 'success_assisted');
  if (success) body = <p className="kiosk-big" data-testid="kiosk-success">{L(req, 'place')}</p>;
  else if (!open) body = <p className="kiosk-muted">Pantalla en espera.</p>;
  else if (!snap.canUseKiosk) body = <p className="kiosk-muted" data-testid="kiosk-out-of-range">Acércate al robot para usar su pantalla.</p>;
  else switch (snap.kiosk) {
    case 'welcome': body = <button className="primary" onClick={() => act(() => sim.openDestinations())}>Pedir ayuda</button>; break;
    case 'choose': body = <div className="kiosk-list">{snap.destinations.map((d) => <button key={d.counterId} data-testid="kiosk-choice" data-destination={d.counterId} onClick={() => act(() => sim.selectDestination(d.counterId))}>{d.label['es']}</button>)}</div>; break;
    case 'confirm': body = <><p className="kiosk-big">{L(sel)}</p>{L(sel, 'place') !== L(sel) && <p className="kiosk-place" data-testid="kiosk-place">{L(sel, 'place')}</p>}<div className="kiosk-row"><button className="primary" onClick={() => act(() => sim.requestGuide())}>Guíame</button><button onClick={() => act(() => sim.openDestinations())}>Cambiar</button></div></>; break;
    case 'guiding': body = <><p className="kiosk-big">{L(req, 'place')}</p>{snap.robot.state === 'blocked' ? <p data-testid="kiosk-blocked">Hay alguien delante: me detengo hasta que quede libre.</p> : <p>Quedan {snap.robot.remaining.toFixed(0)} m</p>}<button onClick={() => act(() => sim.stopRobot())}>Detener</button></>; break;
    case 'paused': body = <div className="kiosk-row"><button className="primary" onClick={() => act(() => sim.resumeRobot())}>Reanudar</button><button onClick={() => act(() => sim.openDestinations())}>Cambiar destino</button></div>; break;
    case 'arrived': body = <><p className="kiosk-big">{L(req, 'place')}</p><button onClick={() => act(() => sim.openDestinations())}>Elegir otro mostrador</button></>; break;
    case 'follow_wait': body = snap.follow.recovered
      ? <><p data-testid="follow-wait-text">Ya estás cerca. Pulsa «Reanudar» para seguir.</p><div className="kiosk-row"><button className="primary" onClick={() => act(() => sim.resumeRobot())}>Reanudar</button><button onClick={() => act(() => sim.openDestinations())}>Cambiar destino</button></div></>
      : <><p data-testid="follow-wait-text">Te has quedado atrás. Acércate para continuar.</p><div className="kiosk-row"><button onClick={() => act(() => sim.openDestinations())}>Cambiar destino</button></div></>; break;
  }
  const title = success ? 'Has llegado ✓' : !open ? '' : snap.kiosk === 'arrived' ? `${placeShort(req)} · Te espero aquí` : snap.kiosk === 'choose' ? CHOOSE_TITLE[chooseKind] : snap.kiosk === 'confirm' ? CONFIRM_TITLE[kindOf(sel)] : KIOSK_TITLE[snap.kiosk];
  return (
    <section className="kiosk" aria-label="Pantalla del robot" data-testid="kiosk" data-screen={snap.kiosk}>
      <header>Pantalla del robot</header>
      <h2>{title}</h2>
      {body}
    </section>
  );
}

/** Flight of a task: the task's own flightId, or its target when the target is a flight (check-in scenario, D-028). */
const flightForTask = (task: Scenario['tasks'][number]): Flight | null => CHECKIN.flightById(task.flightId ?? task.targetCounterId) ?? null;

/** Simulated boarding card: airline, flight, destination and time; it does NOT say where to check in (the board does). */
function BoardingCard({ flight, participant }: { flight: Flight; participant: string }) {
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
function FidsPanel({ open, near }: { open: boolean; near: boolean }) {
  if (!open) return null;
  return (
    <section className="fids" role="dialog" aria-label="Panel de facturación" data-testid="fids-panel" data-readable={near ? 'yes' : 'no'}>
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
      <p className="kiosk-muted">Pulsa F para cerrar.</p>
    </section>
  );
}

function TaskCard({ sim, scenario, taskId, participant, act }: { sim: MissionSim; scenario: Scenario; taskId: string; participant: string; act: (fn: () => unknown) => void }) {
  const snap = useMissionUi((s) => s.snap);
  const task = scenario.tasks.find((t) => t.id === taskId)!;
  const flight = flightForTask(task);
  const airline = flight ? CHECKIN.airlineByCode(flight.airline) : undefined;
  if (!snap) return null;
  if (snap.attempt.status === 'not_started') return (
    <div className="modal" role="dialog" aria-label="Tarea"><div className="card">
      <p className="eyebrow">Tarea · intento {snap.attempt.attempt}</p>
      {flight && <BoardingCard flight={flight} participant={participant} />}
      <h1>{task.instruction['es']}</h1>
      <p>Muévete con W/S o ↑/↓ y gira con A/D o ←/→. Usa la pantalla del robot cuando estés cerca.{flight ? ' Pulsa F junto al panel de facturación para leerlo.' : ''}</p>
      <button className="primary" autoFocus onClick={() => act(() => sim.acceptTask(taskId))}>Empezar</button>
    </div></div>
  );
  // non-blocking end strip: the robot's confirmation stays visible (D-025)
  if (snap.attempt.status === 'closed') return <div className="task-strip done" role="status"><b>Tarea finalizada</b> · Espera las indicaciones de la persona que modera la sesión.</div>;
  return (
    <div className="task-strip" data-testid="task-strip">
      {flight && airline && <span className="bc-chip" style={{ background: airline.color }} data-testid="boarding-chip">{flight.airline} {flight.number} · {flight.destination.city['es']}</span>}
      Tarea: {task.instruction['es']}
    </div>
  );
}

/**
 * Only ONE passenger tab may run a session (Web Locks API). A second tab shows a notice and neither simulates nor emits.
 * The lock is released when the tab closes or reloads; the reloaded tab starts a NEW session (new sessionId).
 */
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
  if (state === 'owner') return <PassengerApp />;
  return (
    <div className="app blocked" data-testid="passenger-blocked" data-state={state}>
      <div className="card">
        {state === 'checking' ? <p>Comprobando la sesión…</p> : <>
          <h1>Ya hay una ventana de pasajero abierta</h1>
          <p>Solo una ventana puede ejecutar la sesión del pasajero. Usa la ventana existente o ciérrala y pulsa «Reintentar».</p>
          <button className="primary" onClick={() => setRetry((n) => n + 1)}>Reintentar</button>
        </>}
      </div>
    </div>
  );
}

export function PassengerApp() {
  const cfg = useMemo(readUrl, []);
  const [board, setBoard] = useState(false); const boardRef = useRef(false);
  const sim = useMemo(() => new MissionSim(PLAN, cfg.scenario, { sessionId: `S-${crypto.randomUUID().slice(0, 8)}`, participantCode: cfg.participantCode, sessionType: cfg.sessionType, simSpeed: cfg.speed, condition: 'screen-only' }, { ...DEFAULT_MISSION_PARAMS, following: { ...DEFAULT_MISSION_PARAMS.following, mode: cfg.following }, collisions: { ...DEFAULT_MISSION_PARAMS.collisions, mode: cfg.collisions } }, undefined, CHECKIN), [cfg]);
  const sessionId = sim.meta.sessionId;
  const keys = useRef(new Set<string>());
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

  const toggleCamera = () => { const next = camera === 'firstPerson' ? 'observeRobot' : 'firstPerson'; useMissionUi.getState().setCamera(next); sim.logCamera(next); publish(true); };
  const toggleBoard = useCallback(() => { const next = !boardRef.current; boardRef.current = next; setBoard(next); sim.noteBoard(next); publish(true); }, [sim, publish]);
  const nearBoard = snap ? Math.hypot(snap.passenger.position.x - CHECKIN.config.board.position.x, snap.passenger.position.y - CHECKIN.config.board.position.y) <= CHECKIN.config.board.readableWithin : false;

  return (
    <div className="app passenger">
      <Canvas camera={{ fov: 70, near: 0.05, far: 400, position: [21, 1.6, 55] }} dpr={[1, 2]} gl={{ antialias: true, preserveDrawingBuffer: true }} data-testid="passenger-canvas">
        <color attach="background" args={['#dfe6ec']} />
        <StaticBatch><Terminal plan={PLAN} checkin={cfg.scenario.checkinId ? CHECKIN : undefined} /></StaticBatch>
        <RobotActor pose={() => ({ x: sim.robot.position.x, y: sim.robot.position.y, heading: sim.robot.heading })} look={snap ? robotLookFor(snap) : IDLE_LOOK} />
        {camera === 'observeRobot' && <PassengerAvatar pose={() => ({ x: sim.passenger.position.x, y: sim.passenger.position.y, heading: sim.passenger.heading })} />}
        <SimDriver stepper={stepper} />
        <CameraRig sim={sim} />
        <RenderInfoProbe name="passenger" />
      </Canvas>
      <div className="disclaimer" role="note">Prototipo académico · escenario hipotético T4-P2 · no es la interfaz real del robot de Incheon</div>
      <TaskCard sim={sim} scenario={cfg.scenario} taskId={cfg.taskId} participant={cfg.participantCode} act={act} />
      <Kiosk sim={sim} act={act} />
      {cfg.scenario.checkinId && <FidsPanel open={board} near={nearBoard} />}
      <div className="controls-help">
        <span>W/S · ↑/↓ avanzar</span><span>A/D · ←/→ girar</span><span>Q/E lateral</span>
        <button onClick={toggleCamera} data-testid="camera-toggle">{camera === 'firstPerson' ? 'Observar al robot (V)' : 'Volver a mi vista (V)'}</button>
        {cfg.scenario.checkinId && <button onClick={toggleBoard} data-testid="board-toggle">{board ? 'Cerrar panel (F)' : 'Panel de facturación (F)'}</button>}
      </div>
      {camera === 'observeRobot' && <div className="observe-badge">Observando al robot · tu posición no cambia</div>}
      {cfg.speed !== 1 && <div className="speed-badge">Velocidad de simulación ×{cfg.speed} (solo pruebas)</div>}
    </div>
  );
}
