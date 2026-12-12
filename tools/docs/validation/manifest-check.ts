// Verifies the generation manifest against the files on disk: (1) every OUTPUT's SHA-256 equals the recorded one;
// (2) every INPUT recorded with a SHA-256 still has that hash (inputs recorded by git ref, e.g. 8a91a40, are checked with
// `git rev-parse` instead). Exit 1 on any mismatch. Usage: node --no-warnings tools/docs/validation/manifest-check.ts
import { existsSync } from 'node:fs';
import { abs, git, sha256File } from '../lib/env.ts';
import { entries } from '../lib/manifest.ts';

const problems: string[] = []; let outputs = 0, inputs = 0, refs = 0;
for (const e of entries()) {
  outputs++;
  if (!existsSync(abs(e.path))) problems.push(`SALIDA ausente: ${e.path}`);
  else if (sha256File(e.path) !== e.sha256) problems.push(`SALIDA distinta: ${e.path}`);
  for (const s of e.sources) {
    if (s.ref) { refs++; try { git('cat-file', '-e', `${s.ref}:${s.path}`); } catch { problems.push(`ENTRADA (ref) inexistente: ${s.ref}:${s.path} ← ${e.path}`); } continue; }
    if (!s.sha256) continue;
    inputs++;
    if (!existsSync(abs(s.path))) problems.push(`ENTRADA ausente: ${s.path} ← ${e.path}`);
    else if (sha256File(s.path) !== s.sha256) problems.push(`ENTRADA distinta: ${s.path} ← ${e.path}`);
  }
}
for (const p of problems) console.log(p);
console.log(`${outputs} salidas · ${inputs} entradas con hash · ${refs} entradas por ref git · ${problems.length} discrepancias`);
if (problems.length) process.exitCode = 1;
