// Enhanced Edition G.1.4 · Hello Module (Master Plan v1.0 §10): the first end-to-end test of the Blender → glTF →
// three.js pipeline INSIDE the interactive simulator. Development view, not part of any mission: ?view=enhanced-hello
// The module (`ytree_base`, concrete base of the Y-shaped tree, own work) is loaded from public/enhanced/ after its SHA-256
// is checked against the manifest, shown in a studio and, on request, placed by the plan resolver on PY-1…PY-5 of the
// sector, then released: every geometry, material and texture it created is disposed (renderer.info.memory returns).
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { PLAN } from '../../data/mission.ts';
import { Terminal } from '../../scene/Terminal.tsx';
import { AssetRegistry, loadAssetManifest, type LoadedManifest, type LoadedModule } from '../../scene/enhanced/assets.ts';
import { placementsFor } from '../../scene/enhanced/placement.ts';
import { FrameProbe } from '../../scene/enhanced/FrameProbe.tsx';

const MODULE_ID = 'ytree_base';
// Kit-owned GPU objects created and released by this view (InstancedMesh buffers are not counted by renderer.info.memory)
const kitCounters = { instancedCreated: 0, instancedDisposed: 0 };
// the sector without the legacy trees, so that the kit bases do not overlap the v1.0 bases (development view only)
const PLAN_NO_TREES = { ...PLAN, elements: PLAN.elements.filter((e) => e.type !== 'column') };

interface Info { calls: number; triangles: number; geometries: number; textures: number; programs: number | null }
interface HelloState { manifest: { ok: boolean; sha256: string | null; kitVersion: string | null; error: string | null }; module: null | { id: string; verified: boolean; expectedSha256: string; actualSha256: string; bytes: number; meshes: number; triangles: number; materials: number; textures: number }; mounted: boolean; mode: 'studio' | 'sector'; instances: number; info: Info | null; held: Record<string, number>; kit: { instancedCreated: number; instancedDisposed: number } }

/** Image-based light generated in code (three's RoomEnvironment): no file, no network (R15). Disposed on unmount. */
function CodeEnvironment({ intensity = 0.55 }: { intensity?: number }) {
  const gl = useThree((s) => s.gl), scene = useThree((s) => s.scene);
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl), room = new RoomEnvironment(), rt = pmrem.fromScene(room, 0.04);
    const prev = scene.environment, prevI = scene.environmentIntensity;
    scene.environment = rt.texture; scene.environmentIntensity = intensity;
    return () => { scene.environment = prev; scene.environmentIntensity = prevI; rt.dispose(); pmrem.dispose(); room.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); };
  }, [gl, scene, intensity]);
  return null;
}

/** Acquires the module while mounted; the release (and disposal) happens after React has removed it from the scene. */
function ModuleView({ registry, loaded, mode, onInstances }: { registry: AssetRegistry; loaded: LoadedModule; mode: 'studio' | 'sector'; onInstances: (n: number) => void }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => { registry.useRenderer(gl); }, [registry, gl]);
  // sector: one InstancedMesh per mesh of the module, matrices from the plan resolver (PY-1…PY-5)
  const sector = useMemo(() => {
    if (mode !== 'sector') return null;
    const places = placementsFor(PLAN, loaded.module.placement.planType);
    const group = new THREE.Group(); group.name = `kit-instances:${loaded.module.id}`;
    loaded.scene.updateMatrixWorld(true);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    loaded.scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const im = new THREE.InstancedMesh(mesh.geometry, mesh.material, places.length);
      im.name = `${mesh.name}:instances`;
      places.forEach((p, i) => { q.setFromAxisAngle(up, p.rotationY); m4.compose(new THREE.Vector3(...p.position), q, new THREE.Vector3(...p.scale)).multiply(mesh.matrixWorld); im.setMatrixAt(i, m4); });
      im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); kitCounters.instancedCreated++;
      group.add(im);
    });
    return { group, count: places.length };
  }, [mode, loaded]);
  useEffect(() => { onInstances(sector ? sector.count : 1); return () => { if (sector) for (const c of sector.group.children) { (c as THREE.InstancedMesh).dispose(); kitCounters.instancedDisposed++; } }; }, [sector, onInstances]);
  if (sector) return <primitive object={sector.group} dispose={null} />;
  return <primitive object={loaded.scene} dispose={null} />;
}

