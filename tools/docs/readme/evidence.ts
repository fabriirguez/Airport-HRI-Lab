// E2 · How facts.ts obtains the test figures, with the two guards added after the Codex review of phase E:
//   C-1 · a unit-test figure counts only if Vitest ran NOW, exited 0, wrote a fresh report (removed before the run, written
//         after it started) and that report says every test passed; a cached or failed run is never taken as evidence;
//   C-2 · listing the end-to-end tests must not write anything: playwright.config.ts adds a JSON reporter whose output,
//         test-results/e2e-report.json, `playwright test --list` used to overwrite. The listing runs with the list
//         reporter only, and the state of that file (absent, or its SHA-256, size and mtime) must be the same after it.
// Both are exercised, with failing and passing cases, by tools/docs/validation/tests/readme-evidence.regression.ts.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { REPO } from '../lib/env.ts';

export interface VitestReport { success?: boolean; numTotalTests: number; numPassedTests: number; numFailedTests: number; numPendingTests?: number; numTodoTests?: number; testResults: unknown[] }
export interface VitestRun { status: number | null; reportPath: string; startedAt: number }

/** C-1 · the problems of a Vitest run as evidence (empty = valid); reportPath is absolute */
export function vitestRunProblems(run: VitestRun): string[] {
  const p: string[] = [];
  if (run.status !== 0) p.push(`vitest exited with ${String(run.status)}`);
  if (!existsSync(run.reportPath)) return [...p, 'no report was written by this run'];
  if (statSync(run.reportPath).mtimeMs < run.startedAt) p.push('the report is older than this run (a cached report)');
  let r: VitestReport;
  try { r = JSON.parse(readFileSync(run.reportPath, 'utf8')) as VitestReport; } catch { return [...p, 'the report is not valid JSON']; }
  if (r.success !== true) p.push(`the report says success = ${String(r.success)}`);
  if (r.numFailedTests !== 0) p.push(`${r.numFailedTests} tests failed`);
  if (!(r.numTotalTests > 0) || r.numPassedTests !== r.numTotalTests) p.push(`${r.numPassedTests} of ${r.numTotalTests} tests passed`);
  return p;
}

/** C-1 · runs Vitest on the repository now and returns its report, or throws with the reasons */
export function runVitest(reportRel: string, args: string[] = [], cwd = REPO): VitestReport {
  const reportPath = join(cwd, reportRel);
  mkdirSync(dirname(reportPath), { recursive: true }); rmSync(reportPath, { force: true });
  const startedAt = Date.now();
  const r = spawnSync('npx', ['vitest', 'run', ...args, '--reporter=json', `--outputFile=${reportPath}`], { cwd, encoding: 'utf8', stdio: 'ignore' });
  const problems = vitestRunProblems({ status: r.status, reportPath, startedAt });
  if (problems.length) throw new Error(`unit tests are not valid evidence: ${problems.join('; ')}`);
  return JSON.parse(readFileSync(reportPath, 'utf8')) as VitestReport;
}

export const E2E_REPORT = 'test-results/e2e-report.json';
export type FileState = { exists: false } | { exists: true; sha256: string; bytes: number; mtimeMs: number };
export function fileState(path: string): FileState {
  if (!existsSync(path)) return { exists: false };
  const b = readFileSync(path), s = statSync(path);
  return { exists: true, sha256: createHash('sha256').update(b).digest('hex'), bytes: b.length, mtimeMs: s.mtimeMs };
}
export const sameState = (a: FileState, b: FileState) => JSON.stringify(a) === JSON.stringify(b);
export const LIST_ARGS = ['playwright', 'test', '--list', '--reporter=list'];

/** C-2 · lists the end-to-end tests without writing the JSON report; throws if the report changed during the listing */
export function listE2E(cwd = REPO, args = LIST_ARGS, env?: NodeJS.ProcessEnv): { total: number; files: number; before: FileState; after: FileState } {
  const report = join(cwd, E2E_REPORT), before = fileState(report);
  const r = spawnSync('npx', args, { cwd, encoding: 'utf8', maxBuffer: 1 << 26, env: env ?? process.env });
  const after = fileState(report);
  if (!sameState(before, after)) throw new Error(`listing the e2e tests changed ${E2E_REPORT} (before ${JSON.stringify(before)}, after ${JSON.stringify(after)})`);
  const m = /Total: (\d+) tests? in (\d+) files?/.exec(r.stdout ?? '');
  if (r.status !== 0 || !m) throw new Error(`playwright --list failed (exit ${String(r.status)}): ${(r.stderr ?? '').slice(0, 300)}`);
  return { total: Number(m[1]), files: Number(m[2]), before, after };
}
