// Enhanced Edition G.2 · architectural pilot (Master Plan v1.0 §13). Development view, not part of any mission:
//   ?view=enhanced-pilot[&variant=legacy|enhanced][&station=CS-1|CS-5|CS-6|G-1][&ui=0 (no panel, for captures)]
// The 36 m section x 29–65 m of the check-in sector with the kit modules of Blender replacing their v1.0 counterparts:
// K1 two 18 m roof bays, K2 the PY-2 tree (G.1 base + trunk, node and arms), K3 the facades S-2 and S-3. Everything else is
// the v1.0 <Terminal> (legacy), unchanged; the plan, the grid and the check-in configuration are not touched: the kit is
// placed by the plan resolver from the plan JSON. Both variants render in the same build, from the same camera stations.
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { PLAN, CHECKIN } from '../../data/mission.ts';
import { Terminal } from '../../scene/Terminal.tsx';
import { AssetRegistry, loadAssetManifest, type LoadedManifest, type LoadedModule } from '../../scene/enhanced/assets.ts';
import { placementsFor, type Placement, type PlacementSpec } from '../../scene/enhanced/placement.ts';
import { FrameProbe } from '../../scene/enhanced/FrameProbe.tsx';

/** The pilot section (§13.2) and the plan elements whose v1.0 geometry the kit replaces in it (K1–K3). */
export const PILOT_SECTION: [number, number] = [29, 65];
export const PILOT_REPLACED = ['PY-2', 'S-2', 'S-3'] as const;
const PILOT_MODULES = ['roof_bay', 'ytree_base', 'ytree_upper', 'facade_s2', 'facade_s3'] as const;
// the v1.0 colour gradient of the trees along x (Terminal.tsx Column), applied per instance
const COLUMN_FROM = new THREE.Color('#f2c14e'), COLUMN_TO = new THREE.Color('#e5683c');

type Variant = 'legacy' | 'enhanced';
type StationId = 'CS-1' | 'CS-5' | 'CS-6' | 'G-1';
/** Camera stations of §13.5 (fov 70°, the passenger's), plus G-1, a general view for the art-direction review. */
export const STATIONS: Record<StationId, { label: string; position: [number, number, number]; target: [number, number, number] }> = {
  'CS-1': { label: 'CS-1 · START-1, ojos a 1,60 m, mirando al norte', position: [44, 1.6, 54], target: [44, 1.45, 53] },
  'CS-5': { label: 'CS-5 · pie de PY-2, mirando al encuentro con la cubierta', position: [39.6, 1.6, 33.4], target: [36, 9.2, 29] },
  'CS-6': { label: 'CS-6 · junto a la fachada, mirando al sur', position: [38.5, 1.6, 47.5], target: [41, 5.2, 57] },
  'G-1': { label: 'G-1 · vista general del tramo (revisión de dirección artística)', position: [61, 2.4, 52], target: [38, 8.2, 24] },
};
const param = (k: string) => new URLSearchParams(location.search).get(k);
const kitCounters = { instancedCreated: 0, instancedDisposed: 0, materialsCloned: 0, materialsDisposed: 0 };

/** Own image-based light of a daylit hall, generated in code from emissive panels (no file, no network: R15, §5.4). It is
 *  given to the KIT materials only (their per-view clones): the legacy materials of <Terminal> keep the v1.0 lighting. */
