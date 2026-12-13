// E2 · Integrity of the Spanish originals kept in docs/history/es/ (D-035). Each archived original must be byte-identical
// to the same path at b98294b (the commit approved at the end of phase D, base of phase E): the archive is the text as it
// was approved, not as it was when the translation started. The one recorded exception (Codex review of E, C-7) is the
// text written in Spanish during phase E inside DOCS_PHASE_D_REPORT.md: the original is restored to b98294b and the added
// lines are kept verbatim in DOCS_PHASE_D_REPORT.addendum-E.md; this check requires every line that the archive of
// 5d02ab8 (end of E) added to that report to appear in the addendum, in the same order.
// E3 (Codex review of E2): the inventory is no longer taken from the files that happen to exist. The EXPECTED originals are
// derived from b98294b (every Markdown file of that commit except the frozen Spanish ones and those already in English),
// and the check fails on an original that is missing, modified, without its English translation, or on any file of the
// archive that is neither expected nor a registered addendum. The functions are pure, so that
// tools/docs/validation/tests/final-validation.regression.ts can run each failure in memory.
// Writes docs/technical/validation/originals-integrity.json. Exit 1 on any problem.
// Usage: node --no-warnings tools/docs/i18n/check-originals.ts
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { abs, REPO } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';
import { ALREADY_ENGLISH, FROZEN_SPANISH, HISTORY } from './preserve-es.ts';

