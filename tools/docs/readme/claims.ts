// E2/E3 · Checks of the READMEs that came out of the reviews of phase E, as pure functions on texts, so that
// check-readme.ts applies them to the files and tools/docs/validation/tests/final-validation.regression.ts to altered
// copies in memory:
//   - citation (C-1): the APA citation and the author line are built from EVERY author of CITATION.cff (E3: the first
//     version read only the first author), plus year, title, version and repository-code;
//   - corrected claims (F-5): no phrase corrected in E2 comes back; and (E3) every mention of the maximum draw-call figure
//     carries its qualifier («in the last frame of each run») and no sentence that mentions it reads it as a peak over
//     the two minutes, the whole run or every frame (the only allowed form is the negation the READMEs use).
export type Lang = 'en' | 'es';
export interface CffAuthor { given: string; family: string; affiliation: string }

/** a top-level scalar of a flat CFF file */
export function cffField(cff: string, key: string): string {
  return (new RegExp(`^${key}:\\s*"?([^"\\n]+?)"?\\s*$`, 'm').exec(cff)?.[1] ?? '').trim();
}
/** every entry of `authors:` (the list ends at the next top-level key) */
export function cffAuthors(cff: string): CffAuthor[] {
  const lines = cff.split('\n'), start = lines.findIndex((l) => /^authors:\s*$/.test(l));
  if (start < 0) return [];
  const items: Array<Record<string, string>> = [];
  for (const l of lines.slice(start + 1)) {
    if (/^\S/.test(l)) break;
    const m = /^\s*(-\s+)?([\w-]+):\s*"?(.*?)"?\s*$/.exec(l);
    if (!m) continue;
    if (m[1]) items.push({});
    if (items.length) items[items.length - 1]![m[2]!] = m[3]!;
  }
  return items.map((a) => ({ given: a['given-names'] ?? '', family: a['family-names'] ?? '', affiliation: a['affiliation'] ?? '' }));
}
/** APA 7 author list: «Family, G. G.», two joined by «, &», more with commas and «, &» before the last */
export function apaAuthors(authors: CffAuthor[]): string {
  const one = (a: CffAuthor) => `${a.family}, ${a.given.split(/\s+/).filter(Boolean).map((g) => `${g[0]}.`).join(' ')}`;
  const n = authors.map(one);
  return n.length <= 1 ? (n[0] ?? '') : `${n.slice(0, -1).join(', ')}, & ${n[n.length - 1]}`;
}
export function apaCitation(cff: string): string {
  return `${apaAuthors(cffAuthors(cff))} (${cffField(cff, 'date-released').slice(0, 4)}). *${cffField(cff, 'title')}* (Version ${cffField(cff, 'version')}) [Computer software]. ${cffField(cff, 'repository-code')}`;
}
/** C-1 · problems of the citation section of a README against CITATION.cff (empty = consistent) */
export function citationProblems(readme: string, cff: string, lang: Lang): string[] {
  const p: string[] = [], authors = cffAuthors(cff);
  if (authors.length === 0 || authors.some((a) => !a.given || !a.family)) p.push('CITATION.cff: authors missing or incomplete');
  for (const k of ['title', 'version', 'date-released', 'repository-code']) if (!cffField(cff, k)) p.push(`CITATION.cff: ${k} missing`);
  const section = readme.split(/^## (?:Citation and references|Cita y referencias)\s*$/m)[1] ?? '';
  const quoted = /^> (.+)$/m.exec(section)?.[1] ?? '', apa = apaCitation(cff);
  if (quoted !== apa) p.push(`citation «${quoted}» is not «${apa}»`);
  const label = lang === 'en' ? (authors.length > 1 ? '**Authors:**' : '**Author:**') : (authors.length > 1 ? '**Autores:**' : '**Autor:**');
  const line = section.split('\n').find((l) => l.startsWith(label)) ?? '';
  if (!line) p.push(`no «${label}» line in the citation section`);
  for (const a of authors) if (!line.includes(`${a.given} ${a.family}`) || (a.affiliation !== '' && !line.includes(a.affiliation))) p.push(`author «${a.given} ${a.family}» (${a.affiliation}) is not on the ${label} line`);
  return p;
}

/** F-5 · phrases corrected in E2 that must not come back */
export const STALE: Record<Lang, string[]> = {
  en: ['is still pending', 'fictitious flights and numbering', 'check-in numbering, airlines and flights are fictitious', 'Their form, manufacturer, sensors and dimensions are not published', 'without a server', 'separates three things', 'recomputes them', 'GitHub shows it', 'UCJC · Ingeniería en Robótica e IA.\n', 'at least every 100 ms', 'Experimental results'],
  es: ['sigue pendiente', 'vuelos y numeración ficticios', 'La numeración de los mostradores, las compañías y los vuelos son ficticios', 'Su forma, su fabricante, sus sensores y sus dimensiones no están publicados', 'sin servidor', 'separa tres cosas', 'los recalcula', 'GitHub lo muestra', 'UCJC · Ingeniería en Robótica e IA.\n', 'como mínimo cada 100 ms', 'Resultados experimentales'],
};
export const staleClaims = (readme: string, lang: Lang) => STALE[lang].filter((s) => readme.includes(s));

/** F-5 (E3, C-5) · the maximum draw-call figure is a reading of the last frame of each run, never a peak over the run */
export const DRAW_CALL_QUALIFIER: Record<Lang, string> = { en: 'in the last frame of each run', es: 'en el último fotograma de cada ensayo' };
const ALLOWED_NEGATION: Record<Lang, RegExp> = { en: /not the peak over the two minutes/gi, es: /no el pico de los dos minutos/gi };
const WRONG_READING: Record<Lang, RegExp> = {
  en: /\b(?:peak|peaked|peaks|maximum|max|highest|most)\b[^.;]*?\b(?:two minutes|2 minutes|two-minute|2-minute|whole|entire|throughout|all (?:the )?frames|every frame|any frame)\b/i,
  es: /(?:pico|máximo|máxima|mayor|más alto)[^.;]*?(?:dos minutos|2 minutos|todo el ensayo|todos los ensayos|todos los fotogramas|cada fotograma|cualquier fotograma|durante todo)/i,
};
const CALLS: Record<Lang, (n: number) => RegExp> = { en: (n) => new RegExp(`\\b${n} (?:draw )?calls?\\b`, 'gi'), es: (n) => new RegExp(`\\b${n} llamadas(?: de dibujo)?`, 'gi') };
export function drawCallProblems(readme: string, lang: Lang, callsMax: number): string[] {
  const t = readme.replace(/```[\s\S]*?```/g, ''), p: string[] = [], q = ` ${DRAW_CALL_QUALIFIER[lang]}`;
  for (const m of t.matchAll(CALLS[lang](callsMax))) {
    const at = m.index! + m[0].length;
    if (t.slice(at, at + q.length) !== q) p.push(`«${m[0]}» without «${DRAW_CALL_QUALIFIER[lang]}»: «${t.slice(m.index!, m.index! + 100).replace(/\n/g, ' ')}»`);
  }
  // every sentence that mentions the figure, whatever else it says, must not read it as a peak over the run
  for (const s of t.split(/(?<=[.;!?])\s+|\n+/)) {
    if (!new RegExp(`(?<![\\d.,])${callsMax}(?![\\d.,]\\d)`).test(s)) continue;
    const w = WRONG_READING[lang].exec(s.replace(ALLOWED_NEGATION[lang], ''));
    if (w) p.push(`reads ${callsMax} as a peak over the run («${w[0]}»): «${s.trim().slice(0, 160)}»`);
  }
  return p;
}
