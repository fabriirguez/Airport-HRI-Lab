import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { execSync } from 'node:child_process';

/** Build identity injected into the bundle (block 6, R7): full commit, UTC build time and working-tree state. */
function buildInfo() {
  const git = (cmd: string) => execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  try {
    const dirty = git('git status --porcelain').split('\n').filter(Boolean).length;
    return { commit: git('git rev-parse HEAD'), builtAtUtc: new Date().toISOString(), treeClean: dirty === 0, dirtyPaths: dirty };
  } catch {
    return { commit: 'unknown', builtAtUtc: new Date().toISOString(), treeClean: null, dirtyPaths: null };
  }
}

export default defineConfig({
  plugins: [react()], server: { port: 5173 }, build: { chunkSizeWarningLimit: 2000 },
  define: { __HRI_BUILD__: JSON.stringify(buildInfo()) },
});
