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
// Nothing under docs/ is modified: the altered copies live in memory or in the ignored copy of bad4ddf, restored after
// each case. Writes docs/technical/validation/final-validation-regression.json. Exit 1 if any case does not behave as expected.
// Usage: node --no-warnings tools/docs/validation/tests/final-validation.regression.ts
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { abs } from '../../lib/env.ts';
import { record } from '../../lib/manifest.ts';
import { beforeTree, runBefore } from '../../lib/before.ts';
import { ADDENDA, addendumKept, BASE, END_OF_E, originalsProblems, realInventory, type Inventory } from '../../i18n/check-originals.ts';
import { HISTORY } from '../../i18n/preserve-es.ts';
import { apaCitation, citationProblems, drawCallProblems, staleClaims, type Lang } from '../../readme/claims.ts';
import { execFileSync } from 'node:child_process';

const OUT = 'docs/technical/validation/final-validation-regression.json', PREV = 'bad4ddf';
type Result = 'detected' | 'passes';
type Row = { finding: string; id: string; what: string; expected: Result; result: Result; detail: unknown; before?: { tool: string; result: Result; expected: Result; detail?: unknown }; ok: boolean };
const rows: Row[] = [];
const add = (r: Omit<Row, 'ok'>) => {
  const ok = r.result === r.expected && (!r.before || r.before.result === r.before.expected);
  rows.push({ ...r, ok });
  console.log(`${ok ? 'OK  ' : 'FAIL'} [${r.finding}] ${r.id.padEnd(34)} ${r.result}${r.before ? ` · ${PREV}: ${r.before.result}` : ''}`);
};

// ---------------------------------------------------------------- the tools of bad4ddf, in a copy of that tree
const OLD = beforeTree(PREV);
/** writes `content` to a file of the old tree (or deletes it when null), runs `fn`, and restores the file */
function withOldFile<T>(rel: string, content: string | null, fn: () => T): T {
  const p = join(OLD, rel), had = existsSync(p), orig = had ? readFileSync(p) : null;
  if (content === null) rmSync(p, { force: true }); else writeFileSync(p, content);
  try { return fn(); } finally { if (orig) writeFileSync(p, orig); else rmSync(p, { force: true }); }
}
const oldJson = (rel: string) => JSON.parse(readFileSync(join(OLD, rel), 'utf8')) as Record<string, unknown>;
function oldOriginals(): { result: Result; detail: unknown } {
  const r = runBefore('tools/docs/i18n/check-originals.ts', [], PREV), j = oldJson('docs/technical/validation/originals-integrity.json');
  return { result: r.exit === 0 && j['passed'] === true ? 'passes' : 'detected', detail: { exit: r.exit, passed: j['passed'], originals: j['originals'], identical: j['identical'] } };
}
function oldReadmeChecks(ids: string[]): { result: Result; detail: unknown } {
  runBefore('tools/docs/readme/check-readme.ts', [], PREV);
  const checks = (oldJson('docs/technical/validation/readme-check.json')['checks'] as Array<{ id: string; claim: string; ok: boolean }>).filter((c) => ids.includes(c.id));
  return { result: checks.every((c) => c.ok) ? 'passes' : 'detected', detail: checks.map((c) => `${c.id} ${c.ok ? 'ok' : 'FAIL'} · ${c.claim.slice(0, 60)}`) };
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
  const before = withOldFile('CITATION.cff', cff2, () => oldReadmeChecks(['C-1']));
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
  const p = [...staleClaims(readme[lang], lang), ...drawCallProblems(readme[lang], lang, CALLS)];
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
  const p = drawCallProblems(t, c.lang, CALLS);
  const before = withOldFile(DOCS[c.lang], t, () => oldReadmeChecks(['F-2', 'F-5']));
  add({ finding: 'E3-4', id: c.id, what: `${DOCS[c.lang]}: ${c.what}`, expected: 'detected', result: p.length ? 'detected' : 'passes', detail: p, before: { tool: `check-readme.ts at ${PREV} (F-2, F-5)`, expected: c.oldExpected, ...before } });
}

const allOk = rows.every((r) => r.ok);
writeFileSync(abs(OUT), JSON.stringify({ note: `E3 · negative regression of the hardened checks (originals inventory, every author of CITATION.cff, reading of the draw-call maximum). «before» is the tool of ${PREV} run for real on the same alteration in a copy of that tree; «passes» there means the defect was not caught then.`, cases: rows, result: allOk ? 'REGRESSION OK' : 'REGRESSION FAILED' }, null, 2) + '\n');
record(OUT, { format: 'json', reproducibility: 'documentary', command: 'node --no-warnings tools/docs/validation/tests/final-validation.regression.ts', sources: ['tools/docs/validation/tests/final-validation.regression.ts', 'tools/docs/i18n/check-originals.ts', 'tools/docs/readme/claims.ts', 'tools/docs/lib/before.ts', 'README.md', 'README.es.md', 'CITATION.cff', { path: 'tools/docs/i18n/check-originals.ts', ref: PREV }, { path: 'tools/docs/readme/check-readme.ts', ref: PREV }] });
console.log(allOk ? 'REGRESSION OK' : 'REGRESSION FAILED');
if (!allOk) process.exitCode = 1;
