// E3 · Final validation hardening: negative regression of three findings of the Codex review of E2. Each case runs the
// corrected function on an altered input in memory and, where the case can be expressed with the tool as it was at
// bad4ddf (end of E2), also that tool, run for real in a copy of the bad4ddf tree (tools/docs/.cache/before-bad4ddf,
// lib/before.ts) with the same alteration written there; «before» records what it returned.
//   E3-1 · originals: an archived original missing, modified, an unexpected file (Markdown or not), an expected original
//          without its translation, an addendum that lost a line. The old check walked the files that existed, so a missing
//          original or a non-Markdown file passed.
//   E3-3 · citation: a second author in CITATION.cff, a changed family name; a consistent two-author citation must pass.
//          The old check read only the first author.
//   E3-4 · draw calls: sentences that read the 49 calls as a peak over the run, with or without the qualifier, in both
//          languages. The old F-2/F-5 passed as long as the qualified sentence remained elsewhere.
// (E3-2, the real write path of retext-json.ts, is in readme-evidence.regression.ts.)
// E4 (Codex review of E3):
//   - the tools of an earlier commit are run through runOld(): their JSON report is deleted first and must be rewritten by
//     THAT run; the exit code and any exception are recorded, and a run that throws, writes no report or leaves an
//     unreadable one is an «error», never a pass. A tool that rejects the defect through its own checks is «detected».
//     The E3 cases above were run again this way, and two cases test the harness itself (a crash over a stale report,
//     a run that writes nothing);
//   - E4-1 · CITATION.cff read as YAML and then as CFF (claims.ts): block and flow syntax, comments, single and double
//     quotes, persons and entities, several authors and their order; invalid YAML and invalid structure must fail at
//     their own stage. «before» is claims.ts of aaf1898 (the E3 parser) on the same input;
//   - E4-2 · the draw-call statements: an allowlist of approved sentences, compared after normalizing the Markdown;
//     misreadings Codex found and reformatted approved sentences (bold, spaces, line breaks). «before» is the E3 rule.
// F.2 (audit F-E01…F-E04) and the Codex review of F.2 (F2R-1…F2R-5): a code span at the start of a line is not a fence,
//   code spans keep text between angle brackets, a fenced block is read as one text; an uncaught exception never exits 0,
//   and a run ended by a signal is an error whatever report it left.
// Nothing under docs/ is modified: the altered copies live in memory or in the ignored copy of bad4ddf, restored after
// each case. Writes docs/technical/validation/final-validation-regression.json. Exit 1 if any case does not behave as expected.
// Usage: node --no-warnings tools/docs/validation/tests/final-validation.regression.ts
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { abs } from '../../lib/env.ts';
import { record } from '../../lib/manifest.ts';
import { beforeTree, runBefore } from '../../lib/before.ts';
import { ADDENDA, addendumKept, BASE, END_OF_E, originalsProblems, realInventory, type Inventory } from '../../i18n/check-originals.ts';
import { HISTORY } from '../../i18n/preserve-es.ts';
import { APPROVED_DRAW_CALL_STATEMENTS, apaCitation, citationProblems, drawCallStatementProblems, staleClaims, type Lang } from '../../readme/claims.ts';
import { execFileSync } from 'node:child_process';

const OUT = 'docs/technical/validation/final-validation-regression.json', PREV = 'bad4ddf', E3 = 'aaf1898';
const WORK = 'tools/docs/.cache/final-validation';
rmSync(abs(WORK), { recursive: true, force: true }); mkdirSync(abs(WORK), { recursive: true });
/** detected: the check rejected the defect · passes: it accepted the input · error: the tool failed (exception, no fresh report) */
type Result = 'detected' | 'passes' | 'error';
type Row = { finding: string; id: string; what: string; expected: Result; result: Result; detail: unknown; before?: { tool: string; result: Result; expected: Result; detail?: unknown }; ok: boolean };
const rows: Row[] = [];
const add = (r: Omit<Row, 'ok'>) => {
  const ok = r.result === r.expected && (!r.before || r.before.result === r.before.expected);
  rows.push({ ...r, ok });
  console.log(`${ok ? 'OK  ' : 'FAIL'} [${r.finding}] ${r.id.padEnd(36)} ${r.result}${r.before ? ` · before (${r.before.tool}): ${r.before.result}` : ''}`);
};

// ---------------------------------------------------------------- the tools of bad4ddf, in a copy of that tree
const OLD = beforeTree(PREV);
/** writes `content` to a file of the old tree (or deletes it when null), runs `fn`, and restores the file */
function withOldFile<T>(rel: string, content: string | null, fn: () => T): T {
  const p = join(OLD, rel), had = existsSync(p), orig = had ? readFileSync(p) : null;
  if (content === null) rmSync(p, { force: true }); else writeFileSync(p, content);
  try { return fn(); } finally { if (orig) writeFileSync(p, orig); else rmSync(p, { force: true }); }
}
/** F.4 (X-6) · «<repo>» for the repository root and «~» for the home folder, so that no stored text holds a local path */
const redact = (t: string) => t.split(abs('.')).join('<repo>').split(homedir()).join('~');
/** E4 · runs a tool of an earlier commit in its tree. Its JSON report is deleted first and must be written again by this
 *  run; an exception, a missing, stale or unreadable report is an 'error', never a pass. `read` turns a fresh report into
 *  'passes' or 'detected', or 'error' if the report contradicts the exit code. */
