// F.3 · Brings into docs/technical/validation/f3/ the evidence of the runs made OUTSIDE the main tree (clean clones of
// 7976663 in the scratch area): unit and end-to-end reports, the functional rehearsal and its backup session, the
// performance rehearsal, and the comparison of the clean build with the delivery build. Each file is copied as it was
// written by the run (raw reports kept) and recorded in the manifest with the command that produced it; the sources are
// the producing tool and, for the frozen code, its paths at 7976663. Screenshots and logs stay in the evidence package.
// Usage: node --no-warnings tools/docs/validation/f3-collect.ts <evidence folder>
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { userInfo } from 'node:os';
import { LOCAL_PATH } from '../lib/png.ts';
import { abs } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';

const EV = process.argv[2];
if (!EV) throw new Error('usage: f3-collect.ts <evidence folder>');
const DIR = 'docs/technical/validation/f3', FROZEN = '7976663';
mkdirSync(abs(DIR), { recursive: true });
const frozen = (p: string) => ({ path: p, ref: FROZEN });
const env = 'clean clone of 7976663 (git clone + checkout --detach, npm ci), Node 23.7.0, Chrome 158.0.8127.108, MacBook Air M2';
/** sanitize: the absolute paths of the scratch area (they hold the local user name) are replaced by «<scratch>»; the original
 *  file, byte for byte, stays in the evidence package and its SHA-256 is recorded in the limitation */
