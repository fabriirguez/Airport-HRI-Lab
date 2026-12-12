// C8 · Regression of the scene ↔ Blender correspondence (Codex review of phase C): until C7 a group missing from the
// Blender import was skipped, and the unnamed groups (wait-zone rings, hanging signs) were never compared. Copies of
// blender_bboxes.json WITHOUT the roof and WITHOUT an unnamed group (A/B scenario) must make t4-compare.ts exit 1 and
// name the missing group; the published file must exit 0. The copies live in tools/docs/.cache (ignored).
// Usage: node --no-warnings tools/docs/validation/tests/t4-blender.regression.ts
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { abs, REPO } from '../../lib/env.ts';
import { record } from '../../lib/manifest.ts';

const SRC = 'docs/technical/validation/t4/blender_bboxes.json', DIR = 'tools/docs/.cache/regression', OUT = 'docs/technical/validation/t4/blender-regression.json';
mkdirSync(abs(DIR), { recursive: true });
const base = JSON.parse(readFileSync(abs(SRC), 'utf8')) as { groups: Record<string, Record<string, unknown>>; topObjects?: Record<string, Array<{ base: string }>> };
const unnamed = Object.keys(base.groups['ab']!).find((k) => k.startsWith('Node_'))!;
// D.1: t4-compare matches the Blender import through `topObjects` (one record per top-level object, raw and normalised
// name); `groups` is kept read-only. A group missing from the import is therefore removed from BOTH, as a real import would.
const variant = (name: string, drop: string) => { const c = JSON.parse(JSON.stringify(base)) as typeof base; delete c.groups['ab']![drop]; if (c.topObjects?.['ab']) c.topObjects['ab'] = c.topObjects['ab'].filter((o) => o.base !== drop); const p = `${DIR}/blender_bboxes.${name}.json`; writeFileSync(abs(p), JSON.stringify(c)); return p; };
const run = (bboxes: string, tag: string) => { const r = spawnSync('node', ['--no-warnings', 'tools/docs/validation/t4-compare.ts', '--blender-bboxes', bboxes, '--out', `${DIR}/t4-compare.${tag}.json`], { cwd: REPO, encoding: 'utf8' }); const line = r.stdout.split('\n').find((l) => l.startsWith('escena ↔ Blender ab')) ?? ''; return { exit: r.status, line }; };
const cases = [
  { name: 'sin cubierta', drop: 'roof', expectedExit: 1, ...run(variant('no-roof', 'roof'), 'no-roof') },
  { name: `sin un grupo sin nombre (${unnamed})`, drop: unnamed, expectedExit: 1, ...run(variant('no-unnamed', unnamed), 'no-unnamed') },
  { name: 'archivo publicado', drop: null, expectedExit: 0, ...run(SRC, 'published') },
];
const ok = cases.every((c) => c.exit === c.expectedExit && (c.drop === null || c.line.includes(`FALTAN: ${c.drop}`)));
writeFileSync(abs(OUT), JSON.stringify({ test: 't4-compare.ts debe fallar (código 1) y nombrar el grupo si falta en la importación de Blender cualquier grupo esperado, con o sin nombre; con el archivo publicado debe pasar (código 0)', cases, passed: ok }, null, 2) + '\n');
record(OUT, { format: 'json', reproducibility: 'visual', command: 'node --no-warnings tools/docs/validation/tests/t4-blender.regression.ts', sources: [SRC, 'tools/docs/validation/t4-compare.ts', 'tools/docs/validation/glb.ts', 'tools/docs/validation/tests/t4-blender.regression.ts'] });
for (const c of cases) console.log(`${c.name}: código ${c.exit} (esperado ${c.expectedExit}) · ${c.line}`);
console.log(ok ? 'REGRESIÓN OK' : 'REGRESIÓN FALLA');
if (!ok) process.exitCode = 1;