function runOld(script: string, outRel: string, read: (j: Record<string, unknown>, exit: number | null) => { result: Result; detail: unknown }, sha = PREV): { result: Result; detail: unknown } {
  const out = join(beforeTree(sha), outRel); rmSync(out, { force: true });
  const t0 = Date.now() - 1, r = runBefore(script, [], sha);
  const fresh = existsSync(out) && statSync(out).mtimeMs >= t0;
  let j: Record<string, unknown> | null = null;
  if (fresh) try { j = JSON.parse(readFileSync(out, 'utf8')) as Record<string, unknown>; } catch { j = null; }
  // F.4 (X-6): the error text is stored without local paths: the repository root and the home folder are replaced
  const run = { exit: r.exit, exception: r.uncaught, freshReport: fresh, ...(r.uncaught ? { stderr: redact(r.stderr).slice(-240) } : {}) };
  // F.2 review (F2R-5): a run ended by a signal (exit code null) is an error, whatever report it left
  if (r.exit === null) return { result: 'error', detail: { ...run, reason: 'terminated by a signal' } };
  if (r.uncaught || !fresh || !j) return { result: 'error', detail: { ...run, reason: r.uncaught ? 'exception' : !fresh ? 'no report written by this run' : 'unreadable report' } };
  const v = read(j, r.exit);
  return { result: v.result, detail: { ...run, ...(v.detail as object) } };
}
/** how a report of the old originals check is read: «passed» against the exit code */
const originalsRead = (j: Record<string, unknown>, exit: number | null): { result: Result; detail: unknown } => {
  const passed = j['passed'] === true, consistent = (exit === 0) === passed;
  return { result: !consistent ? 'error' : passed ? 'passes' : 'detected', detail: { passed: j['passed'], originals: j['originals'], identical: j['identical'], ...(consistent ? {} : { reason: 'exit code and report disagree' }) } };
};
function oldOriginals(): { result: Result; detail: unknown } {
  return runOld('tools/docs/i18n/check-originals.ts', 'docs/technical/validation/originals-integrity.json', originalsRead);
}
/** how a report of the old README checker is read: the checks asked for, and the exit code against the report's «failed» */
const readmeRead = (ids: string[]) => (j: Record<string, unknown>, exit: number | null): { result: Result; detail: unknown } => {
  const checks = ((j['checks'] ?? []) as Array<{ id: string; claim: string; ok: boolean }>).filter((c) => ids.includes(c.id));
  if (checks.length === 0) return { result: 'error', detail: { reason: `no check ${ids.join(', ')} in the report` } };
  // F.2 (F-E04): the README checker exits 0 exactly when its report has no failed check; anything else is an error
  const failed = typeof j['failed'] === 'number' ? (j['failed'] as number) : NaN;
  if (!Number.isFinite(failed) || (exit === 0) !== (failed === 0)) return { result: 'error', detail: { reason: `exit code ${String(exit)} and report (failed ${String(j['failed'])}) disagree` } };
  return { result: checks.every((c) => c.ok) ? 'passes' : 'detected', detail: { checks: checks.map((c) => `${c.id} ${c.ok ? 'ok' : 'FAIL'} · ${c.claim.slice(0, 60)}`) } };
};
function oldReadmeChecks(ids: string[]): { result: Result; detail: unknown } {
  return runOld('tools/docs/readme/check-readme.ts', 'docs/technical/validation/readme-check.json', readmeRead(ids));
}

// ---------------------------------------------------------------- E3-1 · inventory of the Spanish originals
const real = realInventory();
const inv = (over: Partial<Inventory>): Inventory => ({ ...real, ...over });
const failing = (r: ReturnType<typeof originalsProblems>) => r.missing.length + r.modified.length + r.unexpected.length + r.withoutTranslation.length;
{
  const r = originalsProblems(real);
  add({ finding: 'E3-1', id: 'originals-control', what: `the archive as committed: ${real.expected.length} expected originals from ${BASE}`, expected: 'passes', result: failing(r) === 0 && r.identical === real.expected.length ? 'passes' : 'detected', detail: { ...r, expected: real.expected.length, archived: real.archived.length } });
}
const ORIGINAL = 'DECISIONS.md';
{
  const r = originalsProblems(inv({ archived: real.archived.filter((p) => p !== ORIGINAL) }));
  const before = withOldFile(`${HISTORY}/${ORIGINAL}`, null, oldOriginals);
  add({ finding: 'E3-1', id: 'original-missing', what: `${HISTORY}/${ORIGINAL} missing from the archive`, expected: 'detected', result: r.missing.includes(ORIGINAL) ? 'detected' : 'passes', detail: r.missing, before: { tool: `check-originals.ts at ${PREV}`, expected: 'passes', ...before } });
}
{
  const r = originalsProblems(inv({ archivedContent: (rel) => (rel === ORIGINAL ? Buffer.concat([real.archivedContent(rel), Buffer.from('\n')]) : real.archivedContent(rel)) }));
  const text = readFileSync(abs(`${HISTORY}/${ORIGINAL}`), 'utf8');
  const before = withOldFile(`${HISTORY}/${ORIGINAL}`, `${text}\n`, oldOriginals);
  add({ finding: 'E3-1', id: 'original-modified', what: `${HISTORY}/${ORIGINAL} with one byte added`, expected: 'detected', result: r.modified.includes(ORIGINAL) ? 'detected' : 'passes', detail: r.modified, before: { tool: `check-originals.ts at ${PREV}`, expected: 'detected', ...before } });
}
for (const [extra, oldExpected] of [['docs/EXTRA.md', 'detected'], ['docs/notes.txt', 'passes']] as const) {
  const r = originalsProblems(inv({ archived: [...real.archived, extra].sort() }));
  const before = withOldFile(`${HISTORY}/${extra}`, 'unexpected file\n', oldOriginals);
  add({ finding: 'E3-1', id: `archive-unexpected:${extra.split('/').pop()}`, what: `an unexpected file ${HISTORY}/${extra} in the archive`, expected: 'detected', result: r.unexpected.includes(extra) ? 'detected' : 'passes', detail: r.unexpected, before: { tool: `check-originals.ts at ${PREV}`, expected: oldExpected, ...before } });
}
{
  const r = originalsProblems(inv({ englishExists: (rel) => rel !== ORIGINAL && real.englishExists(rel) }));
  add({ finding: 'E3-1', id: 'translation-missing', what: `the English ${ORIGINAL} missing while its original is archived`, expected: 'detected', result: r.withoutTranslation.includes(ORIGINAL) ? 'detected' : 'passes', detail: r.withoutTranslation });
}
{
  const [rel, file] = Object.entries(ADDENDA)[0]!;
  const show = (ref: string, p: string) => execFileSync('git', ['show', `${ref}:${p}`], { encoding: 'utf8', cwd: abs('.'), maxBuffer: 1 << 26 });
  const base = show(BASE, rel), endOfE = show(END_OF_E, `${HISTORY}/${rel}`), addendum = readFileSync(abs(file), 'utf8');
  const kept = addendumKept(base, endOfE, addendum);
  add({ finding: 'E3-1', id: 'addendum-control', what: `${file} as committed`, expected: 'passes', result: kept.keptInOrder && kept.baseConsumed ? 'passes' : 'detected', detail: kept });
  const lost = addendum.replace(/^\*\*Limitación registrada\.\*\*.*\n/m, '');
  const k2 = addendumKept(base, endOfE, lost);
  add({ finding: 'E3-1', id: 'addendum-line-lost', what: `${file} without its «Limitación registrada» line`, expected: 'detected', result: lost !== addendum && !k2.keptInOrder ? 'detected' : 'passes', detail: k2 });
}

