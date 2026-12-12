// B6/B7 · Reproducibility check of the 'geometric' resources: records their SHA-256, regenerates them with the documented
// commands and requires byte-identical outputs. A resource only counts as checked if (a) its generator was executed and
// (b) the file was actually rewritten during this run (mtime); the others are reported as NOT REGENERATED, never as
// identical. 'visual' resources (PDF, PNG, renders, textured GLB) are validated by tolerance in robot-compare.ts.
// Usage: node --no-warnings tools/docs/validation/determinism.ts [--with-blender] [--with-browser]
import { execFileSync } from 'node:child_process';
import { statSync, writeFileSync } from 'node:fs';
import { abs, REPO, sha256File } from '../lib/env.ts';
import { entries, record } from '../lib/manifest.ts';

const withBlender = process.argv.includes('--with-blender'), withBrowser = process.argv.includes('--with-browser');
const COMMANDS: string[][] = [
  ['tools/docs/audit/verify-audit.ts'], ['tools/docs/robot/extract.ts'], ['tools/docs/robot/export-glb.ts'], ['tools/docs/robot/dxf.ts'],
  ['tools/docs/robot/docs-md.ts'], ['tools/docs/robot/sheets.ts', 'ROB-001', 'ROB-002', 'ROB-003', 'ROB-005', 'ROB-008', 'ROB-009', 'ROB-010'], ['tools/docs/sheet/template.ts'],
  // C · T4: the browser exports (visible Chrome with GPU) and Blender are optional steps, as for the robot
  ...(withBrowser ? [['tools/docs/t4/browser.ts']] : []), ['tools/docs/t4/data.ts'], ['tools/docs/t4/sheets.ts'], ['tools/docs/t4/docs-md.ts'],
  ...(withBlender ? [['tools/docs/robot/blender.ts', '--samples', '128'], ['tools/docs/t4/blender.ts', '--samples', '64']] : []),
  ['tools/docs/traceability/build-coverage.ts'],
  // D · architecture verification (runs the real mission with a fixed seed) and its negative regression
  ['tools/docs/diagrams/verify-architecture.ts'], ['tools/docs/validation/tests/architecture-diagrams.regression.ts'], ['tools/docs/validation/references.ts'],
];
const executedScripts = new Set(COMMANDS.map((c) => c[0]!));
const scriptOf = (command: string) => command.split(' ').find((t) => t.endsWith('.ts')) ?? '';
const geometric = entries().filter((e) => e.reproducibility === 'geometric' && !e.path.endsWith('manifest.json'));
const snap = Object.fromEntries(geometric.map((e) => [e.path, sha256File(e.path)]));
const t0 = Date.now();
for (const c of COMMANDS) execFileSync('node', ['--no-warnings', ...c], { cwd: REPO, stdio: 'ignore' });
const rows = geometric.map((e) => {
  const generatorRun = executedScripts.has(scriptOf(e.command)), rewritten = statSync(abs(e.path)).mtimeMs >= t0;
  const after = sha256File(e.path);
  return { path: e.path, generator: scriptOf(e.command), regenerated: generatorRun && rewritten, before: snap[e.path]!.slice(0, 16), after: after.slice(0, 16), identical: snap[e.path] === after };
});
const checked = rows.filter((r) => r.regenerated), notRegenerated = rows.filter((r) => !r.regenerated);
const OUT = 'docs/technical/validation/determinism.json';
writeFileSync(abs(OUT), JSON.stringify({
  note: 'Recursos de clase geometric regenerados con los comandos documentados; se exige SHA-256 idéntico. Solo cuentan los que se han reescrito en esta ejecución; los demás se listan como no regenerados.',
  withBlender, withBrowser, commands: COMMANDS.map((c) => `node --no-warnings ${c.join(' ')}`),
  regenerated: checked.length, identical: checked.filter((r) => r.identical).length, notRegenerated: notRegenerated.map((r) => ({ path: r.path, generator: r.generator })), rows,
}, null, 2) + '\n');
record(OUT, { format: 'json', reproducibility: 'documentary', command: `node --no-warnings tools/docs/validation/determinism.ts${withBlender ? ' --with-blender' : ''}${withBrowser ? ' --with-browser' : ''}`, sources: ['tools/docs/validation/determinism.ts'] });
for (const r of checked.filter((x) => !x.identical)) console.log('DISTINTO', r.path);
for (const r of notRegenerated) console.log('NO REGENERADO', r.path, `(${r.generator})`);
console.log(`${checked.filter((r) => r.identical).length}/${checked.length} recursos geométricos regenerados e idénticos · ${notRegenerated.length} no regenerados`);
if (checked.some((r) => !r.identical) || (withBlender && withBrowser && notRegenerated.length)) process.exitCode = 1;
