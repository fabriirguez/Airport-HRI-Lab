// D.5 · Reference check of the repository's Markdown (tracked and new files, never node_modules): every relative link must
// point to an existing file, every #anchor to a heading of the target (GitHub slug of the rendered heading), and every
// #Lnn to an existing line that, when the link text is a code identifier, contains it (lib/markdown.ts).
// E (D-035): docs/history/ is excluded: it holds verbatim archival copies of the Spanish originals, whose relative links
// resolve from their original location, not from the archive (docs/history/es/README.md says so).
// Writes docs/technical/validation/references.json. Exit 1 on any broken reference.
// Usage: node --no-warnings tools/docs/validation/references.ts
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { abs, REPO } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';
import { checkMarkdownLinks } from '../lib/markdown.ts';

const OUT = 'docs/technical/validation/references.json';
const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '*.md'], { cwd: REPO, encoding: 'utf8' }).split('\n').filter((f) => f && !f.includes('node_modules') && !f.startsWith('tools/docs/.cache/') && !f.startsWith('docs/history/')).sort();
const rows = files.map((f) => ({ file: f, ...checkMarkdownLinks(f) }));
const broken = rows.flatMap((r) => r.problems.map((p) => ({ file: r.file, ...p })));
writeFileSync(abs(OUT), JSON.stringify({ note: 'Relative links, anchors and #Lnn references of every Markdown file of the repository (tracked and new), except the archival copies in docs/history/.', files: files.length, links: rows.reduce((s, r) => s + r.links, 0), broken }, null, 2) + '\n');
record(OUT, { format: 'json', reproducibility: 'geometric', command: 'node --no-warnings tools/docs/validation/references.ts', sources: ['tools/docs/validation/references.ts', 'tools/docs/lib/markdown.ts'] });
for (const b of broken) console.log('BROKEN', `${b.file}:${b.line}`, b.link, '·', b.problem);
console.log(`${files.length} files · ${rows.reduce((s, r) => s + r.links, 0)} links · ${broken.length} broken`);
if (broken.length) process.exit(1);