// ---------------------------------------------------------------- E3-3 · every author of CITATION.cff
const DOCS: Record<Lang, string> = { en: 'README.md', es: 'README.es.md' };
const readme: Record<Lang, string> = { en: readFileSync(abs(DOCS.en), 'utf8'), es: readFileSync(abs(DOCS.es), 'utf8') };
const cff = readFileSync(abs('CITATION.cff'), 'utf8');
// a synthetic second author, used only in memory and in the ignored copy of bad4ddf
const SECOND = '  - given-names: Second\n    family-names: Author\n    affiliation: "Test affiliation"\n';
const cff2 = cff.replace(/(\n {4}affiliation: "UCJC · Ingeniería en Robótica e IA"\n)/, `$1${SECOND}`);
if (cff2 === cff) throw new Error('CITATION.cff: the first author block was not found');
for (const lang of ['en', 'es'] as const) {
  const p = citationProblems(readme[lang], cff, lang);
  add({ finding: 'E3-3', id: `citation-control-${lang}`, what: `${DOCS[lang]} against CITATION.cff as committed`, expected: 'passes', result: p.length ? 'detected' : 'passes', detail: p });
}
{
  const p = (['en', 'es'] as const).flatMap((l) => citationProblems(readme[l], cff2, l));
  // Publication of the Enhanced Edition (2026-12-19): the old tool runs in its own tree, whose README cites the version of
  // ITS CITATION.cff; the synthetic second author is therefore added to that file, not to the current one (whose version,
  // enhanced-edition-v1.0, the old README cannot match for a reason unrelated to the authors)
  const cffOld = readFileSync(join(OLD, 'CITATION.cff'), 'utf8'), cff2Old = cffOld.replace(/(\n {4}affiliation: "UCJC · Ingeniería en Robótica e IA"\n)/, `$1${SECOND}`);
  if (cff2Old === cffOld) throw new Error(`CITATION.cff at ${PREV}: the first author block was not found`);
  const before = withOldFile('CITATION.cff', cff2Old, () => oldReadmeChecks(['C-1']));
  add({ finding: 'E3-3', id: 'citation-second-author', what: 'CITATION.cff with a second author; the READMEs still cite one', expected: 'detected', result: p.length ? 'detected' : 'passes', detail: p, before: { tool: `check-readme.ts at ${PREV} (C-1)`, expected: 'passes', ...before } });
}
{
  const changed = cff.replace('family-names: Rodriguez Laura', 'family-names: Rodriguez');
  const p = (['en', 'es'] as const).flatMap((l) => citationProblems(readme[l], changed, l));
  add({ finding: 'E3-3', id: 'citation-family-changed', what: 'CITATION.cff with the family name changed', expected: 'detected', result: p.length ? 'detected' : 'passes', detail: p });
}
{
  // positive control of the multi-author path: citation and author line rewritten for the two authors
  const fix = (t: string, lang: Lang) => t.replace(/^> .+$/gm, (l) => (l.includes('[Computer software]') ? `> ${apaCitation(cff2)}` : l))
    .replace(lang === 'en' ? '**Author:** Fabricio Andree Rodriguez Laura (UCJC · Ingeniería en Robótica e IA)' : '**Autor:** Fabricio Andree Rodriguez Laura (UCJC · Ingeniería en Robótica e IA)',
      `${lang === 'en' ? '**Authors:**' : '**Autores:**'} Fabricio Andree Rodriguez Laura (UCJC · Ingeniería en Robótica e IA) and Second Author (Test affiliation)`);
  const p = (['en', 'es'] as const).flatMap((l) => citationProblems(fix(readme[l], l), cff2, l));
  add({ finding: 'E3-3', id: 'citation-two-authors-consistent', what: 'CITATION.cff with two authors and both READMEs cite both (positive control)', expected: 'passes', result: p.length ? 'detected' : 'passes', detail: p });
}

