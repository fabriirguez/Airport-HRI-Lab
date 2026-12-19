// Inspection view (block 8, F2-2 / R10 / C01): direct access to every catalogued state of the passenger view, for heuristic
// evaluation and standards inspection. `?view=inspect` = index; `?view=inspect&state=ST-07` = one state, frozen.
// It reuses the passenger components (panel, task card, check-in board, 3D scene, robot B) on a mission built by the
// catalogue recipe. It is NOT a session: no simulation steps, no Web Lock, no channel to the researcher view, and the
// panel buttons do not act (the state stays exactly as catalogued).
import { useEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { PLAN, CHECKIN, SCENARIOS } from '../../data/mission.ts';
import { Terminal } from '../../scene/Terminal.tsx';
import { RobotActor, PassengerAvatar } from '../../scene/Actors.tsx';
import { StaticBatch } from '../../scene/StaticBatch.tsx'; import { ENHANCED_PILOT, ENHANCED_DPR, ENHANCED_SHADOWS, EnhancedPilotScene } from '../shared/enhancedPilot.tsx'; // Enhanced G.4: the Enhanced scene with an Enhanced profile (?gfx=)
import { useMissionUi } from '../../state/missionStore.ts';
import { robotLookFor, IDLE_LOOK } from '../shared/robotLook.ts';
import { Kiosk, TaskCard, FidsPanel, CameraRig, BusyNotice } from '../passenger/PassengerApp.tsx';
import { CATALOGUE, entryById, buildEntry, boardReadable, type CatalogueEntry } from './stateCatalogue.ts';

const SCEN = { ab: 'A/B', facturacion: 'Facturación' } as const;
const conditions = (e: CatalogueEntry) => `${SCEN[e.scenario]} · seguimiento ${e.following === 'fixed' ? 'fijo' : 'adaptativo'} · colisiones ${e.collisions === 'off' ? 'desactivadas' : 'activadas'}`;
const href = (id: string) => `?view=inspect&state=${id}`;

function Index() {
  const groups = [...new Set(CATALOGUE.map((e) => e.group))];
  return (
    <main className="inspect-index" data-testid="inspect-index">
      <h1>Modo de inspección · catálogo de estados</h1>
      <p>Acceso directo a cada estado de la vista del pasajero, construido con la misión real. No es una sesión: no registra datos de participantes ni se comunica con la vista del investigador. Descripción completa en <code>docs/STATE_CATALOGUE.md</code>.</p>
      {groups.map((g) => (
        <section key={g}>
          <h2>{g}</h2>
          <ul>{CATALOGUE.filter((e) => e.group === g).map((e) => <li key={e.id}><a href={href(e.id)} data-testid="inspect-link">{e.id} · {e.name}</a> <span className="inspect-cond">{conditions(e)}</span></li>)}</ul>
        </section>
      ))}
    </main>
  );
}

function StateView({ entry }: { entry: CatalogueEntry }) {
  const sim = useMemo(() => (entry.ui?.gate ? null : buildEntry(entry)), [entry]);
  const snap = useMissionUi((s) => s.snap);
  const camera = useMissionUi((s) => s.camera);
  const [noColour, setNoColour] = useState(false);
  useEffect(() => {
    useMissionUi.getState().setCamera('firstPerson');
    if (sim) useMissionUi.getState().setSnap(sim.snapshot());
    (window as unknown as { __hri: unknown }).__hri = { snapshot: () => sim?.snapshot() ?? null, entry: entry.id, expect: entry.expect, ui: entry.ui ?? null };
  }, [sim, entry]);
  const i = CATALOGUE.indexOf(entry), prev = CATALOGUE[i - 1], next = CATALOGUE[i + 1];
  const scenario = SCENARIOS[entry.scenario]!;
  const toggleCamera = () => useMissionUi.getState().setCamera(camera === 'observeRobot' ? 'firstPerson' : 'observeRobot');
  return (
    <div className="app inspect">
      <nav className="inspect-bar" aria-label="Modo de inspección" data-testid="inspect-bar" data-state={entry.id} data-robot={snap?.robot.state ?? ''} data-kiosk={snap?.kiosk ?? ''}>
        <b>Inspección · {entry.id} · {entry.name}</b>
        <span className="inspect-cond">{conditions(entry)} · no es una sesión: no registra datos y los botones del panel no actúan</span>
        <span className="inspect-actions">
          {prev ? <a href={href(prev.id)} data-testid="inspect-prev">← {prev.id}</a> : null}
          <a href="?view=inspect">Índice</a>
          {next ? <a href={href(next.id)} data-testid="inspect-next">{next.id} →</a> : null}
          {sim && <button onClick={toggleCamera} data-testid="inspect-camera">{camera === 'firstPerson' ? 'Observar al robot' : 'Vista del pasajero'}</button>}
          {sim && <button onClick={() => useMissionUi.getState().setCamera(camera === 'robotScreen' ? 'firstPerson' : 'robotScreen')} aria-pressed={camera === 'robotScreen'} data-testid="inspect-screen">Pantalla del robot de cerca</button>}
          <button onClick={() => setNoColour((v) => !v)} aria-pressed={noColour} data-testid="inspect-nocolour">Ver sin color</button>
        </span>
      </nav>
      <div className={`app passenger inspect-stage${noColour ? ' nocolour' : ''}`} data-testid="inspect-stage">
        {entry.ui?.gate ? (
          <div className="app blocked" data-testid="passenger-blocked" data-state="busy"><div className="card"><BusyNotice onRetry={() => {}} /></div></div>
        ) : sim && <>
          <Canvas camera={{ fov: 70, near: 0.05, far: 400, position: [21, 1.6, 55] }} dpr={ENHANCED_DPR} shadows={ENHANCED_SHADOWS} gl={{ antialias: true, preserveDrawingBuffer: true }} data-testid="passenger-canvas">
            <color attach="background" args={['#dfe6ec']} />
            {ENHANCED_PILOT ? <EnhancedPilotScene checkin={scenario.checkinId ? CHECKIN : undefined} /> : <StaticBatch><Terminal plan={PLAN} checkin={scenario.checkinId ? CHECKIN : undefined} /></StaticBatch>}
            <RobotActor pose={() => ({ x: sim.robot.position.x, y: sim.robot.position.y, heading: sim.robot.heading })} look={snap ? robotLookFor(snap) : IDLE_LOOK} />
            {camera === 'observeRobot' && <PassengerAvatar pose={() => ({ x: sim.passenger.position.x, y: sim.passenger.position.y, heading: sim.passenger.heading })} />}
            <CameraRig sim={sim} />
          </Canvas>
          <div className="disclaimer" role="note">Prototipo académico · escenario hipotético T4-P2 · no es la interfaz real del robot de Incheon</div>
          <div className="hud">
            <TaskCard sim={sim} scenario={scenario} taskId={sim.attempt().taskId ?? scenario.tasks[0]!.id} participant="INSPECCION" act={() => {}} trap={false} />
            {scenario.checkinId && <FidsPanel open={Boolean(entry.ui?.board)} near={boardReadable(sim)} inert={snap?.attempt.status === 'not_started'} />}
            <Kiosk run={() => {}} manageFocus={false} inert={snap?.attempt.status === 'not_started'} />
          </div>
          {camera === 'observeRobot' && <div className="observe-badge">Observando al robot · tu posición no cambia</div>}
        </>}
      </div>
    </div>
  );
}

export function InspectApp() {
  const id = new URLSearchParams(location.search).get('state');
  const entry = entryById(id);
  if (id && !entry) return <main className="inspect-index"><h1>Estado no encontrado</h1><p>No hay ninguna ficha «{id}». <a href="?view=inspect">Volver al índice</a>.</p></main>;
  return entry ? <StateView entry={entry} /> : <Index />;
}
