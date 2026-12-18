// Enhanced G.1: the graphics profile of this page (Master Plan v1.0 §5.2, §5.10 (b)), chosen once from the URL (?gfx=), else
// the build configuration (VITE_HRI_GFX), else legacy, and read-only for the page's lifetime. The default (legacy) renders
// exactly the Academic Edition and shows no notice. Kept in the apps layer so that main.tsx imports only apps (ARCHITECTURE).
import { selectProfile, profileNotice } from '../../scene/enhanced/profiles.ts';

export const GRAPHICS = selectProfile(location.search, (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.['VITE_HRI_GFX']);
(window as unknown as { __hriGraphics?: unknown }).__hriGraphics = Object.freeze({ id: GRAPHICS.profile.id, version: GRAPHICS.profile.version, status: GRAPHICS.profile.status, source: GRAPHICS.source, implemented: GRAPHICS.implemented, rejected: GRAPHICS.rejected, disabled: GRAPHICS.disabled ?? null });
const NOTICE = profileNotice(GRAPHICS);

export function GraphicsProfileNotice() {
  return NOTICE ? <div className="gfx-notice" role="status" data-testid="graphics-profile-notice">{NOTICE}</div> : null;
}