function useHallEnvironment(): THREE.Texture | null {
  const gl = useThree((s) => s.gl);
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    const scene = new THREE.Scene(), owned: Array<THREE.BufferGeometry | THREE.Material> = [];
    const panel = (w: number, h: number, color: string, k: number, pos: [number, number, number], rot: [number, number, number]) => {
      const g = new THREE.PlaneGeometry(w, h), m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(g, m); mesh.position.set(...pos); mesh.rotation.set(...rot); scene.add(mesh); owned.push(g, m);
    };
    // eye at the origin, 1.6 m above the floor; south (+z) = the glazed facade
    panel(80, 80, '#c9c8c4', 0.55, [0, -1.6, 0], [-Math.PI / 2, 0, 0]);   // light stone floor, lit
    panel(80, 80, '#c8a266', 0.42, [0, 10.8, 0], [Math.PI / 2, 0, 0]);    // bamboo ceiling, warm bounce
    panel(80, 13, '#e4edf6', 2.4, [0, 5, 30], [0, Math.PI, 0]);          // daylight through the facade
    panel(80, 13, '#a9adb1', 0.35, [0, 5, -30], [0, 0, 0]);              // far hall, north
    panel(60, 13, '#b4b1aa', 0.4, [-30, 5, 0], [0, Math.PI / 2, 0]);
    panel(60, 13, '#b4b1aa', 0.4, [30, 5, 0], [0, -Math.PI / 2, 0]);
    for (const x of [-18, 0, 18]) for (const z of [-18, -6, 6, 18]) panel(2.5, 2.5, '#f7fbff', 5, [x, 10.7, z], [Math.PI / 2, 0, 0]); // skylights
    const pmrem = new THREE.PMREMGenerator(gl), rt = pmrem.fromScene(scene, 0.03);
    setTex(rt.texture);
    return () => { setTex(null); rt.dispose(); pmrem.dispose(); for (const o of owned) o.dispose(); };
  }, [gl]);
  return tex;
}

/** One kit module drawn at its plan placements: an InstancedMesh per mesh, with per-view CLONES of the materials (the
 *  environment map and the per-instance tint live on the clones; the registry still owns and disposes the originals). */
function KitInstances({ loaded, placements, envMap, tint }: { loaded: LoadedModule; placements: Placement[]; envMap: THREE.Texture | null; tint?: (p: Placement) => THREE.Color }) {
  const built = useMemo(() => {
    const group = new THREE.Group(); group.name = `kit:${loaded.module.id}`;
    const clones: THREE.Material[] = [];
    loaded.scene.updateMatrixWorld(true);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    loaded.scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = (mesh.material as THREE.MeshStandardMaterial).clone(); clones.push(mat); kitCounters.materialsCloned++;
      const tinted = Boolean(tint) && mat.name === 'M_tree_paint';
      if (tinted) mat.color.set('#ffffff');
      const im = new THREE.InstancedMesh(mesh.geometry, mat, placements.length);
      im.name = `${mesh.name}:instances`;
      placements.forEach((p, i) => {
        q.setFromAxisAngle(up, p.rotationY);
        m4.compose(new THREE.Vector3(...p.position), q, new THREE.Vector3(...p.scale)).multiply(mesh.matrixWorld); im.setMatrixAt(i, m4);
        if (tinted) im.setColorAt(i, tint!(p));
      });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.computeBoundingSphere(); kitCounters.instancedCreated++;
      group.add(im);
    });
    return { group, clones };
  }, [loaded, placements, tint]);
  useEffect(() => {
    for (const m of built.clones) { const s = m as THREE.MeshStandardMaterial; s.envMap = envMap; s.envMapIntensity = 0.75; s.needsUpdate = true; }
  }, [built, envMap]);
  useEffect(() => () => {
    for (const c of built.group.children) { (c as THREE.InstancedMesh).dispose(); kitCounters.instancedDisposed++; }
    for (const m of built.clones) { m.dispose(); kitCounters.materialsDisposed++; } // clones only: textures belong to the registry
  }, [built]);
  return <primitive object={built.group} dispose={null} />;
}

/** The v1.0 <Terminal> stays mounted in both variants (switching never rebuilds it). In the pilot variant the elements the
 *  kit replaces are hidden, and the v1.0 roof, one plane over the whole hall, is cut away inside the section (clipping on its
 *  own materials only), so the kit bays replace it there and the legacy roof continues outside. Restored on unmount. */
