// Session replay view (block 10, F3-4 / F3-5, C10, R8): loads an exported session file (JSON, session@0.1 or 0.2) and
// shows, for any instant, what the file records: the 3D scene with robot and passenger at their recorded poses, the robot
// panel with its screen and message, the attempt and the events. Local only (the file is read in the browser). It is NOT
// a simulation: nothing is re-run; between pose samples positions are interpolated, and what the file does not carry
// (the planned route, the dwell timers, the exact remaining distance) is shown as missing or estimated.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrthographicCamera, MapControls } from '@react-three/drei';
import { PLAN, CHECKIN, SCENARIOS, C09_SCRIPT } from '../../data/mission.ts';
import { Terminal } from '../../scene/Terminal.tsx';
import { RobotActor, PassengerAvatar } from '../../scene/Actors.tsx';
import { StaticBatch } from '../../scene/StaticBatch.tsx'; import { ENHANCED_DPR, ENHANCED_SHADOWS } from '../shared/enhancedPilot.tsx'; import { ReplayGraphicsScene, ReplayGraphicsNotice } from '../shared/graphicsSession.tsx'; // Enhanced G.4: the Enhanced scene with an Enhanced profile (?gfx=)
import { useMissionUi } from '../../state/missionStore.ts';
import { robotLookFor, IDLE_LOOK } from '../shared/robotLook.ts';
import { Kiosk, TaskCard, CameraRig, type PoseSource } from '../passenger/PassengerApp.tsx';
import { MiniMap } from '../researcher/ResearcherApp.tsx';
import { SessionReplay, type ReplayFrame, type Fidelity } from '../../sim/replay/replay.ts';
import type { ExportedSession } from '../../sim/mission/mission.ts';
import type { Scenario } from '../../sim/world/scenario.ts';

