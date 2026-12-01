// Passenger view: first-person 3D, robot screen (kiosk) and task card. No telemetry or moderator hints are shown here.
import { useEffect, useMemo, useRef, useCallback } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { PLAN, SCENARIO } from '../../data/mission.ts';
import { MissionSim, type SessionType } from '../../sim/mission/mission.ts';
import { NO_INPUT } from '../../sim/passenger/passengerController.ts';
import { Terminal } from '../../scene/Terminal.tsx';
import { RobotActor, PassengerAvatar } from '../../scene/Actors.tsx';
import { useMissionUi } from '../../state/missionStore.ts';
import { openChannel, type ChannelMsg } from '../shared/channel.ts';
import { KIOSK_TITLE, counterLabel } from '../shared/kioskCopy.ts';
import type { SimEvent } from '../../sim/events/eventLog.ts';

const DT = 0.05; // fixed simulation step (s)

function readUrl() {
  const q = new URLSearchParams(location.search);
  const speed = Math.min(16, Math.max(1, Math.round(Number(q.get('speed') ?? '1')) || 1));
  const type = (['demo', 'pilot', 'study'].includes(q.get('type') ?? '') ? q.get('type') : 'demo') as SessionType;
  return { speed, taskId: q.get('task') ?? SCENARIO.tasks[0]!.id, participantCode: q.get('participant') ?? 'P-DEMO', sessionType: speed === 1 ? type : ('demo' as SessionType) };
}

/**
 * Advances the simulation by elapsed wall time with one shared accumulator. Called from every rendered frame and, as a
 * fallback, from a timer: browsers pause requestAnimationFrame in hidden tabs (e.g. when the moderator opens the
 * researcher view in another tab), and the mission must keep running. Real time per call is capped at 2 s.
 */
