// E2 · Negative regression of the three tool findings of the Codex review of phase E. Each case is run with the corrected
// code and, where the defect can be expressed, with the logic of 5d02ab8 (end of phase E) to record that it passed there.
//   C-1 · facts.ts took the unit-test figures from a Vitest JSON without checking the run: a failed run, a missing or a
//         cached report, a report with failures. Cases with synthetic reports (controlled content and mtime) and two real
//         runs: Vitest on a test file that does not exist (exit 1) and the real suite (positive control).
//   C-2 · `playwright test --list` also ran the JSON reporter of playwright.config.ts and rewrote test-results/e2e-report.json.
//         Run in a sandbox (the tag's tests and configuration extracted into tools/docs/.cache, never the repository's
//         test-results/): the old command must be detected by the guard, the corrected one must list 122 tests and leave
//         the file intact. The repository's own report is then checked to be untouched by the corrected listing.
//   C-4 · retext-json.ts compared the non-text fields of a JSON with a copy of themselves. A floor width changed from 144
//         to 999 in memory (and a changed top-level field) must be rejected by the comparison with b98294b; the old
//         comparison accepted them.
//         E3 (Codex review of E2): the C-4 cases run retextFile(), the real write path of retext-json.ts with its guard, on
//         scratch copies of the three targets. Every altered copy (also with its Spanish descriptive fields back, so that
//         the tool would rewrite it) must be rejected AND left byte-identical; a valid copy with Spanish fields must be
//         rewritten to the committed English file. The same altered copy is given to a copy of retext-json.ts without
//         the guard: it writes the file, which these cases catch. The repository's own targets must stay untouched.
// Writes docs/technical/validation/readme-evidence-regression.json. Exit 1 if any case does not behave as expected.
// Usage: node --no-warnings tools/docs/validation/tests/readme-evidence.regression.ts
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { abs, REPO, SOURCE_TAG } from '../../lib/env.ts';
import { record } from '../../lib/manifest.ts';
import { E2E_REPORT, fileState, LIST_ARGS, listE2E, runVitest, sameState, vitestRunProblems, type VitestRun } from '../../readme/evidence.ts';
import { atBase, rest, retextFile, TARGETS, REF, type Target } from '../../i18n/retext-json.ts';

const OUT = 'docs/technical/validation/readme-evidence-regression.json', WORK = 'tools/docs/.cache/readme-evidence-regression';
type Row = { finding: string; id: string; what: string; expected: 'detected' | 'passes'; result: 'detected' | 'passes'; detail: unknown; before?: { logic: string; result: 'detected' | 'passes' }; ok: boolean };
const rows: Row[] = [];
const add = (r: Omit<Row, 'ok'>) => { const ok = r.result === r.expected && (!r.before || r.before.result === 'passes'); rows.push({ ...r, ok }); console.log(`${ok ? 'OK  ' : 'FAIL'} [${r.finding}] ${r.id.padEnd(30)} ${r.result}${r.before ? ` · before (${r.before.logic}): ${r.before.result}` : ''}`); };
rmSync(abs(WORK), { recursive: true, force: true }); mkdirSync(abs(WORK), { recursive: true });

