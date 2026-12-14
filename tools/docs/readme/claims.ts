// E2/E3/E4 · Checks of the READMEs that came out of the reviews of phase E, as pure functions on texts, so that
// check-readme.ts applies them to the files and tools/docs/validation/tests/final-validation.regression.ts to altered
// copies in memory.
//   - Citation (C-1). E4: CITATION.cff is read in two stages that are kept apart:
//       1. YAML: the file is parsed by the `yaml` package (2.9.1, a tools/docs dependency; YAML 1.2, core schema, unique
//          keys, strict), so block and flow syntax, comments and single or double quotes are read as YAML defines them.
//          A parse error, a warning or more than one document is a failure;
//       2. CFF structure: only what the citation uses is checked here: `authors` is a non-empty list, in its order, and
//          each entry is a person (`family-names`, optional `given-names`, `name-particle`, `name-suffix`,
//          `affiliation`) or an entity (`name`, optional `affiliation`); title, version, date-released and
//          repository-code are present. An entry that is neither, or a field of the wrong type, is a failure: no author
//          is ever skipped. The full CFF schema is validated by cffconvert, not here.
//     The APA citation and the author line of both READMEs must name every author, in order.
//   - Corrected claims (F-5): no phrase corrected in E2 comes back; and, for the draw-call maximum (E4), every sentence
//     of a README that mentions the figure or the term «draw calls» / «llamadas de dibujo» must be one of the APPROVED
//     statements below, compared after normalizing the Markdown (emphasis, code spans, links, spaces and line breaks),
//     and every approved statement must be present. This protects the approved wording; it is NOT a general semantic
//     check of what any sentence means: a new sentence about the figure fails until it is reviewed and added here.
import { parseAllDocuments } from 'yaml';

export type Lang = 'en' | 'es';
export type CffAuthor =
  | { kind: 'person'; given: string; particle: string; family: string; suffix: string; affiliation: string }
  | { kind: 'entity'; name: string; affiliation: string };
export interface CffRead { data: Record<string, unknown> | null; authors: CffAuthor[]; yamlErrors: string[]; cffErrors: string[] }

