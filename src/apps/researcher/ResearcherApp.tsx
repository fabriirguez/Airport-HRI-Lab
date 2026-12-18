// Researcher view (separate tab, ?view=researcher): isometric 3D + 2D map + attempt state + moderator controls + export.
// Receives snapshots from the passenger tab over a local BroadcastChannel; never shown to the participant.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrthographicCamera, MapControls, Line } from '@react-three/drei';
import { PLAN, CHECKIN, SCENARIOS } from '../../data/mission.ts';
import { Terminal } from '../../scene/Terminal.tsx';
import { RobotActor, PassengerAvatar } from '../../scene/Actors.tsx';
import { StaticBatch } from '../../scene/StaticBatch.tsx';
import { RenderInfoProbe } from '../../scene/RenderInfoProbe.tsx'; import { FrameProbe, frameProbeRequested } from '../../scene/enhanced/FrameProbe.tsx'; import { ENHANCED_PILOT, ENHANCED_DPR, EnhancedPilotScene } from '../shared/enhancedPilot.tsx'; import { GraphicsCoherence } from '../shared/graphicsSession.tsx'; // Enhanced G.1/G.2 (pilot section only with ?enhanced=pilot): complete-frame probe only with ?probe=frame (same line: the line anchors cited by docs/ARCHITECTURE.md stay valid)
import { openChannel, downloadJson, downloadText, type ChannelMsg, type ModeratorCmd } from '../shared/channel.ts';
import { sessionCsvFiles } from '../../sim/export/csv.ts';
import { buildLabel } from '../../sim/build/buildInfo.ts';
import { bindingReducer, initialBinding, activeIgnored, STALE_MS, type Binding } from '../shared/session.ts';
import { arrivalNotice } from '../shared/arrivalNotice.ts';
import { noteSnapshotReceived, noteEventsReceived, noteNoticeShown } from '../shared/researcherTiming.ts';
import type { Snapshot, ExportedSession } from '../../sim/mission/mission.ts';
import type { SimEvent } from '../../sim/events/eventLog.ts';
import { labelOf, placeForNotice } from '../shared/kioskCopy.ts';
import { robotLookFor } from '../shared/robotLook.ts';

/** Static batching of the terminal (M-7). `?batch=off` renders the unbatched scene: only for the parity test. */
const BATCH = new URLSearchParams(location.search).get('batch') !== 'off';
const fmt = (ms: number | null) => (ms === null ? '—' : `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}.${String(Math.floor(ms % 1000)).padStart(3, '0')}`);