// ---------------------------------------------------------------- E3-4 · the 49 draw calls are not a peak over the run
const CALLS = 49;
const ANCHOR: Record<Lang, string> = { en: 'The sessions are automated.\n- **Documentation coverage', es: 'Las sesiones son automáticas.\n- **Cobertura documental' };
const insert = (lang: Lang, sentence: string) => { const t = readme[lang]; if (!t.includes(ANCHOR[lang])) throw new Error(`${DOCS[lang]}: anchor not found`); return t.replace(ANCHOR[lang], ANCHOR[lang].replace('\n', ` ${sentence}\n`)); };
for (const lang of ['en', 'es'] as const) {
  const p = [...staleClaims(readme[lang], lang), ...drawCallStatementProblems(readme[lang], lang, CALLS)];
  add({ finding: 'E3-4', id: `calls-control-${lang}`, what: `${DOCS[lang]} as committed`, expected: 'passes', result: p.length ? 'detected' : 'passes', detail: p });
}
const CASES: Array<{ id: string; lang: Lang; what: string; text: () => string; oldExpected: Result }> = [
  { id: 'calls-peak-qualified-en', lang: 'en', what: 'a sentence that calls the qualified figure the peak over the whole rehearsal', text: () => insert('en', 'The peak over the whole rehearsal was 49 draw calls in the last frame of each run.'), oldExpected: 'passes' },
  { id: 'calls-max-two-minutes-en', lang: 'en', what: 'a sentence that gives 49 draw calls, unqualified, as the maximum over the two minutes', text: () => insert('en', '49 draw calls was the maximum over the two minutes.'), oldExpected: 'passes' },
  { id: 'calls-every-frame-en', lang: 'en', what: 'a sentence that says no frame of the run exceeded 49 calls', text: () => insert('en', 'At most 49 calls were drawn in every frame of the two minutes.'), oldExpected: 'passes' },
  { id: 'calls-unqualified-en', lang: 'en', what: 'the qualifier removed from the only mention', text: () => readme.en.replace('at most 49 draw calls in the last frame of each run.', 'at most 49 draw calls.'), oldExpected: 'detected' },
  { id: 'calls-peak-qualified-es', lang: 'es', what: 'una frase que llama a la cifra matizada el pico de todo el ensayo', text: () => insert('es', 'El pico de todo el ensayo fue de 49 llamadas de dibujo en el último fotograma de cada ensayo.'), oldExpected: 'passes' },
  { id: 'calls-max-two-minutes-es', lang: 'es', what: 'una frase que da 49 llamadas de dibujo, sin matiz, como el máximo de los dos minutos', text: () => insert('es', '49 llamadas de dibujo fue el máximo de los dos minutos.'), oldExpected: 'passes' },
];
for (const c of CASES) {
  const t = c.text();
  if (t === readme[c.lang]) throw new Error(`${c.id}: the alteration was not applied`);
  const p = drawCallStatementProblems(t, c.lang, CALLS);
  const before = withOldFile(DOCS[c.lang], t, () => oldReadmeChecks(['F-2', 'F-5']));
  add({ finding: 'E3-4', id: c.id, what: `${DOCS[c.lang]}: ${c.what}`, expected: 'detected', result: p.length ? 'detected' : 'passes', detail: p, before: { tool: `check-readme.ts at ${PREV} (F-2, F-5)`, expected: c.oldExpected, ...before } });
}

// ---------------------------------------------------------------- E4-3 · the harness itself
{
  // a crash over a stale report: the report of the commit (all checks passing) is left in place and the tool is made to
  // throw (facts.json missing). The E3 harness read whatever JSON was there; runOld must say «error».
  const tree = beforeTree(PREV), report = join(tree, 'docs/technical/validation/readme-check.json'), facts = 'docs/assets/readme/facts.json';
  const stale = execFileSync('git', ['show', `${PREV}:docs/technical/validation/readme-check.json`], { cwd: abs('.'), maxBuffer: 1 << 26 });
  const e3Harness = withOldFile(facts, null, () => { writeFileSync(report, stale); runBefore('tools/docs/readme/check-readme.ts', [], PREV); const j = JSON.parse(readFileSync(report, 'utf8')) as { checks: Array<{ id: string; ok: boolean }> }; return j.checks.filter((c) => c.id === 'C-1').every((c) => c.ok) ? 'passes' : 'detected'; });
  const now = withOldFile(facts, null, () => { writeFileSync(report, stale); return oldReadmeChecks(['C-1']); });
  add({ finding: 'E4-3', id: 'harness-crash-over-stale-report', what: `check-readme.ts of ${PREV} throws (facts.json missing) while an old, passing readme-check.json is in place`, expected: 'error', result: now.result, detail: now.detail, before: { tool: `harness of ${E3}`, expected: 'passes', result: e3Harness as Result } });
  // a run that exits without writing its report
  const noop = 'tools/docs/e4-noop.ts'; // written only in the copy of the old tree
  const r = withOldFile(noop, 'process.exitCode = 0;\n', () => runOld(noop, 'docs/technical/validation/readme-check.json', () => ({ result: 'passes', detail: {} })));
  add({ finding: 'E4-3', id: 'harness-no-report', what: 'a run that exits 0 and writes no report', expected: 'error', result: r.result, detail: r.detail });
  // F.2 (F-E04): a run that writes a fresh, passing report and then throws a value that is not an Error (no stack trace)
  const writeStale = `import { writeFileSync } from 'node:fs';\nwriteFileSync(${JSON.stringify(report)}, ${JSON.stringify(stale.toString('utf8'))});\n`;
  const t1 = 'tools/docs/e4-throw-string.ts';
  const r1 = withOldFile(t1, `${writeStale}throw "boom";\n`, () => runOld(t1, 'docs/technical/validation/readme-check.json', readmeRead(['C-1'])));
  add({ finding: 'F-E04', id: 'harness-throw-string-after-report', what: 'a run that writes a fresh passing report and then throws "boom" (no stack trace)', expected: 'error', result: r1.result, detail: r1.detail });
  // a run that writes a fresh report with no failed check but exits 1: the README reader must call it an error
  const t2 = 'tools/docs/e4-exit-1.ts';
  const r2 = withOldFile(t2, `${writeStale}process.exitCode = 1;\n`, () => runOld(t2, 'docs/technical/validation/readme-check.json', readmeRead(['C-1'])));
  add({ finding: 'F-E04', id: 'harness-exit-1-passing-report', what: 'a run that writes a fresh report with 0 failed checks and exits 1', expected: 'error', result: r2.result, detail: r2.detail });
  // F.2 review (F2R-4): a run that exits 0 and only prints Node's version line to stderr is not an exception
  const t3 = 'tools/docs/f2r-exit-0-footer.ts';
  const r3 = withOldFile(t3, `${writeStale}console.error('Node.js ' + process.version);\n`, () => runOld(t3, 'docs/technical/validation/readme-check.json', readmeRead(['C-1'])));
  add({ finding: 'F2R-4', id: 'harness-exit-0-node-version-line', what: 'a run that writes a fresh passing report, prints «Node.js vX.Y.Z» to stderr and exits 0 (positive control)', expected: 'passes', result: r3.result, detail: r3.detail });
  // F.2 review (F2R-5): a run that writes a fresh FAILING report and is then killed (exit code null), for both readers
  const failingReadme = JSON.parse(stale.toString('utf8')) as { failed: number; checks: Array<{ id: string; ok: boolean }> };
  failingReadme.failed = 1; for (const c of failingReadme.checks) if (c.id === 'C-1') c.ok = false;
  const kill = `process.kill(process.pid, 'SIGKILL');\n`;
  const t4 = 'tools/docs/f2r-killed-readme.ts';
  const r4 = withOldFile(t4, `import { writeFileSync } from 'node:fs';\nwriteFileSync(${JSON.stringify(report)}, ${JSON.stringify(JSON.stringify(failingReadme))});\n${kill}`, () => runOld(t4, 'docs/technical/validation/readme-check.json', readmeRead(['C-1'])));
  add({ finding: 'F2R-5', id: 'harness-killed-after-failing-readme-report', what: 'a run that writes a fresh README report with C-1 failing (failed 1) and is then killed by SIGKILL', expected: 'error', result: r4.result, detail: r4.detail });
  const origReport = join(tree, 'docs/technical/validation/originals-integrity.json'), t5 = 'tools/docs/f2r-killed-originals.ts';
  const r5 = withOldFile(t5, `import { writeFileSync } from 'node:fs';\nwriteFileSync(${JSON.stringify(origReport)}, ${JSON.stringify(JSON.stringify({ passed: false, originals: 74, identical: 73 }))});\n${kill}`, () => runOld(t5, 'docs/technical/validation/originals-integrity.json', originalsRead));
  add({ finding: 'F2R-5', id: 'harness-killed-after-failing-originals-report', what: 'a run that writes a fresh originals report with «passed: false» and is then killed by SIGKILL', expected: 'error', result: r5.result, detail: r5.detail });
}