type Item = { from: string; to: string; command: string; sources: Array<string | { path: string; ref: string }>; limitations?: string[]; sanitize?: true };
const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex');
const ITEMS: Item[] = [
  { from: 'functional/03-unit-vitest.json', to: 'unit-vitest.json', command: 'npm test -- --reporter=default --reporter=json --reporter=junit (clean clone of 7976663)', sources: [frozen('vitest.config.ts'), frozen('package-lock.json')], limitations: [env], sanitize: true },
  { from: 'functional/03-unit-vitest.junit.xml', to: 'unit-vitest.junit.xml', command: 'npm test -- --reporter=default --reporter=json --reporter=junit (clean clone of 7976663)', sources: [frozen('vitest.config.ts'), frozen('package-lock.json')], limitations: [env] },
  { from: 'functional/11-e2e-third-report.json', to: 'e2e-report.json', command: 'npm run e2e (clean clone of 7976663, third full run, machine at rest; Playwright JSON reporter of playwright.config.ts)', sources: [frozen('playwright.config.ts'), frozen('package-lock.json')], limitations: [env, 'Third full run (122/122). The first two runs (120/122 each, timing failures under load) and their analysis are in the evidence package.'], sanitize: true },
  { from: 'functional/e2e-by-item.json', to: 'e2e-by-item.json', command: 'node --no-warnings tools/docs/validation/f3-e2e-map.ts <e2e-report.json> <out>', sources: ['tools/docs/validation/f3-e2e-map.ts'] },
  { from: 'functional/E2E_FAILURES_ANALYSIS.md', to: 'e2e-failures-analysis.md', command: 'written in F.3 from the logs and traces of the three runs (07-, 08-, 09-, 10-, 11-e2e-*)', sources: [frozen('tests/e2e/mission.spec.ts'), frozen('tests/e2e/researcher-m7.spec.ts')] },
  { from: 'rehearsal/rehearsal.json', to: 'rehearsal.json', command: 'node --no-warnings tools/docs/validation/f3-rehearsal.ts --clone <clean clone of 7976663> --out <dir> (vite preview of its build)', sources: [{ path: 'tools/docs/validation/f3-rehearsal.ts', ref: '066f939' }], limitations: [env, 'Headed Chrome on the real GPU; screenshots in the evidence package.'] },
  { from: 'rehearsal/defense-backup-session-ab.json', to: 'defense-backup-session-ab.json', command: 'node --no-warnings tools/docs/validation/f3-rehearsal.ts --clone <clean clone of 7976663> --out <dir> (export of the researcher view)', sources: [{ path: 'tools/docs/validation/f3-rehearsal.ts', ref: '066f939' }], limitations: ['Recorded by an automated run (meta.automatedTest = true), not by a participant.'] },
  // F.3.1: the functional rehearsal run again with the hardened checks, the URLs of the guide and adaptive following by behavior
  { from: 'rehearsal-f3.1/rehearsal.json', to: 'rehearsal-f3.1.json', command: 'node --no-warnings tools/docs/validation/f3-rehearsal.ts --clone <clean clone of 7976663> --out <dir> (F.3.1, vite preview of its build)', sources: ['tools/docs/validation/f3-rehearsal.ts', 'tools/docs/validation/f3-checks.ts'], limitations: [env, 'F.3.1 run (2026-12-14), on battery; the first run (rehearsal.json) is kept.'] },
  { from: 'rehearsal-f3.1/defense-backup-session-ab.json', to: 'rehearsal-f3.1-session-ab.json', command: 'node --no-warnings tools/docs/validation/f3-rehearsal.ts --clone <clean clone of 7976663> --out <dir> (F.3.1, export of the researcher view)', sources: ['tools/docs/validation/f3-rehearsal.ts', 'tools/docs/validation/f3-checks.ts'], limitations: ['Recorded by an automated run (meta.automatedTest = true), not by a participant. The backup session of the defense stays defense-backup-session-ab.json.'] },
  { from: 'reproducibility-8685d1c.json', to: 'reproducibility-8685d1c.json', command: 'git show 8685d1c:docs/technical/validation/reproducibility.json (the first full reproducibility check, kept as it was committed)', sources: [{ path: 'docs/technical/validation/reproducibility.json', ref: '8685d1c' }], limitations: ['Classified with the rules of 8685d1c, corrected in F.3.1 (F3R-11…F3R-14); the current check is ../reproducibility.json.'] },
  { from: 'perf/defense-rehearsal-m2-f3-ab.json', to: 'defense-rehearsal-m2-f3-ab.json', command: 'BENCH_OUT=<file> node --no-warnings tools/bench/defense-rehearsal.ts http://127.0.0.1:4173 2 (clean clone of 7976663)', sources: [frozen('tools/bench/defense-rehearsal.ts')], limitations: [env, 'Measured on battery, Low Power Mode off (Fabricio\'s decision, 2026-12-14); the rehearsal of 2026-12-11 was on mains power. Machine state recorded in the evidence package (00-conditions-before.txt).'] },
  { from: 'perf/defense-rehearsal-m2-f3-checkin.json', to: 'defense-rehearsal-m2-f3-checkin.json', command: "BENCH_SCENARIO=facturacion BENCH_CHOICE='ZM 2041 · Londres' BENCH_ZONE_ID=ZM2041 BENCH_OUT=<file> node --no-warnings tools/bench/defense-rehearsal.ts http://127.0.0.1:4173 2 (clean clone of 7976663)", sources: [frozen('tools/bench/defense-rehearsal.ts')], limitations: [env, 'Measured on battery, Low Power Mode off (Fabricio\'s decision, 2026-12-14); the rehearsal of 2026-12-11 was on mains power. Machine state recorded in the evidence package (00-conditions-before.txt).'] },
];
for (const it of ITEMS) {
  const src = join(EV, it.from), dst = `${DIR}/${it.to}`;
  if (!existsSync(src)) { console.log(`MISSING ${it.from}`); process.exitCode = 1; continue; }
  const limitations = [...(it.limitations ?? [])];
  if (it.sanitize) {
    const raw = readFileSync(src), scratch = join(EV, '..'), text = raw.toString('utf8').split(scratch).join('<scratch>').split(scratch.replace(/^\/private/, '')).join('<scratch>');
    if (LOCAL_PATH.test(text) || text.includes(userInfo().username)) throw new Error(`${it.from}: a local path or the user name remains after sanitizing`);
    writeFileSync(abs(dst), text);
    limitations.push(`The absolute paths of the scratch area where the run took place are replaced by «<scratch>»; nothing else changes. The original file (SHA-256 ${sha(raw)}) is in the evidence package.`);
  } else copyFileSync(src, abs(dst));
  record(dst, { format: it.to.split('.').pop()!, reproducibility: 'documentary', command: it.command, sources: it.sources, ...(limitations.length ? { limitations } : {}) });
  console.log(`recorded ${dst}`);
}
// the clean build against the delivery build of 7976663
const del = join(process.env.HOME!, 'Desktop/Airport-HRI-Lab-entrega/ref-7976663/dist'), cln = join(EV, '..', 'f3-clean/dist');
const js = (d: string) => { const f = readFileSync(join(d, 'index.html'), 'utf8').match(/assets\/(index-[\w-]+\.js)/)![1]!; return { file: f, bytes: readFileSync(join(d, 'assets', f)) }; };
const a = js(del), b = js(cln), STAMP = /20\d\d-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z/g;
const stampsA = a.bytes.toString('latin1').match(STAMP) ?? [], stampsB = b.bytes.toString('latin1').match(STAMP) ?? [];
const same = a.bytes.toString('latin1').replace(STAMP, '<t>') === b.bytes.toString('latin1').replace(STAMP, '<t>');
const css = (d: string) => { const f = readFileSync(join(d, 'index.html'), 'utf8').match(/assets\/(index-[\w-]+\.css)/)![1]!; return sha(readFileSync(join(d, 'assets', f))); };
writeFileSync(abs(`${DIR}/build-vs-delivery.json`), JSON.stringify({
  note: 'The production build made in F.3 from a clean clone of 7976663 (npm ci, npm run build) against the delivery build of the same commit. The frozen vite.config.ts stamps the build time (builtAtUtc) into the bundle, so the bytes and the hashed file name differ; once the ISO timestamps are blanked the bundles are identical.',
  delivery: { js: a.file, sha256: sha(a.bytes), bytes: a.bytes.length, stamps: stampsA }, clean: { js: b.file, sha256: sha(b.bytes), bytes: b.bytes.length, stamps: stampsB },
  identicalExceptBuildTime: same, cssIdentical: css(del) === css(cln),
}, null, 2) + '\n');
record(`${DIR}/build-vs-delivery.json`, { format: 'json', reproducibility: 'documentary', command: 'node --no-warnings tools/docs/validation/f3-collect.ts <evidence folder>', sources: ['tools/docs/validation/f3-collect.ts', frozen('vite.config.ts')], limitations: ['The delivery build is outside Git (Desktop/Airport-HRI-Lab-entrega/ref-7976663/dist), as for the interface captures of phase D.'] });
console.log(`build vs delivery: identical except the build time ${same}`);
