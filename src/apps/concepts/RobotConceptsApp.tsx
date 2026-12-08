// Robot design proposals (D-024) — separate page, NOT part of the mission: ?view=robot-concepts
//   explorer (default): both concepts, orbit + state buttons;  board: ?view=robot-concepts&board=A|B (review sheet).
import { useEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { buildConceptA, A_DIMENSIONS, A_PALETTE } from '../../scene/robot/concepts/conceptA.ts';
import { buildConceptB, B_DIMENSIONS, B_PALETTE } from '../../scene/robot/concepts/conceptB.ts';
import { conceptCost, MISSION_LOOKS, type ConceptRobot, type ConceptState } from '../../scene/robot/concepts/common.ts';

const LOOK_LABEL: Record<ConceptState, string> = { idle: 'En espera', help: 'Pedir ayuda', guiding: 'Guiando', paused: 'Parado', follow_wait: 'Espera al pasajero', blocked: 'Paso bloqueado', waiting: 'Robot esperando', arrived: 'Llegada' };

type Id = 'A' | 'B';
const build = (id: Id) => (id === 'A' ? buildConceptA() : buildConceptB());
const CAM = { front: [0, 1.05, 4.9], back: [0, 1.05, -4.9], frontQ: [2.5, 1.55, 3.6], backQ: [-2.4, 1.65, -3.7] } as const;

function Person({ x, z = 0 }: { x: number; z?: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.78, 0]}><capsuleGeometry args={[0.19, 1.05, 6, 16]} /><meshStandardMaterial color="#a9b0b8" /></mesh>
      <mesh position={[0, 1.58, 0]}><sphereGeometry args={[0.12, 20, 14]} /><meshStandardMaterial color="#a9b0b8" /></mesh>
    </group>
  );
}
function Stage({ id, state, cam, person, interactive = false, onReady }: { id: Id; state: ConceptState; cam: readonly [number, number, number]; person?: number; interactive?: boolean; onReady?: () => void }) {
  const robot = useMemo(() => build(id), [id]);
  useEffect(() => { robot.setState(state, 'A', ['Mostrador A', 'Mostrador B']); }, [robot, state]);
  return (
    <Canvas camera={{ position: [...cam], fov: 30, near: 0.05, far: 50 }} dpr={[1, 2]} gl={{ antialias: true, preserveDrawingBuffer: true }} onCreated={({ camera }) => { camera.lookAt(0, 1.0, 0); onReady?.(); }}>
      <color attach="background" args={['#f3f4f6']} />
      <hemisphereLight args={['#ffffff', '#c9c4bb', 1.4]} />
      <directionalLight position={[2.5, 4, 3]} intensity={1.6} />
      <directionalLight position={[-2.5, 3, -3]} intensity={0.8} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[3, 48]} /><meshStandardMaterial color="#dcd8d0" /></mesh>
      <primitive object={robot.group} />
      {person !== undefined && <Person x={person} />}
      {interactive && <OrbitControls target={[0, 0.95, 0]} enablePan={false} minDistance={1.5} maxDistance={6} />}
    </Canvas>
  );
}

const TEXT: Record<Id, { title: string; idea: string; moments: [string, string][]; dims: string[] }> = {
  A: {
    title: 'Propuesta A · «Faro»',
    idea: 'Columna estrecha con atril. Una baliza alta permite localizar al robot por encima de las personas durante el recorrido.',
    moments: [
      ['Pedir ayuda', 'Botón físico con anillo de luz bajo el atril, siempre visible, y pantalla táctil inclinada a la altura de la mano. En espera, el anillo late para invitar a usarlo.'],
      ['Identificarlo durante el recorrido', `Baliza de luz a ${A_DIMENSIONS.beacon.toFixed(2).replace('.', ',')} m sobre un mástil, por encima de la altura de los ojos, y pantalla trasera «Sígueme» con la letra del destino.`],
      ['Reconocer la llegada', 'La baliza y la línea frontal pasan a verde, aparece un halo verde en el suelo y la pantalla confirma «Has llegado · Mostrador A».'],
    ],
    dims: [`Huella circular de ${A_DIMENSIONS.footprintDiameter.toFixed(2).replace('.', ',')} m`, `Atril a ${A_DIMENSIONS.screenCentre.toFixed(2).replace('.', ',')} m`, `Botón a ${A_DIMENSIONS.helpButton.toFixed(2).replace('.', ',')} m`, `Baliza a ${A_DIMENSIONS.beacon.toFixed(2).replace('.', ',')} m`],
  },
  B: {
    title: 'Propuesta B · «Compañero»',
    idea: 'Cuerpo bajo de cantos redondeados con banda de luz perimetral. Un estandarte alto con la letra del destino le acompaña durante el guiado.',
    moments: [
      ['Pedir ayuda', 'Asa luminosa bajo la pantalla, para tocar o agarrar, y pantalla apaisada a la altura de la mano. En espera, la banda emite una luz cálida tenue.'],
      ['Identificarlo durante el recorrido', `Estandarte con la letra del destino a ${B_DIMENSIONS.pennantTop.toFixed(2).replace('.', ',')} m, legible por delante y por detrás. La banda perimetral se vuelve coral saturado y la pantalla trasera muestra «Sígueme».`],
      ['Reconocer la llegada', 'La banda y el estandarte pasan a verde (✓), aparece un arco verde en el suelo, delante del robot, y la pantalla confirma «Has llegado · Mostrador A».'],
    ],
    dims: [`Planta de ${B_DIMENSIONS.width.toFixed(2).replace('.', ',')} × ${B_DIMENSIONS.depth.toFixed(2).replace('.', ',')} m (dentro de la huella circular)`, `Pantalla a ${B_DIMENSIONS.screenCentre.toFixed(2).replace('.', ',')} m`, `Asa a ${B_DIMENSIONS.helpGrip.toFixed(2).replace('.', ',')} m`, `Estandarte a ${B_DIMENSIONS.pennantTop.toFixed(2).replace('.', ',')} m`],
  },
};
const COLORS: Record<Id, string> = { A: A_PALETTE.accent, B: B_PALETTE.accent };