// ---------------------------------------------------------------- E4-1 · CITATION.cff read as YAML, then as CFF
const OLD_CLAIMS = abs(join(WORK, `claims.${E3}.ts`));
writeFileSync(OLD_CLAIMS, execFileSync('git', ['show', `${E3}:tools/docs/readme/claims.ts`], { cwd: abs('.') }));
const E4 = 'bfbf928', E4_CLAIMS = abs(join(WORK, `claims.${E4}.ts`));
writeFileSync(E4_CLAIMS, execFileSync('git', ['show', `${E4}:tools/docs/readme/claims.ts`], { cwd: abs('.') }));
const e4 = (await import(pathToFileURL(E4_CLAIMS).href)) as { citationProblems: (r: string, c: string, l: Lang) => string[]; drawCallStatementProblems: (r: string, l: Lang, n: number) => string[] };
const guard = <T>(f: () => T[]): { out: T[] | null; error: string | null } => { try { return { out: f(), error: null }; } catch (e) { return { out: null, error: (e as Error).message.split('\n')[0]! }; } };
const e3 = (await import(pathToFileURL(OLD_CLAIMS).href)) as { citationProblems: (r: string, c: string, l: Lang) => string[]; drawCallProblems: (r: string, l: Lang, n: number) => string[] };
const FIRST = '    affiliation: "UCJC · Ingeniería en Robótica e IA"\n';
if (!cff.includes(FIRST)) throw new Error('CITATION.cff: the affiliation line of the author was not found');
const after1 = (extra: string) => cff.replace(FIRST, FIRST + extra);
const AUTHOR_LINE: Record<Lang, string> = { en: '**Author:** Fabricio Andree Rodriguez Laura (UCJC · Ingeniería en Robótica e IA)', es: '**Autor:** Fabricio Andree Rodriguez Laura (UCJC · Ingeniería en Robótica e IA)' };
/** both READMEs rewritten for a CITATION.cff: the APA citation from it and the author line with the given names */
const cite = (lang: Lang, cffText: string, names: string) => readme[lang].replace(/^> .+$/gm, (l) => (l.includes('[Computer software]') ? `> ${apaCitation(cffText)}` : l)).replace(AUTHOR_LINE[lang], `${lang === 'en' ? '**Authors:**' : '**Autores:**'} ${names}`);
const ME = 'Fabricio Andree Rodriguez Laura (UCJC · Ingeniería en Robótica e IA)';
type CffCase = { id: string; what: string; cff: string; readmes?: Record<Lang, string>; expected: Result; stage?: 'YAML' | 'structure'; e3Expected: Result };
const CFF_CASES: CffCase[] = [
  { id: 'cff-flow-second-author', what: 'a second author in YAML flow syntax; the READMEs cite one', cff: after1('  - {given-names: Second, family-names: Author}\n'), expected: 'detected', e3Expected: 'passes' },
  { id: 'cff-comment-then-author', what: 'a column-zero comment, then a second author in block syntax; the READMEs cite one', cff: after1('# a comment between authors\n  - given-names: Second\n    family-names: Author\n'), expected: 'detected', e3Expected: 'passes' },
  { id: 'cff-entity-second-author', what: 'a second author that is an entity («name»); the READMEs cite one', cff: after1('  - name: "Test Organization"\n'), expected: 'detected', e3Expected: 'detected' },
  { id: 'cff-single-quoted', what: "the author's names in single quotes (same author; positive control)", cff: cff.replace('given-names: Fabricio Andree', "given-names: 'Fabricio Andree'").replace('family-names: Rodriguez Laura', "family-names: 'Rodriguez Laura'"), expected: 'passes', e3Expected: 'detected' },
  { id: 'cff-double-quoted', what: "the author's names in double quotes (same author; positive control)", cff: cff.replace('given-names: Fabricio Andree', 'given-names: "Fabricio Andree"').replace('family-names: Rodriguez Laura', 'family-names: "Rodriguez Laura"'), expected: 'passes', e3Expected: 'passes' },
  { id: 'cff-flow-two-consistent', what: 'two authors, the second in flow syntax with an affiliation, and READMEs that cite both in order (positive control)', cff: after1('  - {given-names: Second, family-names: Author, affiliation: "Test affiliation"}\n'), readmes: { en: '', es: '' }, expected: 'passes', e3Expected: 'detected' },
  { id: 'cff-entity-consistent', what: 'a person and an entity, and READMEs that cite both in order (positive control)', cff: after1('  - name: "Test Organization"\n'), readmes: { en: '', es: '' }, expected: 'passes', e3Expected: 'detected' },
  { id: 'cff-order-swapped', what: 'two authors whose order in CITATION.cff is the reverse of the READMEs', cff: cff.replace('authors:\n', 'authors:\n  - given-names: Second\n    family-names: Author\n'), readmes: { en: '', es: '' }, expected: 'detected', e3Expected: 'detected' },
  { id: 'cff-yaml-unclosed-flow', what: 'invalid YAML: an unclosed flow mapping', cff: after1('  - {given-names: Second, family-names: Author\n'), expected: 'detected', stage: 'YAML', e3Expected: 'passes' },
  { id: 'cff-yaml-duplicate-key', what: 'invalid YAML: «title» twice', cff: cff.replace('type: software\n', 'type: software\ntitle: "Another title"\n'), expected: 'detected', stage: 'YAML', e3Expected: 'detected' },
  { id: 'cff-yaml-two-documents', what: 'two YAML documents in the file', cff: `${cff}---\nfoo: bar\n`, expected: 'detected', stage: 'YAML', e3Expected: 'passes' },
  { id: 'cff-structure-author-string', what: 'valid YAML, invalid CFF: an author written as a plain string', cff: after1('  - Second Author\n'), expected: 'detected', stage: 'structure', e3Expected: 'passes' },
  { id: 'cff-structure-no-name', what: 'valid YAML, invalid CFF: an author with «given-names» only (neither person nor entity)', cff: after1('  - given-names: Second\n'), expected: 'detected', stage: 'structure', e3Expected: 'detected' },
  { id: 'cff-structure-wrong-type', what: 'valid YAML, invalid CFF: «family-names» given as a list', cff: cff.replace('family-names: Rodriguez Laura', 'family-names: [Rodriguez, Laura]'), expected: 'detected', stage: 'structure', e3Expected: 'detected' },
];
// the READMEs of the positive controls (built here, once the CFF texts exist)
for (const c of CFF_CASES) if (c.readmes) {
  const names = c.id === 'cff-entity-consistent' ? `${ME} and Test Organization` : c.id === 'cff-order-swapped' ? `${ME} and Second Author` : `${ME} and Second Author (Test affiliation)`;
  const apaFrom = c.id === 'cff-order-swapped' ? after1('  - given-names: Second\n    family-names: Author\n') : c.cff; // swapped: the READMEs follow the other order
  c.readmes = { en: cite('en', apaFrom, names), es: cite('es', apaFrom, names) };
}
for (const lang of ['en', 'es'] as const) {
  const p = citationProblems(readme[lang], cff, lang), o = e3.citationProblems(readme[lang], cff, lang);
  add({ finding: 'E4-1', id: `cff-control-${lang}`, what: `${DOCS[lang]} against CITATION.cff as committed`, expected: 'passes', result: p.length ? 'detected' : 'passes', detail: p, before: { tool: `claims.ts of ${E3}`, expected: 'passes', result: o.length ? 'detected' : 'passes', detail: o } });
}
for (const c of CFF_CASES) {
  let p: string[], o: string[];
  try { p = (['en', 'es'] as const).flatMap((l) => citationProblems(c.readmes?.[l] ?? readme[l], c.cff, l)); } catch (e) { p = [`EXCEPTION ${(e as Error).message}`]; }
  try { o = (['en', 'es'] as const).flatMap((l) => e3.citationProblems(c.readmes?.[l] ?? readme[l], c.cff, l)); } catch (e) { o = [`EXCEPTION ${(e as Error).message}`]; }
  const crashed = p.some((x) => x.startsWith('EXCEPTION')), stageOk = !c.stage || (p.length > 0 && p.every((x) => x.startsWith(c.stage === 'YAML' ? 'CITATION.cff, YAML:' : 'CITATION.cff, structure:')));
  const result: Result = crashed ? 'error' : p.length === 0 ? 'passes' : stageOk ? 'detected' : 'error';
  add({ finding: 'E4-1', id: c.id, what: c.what, expected: c.expected, result, detail: { problems: p, ...(c.stage ? { stage: c.stage, stageOk } : {}) }, before: { tool: `claims.ts of ${E3}`, expected: c.e3Expected, result: o.some((x) => x.startsWith('EXCEPTION')) ? 'error' : o.length ? 'detected' : 'passes', detail: o } });
}

