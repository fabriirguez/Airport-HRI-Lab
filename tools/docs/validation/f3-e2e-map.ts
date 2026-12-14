// F.3.2 · The functional items requested for F.3, each with the end-to-end tests that exercised it IN A REAL RUN: it reads
// the JSON report that Playwright wrote (test-results/e2e-report.json of the clean clone of 7976663), not the list of
// test names, and gives per item the tests, their final status and duration.
// F.3.1 (Codex review of F.3, F3R-1): the assignment is EXPLICIT, test by test, after reading what each test checks (a
// keyword match counted collision and fixed-guiding tests as adaptive following, a pure helper as the passenger interface,
// and missed the adaptive keyboard tests and a JSON download). Every test of the report must match exactly one rule; a
// test without a rule, or with two, stops the tool. Every test runs on the production build served by `vite preview`
// (playwright.config.ts of 7976663), so every test is also a check of the production server.
// Usage: node --no-warnings tools/docs/validation/f3-e2e-map.ts <e2e-report.json> <out.json>
import { readFileSync, writeFileSync } from 'node:fs';

type Test = { status: string; results: Array<{ status: string; duration: number; retry: number }> };
type Spec = { title: string; file: string; line: number; ok: boolean; tests: Test[] };
type Suite = { title: string; file?: string; specs?: Spec[]; suites?: Suite[] };
export const ITEMS = {
  pas: 'Interface · passenger', res: 'Interface · researcher', ope: 'Interface · operator (C09)', rpi: 'Interface · replay (C10)', ins: 'Interface · inspection (C01)',
  ab: 'Navigation · A/B scenario', ck: 'Navigation · check-in scenario', fol: 'Adaptive following of the passenger', exp: 'Export of JSON sessions', woz: 'Wizard of Oz (C09)', rep: 'Replay of sessions (C10)',
} as const;
type Item = keyof typeof ITEMS;
/** spec file (without .spec.ts), line, optional title pattern for parametrized tests, the items the test really checks */
export const ASSIGN: Array<{ spec: string; line: number; title?: RegExp; items: Item[]; why: string }> = [
  { spec: 'checkin', line: 49, items: ['pas', 'ck'], why: 'boarding pass and board at the entrance of the check-in scenario' },
  { spec: 'checkin', line: 70, items: ['pas', 'ck'], why: 'robot confirms the flight and guides to the queue of block A' },
  { spec: 'checkin', line: 94, items: ['pas', 'ck'], why: 'guidance to the queue of block B' },
  { spec: 'checkin', line: 106, items: ['pas', 'ck'], why: 'a desk task guides to that desk' },
  { spec: 'checkin', line: 122, items: ['pas', 'ck'], why: 'wrong flight counted as an error, then guided' },
  { spec: 'checkin', line: 147, items: ['pas', 'ck'], why: 'the passenger follows to block A and succeeds' },
  { spec: 'checkin', line: 170, items: ['pas', 'res'], why: 'A/B: no check-in furniture in either view (scene content, no navigation)' },
  { spec: 'checkin', line: 189, items: ['pas', 'res', 'ck'], why: 'desk task: furniture in both views, minimap zone of desk 785' },
  { spec: 'checkin', line: 211, items: ['pas'], why: 'layout of the enlarged check-in panel' },
  { spec: 'checkin', line: 234, items: ['pas'], why: 'bounds of the 3D board' },
  { spec: 'concepts', line: 3, items: [], why: 'robot proposals view (?view=robot-concepts), not one of the requested items' },
  { spec: 'concepts', line: 16, items: ['pas', 'res'], why: 'robot B in the passenger and researcher views' },
  { spec: 'following', line: 40, items: ['pas', 'res', 'ab', 'fol'], why: 'adaptive following: wait, recovery, «Reanudar», shown to the researcher' },
  { spec: 'following', line: 92, items: ['pas', 'ab'], why: 'collisions on (fixed guiding): not adaptive following' },
  { spec: 'following', line: 107, items: ['pas', 'ab'], why: 'fixed guiding is the default, no wait: the control of adaptive following, not the feature' },
  { spec: 'following', line: 123, items: ['pas', 'ck', 'fol', 'exp'], why: 'check-in with adaptive following and collisions; conditions in the downloaded JSON' },
  { spec: 'keyboard', line: 27, items: ['pas', 'ab'], why: 'the whole A/B task by keyboard, fixed guiding' },
  { spec: 'keyboard', line: 79, items: ['pas', 'ab', 'fol'], why: 'A/B, adaptive following: wait and recovery by keyboard' },
  { spec: 'keyboard', line: 105, items: ['pas', 'ck', 'fol', 'exp'], why: 'check-in, adaptive following and collisions by keyboard; JSON exported' },
  { spec: 'keyboard', line: 165, items: ['pas'], why: 'focus trap of the task card' },
  { spec: 'layout', line: 27, items: ['pas'], why: 'layout of the passenger view at one size' },
  { spec: 'layout', line: 42, items: ['pas'], why: 'layout with the shortcuts off' },
  { spec: 'mission', line: 52, items: ['pas', 'ab'], why: 'the robot arrives alone, the attempt stays open' },
  { spec: 'mission', line: 72, items: ['pas', 'res', 'ab', 'exp'], why: 'full A/B route at ×1; JSON and CSV downloaded from the researcher view' },
  { spec: 'mission', line: 143, items: ['pas', 'res'], why: 'one passenger session per researcher, rebinding' },
  { spec: 'mission', line: 180, items: ['res', 'exp'], why: 'the researcher downloads the last session after the passenger window closes' },
  { spec: 'mission', line: 205, items: ['pas', 'exp'], why: 'hidden window catches up; both clocks exported' },
  { spec: 'mission', line: 236, items: ['pas'], why: 'observing the robot does not move the passenger' },
  { spec: 'mission', line: 252, items: ['res', 'ab'], why: 'researcher view of robot, passenger and the open attempt' },
  { spec: 'mission', line: 273, items: ['pas'], why: 'view from the AC-2 bridge' },
  { spec: 'mission', line: 284, items: ['pas'], why: 'the kiosk is unusable from far away' },
  { spec: 'offline', line: 19, title: /\(ab\)/, items: ['pas', 'ab', 'exp'], why: 'offline A/B mission with JSON and CSV export' },
  { spec: 'offline', line: 19, title: /\(facturacion\)/, items: ['pas', 'ck', 'exp'], why: 'offline check-in mission with JSON and CSV export' },
  { spec: 'reflow', line: 13, items: ['pas'], why: 'reflow at 320 px' },
  { spec: 'reflow', line: 36, items: ['pas'], why: 'reflow at 400 % zoom' },
  { spec: 'reflow', line: 49, items: ['res', 'exp'], why: 'researcher view at 320 px; «Exportar JSON» pressed by keyboard' },
  { spec: 'replay', line: 21, items: ['pas', 'res', 'ab', 'exp', 'rpi', 'rep'], why: 'live A/B session, its downloaded JSON replayed and compared moment by moment' },
  { spec: 'replay', line: 90, items: ['rpi', 'rep', 'woz'], why: 'the C09 sample session replayed; another floor plan refused' },
  { spec: 'researcher-m7', line: 12, items: ['res'], why: 'draw calls of the researcher view' },
  { spec: 'researcher-m7', line: 33, items: ['res'], why: 'batched and unbatched researcher image' },
  { spec: 'researcher-m7', line: 65, items: ['pas'], why: 'the passenger view keeps its unbatched scene' },
  { spec: 'robot-b', line: 48, items: ['pas'], why: 'first contact with robot B' },
  { spec: 'robot-b', line: 72, items: [], why: 'pure helper (turn criterion of the capture), no interface' },
  { spec: 'robot-b', line: 86, items: ['pas', 'ab'], why: 'following while the robot turns, route to B' },
  { spec: 'robot-b', line: 142, items: ['pas', 'ab'], why: 'arrival at A, «Has llegado ✓»' },
  { spec: 'robot-b', line: 155, items: ['pas', 'res', 'ab'], why: 'robot arrives alone, «Te espero aquí», researcher view' },
  { spec: 'robot-b', line: 196, items: ['pas', 'ab'], why: 'rectification at B' },
  { spec: 'robot-b', line: 230, items: ['pas', 'ab'], why: 'rectification during a pause' },
  { spec: 'robotScreen', line: 12, items: ['pas', 'ins'], why: 'robot screen colors, opened through ?view=inspect&state=…' },
  { spec: 'screenreader', line: 20, items: ['pas', 'ab', 'fol'], why: 'A/B with adaptive following, announcements for assistive technology' },
  { spec: 'shortcuts', line: 12, items: ['pas'], why: 'shortcuts off' },
  { spec: 'shortcuts', line: 47, items: ['pas', 'res'], why: 'switching shortcuts, shown to the researcher' },
  { spec: 'wizard', line: 44, items: ['pas', 'ope', 'woz', 'exp'], why: 'complete C09 session with exports' },
  { spec: 'wizard', line: 116, items: ['ope', 'woz'], why: 'clear request for B' },
  { spec: 'wizard', line: 127, items: ['pas', 'ope', 'woz'], why: 'not concrete after two clarifications' },
  { spec: 'wizard', line: 136, items: ['ope', 'woz'], why: 'response outside the branch is an operator error' },
  { spec: 'wizard', line: 144, items: ['ope', 'woz'], why: 'isolation of commands' },
  { spec: 'wizard', line: 161, items: ['pas', 'woz'], why: 'no trace of the operator in the participant view' },
  { spec: 'wizard', line: 170, items: ['pas', 'ope', 'woz'], why: 'late note refused; presentation pending out of reach' },
  { spec: 'wizard', line: 190, items: ['ope', 'woz'], why: 'presentation confirmed when the panel paints it' },
  { spec: 'wizard', line: 213, items: ['pas', 'woz'], why: 'C09 refuses another configuration' },
  { spec: 'wizard', line: 221, items: ['pas', 'ope'], why: 'default mission untouched; the operator view reports it' },
  { spec: 'wizard', line: 230, items: ['ope', 'woz'], why: 'accessibility of the operator view and C09 screens' },
  { spec: 'inspect', line: -1, items: ['ins'], why: 'inspection index and the catalogued states' },
];