function LegacyOverrides({ root }: { root: RefObject<THREE.Group | null> }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const hidden = PILOT_REPLACED.map((id) => root.current?.getObjectByName(id)).filter((o): o is THREE.Object3D => Boolean(o));
    for (const o of hidden) o.visible = false;
    const roof = root.current?.getObjectByName('roof');
    if (!roof) return () => { for (const o of hidden) o.visible = true; };
    const planes = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), PILOT_SECTION[0]), new THREE.Plane(new THREE.Vector3(1, 0, 0), -PILOT_SECTION[1])];
    const touched: THREE.Material[] = [];
    roof.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) { m.clippingPlanes = planes; m.clipIntersection = true; m.needsUpdate = true; touched.push(m); } });
    const prev = gl.localClippingEnabled; gl.localClippingEnabled = true;
    return () => { gl.localClippingEnabled = prev; for (const m of touched) { m.clippingPlanes = null; m.clipIntersection = false; m.needsUpdate = true; } for (const o of hidden) o.visible = true; };
  }, [gl, root]);
  return null;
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
function InfoPoller({ onInfo }: { onInfo: (i: Info) => void }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const id = setInterval(() => onInfo({ calls: gl.info.render.calls, triangles: gl.info.render.triangles, geometries: gl.info.memory.geometries, textures: gl.info.memory.textures, programs: gl.info.programs?.length ?? null }), 250);
    return () => clearInterval(id);
  }, [gl, onInfo]);
  return null;
}

function EnhancedSection({ loaded, registry }: { loaded: Partial<Record<string, LoadedModule>>; registry: AssetRegistry }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => { registry.useRenderer(gl); }, [registry, gl]);
  const env = useHallEnvironment();
  const place = useMemo(() => {
    const out: Record<string, Placement[]> = {};
    for (const [id, l] of Object.entries(loaded)) {
      if (!l) continue;
      const spec = l.module.placement as PlacementSpec;
      out[id] = spec.planType === 'column' ? placementsFor(PLAN, spec).filter((p) => p.elementId === 'PY-2') : placementsFor(PLAN, spec, PILOT_SECTION);
    }
    return out;
  }, [loaded]);
  const tint = useMemo(() => (p: Placement) => COLUMN_FROM.clone().lerp(COLUMN_TO, p.position[0] / PLAN.width), []);
  return (
    <group name="enhanced-section">
      {Object.entries(loaded).map(([id, l]) => l && place[id] ? <KitInstances key={id} loaded={l} placements={place[id]!} envMap={env} tint={id === 'ytree_upper' ? tint : undefined} /> : null)}
    </group>
  );
}