// ---------------------------------------------------------------- E4-2 · approved draw-call statements
const CALL_CASES: Array<{ id: string; lang: Lang; what: string; text: () => string; expected: Result; e3Expected: Result }> = [
  { id: 'calls-peak-over-run-en', lang: 'en', what: '«The peak over the run was 49 draw calls in the last frame of each run.»', text: () => insert('en', 'The peak over the run was 49 draw calls in the last frame of each run.'), expected: 'detected', e3Expected: 'passes' },
  { id: 'calls-time-before-pico-es', lang: 'es', what: '«En todo el ensayo, el pico fue de 49 llamadas de dibujo en el último fotograma de cada ensayo.»', text: () => insert('es', 'En todo el ensayo, el pico fue de 49 llamadas de dibujo en el último fotograma de cada ensayo.'), expected: 'detected', e3Expected: 'passes' },
  { id: 'calls-bold-figure-en', lang: 'en', what: '«We measured **49** draw calls.» (Markdown bold on the figure)', text: () => insert('en', 'We measured **49** draw calls.'), expected: 'detected', e3Expected: 'passes' },
  { id: 'calls-bold-figure-es', lang: 'es', what: '«Medimos **49** llamadas de dibujo.»', text: () => insert('es', 'Medimos **49** llamadas de dibujo.'), expected: 'detected', e3Expected: 'passes' },
  { id: 'calls-figure-in-words-en', lang: 'en', what: '«The draw calls peaked at forty-nine over the run.» (no digits)', text: () => insert('en', 'The draw calls peaked at forty-nine over the run.'), expected: 'detected', e3Expected: 'passes' },
  { id: 'calls-approved-missing-es', lang: 'es', what: 'the second approved statement removed', text: () => readme.es.replace(` ${APPROVED_DRAW_CALL_STATEMENTS.es[1]}`, ''), expected: 'detected', e3Expected: 'passes' },
  { id: 'calls-approved-reformatted-en', lang: 'en', what: 'the first approved statement with the figure in bold, a double space and a soft line break (positive control)', text: () => readme.en.replace('at most 49 draw calls in the last frame of each run.', 'at most **49**  draw calls\n  in the last frame of each run.'), expected: 'passes', e3Expected: 'passes' },
  { id: 'calls-approved-reformatted-es', lang: 'es', what: 'the first approved Spanish statement with a soft line break and a non-breaking space (positive control)', text: () => readme.es.replace('como máximo 49 llamadas de dibujo en el último fotograma', 'como máximo 49 llamadas de dibujo\nen el último fotograma'), expected: 'passes', e3Expected: 'passes' },
];
for (const c of CALL_CASES) {
  const t = c.text();
  if (t === readme[c.lang]) throw new Error(`${c.id}: the alteration was not applied`);
  const p = drawCallStatementProblems(t, c.lang, CALLS), o = e3.drawCallProblems(t, c.lang, CALLS);
  add({ finding: 'E4-2', id: c.id, what: `${DOCS[c.lang]}: ${c.what}`, expected: c.expected, result: p.length ? 'detected' : 'passes', detail: p, before: { tool: `claims.ts of ${E3}`, expected: c.e3Expected, result: o.length ? 'detected' : 'passes', detail: o } });
}

