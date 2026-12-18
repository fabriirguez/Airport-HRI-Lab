// Enhanced Edition G.2 · architectural pilot (Master Plan v1.0 §13). Development view, not part of any mission:
//   ?view=enhanced-pilot[&variant=legacy|enhanced][&tier=g2|performance|balanced|cinematic][&station=CS-1…CS-6|G-1|G-2][&look=…][&ui=0]
// The 36 m section x 29–65 m of the check-in sector with the six kit modules replacing their v1.0 counterparts (K1 roof, K2
// PY-2, K3 facades, K4 island I2 and its desks and gantries, K5 floor, K6 Compañero finish). The v1.0 <Terminal> stays mounted
// in both variants (switching never rebuilds it, so the release of the kit is measured on its own); the pilot variant hides
// the replaced objects and clips the v1.0 roof and floor in the section (pilotScene.tsx, the same code as in context).
// A Compañero stands on the route START-1 → CK-A with a selectable look, for the robot stations and the HRI probes.
// The in-context integration is ?enhanced=pilot in the passenger and researcher windows (apps/shared/enhancedPilot.tsx).
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { PLAN, CHECKIN } from '../../data/mission.ts';
import { Terminal } from '../../scene/Terminal.tsx';
import { headingToRotY } from '../../scene/Actors.tsx';
import { buildConceptB, B_DIMENSIONS as D } from '../../scene/robot/concepts/conceptB.ts';
import type { ConceptState } from '../../scene/robot/concepts/common.ts';
import { AssetRegistry } from '../../scene/enhanced/assets.ts';
import { usePilotKit, useHallEnvironment, PilotKit, PilotOverrides, LegacyRoofRemainder, RobotFinish, pilotCounters, type LightingTier, type KitLook } from '../../scene/enhanced/pilotScene.tsx';
import { EnhancedShadows, floorOcclusionTexture, ContactShadows, BlockSignFaces, Exterior, AvatarOnFloor } from '../../scene/enhanced/lighting.tsx';
import { GRAPHICS_PROFILES } from '../../scene/enhanced/profiles.ts';
import { PILOT_MODULES, modulesFor, type PilotScope } from '../../scene/enhanced/pilotSection.ts';
import { FrameProbe } from '../../scene/enhanced/FrameProbe.tsx';

type Variant = 'legacy' | 'enhanced';
const LOOKS: ConceptState[] = ['idle', 'help', 'guiding', 'paused', 'waiting', 'arrived'];
/** Fixed robot pose on the A/B route (START-1 → CK-A, the aisle west of I2), heading north. */
export const ROBOT_POSE = { x: 43.5, y: 30, heading: -Math.PI / 2 };
const ahead = (d: number, h = 0): [number, number, number] => [ROBOT_POSE.x + d * Math.cos(ROBOT_POSE.heading), h, ROBOT_POSE.y + d * Math.sin(ROBOT_POSE.heading)];
type StationId = 'CS-1' | 'CS-2' | 'CS-3' | 'CS-4' | 'CS-5' | 'CS-6' | 'G-1' | 'G-2' | 'G-3' | 'G-4' | 'R-1' | 'R-2';
/** Camera stations of §13.5 (fov 70°, the passenger's; CS-3 and CS-4 as the passenger app's robot-screen and chase cameras)
 *  plus G-1 and G-2, general views for the architectural review. CS-7 is the researcher window itself (?view=researcher). */