const isMap = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
/** stage 1 (YAML) and stage 2 (the CFF structure the citation needs) */
export function readCff(text: string): CffRead {
  const yamlErrors: string[] = [], cffErrors: string[] = [];
  const docs = parseAllDocuments(text, { version: '1.2', schema: 'core', uniqueKeys: true, strict: true, prettyErrors: true });
  const list = Array.isArray(docs) ? docs : [];
  if (!Array.isArray(docs)) yamlErrors.push('no YAML document');
  else if (list.length !== 1) yamlErrors.push(`${list.length} YAML documents; CITATION.cff must hold exactly one`);
  for (const d of list) { for (const e of d.errors) yamlErrors.push(`${e.code}: ${e.message.split('\n')[0]}`); for (const w of d.warnings) yamlErrors.push(`warning ${w.code}: ${w.message.split('\n')[0]}`); }
  if (yamlErrors.length) return { data: null, authors: [], yamlErrors, cffErrors };
  // F.2 (F-E01): building the JavaScript value can still fail on input the parser accepted (an alias whose anchor is not
  // defined, an alias count over the limit); that is a YAML error of the file, reported as such, never an exception
  let data: unknown;
  try { data = list[0]!.toJS(); } catch (e) { return { data: null, authors: [], yamlErrors: [`construction: ${(e as Error).message.split('\n')[0]}`], cffErrors }; }
  if (!isMap(data)) return { data: null, authors: [], yamlErrors, cffErrors: ['the document is not a mapping'] };
  const str = (o: Record<string, unknown>, k: string, where: string, required: boolean): string => {
    const v = o[k];
    if (v === undefined || v === null) { if (required) cffErrors.push(`${where}: «${k}» missing`); return ''; }
    if (typeof v === 'string') { if (required && v.trim() === '') cffErrors.push(`${where}: «${k}» empty`); return v.trim(); }
    if (k === 'version' && typeof v === 'number') return String(v);
    cffErrors.push(`${where}: «${k}» is a ${Array.isArray(v) ? 'list' : typeof v}, not a string`); return '';
  };
  for (const k of ['title', 'version', 'date-released', 'repository-code']) str(data, k, 'CITATION.cff', true);
  const authors: CffAuthor[] = [];
  const raw = data['authors'];
  if (!Array.isArray(raw) || raw.length === 0) cffErrors.push('«authors» must be a non-empty list');
  else raw.forEach((a, i) => {
    const where = `authors[${i}]`;
    if (!isMap(a)) { cffErrors.push(`${where} is not a mapping (person or entity)`); return; }
    const hasName = 'name' in a, hasFamily = 'family-names' in a;
    if (hasName && hasFamily) { cffErrors.push(`${where} has both «name» (entity) and «family-names» (person)`); return; }
    if (hasFamily) authors.push({ kind: 'person', family: str(a, 'family-names', where, true), given: str(a, 'given-names', where, false), particle: str(a, 'name-particle', where, false), suffix: str(a, 'name-suffix', where, false), affiliation: str(a, 'affiliation', where, false) });
    else if (hasName) authors.push({ kind: 'entity', name: str(a, 'name', where, true), affiliation: str(a, 'affiliation', where, false) });
    else cffErrors.push(`${where} is neither a person («family-names») nor an entity («name»)`);
  });
  return { data, authors, yamlErrors, cffErrors };
}
/** the value of a top-level string field, or '' */
export function cffField(text: string, key: string): string { const r = readCff(text); const v = r.data?.[key]; return typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : ''; }
export const cffAuthors = (text: string): CffAuthor[] => readCff(text).authors;
/** the name of an author as the README's author line writes it */
export const displayName = (a: CffAuthor) => (a.kind === 'entity' ? a.name : [a.given, a.particle, a.family].filter(Boolean).join(' ') + (a.suffix ? `, ${a.suffix}` : ''));
/** APA 7 author list: «Family, G. G.» for a person, the name for an entity; two joined by «, &», more with commas */
export function apaAuthors(authors: CffAuthor[]): string {
  const one = (a: CffAuthor) => (a.kind === 'entity' ? a.name : `${[a.particle, a.family].filter(Boolean).join(' ')}${a.given ? `, ${a.given.split(/\s+/).filter(Boolean).map((g) => `${g[0]}.`).join(' ')}` : ''}${a.suffix ? `, ${a.suffix}` : ''}`);
  const n = authors.map(one);
  return n.length <= 1 ? (n[0] ?? '') : `${n.slice(0, -1).join(', ')}, & ${n[n.length - 1]}`;
}
/** the APA citation from CITATION.cff, or null when the file cannot be read */
export function apaCitation(text: string): string | null {
  const r = readCff(text);
  if (r.yamlErrors.length || r.cffErrors.length) return null;
  const who = apaAuthors(r.authors), f = (k: string) => cffField(text, k);
  return `${who}${who.endsWith('.') ? '' : '.'} (${f('date-released').slice(0, 4)}). *${f('title')}* (Version ${f('version')}) [Computer software]. ${f('repository-code')}`;
}
/** C-1 · problems of the citation section of a README against CITATION.cff (empty = consistent) */
export function citationProblems(readme: string, cff: string, lang: Lang): string[] {
  const r = readCff(cff);
  if (r.yamlErrors.length || r.cffErrors.length) return [...r.yamlErrors.map((e) => `CITATION.cff, YAML: ${e}`), ...r.cffErrors.map((e) => `CITATION.cff, structure: ${e}`)];
  const p: string[] = [], apa = apaCitation(cff)!;
  const section = readme.split(/^## (?:Citation and references|Cita y referencias)\s*$/m)[1] ?? '';
  const quoted = /^> (.+)$/m.exec(section)?.[1] ?? '';
  if (quoted !== apa) p.push(`citation «${quoted}» is not «${apa}»`);
  const many = r.authors.length > 1;
  const label = lang === 'en' ? (many ? '**Authors:**' : '**Author:**') : (many ? '**Autores:**' : '**Autor:**');
  const line = section.split('\n').find((l) => l.startsWith(label)) ?? '';
  if (!line) p.push(`no «${label}» line in the citation section`);
  let from = 0;
  for (const a of r.authors) {
    const name = displayName(a), at = line.indexOf(name, from);
    if (at < 0) { p.push(`author «${name}» is not on the ${label} line${line.includes(name) ? ' in the order of CITATION.cff' : ''}`); continue; }
    if (a.affiliation && !line.slice(at).includes(a.affiliation)) p.push(`affiliation «${a.affiliation}» of «${name}» is not on the ${label} line`);
    from = at + name.length;
  }
  return p;
}

/** F-5 · phrases corrected in E2 that must not come back */
export const STALE: Record<Lang, string[]> = {
  en: ['is still pending', 'fictitious flights and numbering', 'check-in numbering, airlines and flights are fictitious', 'Their form, manufacturer, sensors and dimensions are not published', 'without a server', 'separates three things', 'recomputes them', 'GitHub shows it', 'UCJC · Ingeniería en Robótica e IA.\n', 'at least every 100 ms', 'Experimental results'],
  es: ['sigue pendiente', 'vuelos y numeración ficticios', 'La numeración de los mostradores, las compañías y los vuelos son ficticios', 'Su forma, su fabricante, sus sensores y sus dimensiones no están publicados', 'sin servidor', 'separa tres cosas', 'los recalcula', 'GitHub lo muestra', 'UCJC · Ingeniería en Robótica e IA.\n', 'como mínimo cada 100 ms', 'Resultados experimentales'],
};
export const staleClaims = (readme: string, lang: Lang) => STALE[lang].filter((s) => readme.includes(s));

// ---------------------------------------------------------------- draw-call statements (E4)
export const DRAW_CALL_QUALIFIER: Record<Lang, string> = { en: 'in the last frame of each run', es: 'en el último fotograma de cada ensayo' };
/** the approved statements that mention the draw-call maximum: the 49 calls are the largest of 16 readings of the last
 *  frame (one per run and view), not the peak over the two-minute rehearsals. Any change needs review. */
export const APPROVED_DRAW_CALL_STATEMENTS: Record<Lang, string[]> = {
  en: [
    'Performance rehearsal: p95 17.6–17.7 ms; at most 49 draw calls in the last frame of each run.',
    'The p95 is computed over the frames of each run; the draw calls were read once per run and view, on its last frame, so 49 is the largest of those 16 readings, not the peak over the two minutes.',
  ],
  es: [
    'Ensayo de rendimiento: p95 de 17,6–17,7 ms; como máximo 49 llamadas de dibujo en el último fotograma de cada ensayo.',
    'El p95 se calcula sobre los fotogramas de cada ensayo; las llamadas de dibujo se leyeron una vez por ensayo y vista, en su último fotograma, así que 49 es el mayor de esas 16 lecturas, no el pico de los dos minutos.',
  ],
};
/** non-breaking spaces and runs of white space as one space */
const spaces = (s: string) => s.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
/** inline Markdown reduced to its text: HTML tags, images and links, code spans of any number of backticks (their text is
 *  kept, F-E02), emphasis (also nested), non-breaking spaces, runs of spaces. F.2 review (F2R-2): code spans are set aside
 *  first and put back last, so that their text (e.g. «<49 draw calls>») is never taken for HTML, a link or emphasis */
export function normalizeInline(s: string): string {
  const code: string[] = [];
  const t = s.replace(/[]/g, '').replace(/(`+)(?!`)([\s\S]*?[^`])\1(?!`)/g, (_m, _b: string, c: string) => `${code.push(c.trim()) - 1}`)
    .replace(/<[^>]+>/g, ' ').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    // strong emphasis delimiters carry no text, so every «**» and «__» is removed (this also undoes nested bold);
    // single «*» or «_» only when they wrap text, so that «A*» or «QB-*» keep their asterisk
    .replace(/\*\*|__/g, '').replace(/(?<![\w*])\*(?=\S)([^*]*?\S)\*(?![\w*])/g, '$1').replace(/(?<![\w_])_(?=\S)([^_]*?\S)_(?![\w_])/g, '$1');
  return spaces(t.replace(/(\d+)/g, (_m, i: string) => code[+i]!));
}
/** the sentences of a Markdown text. F.2 (F-E02, F-E03) and its review (F2R-1, F2R-3):
 *  - a fenced code block is only a fence that OPENS a line (``` or ~~~) and, as in CommonMark, a backtick fence whose info
 *    string contains a backtick is not a fence: «```49 draw calls```» at the start of a line is an inline code span;
 *  - the content of a fenced block is kept as written (no HTML, link or emphasis removed) and read as one text, so that a
 *    sentence wrapped over several of its lines is read whole; an unclosed fence runs to the end of the text;
 *  - a paragraph that continues on the next line is joined (soft line breaks), also inside a quote: consecutive «>» lines
 *    form one paragraph, and a quote line with no text separates paragraphs;
 *  - list markers, headings, quote markers and callout labels are removed, the inline Markdown is normalized, and the text
 *    is cut after . ! ? */
export function markdownSentences(md: string): string[] {
  const blocks: Array<{ text: string; code: boolean }> = [];
  let prev: 'text' | 'quote' | null = null, fence: string | null = null, code: string[] = [];
  for (const raw of md.split('\n')) {
    const open = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(raw);
    if (fence) {
      if (open && open[1]![0] === fence[0] && open[1]!.length >= fence.length && open[2]!.trim() === '') { blocks.push({ text: code.join('\n'), code: true }); fence = null; code = []; prev = null; } else code.push(raw);
      continue;
    }
    if (open && !(open[1]![0] === '`' && open[2]!.includes('`'))) { fence = open[1]!; prev = null; continue; }
    const quote = /^\s*>/.test(raw), line = quote ? raw.replace(/^\s*>\s?/, '') : raw;
    if (line.trim() === '') { prev = null; continue; }
    const starts = /^\s*(?:[-*+]\s|\d+\.\s|#{1,6}\s|\||<)/.test(line);
    if (!starts && prev !== null && (quote ? prev === 'quote' : prev === 'text' || prev === 'quote')) blocks[blocks.length - 1]!.text += ` ${line}`;
    else blocks.push({ text: line, code: false });
    prev = quote ? 'quote' : 'text';
  }
  if (fence) blocks.push({ text: code.join('\n'), code: true });
  return blocks.flatMap((b) => {
    const t = b.code ? spaces(b.text) : normalizeInline(b.text.replace(/^\s*(?:[-*+]\s+|\d+\.\s+|#{1,6}\s+)/, '').replace(/^\s*\[!\w+\]\s*/, ''));
    return t ? t.split(/(?<=[.!?])\s+(?=\S)/) : [];
  });
}
const TERM: Record<Lang, RegExp> = { en: /\bdraw[- ]?calls?\b/i, es: /llamadas? de dibujo/i };
/** F-5 (E4) · sentences that mention the figure or the term and are not approved, and approved statements that are missing */
export function drawCallStatementProblems(readme: string, lang: Lang, callsMax: number): string[] {
  const sentences = markdownSentences(readme), approved = APPROVED_DRAW_CALL_STATEMENTS[lang].map(normalizeInline);
  const figure = new RegExp(`(?<![\\d.,])${callsMax}(?![\\d]|[.,]\\d)`);
  const p: string[] = [];
  for (const s of sentences) if ((figure.test(s) || TERM[lang].test(s)) && !approved.includes(s)) p.push(`not an approved statement about the draw calls: «${s.slice(0, 180)}»`);
  for (const a of approved) if (!sentences.includes(a)) p.push(`approved statement missing: «${a.slice(0, 120)}»`);
  return p;
}