// ---------------------------------------------------------------- F.2 · F-E01…F-E03 (E4 rules of bfbf928 as «before»)
{
  const alias = cff.replace(/authors:\n(?: {2}.*\n| {4}.*\n)+/, 'authors: [*missing]\n');
  if (alias === cff) throw new Error('CITATION.cff: the authors block was not found');
  const p = (['en', 'es'] as const).flatMap((l) => citationProblems(readme[l], alias, l)), o = guard(() => (['en', 'es'] as const).flatMap((l) => e4.citationProblems(readme[l], alias, l)));
  add({ finding: 'F-E01', id: 'cff-yaml-unresolved-alias', what: 'CITATION.cff with «authors: [*missing]» (an alias without its anchor): an explicit YAML error, not an exception', expected: 'detected', result: p.length > 0 && p.every((x) => x.startsWith('CITATION.cff, YAML:')) ? 'detected' : p.length ? 'error' : 'passes', detail: p, before: { tool: `claims.ts of ${E4}`, expected: 'error', result: o.error ? 'error' : o.out!.length ? 'detected' : 'passes', detail: o.error ?? o.out } });
}
const FE_CALLS: Array<{ id: string; finding: string; lang: Lang; what: string; text: () => string; expected: Result; e4Expected: Result }> = [
  { id: 'calls-inline-triple-backticks-en', finding: 'F-E02', lang: 'en', what: 'a sentence with the figure inside an inline span of three backticks', text: () => insert('en', 'The maximum was ```49 draw calls``` throughout the run.'), expected: 'detected', e4Expected: 'passes' },
  { id: 'calls-fenced-block-en', finding: 'F-E02', lang: 'en', what: 'a fenced code block (``` at the start of a line) that reads 49 as the peak of the rehearsal', text: () => readme.en.replace('## Getting started\n', '```\npeak over the rehearsal: 49 draw calls\n```\n\n## Getting started\n'), expected: 'detected', e4Expected: 'passes' },
  { id: 'calls-wrapped-quote-approved-en', finding: 'F-E03', lang: 'en', what: 'the first approved statement repeated as a quote wrapped over two «>» lines (positive control)', text: () => readme.en.replace('## Getting started\n', '> Performance rehearsal: p95 17.6–17.7 ms; at most 49 draw calls\n> in the last frame of each run.\n\n## Getting started\n'), expected: 'passes', e4Expected: 'detected' },
  { id: 'calls-wrapped-quote-misreading-es', finding: 'F-E03', lang: 'es', what: 'una lectura errónea repartida en dos líneas de cita', text: () => readme.es.replace('## Puesta en marcha\n', '> El pico de todo el ensayo fue de\n> 49 llamadas de dibujo.\n\n## Puesta en marcha\n'), expected: 'detected', e4Expected: 'detected' },
];
for (const c of FE_CALLS) {
  const t = c.text();
  if (t === readme[c.lang]) throw new Error(`${c.id}: the alteration was not applied`);
  const p = drawCallStatementProblems(t, c.lang, CALLS), o = guard(() => e4.drawCallStatementProblems(t, c.lang, CALLS));
  add({ finding: c.finding, id: c.id, what: `${DOCS[c.lang]}: ${c.what}`, expected: c.expected, result: p.length ? 'detected' : 'passes', detail: p, before: { tool: `claims.ts of ${E4}`, expected: c.e4Expected, result: o.error ? 'error' : o.out!.length ? 'detected' : 'passes', detail: o.error ?? o.out } });
}