/** Studio or sector framing; the same renderer and WebGL context are kept (no remount), so memory figures stay comparable. */
function ModeCamera({ sector }: { sector: boolean }) {
  const camera = useThree((s) => s.camera), controls = useThree((s) => s.controls) as unknown as { target: THREE.Vector3; update(): void } | null;
  useEffect(() => {
    // sector: oblique view on PY-2 (plan 36, 29), island I1 in the background; the other four instances are further along x
    if (sector) camera.position.set(42.5, 4.2, 36.5); else camera.position.set(2.3, 1.55, 2.7);
    const [tx, ty, tz] = sector ? [36, 0.6, 29] : [0, 0.55, 0];
    if (controls) { controls.target.set(tx!, ty!, tz!); controls.update(); } else camera.lookAt(tx!, ty!, tz!);
  }, [sector, camera, controls]);
  return null;
}

function InfoPoller({ onInfo }: { onInfo: (i: Info) => void }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const id = setInterval(() => onInfo({ calls: gl.info.render.calls, triangles: gl.info.render.triangles, geometries: gl.info.memory.geometries, textures: gl.info.memory.textures, programs: gl.info.programs?.length ?? null }), 250);
    return () => clearInterval(id);
  }, [gl, onInfo]);
  return null;
}

function Studio() {
  const grid = useMemo(() => { const g = new THREE.GridHelper(4, 40, '#7d8790', '#c4ccd3'); g.position.y = 0.0005; return g; }, []);
  useEffect(() => () => { grid.geometry.dispose(); (grid.material as THREE.Material).dispose(); }, [grid]);
  return (
    <group name="studio">
      <hemisphereLight args={['#fff3dc', '#8d8a84', 0.9]} />
      <directionalLight position={[3, 5, 4]} intensity={1.6} color="#fff6e6" />
      <directionalLight position={[-4, 3, -2]} intensity={0.45} color="#d9e6ff" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} name="studio-floor"><circleGeometry args={[3, 64]} /><meshStandardMaterial color="#d6d6d3" roughness={0.6} /></mesh>
      <primitive object={grid} />
      <axesHelper args={[0.35]} />
    </group>
  );
}