// ---------------------------------------------------------------- C-1 · unit-test evidence
const good = { success: true, numTotalTests: 252, numPassedTests: 252, numFailedTests: 0, numPendingTests: 0, numTodoTests: 0, testResults: [] };
const synthetic: Array<{ id: string; what: string; status: number | null; report?: object; staleBy?: number; expected: Row['expected'] }> = [
  { id: 'vitest-valid', what: 'exit 0, fresh report, 252 of 252 passed (positive control)', status: 0, report: good, expected: 'passes' },
  { id: 'vitest-failed-run', what: 'exit 1 and a report with 2 failures', status: 1, report: { ...good, success: false, numPassedTests: 250, numFailedTests: 2 }, expected: 'detected' },
  { id: 'vitest-cached-report', what: 'exit 0 but the report predates the run (the cache of an earlier run)', status: 0, report: good, staleBy: 3_600_000, expected: 'detected' },
  { id: 'vitest-no-report', what: 'exit 0 but no report written', status: 0, expected: 'detected' },
  { id: 'vitest-success-false', what: 'exit 0, fresh report that says success = false', status: 0, report: { ...good, success: false }, expected: 'detected' },
  { id: 'vitest-skipped', what: 'exit 0, fresh report, 251 passed and 1 skipped', status: 0, report: { ...good, numPassedTests: 251, numPendingTests: 1 }, expected: 'detected' },
];
for (const c of synthetic) {
  const reportPath = abs(join(WORK, `${c.id}.json`)), startedAt = Date.now() - 1000;
  if (c.report) { writeFileSync(reportPath, JSON.stringify(c.report)); if (c.staleBy) { const t = (startedAt - c.staleBy) / 1000; utimesSync(reportPath, t, t); } }
  const run: VitestRun = { status: c.status, reportPath, startedAt }, problems = vitestRunProblems(run);
  // the logic of 5d02ab8: the JSON was read when it existed, with no check of the exit status, its age or its content
  add({ finding: 'C-1', id: c.id, what: c.what, expected: c.expected, result: problems.length ? 'detected' : 'passes', detail: problems, ...(c.expected === 'detected' && c.report ? { before: { logic: 'facts.ts at 5d02ab8: report read if present', result: existsSync(reportPath) ? 'passes' : 'detected' } } : {}) });
}
for (const c of [{ id: 'vitest-real-missing-file', what: 'real Vitest run on a test file that does not exist (exit 1)', args: ['tests/unit/does-not-exist.test.ts'], expected: 'detected' as const }, { id: 'vitest-real-suite', what: 'real Vitest run of the whole unit suite (positive control)', args: [], expected: 'passes' as const }]) {
  let result: Row['result'] = 'passes', detail: unknown;
  try { const r = runVitest(join(WORK, `${c.id}.json`), c.args); detail = `${r.numPassedTests}/${r.numTotalTests} passed in ${r.testResults.length} files`; } catch (e) { result = 'detected'; detail = String((e as Error).message); }
  add({ finding: 'C-1', id: c.id, what: c.what, expected: c.expected, result, detail });
}

// ---------------------------------------------------------------- C-2 · listing the e2e tests must not write the report
const SANDBOX = abs(join(WORK, 'e2e-sandbox'));
mkdirSync(SANDBOX, { recursive: true });
execFileSync('tar', ['-x', '-C', SANDBOX], { input: execFileSync('git', ['archive', '--format=tar', SOURCE_TAG, 'tests', 'src', 'docs/STATE_CATALOGUE.md', 'package.json', 'playwright.config.ts', 'tsconfig.json', 'vite.config.ts', 'index.html'], { cwd: REPO, maxBuffer: 1 << 30 }), maxBuffer: 1 << 30 });
const env = { ...process.env, GIT_DIR: abs('.git'), GIT_WORK_TREE: SANDBOX };
const seed = () => { mkdirSync(join(SANDBOX, 'test-results'), { recursive: true }); writeFileSync(join(SANDBOX, E2E_REPORT), '{"note":"stand-in for the report of a real e2e run"}\n'); const t = Date.now() / 1000 - 3600; utimesSync(join(SANDBOX, E2E_REPORT), t, t); };
for (const c of [
  { id: 'list-old-command', what: 'the listing of 5d02ab8 (`playwright test --list`, reporters of the configuration) over an existing report', args: ['playwright', 'test', '--list'], expected: 'detected' as const },
  { id: 'list-corrected', what: 'the corrected listing (list reporter only) over an existing report', args: LIST_ARGS, expected: 'passes' as const },
]) {
  seed();
  let result: Row['result'] = 'passes', detail: unknown;
  try { const r = listE2E(SANDBOX, c.args, env); detail = { total: r.total, files: r.files, unchanged: r.before }; if (r.total !== 122) { result = 'detected'; detail = { ...(detail as object), problem: `listed ${r.total}, expected 122` }; } } catch (e) { result = 'detected'; detail = String((e as Error).message).slice(0, 400); }
  add({ finding: 'C-2', id: c.id, what: c.what, expected: c.expected, result, detail, ...(c.id === 'list-old-command' ? { before: { logic: 'facts.ts at 5d02ab8: no check of the report', result: 'passes' } } : {}) });
}
{ // the repository's own report, as it is now, is left exactly as it was by the corrected listing
  const before = fileState(abs(E2E_REPORT));
  let result: Row['result'] = 'passes', detail: unknown;
  try { const r = listE2E(); detail = { total: r.total, report: before }; } catch (e) { result = 'detected'; detail = String((e as Error).message).slice(0, 400); }
  add({ finding: 'C-2', id: 'list-repository', what: `the corrected listing in the repository: ${E2E_REPORT} unchanged`, expected: 'passes', result, detail });
}