// ---------------------------------------------------------------- F.2 review · F2R-1…F2R-3 (claims.ts of F.2 as «before»)
const F2 = 'f8deb33', F2_CLAIMS = abs(join(WORK, `claims.${F2}.ts`));
writeFileSync(F2_CLAIMS, execFileSync('git', ['show', `${F2}:tools/docs/readme/claims.ts`], { cwd: abs('.') }));
const f2 = (await import(pathToFileURL(F2_CLAIMS).href)) as { drawCallStatementProblems: (r: string, l: Lang, n: number) => string[] };
const APPROVED_1 = APPROVED_DRAW_CALL_STATEMENTS.en[0]!, cut = APPROVED_1.indexOf(' in the last frame');
const F2R_CALLS: Array<{ id: string; finding: string; lang: Lang; what: string; text: () => string; expected: Result; f2Expected: Result }> = [
  { id: 'calls-line-start-code-span-en', finding: 'F2R-1', lang: 'en', what: 'a paragraph that is an inline span of three backticks at the start of a line (not a fence: its info string has a backtick)', text: () => readme.en.replace('## Getting started\n', '```The maximum was 49 draw calls throughout the run.```\n\n## Getting started\n'), expected: 'detected', f2Expected: 'passes' },
  { id: 'calls-angle-brackets-in-code-en', finding: 'F2R-2', lang: 'en', what: 'the figure and the term inside a code span between angle brackets', text: () => insert('en', 'The maximum was ```<49 draw calls>``` throughout the run.'), expected: 'detected', f2Expected: 'passes' },
  { id: 'calls-fenced-wrapped-misreading-en', finding: 'F2R-3', lang: 'en', what: 'a misreading wrapped over two lines of a fenced code block', text: () => readme.en.replace('## Getting started\n', '```\nThe draw\ncalls peaked at forty-nine over the run.\n```\n\n## Getting started\n'), expected: 'detected', f2Expected: 'passes' },
  { id: 'calls-fenced-wrapped-approved-en', finding: 'F2R-3', lang: 'en', what: 'the first approved statement repeated in a fenced code block, wrapped over two lines (positive control)', text: () => readme.en.replace('## Getting started\n', `\`\`\`\n${APPROVED_1.slice(0, cut)}\n${APPROVED_1.slice(cut + 1)}\n\`\`\`\n\n## Getting started\n`), expected: 'passes', f2Expected: 'detected' },
];
for (const c of F2R_CALLS) {
  const t = c.text();
  if (t === readme[c.lang]) throw new Error(`${c.id}: the alteration was not applied`);
  const p = drawCallStatementProblems(t, c.lang, CALLS), o = guard(() => f2.drawCallStatementProblems(t, c.lang, CALLS));
  add({ finding: c.finding, id: c.id, what: `${DOCS[c.lang]}: ${c.what}`, expected: c.expected, result: p.length ? 'detected' : 'passes', detail: p, before: { tool: `claims.ts of ${F2}`, expected: c.f2Expected, result: o.error ? 'error' : o.out!.length ? 'detected' : 'passes', detail: o.error ?? o.out } });
}

const allOk = rows.every((r) => r.ok);
rmSync(abs(WORK), { recursive: true, force: true });
writeFileSync(abs(OUT), JSON.stringify({ note: `E3/E4 · negative regression of the hardened checks: originals inventory, every author of CITATION.cff (read as YAML, then as CFF), the approved statements about the draw-call maximum, and the harness that runs earlier tools. «before» is the earlier tool on the same alteration: for E3 cases the tools of ${PREV}, run for real in a copy of that tree through runOld() (fresh report required; exit code and exceptions recorded); for E4 cases claims.ts of ${E3}; for the F.2 cases (F-E01…F-E03) claims.ts of bfbf928; for the cases of the Codex review of F.2 (F2R-1…F2R-3) claims.ts of ${F2}; the harness cases (E4-3, F-E04, F2R-4, F2R-5) run small scripts written only in the copy of the old tree. Results: «detected» = the defect was rejected by the checks; «passes» = accepted; «error» = the tool failed (exception, no fresh report), never counted as a pass.`, cases: rows, result: allOk ? 'REGRESSION OK' : 'REGRESSION FAILED' }, null, 2) + '\n');
record(OUT, { format: 'json', reproducibility: 'documentary', command: 'node --no-warnings tools/docs/validation/tests/final-validation.regression.ts', sources: ['tools/docs/validation/tests/final-validation.regression.ts', 'tools/docs/i18n/check-originals.ts', 'tools/docs/readme/claims.ts', 'tools/docs/lib/before.ts', 'tools/docs/package-lock.json', 'README.md', 'README.es.md', 'CITATION.cff', { path: 'tools/docs/i18n/check-originals.ts', ref: PREV }, { path: 'tools/docs/readme/check-readme.ts', ref: PREV }, { path: 'tools/docs/readme/claims.ts', ref: E3 }, { path: 'tools/docs/readme/claims.ts', ref: 'bfbf928' }, { path: 'tools/docs/readme/claims.ts', ref: 'f8deb33' }] });
console.log(allOk ? 'REGRESSION OK' : 'REGRESSION FAILED');
if (!allOk) process.exitCode = 1;
