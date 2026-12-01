// Researcher view (separate tab, ?view=researcher): isometric 3D + 2D map + attempt state + moderator controls + export.
// Receives snapshots from the passenger tab over a local BroadcastChannel; never shown to the participant.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrthographicCamera, MapControls, Line } from '@react-three/drei';
import { PLAN } from '../../data/mission.ts';
import { Terminal } from '../../scene/Terminal.tsx';
import { RobotActor, PassengerAvatar } from '../../scene/Actors.tsx';
import { openChannel, downloadJson, type ChannelMsg } from '../shared/channel.ts';
import type { Snapshot } from '../../sim/mission/mission.ts';
import type { SimEvent } from '../../sim/events/eventLog.ts';
import { counterLabel } from '../shared/kioskCopy.ts';

const fmt = (ms: number | null) => (ms === null ? '—' : `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}.${String(Math.floor(ms % 1000)).padStart(3, '0')}`);

function MiniMap({ snap }: { snap: Snapshot | null }) {
  const S = 4;
  return (
    <svg viewBox={`0 0 ${PLAN.width * S} ${PLAN.height * S}`} className="minimap" role="img" aria-label="Mapa 2D del sector">
      <rect width={PLAN.width * S} height={PLAN.height * S} fill="#f6f7f8" />
      {PLAN.elements.filter((e) => ['wall', 'glass', 'column', 'island', 'blocked', 'counter', 'poi'].includes(e.type)).map((e) => {
        const s = e.shape, fill = e.type === 'island' ? '#c9d2dc' : e.type === 'counter' ? '#2f6fdb' : e.type === 'column' ? '#f2c14e' : e.type === 'glass' ? '#9ec9e2' : e.type === 'poi' ? '#4caf50' : '#9aa1aa';
        return s.kind === 'rect' ? <rect key={e.id} x={s.x * S} y={s.y * S} width={s.w * S} height={s.h * S} fill={fill} /> : s.kind === 'circle' ? <circle key={e.id} cx={s.cx * S} cy={s.cy * S} r={s.r * S} fill={fill} /> : null;
      })}
      {PLAN.waitZones.map((w) => w.shape.kind === 'circle' && <circle key={w.id} cx={w.shape.cx * S} cy={w.shape.cy * S} r={w.shape.r * S} fill={snap?.attempt.targetCounterId === w.counterId ? 'rgba(46,157,87,.35)' : 'rgba(47,111,219,.15)'} stroke="#2f6fdb" />)}
      <circle cx={PLAN.start.position.x * S} cy={PLAN.start.position.y * S} r={PLAN.start.radius * S} fill="rgba(224,102,58,.25)" stroke="#e0663a" />
      <text x={PLAN.start.position.x * S + 6} y={PLAN.start.position.y * S + 16} fontSize="12">START-1</text>
      {snap && snap.robot.path.length > 1 && <polyline points={snap.robot.path.map((p) => `${p.x * S},${p.y * S}`).join(' ')} fill="none" stroke="#2e9d57" strokeWidth="2" strokeDasharray="6 4" />}
      {snap && <g data-testid="map-robot"><circle cx={snap.robot.position.x * S} cy={snap.robot.position.y * S} r={7} fill="#2f6fdb" stroke="#fff" strokeWidth="2" /><line x1={snap.robot.position.x * S} y1={snap.robot.position.y * S} x2={(snap.robot.position.x + Math.cos(snap.robot.heading) * 2) * S} y2={(snap.robot.position.y + Math.sin(snap.robot.heading) * 2) * S} stroke="#2f6fdb" strokeWidth="3" /></g>}
      {snap && <g data-testid="map-passenger"><circle cx={snap.passenger.position.x * S} cy={snap.passenger.position.y * S} r={6} fill="#e0663a" stroke="#fff" strokeWidth="2" /><line x1={snap.passenger.position.x * S} y1={snap.passenger.position.y * S} x2={(snap.passenger.position.x + Math.cos(snap.passenger.heading) * 2) * S} y2={(snap.passenger.position.y + Math.sin(snap.passenger.heading) * 2) * S} stroke="#e0663a" strokeWidth="3" /></g>}
    </svg>
  );
}

