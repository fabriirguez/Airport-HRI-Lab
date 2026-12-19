// Enhanced Edition graphics profiles (Master Plan v1.0 §5.2, D-036). Pure and unit-tested.
// The profile is chosen ONCE, before the page builds its scene (URL `?gfx=`, else the build configuration `VITE_HRI_GFX`,
// else `legacy`) and never changes while the page lives: there is no UI or command to switch it (§5.10 (b)).
// `legacy` is the Academic Edition scene, untouched. Since G.6 the profile is recorded in the exported session (P-4, §5.10):
// `balanced` is the Enhanced profile for studies, `cinematic` is for demonstrations and recordings (a notice says so), and
// `performance` is DISABLED in the first Enhanced release (D-050: it does not meet its §8.2 budgets; a request for it draws
// the legacy scene and says so).

export type GraphicsProfileId = 'legacy' | 'performance' | 'balanced' | 'cinematic';
export type ProfileStatus = 'reference' | 'skeleton' | 'development' | 'available' | 'demo' | 'disabled';

export interface GraphicsProfile {
  id: GraphicsProfileId;
  /** version of the profile DEFINITION (lighting rig, tone mapping, exposure, post, DPR cap); recorded with sessions (P-4) */
  version: string;
  status: ProfileStatus;
  /** device-pixel-ratio cap the profile will apply once implemented (null = the v1.0 behaviour, [1, 2]) */
  dprCap: number | null;
  /** short Spanish label for the UI (the simulator UI stays in Spanish, D-035) */
  label: string;
  /** lighting tier of the Enhanced scene (G.3, §4.3/§5.2): actor shadow-map size (0 = none: soft occlusion and contact shadows
   *  only; architecture never casts, no hard sun shafts), environment captured from the hall or generated in code */
  lighting: { shadowMap: number; hallEnvironment: boolean } | null;
}

export const GRAPHICS_PROFILES: Readonly<Record<GraphicsProfileId, GraphicsProfile>> = {
  legacy: { id: 'legacy', version: 'legacy@1', status: 'reference', dprCap: null, label: 'Legacy (Academic Edition)', lighting: null },
  performance: { id: 'performance', version: 'performance@1', status: 'disabled', dprCap: 1, label: 'Performance', lighting: { shadowMap: 0, hallEnvironment: false } },
  balanced: { id: 'balanced', version: 'balanced@1', status: 'available', dprCap: 1.5, label: 'Balanced', lighting: { shadowMap: 0, hallEnvironment: true } },
  cinematic: { id: 'cinematic', version: 'cinematic@1', status: 'demo', dprCap: 2, label: 'Cinematic', lighting: { shadowMap: 4096, hallEnvironment: true } },
};

export const DEFAULT_PROFILE: GraphicsProfileId = 'legacy';
export const isProfileId = (v: unknown): v is GraphicsProfileId => typeof v === 'string' && v in GRAPHICS_PROFILES;
/** the profile draws the Enhanced scene (otherwise the page draws the v1.0 scene) */
export const rendersEnhanced = (p: GraphicsProfile): boolean => p.lighting !== null && (p.status === 'available' || p.status === 'demo' || p.status === 'development');

export interface ProfileSelection {
  profile: GraphicsProfile;
  source: 'url' | 'config' | 'default';
  /** what was asked for, verbatim, when it was not a known profile (the page then falls back to `legacy` and says so) */
  rejected: string | null;
  /** the Enhanced rendering of this profile exists; false = it renders the legacy scene for now */
  implemented: boolean;
  /** a known profile that is disabled in this release: the page uses `legacy` and says so */
  disabled?: GraphicsProfileId;
}

/** Resolves the profile from the URL query (`?gfx=`) and the build configuration. Unknown values are rejected, never guessed. */
export function selectProfile(search: string, configured?: string | null): ProfileSelection {
  const fromUrl = new URLSearchParams(search).get('gfx');
  const pick = (value: string, source: ProfileSelection['source']): ProfileSelection | null => {
    const v = value.trim().toLowerCase();
    if (!isProfileId(v)) return null;
    const profile = GRAPHICS_PROFILES[v];
    if (profile.status === 'disabled') return { profile: GRAPHICS_PROFILES[DEFAULT_PROFILE], source: 'default', rejected: null, implemented: true, disabled: profile.id };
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
  if (sel.disabled) return `Perfil gráfico «${GRAPHICS_PROFILES[sel.disabled].label}» deshabilitado en esta versión (no cumple sus presupuestos de rendimiento): se usa Legacy (Academic Edition).`;
  if (sel.profile.status === 'development') return `Perfil gráfico «${sel.profile.label}» · Enhanced Edition en desarrollo: no usar en sesiones de estudio.`;
  if (sel.profile.status === 'demo') return `Perfil gráfico «${sel.profile.label}» · para demostraciones y grabaciones: en sesiones de estudio usa Balanced o Legacy.`;
  return null;
}
