// Enhanced Edition P-4 (Master Plan v1.0 §5.10): the graphics identity in the live views and in Replay.
//  - GraphicsSessionBridge (passenger): records in the session the profile selected and effective, its version, the verified
//    resources (SHA-256 of the manifest and of every file loaded), the render conditions, and every fallback with its moment.
//  - GraphicsCoherence (researcher): shows the session's graphics condition and warns if the researcher window renders with
//    another profile, or if the visual condition was broken by a fallback.
//  - ReplayGraphicsScene / ReplayGraphicsNotice (replay): render with the RECORDED profile, reproduce recorded fallbacks at
//    their moment, and say whether the visual condition can be reproduced faithfully. Academic files (0.1/0.2): v1.0 scene.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useThree } from '@react-three/fiber';
import type { PerspectiveCamera } from 'three';
import { PLAN } from '../../data/mission.ts';
import { Terminal } from '../../scene/Terminal.tsx';
import { StaticBatch } from '../../scene/StaticBatch.tsx';
import type { GraphicsIdentity, GraphicsProfileId } from '../../sim/mission/graphics.ts';
import type { ResolvedCheckin } from '../../sim/world/checkin.ts';
import { GRAPHICS_PROFILES } from '../../scene/enhanced/profiles.ts';
import { sceneGraphics, subscribeSceneGraphics, replayGraphicsVerdict, type SceneGraphicsStatus, type ReplayGraphicsVerdict } from '../../scene/enhanced/graphicsSession.ts';
import { ENHANCED_PILOT, ENHANCED_DEV_MODE, GRAPHICS_SELECTION, EnhancedPilotScene } from './enhancedPilot.tsx';

export function GraphicsSessionBridge({ sim }: { sim: { noteGraphics(g: GraphicsIdentity, fallbackReason?: string): boolean } }) {
  const gl = useThree((s) => s.gl), camera = useThree((s) => s.camera), size = useThree((s) => s.size);
  // per session object: a new session (new MissionSim) records its own identity
  const doneFor = useRef(new WeakMap<object, 'ready' | 'fallback'>());
  useEffect(() => {
    const done = { get current() { return doneFor.current.get(sim) ?? 'none'; }, set current(v: 'ready' | 'fallback' | 'none') { if (v !== 'none') doneFor.current.set(sim, v); } };
    const p = GRAPHICS_SELECTION.profile;
    const render = () => ({ dpr: gl.getPixelRatio(), bufferWidth: gl.domElement.width, bufferHeight: gl.domElement.height, viewportCss: [size.width, size.height] as [number, number], fov: (camera as PerspectiveCamera).fov ?? null });
    const base: GraphicsIdentity = { selected: p.id, effective: p.id, profileVersion: p.version, source: GRAPHICS_SELECTION.source, status: p.status, assets: null, render: render(), fallbacks: [], ...(ENHANCED_DEV_MODE ? { devMode: ENHANCED_DEV_MODE } : {}) };
    if (!ENHANCED_PILOT) { if (done.current === 'none') { sim.noteGraphics(base); done.current = 'ready'; } return; }
    const apply = (s: SceneGraphicsStatus) => {
      if (s.state === 'ready' && done.current === 'none') { sim.noteGraphics({ ...base, render: render(), assets: s.assets }); done.current = 'ready'; }
      if (s.state === 'fallback' && done.current !== 'fallback') { sim.noteGraphics({ ...base, effective: 'legacy', render: render(), assets: null }, s.reason ?? 'unknown'); done.current = 'fallback'; }
    };
    apply(sceneGraphics());
    return subscribeSceneGraphics(apply);
  }, [sim, gl, camera, size.width, size.height]);
  return null;
}

const LABEL: Record<string, string> = { legacy: 'Legacy (Academic Edition)', performance: 'Performance', balanced: 'Balanced', cinematic: 'Cinematic' };
export function GraphicsCoherence({ graphics }: { graphics?: GraphicsIdentity }) {
  const own = GRAPHICS_SELECTION.profile.id;
  if (!graphics) return <><dt>Gráficos</dt><dd data-testid="graphics-condition" data-session="unknown">sin registrar todavía</dd></>;
  const coherent = graphics.selected === own, broken = graphics.fallbacks.length > 0;
  return (
    <><dt>Gráficos</dt><dd data-testid="graphics-condition" data-session={graphics.selected} data-effective={graphics.effective} data-researcher={own} data-coherent={String(coherent)} data-broken={String(broken)}>
      {LABEL[graphics.selected] ?? graphics.selected} ({graphics.profileVersion}){graphics.assets ? ` · kit ${graphics.assets.kitVersion}` : ''}
      {broken ? <strong className="gfx-warning"> · condición visual rota: fallback a {LABEL[graphics.effective] ?? graphics.effective} ({graphics.fallbacks[0]!.reason})</strong> : null}
      {coherent ? null : <strong className="gfx-warning"> · esta ventana usa otro perfil ({LABEL[own] ?? own}): ábrela con el mismo</strong>}
    </dd></>
  );
}

