// B6 · Reproducibility check of the 'geometric' resources: records their SHA-256, regenerates them with the documented
// commands and requires byte-identical outputs. 'visual' resources (PDF, PNG, renders, textured GLB) are not compared
// byte-wise (fonts/GPU/Cycles); they are validated by tolerance in robot-compare.ts.
// Usage: node --no-warnings tools/docs/validation/determinism.ts
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { abs, REPO, sha256File } from '../lib/env.ts';
import { entries, record } from '../lib/manifest.ts';

const before = entries().filter((e) => e.reproducibility === 'geometric' && !e.path.endsWith('manifest.json'));
const snap = Object.fromEntries(before.map((e) => [e.path, sha256File(e.path)]));
const COMMANDS = [
  ['tools/docs/audit/verify-audit.ts'], ['tools/docs/robot/extract.ts'], ['tools/docs/robot/export-glb.ts'], ['tools/docs/robot/dxf.ts'],
  ['tools/docs/robot/docs-md.ts'], ['tools/docs/robot/sheets.ts', 'ROB-001', 'ROB-002', 'ROB-003', 'ROB-005', 'ROB-008', 'ROB-009', 'ROB-010'], ['tools/docs/sheet/template.ts'], ['tools/docs/traceability/build-coverage.ts'],
];
for (const c of COMMANDS) execFileSync('node', ['--no-warnings', ...c], { cwd: REPO, stdio: 'ignore' });
const rows = before.map((e) => ({ path: e.path, before: snap[e.path]!.slice(0, 16), after: sha256File(e.path).slice(0, 16) })).map((r) => ({ ...r, identical: r.before === r.after }));
const OUT = 'docs/technical/validation/determinism.json';
writeFileSync(abs(OUT), JSON.stringify({ note: 'Recursos de clase geometric regenerados con los comandos documentados; se exige SHA-256 idéntico.', commands: COMMANDS.map((c) => `node --no-warnings ${c.join(' ')}`), checked: rows.length, identical: rows.filter((r) => r.identical).length, rows }, null, 2) + '\n');
record(OUT, { format: 'json', reproducibility: 'documentary', command: 'node --no-warnings tools/docs/validation/determinism.ts', sources: ['tools/docs/validation/determinism.ts'] });
for (const r of rows.filter((x) => !x.identical)) console.log('DIFF', r.path);
console.log(`${rows.filter((r) => r.identical).length}/${rows.length} recursos geométricos idénticos tras regenerar`);
if (rows.some((r) => !r.identical)) process.exitCode = 1;
