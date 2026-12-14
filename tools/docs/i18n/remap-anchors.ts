// E · After the translation, the headings of every translated Markdown document are English, so the GitHub anchors
// (`file.md#slug`) that pointed at the Spanish headings must follow. The translation keeps the headings one to one (same
// count and order, enforced by check-translation.ts), so the n-th heading of the Spanish original (docs/history/es/<path>)
// IS the n-th heading of the translation: its old slug maps to the new slug. Every relative link with an anchor in the
// translated documents, in docs/technical/**/*.md and in tools/docs/traceability/links.json (repo-relative targets) is
// rewritten when its anchor is an old slug of the target and not already a current one. docs/history/ is never touched.
// Idempotent. Usage: node --no-warnings tools/docs/i18n/remap-anchors.ts [--check]   (--check: report only, exit 1 if stale)
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { abs, REPO, rel } from '../lib/env.ts';
import { headingSlugs } from '../lib/markdown.ts';
import { HISTORY, spanishSources } from './preserve-es.ts';

const CHECK = process.argv.includes('--check');
/** target file → (old slug → new slug); a pair with a different heading count is reported and not remapped */
export function slugMaps(): { maps: Map<string, Map<string, string>>; mismatched: string[] } {
  const maps = new Map<string, Map<string, string>>(), mismatched: string[] = [];
  for (const f of spanishSources()) {
    if (!existsSync(abs(`${HISTORY}/${f}`)) || !existsSync(abs(f))) continue;
    const old = headingSlugs(`${HISTORY}/${f}`), now = headingSlugs(f);
    if (old.length !== now.length) { mismatched.push(`${f} (${old.length} → ${now.length} headings)`); continue; }
    const m = new Map<string, string>();
    old.forEach((s, i) => { if (!m.has(s) && s !== now[i]) m.set(s, now[i]!); });
    maps.set(f, m);
  }
  return { maps, mismatched };
}

const { maps, mismatched } = slugMaps();
/** the new anchor for `frag` on `target`, or null when it is current, unknown or the target was not translated */
const remap = (target: string, frag: string): string | null => {
  const m = maps.get(target); if (!m) return null;
  const decoded = decodeURIComponent(frag);
  if (headingSlugs(target).includes(decoded)) return null;
  return m.get(decoded) ?? null;
};

const mdFiles = execFileSync('git', ['ls-files', '*.md'], { cwd: REPO, encoding: 'utf8' }).split('\n').filter((f) => f && !f.startsWith(`${HISTORY}/`) && existsSync(abs(f)));
let changed = 0; const unresolved: string[] = [], edits: string[] = [];
for (const f of mdFiles) {
  const text = readFileSync(abs(f), 'utf8'); let fence = false, n = 0;
  const out = text.split('\n').map((line, i) => {
    if (/^```/.test(line)) fence = !fence;
    if (fence) return line;
    return line.replace(/(\[[^\]]*\]\()([^)\s#]*)#([^)\s]+)\)/g, (all, pre: string, path: string, frag: string) => {
      if (/^(https?:|mailto:)/.test(path) || /^L\d+(-L\d+)?$/.test(frag)) return all;
      const target = path === '' ? f : rel(normalize(join(dirname(f), decodeURIComponent(path))));
      const to = remap(target, frag);
      if (to === null) { if (maps.has(target) && !headingSlugs(target).includes(decodeURIComponent(frag))) unresolved.push(`${f}:${i + 1} → ${target}#${frag}`); return all; }
      n++; edits.push(`${f}:${i + 1} ${target}#${frag} → #${to}`); return `${pre}${path}#${to})`;
    });
  }).join('\n');
  if (n) { changed += n; if (!CHECK) writeFileSync(abs(f), out); }
}
// repo-relative `path.md#slug` inside the traceability link table
const LINKS = 'tools/docs/traceability/links.json';
if (existsSync(abs(LINKS))) {
  let n = 0;
  const out = readFileSync(abs(LINKS), 'utf8').replace(/([\w./-]+\.md)#([^"\s)]+)/g, (all, target: string, frag: string) => {
    const to = remap(target, frag);
    if (to === null) { if (maps.has(target) && !headingSlugs(target).includes(decodeURIComponent(frag))) unresolved.push(`${LINKS} → ${target}#${frag}`); return all; }
    n++; edits.push(`${LINKS} ${target}#${frag} → #${to}`); return `${target}#${to}`;
  });
  if (n) { changed += n; if (!CHECK) writeFileSync(abs(LINKS), out); }
}
for (const e of edits) console.log(`${CHECK ? 'STALE ' : 'REMAP '} ${e}`);
for (const u of unresolved) console.log(`UNRESOLVED ${u}`);
for (const m of mismatched) console.log(`HEADING COUNT DIFFERS ${m}`);
console.log(`${changed} anchors ${CHECK ? 'stale' : 'remapped'} · ${unresolved.length} unresolved · ${maps.size} translated documents mapped · ${mismatched.length} with a different heading count`);
if (CHECK && (changed || unresolved.length)) process.exitCode = 1;
