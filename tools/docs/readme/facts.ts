// E · Every figure shown by the README (both languages) and by its badges, computed from the repository's evidence and
// written with its source to docs/assets/readme/facts.json. The badges (identity.ts) are drawn from this file and the
// README checker (check-readme.ts) requires each figure written in the READMEs to be one of these values. Nothing here
// is typed by hand except the pointer to where a figure was measured (commit, report); each pointer is checked.
// E2 (Codex review of E): the unit tests are always run now and must pass (C-1: no cached or failed run is evidence), and
// listing the end-to-end tests must leave test-results/e2e-report.json as it was (C-2); both guards are in evidence.ts.
// Usage: node --no-warnings tools/docs/readme/facts.ts
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { abs, git, SOURCE_TAG, sourceCommit } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';
import { listE2E, runVitest } from './evidence.ts';

const OUT = 'docs/assets/readme/facts.json', CACHE = 'tools/docs/.cache/vitest.json';
const read = (p: string) => readFileSync(abs(p), 'utf8'), json = <T>(p: string) => JSON.parse(read(p)) as T;
const problems: string[] = [];
const need = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

// ---- version
const commit = sourceCommit();
need(commit.startsWith('7976663'), `${SOURCE_TAG} does not point to 7976663`);
const tagDate = git('log', '-1', '--format=%cs', SOURCE_TAG);

// ---- unit tests: run now on the working tree, whose src/ and tests/ equal the tag (invariants)
const vt = runVitest(CACHE); // throws unless this run exited 0, wrote a fresh report and passed every test
need(git('diff', '--stat', SOURCE_TAG, '--', 'src', 'tests') === '', 'src/ or tests/ differ from the tag');

// ---- end-to-end: the full suite was last run on bee9bbb (block 10 report); bee9bbb has the code of the tag
const B10 = 'docs/phases/PHASE_3_BLOCK10_REPORT.md', E2E_COMMIT = 'bee9bbb';
const e2eLine = /\*\*(\d+)\/(\d+)\*\* on `bee9bbb`/.exec(read(B10));
const listed = listE2E().total; // list reporter only; throws if test-results/e2e-report.json changed
need(!!e2eLine && Number(e2eLine[1]) === Number(e2eLine[2]) && Number(e2eLine[2]) === listed, 'E2E figures of the block 10 report do not match the listed tests');
need(git('diff', '--stat', E2E_COMMIT, SOURCE_TAG, '--', 'src', 'tests', 'package.json', 'package-lock.json', 'vite.config.ts', 'index.html', 'playwright.config.ts') === '', `${E2E_COMMIT} differs from the tag in code or tests`);

// ---- performance: definitive two-minute rehearsal of block 10 (4a850bf, same code as the tag)
const BENCH = ['bench/results/2026-12-11-defense-rehearsal-m2-b10-final-ab.json', 'bench/results/2026-12-11-defense-rehearsal-m2-b10-final-checkin.json'];
type Run = { passenger: { p95Ms: number; avgFps: number }; researcher: { p95Ms: number; avgFps: number }; passengerRender: { calls: number }; researcherRender: { calls: number } };
const runs = BENCH.flatMap((f) => json<{ results: Run[] }>(f).results);
const p95 = runs.flatMap((r) => [r.passenger.p95Ms, r.researcher.p95Ms]), calls = runs.flatMap((r) => [r.passengerRender.calls, r.researcherRender.calls]);
const BENCH_COMMIT = '4a850bf';
need(git('diff', '--stat', BENCH_COMMIT, SOURCE_TAG, '--', 'src', 'package.json', 'package-lock.json', 'vite.config.ts', 'index.html') === '', `${BENCH_COMMIT} differs from the tag in code`);