const fmt = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}.${String(Math.floor(ms % 1000)).padStart(3, '0')}`;
const FIDELITY: Record<Fidelity, string> = { exact: 'exacto', interpolated: 'interpolado entre muestras', held: 'última muestra mantenida', estimated: 'estimado', missing: 'no registrado' };
const SPEEDS = [0.5, 1, 2, 4];

function load(text: string): { replay: SessionReplay; scenario: Scenario } {
  const s = JSON.parse(text) as ExportedSession;
  if (typeof s?.schema !== 'string' || !s.schema.startsWith('airport-hri-lab/session@')) throw new Error('El archivo no es una sesión exportada de Airport HRI Lab.');
  const scenario = Object.values(SCENARIOS).find((sc) => sc.id === s.meta.scenarioId);
  if (!scenario) throw new Error(`Escenario desconocido en el archivo: ${s.meta.scenarioId}.`);
  // the floorplan, scenario, check-in configuration and C09 script of the file are compared by HASH with this version's
  // (SessionReplay refuses a mismatch and declares what it could not verify)
  return { replay: new SessionReplay(s, PLAN, scenario, scenario.checkinId ? CHECKIN : undefined, C09_SCRIPT), scenario };
}

export function ReplayApp() {
  const [loaded, setLoaded] = useState<{ replay: SessionReplay; scenario: Scenario; name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const camera = useMissionUi((s) => s.camera);
  const poses = useRef<PoseSource>({ passenger: { position: { x: 0, y: 0 }, heading: 0 }, robot: { position: { x: 0, y: 0 }, heading: 0 } });
  const tRef = useRef(0); tRef.current = t;

  const frame: ReplayFrame | null = useMemo(() => (loaded ? loaded.replay.at(t) : null), [loaded, t]);
  useEffect(() => {
    if (!frame) return;
    useMissionUi.getState().setSnap(frame.snapshot);
    poses.current.robot = { position: frame.snapshot.robot.position, heading: frame.snapshot.robot.heading };
    poses.current.passenger = { position: frame.snapshot.passenger.position, heading: frame.snapshot.passenger.heading };
  }, [frame]);
  // playback on the real clock × speed; stops at the end
  useEffect(() => {
    if (!playing || !loaded) return;
    let last = performance.now(), raf = 0;
    const tick = (now: number) => { const next = Math.min(loaded.replay.duration, tRef.current + (now - last) * speed); last = now; setT(next); if (next >= loaded.replay.duration) { setPlaying(false); return; } raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, loaded]);
  useEffect(() => { useMissionUi.getState().setCamera('observeRobot'); }, []);
  useEffect(() => {
    (window as unknown as { __hriReplay: unknown }).__hriReplay = loaded ? { duration: loaded.replay.duration, at: (ms: number) => loaded.replay.at(ms), seek: (ms: number) => setT(Math.max(0, Math.min(loaded.replay.duration, ms))), frame: () => loaded.replay.at(tRef.current), marks: loaded.replay.marks } : null;
  }, [loaded]);

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    try { const r = load(await f.text()); setLoaded({ ...r, name: f.name }); setT(0); setPlaying(false); setError(null); } catch (e) { setError((e as Error).message); setLoaded(null); }
  };
  const marks = loaded?.replay.marks ?? [];
  const jump = (dir: 1 | -1) => { const next = dir === 1 ? marks.find((m) => m.t > t + 1) : [...marks].reverse().find((m) => m.t < t - 1); if (next) setT(next.t); };
  const snap = frame?.snapshot ?? null;
  const checkin = loaded?.scenario.checkinId ? CHECKIN : undefined;
  const events = loaded?.replay.events ?? [];

  return (
    <div className="app replay" data-testid="replay">
      <header className="replay-bar">
        <b>Reproducción de sesiones</b>
        <label className="replay-file">Archivo de sesión (JSON) <input type="file" accept="application/json,.json" data-testid="replay-file" onChange={(e) => void onFile(e.target.files?.[0])} /></label>
        {loaded && <span className="session-tag" data-testid="replay-session">{loaded.replay.session.meta.sessionId}</span>}
        {loaded && <span className="meta">{loaded.name} · {loaded.replay.session.schema} · {loaded.replay.session.meta.appVersion} · build {loaded.replay.session.meta.build?.commit?.slice(0, 7) ?? 'desconocido'}{loaded.replay.session.meta.automatedTest ? ' · prueba automática' : ''}</span>}
        {error && <p className="warn" role="alert" data-testid="replay-error">{error}</p>}
        {loaded && loaded.replay.compat.notes.map((n, i) => <p key={i} className="warn" role="status" data-testid="replay-compat">{n}</p>)}{loaded && <ReplayGraphicsNotice graphics={loaded.replay.session.meta.graphics} t={t} />}
      </header>
      {loaded && frame && snap && <>
        <div className="replay-controls" role="group" aria-label="Controles de reproducción">
          <button onClick={() => setPlaying((p) => !p)} className="primary" data-testid="replay-play" aria-pressed={playing}>{playing ? 'Pausa' : 'Reproducir'}</button>
          <button onClick={() => jump(-1)} data-testid="replay-prev">◀ Evento anterior</button>
          <button onClick={() => jump(1)} data-testid="replay-next">Evento siguiente ▶</button>
          <label>Velocidad <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} data-testid="replay-speed">{SPEEDS.map((s) => <option key={s} value={s}>×{s}</option>)}</select></label>
          <label className="replay-slider">Instante <input type="range" min={0} max={loaded.replay.duration} step={10} value={t} onChange={(e) => { setPlaying(false); setT(Number(e.target.value)); }} data-testid="replay-slider" aria-valuetext={fmt(t)} /></label>
          <output data-testid="replay-time" data-t={Math.round(t)}>{fmt(t)} / {fmt(loaded.replay.duration)}</output>
          <button onClick={() => useMissionUi.getState().setCamera(camera === 'firstPerson' ? 'observeRobot' : 'firstPerson')} data-testid="replay-camera">{camera === 'firstPerson' ? 'Vista isométrica' : 'Vista del pasajero'}</button>
        </div>
        <div className="replay-main">
          <div className="app passenger replay-stage" data-testid="replay-stage" data-kiosk={snap.kiosk} data-robot={snap.robot.state} data-attempt={snap.attempt.attempt} data-status={snap.attempt.status}>
            <Canvas dpr={ENHANCED_DPR} shadows={ENHANCED_SHADOWS} gl={{ antialias: true, preserveDrawingBuffer: true }} camera={{ fov: 70, near: 0.05, far: 400, position: [21, 1.6, 55] }}>
              <color attach="background" args={['#eef1f4']} />
              {camera !== 'firstPerson' && <><OrthographicCamera makeDefault position={[PLAN.width / 2 + 60, 70, PLAN.height / 2 + 60]} zoom={Math.min(9, 800 / PLAN.width)} near={-500} far={1000} /><MapControls target={[PLAN.width / 2, 0, PLAN.height / 2]} enableRotate={false} /></>}
              <ReplayGraphicsScene graphics={loaded.replay.session.meta.graphics} t={t} checkin={checkin} showRoof={camera === 'firstPerson'} />{/* P-4: the RECORDED graphics profile and its fallbacks */}
              <RobotActor pose={() => ({ x: poses.current.robot.position.x, y: poses.current.robot.position.y, heading: poses.current.robot.heading })} look={snap ? robotLookFor(snap) : IDLE_LOOK} />
              {camera !== 'firstPerson' && <PassengerAvatar pose={() => ({ x: poses.current.passenger.position.x, y: poses.current.passenger.position.y, heading: poses.current.passenger.heading })} />}
              {camera === 'firstPerson' && <CameraRig sim={poses.current} />}
            </Canvas>
            <div className="hud">
              <TaskCard sim={{ acceptTask: () => undefined }} scenario={loaded.scenario} taskId={snap.attempt.taskId ?? loaded.scenario.tasks[0]!.id} participant={snap.meta.participantCode} act={() => undefined} trap={false} />
              <Kiosk run={() => undefined} manageFocus={false} />
            </div>
          </div>
          <aside className="replay-panel">
            <h2>Instante reconstruido</h2>
            <dl className="stats" data-testid="replay-frame" data-pose-fidelity={frame.fidelity.pose}>
              <dt>Intento</dt><dd>{snap.attempt.attempt} · {snap.attempt.status}{snap.attempt.outcome ? ` · ${snap.attempt.outcome}` : ''} · errores {snap.attempt.errors} · ayudas {snap.attempt.helps}</dd>
              <dt>Robot</dt><dd>{snap.robot.state} · ({snap.robot.position.x.toFixed(2)}, {snap.robot.position.y.toFixed(2)})</dd>
              <dt>Pasajero</dt><dd>({snap.passenger.position.x.toFixed(2)}, {snap.passenger.position.y.toFixed(2)}) · zona {snap.passenger.inZoneOf ?? '—'}</dd>
              <dt>Pantalla del robot</dt><dd>{snap.kiosk}</dd>
              <dt>Textos del panel</dt><dd data-testid="replay-texts">{frame.fidelity.texts === 'exact' ? 'exactos (versión con los mismos textos)' : 'de la versión actual; no comprobados para la versión del archivo'}</dd>
              <dt>Poses</dt><dd>{FIDELITY[frame.fidelity.pose]}</dd>
              <dt>Distancia restante</dt><dd>{FIDELITY[frame.fidelity.remaining]}{frame.fidelity.remaining === 'estimated' ? ' (línea recta hasta la parada)' : ''}</dd>
              <dt>Ruta planificada</dt><dd>{FIDELITY[frame.fidelity.route]}</dd>
              <dt>Temporizador de espera</dt><dd>{FIDELITY[frame.fidelity.arrival]}</dd>
            </dl>
            <MiniMap snap={snap} checkin={checkin} />
            <h3>Eventos</h3>
            <ul className="events replay-events" data-testid="replay-events">
              {events.map((e, i) => <li key={e.seq} className={i === frame.eventIndex ? 'current' : i > frame.eventIndex ? 'future' : undefined}><button onClick={() => { setPlaying(false); setT(e.t_elapsed); }} data-testid="replay-event" data-seq={e.seq}><code>{fmt(e.t_elapsed)}</code> <b className={`actor-${e.actor}`}>{e.type}</b></button></li>)}
            </ul>
          </aside>
        </div>
      </>}
      {!loaded && !error && <p className="replay-empty">Elige un archivo JSON exportado desde la vista del investigador. La reproducción es local: el archivo no sale del navegador.</p>}
    </div>
  );
}