export const STATIONS: Record<StationId, { label: string; position: [number, number, number]; target: [number, number, number] }> = {
  'CS-1': { label: 'CS-1 · START-1, ojos a 1,60 m, mirando al norte', position: [44, 1.6, 54], target: [44, 1.45, 53] },
  'CS-2': { label: 'CS-2 · pasillo, a 10 m del bloque 796–799', position: [42.2, 1.6, 26], target: [46.6, 2.3, 16] },
  'CS-3': { label: 'CS-3 · 0,75 m delante de la pantalla del robot (1,03 m)', position: ahead(0.75, D.screenCentre), target: ahead(0, D.screenCentre) },
  'CS-4': { label: 'CS-4 · cámara de seguimiento (4,2 m detrás, 2,8 m de altura)', position: ahead(-4.2, 2.8), target: ahead(0, 1.0) },
  'CS-5': { label: 'CS-5 · pie de PY-2, mirando al encuentro con la cubierta', position: [39.6, 1.6, 33.4], target: [36, 9.2, 29] },
  'CS-6': { label: 'CS-6 · junto a la fachada, mirando al sur', position: [38.5, 1.6, 47.5], target: [41, 5.2, 57] },
  'G-1': { label: 'G-1 · vista general del tramo hacia el noroeste', position: [61, 2.4, 52], target: [38, 8.2, 24] },
  'G-2': { label: 'G-2 · vista general de la isla I2 desde el pasillo oeste', position: [31, 5.2, 50], target: [52, 1.5, 26] },
  'G-3': { label: 'G-3 · la terminal a lo largo, desde el oeste (G.4)', position: [6, 5.5, 52], target: [95, 3, 20] },
  'R-1': { label: 'R-1 · Compañero en tres cuartos, delante (G.5)', position: ahead(1.7, 1.35).map((v, i) => v + (i === 0 ? 1.1 : 0)) as [number, number, number], target: ahead(0, 0.9) },
  'R-2': { label: 'R-2 · Compañero en tres cuartos, detrás (G.5)', position: ahead(-1.6, 1.45).map((v, i) => v + (i === 0 ? -1.0 : 0)) as [number, number, number], target: ahead(0, 0.95) },
  'G-4': { label: 'G-4 · la terminal hacia la fachada, desde el norte (G.4)', position: [70, 7, 3], target: [76, 3, 56] },
};
/** Signal probes (robot-local points on the visible face of each signal part) used by the HRI invariance measurement. */
const ROBOT_PROBES: Record<string, Record<string, [number, number, number]>> = {
  'CS-3': { band: [0.12, D.band, D.depth / 2 + 0.001], helpGrip: [0, D.helpGrip, D.depth / 2 + 0.031], helpLabel: [0, D.helpGrip - 0.058, D.depth / 2 + 0.002], frontScreen: [0, D.screenCentre + 0.06, 0.233], shellFront: [0.17, 0.77, D.depth / 2 - 0.004] },
  'CS-4': { band: [0.1, D.band, -D.depth / 2 - 0.001], rearDisplay: [0, D.rearScreenCentre + 0.05, -D.depth / 2 + 0.006], flagBack: [0.03, D.pennantTop - 0.1, -0.124], arrivalArc: [0.409, 0.012, -0.297], shellRear: [0.15, 0.4, -D.depth / 2 + 0.004], bgLeft: [-0.75, 0.4, -D.depth / 2], bgRight: [0.75, 0.4, -D.depth / 2] },
};
const board = CHECKIN.config.board, blockA = CHECKIN.blocks.find((b) => b.id === 'CK-A')!, desk797 = CHECKIN.desks.find((d) => d.number === 797)!;
/** Wayfinding probes (world points on v1.0 signs, which the pilot keeps): board, block sign 796–799, number strip of I2 west. */
const SIGN_PROBES: Record<string, Record<string, [number, number, number]>> = {
  'CS-1': { board: [board.position.x + 1.2, board.height + 1.0, board.position.y + 0.001] },
  'CS-2': { blockSign: [blockA.faceX - 2.4, 3.6 + 0.35, (blockA.yMin + blockA.yMax) / 2 + 0.001], numberStrip: [desk797.position.x - 0.312, 2.25, desk797.position.y] },
};
const param = (k: string) => new URLSearchParams(location.search).get(k);

function Robot({ look }: { look: ConceptState }) {
  const robot = useMemo(() => buildConceptB(), []);
  useEffect(() => { robot.setState(look, 'A', ['Mostrador A', 'Mostrador B', 'Mostrador C']); }, [robot, look]);
  return <primitive object={robot.group} position={[ROBOT_POSE.x, 0, ROBOT_POSE.y]} rotation={[0, headingToRotY(ROBOT_POSE.heading), 0]} />;
}

function StationCamera({ station }: { station: StationId }) {
  const camera = useThree((s) => s.camera), controls = useThree((s) => s.controls) as unknown as { target: THREE.Vector3; update(): void } | null;
  useEffect(() => {
    const s = STATIONS[station];
    camera.position.set(...s.position);
    if (controls) { controls.target.set(...s.target); controls.update(); } else camera.lookAt(...s.target);
  }, [station, camera, controls]);
  return null;
}

