// F.3.2 · The functional items requested for F.3, each with the end-to-end tests that exercised it IN A REAL RUN: it reads
// the JSON report that Playwright wrote (test-results/e2e-report.json of the clean clone of 7976663), not the list of
// test names, and gives per item the tests, their final status and duration. The suite runs on the production build served
// by `vite preview` (playwright.config.ts of 7976663), so every test is also a check of the production server.
// Usage: node --no-warnings tools/docs/validation/f3-e2e-map.ts <e2e-report.json> <out.json>
import { readFileSync, writeFileSync } from 'node:fs';

type Test = { status: string; results: Array<{ status: string; duration: number; retry: number }> };
type Spec = { title: string; file: string; line: number; ok: boolean; tests: Test[] };
type Suite = { title: string; file?: string; specs?: Spec[]; suites?: Suite[] };
const [, , REPORT, OUT] = process.argv;
if (!REPORT || !OUT) throw new Error('usage: f3-e2e-map.ts <e2e-report.json> <out.json>');
const report = JSON.parse(readFileSync(REPORT, 'utf8')) as { config: { version?: string; webServer?: { command: string } }; suites: Suite[]; stats: Record<string, unknown> };
const specs: Spec[] = [];
const walk = (s: Suite) => { for (const sp of s.specs ?? []) specs.push(sp); for (const c of s.suites ?? []) walk(c); };
report.suites.forEach(walk);
const row = (sp: Spec) => { const t = sp.tests[0]!, last = t.results.at(-1); return { spec: `${sp.file.split('/').pop()}:${sp.line}`, title: sp.title, status: t.status, result: last?.status ?? 'none', seconds: last ? +(last.duration / 1000).toFixed(1) : null, retries: t.results.length - 1 }; };
const ITEMS: Array<{ item: string; match: (sp: Spec) => boolean }> = [
  { item: 'Production server (every test: build + vite preview)', match: () => true },
  { item: 'Interface · passenger', match: (s) => /mission|robotScreen|robot-b|layout|reflow|keyboard|shortcuts/.test(s.file) },
  { item: 'Interface · researcher', match: (s) => /researcher-m7/.test(s.file) || /researcher/i.test(s.title) },
  { item: 'Interface · operator (C09)', match: (s) => /wizard/.test(s.file) && /operator/i.test(s.title) },
  { item: 'Interface · replay (C10)', match: (s) => /replay/.test(s.file) },
  { item: 'Interface · inspection (C01)', match: (s) => /inspect/.test(s.file) },
  { item: 'Navigation · A/B scenario', match: (s) => /mission/.test(s.file) || (/offline/.test(s.file) && /\(ab\)/.test(s.title)) },
  { item: 'Navigation · check-in scenario', match: (s) => /checkin/.test(s.file) || (/offline/.test(s.file) && /facturacion/.test(s.title)) || (/following/.test(s.file) && /check-in/.test(s.title)) },
  { item: 'Adaptive following of the passenger', match: (s) => /following/.test(s.file) },
  { item: 'Export of JSON sessions', match: (s) => /JSON|exports?\b|downloaded/i.test(s.title) },
  { item: 'Wizard of Oz (C09)', match: (s) => /wizard/.test(s.file) },
  { item: 'Replay of sessions (C10)', match: (s) => /replay/.test(s.file) },
];
const items = ITEMS.map((it) => { const r = specs.filter(it.match).map(row); return { item: it.item, tests: r.length, passed: r.filter((x) => x.status === 'expected').length, notPassed: r.filter((x) => x.status !== 'expected').map((x) => `${x.spec} ${x.status}`), rows: r }; });
const all = specs.map(row);
writeFileSync(OUT, JSON.stringify({ note: 'F.3.2: end-to-end results of a real run of the frozen suite (Playwright JSON report of the clean clone of 7976663), grouped by the items requested for F.3. status «expected» = the test passed as written.', report: REPORT.split('/').pop(), playwright: report.config.version ?? null, webServer: report.config.webServer?.command ?? null, stats: report.stats, total: all.length, passed: all.filter((x) => x.status === 'expected').length, flaky: all.filter((x) => x.status === 'flaky').map((x) => x.spec), failed: all.filter((x) => x.status === 'unexpected').map((x) => x.spec), items: items.map(({ rows, ...rest }) => rest), tests: all }, null, 2) + '\n');
for (const i of items) console.log(`${i.notPassed.length ? 'FAIL' : 'OK  '} ${i.item.padEnd(52)} ${i.passed}/${i.tests}${i.notPassed.length ? ` · ${i.notPassed.join(', ')}` : ''}`);
console.log(`${all.filter((x) => x.status === 'expected').length}/${all.length} passed`);