export const BASE = 'b98294b', END_OF_E = '5d02ab8';
/** registered addenda: original (repository path) → addendum (archive path) */
export const ADDENDA: Record<string, string> = { 'docs/phases/DOCS_PHASE_D_REPORT.md': `${HISTORY}/docs/phases/DOCS_PHASE_D_REPORT.addendum-E.md` };
const OUT = 'docs/technical/validation/originals-integrity.json';
const show = (ref: string, p: string): Buffer | null => { try { return execFileSync('git', ['show', `${ref}:${p}`], { cwd: REPO, maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; } };

/** the originals that must be in the archive: every Markdown file of BASE except the frozen Spanish ones and those already English */
export function expectedOriginals(): string[] {
  return execFileSync('git', ['ls-tree', '-r', '--name-only', BASE], { cwd: REPO, encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n')
    .filter((p) => p.endsWith('.md') && !p.startsWith(`${HISTORY}/`) && !FROZEN_SPANISH.includes(p) && !ALREADY_ENGLISH.includes(p)).sort();
}
/** every file of the archive (any extension), as a path relative to HISTORY */
export function archivedFiles(): string[] {
  const walk = (d: string): string[] => readdirSync(abs(d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
  return walk(HISTORY).map((p) => p.slice(HISTORY.length + 1)).sort();
}

export interface Inventory {
  expected: string[];                        // originals that must exist (repository paths)
  archived: string[];                        // files found in the archive (paths relative to HISTORY)
  archivedContent: (rel: string) => Buffer;  // bytes of an archived file
  baseContent: (rel: string) => Buffer | null; // bytes of the same path at BASE
  englishExists: (rel: string) => boolean;   // the translation exists at the repository path
  addenda: Record<string, string>;
}
export interface OriginalsResult { missing: string[]; modified: string[]; unexpected: string[]; withoutTranslation: string[]; identical: number }
export function originalsProblems(inv: Inventory): OriginalsResult {
  const addendumFiles = new Set(Object.values(inv.addenda).map((a) => a.slice(HISTORY.length + 1)));
  const archived = new Set(inv.archived), expected = new Set(inv.expected);
  const missing = inv.expected.filter((p) => !archived.has(p));
  const present = inv.expected.filter((p) => archived.has(p));
  const modified = present.filter((p) => { const b = inv.baseContent(p); return b === null || Buffer.compare(b, inv.archivedContent(p)) !== 0; });
  const unexpected = inv.archived.filter((p) => !expected.has(p) && !addendumFiles.has(p));
  const withoutTranslation = inv.expected.filter((p) => !inv.englishExists(p));
  return { missing, modified, unexpected, withoutTranslation, identical: present.length - modified.length };
}

/** the addendum keeps, in order, every line that the archive of `endOfE` had added to the original of `base` */
export function addendumKept(baseText: string, endOfEText: string, addendumText: string): { linesAddedInE: number; nonBlank: number; keptInOrder: boolean; baseConsumed: boolean } {
  const base = baseText.split('\n'), endOfE = endOfEText.split('\n');
  const added: string[] = []; let i = 0;
  for (const line of endOfE) { if (i < base.length && line === base[i]) i++; else added.push(line); }
  let k = 0; for (const line of addendumText.split('\n')) if (k < added.length && line === added[k]) k++;
  return { linesAddedInE: added.length, nonBlank: added.filter((l) => l.trim()).length, keptInOrder: k === added.length, baseConsumed: i === base.length };
}

export function realInventory(): Inventory {
  return {
    expected: expectedOriginals(), archived: archivedFiles(),
    archivedContent: (rel) => readFileSync(abs(`${HISTORY}/${rel}`)), baseContent: (rel) => show(BASE, rel),
    englishExists: (rel) => existsSync(abs(rel)), addenda: ADDENDA,
  };
}

if (process.argv[1]?.endsWith('check-originals.ts')) {
  const inv = realInventory(), res = originalsProblems(inv);
  const addenda = Object.entries(ADDENDA).map(([rel, file]) => ({ original: rel, addendum: file, ...addendumKept((show(BASE, rel) ?? Buffer.from('')).toString('utf8'), (show(END_OF_E, `${HISTORY}/${rel}`) ?? Buffer.from('')).toString('utf8'), existsSync(abs(file)) ? readFileSync(abs(file), 'utf8') : '') }));
  const ok = res.missing.length === 0 && res.modified.length === 0 && res.unexpected.length === 0 && res.withoutTranslation.length === 0
    && addenda.every((a) => a.keptInOrder && a.baseConsumed && a.linesAddedInE > 0);
  writeFileSync(abs(OUT), JSON.stringify({
    note: `Spanish originals in ${HISTORY}/ against the inventory derived from ${BASE} (every Markdown file of that commit except the frozen Spanish ones and those already in English): missing, modified (byte comparison), without translation, and files of the archive that are neither expected nor a registered addendum. The text added in phase E to an original is kept in its addendum (checked against the archive of ${END_OF_E}).`,
    base: BASE, expected: inv.expected.length, archived: inv.archived.length, identical: res.identical,
    missing: res.missing, modified: res.modified, unexpected: res.unexpected, withoutTranslation: res.withoutTranslation, addenda, passed: ok,
  }, null, 2) + '\n');
  record(OUT, { format: 'json', reproducibility: 'documentary', command: 'node --no-warnings tools/docs/i18n/check-originals.ts', sources: ['tools/docs/i18n/check-originals.ts', 'tools/docs/i18n/preserve-es.ts', ...Object.values(ADDENDA)] });
  for (const [k, v] of Object.entries({ MISSING: res.missing, MODIFIED: res.modified, UNEXPECTED: res.unexpected, 'WITHOUT TRANSLATION': res.withoutTranslation })) for (const p of v) console.log(k, p);
  for (const a of addenda) console.log(`${a.keptInOrder && a.baseConsumed ? 'OK  ' : 'FAIL'} addendum ${a.addendum}: ${a.linesAddedInE} lines added in E (${a.nonBlank} non-blank), kept in order: ${a.keptInOrder}`);
  console.log(`${res.identical}/${inv.expected.length} expected originals identical to ${BASE} · ${inv.archived.length} files in the archive · missing ${res.missing.length} · modified ${res.modified.length} · unexpected ${res.unexpected.length} · without translation ${res.withoutTranslation.length}`);
  if (!ok) process.exitCode = 1;
}
