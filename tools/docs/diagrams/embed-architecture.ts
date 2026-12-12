// D.2 · Copies every docs/technical/diagrams/architecture/ARQ-*.mmd into docs/ARCHITECTURE.md, in the ```mermaid block that
// follows its `<!-- ARQ-xx -->` marker, so GitHub draws the same source that the SVG and the verifier use.
// Usage: node --no-warnings tools/docs/diagrams/embed-architecture.ts
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { abs } from '../lib/env.ts';

const DIR = 'docs/technical/diagrams/architecture', DOC = 'docs/ARCHITECTURE.md';
const defs = Object.fromEntries(readdirSync(abs(DIR)).filter((f) => /^ARQ-\d\d-.*\.mmd$/.test(f)).map((f) => [f.slice(0, 6), readFileSync(abs(join(DIR, f)), 'utf8')]));
let n = 0;
const out = readFileSync(abs(DOC), 'utf8').replace(/<!-- (ARQ-\d\d) -->\n```mermaid\n[\s\S]*?```/g, (_all, k: string) => {
  if (!defs[k]) throw new Error(`${k}: no existe su .mmd`);
  n++; return `<!-- ${k} -->\n\`\`\`mermaid\n${defs[k]}\`\`\``;
});
writeFileSync(abs(DOC), out);
console.log(`${n} diagramas incrustados en ${DOC}`);