const [, , REPORT, OUT] = process.argv;
if (REPORT && OUT) {
  const report = JSON.parse(readFileSync(REPORT, 'utf8')) as { config: { version?: string; webServer?: { command: string } }; suites: Suite[]; stats: Record<string, unknown> };
  const specs: Spec[] = [];
  const walk = (s: Suite) => { for (const sp of s.specs ?? []) specs.push(sp); for (const c of s.suites ?? []) walk(c); };
  report.suites.forEach(walk);
  const problems: string[] = [];
  const tests = specs.map((sp) => {
    const spec = sp.file.split('/').pop()!.replace('.spec.ts', ''), t = sp.tests[0]!, last = t.results.at(-1);
    const rules = ASSIGN.filter((a) => a.spec === spec && (a.line === -1 || a.line === sp.line) && (!a.title || a.title.test(sp.title)));
    if (rules.length !== 1) problems.push(`${spec}:${sp.line} «${sp.title.slice(0, 60)}» matches ${rules.length} rules`);
    return { spec: `${spec}.spec.ts:${sp.line}`, title: sp.title, status: t.status, result: last?.status ?? 'none', seconds: last ? +(last.duration / 1000).toFixed(1) : null, items: rules[0]?.items ?? [], why: rules[0]?.why ?? null };
  });
  const items: Array<{ item: string; tests: number; passed: number; specs: string[] }> = Object.entries(ITEMS).map(([k, label]) => { const r = tests.filter((x) => x.items.includes(k as Item)); return { item: label, tests: r.length, passed: r.filter((x) => x.status === 'expected').length, specs: r.map((x) => x.spec) }; });
  items.unshift({ item: 'Production server (every test: build + vite preview)', tests: tests.length, passed: tests.filter((x) => x.status === 'expected').length, specs: [] });
  const outside = tests.filter((x) => x.items.length === 0).map((x) => `${x.spec} · ${x.why}`);
  writeFileSync(OUT, JSON.stringify({ note: 'F.3.2, classification corrected in F.3.1: end-to-end results of a real run of the frozen suite (Playwright JSON report of the clean clone of 7976663), each test assigned EXPLICITLY to the requested items it checks (tools/docs/validation/f3-e2e-map.ts, ASSIGN, with the reason of each). status «expected» = the test passed as written.', report: REPORT.split('/').pop(), playwright: report.config.version ?? null, webServer: report.config.webServer?.command ?? null, stats: report.stats, total: tests.length, passed: tests.filter((x) => x.status === 'expected').length, flaky: tests.filter((x) => x.status === 'flaky').map((x) => x.spec), failed: tests.filter((x) => x.status === 'unexpected').map((x) => x.spec), assignmentProblems: problems, outsideTheItems: outside, items, tests }, null, 2) + '\n');
  for (const i of items) console.log(`${i.passed === i.tests ? 'OK  ' : 'FAIL'} ${i.item.padEnd(52)} ${i.passed}/${i.tests}`);
  for (const o of outside) console.log(`     outside the items: ${o}`);
  for (const p of problems) console.log(`PROBLEM ${p}`);
  console.log(`${tests.filter((x) => x.status === 'expected').length}/${tests.length} passed`);
  if (problems.length || tests.some((x) => x.status !== 'expected')) process.exitCode = 1;
}