export function PilotApp() {
  const registry = useMemo(() => new AssetRegistry(), []);
  const [manifest, setManifest] = useState<LoadedManifest | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [variant, setVariant] = useState<Variant>(param('variant') === 'legacy' ? 'legacy' : 'enhanced');
  const [station, setStation] = useState<StationId>(((Object.keys(STATIONS) as StationId[]).find((s) => s === param('station')) ?? 'CS-1'));
  const [loaded, setLoaded] = useState<Partial<Record<string, LoadedModule>>>({});
  const [info, setInfo] = useState<Info | null>(null);
  const terminalRef = useRef<THREE.Group>(null);

  useEffect(() => { loadAssetManifest().then(setManifest, (e: Error) => setError(e.message)); return () => registry.dispose(); }, [registry]);
  // the kit is held while the enhanced variant is shown and released when switching to legacy (memory check, GN-6)
  useEffect(() => {
    if (!manifest || variant !== 'enhanced') return;
    let alive = true; const handles: Array<{ release(): void }> = [];
    Promise.all(PILOT_MODULES.map((id) => registry.acquire(manifest.manifest, id))).then((hs) => {
      handles.push(...hs);
      if (!alive) { for (const h of hs) h.release(); return; }
      setLoaded(Object.fromEntries(hs.map((h) => [h.loaded.module.id, h.loaded])));
    }, (e: Error) => { if (alive) setError(e.message); });
    return () => { alive = false; setLoaded({}); queueMicrotask(() => { for (const h of handles) h.release(); }); };
  }, [manifest, variant, registry]);

  const ready = variant === 'legacy' || PILOT_MODULES.every((id) => loaded[id]);
  const state = { variant, station, ready, manifest: { ok: Boolean(manifest), sha256: manifest?.sha256 ?? null, kitVersion: manifest?.manifest.kitVersion ?? null, error }, modules: Object.values(loaded).filter(Boolean).map((l) => ({ id: l!.module.id, verified: l!.actualSha256 === l!.expectedSha256, bytes: l!.bytes, ...l!.stats })), info, held: registry.held(), kit: { ...kitCounters } };
  const stateRef = useRef(state); stateRef.current = state;
  useEffect(() => { (window as unknown as { __hriPilot?: unknown }).__hriPilot = { state: () => stateRef.current, setVariant, setStation }; return () => { delete (window as unknown as { __hriPilot?: unknown }).__hriPilot; }; }, []);

  const enhanced = variant === 'enhanced';
  return (
    <div className="app hello">
      <Canvas camera={{ position: STATIONS[station].position, fov: 70, near: 0.05, far: 400 }} dpr={[1, 2]} gl={{ antialias: true, preserveDrawingBuffer: true }} data-testid="pilot-canvas">
        <color attach="background" args={['#dfe6ec']} />
        <group ref={terminalRef}>
          <Terminal plan={PLAN} checkin={CHECKIN} />
        </group>
        {enhanced && <LegacyOverrides root={terminalRef} />}
        {enhanced && <EnhancedSection loaded={loaded} registry={registry} />}
        <OrbitControls makeDefault />
        <StationCamera station={station} />
        <InfoPoller onInfo={setInfo} />
        <FrameProbe name="enhanced-pilot" />
      </Canvas>
      {param('ui') !== '0' && <aside className="hello-panel" aria-label="Piloto arquitectónico">
        <p className="eyebrow">Enhanced Edition · G.2 · desarrollo</p>
        <h1>Piloto arquitectónico</h1>
        <p className="hello-muted">Tramo x 29–65 m: cubierta (K1), árbol PY-2 (K2) y fachada S-2/S-3 (K3) de Blender; el resto, legacy. Obra propia; no forma parte de ninguna misión.</p>
        {error && <p className="hello-error" role="alert">{error}</p>}
        <div className="hello-row" role="group" aria-label="Variante">
          {(['legacy', 'enhanced'] as const).map((v) => <button key={v} aria-pressed={variant === v} onClick={() => setVariant(v)} data-testid={`pilot-variant-${v}`}>{v === 'legacy' ? 'Legacy (v1.0)' : 'Enhanced (piloto)'}</button>)}
        </div>
        <div className="hello-row" role="group" aria-label="Estación de cámara">
          {(Object.keys(STATIONS) as StationId[]).map((s) => <button key={s} aria-pressed={station === s} onClick={() => setStation(s)} data-testid={`pilot-station-${s}`}>{s}</button>)}
        </div>
        <p className="hello-muted">{STATIONS[station].label}</p>
        <p data-testid="pilot-ready" className={ready ? 'hello-ok' : 'hello-muted'}>{ready ? (enhanced ? `✓ ${PILOT_MODULES.length} módulos verificados por SHA-256` : '✓ escena v1.0') : 'Cargando módulos…'}</p>
        {info && <p className="hello-muted" data-testid="pilot-info">Renderer · llamadas {info.calls} · triángulos {info.triangles.toLocaleString('es-ES')} · geometrías {info.geometries} · texturas {info.textures} · programas {info.programs ?? '—'}</p>}
      </aside>}
    </div>
  );
}
