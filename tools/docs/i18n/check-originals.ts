// E2 · Integrity of the Spanish originals kept in docs/history/es/ (D-035). Each archived original must be byte-identical
// to the same path at b98294b (the commit approved at the end of phase D, base of phase E): the archive is the text as it
// was approved, not as it was when the translation started. The one recorded exception (Codex review of E, C-7) is the
// text written in Spanish during phase E inside DOCS_PHASE_D_REPORT.md: the original is restored to b98294b and the added
// lines are kept verbatim in DOCS_PHASE_D_REPORT.addendum-E.md; this check requires every line that the archive of
// 5d02ab8 (end of E) added to that report to appear in the addendum, in the same order.
// Writes docs/technical/validation/originals-integrity.json. Exit 1 on any difference.
// Usage: node --no-warnings tools/docs/i18n/check-originals.ts
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { abs, REPO } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';
import { HISTORY, spanishSources } from './preserve-es.ts';

const BASE = 'b98294b', END_OF_E = '5d02ab8', OUT = 'docs/technical/validation/originals-integrity.json';
const ADDENDA: Record<string, string> = { 'docs/phases/DOCS_PHASE_D_REPORT.md': `${HISTORY}/docs/phases/DOCS_PHASE_D_REPORT.addendum-E.md` };
const show = (ref: string, p: string): Buffer | null => { try { return execFileSync('git', ['show', `${ref}:${p}`], { cwd: REPO, maxBuffer: 1 << 26 }); } catch { return null; } };
const walk = (d: string): string[] => readdirSync(abs(d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));

const archived = walk(HISTORY).filter((p) => p.endsWith('.md') && !Object.values(ADDENDA).includes(p)).sort();
const rows = archived.map((p) => {
  const rel = p.slice(HISTORY.length + 1), base = show(BASE, rel), now = readFileSync(abs(p));
  return { path: rel, atBase: base !== null, identical: base !== null && Buffer.compare(base, now) === 0 };
});
// every translated document has its original, and every original has its translation
const translated = spanishSources().filter((f) => rows.some((r) => r.path === f));
const withoutTranslation = rows.filter((r) => !spanishSources().includes(r.path)).map((r) => r.path);

// the addendum keeps, in order, every line that the archive of END_OF_E had added to the original of BASE
const addenda = Object.entries(ADDENDA).map(([rel, file]) => {
  const base = (show(BASE, rel) ?? Buffer.from('')).toString('utf8').split('\n'), endOfE = (show(END_OF_E, `${HISTORY}/${rel}`) ?? Buffer.from('')).toString('utf8').split('\n');
  // lines of the END_OF_E archive that are not in the BASE text, found by walking both in order (insertions only)
  const added: string[] = []; let i = 0;
  for (const line of endOfE) { if (i < base.length && line === base[i]) i++; else added.push(line); }
  const addendum = readFileSync(abs(file), 'utf8').split('\n');
  let k = 0; for (const line of addendum) if (k < added.length && line === added[k]) k++;
  return { original: rel, addendum: file, linesAddedInE: added.length, nonBlank: added.filter((l) => l.trim()).length, keptInOrder: k === added.length, baseConsumed: i === base.length };
});

const ok = rows.every((r) => r.identical) && addenda.every((a) => a.keptInOrder && a.baseConsumed && a.linesAddedInE > 0) && withoutTranslation.length === 0;
writeFileSync(abs(OUT), JSON.stringify({
  note: `Spanish originals in ${HISTORY}/ compared byte by byte with ${BASE}; the text added in phase E to an original is kept in its addendum (checked against the archive of ${END_OF_E}).`,
  base: BASE, originals: rows.length, identical: rows.filter((r) => r.identical).length, translated: translated.length, withoutTranslation,
  different: rows.filter((r) => !r.identical), addenda, passed: ok,
}, null, 2) + '\n');
record(OUT, { format: 'json', reproducibility: 'documentary', command: 'node --no-warnings tools/docs/i18n/check-originals.ts', sources: ['tools/docs/i18n/check-originals.ts', ...Object.values(ADDENDA)] });
for (const r of rows.filter((x) => !x.identical)) console.log('DIFFERENT', r.path, r.atBase ? '' : `(not at ${BASE})`);
for (const a of addenda) console.log(`${a.keptInOrder && a.baseConsumed ? 'OK  ' : 'FAIL'} addendum ${a.addendum}: ${a.linesAddedInE} lines added in E (${a.nonBlank} non-blank), kept in order: ${a.keptInOrder}`);
console.log(`${rows.filter((r) => r.identical).length}/${rows.length} originals identical to ${BASE} · ${translated.length} with their English translation${withoutTranslation.length ? ` · without translation: ${withoutTranslation.join(', ')}` : ''}`);
if (!ok) process.exitCode = 1;
