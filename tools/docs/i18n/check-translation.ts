// E · Mechanical fidelity check of the English translation of each Markdown document against its Spanish original
// (docs/history/es/<path>). A faithful translation keeps the STRUCTURE and every verifiable token:
//   hard  — same number of headings per level, of table rows, of fenced code blocks and of list items; the same link
//           targets (path part; anchors are remapped separately by remap-anchors.ts), the same image targets, the same
//           inline code spans (identifiers, commands, UI strings in backticks are never translated);
//   soft  — the same numbers (decimal comma normalised to a point; thousands separators removed), reported for review;
//   residue — Spanish function words left in prose (outside code, links, quotes «…» and parenthesised UI glosses).
// Usage: node --no-warnings tools/docs/i18n/check-translation.ts [file.md ...]   (default: every preserved original)
import { existsSync, readFileSync } from 'node:fs';
import { abs } from '../lib/env.ts';
import { HISTORY, spanishSources } from './preserve-es.ts';

const strip = (t: string) => t.replace(/```[\s\S]*?```/g, '');
const count = (t: string, re: RegExp) => (strip(t).match(re) ?? []).length;
const headings = (t: string) => [1, 2, 3, 4, 5, 6].map((n) => count(t, new RegExp(`^${'#'.repeat(n)}\\s`, 'gm')));
const links = (t: string) => [...strip(t).matchAll(/(?<!!)\[[^\]]*\]\(([^)\s]+)\)/g)].map((m) => m[1]!.split('#')[0]!).filter(Boolean).sort();
const images = (t: string) => [...t.matchAll(/!\[[^\]]*\]\(([^)\s]+)\)|<img[^>]+src="([^"]+)"/g)].map((m) => (m[1] ?? m[2])!).sort();
const spans = (t: string) => [...strip(t).matchAll(/`([^`\n]+)`/g)].map((m) => m[1]!).sort();
/** numbers as values, per language: es «0,5» / «94 308» / «94.308» and en «0.5» / «94,308» all become 0.5 / 94308 */
const numbers = (t: string, lang: 'es' | 'en') => {
  let x = strip(t).replace(/`[^`\n]*`/g, '').replace(/\]\([^)]*\)/g, ']');
  const thousands = lang === 'es' ? /(\d)[\u00a0\u202f .](\d{3})(?!\d)/g : /(\d),(\d{3})(?!\d)/g;
  for (let i = 0; i < 3; i++) x = x.replace(thousands, '$1$2');
  if (lang === 'es') x = x.replace(/(\d),(\d)/g, '$1.$2');
  return [...x.matchAll(/\d+(?:\.\d+)?/g)].map((m) => m[0]);
};
const SPANISH = /\b(el|los|las|del|para|con|una|que|por|está|son|también|según|cuando|sobre|desde|hasta|como|pero|sin|entre|cada|esta|este|estos|estas|puede|tiene|hay|más)\b/gi;
const residue = (t: string) => (strip(t).replace(/`[^`\n]*`/g, '').replace(/«[^»]*»/g, '').replace(/\]\([^)]*\)/g, ']').replace(/<[^>]+>/g, '').match(SPANISH) ?? []).length;
/** Deliberate differences from a one-to-one translation, each with its reason (reported in DOCS_PHASE_E_REPORT.md). A file
 *  marked `rewritten` is a new document of phase E (its Spanish original is kept in docs/history/es/), not a translation.
 *  E2: `links` lists allowed link differences (as `inlineCode`), and `addedSpan` [start, end) is a span of the English text
 *  that is not in the original (written after it) and is left out of the comparison. */
export const EXCEPTIONS: Record<string, { inlineCode?: string[]; links?: string[]; residue?: number; rewritten?: true; appendedFrom?: string; addedSpan?: [string, string]; addedSpans?: Array<[string, string]>; reason: string }> = {
  'docs/technical/validation/README.md': { appendedFrom: '## Phase E (README)', reason: 'the outputs of phase E are listed in a section appended after the translation' },
  'DECISIONS.md': { appendedFrom: '## D-035', reason: 'D-035 (repository language) is a new decision of phase E, appended after the translation' },
  'CLAUDE.md': { inlineCode: ['+README.es.md', '+docs/STATE_CATALOGUE.md', '+docs/history/es/'], reason: 'the convention line now records the language change (D-035): new content, not translation' },
  'docs/ARCHITECTURE.md': { inlineCode: ['−tipo', '−valor', '+type', '+value', '+npm run preview', '+npm run dev'], reason: 'the ARQ-02 edge labels the text quotes are English since D-035; E2 (R-6): §1 says that a local server serves the static files (no backend), with its two commands' },
  'docs/academic/Registro_de_fuentes_export.md': { residue: 5, reason: 'titles of works (F02, F03) and the team descriptions of the Korean items (R01, R04) are kept verbatim as reference strings' },
  'docs/technical/robot/STATES.md': { residue: 8, reason: 'the screen texts and labels are the Spanish UI strings read from the simulator (src/)' },
  'README.md': { rewritten: true, reason: 'new English README of phase E; the Spanish entry point is README.es.md' },
  'docs/technical/AUDIT.md': { inlineCode: ['−13 + 1,4·cos(2π(x − 6)/18)', '+13 + 1.4·cos(2π(x − 6)/18)'], reason: 'E2: the roof formula is written with a decimal point in English (it is a formula, not code)' },
  'docs/academic/Airport_HRI_Lab_Maestro_v1.md': { links: ['+../history/es/docs/academic/Airport_HRI_Lab_Maestro_v1.md'], reason: 'E2 (R-7): a note at the top identifies the English text as a translation of the approved Spanish original and links it' },
  'docs/floorplans/t4-p2-checkin-inventory.md': { inlineCode: ['+compile.ts', '+data-label-es', '+data-label-en', '+docs/history/es/'], reason: 'E2: a note says that the «Label» column gives the Spanish labels of the floor plan in English (only Counter A/B/C are labels of the data)' },
  'docs/floorplans/comparison/t4-p2-proposal-C-inventory.md': { inlineCode: ['+compile.ts', '+data-label-es', '+data-label-en', '+docs/history/es/'], appendedFrom: '## Historical context and traceability (F.2', reason: 'E2: the same note as the active inventory; F.2: a section on its historical heading and on E-F1 is appended after the translation' },
  'docs/technical/t4/DIMENSIONS.md': { appendedFrom: '## Bounding-box conventions (F.2)', reason: 'F.2 (F-V05): the generator appends the two box conventions, measured on the GLB and the inventories' },
  'docs/technical/robot/README.md': { appendedFrom: '## Revision history (F.2)', reason: 'F.2: revision history of the robot sheets, appended after the translation' },
  'docs/technical/t4/README.md': { appendedFrom: '## Revision history (F.2)', reason: 'F.2: revision history of the T4 sheets, appended after the translation' },
  'docs/technical/TOOLS.md': { addedSpan: ['**Checking the manifest in a fresh clone', '## 5. Storage'], reason: 'F.2 (F-REP01): how to check the manifest without the ignored caches, added after the translation' },
  'docs/phases/DOCS_PHASE_D_REPORT.md': { addedSpan: ['### 8.5 Closure of phase D', '## Commits'], reason: 'E2 (C-7): §8.5 and the «Recorded limitation» paragraph were written in phase E, after b98294b; the archived original is the text of b98294b and their Spanish text is in DOCS_PHASE_D_REPORT.addendum-E.md' },
  // Enhanced Edition G.1 (2026-12-16): additions after the translation, outside the comparison with the Spanish original
  'assets/MANIFEST.md': { appendedFrom: '## Enhanced Edition (G.1, 2026-12-16)', reason: 'Enhanced Edition G.1 section appended (own kit files and the third-party decoders shipped in the build, D-041)' },
  'docs/TRACEABILITY.md': { addedSpan: ['| Enhanced visual environment (D-037)', '## 2. Experimental requirements'], reason: 'Enhanced Edition row added to the table of §1 (D-037, decision P-1)' },
  'docs/DATA_DICTIONARY.md': { addedSpans: [['| `meta.graphics` | object |', '| `meta.conditions.following` |'], ['| `system.graphics_identity` |', '| `robot.presentation_unconfirmed` |'], ['### 1.10 Graphics identity', '## 2. CSV'], ['| `graphics_profile` |', '| `single_key_shortcuts` |'], ['| `meta.graphics`, `meta.conditions.graphics` (0.3) |', '| Other fields |'], ['- A `session@0.3` reader (this version)', '- A `session@0.2` reader']], inlineCode: ['−airport-hri-lab/session@0.2', '+airport-hri-lab/session@0.3', '+session@0.3'], reason: 'Enhanced G.6 (P-4, D-049): session@0.3 adds the graphics identity (meta.graphics, three system events, §1.10, four CSV columns, the compatibility row and note); the schema version in the header and in §1.1/§2.1 moves from 0.2 to 0.3; written after the Spanish original, which documents 0.2' },
  'docs/academic/AIRPORT_HRI_LAB_CONTEXTO.md': { links: ['−https://claude.ai/artifact/VMAvvD7AD385AqLa9dLFGX'], inlineCode: ['+docs/academic/Registro_de_fuentes_Airport_HRI_Lab.xlsx', '+Registro_de_fuentes_export.md'], reason: 'publication (2026-12-15): the link to an external claude.ai artifact is replaced by the Excel of the repository, which holds the same register; the Spanish original keeps the link as history' },
  'docs/technical/results/README.md': { rewritten: true, reason: 'the phase A placeholder «pending: phase E», completed in phase E as the citable summary of results' },
  'docs/assets/readme/README.md': { rewritten: true, reason: 'rewritten in phase E as the description of the README assets' },
};
const multiset = (a: string[], b: string[]) => { const m = new Map<string, number>(); for (const x of a) m.set(x, (m.get(x) ?? 0) + 1); for (const x of b) m.set(x, (m.get(x) ?? 0) - 1); return [...m].filter(([, n]) => n !== 0).map(([k, n]) => `${n > 0 ? '−' : '+'}${k}`); };

export interface Fidelity { file: string; hard: string[]; numbers: string[]; residue: number; words: { es: number; en: number } }
export function checkFile(f: string): Fidelity {
  const cut = EXCEPTIONS[f]?.appendedFrom, full = readFileSync(abs(f), 'utf8');
  const es = readFileSync(abs(`${HISTORY}/${f}`), 'utf8'), hard: string[] = [];
  let en = cut && full.includes(`\n${cut}`) ? full.slice(0, full.indexOf(`\n${cut}`) + 1) : full;
  // G.6: `addedSpans` lists several spans written after the original (each [start, end) by the text of its first lines)
  for (const span of [...(EXCEPTIONS[f]?.addedSpan ? [EXCEPTIONS[f]!.addedSpan!] : []), ...(EXCEPTIONS[f]?.addedSpans ?? [])]) { const i = en.indexOf(`\n${span[0]}`), j = en.indexOf(`\n${span[1]}`, i + 1); if (i < 0 || j < 0) hard.push(`added span «${span[0]}» … «${span[1]}» not found`); else en = en.slice(0, i + 1) + en.slice(j + 1); }
  const he = headings(es), hn = headings(en); if (he.join() !== hn.join()) hard.push(`headings per level ${he.join('/')} → ${hn.join('/')}`);
  for (const [name, re] of [['table rows', /^\|.*\|\s*$/gm], ['list items', /^\s*(?:[-*]|\d+\.)\s/gm]] as const) { const a = count(es, re), b = count(en, re); if (a !== b) hard.push(`${name} ${a} → ${b}`); }
  const ce = (es.match(/^```/gm) ?? []).length, cn = (en.match(/^```/gm) ?? []).length; if (ce !== cn) hard.push(`code blocks ${ce / 2} → ${cn / 2}`);
  const allowedLinks = new Set(EXCEPTIONS[f]?.links ?? []);
  const dl = multiset(links(es), links(en)).filter((d) => !allowedLinks.has(d)); if (dl.length) hard.push(`links: ${dl.slice(0, 6).join(' ')}`);
  const di = multiset(images(es), images(en)); if (di.length) hard.push(`images: ${di.slice(0, 6).join(' ')}`);
  const allowed = new Set(EXCEPTIONS[f]?.inlineCode ?? []);
  const ds = multiset(spans(es), spans(en)).filter((d) => !allowed.has(d)); if (ds.length) hard.push(`inline code: ${ds.slice(0, 6).join(' ')}`);
  return { file: f, hard, numbers: multiset(numbers(es, 'es'), numbers(en, 'en')).slice(0, 12), residue: residue(en), words: { es: es.split(/\s+/).length, en: en.split(/\s+/).length } };
}
if (process.argv[1]?.endsWith('check-translation.ts')) {
  const files = process.argv.slice(2).length ? process.argv.slice(2) : spanishSources().filter((f) => existsSync(abs(`${HISTORY}/${f}`)));
  let bad = 0;
  for (const f of files) {
    if (EXCEPTIONS[f]?.rewritten) { console.log(`SKIP  ${f} · ${EXCEPTIONS[f]!.reason}`); continue; }
    const r = checkFile(f), ok = r.hard.length === 0 && r.residue <= (EXCEPTIONS[f]?.residue ?? 3);
    if (!ok) bad++;
    console.log(`${ok ? 'OK   ' : 'FAIL '} ${f} · words ${r.words.es} → ${r.words.en} · Spanish residue ${r.residue}${r.hard.length ? ` · ${r.hard.join(' · ')}` : ''}${r.numbers.length ? ` · numbers to review: ${r.numbers.join(' ')}` : ''}`);
  }
  console.log(`${files.length - bad}/${files.length} without structural failures`);
  if (bad) process.exitCode = 1;
}
