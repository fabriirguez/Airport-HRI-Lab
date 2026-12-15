// Publication (2026-12-15): the JUnit report of the F.3 unit-test run, docs/technical/validation/f3/unit-vitest.junit.xml,
// carried the host name of the author's computer in its `hostname` attributes. This replaces that value by «redacted-host»
// and re-records the file in the manifest with the SHA-256 of the original, which is kept, unchanged, in the evidence
// package of F.3 outside the repository (~/Desktop/Airport-HRI-Audit-F-Final/08_pruebas_unitarias_E2E.zip). Nothing else
// in the file changes: the test names, counts, times and results are those of the original run. Idempotent.
// Usage: node --no-warnings tools/docs/validation/anonymize-host.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { abs, sha256, sha256File } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';

const FILE = 'docs/technical/validation/f3/unit-vitest.junit.xml';
const ORIGINAL_SHA256 = '92dc47a74e28886dd7cf16a326b16c32d5418e7a3de333919e3aa4db1bcc4611';
const HOST = /hostname="[A-Za-z0-9.-]+\.local"/g;
const text = readFileSync(abs(FILE), 'utf8');
const before = sha256(text);
const hosts = [...new Set(text.match(HOST) ?? [])];
if (before === ORIGINAL_SHA256 && hosts.length !== 1) throw new Error(`${FILE}: expected one host name in the original, found ${hosts.length}`);
const out = text.replace(HOST, 'hostname="redacted-host"');
const replaced = (text.match(HOST) ?? []).length;
if (before !== ORIGINAL_SHA256 && replaced > 0) throw new Error(`${FILE}: not the original file (sha256 ${before}) and still carrying a host name`);
writeFileSync(abs(FILE), out);
record(FILE, { format: 'xml', reproducibility: 'documentary', command: 'npm test -- --reporter=default --reporter=json --reporter=junit (clean clone of 7976663); then node --no-warnings tools/docs/validation/anonymize-host.ts',
  sources: ['tools/docs/validation/anonymize-host.ts'],
  params: { originalSha256: ORIGINAL_SHA256, replaced: 'the value of every hostname attribute (22) by «redacted-host»', originalKeptIn: 'F.3 evidence package, 08_pruebas_unitarias_E2E.zip, outside the repository' },
  limitations: ['The host name of the machine that ran the tests is removed for publication; the rest of the report is byte-identical to the original run.'] });
console.log(`${FILE}: ${replaced} host names replaced · sha256 ${before.slice(0, 16)} → ${sha256File(FILE).slice(0, 16)}`);
