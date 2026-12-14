// E · Repository language change (Fabricio, 2026-12-12): every Markdown document becomes English, and its Spanish original
// is preserved verbatim in docs/history/es/<same path> as a historical record (nothing is deleted). Excluded: the files that
// frozen code generates or reads (docs/STATE_CATALOGUE.md, compared by tests/unit/stateCatalogue.test.ts with the code;
// docs/samples/c09/LEEME.md, written by tests/e2e/wizard.spec.ts) and files that are already English. Idempotent: an
// existing copy is never overwritten (the copy must stay the pre-translation original).
// Usage: node --no-warnings tools/docs/i18n/preserve-es.ts
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { abs, REPO } from '../lib/env.ts';

export const HISTORY = 'docs/history/es';
export const FROZEN_SPANISH = ['docs/STATE_CATALOGUE.md', 'docs/samples/c09/LEEME.md'];
export const ALREADY_ENGLISH = ['tools/docs/README.md'];
export function spanishSources(): string[] {
  return execFileSync('git', ['ls-files', '*.md'], { cwd: REPO, encoding: 'utf8' }).split('\n').filter(Boolean)
    .filter((f) => !f.startsWith(`${HISTORY}/`) && !FROZEN_SPANISH.includes(f) && !ALREADY_ENGLISH.includes(f));
}
if (process.argv[1]?.endsWith('preserve-es.ts')) {
  let copied = 0, kept = 0;
  for (const f of spanishSources()) {
    const to = `${HISTORY}/${f}`;
    if (existsSync(abs(to))) { kept++; continue; }
    mkdirSync(dirname(abs(to)), { recursive: true }); copyFileSync(abs(f), abs(to)); copied++;
  }
  console.log(`${copied} originals copied to ${HISTORY}/ · ${kept} already there`);
}