// ---- documentation evidence (phases A–E)
const cov = json<{ rows: Array<{ status: string }> }>('docs/technical/validation/coverage.json');
const arch = json<{ passed: number; checks: unknown[]; eventTypes: number }>('docs/technical/validation/architecture-verification.json');
const audit = json<{ checks: unknown[]; failed: number }>('docs/technical/validation/audit-verification.json');
const t4c = json<{ passed: boolean; plan: { elements: number; failing: unknown[] } }>('docs/technical/validation/t4/comparison.json');
const robotCmp = json<{ passed: boolean; checks: Array<{ ok: boolean }> }>('docs/technical/validation/robot/comparison.json');
const refs = json<{ files: number; links: number; broken: unknown[] }>('docs/technical/validation/references.json');
const sheetFiles = (d: string, re: RegExp) => readdirSync(abs(d)).filter((f) => re.test(f));
const robotSheets = sheetFiles('docs/technical/robot/sheets', /^ROB-\d{3}\.pdf$/).length, valSheets = sheetFiles('docs/technical/validation/robot', /^VAL-ROB-\d{3}\.pdf$/).length;
const t4Sheets = sheetFiles('docs/technical/t4/sheets', /^T4-\d{3}\.pdf$/).length;
const diagrams = readdirSync(abs('docs/technical/diagrams/architecture')).filter((f) => /^ARQ-\d\d-.*\.mmd$/.test(f)).length;
const states = (read('src/apps/inspect/stateCatalogue.ts').match(/id: 'ST-/g) ?? []).length;
const decisions = (read('DECISIONS.md').match(/^## D-\d{3} /gm) ?? []).length;
const techSources = (read('SOURCE_REGISTER.md').match(/^\| [STAM]-\d+ /gm) ?? []).length;
const glbs = ['docs/technical/models/robot', 'docs/technical/models/t4'].flatMap((d) => readdirSync(abs(d)).filter((f) => f.endsWith('.glb'))).length;

// ---- cases: status at closure (TRACEABILITY §5)
const trace = read('docs/TRACEABILITY.md').split(/^## \d+\. Status at closure/m)[1] ?? '';
const cases = [...trace.matchAll(/^\| (C\d\d) ([^|]+)\| ([^\n]+) \|$/gm)].map((m) => ({ id: m[1]!, name: m[2]!.trim(), status: /\*\*Partial\*\*/.test(m[3]!) ? 'partial' : /Outside the simulator/.test(m[3]!) ? 'outside' : /No specific functions/.test(m[3]!) ? 'no-specific-functions' : 'implemented' }));
need(cases.length === 10, `TRACEABILITY §5 lists ${cases.length} cases`);

const r1 = (x: number) => Number(x.toFixed(1));
const facts = {
  note: 'Figures shown by README.md, README.es.md and the badges, computed by tools/docs/readme/facts.ts from the evidence named in each entry. Documentation and automated checks only: no figure here comes from a study with human participants (none is reported in this repository).',
  version: { tag: SOURCE_TAG, commit: commit.slice(0, 7), date: tagDate, source: 'git' },
  unitTests: { passed: vt.numPassedTests, total: vt.numTotalTests, files: vt.testResults.length, ranOn: `working tree = ${SOURCE_TAG} for src/ and tests/`, source: 'npx vitest run (this tool)' },
  e2e: { passed: Number(e2eLine?.[1]), total: Number(e2eLine?.[2]), commit: E2E_COMMIT, listedNow: listed, source: B10 },
  performance: { p95MinMs: r1(Math.min(...p95)), p95MaxMs: r1(Math.max(...p95)), p95BudgetMs: 33, callsMax: Math.max(...calls), callsReading: 'renderer.info.render.calls read once per run and view, on the last frame (tools/bench/defense-rehearsal.ts, RenderInfoProbe): callsMax is the largest of those readings, not the peak over the two minutes (E2, C-5)', callsBudget: 60, measurements: runs.length * 2, machine: 'MacBook Air M2 · 8 GB', commit: BENCH_COMMIT, source: BENCH },
  coverage: { covered: cov.rows.filter((r) => r.status === 'covered').length, total: cov.rows.length, meaning: 'visible elements of the simulator with a drawing, an exported model (when applicable) and evidence', source: 'docs/technical/validation/coverage.json' },
  architecture: { passed: arch.passed, total: arch.checks.length, diagrams, eventTypes: arch.eventTypes, source: 'docs/technical/validation/architecture-verification.json' },
  audit: { passed: audit.checks.length - audit.failed, total: audit.checks.length, source: 'docs/technical/validation/audit-verification.json' },
  terminalComparison: { passed: t4c.passed, elements: t4c.plan.elements, failing: t4c.plan.failing.length, source: 'docs/technical/validation/t4/comparison.json' },
  robotComparison: { passed: robotCmp.passed, checks: robotCmp.checks.length, ok: robotCmp.checks.filter((c) => c.ok).length, source: 'docs/technical/validation/robot/comparison.json' },
  links: { files: refs.files, links: refs.links, broken: refs.broken.length, source: 'docs/technical/validation/references.json' },
  sheets: { robot: robotSheets, robotValidation: valSheets, terminal: t4Sheets, total: robotSheets + valSheets + t4Sheets, format: 'A3', source: 'docs/technical/{robot,t4}/sheets, docs/technical/validation/robot' },
  models: { glbInGit: glbs, source: 'docs/technical/models/{robot,t4}' },
  stateCatalogue: { states, source: 'src/apps/inspect/stateCatalogue.ts' },
  decisions: { count: decisions, source: 'DECISIONS.md' },
  sources: { technical: techSources, academic: 'F01–F29 and R01–R04', source: 'SOURCE_REGISTER.md, docs/academic/Registro_de_fuentes_Airport_HRI_Lab.xlsx' },
  cases,
};
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
mkdirSync(abs('docs/assets/readme'), { recursive: true });
writeFileSync(abs(OUT), JSON.stringify(facts, null, 2) + '\n');
record(OUT, { format: 'json', reproducibility: 'geometric', command: 'node --no-warnings tools/docs/readme/facts.ts', sources: ['tools/docs/readme/facts.ts', B10, ...BENCH, 'docs/technical/validation/coverage.json', 'docs/technical/validation/architecture-verification.json', 'docs/technical/validation/audit-verification.json', 'docs/technical/validation/t4/comparison.json', 'docs/technical/validation/robot/comparison.json', 'docs/technical/validation/references.json', 'docs/TRACEABILITY.md', 'DECISIONS.md', 'SOURCE_REGISTER.md'] });
console.log(`unit ${facts.unitTests.passed}/${facts.unitTests.total} · e2e ${facts.e2e.passed}/${facts.e2e.total} (${E2E_COMMIT}) · p95 ${facts.performance.p95MinMs}–${facts.performance.p95MaxMs} ms · calls ≤ ${facts.performance.callsMax} (last frame of each run) · coverage ${facts.coverage.covered}/${facts.coverage.total} · architecture ${facts.architecture.passed}/${facts.architecture.total} · sheets ${facts.sheets.total} · decisions ${facts.decisions.count} · cases ${cases.map((c) => `${c.id}:${c.status}`).join(' ')}`);
