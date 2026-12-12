// Markdown reference checks shared by the documentation tools (D.3 coverage, D.2/D.5 architecture and references).
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { abs, rel } from './env.ts';

/** GitHub heading slug: lower case, punctuation removed (letters, digits, spaces, `_` and `-` kept), spaces → `-`. */
export const slug = (h: string): string => h.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
/** GitHub slugs the RENDERED heading: a link `[text](url)` contributes only its text. */
export function headingSlugs(file: string): string[] {
  let fence = false;
  return readFileSync(abs(file), 'utf8').split('\n').filter((x) => { if (/^```/.test(x)) fence = !fence; return !fence && /^#{1,6}\s/.test(x); })
    .map((x) => slug(x.replace(/^#{1,6}\s/, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')));
}
/** `file.md#anchor` (repo-relative): the anchor must be a heading of that Markdown file. */
export function anchorExists(link: string): boolean {
  const [file, anchor] = link.split('#') as [string, string | undefined];
  if (!anchor) return existsSync(abs(file));
  if (!file.endsWith('.md') || !existsSync(abs(file))) return false;
  return headingSlugs(file).includes(decodeURIComponent(anchor));
}

export interface LinkProblem { line: number; link: string; problem: string }
/**
 * Every relative link of a Markdown file: the target must exist; `#anchor` on a .md must be one of its headings; `#Lnn`
 * (or `#Lnn-Lmm`) on a source file must be within the file and, when the link text is a code span naming an identifier
 * (`name`, `name()`, `Class.name`), that identifier must appear on the line (or the first line of the range).
 */
export function checkMarkdownLinks(mdFile: string): { links: number; problems: LinkProblem[] } {
  const text = readFileSync(abs(mdFile), 'utf8'), problems: LinkProblem[] = [];
  let links = 0, fence = false;
  text.split('\n').forEach((line, i) => {
    if (/^```/.test(line)) fence = !fence;
    if (fence) return;
    for (const m of line.matchAll(/\[([^\]]*)\]\(([^)\s]+)\)/g)) {
      const label = m[1]!, href = m[2]!;
      if (/^(https?:|mailto:)/.test(href)) continue;
      links++;
      const [pathPart, frag] = href.split('#') as [string, string | undefined];
      const target = pathPart === '' ? rel(mdFile) : rel(normalize(join(dirname(mdFile), decodeURIComponent(pathPart))));
      if (!existsSync(abs(target))) { problems.push({ line: i + 1, link: href, problem: `no existe ${target}` }); continue; }
      if (!frag) continue;
      const L = /^L(\d+)(?:-L(\d+))?$/.exec(frag);
      if (L) {
        if (statSync(abs(target)).isDirectory()) { problems.push({ line: i + 1, link: href, problem: 'ancla de línea sobre una carpeta' }); continue; }
        const lines = readFileSync(abs(target), 'utf8').split('\n'), a = Number(L[1]), b = L[2] ? Number(L[2]) : a;
        if (a < 1 || b > lines.length || b < a) { problems.push({ line: i + 1, link: href, problem: `líneas fuera del archivo (${lines.length})` }); continue; }
        const code = /^`([A-Za-z_$][\w$.]*)(?:\(\))?`$/.exec(label.trim());
        if (code) { const id = code[1]!.split('.').at(-1)!; if (!new RegExp(`\\b${id.replace(/\$/g, '\\$')}\\b`).test(lines[a - 1]!)) problems.push({ line: i + 1, link: href, problem: `«${id}» no aparece en la línea ${a} de ${target}` }); }
        continue;
      }
      if (!target.endsWith('.md')) { problems.push({ line: i + 1, link: href, problem: 'ancla sobre un archivo que no es Markdown' }); continue; }
      if (!headingSlugs(target).includes(decodeURIComponent(frag))) problems.push({ line: i + 1, link: href, problem: `no hay un encabezado «${frag}» en ${target}` });
    }
  });
  return { links, problems };
}