// ---------------------------------------------------------------- C-4 · retext-json.ts compares with b98294b (real write path)
type Json = Record<string, unknown>;
const oldCheck = (obj: Json, fields: Record<string, string>) => { const next = Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, k in fields ? fields[k] : v])); return isDeepStrictEqual(rest(obj, fields), rest(next, fields)); };
const SCRATCH = abs(join(WORK, 'retext'));
const repoBefore = Object.fromEntries(TARGETS.map((t) => [t.path, fileState(abs(t.path))]));
/** a scratch copy of a target, optionally altered and with its Spanish descriptive fields of REF back */
const scratch = (t: Target, alter?: (o: Json) => void, spanish = false): { file: string; obj: Json } => {
  const file = join(SCRATCH, t.path), obj = JSON.parse(readFileSync(abs(t.path), 'utf8')) as Json, base = atBase(t.path);
  if (alter) alter(obj);
  if (spanish) for (const k of Object.keys(t.fields)) obj[k] = base[k];
  mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, JSON.stringify(obj, null, 2) + '\n');
  return { file, obj };
};
type Retext = (t: Target, root?: string) => { changed: boolean };
const runOn = (fn: Retext, t: Target, file: string) => { const before = fileState(file); let error: string | null = null; try { fn(t, SCRATCH); } catch (e) { error = (e as Error).message; } const after = fileState(file); return { error, untouched: sameState(before, after) }; };
// the tool without its guard: the same source with the comparison line removed, imports pointed at tools/docs/lib
const TOOL = 'tools/docs/i18n/retext-json.ts', GUARD = /^\s*if \(!otherFieldsEqualBase\(atBase\(t\.path\), next, t\.fields\)\) throw .*\n/m;
const toolSrc = readFileSync(abs(TOOL), 'utf8');
if (!GUARD.test(toolSrc)) throw new Error(`${TOOL}: the guard line was not found, so the mutant cannot be built`);
const MUTANT = abs(join(WORK, 'mutant', 'retext-json.without-guard.ts'));
mkdirSync(dirname(MUTANT), { recursive: true });
writeFileSync(MUTANT, toolSrc.replace(GUARD, '').replace(/from '\.\.\/lib\/(\w+)\.ts'/g, (_a, m: string) => `from '${pathToFileURL(abs(`tools/docs/lib/${m}.ts`)).href}'`));
const mutant = (await import(pathToFileURL(MUTANT).href)) as { retextFile: Retext };