function Board({ id }: { id: Id }) {
  const [ready, setReady] = useState(0);
  const cost = useMemo(() => { const r: ConceptRobot = build(id); const out: Record<string, { drawCalls: number; triangles: number }> = {}; for (const s of ['idle', 'guiding', 'arrived'] as ConceptState[]) { r.setState(s); out[s] = conceptCost(r.group); } return out; }, [id]);
  useEffect(() => { if (ready >= 5) (window as unknown as { __boardReady?: boolean }).__boardReady = true; }, [ready]);
  const t = TEXT[id], inc = () => setReady((n) => n + 1);
  return (
    <div className="board" data-testid={`board-${id}`}>
      <header><h1 style={{ color: COLORS[id] }}>{t.title}</h1><p>Diseño industrial e interfaz propios de Airport HRI Lab (D-024). Referente funcional: robot de guía y patrulla de Incheon (2026); no se reproduce su forma. Medidas: supuestos de diseño. Figura gris: persona de 1,70 m.</p></header>
      <div className="board-grid">
        <figure className="big"><Stage id={id} state="idle" cam={CAM.front} person={-0.75} onReady={inc} /><figcaption><b>Vista frontal</b> · en espera, invitando a pedir ayuda</figcaption></figure>
        <figure className="big"><Stage id={id} state="guiding" cam={CAM.back} person={0.75} onReady={inc} /><figcaption><b>Vista trasera</b> · guiando: lo que ve el pasajero que le sigue</figcaption></figure>
        <aside>
          <p className="idea">{t.idea}</p>
          {t.moments.map(([h, d], i) => <div key={h} className="moment"><span style={{ background: COLORS[id] }}>{i + 1}</span><div><b>{h}</b><p>{d}</p></div></div>)}
          <h3>Medidas (supuestos)</h3><ul>{t.dims.map((d) => <li key={d}>{d}</li>)}</ul>
          <h3>Coste de render del modelo</h3>
          <p className="cost">Llamadas de dibujo: espera {cost['idle']!.drawCalls} · guiado {cost['guiding']!.drawCalls} · llegada {cost['arrived']!.drawCalls}. Triángulos: unos {cost['guiding']!.triangles.toLocaleString('es-ES')}.</p>
        </aside>
        <figure className="small"><Stage id={id} state="help" cam={CAM.frontQ} onReady={inc} /><figcaption><b>1 · Pedir ayuda</b> · elegir destino en la pantalla</figcaption></figure>
        <figure className="small"><Stage id={id} state="guiding" cam={CAM.backQ} onReady={inc} /><figcaption><b>2 · Identificarlo en el recorrido</b></figcaption></figure>
        <figure className="small"><Stage id={id} state="arrived" cam={CAM.frontQ} onReady={inc} /><figcaption><b>3 · Reconocer la llegada</b></figcaption></figure>
      </div>
      <footer>Prototipo académico · diseño propio · B «Compañero» elegido e integrado en la misión (D-024, D-025); A se conserva como registro.</footer>
    </div>
  );
}

function Explorer() {
  const [state, setState] = useState<ConceptState>('idle');
  return (
    <div className="explorer">
      <header><h1>Propuestas de robot · Airport HRI Lab (D-024)</h1>
        <div className="states">{MISSION_LOOKS.map((s) => <button key={s} className={s === state ? 'primary' : ''} onClick={() => setState(s)}>{LOOK_LABEL[s]}</button>)}</div>
        <p>Arrastra para girar cada robot. Láminas: <a href="?view=robot-concepts&board=A">A</a> · <a href="?view=robot-concepts&board=B">B</a></p></header>
      <div className="explorer-grid">
        {(['A', 'B'] as Id[]).map((id) => <figure key={id}><Stage id={id} state={state} cam={CAM.frontQ} person={-0.8} interactive /><figcaption style={{ color: COLORS[id] }}><b>{TEXT[id].title}</b></figcaption></figure>)}
      </div>
    </div>
  );
}

export function RobotConceptsApp() {
  const board = new URLSearchParams(location.search).get('board');
  return board === 'A' || board === 'B' ? <Board id={board} /> : <Explorer />;
}