export function HelloModuleApp() {
  const registry = useMemo(() => new AssetRegistry(), []);
  const [manifest, setManifest] = useState<LoadedManifest | null>(null);
  const [manifestError, setManifestError] = useState<string | null>(null);
  const [wanted, setWanted] = useState(true);
  const [loaded, setLoaded] = useState<LoadedModule | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mode, setMode] = useState<'studio' | 'sector'>('studio');
  const [instances, setInstances] = useState(0);
  const [info, setInfo] = useState<Info | null>(null);
  const handleRef = useRef<{ release(): void } | null>(null);

  useEffect(() => { loadAssetManifest().then(setManifest, (e: Error) => setManifestError(e.message)); return () => registry.dispose(); }, [registry]);
  // acquire while wanted; the release runs after the module has left the scene (its effect cleanup runs after the commit)
  useEffect(() => {
    if (!manifest || !wanted) return;
    let alive = true;
    registry.acquire(manifest.manifest, MODULE_ID).then((h) => { if (!alive) { h.release(); return; } handleRef.current = h; setLoaded(h.loaded); setLoadError(null); }, (e: Error) => { if (alive) setLoadError(e.message); });
    return () => { alive = false; };
  }, [manifest, wanted, registry]);
  useEffect(() => { if (!wanted && !loaded && handleRef.current) { handleRef.current.release(); handleRef.current = null; } }, [wanted, loaded]);
  const release = () => { setLoaded(null); setWanted(false); setInstances(0); };
  const reload = () => setWanted(true);

  const state: HelloState = {
    manifest: { ok: Boolean(manifest), sha256: manifest?.sha256 ?? null, kitVersion: manifest?.manifest.kitVersion ?? null, error: manifestError },
    module: loaded ? { id: loaded.module.id, verified: loaded.actualSha256 === loaded.expectedSha256, expectedSha256: loaded.expectedSha256, actualSha256: loaded.actualSha256, bytes: loaded.bytes, ...loaded.stats } : null,
    mounted: Boolean(loaded), mode, instances: loaded ? instances : 0, info, held: registry.held(), kit: { ...kitCounters },
  };
  const stateRef = useRef(state); stateRef.current = state;
  useEffect(() => { (window as unknown as { __hriEnhanced?: unknown }).__hriEnhanced = { state: () => stateRef.current }; return () => { delete (window as unknown as { __hriEnhanced?: unknown }).__hriEnhanced; }; }, []);

  const mod = loaded?.module ?? manifest?.manifest.modules.find((m) => m.id === MODULE_ID) ?? null;
  const fmt = (v: number[]) => v.map((x) => x.toFixed(3)).join(' × ');
  const sector = mode === 'sector';
  return (
    <div className="app hello">
      <Canvas camera={{ position: [2.3, 1.55, 2.7], fov: 40, near: 0.02, far: 600 }} dpr={[1, 2]} gl={{ antialias: true, preserveDrawingBuffer: true }} data-testid="hello-canvas">
        <color attach="background" args={['#dfe6ec']} />
        <CodeEnvironment intensity={sector ? 0.25 : 0.55} />
        {sector ? <Terminal plan={PLAN_NO_TREES} showRoof={false} /> : <Studio />}
        {loaded && <ModuleView registry={registry} loaded={loaded} mode={mode} onInstances={setInstances} />}
        <OrbitControls makeDefault maxPolarAngle={Math.PI / 2 - 0.02} />
        <ModeCamera sector={sector} />
        <InfoPoller onInfo={setInfo} />
        <FrameProbe name="enhanced-hello" />
      </Canvas>
      <aside className="hello-panel" aria-label="Hello Module">
        <p className="eyebrow">Enhanced Edition · G.1 · desarrollo</p>
        <h1>Hello Module</h1>
        <p className="hello-muted">Blender → glTF → three.js dentro del simulador. Obra propia; no forma parte de ninguna misión.</p>
        {manifestError && <p className="hello-error" role="alert">Manifiesto: {manifestError}</p>}
        {loadError && <p className="hello-error" role="alert">Módulo: {loadError}</p>}
        {mod && (
          <dl className="hello-facts">
            <dt>Módulo</dt><dd>{mod.title} (<code>{mod.id}</code>)</dd>
            <dt>Categoría §5.11</dt><dd>{mod.category} · sólido apoyado en el suelo</dd>
            <dt>Pivote</dt><dd>{mod.pivot}</dd>
            <dt>Tamaño nominal (m)</dt><dd>{fmt(mod.nominalSize)}</dd>
            <dt>Tamaño medido (m)</dt><dd>{fmt(mod.measuredSize)}</dd>
            <dt>Origen</dt><dd>{mod.provenance}</dd>
          </dl>
        )}
        {manifest && <p className="hello-muted">Kit <code>{manifest.manifest.kitVersion}</code> · manifiesto SHA-256 <code>{manifest.sha256.slice(0, 12)}…</code></p>}
        {loaded && <p data-testid="hello-verified" className="hello-ok">✓ SHA-256 verificado ({loaded.actualSha256.slice(0, 12)}…) · {loaded.bytes.toLocaleString('es-ES')} bytes · {loaded.stats.triangles} triángulos · {loaded.stats.materials} materiales</p>}
        {!loaded && !wanted && <p data-testid="hello-released" className="hello-muted">Recursos liberados.</p>}
        <div className="hello-row">
          {loaded ? <button onClick={release} data-testid="hello-release">Liberar recursos</button> : <button onClick={reload} disabled={wanted} data-testid="hello-load">Cargar módulo</button>}
          <button onClick={() => setMode(sector ? 'studio' : 'sector')} aria-pressed={sector} data-testid="hello-mode">{sector ? 'Ver en estudio' : 'Colocar en PY-1…PY-5'}</button>
        </div>
        {sector && <p className="hello-muted">Sector sin los árboles legacy: el resolvedor coloca {instances} instancias en los centros de PY-1…PY-5 del plano.</p>}
        {info && <p className="hello-muted" data-testid="hello-info">Renderer · llamadas {info.calls} · triángulos {info.triangles.toLocaleString('es-ES')} · geometrías {info.geometries} · texturas {info.textures} · programas {info.programs ?? '—'}</p>}
      </aside>
    </div>
  );
}