function makeStepper(sim: MissionSim, keys: React.RefObject<Set<string>>, speed: number, publish: (force: boolean) => void) {
  let acc = 0, last = performance.now();
  return { lastCall: () => last, advance(now: number) {
    const real = Math.min(Math.max(0, now - last) / 1000, 2); last = now;
    const k = keys.current!;
    const on = (...codes: string[]) => (codes.some((c) => k.has(c)) ? 1 : 0);
    const observing = useMissionUi.getState().camera !== 'firstPerson';
    sim.setPassengerInput(observing || document.hidden ? NO_INPUT : {
      forward: on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'),
      turn: on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'),
      strafe: on('KeyE') - on('KeyQ'),
    });
    acc += real * speed;
    let n = 0;
    while (acc >= DT && n < 1000) { sim.step(DT); acc -= DT; n++; }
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
  const sel = snap.attempt.selectedCounterId;
  let body: React.ReactNode;
  if (!open) body = <p className="kiosk-muted">Pantalla en espera.</p>;
  else if (!snap.canUseKiosk) body = <p className="kiosk-muted" data-testid="kiosk-out-of-range">Acércate al robot para usar su pantalla.</p>;
  else switch (snap.kiosk) {
    case 'welcome': body = <button onClick={() => act(() => sim.openDestinations())}>Elegir mostrador</button>; break;
    case 'choose': body = <div className="kiosk-list">{snap.destinations.map((d) => <button key={d.counterId} onClick={() => act(() => sim.selectDestination(d.counterId))}>{d.label['es']}</button>)}</div>; break;
    case 'confirm': body = <><p className="kiosk-big">{counterLabel(sel)}</p><div className="kiosk-row"><button className="primary" onClick={() => act(() => sim.requestGuide())}>Guíame</button><button onClick={() => act(() => sim.openDestinations())}>Cambiar</button></div></>; break;
    case 'guiding': body = <><p className="kiosk-big">{counterLabel(snap.attempt.guideRequestedFor)}</p><p>Quedan {snap.robot.remaining.toFixed(0)} m</p><button onClick={() => act(() => sim.stopRobot())}>Detener</button></>; break;
    case 'paused': body = <div className="kiosk-row"><button className="primary" onClick={() => act(() => sim.resumeRobot())}>Reanudar</button><button onClick={() => act(() => sim.openDestinations())}>Cambiar destino</button></div>; break;
    case 'arrived': body = <><p className="kiosk-big">{counterLabel(snap.attempt.guideRequestedFor)}</p><button onClick={() => act(() => sim.openDestinations())}>Elegir otro mostrador</button></>; break;
  }
  return (
    <section className="kiosk" aria-label="Pantalla del robot" data-testid="kiosk" data-screen={snap.kiosk}>
      <header>Pantalla del robot</header>
      <h2>{open ? KIOSK_TITLE[snap.kiosk] : ''}</h2>
      {body}
    </section>
  );
}

function TaskCard({ sim, taskId, act }: { sim: MissionSim; taskId: string; act: (fn: () => unknown) => void }) {
  const snap = useMissionUi((s) => s.snap);
  const task = SCENARIO.tasks.find((t) => t.id === taskId)!;
  if (!snap) return null;
  if (snap.attempt.status === 'not_started') return (
    <div className="modal" role="dialog" aria-label="Tarea"><div className="card">
      <p className="eyebrow">Tarea · intento {snap.attempt.attempt}</p>
      <h1>{task.instruction['es']}</h1>
      <p>Muévete con W/S o ↑/↓ y gira con A/D o ←/→. Usa la pantalla del robot cuando estés cerca.</p>
      <button className="primary" autoFocus onClick={() => act(() => sim.acceptTask(taskId))}>Empezar</button>
    </div></div>
  );
  if (snap.attempt.status === 'closed') return <div className="modal" role="status"><div className="card"><h1>Tarea finalizada</h1><p>Espera las indicaciones de la persona que modera la sesión.</p></div></div>;
  return <div className="task-strip" data-testid="task-strip">Tarea: {task.instruction['es']}</div>;
}

export function PassengerApp() {
  const cfg = useMemo(readUrl, []);
  const sim = useMemo(() => new MissionSim(PLAN, SCENARIO, { participantCode: cfg.participantCode, sessionType: cfg.sessionType, simSpeed: cfg.speed, condition: 'screen-only' }), [cfg]);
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
    chan.current?.post({ kind: 'snapshot', snap: s });
  }, [sim]);
  const act = useCallback((fn: () => unknown) => { fn(); publish(true); }, [publish]);
  const stepper = useMemo(() => makeStepper(sim, keys, cfg.speed, publish), [sim, cfg.speed, publish]);
  useEffect(() => {
    const iv = window.setInterval(() => { const now = performance.now(); if (now - stepper.lastCall() > 200) stepper.advance(now); }, 100);
    return () => window.clearInterval(iv);
  }, [stepper]);

  useEffect(() => {
    const pending: SimEvent[] = [];
    let flush = 0;
    const unsub = sim.log.subscribe((e) => { pending.push(e); if (!flush) flush = window.setTimeout(() => { chan.current?.post({ kind: 'events', events: pending.splice(0) }); flush = 0; }, 100); });
    chan.current = openChannel((m: ChannelMsg) => {
      if (m.kind === 'hello') { chan.current?.post({ kind: 'events', events: [...sim.events()] }); publish(true); }
      if (m.kind === 'command') {
        if (m.cmd === 'help') sim.markHelp(m.note ?? '');
        if (m.cmd === 'abandon') sim.abandon(m.note ?? 'marked by moderator');
        if (m.cmd === 'reset') { sim.resetAttempt(); useMissionUi.getState().setCamera('firstPerson'); }
        if (m.cmd === 'export') chan.current?.post({ kind: 'export', session: sim.exportSession() });
        publish(true);
      }
    });
    chan.current.post({ kind: 'events', events: [...sim.events()] });
    publish(true);
    (window as unknown as { __hri: unknown }).__hri = { snapshot: () => sim.snapshot(), exportSession: () => sim.exportSession() };
    const down = (e: KeyboardEvent) => {
      if (e.code === 'KeyV' && !e.repeat) { const next = useMissionUi.getState().camera === 'firstPerson' ? 'observeRobot' : 'firstPerson'; useMissionUi.getState().setCamera(next); sim.logCamera(next); publish(true); return; }
      keys.current.add(e.code);
      if (e.code.startsWith('Arrow')) e.preventDefault();
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.code);
    const blur = () => keys.current.clear();
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', blur);
    return () => { unsub(); chan.current?.close(); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur); };
  }, [sim, publish]);

  const toggleCamera = () => { const next = camera === 'firstPerson' ? 'observeRobot' : 'firstPerson'; useMissionUi.getState().setCamera(next); sim.logCamera(next); publish(true); };

  return (
    <div className="app passenger">
      <Canvas camera={{ fov: 70, near: 0.05, far: 400, position: [21, 1.6, 55] }} dpr={[1, 2]} gl={{ antialias: true, preserveDrawingBuffer: true }} data-testid="passenger-canvas">
        <color attach="background" args={['#dfe6ec']} />
        <Terminal plan={PLAN} />
        <RobotActor pose={() => ({ x: sim.robot.position.x, y: sim.robot.position.y, heading: sim.robot.heading })} state={snap?.robot.state ?? 'idle'} screen={snap?.kiosk ?? 'welcome'} counter={snap?.attempt.guideRequestedFor ?? snap?.attempt.selectedCounterId ?? null} />
        {camera === 'observeRobot' && <PassengerAvatar pose={() => ({ x: sim.passenger.position.x, y: sim.passenger.position.y, heading: sim.passenger.heading })} />}
        <SimDriver stepper={stepper} />
        <CameraRig sim={sim} />
      </Canvas>
      <div className="disclaimer" role="note">Prototipo académico · escenario hipotético T4-P2 · no es la interfaz real del robot de Incheon</div>
      <TaskCard sim={sim} taskId={cfg.taskId} act={act} />
      <Kiosk sim={sim} act={act} />
      <div className="controls-help">
        <span>W/S · ↑/↓ avanzar</span><span>A/D · ←/→ girar</span><span>Q/E lateral</span>
        <button onClick={toggleCamera} data-testid="camera-toggle">{camera === 'firstPerson' ? 'Observar al robot (V)' : 'Volver a mi vista (V)'}</button>
      </div>
      {camera === 'observeRobot' && <div className="observe-badge">Observando al robot · tu posición no cambia</div>}
      {cfg.speed !== 1 && <div className="speed-badge">Velocidad de simulación ×{cfg.speed} (solo pruebas)</div>}
    </div>
  );
}
