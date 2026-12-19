// Converts exported session files (session@0.3 or the older session@0.2 and 0.1) into the three CSV tables of block 6.
// Fields an old file does not carry are written as `unknown`. Usage:
//   node --no-warnings tools/export/session-to-csv.ts <session.json> [<session.json> …] [--out <dir>]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { sessionCsvFiles } from '../../src/sim/export/csv.ts';
import type { ExportedSession } from '../../src/sim/mission/mission.ts';
const args = process.argv.slice(2), outIdx = args.indexOf('--out');
const outDir = outIdx >= 0 ? args[outIdx + 1] ?? null : null;
const files = args.filter((_a, i) => outIdx < 0 || (i !== outIdx && i !== outIdx + 1));
if (files.length === 0) { console.error('usage: session-to-csv.ts <session.json> [...] [--out <dir>]'); process.exit(2); }
for (const f of files) {
  const s = JSON.parse(readFileSync(f, 'utf8')) as ExportedSession;
  if (!String(s.schema ?? '').startsWith('airport-hri-lab/session@')) { console.error(`${f}: not an Airport HRI Lab session (schema ${s.schema})`); process.exitCode = 1; continue; }
  const dir = outDir ?? dirname(f); mkdirSync(dir, { recursive: true });
  for (const { name, csv } of sessionCsvFiles(s)) { writeFileSync(join(dir, name), csv); console.log('written', join(dir, name)); }
}
