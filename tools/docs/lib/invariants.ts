// Invariants of the documentation phase: the functional version stays exactly as tagged.
import { execFileSync } from 'node:child_process';
import { git, REPO, SOURCE_TAG, sourceCommit } from './env.ts';

export const EXPECTED_SOURCE_COMMIT = '79766630b437dded764d1add1495de146f78c172';
/** Paths the docs branch must not change with respect to the tag (the simulator, its tests and its build inputs). */
export const FROZEN_PATHS = ['src', 'tests', 'package.json', 'package-lock.json', 'vite.config.ts', 'index.html', 'tsconfig.json', 'playwright.config.ts', 'vitest.config.ts', 'floorplans'];

export interface InvariantResult { name: string; ok: boolean; detail: string }

export function checkInvariants(): InvariantResult[] {
  const out: InvariantResult[] = [];
  const tag = sourceCommit();
  out.push({ name: `tag ${SOURCE_TAG} → ${EXPECTED_SOURCE_COMMIT.slice(0, 7)}`, ok: tag === EXPECTED_SOURCE_COMMIT, detail: tag });
  let diff = '';
  try { execFileSync('git', ['diff', '--quiet', SOURCE_TAG, '--', ...FROZEN_PATHS], { cwd: REPO }); }
  catch { diff = git('diff', '--stat', SOURCE_TAG, '--', ...FROZEN_PATHS); }
  out.push({ name: `git diff ${SOURCE_TAG} -- ${FROZEN_PATHS.join(' ')}`, ok: diff === '', detail: diff || 'vacío' });
  const tracked = git('ls-files', 'assets/reference-private');
  out.push({ name: 'assets/reference-private sin archivos versionados', ok: tracked === '', detail: tracked || 'ninguno' });
  return out;
}

// CLI: node --no-warnings tools/docs/lib/invariants.ts
if (import.meta.url === `file://${process.argv[1]}`) {
  const r = checkInvariants();
  for (const x of r) console.log(`${x.ok ? 'OK  ' : 'FAIL'} ${x.name} · ${x.detail}`);
  if (r.some((x) => !x.ok)) process.exit(1);
}