export function ResearcherApp() {
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [events, setEvents] = useState<SimEvent[]>([]);
  const [lastSeen, setLastSeen] = useState(0);
  const [, tick] = useState(0);
  const snapRef = useRef<Snapshot | null>(null);
  const chan = useRef<ReturnType<typeof openChannel> | null>(null);
  useEffect(() => {
    chan.current = openChannel((m: ChannelMsg) => {
      if (m.kind === 'snapshot') { snapRef.current = m.snap; setSnap(m.snap); setLastSeen(Date.now()); }
      if (m.kind === 'events') setEvents((prev) => { const seen = new Set(prev.map((e) => e.seq)); return [...prev, ...m.events.filter((e) => !seen.has(e.seq))].sort((a, b) => a.seq - b.seq); });
      if (m.kind === 'export') downloadJson(`airport-hri-lab_${m.session.meta.participantCode}_${m.session.meta.createdAt.replace(/[:.]/g, '-')}.json`, m.session);
    });
    chan.current.post({ kind: 'hello' });
    const iv = window.setInterval(() => tick((n) => n + 1), 1000);
    return () => { chan.current?.close(); window.clearInterval(iv); };
  }, []);
  const cmd = (c: 'help' | 'abandon' | 'reset' | 'export', note?: string) => chan.current?.post({ kind: 'command', cmd: c, note });
  const connected = Date.now() - lastSeen < 2000;
  const a = snap?.attempt;
  const robotArrived = snap?.robot.state === 'arrived';
  const timeOnTask = a && a.acceptedAt !== null ? (a.closedAt ?? snap!.t) - a.acceptedAt : null;
  const center = useMemo(() => [PLAN.width / 2, 0, PLAN.height / 2] as [number, number, number], []);

  return (
    <div className="app researcher">
      <div className="researcher-3d">
        <Canvas dpr={[1, 2]} gl={{ antialias: true, preserveDrawingBuffer: true }}>
          <color attach="background" args={['#eef1f4']} />
          <OrthographicCamera makeDefault position={[center[0] + 60, 70, center[2] + 60]} zoom={9} near={-500} far={1000} />
          <MapControls target={center} enableRotate={false} />
          <Terminal plan={PLAN} showRoof={false} />
          {snap && <RobotActor pose={() => ({ x: snapRef.current!.robot.position.x, y: snapRef.current!.robot.position.y, heading: snapRef.current!.robot.heading })} state={snap.robot.state} screen={snap.kiosk} counter={snap.attempt.guideRequestedFor ?? snap.attempt.selectedCounterId} />}
          {snap && <PassengerAvatar pose={() => ({ x: snapRef.current!.passenger.position.x, y: snapRef.current!.passenger.position.y, heading: snapRef.current!.passenger.heading })} />}
          {snap && snap.robot.path.length > 1 && <Line points={snap.robot.path.map((p) => [p.x, 0.05, p.y] as [number, number, number])} color="#2e9d57" lineWidth={3} dashed dashSize={0.8} gapSize={0.5} />}
          <mesh position={[PLAN.start.position.x, 0.02, PLAN.start.position.y]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[PLAN.start.radius, 32]} /><meshBasicMaterial color="#e0663a" transparent opacity={0.5} /></mesh>
        </Canvas>
        <div className="researcher-badge">Vista del investigador · no mostrar al participante · isométrica</div>
      </div>
      <aside className="researcher-panel">
        <p className={connected ? 'conn ok' : 'conn'} data-testid="conn">{connected ? 'Conectado a la vista del pasajero' : 'Esperando a la vista del pasajero (abre la app sin ?view=researcher en otra pestaña)'}</p>
        {snap && a && <>
          <h2>Intento {a.attempt} · {a.taskId ?? 'sin tarea'} · objetivo {counterLabel(a.targetCounterId) || '—'}</h2>
          <dl className="stats" data-testid="attempt-state" data-status={a.status} data-outcome={a.outcome ?? ''}>
            <dt>Estado del intento</dt><dd>{a.status === 'not_started' ? 'sin empezar' : a.status === 'open' ? 'ABIERTO' : `cerrado · ${a.outcome}`}</dd>
            <dt>Tiempo en tarea</dt><dd>{fmt(timeOnTask)}</dd>
            <dt>Errores · ayudas</dt><dd>{a.errors} · {a.helps}</dd>
            <dt>Robot</dt><dd data-testid="robot-state">{snap.robot.state} · {snap.robot.speed.toFixed(2)} m/s · quedan {snap.robot.remaining.toFixed(1)} m · pantalla {snap.kiosk}</dd>
            <dt>Pasajero</dt><dd data-testid="passenger-pos">({snap.passenger.position.x.toFixed(1)}, {snap.passenger.position.y.toFixed(1)}) · zona {snap.passenger.inZoneOf ?? '—'}</dd>
            <dt>Robot ↔ pasajero</dt><dd data-testid="robot-passenger-distance">{snap.distances.robotToPassenger.toFixed(1)} m</dd>
            <dt>Pasajero → zona objetivo</dt><dd>{snap.distances.passengerToTargetZone === null ? '—' : `${snap.distances.passengerToTargetZone.toFixed(1)} m`}</dd>
          </dl>
          {robotArrived && a.status === 'open' && <p className="warn" data-testid="robot-arrived-open">El robot ha llegado; el pasajero no está en la zona. El intento sigue abierto.</p>}
          <div className="mod-buttons">
            <button onClick={() => cmd('help', 'moderator help')} disabled={a.status !== 'open'}>Marcar ayuda</button>
            <button onClick={() => cmd('abandon')} disabled={a.status !== 'open'}>Marcar abandono</button>
            <button onClick={() => cmd('reset')}>Reiniciar intento</button>
            <button onClick={() => cmd('export')} className="primary">Exportar JSON</button>
          </div>
          <p className="meta">Sesión {snap.meta.participantCode} · {snap.meta.sessionType} · ×{snap.meta.simSpeed} · floorplan {snap.meta.floorplanHash.slice(0, 10)}… · app {snap.meta.appVersion}</p>
        </>}
        <MiniMap snap={snap} />
        <h3>Eventos</h3>
        <ol className="events" data-testid="events">
          {events.slice(-60).reverse().map((e) => <li key={e.seq}><code>{fmt(e.t_elapsed)}</code> <b className={`actor-${e.actor}`}>{e.type}</b> <span>{Object.keys(e.data).length ? JSON.stringify(e.data) : ''}</span></li>)}
        </ol>
      </aside>
    </div>
  );
}
