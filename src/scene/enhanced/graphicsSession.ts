// Enhanced Edition P-4 (Master Plan v1.0 §5.10): what the Enhanced scene reports about itself (ready with the verified
// resources, or a fallback to the v1.0 scene and why) and how Replay judges a recorded graphics identity against this build.
// Pure, Node-testable (no React, no three.js).
import type { GraphicsAssets, GraphicsIdentity, GraphicsProfileId } from '../../sim/mission/graphics.ts';

export interface SceneGraphicsStatus { state: 'loading' | 'ready' | 'fallback'; assets: GraphicsAssets | null; reason: string | null }
let current: SceneGraphicsStatus = { state: 'loading', assets: null, reason: null };
const subscribers = new Set<(s: SceneGraphicsStatus) => void>();
/** Called by the Enhanced scene when its kit is verified and drawn, or when it falls back to the v1.0 scene. */
export function publishSceneGraphics(s: SceneGraphicsStatus): void { current = s; for (const f of subscribers) f(s); }
export function sceneGraphics(): SceneGraphicsStatus { return current; }
export function subscribeSceneGraphics(f: (s: SceneGraphicsStatus) => void): () => void { subscribers.add(f); return () => { subscribers.delete(f); }; }

export interface ReplayGraphicsVerdict {
  /** profile to render the replay with (the recorded one when this build has it) */
  profile: GraphicsProfileId;
  /** `exacto`: same profile version and every recorded resource hash equal; `aproximado`: rendered, but something differs;
   *  `legacy`: the Academic Edition scene (files before 0.3, or a legacy session) — fidelity as in v1.0 */
  fidelity: 'exacto' | 'aproximado' | 'legacy';
  warnings: string[];
  /** replay time (ms) from which the recorded session was rendered with the v1.0 scene (recorded fallback), or null */
  fallbackAt: number | null;
}
/** Judges a recorded graphics identity against this build: profile versions and the hashes of the installed resources. */
export function replayGraphicsVerdict(recorded: GraphicsIdentity | undefined, build: { profileVersions: Record<string, string>; manifestSha256: string | null; files: Record<string, string> }): ReplayGraphicsVerdict {
  if (!recorded || recorded.selected === 'legacy') return { profile: 'legacy', fidelity: 'legacy', warnings: [], fallbackAt: null };
  const warnings: string[] = [];
  const known = recorded.selected in build.profileVersions;
  if (!known) return { profile: 'legacy', fidelity: 'aproximado', warnings: [`El perfil gráfico «${recorded.selected}» de la sesión no existe en esta versión: se muestra la escena Legacy.`], fallbackAt: null };
  if (build.profileVersions[recorded.selected] !== recorded.profileVersion) warnings.push(`Versión del perfil distinta: sesión ${recorded.profileVersion}, esta versión ${build.profileVersions[recorded.selected]}.`);
  if (!recorded.assets) warnings.push('La sesión no registró sus recursos gráficos: no se pueden verificar.');
  else {
    if (recorded.assets.manifestSha256 !== build.manifestSha256) warnings.push('El manifiesto de recursos de esta versión no es el de la sesión.');
    const changed = recorded.assets.files.filter((f) => build.files[f.path] !== f.sha256).map((f) => f.path);
    if (changed.length) warnings.push(`Recursos distintos o ausentes (${changed.length}): ${changed.slice(0, 4).join(', ')}${changed.length > 4 ? '…' : ''}.`);
  }
  const fallbackAt = recorded.fallbacks.length ? Math.min(...recorded.fallbacks.map((f) => f.t_elapsed)) : null;
  return { profile: recorded.selected, fidelity: warnings.length ? 'aproximado' : 'exacto', warnings, fallbackAt };
}