for (const t of TARGETS) {
  const { file } = scratch(t), r = runOn(retextFile, t, file);
  add({ finding: 'C-4', id: `retext-control:${t.path.split('/').pop()}`, what: `${t.path}: copy of the committed file through retextFile() (positive control: accepted, nothing to rewrite)`, expected: 'passes', result: r.error === null && r.untouched ? 'passes' : 'detected', detail: r });
}
{
  const t = TARGETS[0]!;
  const { file } = scratch(t, undefined, true), r = runOn(retextFile, t, file);
  const rewritten = readFileSync(file, 'utf8') === readFileSync(abs(t.path), 'utf8');
  add({ finding: 'C-4', id: 'retext-valid-spanish', what: `${t.path}: copy with the Spanish descriptive fields of ${REF} and every other field unchanged (positive control: rewritten to the committed English file)`, expected: 'passes', result: r.error === null && !r.untouched && rewritten ? 'passes' : 'detected', detail: { ...r, rewrittenToCommitted: rewritten } });
  const width = (o: Json) => { const m = (o as { meshes: Array<{ bbox: number[][] }> }).meshes, i = m.findIndex((x) => x.bbox[1]![0] === 144); m[i]!.bbox[1]![0] = 999; };
  const scenario = (o: Json) => { o['scenario'] = 'altered'; };
  for (const [id, what, alter] of [['retext-floor-width-999', 'a mesh bbox max x changed from 144 to 999', width], ['retext-top-level-field', 'the top-level field «scenario» changed', scenario]] as const) {
    for (const spanish of [false, true]) {
      const c = scratch(t, alter, spanish), r = runOn(retextFile, t, c.file);
      add({ finding: 'C-4', id: `${id}${spanish ? '+spanish' : ''}`, what: `${t.path}: ${what}${spanish ? ', with the Spanish descriptive fields back (the tool would rewrite it)' : ''}; retextFile() must reject it and leave the copy byte-identical`, expected: 'detected', result: r.error !== null && r.untouched ? 'detected' : 'passes', detail: r, before: { logic: 'retext-json.ts at 5d02ab8: compared with a copy of itself', result: oldCheck(c.obj, t.fields) ? 'passes' : 'detected' } });
    }
  }
  // the same defective copy through the tool without its guard: it is written, so the C-4 expectation fails on it
  const mc = scratch(t, width, true), mr = runOn(mutant.retextFile, t, mc.file);
  add({ finding: 'C-4', id: 'retext-without-guard', what: `${t.path}: the defective copy (width 999, Spanish fields) through a copy of retext-json.ts without the guard; the C-4 expectation (rejected and untouched) must fail on it`, expected: 'detected', result: mr.error !== null && mr.untouched ? 'passes' : 'detected', detail: mr });
}
{
  const after = Object.fromEntries(TARGETS.map((t) => [t.path, fileState(abs(t.path))]));
  const changed = TARGETS.filter((t) => !sameState(repoBefore[t.path]!, after[t.path]!)).map((t) => t.path);
  add({ finding: 'C-4', id: 'retext-repository-untouched', what: 'the three committed targets of the repository are byte-identical after every C-4 case', expected: 'passes', result: changed.length === 0 ? 'passes' : 'detected', detail: { changed } });
}

rmSync(abs(WORK), { recursive: true, force: true });
const allOk = rows.every((r) => r.ok);
writeFileSync(abs(OUT), JSON.stringify({ note: 'Negative regression of the tool findings C-1, C-2 and C-4 of the Codex review of phase E (E2; C-4 through the real write path since E3). «before» records how the logic of 5d02ab8 treated the same defective input: «passes» means the defect was not caught then.', cases: rows, result: allOk ? 'REGRESSION OK' : 'REGRESSION FAILED' }, null, 2) + '\n');
record(OUT, { format: 'json', reproducibility: 'documentary', command: 'node --no-warnings tools/docs/validation/tests/readme-evidence.regression.ts', sources: ['tools/docs/validation/tests/readme-evidence.regression.ts', 'tools/docs/readme/evidence.ts', 'tools/docs/i18n/retext-json.ts', ...TARGETS.map((t) => t.path), ...TARGETS.map((t) => ({ path: t.path, ref: REF }))] });
console.log(allOk ? 'REGRESSION OK' : 'REGRESSION FAILED');
if (!allOk) process.exitCode = 1;