export function MiniMap({ snap, checkin }: { snap: Snapshot | null; checkin?: typeof CHECKIN }) {
  const S = 4;
  const target = snap?.attempt.targetCounterId ?? null, requested = snap?.attempt.guideRequestedFor ?? null;
  return (
    <svg viewBox={`0 0 ${PLAN.width * S} ${PLAN.height * S}`} className="minimap" role="img" aria-label="Mapa 2D del sector">
      <rect width={PLAN.width * S} height={PLAN.height * S} fill="#f6f7f8" />
      {PLAN.elements.filter((e) => ['wall', 'glass', 'column', 'island', 'blocked', 'counter', 'poi'].includes(e.type)).map((e) => {
        const s = e.shape, fill = e.type === 'island' ? '#c9d2dc' : e.type === 'counter' ? '#2f6fdb' : e.type === 'column' ? '#f2c14e' : e.type === 'glass' ? '#9ec9e2' : e.type === 'poi' ? '#4caf50' : '#9aa1aa';
        return s.kind === 'rect' ? <rect key={e.id} x={s.x * S} y={s.y * S} width={s.w * S} height={s.h * S} fill={fill} /> : s.kind === 'circle' ? <circle key={e.id} cx={s.cx * S} cy={s.cy * S} r={s.r * S} fill={fill} /> : null;
      })}
      {checkin?.obstacles.map((o) => o.shape.kind === 'rect' && <rect key={o.id} x={o.shape.x * S} y={o.shape.y * S} width={Math.max(2, o.shape.w * S)} height={Math.max(2, o.shape.h * S)} fill="#6d7882" />)}
      {/* real wait zone of every destination of the session (block queue or individual desk); the task's zone is highlighted */}
      {(snap ? snap.destinations.map((d) => ({ id: d.counterId, zoneId: d.waitZone.id, shape: d.waitZone.shape, short: d.short })) : PLAN.waitZones.map((w) => ({ id: w.counterId, zoneId: w.id, shape: w.shape, short: w.counterId.replace('CK-', '') }))).map((z) => z.shape.kind === 'circle' && (
        <g key={z.id} data-testid="map-zone" data-id={z.id} data-zone={z.zoneId} data-target={z.id === target ? 'yes' : 'no'} data-requested={z.id === requested ? 'yes' : 'no'}>
          <circle cx={z.shape.cx * S} cy={z.shape.cy * S} r={z.shape.r * S} fill={z.id === target ? 'rgba(46,157,87,.45)' : 'rgba(47,111,219,.12)'} stroke={z.id === target ? '#2e9d57' : z.id === requested ? '#e0663a' : '#2f6fdb'} strokeWidth={z.id === target || z.id === requested ? 3 : 1} />
          {z.id === target && <text x={z.shape.cx * S + z.shape.r * S + 3} y={z.shape.cy * S + 4} fontSize="11" fontWeight="700" fill="#1f7a43">{z.short}</text>}
        </g>
      ))}
      <circle cx={PLAN.start.position.x * S} cy={PLAN.start.position.y * S} r={PLAN.start.radius * S} fill="rgba(224,102,58,.25)" stroke="#e0663a" />
      <text x={PLAN.start.position.x * S + 6} y={PLAN.start.position.y * S + 16} fontSize="12">START-1</text>
      {snap && snap.robot.path.length > 1 && <polyline points={snap.robot.path.map((p) => `${p.x * S},${p.y * S}`).join(' ')} fill="none" stroke="#2e9d57" strokeWidth="2" strokeDasharray="6 4" />}
      {snap && <g data-testid="map-robot"><circle cx={snap.robot.position.x * S} cy={snap.robot.position.y * S} r={7} fill="#2f6fdb" stroke="#fff" strokeWidth="2" /><line x1={snap.robot.position.x * S} y1={snap.robot.position.y * S} x2={(snap.robot.position.x + Math.cos(snap.robot.heading) * 2) * S} y2={(snap.robot.position.y + Math.sin(snap.robot.heading) * 2) * S} stroke="#2f6fdb" strokeWidth="3" /></g>}
      {snap && <g data-testid="map-passenger"><circle cx={snap.passenger.position.x * S} cy={snap.passenger.position.y * S} r={6} fill="#e0663a" stroke="#fff" strokeWidth="2" /><line x1={snap.passenger.position.x * S} y1={snap.passenger.position.y * S} x2={(snap.passenger.position.x + Math.cos(snap.passenger.heading) * 2) * S} y2={(snap.passenger.position.y + Math.sin(snap.passenger.heading) * 2) * S} stroke="#e0663a" strokeWidth="3" /></g>}
    </svg>
  );
}

interface SessionRecord { sessionId: string; events: SimEvent[]; lastSnap: Snapshot | null; final: ExportedSession | null }

