// E.5 · Checks of README.md (English) and README.es.md (Spanish) before publishing them:
//   1. correspondence of the two languages: the same sections in the same order, the same tables (rows), code blocks,
//      embedded diagrams, link targets and images (the Spanish one may use the `.es` logo and the `badges/es/` badges);
//   2. figures: every fraction «a/b» and every figure with a known label is one of the values of facts.json (facts.ts),
//      written with the notation of its language (decimal point / decimal comma);
//   3. images: every image is local, exists, has an alt text, is used once per README, and every caption that names a
//      sheet (T4-0xx, ROB-0xx) is next to the image of that sheet; badge alt texts equal the badge's own title;
//   4. links: relative Markdown links, HTML href/src and #anchors resolve (lib/markdown.ts for the Markdown ones);
//   5. sizes: bytes of every image shown; no image over 1 MiB;
//   6. duplicates: no file of docs/assets/readme is a byte copy of another tracked file.
// E2 (Codex review of E and independent README review): 7. the APA citation is built from CITATION.cff (authors, year of
// date-released, title, version, repository-code); 8. none of the claims corrected in E2 comes back (proposal C pending,
// fictitious numbering, unpublished form, «at most 49 draw calls» without saying how they were read, «without a server»).
// Writes docs/technical/validation/readme-check.json. Exit 1 on any failure.
// Usage: node --no-warnings tools/docs/readme/check-readme.ts
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { abs, REPO, sha256File } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';
import { checkMarkdownLinks, headingSlugs } from '../lib/markdown.ts';

const OUT = 'docs/technical/validation/readme-check.json', FACTS = 'docs/assets/readme/facts.json', ASSETS = 'docs/assets/readme';
const DOCS = { en: 'README.md', es: 'README.es.md' } as const;
type Lang = keyof typeof DOCS;
const text = { en: readFileSync(abs(DOCS.en), 'utf8'), es: readFileSync(abs(DOCS.es), 'utf8') };
const F = JSON.parse(readFileSync(abs(FACTS), 'utf8')) as {
  version: { tag: string; commit: string }; unitTests: { passed: number; total: number }; e2e: { passed: number; total: number; commit: string };
  performance: { p95MinMs: number; p95MaxMs: number; p95BudgetMs: number; callsMax: number; callsBudget: number; measurements: number };
  coverage: { covered: number; total: number }; architecture: { passed: number; total: number; diagrams: number };
  terminalComparison: { elements: number; failing: number }; robotComparison: { checks: number; ok: number };
  sheets: { robot: number; robotValidation: number; terminal: number; total: number }; stateCatalogue: { states: number }; decisions: { count: number };
  cases: Array<{ id: string; status: string }>;
};
type Check = { id: string; claim: string; ok: boolean; detail?: unknown };
const checks: Check[] = [];
const check = (id: string, claim: string, ok: boolean, detail?: unknown) => checks.push({ id, claim, ok, ...(detail === undefined ? {} : { detail }) });
const strip = (t: string) => t.replace(/```[\s\S]*?```/g, '');
const num = (v: number, lang: Lang) => (lang === 'es' ? String(v).replace('.', ',') : String(v));
// CITATION.cff, read field by field (the file is flat YAML; cffconvert validates it against the schema)
const cffText = readFileSync(abs('CITATION.cff'), 'utf8'), cffField = (k: string) => (new RegExp(`^\\s*-?\\s*${k}:\\s*"?([^"\\n]+?)"?\\s*$`, 'm').exec(cffText)?.[1] ?? '').trim();
const CFF = { title: cffField('title'), version: cffField('version'), date: cffField('date-released'), repository: cffField('repository-code'), family: cffField('family-names'), given: cffField('given-names') };

