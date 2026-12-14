// D6 · Runs a documentation tool AS IT WAS at an earlier commit (default 8b4ef35, the end of phase D5), so that a
// regression can show that a defective case PASSED with the previous tool and fails with the corrected one. The commit's
// tree is extracted once with `git archive` into tools/docs/.cache/before-<sha> (ignored by Git); the old tool runs there
// with GIT_DIR / GIT_WORK_TREE pointing at this repository, so its git calls see the same history and tags. Inputs are
// passed as absolute paths; whatever the old tool writes stays inside the extracted tree (never in docs/).
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { abs, REPO } from './env.ts';

export const BEFORE = '8b4ef35';
export function beforeTree(sha = BEFORE): string {
  const dir = abs(`tools/docs/.cache/before-${sha}`);
  if (!existsSync(join(dir, 'tools/docs/lib/env.ts'))) {
    mkdirSync(dir, { recursive: true });
    const tar = execFileSync('git', ['archive', '--format=tar', sha], { cwd: REPO, maxBuffer: 1 << 30 });
    execFileSync('tar', ['-x', '-C', dir], { input: tar, maxBuffer: 1 << 30 });
  }
  return dir;
}
export interface BeforeRun { exit: number | null; stdout: string; stderr: string; uncaught: boolean }
/** `script` is repo-relative (e.g. tools/docs/validation/t4-compare.ts); `args` must use absolute paths for inputs. */
export function runBefore(script: string, args: string[], sha = BEFORE): BeforeRun {
  const dir = beforeTree(sha);
  const r = spawnSync('node', ['--no-warnings', join(dir, script), ...args], { cwd: dir, encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, GIT_DIR: abs('.git'), GIT_WORK_TREE: dir } });
  // an uncaught exception prints a stack («    at …») to stderr and exits 1 without a structured result. F.2 (F-E04): a
  // thrown value that is not an Error (throw "boom") prints no stack; Node then ends stderr with its «Node.js vX.Y.Z» line
  // and the «--trace-uncaught» hint, which are taken as an uncaught exception too. F.2 review (F2R-4): an uncaught exception
  // never exits 0, so a run that exits 0 is not one, whatever it printed to stderr
  const err = r.stderr ?? '';
  return { exit: r.status, stdout: r.stdout ?? '', stderr: err.slice(-600), uncaught: r.status !== 0 && (/\n\s+at /.test(err) || /--trace-uncaught/.test(err) || /(^|\n)Node\.js v\d+\.\d+\.\d+\s*$/.test(err)) };
}
