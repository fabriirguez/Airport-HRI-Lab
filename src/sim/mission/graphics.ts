// Enhanced Edition P-4 (Master Plan v1.0 §5.10, D-040): the graphics identity of a session, recorded in the exported data.
// Pure types (no React, no three.js). The profile is chosen before the session and cannot be changed during it; a fallback
// (assets that fail, lost WebGL context) is not a profile change: it is recorded with the moment it happened.
export type GraphicsProfileId = 'legacy' | 'performance' | 'balanced' | 'cinematic';
export interface GraphicsAssets {
  /** kit version and SHA-256 of the asset manifest actually used, and the SHA-256 of every file actually loaded (verified) */
  kitVersion: string; manifestSha256: string; files: Array<{ path: string; sha256: string }>;
}
export interface GraphicsRender { dpr: number; bufferWidth: number; bufferHeight: number; viewportCss: [number, number]; fov: number | null }
export interface GraphicsFallback { t_elapsed: number; from: GraphicsProfileId; to: GraphicsProfileId; reason: string }
export interface GraphicsIdentity {
  /** the profile chosen for the session (URL `?gfx=` or build configuration; `legacy` by default) */
  selected: GraphicsProfileId;
  /** the profile actually rendered now: equal to `selected` unless a fallback happened */
  effective: GraphicsProfileId;
  /** version of the profile definition, e.g. `balanced@1` */
  profileVersion: string;
  source: 'url' | 'config' | 'default';
  /** `reference` (legacy), `development` (Enhanced profiles not yet validated for studies) */
  status: string;
  assets: GraphicsAssets | null;
  render: GraphicsRender | null;
  fallbacks: GraphicsFallback[];
  /** development parameter of the page (`?enhanced=pilot|sector`), never offered to participants; absent otherwise */
  devMode?: string;
}