// ---------------------------------------------------------------- 1. correspondence
const shape = (t: string) => ({
  h2: (t.match(/^## /gm) ?? []).length, h3: (t.match(/^### /gm) ?? []).length,
  tableRows: (strip(t).match(/^\|.*\|\s*$/gm) ?? []).length, codeBlocks: (t.match(/^```/gm) ?? []).length / 2,
  mermaid: [...t.matchAll(/<!-- (ARQ-\d\d) -->\n```mermaid/g)].map((m) => m[1]),
  callouts: (t.match(/^> \[!\w+\]/gm) ?? []).length, listItems: (strip(t).match(/^\s*[-*] /gm) ?? []).length,
});
const se = shape(text.en), ss = shape(text.es);
check('B-1', 'the two READMEs have the same shape (sections, tables, lists, code blocks, diagrams, callouts)', JSON.stringify(se) === JSON.stringify(ss), { en: se, es: ss });
const targets = (t: string) => [...strip(t).matchAll(/\]\(([^)\s#]+)(#[^)\s]*)?\)|href="([^"#]+)"/g)].map((m) => (m[1] ?? m[3])!).filter((x) => !/^README(\.es)?\.md$/.test(x));
const ln = { en: targets(text.en), es: targets(text.es) };
check('B-2', 'the two READMEs link the same set of targets (except the link to each other)', JSON.stringify([...new Set(ln.en)].sort()) === JSON.stringify([...new Set(ln.es)].sort()), { onlyEn: ln.en.filter((x) => !ln.es.includes(x)), onlyEs: ln.es.filter((x) => !ln.en.includes(x)) });
const imgs = (t: string) => [...t.matchAll(/<img[^>]*\bsrc="([^"]+)"[^>]*>|<source[^>]*\bsrcset="([^"]+)"/g)].map((m) => (m[1] ?? m[2])!);
const canon = (s: string) => s.replace('/badges/es/', '/badges/').replace(/\.es\.svg$/, '.svg');
const ie = imgs(text.en), is = imgs(text.es);
check('B-3', 'the two READMEs show the same images in the same order (Spanish logo and badges allowed)', JSON.stringify(ie) === JSON.stringify(is.map(canon)) && is.every((s) => !s.includes('/badges/') || s.includes('/badges/es/')) && ie.every((s) => !s.includes('/badges/es/')), { en: ie.length, es: is.length });

// ---------------------------------------------------------------- 2. figures
const fractions = [[F.unitTests.passed, F.unitTests.total], [F.e2e.passed, F.e2e.total], [F.coverage.covered, F.coverage.total], [F.architecture.passed, F.architecture.total], [F.robotComparison.ok, F.robotComparison.checks], [F.terminalComparison.elements - F.terminalComparison.failing, F.terminalComparison.elements]].map(([a, b]) => `${a}/${b}`);
for (const lang of ['en', 'es'] as const) {
  const t = text[lang];
  const found = [...strip(t).matchAll(/(?<![\w./-])(\d+)\/(\d+)(?![\w/])/g)].map((m) => `${m[1]}/${m[2]}`);
  const unknown = found.filter((f) => !fractions.includes(f));
  check('F-1', `${DOCS[lang]}: every fraction a/b is a value of facts.json`, unknown.length === 0, { found: [...new Set(found)], unknown });
  const required: Array<[string, string]> = [
    [`${F.version.tag}`, 'tag'], [F.version.commit, 'commit'],
    [`${num(F.performance.p95MinMs, lang)}–${num(F.performance.p95MaxMs, lang)} ms`, 'p95 range'],
    [lang === 'en' ? `at most ${F.performance.callsMax} draw calls in the last frame of each run` : `como máximo ${F.performance.callsMax} llamadas de dibujo en el último fotograma de cada ensayo`, 'draw calls (C-5: read on the last frame)'],
    [lang === 'en' ? `${F.performance.measurements} measurements` : `${F.performance.measurements} mediciones`, 'measurements'],
    [lang === 'en' ? `p95 ≤ ${F.performance.p95BudgetMs} ms, ≤ ${F.performance.callsBudget} calls` : `p95 ≤ ${F.performance.p95BudgetMs} ms, ≤ ${F.performance.callsBudget} llamadas`, 'budgets'],
    [lang === 'en' ? `${F.architecture.passed} of ${F.architecture.total} checks` : `${F.architecture.passed} de ${F.architecture.total} comprobaciones`, 'architecture sentence'],
    [lang === 'en' ? `has ${F.architecture.diagrams} diagrams` : `tiene ${F.architecture.diagrams} diagramas`, 'diagrams'],
    [lang === 'en' ? `${F.sheets.terminal} A3 sheets` : `${F.sheets.terminal} láminas A3`, 'terminal sheets'],
    [lang === 'en' ? `${F.sheets.robot} A3 sheets plus one validation sheet` : `${F.sheets.robot} láminas A3 más una de validación`, 'robot sheets'],
    [lang === 'en' ? `${F.stateCatalogue.states} catalogued` : `${F.stateCatalogue.states} estados`, 'state catalogue'],
    [`D-001…D-${String(F.decisions.count).padStart(3, '0')}`, 'decisions'],
    [lang === 'en' ? `${F.terminalComparison.elements} element checks` : `${F.terminalComparison.elements} comprobaciones de elementos`, 'terminal elements'],
  ];
  const missing = required.filter(([s]) => !t.includes(s));
  check('F-2', `${DOCS[lang]}: the figures with a label are the values of facts.json`, missing.length === 0, missing.map(([s, w]) => `${w}: «${s}»`));
  // cases: the status column agrees with TRACEABILITY §5 (through facts.json)
  const word = { en: { implemented: 'Implemented', partial: '**Partial**', outside: 'Outside the simulator', 'no-specific-functions': 'No specific functions for pairs' }, es: { implemented: 'Implementado', partial: '**Parcial**', outside: 'Fuera del simulador', 'no-specific-functions': 'Sin funciones específicas para parejas' } }[lang];
  const rows = Object.fromEntries([...t.matchAll(/^\| (C\d\d) \| [^|]+\| ([^|\n]+) \|$/gm)].map((m) => [m[1]!, m[2]!]));
  const bad = F.cases.filter((c) => !(rows[c.id] ?? '').startsWith(word[c.status as keyof typeof word]));
  check('F-3', `${DOCS[lang]}: the status of each case C01–C10 is that of TRACEABILITY §5`, Object.keys(rows).length === 10 && bad.length === 0, bad);
  const stale = [...strip(t).matchAll(/\b(246|186)\b/g)].map((m) => m[0]);
  check('F-4', `${DOCS[lang]}: no figure of an earlier state (246 unit tests, 186 checks)`, stale.length === 0, stale);
}

// ---------------------------------------------------------------- 7. citation (E2, R-5) and 8. corrected claims (E2)
const initials = CFF.given.split(/\s+/).map((g) => `${g[0]}.`).join(' ');
const apa = `${CFF.family}, ${initials} (${CFF.date.slice(0, 4)}). *${CFF.title}* (Version ${CFF.version}) [Computer software]. ${CFF.repository}`;
const STALE: Record<Lang, string[]> = {
  en: ['is still pending', 'fictitious flights and numbering', 'check-in numbering, airlines and flights are fictitious', 'Their form, manufacturer, sensors and dimensions are not published', 'without a server', 'separates three things', 'recomputes them', 'GitHub shows it', 'UCJC · Ingeniería en Robótica e IA.\n', 'at least every 100 ms', 'Experimental results'],
  es: ['sigue pendiente', 'vuelos y numeración ficticios', 'La numeración de los mostradores, las compañías y los vuelos son ficticios', 'Su forma, su fabricante, sus sensores y sus dimensiones no están publicados', 'sin servidor', 'separa tres cosas', 'los recalcula', 'GitHub lo muestra', 'UCJC · Ingeniería en Robótica e IA.\n', 'como mínimo cada 100 ms', 'Resultados experimentales'],
};
for (const lang of ['en', 'es'] as const) {
  const quoted = /^> (.+)$/m.exec(text[lang].split(/^## (?:Citation and references|Cita y referencias)/m)[1] ?? '')?.[1] ?? '';
  check('C-1', `${DOCS[lang]}: the APA citation is built from CITATION.cff (authors, year, title, version, repository)`, CFF.title !== '' && CFF.repository !== '' && quoted === apa, { expected: apa, found: quoted });
  const back = STALE[lang].filter((s) => text[lang].includes(s));
  check('F-5', `${DOCS[lang]}: none of the claims corrected in E2 comes back`, back.length === 0, back);
}

// ---------------------------------------------------------------- 3. images, captions, badges
const imageRows: Array<{ lang: Lang; src: string; bytes: number; alt: string }> = [];
for (const lang of ['en', 'es'] as const) {
  const t = text[lang], tags = [...t.matchAll(/<img([^>]*)>/g)].map((m) => m[1]!);
  const problems: string[] = [];
  for (const a of tags) {
    const src = /\bsrc="([^"]+)"/.exec(a)?.[1] ?? '', alt = /\balt="([^"]*)"/.exec(a)?.[1] ?? '';
    if (/^https?:/.test(src)) { problems.push(`${src}: not local`); continue; }
    if (!existsSync(abs(src))) { problems.push(`${src}: does not exist`); continue; }
    if (alt.trim().length < 8) problems.push(`${src}: alt text missing or too short`);
    imageRows.push({ lang, src, bytes: statSync(abs(src)).size, alt });
    if (src.includes('/badges/')) { const title = /<title>([^<]*)<\/title>/.exec(readFileSync(abs(src), 'utf8'))?.[1] ?? ''; if (title !== alt) problems.push(`${src}: alt «${alt}» ≠ badge title «${title}»`); }
  }
  for (const s of [...t.matchAll(/<source[^>]*\bsrcset="([^"]+)"/g)].map((m) => m[1]!)) if (!existsSync(abs(s))) problems.push(`${s}: does not exist`);
  const shown = imageRows.filter((r) => r.lang === lang).map((r) => r.src), twice = shown.filter((s, i) => shown.indexOf(s) !== i);
  check('I-1', `${DOCS[lang]}: every image is local, exists, has an alt text and appears once; badge alt = badge title`, problems.length === 0 && twice.length === 0, { problems, twice });
  // captions: a sheet ID in a cell or caption must be the sheet of the image of that cell
  const cells = [...t.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1]!);
  const mismatch = cells.flatMap((c) => { const src = /<img[^>]*src="([^"]+)"/.exec(c)?.[1] ?? '', ids = [...c.replace(/<img[^>]*>/g, '').matchAll(/\b((?:T4|ROB)-\d{3})\b/g)].map((m) => m[1]!); return ids.filter((id) => !src.includes(`/${id}.`)).map((id) => `${id} named next to ${src}`); });
  check('I-2', `${DOCS[lang]}: every caption that names a sheet is next to the image of that sheet`, mismatch.length === 0, mismatch);
}

// ---------------------------------------------------------------- 4. links and anchors
for (const lang of ['en', 'es'] as const) {
  const md = checkMarkdownLinks(DOCS[lang]);
  const html = [...text[lang].matchAll(/\b(?:href|src|srcset)="([^"]+)"/g)].map((m) => m[1]!).filter((h) => !/^(https?:|mailto:)/.test(h));
  const badHtml = html.filter((h) => { const [p, frag] = h.split('#') as [string, string | undefined]; const target = p ? normalize(join(dirname(DOCS[lang]), p)) : DOCS[lang]; return !existsSync(abs(target)) || (!!frag && target.endsWith('.md') && !headingSlugs(target).includes(decodeURIComponent(frag))); });
  check('L-1', `${DOCS[lang]}: relative links, anchors and HTML references resolve`, md.problems.length === 0 && badHtml.length === 0, { markdownLinks: md.links, problems: md.problems, html: html.length, badHtml });
  const external = [...strip(text[lang]).matchAll(/https?:\/\/[^\s)"'>]+/g)].map((m) => m[0]);
  check('L-2', `${DOCS[lang]}: the only external links are the private release of this repository and its address in the citation`, external.every((u) => u.startsWith('https://github.com/fabriirguez/Airport-HRI-Lab/releases/tag/') || u === CFF.repository), external);
}

// ---------------------------------------------------------------- 5. sizes
const unique = [...new Map(imageRows.map((r) => [r.src, r])).values()];
const big = unique.filter((r) => r.bytes > 1 << 20);
check('S-1', 'no image shown is larger than 1 MiB', big.length === 0, big.map((r) => r.src));

// ---------------------------------------------------------------- 6. duplicates
const tracked = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: REPO, encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n').filter((f) => f && !f.startsWith(`${ASSETS}/`) && !f.startsWith('tools/docs/.cache/') && existsSync(abs(f)) && statSync(abs(f)).isFile());
const assetFiles = (d: string): string[] => readdirSync(abs(d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? assetFiles(`${d}/${e.name}`) : [`${d}/${e.name}`]));
const assets = assetFiles(ASSETS), sizes = new Map(assets.map((a) => [statSync(abs(a)).size, a]));
const copies = tracked.filter((f) => sizes.has(statSync(abs(f)).size)).flatMap((f) => { const a = sizes.get(statSync(abs(f)).size)!; return sha256File(f) === sha256File(a) ? [`${a} = ${f}`] : []; });
check('D-1', 'no README asset is a copy of another file of the repository', copies.length === 0, copies);

const failed = checks.filter((c) => !c.ok);
writeFileSync(abs(OUT), JSON.stringify({ note: 'Checks of README.md and README.es.md (tools/docs/readme/check-readme.ts). Figures come from docs/assets/readme/facts.json.', images: unique.map(({ src, bytes }) => ({ src, bytes })), imageBytes: unique.reduce((s, r) => s + r.bytes, 0), assets: assets.map((a) => ({ path: a, bytes: statSync(abs(a)).size })), checks, passed: checks.length - failed.length, failed: failed.length }, null, 2) + '\n');
record(OUT, { format: 'json', reproducibility: 'geometric', command: 'node --no-warnings tools/docs/readme/check-readme.ts', sources: ['tools/docs/readme/check-readme.ts', DOCS.en, DOCS.es, FACTS, 'CITATION.cff'] });
for (const c of failed) console.log('FAIL', c.id, c.claim, JSON.stringify(c.detail ?? '').slice(0, 500));
console.log(`${checks.length - failed.length}/${checks.length} checks · ${unique.length} images (${(unique.reduce((s, r) => s + r.bytes, 0) / 1048576).toFixed(2)} MiB shown) · ${assets.length} README assets (${(assets.reduce((s, a) => s + statSync(abs(a)).size, 0) / 1024).toFixed(1)} KiB)`);
if (failed.length) process.exitCode = 1;