export function ResearcherApp() {
  const [binding, setBinding] = useState<Binding>(initialBinding);
  const [sessions, setSessions] = useState<Record<string, SessionRecord>>({});
  const [showAll, setShowAll] = useState(false);
  const [lastResult, setLastResult] = useState<string>('');
  const [, tick] = useState(0);
  const bindingRef = useRef<Binding>(initialBinding);
  const snapRef = useRef<Snapshot | null>(null);
  const pending = useRef<Map<string, ModeratorCmd>>(new Map());
  /** format requested for each export command (the command result arrives before the exported session) */
  const exportFormat = useRef<Map<string, 'json' | 'csv-events' | 'csv-poses' | 'csv-attempts' | 'csv-turns'>>(new Map());
  const chan = useRef<ReturnType<typeof openChannel> | null>(null);

  useEffect(() => {
    const upsert = (id: string, f: (r: SessionRecord) => SessionRecord) =>
      setSessions((all) => ({ ...all, [id]: f(all[id] ?? { sessionId: id, events: [], lastSnap: null, final: null }) }));
    const bind = (input: Parameters<typeof bindingReducer>[1]) => { bindingRef.current = bindingReducer(bindingRef.current, input); setBinding(bindingRef.current); };
    chan.current = openChannel((m: ChannelMsg) => {
      const now = Date.now();
      if (m.kind === 'snapshot') {
        noteSnapshotReceived(m.snap, m.sentAt ?? null, now);
        bind({ kind: 'snapshot', sessionId: m.sessionId, now });
        upsert(m.sessionId, (r) => ({ ...r, lastSnap: m.snap }));
        if (bindingRef.current.boundId === m.sessionId) snapRef.current = m.snap;
      }
      if (m.kind === 'events') { noteEventsReceived(m.events, now); upsert(m.sessionId, (r) => { const seen = new Set(r.events.map((e) => e.seq)); return { ...r, events: [...r.events, ...m.events.filter((e) => !seen.has(e.seq))].sort((a, b) => a.seq - b.seq) }; }); }
      if (m.kind === 'bye') { bind({ kind: 'bye', sessionId: m.sessionId, now }); upsert(m.sessionId, (r) => ({ ...r, final: m.session, events: m.session.events })); }
      if (m.kind === 'command_result' && pending.current.has(m.commandId)) {
        const cmd = pending.current.get(m.commandId)!; pending.current.delete(m.commandId);
        setLastResult(m.status === 'applied' ? `Orden «${cmd}» aplicada a ${m.sessionId}.` : `Orden «${cmd}» rechazada por ${m.sessionId}: ${m.reason}.`);
      }
      if (m.kind === 'export' && m.sessionId === bindingRef.current.boundId) {
        const fmt = exportFormat.current.get(m.commandId) ?? 'json'; exportFormat.current.delete(m.commandId);
        if (fmt === 'json') downloadJson(`airport-hri-lab_${m.session.meta.participantCode}_${m.sessionId}.json`, m.session);
        else { const f = sessionCsvFiles(m.session)[fmt === 'csv-events' ? 0 : fmt === 'csv-poses' ? 1 : fmt === 'csv-attempts' ? 2 : 3]; if (f) downloadText(f.name, f.csv, 'text/csv;charset=utf-8'); }
      }
    });
    chan.current.post({ kind: 'hello' });
    const iv = window.setInterval(() => tick((n) => n + 1), 1000);
    return () => { chan.current?.close(); window.clearInterval(iv); };
  }, []);

  const boundId = binding.boundId;
  const bound = boundId ? sessions[boundId] : undefined;
  const snap = bound?.lastSnap ?? null;
  const a = snap?.attempt;
  const now = Date.now();
  const connected = !!boundId && !binding.ended && now - binding.lastSeen <= STALE_MS;
  const boundGone = !!boundId && !connected; // closed/reloaded (bye) or silent: its data must stay downloadable here
  const ignored = activeIgnored(binding, now);
  const archived = Object.values(sessions).filter((r) => r.sessionId !== boundId);
  const cmd = (c: ModeratorCmd, note?: string, format: 'json' | 'csv-events' | 'csv-poses' | 'csv-attempts' | 'csv-turns' = 'json') => {
    if (!boundId || !a) return;
    const commandId = crypto.randomUUID();
    pending.current.set(commandId, c);
    if (c === 'export') exportFormat.current.set(commandId, format);
    chan.current?.post({ kind: 'command', commandId, sessionId: boundId, attempt: a.attempt, cmd: c, note });
  };
  const visibleEvents = (bound?.events ?? []).filter((e) => showAll || !a || e.attempt === a.attempt);
  // the terminal decoration follows the SESSION's scenario (isolation between the A/B mission and the check-in scenario)
  const checkin = snap && Object.values(SCENARIOS).find((sc) => sc.id === snap.meta.scenarioId)?.checkinId ? CHECKIN : undefined;
  const notice = snap && a ? arrivalNotice(a.status, snap.arrival, (id) => placeForNotice(snap.destinations, id)) : null;
  const noticeKind = notice?.kind ?? null, attemptNo = a?.attempt ?? null;
  // timing record: the DOM holds the new notice when this runs (before paint)
  useLayoutEffect(() => { noteNoticeShown(noticeKind, attemptNo, snapRef.current?.t ?? null); }, [noticeKind, attemptNo]);
  const timeOnTask = a && a.acceptedAt !== null ? (a.closedAt ?? snap!.t) - a.acceptedAt : null;
  const center = useMemo(() => [PLAN.width / 2, 0, PLAN.height / 2] as [number, number, number], []);
  const downloadArchived = (r: SessionRecord) => downloadJson(
    `airport-hri-lab_${r.final?.meta.participantCode ?? 'unknown'}_${r.sessionId}${r.final ? '' : '_PARCIAL-solo-eventos'}.json`,
    r.final ?? { schema: 'airport-hri-lab/partial-events@0.1', sessionId: r.sessionId, note: 'La ventana del pasajero se cerró sin entregar la sesión completa; solo contiene los eventos recibidos por la vista del investigador.', events: r.events },
  );

  return (
    <div className="app researcher">
      <div className="researcher-3d">
        <Canvas dpr={ENHANCED_DPR} gl={{ antialias: true, preserveDrawingBuffer: true }}>
          <color attach="background" args={['#eef1f4']} />
          <OrthographicCamera makeDefault position={[center[0] + 60, 70, center[2] + 60]} zoom={Math.min(9, 800 / PLAN.width)} near={-500} far={1000} />
          <MapControls target={center} enableRotate={false} />
          <RenderInfoProbe name="researcher" />{frameProbeRequested(location.search) && <FrameProbe name="researcher" />}
          {ENHANCED_PILOT ? <EnhancedPilotScene key={checkin ? 'checkin' : 'plain'} checkin={checkin} showRoof={false} /> : BATCH ? <StaticBatch key={checkin ? 'checkin' : 'plain'}><Terminal plan={PLAN} checkin={checkin} showRoof={false} /></StaticBatch> : <Terminal plan={PLAN} checkin={checkin} showRoof={false} />}
          {snap && <RobotActor pose={() => ({ x: snapRef.current!.robot.position.x, y: snapRef.current!.robot.position.y, heading: snapRef.current!.robot.heading })} look={robotLookFor(snap)} />}
          {snap && <PassengerAvatar pose={() => ({ x: snapRef.current!.passenger.position.x, y: snapRef.current!.passenger.position.y, heading: snapRef.current!.passenger.heading })} />}
          {snap && snap.robot.path.length > 1 && <Line points={snap.robot.path.map((p) => [p.x, 0.05, p.y] as [number, number, number])} color="#2e9d57" lineWidth={3} dashed dashSize={0.8} gapSize={0.5} />}
          <mesh position={[PLAN.start.position.x, 0.02, PLAN.start.position.y]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[PLAN.start.radius, 32]} /><meshBasicMaterial color="#e0663a" transparent opacity={0.5} /></mesh>
        </Canvas>
        <div className="researcher-badge">Vista del investigador · no mostrar al participante · isométrica</div>
      </div>
      <aside className="researcher-panel">
        <p className={connected ? 'conn ok' : 'conn'} data-testid="conn" data-session={boundId ?? ''}>
          {connected ? <>Conectado a la sesión <span className="session-tag" data-testid="bound-session">{boundId}</span></> : boundId ? (binding.ended ? <>Sesión <span className="session-tag">{boundId}</span> cerrada (ventana del pasajero cerrada o recargada)</> : <>Sesión <span className="session-tag">{boundId}</span> sin señal (ventana del pasajero oculta o detenida)</>) : 'Esperando a la vista del pasajero (abre la app sin ?view=researcher en otra ventana)'}
        </p>
        {boundGone && bound && <div className="notice" data-testid="session-closed" data-complete={bound.final ? 'yes' : 'no'}>
          <p>{binding.ended
            ? <>La ventana del pasajero se cerró. {bound.final ? 'Se recibió la sesión completa al cerrarse.' : 'No llegó la sesión completa; solo están los eventos recibidos.'}</>
            : <>La ventana del pasajero no emite desde hace más de {STALE_MS / 1000} s. Puedes descargar lo recibido hasta ahora.</>}</p>
          <button className="primary" data-testid="download-last-session" onClick={() => downloadArchived(bound)}>{bound.final ? 'Descargar la última sesión' : 'Descargar eventos recibidos (parcial)'}</button>
        </div>}
        {binding.switches.length > 0 && <p className="notice" data-testid="session-switch">Nueva sesión vinculada: {binding.switches.at(-1)!.to}. La anterior ({binding.switches.at(-1)!.from}) {binding.switches.at(-1)!.reason === 'closed' ? 'se cerró o recargó' : 'dejó de emitir'}; está en «Sesiones anteriores».</p>}
        {ignored.length > 0 && <p className="warn" data-testid="ignored-sessions">Otra ventana de pasajero ({ignored.join(', ')}) está emitiendo y se ignora.</p>}
        {snap && a && <>
          <h2>Intento {a.attempt} · {a.taskId ?? 'sin tarea'} · objetivo {labelOf(snap.destinations, a.targetCounterId, 'place') || '—'}</h2>
          <dl className="stats" data-testid="attempt-state" data-status={a.status} data-outcome={a.outcome ?? ''} data-attempt={a.attempt}>
            <dt>Estado del intento</dt><dd>{a.status === 'not_started' ? 'sin empezar' : a.status === 'open' ? 'ABIERTO' : `cerrado · ${a.outcome}`}</dd>
            <dt>Tiempo en tarea (sim.)</dt><dd>{fmt(timeOnTask)}</dd>
            <dt>Último destino pedido</dt><dd>{labelOf(snap.destinations, a.guideRequestedFor, 'place') || '—'}</dd>
            <dt>Errores · ayudas</dt><dd>{a.errors} · {a.helps}</dd>
            <dt>Robot</dt><dd data-testid="robot-state">{snap.robot.state} · {snap.robot.speed.toFixed(2)} m/s · quedan {snap.robot.remaining.toFixed(1)} m · pantalla {snap.kiosk}</dd>
            <dt>Condiciones</dt><dd data-testid="conditions" data-following={snap.meta.conditions?.following ?? 'unknown'} data-collisions={snap.meta.conditions?.collisions ?? 'unknown'}>seguimiento {snap.meta.conditions?.following === 'adaptive' ? 'adaptativo' : 'fijo'} · colisiones {snap.meta.conditions?.collisions === 'on' ? 'activadas' : 'desactivadas'}</dd><GraphicsCoherence graphics={snap.meta.graphics} />
            <dt>Control</dt><dd data-testid="control" data-control={snap.meta.conditions?.control ?? 'unknown'}>{snap.meta.conditions?.control === 'wizard' ? `Mago de Oz (C09) · voz simulada: petición oral, respuesta escrita · turno ${snap.wizard?.turn ?? 0}` : 'guionizado por pantalla'}{snap.meta.automatedTest ? ' · prueba automática' : ''}</dd>
            <dt>Atajos de una tecla</dt><dd data-testid="shortcuts" data-shortcuts={snap.input?.singleKeyShortcuts ?? 'unknown'}>{snap.input?.singleKeyShortcuts === 'off' ? 'desactivados' : snap.input?.singleKeyShortcuts === 'on' ? 'activados' : 'desconocido'}{snap.meta.input && snap.input && snap.meta.input.singleKeyShortcuts !== snap.input.singleKeyShortcuts ? ` (al empezar: ${snap.meta.input.singleKeyShortcuts === 'on' ? 'activados' : 'desactivados'})` : ''}</dd>
            {snap.follow?.mode === 'adaptive' && <><dt>Seguimiento</dt><dd data-testid="follow-status">{snap.robot.state === 'waiting_passenger' ? (snap.follow.recovered ? 'esperando · distancia recuperada, pendiente de «Reanudar»' : `esperando · recuperación ${(snap.follow.recoveryMs / 1000).toFixed(1).replace('.', ',')} s`) : `separación sostenida ${(snap.follow.separationMs / 1000).toFixed(1).replace('.', ',')} s`}</dd></>}
            <dt>Pasajero</dt><dd data-testid="passenger-pos">({snap.passenger.position.x.toFixed(1)}, {snap.passenger.position.y.toFixed(1)}) · zona {snap.passenger.inZoneOf ?? '—'}</dd>
            <dt>Robot ↔ pasajero</dt><dd data-testid="robot-passenger-distance">{snap.distances.robotToPassenger.toFixed(1)} m</dd>
            <dt>Pasajero → zona objetivo</dt><dd>{snap.distances.passengerToTargetZone === null ? '—' : `${snap.distances.passengerToTargetZone.toFixed(1)} m`}</dd>
          </dl>
          {notice && <p className={notice.kind === 'dwelling' ? 'notice' : 'warn'} data-testid="arrival-notice" data-kind={notice.kind}>{notice.text}</p>}
          <div className="mod-buttons">
            <button onClick={() => cmd('help', 'moderator help')} disabled={!connected || a.status !== 'open'}>Marcar ayuda</button>
            <button onClick={() => cmd('abandon')} disabled={!connected || a.status !== 'open'}>Marcar abandono</button>
            <button onClick={() => cmd('reset')} disabled={!connected}>Reiniciar intento</button>
            <button onClick={() => cmd('export')} disabled={!connected} className="primary">Exportar JSON</button>
            <span className="csv-group" role="group" aria-label="Exportar CSV">
              <span className="csv-label">CSV:</span>
              <button onClick={() => cmd('export', undefined, 'csv-events')} disabled={!connected} data-testid="export-csv-events">eventos</button>
              <button onClick={() => cmd('export', undefined, 'csv-poses')} disabled={!connected} data-testid="export-csv-poses">poses</button>
              <button onClick={() => cmd('export', undefined, 'csv-attempts')} disabled={!connected} data-testid="export-csv-attempts">intentos</button>
              {snap?.control.mode === 'wizard' && <button onClick={() => cmd('export', undefined, 'csv-turns')} disabled={!connected} data-testid="export-csv-turns">turnos</button>}
            </span>
          </div>
          {lastResult && <p className="meta" data-testid="command-result">{lastResult}</p>}
          <p className="meta">Sesión {snap.meta.sessionId} · {snap.meta.participantCode} · {snap.meta.sessionType} · ×{snap.meta.simSpeed} · floorplan {snap.meta.floorplanHash.slice(0, 10)}… · app <span data-testid="app-version">{snap.meta.appVersion}</span></p>
          {/* build and effective configuration of THIS session, the same values written to the JSON and CSV exports (block 6) */}
          <p className="meta" data-testid="build-identity" data-commit={snap.meta.build?.commit ?? 'unknown'} data-built-at={snap.meta.build?.builtAtUtc ?? 'unknown'} data-tree-clean={String(snap.meta.build?.treeClean ?? 'unknown')} data-effective-hash={snap.meta.config?.effectiveHash ?? 'unknown'}>
            Compilación {snap.meta.build ? buildLabel(snap.meta.build) : 'desconocida'} · configuración {snap.meta.config ? `${snap.meta.config.effectiveHash.slice(0, 12)}…` : 'desconocida'}
          </p>
        </>}
        <MiniMap snap={snap} checkin={checkin} />
        <h3>Eventos {a && !showAll ? `del intento ${a.attempt}` : 'de la sesión'}</h3>
        <label className="filter"><input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} /> Mostrar todos los intentos de la sesión</label>
        <ol className="events" data-testid="events">
          {visibleEvents.slice(-60).reverse().map((e) => <li key={e.seq}><code>{fmt(e.t_elapsed)}</code> <b className={`actor-${e.actor}`}>{e.type}</b> <span>{Object.keys(e.data).length ? JSON.stringify(e.data) : ''}</span></li>)}
        </ol>
        {archived.length > 0 && <>
          <h3>Sesiones anteriores</h3>
          <ul className="archive" data-testid="archived-sessions">
            {archived.map((r) => <li key={r.sessionId}><span className="session-tag">{r.sessionId}</span> · {r.events.length} eventos · {r.final ? 'sesión completa' : 'parcial (solo eventos recibidos)'} <button onClick={() => downloadArchived(r)}>Descargar</button></li>)}
          </ul>
        </>}
      </aside>
    </div>
  );
}