interface Info { calls: number; triangles: number; geometries: number; textures: number; programs: number | null }
/** Read-only helpers for the capture and invariance tools: renderer counters and pixel samples at the probes of a station. */
function Instruments({ onInfo, station, arcFront }: { onInfo: (i: Info) => void; station: StationId; arcFront: boolean }) {
  const gl = useThree((s) => s.gl), camera = useThree((s) => s.camera), scene = useThree((s) => s.scene);
  useEffect(() => {
    const id = setInterval(() => onInfo({ calls: gl.info.render.calls, triangles: gl.info.render.triangles, geometries: gl.info.memory.geometries, textures: gl.info.memory.textures, programs: gl.info.programs?.length ?? null }), 250);
    return () => clearInterval(id);
  }, [gl, onInfo]);
  useEffect(() => {
    const w = window as unknown as { __hriPilotProbe?: unknown };
    w.__hriPilotProbe = {
      /** mean sRGB (0–255) of a (2r+1)² pixel window at every probe of the current station, read from the drawn canvas */
      sample(r = 3) {
        const robotM = new THREE.Matrix4().compose(new THREE.Vector3(ROBOT_POSE.x, 0, ROBOT_POSE.y), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), headingToRotY(ROBOT_POSE.heading)), new THREE.Vector3(1, 1, 1));
        const pts: Record<string, THREE.Vector3> = {};
        // G.5 (OBS-2): the arc is in front of the robot; its probe is the visible end of the arc, mirrored to the front
        for (const [k, p] of Object.entries(ROBOT_PROBES[station] ?? {})) pts[k] = new THREE.Vector3(...(k === 'arrivalArc' && arcFront ? [-p[0], p[1], -p[2]] as [number, number, number] : p)).applyMatrix4(robotM);
        for (const [k, p] of Object.entries(SIGN_PROBES[station] ?? {})) pts[k] = new THREE.Vector3(...p);
        gl.render(scene, camera);
        const cv = gl.domElement, c2 = document.createElement('canvas'); c2.width = cv.width; c2.height = cv.height;
        const ctx = c2.getContext('2d')!; ctx.drawImage(cv, 0, 0);
        const out: Record<string, { x: number; y: number; rgb: [number, number, number] }> = {};
        for (const [k, v] of Object.entries(pts)) {
          const ndc = v.clone().project(camera), x = Math.round(((ndc.x + 1) / 2) * cv.width), y = Math.round(((1 - ndc.y) / 2) * cv.height);
          const d = ctx.getImageData(x - r, y - r, 2 * r + 1, 2 * r + 1).data; const s = [0, 0, 0];
          for (let i = 0; i < d.length; i += 4) { s[0] += d[i]!; s[1] += d[i + 1]!; s[2] += d[i + 2]!; }
          const n = d.length / 4; out[k] = { x, y, rgb: [s[0]! / n, s[1]! / n, s[2]! / n] };
        }
        return { station, buffer: [cv.width, cv.height], dpr: gl.getPixelRatio(), probes: out };
      },
    };
    return () => { delete w.__hriPilotProbe; };
  }, [gl, camera, scene, station, arcFront]);
  return null;
}

const TIER: LightingTier = (['performance', 'balanced', 'cinematic'] as const).find((t) => t === param('tier')) ?? 'g2';
// G.4: &scope=terminal shows the whole terminal (the scene of the Enhanced profiles); default the G.2 section
const SCOPE: PilotScope = param('scope') === 'terminal' ? 'terminal' : 'section';
const MODULES = modulesFor(SCOPE);
function EnhancedLayer({ registry, enhanced, terminalRef, onReady }: { registry: AssetRegistry; enhanced: boolean; terminalRef: RefObject<THREE.Group | null>; onReady: (ready: boolean) => void }) {
  const { loaded, error } = usePilotKit(registry, enhanced, MODULES);
  // the G.3 tier of the profiles, the same features as in context (pilotScene.tsx PilotScene)
  const lighting = TIER === 'g2' ? null : GRAPHICS_PROFILES[TIER].lighting, g3 = TIER !== 'g2';
  const env = useHallEnvironment(Boolean(lighting?.hallEnvironment));
  const shadows = g3 && (lighting?.shadowMap ?? 0) > 0;
  const floorAo = useMemo(() => (g3 ? floorOcclusionTexture(PLAN, CHECKIN) : null), [g3]);
  const look = useMemo<KitLook>(() => ({ tier: TIER, shadows, floorAo }), [shadows, floorAo]);
  useEffect(() => { onReady(!enhanced || Boolean(loaded)); }, [enhanced, loaded, onReady]);
  useEffect(() => { if (error) console.warn(`[Enhanced pilot] ${error}`); }, [error]);
  if (!enhanced) return null;
  return (
    <>
      <PilotOverrides root={terminalRef} checkin showRoof scope={SCOPE} />
      {SCOPE === 'section' && <LegacyRoofRemainder />}
      {g3 && <BlockSignFaces root={terminalRef} checkin={CHECKIN} />}
      {loaded && <PilotKit loaded={loaded} checkin={CHECKIN} showRoof envMap={env} look={look} scope={SCOPE} />}
      <RobotFinish envMap={env} castShadow={shadows} detail={g3} />
      {g3 && <ContactShadows />}
      {g3 && <AvatarOnFloor />}
      {g3 && <Exterior />}
      {shadows && <EnhancedShadows root={terminalRef} mapSize={lighting!.shadowMap} centre={SCOPE === 'section' ? [47, 0, 30] : [72, 0, 30]} half={SCOPE === 'section' ? 48 : 85} />}
    </>
  );
}

