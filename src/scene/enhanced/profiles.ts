// Enhanced Edition graphics profiles (Master Plan v1.0 §5.2, D-036). Pure and unit-tested.
// The profile is chosen ONCE, before the page builds its scene (URL `?gfx=`, else the build configuration `VITE_HRI_GFX`,
// else `legacy`) and never changes while the page lives: there is no UI or command to switch it (§5.10 (b)).
// `legacy` is the Academic Edition scene, untouched. In G.1 the three Enhanced profiles are SKELETONS: they are declared,
// selectable and reported, but they still render the legacy scene; the page says so (§G.1.3 of the brief).

export type GraphicsProfileId = 'legacy' | 'performance' | 'balanced' | 'cinematic';
export type ProfileStatus = 'reference' | 'skeleton' | 'available';

export interface GraphicsProfile {
  id: GraphicsProfileId;
  /** version of the profile DEFINITION (lighting rig, tone mapping, exposure, post, DPR cap); recorded with sessions later (P-4) */
  version: string;
  status: ProfileStatus;
  /** device-pixel-ratio cap the profile will apply once implemented (null = the v1.0 behaviour, [1, 2]) */
  dprCap: number | null;
  /** short Spanish label for the UI (the simulator UI stays in Spanish, D-035) */
  label: string;
}

export const GRAPHICS_PROFILES: Readonly<Record<GraphicsProfileId, GraphicsProfile>> = {
  legacy: { id: 'legacy', version: 'legacy@1', status: 'reference', dprCap: null, label: 'Legacy (Academic Edition)' },
  performance: { id: 'performance', version: 'performance@0', status: 'skeleton', dprCap: 1, label: 'Performance' },
  balanced: { id: 'balanced', version: 'balanced@0', status: 'skeleton', dprCap: 1.5, label: 'Balanced' },
  cinematic: { id: 'cinematic', version: 'cinematic@0', status: 'skeleton', dprCap: 2, label: 'Cinematic' },
};

export const DEFAULT_PROFILE: GraphicsProfileId = 'legacy';
export const isProfileId = (v: unknown): v is GraphicsProfileId => typeof v === 'string' && v in GRAPHICS_PROFILES;

export interface ProfileSelection {
  profile: GraphicsProfile;
  source: 'url' | 'config' | 'default';
  /** what was asked for, verbatim, when it was not a known profile (the page then falls back to `legacy` and says so) */
  rejected: string | null;
  /** the Enhanced rendering of this profile exists; false = it renders the legacy scene for now */
  implemented: boolean;
}

/** Resolves the profile from the URL query (`?gfx=`) and the build configuration. Unknown values are rejected, never guessed. */
export function selectProfile(search: string, configured?: string | null): ProfileSelection {
  const fromUrl = new URLSearchParams(search).get('gfx');
  const pick = (value: string, source: ProfileSelection['source']): ProfileSelection | null => {
    const v = value.trim().toLowerCase();
    if (!isProfileId(v)) return null;
    const profile = GRAPHICS_PROFILES[v];
    return { profile, source, rejected: null, implemented: profile.status !== 'skeleton' };
  };
  if (fromUrl !== null && fromUrl !== '') {
    const s = pick(fromUrl, 'url');
    if (s) return s;
    return { profile: GRAPHICS_PROFILES[DEFAULT_PROFILE], source: 'default', rejected: fromUrl, implemented: true };
  }
  if (configured) {
    const s = pick(configured, 'config');
    if (s) return s;
    return { profile: GRAPHICS_PROFILES[DEFAULT_PROFILE], source: 'default', rejected: configured, implemented: true };
  }
  return { profile: GRAPHICS_PROFILES[DEFAULT_PROFILE], source: 'default', rejected: null, implemented: true };
}

/** Notice shown by the page when the selection is not the plain legacy default (null = nothing to show). */
export function profileNotice(sel: ProfileSelection): string | null {
  if (sel.rejected !== null) return `Perfil gráfico «${sel.rejected}» desconocido: se usa Legacy (Academic Edition).`;
  if (!sel.implemented) return `Perfil gráfico «${sel.profile.label}»: esqueleto, todavía no implementado (G.1). Se muestra la escena Legacy.`;
  return null;
}