function useReplayVerdict(graphics?: GraphicsIdentity): ReplayGraphicsVerdict | null {
  const [v, setV] = useState<ReplayGraphicsVerdict | null>(null);
  useEffect(() => {
    let alive = true;
    const versions = Object.fromEntries(Object.values(GRAPHICS_PROFILES).map((p) => [p.id, p.version]));
    if (!graphics || graphics.selected === 'legacy') { setV(replayGraphicsVerdict(graphics, { profileVersions: versions, manifestSha256: null, files: {} })); return; }
    // the asset loader stays out of the main bundle (loaded only when a recorded Enhanced session is replayed)
    import('../../scene/enhanced/assets.ts').then((a) => a.loadAssetManifest()).then((m) => alive && setV(replayGraphicsVerdict(graphics, { profileVersions: versions, manifestSha256: m.sha256, files: Object.fromEntries(m.manifest.files.map((f) => [f.path, f.sha256])) })),
      () => alive && setV(replayGraphicsVerdict(graphics, { profileVersions: versions, manifestSha256: null, files: {} })));
    return () => { alive = false; };
  }, [graphics]);
  return v;
}
/** Replay scene: the recorded profile; from a recorded fallback on, the v1.0 scene (as the participant saw it). */
export function ReplayGraphicsScene({ graphics, t, checkin, showRoof }: { graphics?: GraphicsIdentity; t: number; checkin?: ResolvedCheckin; showRoof: boolean }) {
  const v = useReplayVerdict(graphics);
  const gl = useThree((s) => s.gl);
  const profile: GraphicsProfileId = v?.profile ?? 'legacy';
  const enhanced = profile !== 'legacy' && !(v?.fallbackAt !== null && v?.fallbackAt !== undefined && t >= v.fallbackAt);
  const lighting = enhanced ? GRAPHICS_PROFILES[profile].lighting : null;
  useMemo(() => { if (lighting && lighting.shadowMap > 0) gl.shadowMap.enabled = true; }, [gl, lighting]);
  if (!enhanced) return <StaticBatch key={checkin ? 'checkin' : 'plain'}><Terminal plan={PLAN} checkin={checkin} showRoof={showRoof} /></StaticBatch>;
  return <EnhancedPilotScene key={`${profile}-${checkin ? 'checkin' : 'plain'}`} checkin={checkin} showRoof={showRoof} scope="terminal" tier={profile as 'performance' | 'balanced' | 'cinematic'} lighting={lighting} />;
}
function useSceneStatus(): SceneGraphicsStatus {
  const [s, setS] = useState(sceneGraphics());
  useEffect(() => subscribeSceneGraphics(setS), []);
  return s;
}
export function ReplayGraphicsNotice({ graphics, t }: { graphics?: GraphicsIdentity; t: number }) {
  const v = useReplayVerdict(graphics);
  const scene = useSceneStatus();
  if (!v) return null;
  const fb = v.fallbackAt !== null && t >= v.fallbackAt;
  const failed = v.profile !== 'legacy' && !fb && scene.state === 'fallback';
  return (
    <p className="replay-graphics" data-testid="replay-graphics" data-fidelity={failed ? 'aproximado' : v.fidelity} data-profile={v.profile} data-fallback={String(fb)}>
      Condición gráfica: {graphics ? `${LABEL[graphics.selected] ?? graphics.selected} (${graphics.profileVersion})` : 'Legacy (sesión sin registro gráfico, Academic Edition)'} ·{' '}
      {v.fidelity === 'exacto' ? 'reproducción exacta de los recursos' : v.fidelity === 'legacy' ? 'escena Legacy' : <strong className="gfx-warning">reproducción aproximada: {v.warnings.join(' ')}</strong>}
      {fb ? <strong className="gfx-warning"> · desde aquí la sesión se vio con la escena Legacy (fallback registrado: {graphics!.fallbacks[0]!.reason})</strong> : null}
      {failed ? <strong className="gfx-warning"> · esta reproducción no pudo cargar los recursos Enhanced ({scene.reason}): se muestra la escena Legacy, no la condición original</strong> : null}
    </p>
  );
}
