// Identity of the build that produced a session (block 6, R7). Injected at build time by vite.config.ts as the global
// __HRI_BUILD__ (full git commit, build time in UTC, working-tree state). Outside a Vite build (unit tests, tools) it
// is unknown. `appVersion` stays the human label; this is what identifies the code.
export interface BuildInfo {
  /** full git commit (40 hex) of HEAD when the bundle was built, or 'unknown' */
  commit: string;
  /** ISO 8601 UTC time of the build, or 'unknown' */
  builtAtUtc: string;
  /** true = no uncommitted changes when built; false = the build includes local changes; null = unknown */
  treeClean: boolean | null;
  /** number of paths reported by `git status --porcelain` at build time; null = unknown */
  dirtyPaths: number | null;
}
export const UNKNOWN_BUILD: BuildInfo = { commit: 'unknown', builtAtUtc: 'unknown', treeClean: null, dirtyPaths: null };
declare const __HRI_BUILD__: BuildInfo | undefined;
export const BUILD: BuildInfo = typeof __HRI_BUILD__ !== 'undefined' ? __HRI_BUILD__ : UNKNOWN_BUILD;
/** Short label for screens: «1a2b3c4d5e6f · 2026-12-08 10:15 UTC · árbol limpio». */
export function buildLabel(b: BuildInfo): string {
  if (b.commit === 'unknown') return 'compilación desconocida';
  const when = b.builtAtUtc === 'unknown' ? 'fecha desconocida' : `${b.builtAtUtc.slice(0, 10)} ${b.builtAtUtc.slice(11, 16)} UTC`;
  const tree = b.treeClean === null ? 'árbol desconocido' : b.treeClean ? 'árbol limpio' : `árbol con ${b.dirtyPaths ?? '?'} cambios sin confirmar`;
  return `${b.commit.slice(0, 12)} · ${when} · ${tree}`;
}
