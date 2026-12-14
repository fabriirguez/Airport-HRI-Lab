// E (D-035) · Three JSON outputs of the browser generators carry Spanish descriptive fields: the T4 scene inventories
// (axes, note; tools/docs/t4/browser.ts) and the robot texture index (note; tools/docs/robot/browser.ts). Those generators
// also rewrite GLBs, renders and the staging of the private release, and they open a visible Chrome window, so they are
// not re-run for the language change. This tool rewrites ONLY the descriptive fields, with the exact English text of the
// current generator, and checks that:
//   - the text it writes appears verbatim in the generator source;
//   - the file, re-serialized as the generator serializes it (JSON.stringify(…, null, 2) + '\n'), is byte-identical
//     before the change, so the output is the one the generator would write;
//   - every other field is unchanged.
// E2 (Codex review of E, C-4): «unchanged» is now checked against the file AS COMMITTED AT b98294b (git show), not
// against an object copied from the current file, which made the comparison true by construction. A file whose other
// fields differ from b98294b is rejected, whatever its current content. Negative cases:
// tools/docs/validation/tests/readme-evidence.regression.ts.
// E3 (Codex review of E2): the rewrite is one function, retextFile(), which the regression runs on scratch copies with
// altered data, so that it exercises the real guard before the write (and a copy of this tool without the guard).
// Idempotent. Usage: node --no-warnings tools/docs/i18n/retext-json.ts
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { abs, REPO } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';

export const REF = 'b98294b';
const T4 = 'tools/docs/t4/browser.ts', ROBOT = 'tools/docs/robot/browser.ts';
export const TARGETS: Array<{ path: string; generator: string; reproducibility: 'geometric' | 'visual'; fields: Record<string, string> }> = [
  ...(['ab', 'facturacion'] as const).map((sc) => ({
    path: `docs/technical/t4/data/scene-${sc}.inventory.json`, generator: T4, reproducibility: 'geometric' as const,
    fields: { axes: 'three.js: x = plan x (east), y = height, z = plan y (south); meters', note: 'Meshes of <Terminal> as the passenger view mounts them (without StaticBatch, which only groups draw calls, D-026).' },
  })),
  { path: 'docs/technical/robot/textures/index.json', generator: ROBOT, reproducibility: 'visual', fields: { note: 'Canvas texture applied to each part in each state variant (files deduplicated by content). Resolutions: screens 512×352, label 512×104, pennant 192×256 px.' } },
];

/** the fields other than the rewritten descriptive ones */
export const rest = (o: Record<string, unknown>, fields: Record<string, string>) => Object.fromEntries(Object.entries(o).filter(([k]) => !(k in fields)));
/** C-4 · the JSON of a target as committed at REF */
export const atBase = (path: string) => JSON.parse(execFileSync('git', ['show', `${REF}:${path}`], { cwd: REPO, encoding: 'utf8', maxBuffer: 1 << 26 })) as Record<string, unknown>;
/** C-4 · true when every field other than the descriptive ones equals the file at REF */
export const otherFieldsEqualBase = (base: Record<string, unknown>, next: Record<string, unknown>, fields: Record<string, string>) => isDeepStrictEqual(rest(base, fields), rest(next, fields));

export type Target = (typeof TARGETS)[number];
/** Rewrites the descriptive fields of one target in place and returns whether the file changed. Everything is checked
 *  BEFORE the write: the English texts are those of the generator, the file is serialized as the generator serializes
 *  it, and every other field equals the file at REF (C-4); on any failure it throws and the file is left untouched.
 *  `root` is the folder that holds the file (the repository by default; the regression passes a scratch copy). */
export function retextFile(t: Target, root: string = REPO): { path: string; changed: boolean } {
  const gen = readFileSync(abs(t.generator), 'utf8');
  for (const v of Object.values(t.fields)) if (!gen.includes(`'${v}'`)) throw new Error(`${t.generator} does not contain «${v}»`);
  const file = join(root, t.path), raw = readFileSync(file, 'utf8'), obj = JSON.parse(raw) as Record<string, unknown>;
  if (JSON.stringify(obj, null, 2) + '\n' !== raw) throw new Error(`${t.path}: not serialized as the generator does`);
  const next = Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, k in t.fields ? t.fields[k] : v]));
  if (!otherFieldsEqualBase(atBase(t.path), next, t.fields)) throw new Error(`${t.path}: a field other than ${Object.keys(t.fields).join(', ')} differs from ${REF}`);
  const out = JSON.stringify(next, null, 2) + '\n';
  if (out !== raw) writeFileSync(file, out);
  return { path: t.path, changed: out !== raw };
}

if (process.argv[1]?.endsWith('retext-json.ts')) {
  let changed = 0;
  for (const t of TARGETS) {
    const r = retextFile(t); if (r.changed) changed++;
    record(t.path, {
      format: 'json', reproducibility: t.reproducibility, command: 'node --no-warnings tools/docs/i18n/retext-json.ts',
      sources: [{ path: t.path, ref: REF }, t.generator, 'tools/docs/i18n/retext-json.ts'],
      limitations: [`Descriptive fields (${Object.keys(t.fields).join(', ')}) rewritten in English with the text of the current ${t.generator}; every other field is the one that generator wrote at ${REF} (compared with git show ${REF}:${t.path}).`],
    });
    console.log(`${t.path} · ${r.changed ? 'rewritten' : 'already English'} · ${Object.keys(t.fields).join(', ')}`);
  }
  console.log(`${changed} files rewritten`);
}
