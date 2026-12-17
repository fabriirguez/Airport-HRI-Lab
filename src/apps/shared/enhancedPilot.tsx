// Enhanced scene entry (Master Plan v1.0 §5.2, §13.4). The Enhanced scene is drawn when the page's graphics profile is an
// Enhanced one (?gfx=performance|balanced|cinematic, development profiles since G.3) or with the development parameter
// ?enhanced=pilot|sector of G.2 (G.2 look, no G.3 lighting). Everything else is the v1.0 scene. The scene code is loaded
// only then. The profile is fixed for the page's lifetime (§5.10 (b)).
import { lazy, Suspense, type ComponentProps } from 'react';
import { selectProfile, GRAPHICS_PROFILES } from '../../scene/enhanced/profiles.ts';

const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const DEV = q.get('enhanced');
const SEL = selectProfile(q.toString() ? `?${q.toString()}` : '', (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.['VITE_HRI_GFX']);
const PROFILE = SEL.profile.status === 'development' ? SEL.profile : null;
export const ENHANCED_PILOT = DEV === 'pilot' || DEV === 'sector' || PROFILE !== null;
/** lighting tier: the profile's, or 'g2' for the G.2 development parameter */
export const ENHANCED_TIER: 'g2' | 'performance' | 'balanced' | 'cinematic' = PROFILE ? (PROFILE.id as 'performance' | 'balanced' | 'cinematic') : 'g2';
/** device-pixel-ratio range of the canvases: the v1.0 [1, 2] unless an Enhanced profile caps it (H-13) */
export const ENHANCED_DPR: [number, number] = PROFILE?.dprCap ? [1, PROFILE.dprCap] : [1, 2];
/** Cinematic: the canvas creates its shadow map from the start (no material compiles twice) */
export const ENHANCED_SHADOWS: false | 'percentage' = PROFILE && (PROFILE.lighting?.shadowMap ?? 0) > 0 ? 'percentage' : false;
// G.4: the Enhanced profiles draw the whole terminal; ?enhanced=pilot keeps the G.2 section, ?enhanced=sector the cost proxy
const SCOPE = DEV === 'sector' ? 'sector' : DEV === 'pilot' ? 'section' : 'terminal';
const PilotScene = lazy(() => import('../../scene/enhanced/pilotScene.tsx').then((m) => ({ default: m.PilotScene })));
export function EnhancedPilotScene(props: Omit<ComponentProps<typeof PilotScene>, 'scope' | 'tier'>) {
  return <Suspense fallback={null}><PilotScene {...props} scope={SCOPE} tier={ENHANCED_TIER} lighting={PROFILE ? GRAPHICS_PROFILES[PROFILE.id].lighting : null} /></Suspense>;
}