export function PilotApp() {
  const registry = useMemo(() => new AssetRegistry(), []);
  useEffect(() => () => registry.dispose(), [registry]);
  const [variant, setVariant] = useState<Variant>(param('variant') === 'legacy' ? 'legacy' : 'enhanced');
  const [station, setStation] = useState<StationId>(((Object.keys(STATIONS) as StationId[]).find((s) => s === param('station')) ?? 'CS-1'));
  const [look, setLook] = useState<ConceptState>(LOOKS.find((l) => l === param('look')) ?? 'guiding');
  const [ready, setReady] = useState(false);
  const [info, setInfo] = useState<Info | null>(null);
  const terminalRef = useRef<THREE.Group>(null);
  const enhanced = variant === 'enhanced';
  const state = { variant, station, look, ready, info, held: registry.held(), kit: { ...pilotCounters } };
  const stateRef = useRef(state); stateRef.current = state;
  useEffect(() => { (window as unknown as { __hriPilot?: unknown }).__hriPilot = { state: () => stateRef.current, setVariant, setStation, setLook }; return () => { delete (window as unknown as { __hriPilot?: unknown }).__hriPilot; }; }, []);

  return (
    <div className="app hello">
      <Canvas camera={{ position: STATIONS[station].position, fov: 70, near: 0.05, far: 400 }} dpr={[1, 2]} shadows={TIER === 'cinematic' ? 'percentage' : false} gl={{ antialias: true, preserveDrawingBuffer: true }} data-testid="pilot-canvas">
        <color attach="background" args={['#dfe6ec']} />
        <group ref={terminalRef} name="pilot-legacy"><Terminal plan={PLAN} checkin={CHECKIN} /></group>
        <Robot look={look} />
        <EnhancedLayer registry={registry} enhanced={enhanced} terminalRef={terminalRef} onReady={setReady} />
        <OrbitControls makeDefault />
        <StationCamera station={station} />
        <Instruments onInfo={setInfo} station={station} arcFront={enhanced && TIER !== 'g2'} />
        <FrameProbe name="enhanced-pilot" />
      </Canvas>
      {param('ui') !== '0' && <aside className="hello-panel" aria-label="Piloto arquitectónico">
        <p className="eyebrow">Enhanced Edition · G.2 · desarrollo</p>
        <h1>Piloto arquitectónico</h1>
        <p className="hello-muted">Tramo x 29–65 m: cubierta (K1), árbol PY-2 (K2), fachadas (K3), isla I2 con mostradores y pórticos (K4), pavimento (K5) y acabado del Compañero (K6). El resto, legacy. Obra propia; no forma parte de ninguna misión.</p>
        <div className="hello-row" role="group" aria-label="Variante">
          {(['legacy', 'enhanced'] as const).map((v) => <button key={v} aria-pressed={variant === v} onClick={() => setVariant(v)} data-testid={`pilot-variant-${v}`}>{v === 'legacy' ? 'Legacy (v1.0)' : 'Enhanced (piloto)'}</button>)}
        </div>
        <div className="hello-row" role="group" aria-label="Estación de cámara">
          {(Object.keys(STATIONS) as StationId[]).map((s) => <button key={s} aria-pressed={station === s} onClick={() => setStation(s)} data-testid={`pilot-station-${s}`}>{s}</button>)}
        </div>
        <p className="hello-muted">{STATIONS[station].label}</p>
        <div className="hello-row" role="group" aria-label="Estado del robot">
          {LOOKS.map((l) => <button key={l} aria-pressed={look === l} onClick={() => setLook(l)}>{l}</button>)}
        </div>
        <p data-testid="pilot-ready" className={ready ? 'hello-ok' : 'hello-muted'}>{ready ? (enhanced ? `✓ ${PILOT_MODULES.length} módulos verificados por SHA-256` : '✓ escena v1.0') : 'Cargando módulos…'}</p>
        {info && <p className="hello-muted" data-testid="pilot-info">Renderer · llamadas {info.calls} · triángulos {info.triangles.toLocaleString('es-ES')} · geometrías {info.geometries} · texturas {info.textures} · programas {info.programs ?? '—'}</p>}
      </aside>}
    </div>
  );
}
