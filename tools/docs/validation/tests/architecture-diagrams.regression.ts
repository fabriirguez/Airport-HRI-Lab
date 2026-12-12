// D.2/D6 · Negative regression of the architecture verifier (tools/docs/diagrams/verify-architecture.ts). Each case copies
// the diagrams, introduces ONE error and runs the verifier against a temporary ARCHITECTURE.md with the altered diagrams
// embedded (so the failure is the expected check, not the embedded-copy check M-1); it requires exit 1 and EXACTLY the
// expected failing checks. The unmodified copy is the positive control (exit 0).
// D6 (independent review): the cases of the gaps found in D2 — an event of another code path on an edge, swapped C09
// qualifiers or attempt outcomes, a step() transition not marked «automatic», API-only transitions missing or in the
// wrong row, a component that does not exist, a wildcard path that matches nothing, a wrong block of origin or the old
// «solo 7976663», the old deceleration, Web Lock and replay claims, a view named as the receiver of a message it does not
// handle — are ALSO run with the verifier as it was at the end of D5 (8b4ef35, lib/before.ts) on the diagrams of that
// version, with the same defect where it can be expressed there, to record that the defect passed before. The explorer
// evidence of the vacuous not_started → open edge (H26) is recorded as well.
// Nothing under docs/ is modified: the temporary documents are removed afterwards.
// E (D-035): the current diagrams are English, so the edits of the cases are English; the `before` edits stay Spanish
// because they are applied to the diagrams of 8b4ef35, which are Spanish.
// E2 (Codex review of E, C-3): the translation of phase E reversed the bound of the snapshot rate («at least every 100 ms»)
// and the verifier of 5d02ab8 required that wording; two cases require the reversed bound to fail F-1, both when it
// replaces the correct text and when it is added next to it.
// Usage: node --no-warnings tools/docs/validation/tests/architecture-diagrams.regression.ts
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { abs, REPO } from '../../lib/env.ts';
import { record } from '../../lib/manifest.ts';
import { BEFORE, beforeTree, runBefore } from '../../lib/before.ts';
import { exploreMission } from '../../diagrams/explore-mission.ts';

const SRC = 'docs/technical/diagrams/architecture', DOC = 'docs/ARCHITECTURE.md', WORK = 'tools/docs/.cache/arch-regression';
const OUT = 'docs/technical/validation/architecture-regression.json', TMP_DOC = 'docs/ARCHITECTURE.regression-tmp.md';
type Edit = { file: string; from: string | RegExp; to: string };
/** before: how the SAME defect is expressed on the diagrams/document of 8b4ef35 ('as-is' = they already contained it) */
interface Case { id: string; finding?: string; what: string; edits?: Edit[]; doc?: Edit[]; expect: string[]; before?: { edits?: Edit[]; doc?: Edit[]; asIs?: boolean } | 'n/a' }
const CASES: Case[] = [
  { id: 'control', what: 'unchanged copy (positive control)', expect: [] },
  // ---- D2 cases (adapted to the v1.1 wording)
  { id: 'fsm-invented-edge', what: 'ARQ-05: an idle → guide transition that does not exist', edits: [{ file: 'ARQ-05-robot-fsm.mmd', from: '  arrived --> guide : requestGuide() after «Elegir otro mostrador» (Choose another counter)\n', to: '  arrived --> guide : requestGuide() after «Elegir otro mostrador» (Choose another counter)\n  idle --> guide : requestGuide()\n' }], expect: ['R-2'] },
  { id: 'fsm-missing-edge', what: 'ARQ-05: blocked → paused is missing', edits: [{ file: 'ARQ-05-robot-fsm.mmd', from: /^ {2}blocked --> paused .*\n/m, to: '' }], expect: ['R-2', 'R-6'] }, // D6: R-6 also reports stopRobot() unnamed
  { id: 'fsm-invented-state', what: 'ARQ-05: a patrol state that does not exist', edits: [{ file: 'ARQ-05-robot-fsm.mmd', from: '  arrived --> guide : requestGuide() after «Elegir otro mostrador» (Choose another counter)\n', to: '  arrived --> guide : requestGuide() after «Elegir otro mostrador» (Choose another counter)\n  idle --> patrol : automatic · step()\n' }], expect: ['R-1'] },
  { id: 'fsm-wrong-method', what: 'ARQ-05: arrived → guide attributed to resumeRobot()', edits: [{ file: 'ARQ-05-robot-fsm.mmd', from: '  arrived --> guide : requestGuide() after', to: '  arrived --> guide : resumeRobot() after' }], expect: ['R-3', 'R-6'] },
  { id: 'panel-api-only-edge', what: 'ARQ-06: choose → guiding by resumeRobot() (only the API accepts it)', edits: [{ file: 'ARQ-06-panel-fsm.mmd', from: '  guiding --> arrived : automatic · step() · robot.arrived\n', to: '  guiding --> arrived : automatic · step() · robot.arrived\n  choose --> guiding : resumeRobot()\n' }], expect: ['K-2'] },
  { id: 'attempt-invented-edge', what: 'ARQ-09: a closed → open edge that does not exist', edits: [{ file: 'ARQ-09-session-lifecycle.mmd', from: '  not_started --> not_started', to: '  closed --> open : acceptTask()\n  not_started --> not_started' }], expect: ['A-2'] },
  { id: 'unknown-event', what: 'ARQ-06: robot.follow_lost replaced by robot.follow_started', edits: [{ file: 'ARQ-06-panel-fsm.mmd', from: 'step() · robot.follow_lost', to: 'step() · robot.follow_started' }], expect: ['N-1', 'K-3'] },
  { id: 'unknown-message', what: 'ARQ-04: «hello» replaced by «ping»', edits: [{ file: 'ARQ-04-windows.mmd', from: /«hello»/g, to: '«ping»' }], expect: ['N-2', 'P-1', 'P-5'] }, // D6: P-5 also reports that no view sends «ping»
  { id: 'unknown-op', what: 'ARQ-11: op=debrief replaced by op=finish', edits: [{ file: 'ARQ-11-c09-sequence.mmd', from: 'op=debrief', to: 'op=finish' }], expect: ['N-3', 'P-3'] },
  { id: 'unknown-view', what: 'ARQ-13: a ?view=patrol view', edits: [{ file: 'ARQ-13-cases.mmd', from: 'Keyboard, focus, role=status', to: 'Keyboard, focus, role=status ?view=patrol' }], expect: ['N-4'] },
  { id: 'invented-call', what: 'ARQ-01: a call to startPatrol(), which does not exist', edits: [{ file: 'ARQ-01-general.mmd', from: 'buildGrid() · findPath()', to: 'buildGrid() · findPath() · startPatrol()' }], expect: ['N-5'] },
  { id: 'wrong-figure', what: 'ARQ-08: loss threshold 5 m instead of 6 m', edits: [{ file: 'ARQ-08-kinematics-following.mmd', from: 'greater than 6 m for 2 s', to: 'greater than 5 m for 2 s' }], expect: ['F-1'] },
  { id: 'wrong-import-count', what: 'ARQ-02: apps → scene with 16 value imports', edits: [{ file: 'ARQ-02-layers.mmd', from: '"17 value · 1 type"', to: '"16 value · 1 type"' }], expect: ['L-1'] },
  { id: 'wrong-case-status', what: 'ARQ-13: C07 marked as Implemented', edits: [{ file: 'ARQ-13-cases.mmd', from: '"Partial · no touch condition and no time-stamped notes"', to: '"Implemented · no touch condition and no time-stamped notes"' }], expect: ['C-1'] },
  { id: 'wrong-version-claim', what: 'ARQ-13: C04 «not in 8a91a40» towards ?view=researcher, which already exists in 8a91a40', edits: [{ file: 'ARQ-13-cases.mmd', from: 'ResearcherApp<br/>session', to: 'ResearcherApp · ?view=researcher<br/>session' }, { file: 'ARQ-13-cases.mmd', from: '"Outside the simulator · provides the log"', to: '"Outside the simulator · provides the log · not in 8a91a40, since block 8"' }], expect: ['C-2'] },
  { id: 'broken-code-line', what: 'ARCHITECTURE.md: requestGuide() linked to a line that does not contain it', doc: [{ file: DOC, from: '[`requestGuide()`](../src/sim/mission/mission.ts#L259)', to: '[`requestGuide()`](../src/sim/mission/mission.ts#L260)' }], expect: ['M-3'] },
  // ---- D6 cases
  { id: 'event-other-path-arrival', finding: 'H25', what: 'ARQ-05: guide → arrived labeled with system.attempt_closed (emitted by updateZones, not by the arrival)', edits: [{ file: 'ARQ-05-robot-fsm.mmd', from: 'guide --> arrived : automatic · step() · robot.arrived', to: 'guide --> arrived : automatic · step() · system.attempt_closed' }], expect: ['R-3'],
    before: { edits: [{ file: 'ARQ-05-robot-fsm.mmd', from: 'guide --> arrived : step() · robot.arrived', to: 'guide --> arrived : step() · system.attempt_closed' }] } },
  { id: 'event-other-path-unblock', finding: 'H25', what: 'ARQ-05: blocked → guide labeled with robot.follow_lost (emitted by updateFollowing)', edits: [{ file: 'ARQ-05-robot-fsm.mmd', from: 'blocked --> guide : automatic · step() · robot.unblocked', to: 'blocked --> guide : automatic · step() · robot.follow_lost' }], expect: ['R-3'],
    before: { edits: [{ file: 'ARQ-05-robot-fsm.mmd', from: 'blocked --> guide : step() · robot.unblocked', to: 'blocked --> guide : step() · robot.follow_lost' }] } },
  { id: 'swapped-c09-qualifiers', finding: 'H25', what: 'ARQ-06: route and screen_choice swapped in the C09 responses from welcome', edits: [{ file: 'ARQ-06-panel-fsm.mmd', from: 'welcome --> confirm : C09 wizardRespond() route', to: 'welcome --> confirm : C09 wizardRespond() screen_choice' }, { file: 'ARQ-06-panel-fsm.mmd', from: 'welcome --> choose : C09 wizardRespond() screen_choice', to: 'welcome --> choose : C09 wizardRespond() route' }], expect: ['K-3'],
    before: { edits: [{ file: 'ARQ-06-panel-fsm.mmd', from: 'welcome --> confirm : C09 wizardRespond() route', to: 'welcome --> confirm : C09 wizardRespond() screen_choice' }, { file: 'ARQ-06-panel-fsm.mmd', from: 'welcome --> choose : C09 wizardRespond() screen_choice', to: 'welcome --> choose : C09 wizardRespond() route' }] } },
  { id: 'swapped-outcomes', finding: 'H25', what: 'ARQ-09: outcomes swapped between the automatic closing and the abandonment', edits: [{ file: 'ARQ-09-session-lifecycle.mmd', from: 'step() · success_independent or success_assisted ·', to: 'step() · abandoned ·' }, { file: 'ARQ-09-session-lifecycle.mmd', from: 'with the attempt open · abandoned ·', to: 'with the attempt open · success_independent or success_assisted ·' }], expect: ['A-3'],
    before: { edits: [{ file: 'ARQ-09-session-lifecycle.mmd', from: 'step() · success_independent o success_assisted ·', to: 'step() · abandoned ·' }, { file: 'ARQ-09-session-lifecycle.mmd', from: 'o reinicio · abandoned ·', to: 'o reinicio · success_independent o success_assisted ·' }] } },
  { id: 'automatic-not-marked', finding: 'H25', what: 'ARQ-05: guide → blocked (made by step()) without the «automatic» mark', edits: [{ file: 'ARQ-05-robot-fsm.mmd', from: 'guide --> blocked : automatic · step()', to: 'guide --> blocked : step()' }], expect: ['R-3'], before: 'n/a' },
  { id: 'api-only-rows-missing', finding: 'H27', what: 'ARQ-OBS-1 without the two C09 transitions (openDestinations() without a button)', doc: [{ file: DOC, from: /^\| `welcome` → `choose` \(C09\) .*\n/m, to: '' }, { file: DOC, from: /^\| `idle` → `interact` \(C09\) .*\n/m, to: '' }], expect: ['X-1'], before: { asIs: true } },
  { id: 'api-only-wrong-row', finding: 'H27', what: 'ARQ-OBS-1: the method of one transition written in the row of another', doc: [{ file: DOC, from: '| `choose` → `guiding` | `resumeRobot()` |', to: '| `choose` → `guiding` | `stopRobot()` |' }], expect: ['X-1'],
    before: { doc: [{ file: DOC, from: '| `choose` → `guiding` | `resumeRobot()` |', to: '| `choose` → `guiding` | `stopRobot()` |' }] } },
  { id: 'bare-name-missing', finding: 'H28', what: 'ARQ-01: a PatrolPanel component (without parentheses) that does not exist', edits: [{ file: 'ARQ-01-general.mmd', from: 'RobotConceptsApp · D-024', to: 'RobotConceptsApp · PatrolPanel · D-024' }], expect: ['N-7'],
    before: { edits: [{ file: 'ARQ-01-general.mmd', from: 'RobotConceptsApp · D-024', to: 'RobotConceptsApp · PatrolPanel · D-024' }] } },
  { id: 'glob-path-no-match', finding: 'H28', what: 'ARQ-03: «src/data/*.json», which matches no file (the JSON files are in subfolders)', edits: [{ file: 'ARQ-03-information-flow.mmd', from: 'src/data/**/*.json', to: 'src/data/*.json' }], expect: ['N-6'], before: { asIs: true } },
  { id: 'wrong-block', finding: 'H04', what: 'ARQ-13: the inspection (C01) attributed to block 9', edits: [{ file: 'ARQ-13-cases.mmd', from: 'not in 8a91a40, since block 8"| INS', to: 'not in 8a91a40, since block 9"| INS' }], expect: ['C-2'], before: { asIs: true } },
  { id: 'solo-7976663', finding: 'H04', what: 'ARQ-13: the claim «only 7976663» comes back for C09', edits: [{ file: 'ARQ-13-cases.mmd', from: 'Implemented · not in 8a91a40, since block 9"| OPE', to: 'Implemented · only 7976663"| OPE' }], expect: ['C-3', 'C-4'], before: { asIs: true } },
  { id: 'old-deceleration', finding: 'H01', what: 'ARQ-08: «brakes at 1.0 m/s²» instead of the arrival profile of 0.5 m/s²', edits: [{ file: 'ARQ-08-kinematics-following.mmd', from: 'accelerates at 0.5 m/s² · on arrival it brakes with the brake profile: 0.5 m/s²', to: 'accelerates at 0.5 m/s² and brakes at 1.0 m/s²' }], expect: ['F-1'], before: { asIs: true } },
  { id: 'old-web-lock', finding: 'H06', what: 'ARQ-04: «8 attempts of 250 ms» (there are 9 attempts, 8 retries)', edits: [{ file: 'ARQ-04-windows.mmd', from: '9 attempts (8 retries every 250 ms)', to: '8 attempts of 250 ms' }], expect: ['F-1'], before: { asIs: true } },
  { id: 'old-replay-schema', finding: 'H07', what: 'ARQ-12: the replay «requires session@0.1 or @0.2» (it only requires the prefix)', edits: [{ file: 'ARQ-12-c10-replay.mmd', from: 'requires schema to start with airport-hri-lab/session@', to: 'requires session@0.1 or @0.2' }], expect: ['F-1'], before: { asIs: true } },
  // ---- E2 cases
  { id: 'reversed-snapshot-bound', finding: 'C-3', what: 'ARQ-03: «snapshot() at least every 100 ms» (a guaranteed rate; the code only sets a minimum interval)', edits: [{ file: 'ARQ-03-information-flow.mmd', from: 'snapshot() at most once every 100 ms, or forced after an action', to: 'snapshot() at least every 100 ms' }], expect: ['F-1'] },
  { id: 'reversed-snapshot-bound-added', finding: 'C-3', what: 'ARQ-04: the correct bound kept, the reversed one added next to it', edits: [{ file: 'ARQ-04-windows.mmd', from: 'at most once every 100 ms, or forced after an action', to: 'at most once every 100 ms, or forced after an action (at least every 100 ms)' }], expect: ['F-1'] },
  { id: 'operator-receives-export', finding: 'H08', what: 'ARQ-03: «export» and «bye» reach a node «ResearcherApp · OperatorApp» (the operator does not handle «export»)', edits: [{ file: 'ARQ-03-information-flow.mmd', from: '  EX -->|"«export» · «bye»"| RV', to: '  EX -->|"«export» · «bye»"| RVO["ResearcherApp · OperatorApp"]' }], expect: ['P-5'], before: { asIs: true } },
];

const apply = (text: string, e: Edit) => { const out = text.replace(e.from, e.to); if (out === text) throw new Error(`the alteration was not applied: ${String(e.from)}`); return out; };
/** a copy of an ARCHITECTURE.md with the diagrams of `dir` embedded (as embed-architecture.ts does) */
const embed = (docText: string, dir: string) => docText.replace(/<!-- (ARQ-\d\d) -->\n```mermaid\n[\s\S]*?```/g, (_a, k: string) => { const f = readdirSync(dir).find((x) => x.startsWith(`${k}-`) && x.endsWith('.mmd'))!; return `<!-- ${k} -->\n\`\`\`mermaid\n${readFileSync(join(dir, f), 'utf8')}\`\`\``; });
const failedOf = (out: string) => { const res = JSON.parse(readFileSync(out, 'utf8')) as { checks: Array<{ id: string; ok: boolean }> }; return [...new Set(res.checks.filter((x) => !x.ok).map((x) => x.id))].sort(); };

rmSync(abs(WORK), { recursive: true, force: true }); mkdirSync(abs(WORK), { recursive: true });
const OLD = beforeTree(), OLD_SRC = join(OLD, SRC), OLD_TMP = join(OLD, TMP_DOC);
type Row = { id: string; finding?: string; what: string; expected: string[]; exit: number | null; failed: string[]; ok: boolean; before?: Record<string, unknown> };
const rows: Row[] = [];
try {
  for (const c of CASES) {
    // ---- the corrected verifier, on the current diagrams with the defect
    const dir = abs(join(WORK, c.id)); cpSync(abs(SRC), dir, { recursive: true });
    for (const e of c.edits ?? []) writeFileSync(join(dir, e.file), apply(readFileSync(join(dir, e.file), 'utf8'), e));
    let docText = embed(readFileSync(abs(DOC), 'utf8'), dir); for (const e of c.doc ?? []) docText = apply(docText, e);
    writeFileSync(abs(TMP_DOC), docText);
    const out = abs(join(WORK, `${c.id}.json`));
    const r = spawnSync('node', ['--no-warnings', 'tools/docs/diagrams/verify-architecture.ts', '--dir', dir, '--doc', TMP_DOC, '--out', out], { cwd: REPO, encoding: 'utf8' });
    const failed = existsSync(out) ? failedOf(out) : ['(no result)'];
    const ok = c.expect.length === 0 ? r.status === 0 && failed.length === 0 : r.status === 1 && c.expect.every((id) => failed.includes(id)) && failed.every((id) => c.expect.includes(id));
    // ---- the verifier of 8b4ef35, on the diagrams of that version with the same defect (or as they were)
    let before: Record<string, unknown> | undefined;
    if (c.before === 'n/a') before = { applicable: false, note: 'new D6 requirement: it did not exist in the previous version' };
    else if (c.before || c.id === 'control') {
      const b = c.before ?? {};
      const odir = abs(join(WORK, `${c.id}.before`)); cpSync(OLD_SRC, odir, { recursive: true });
      for (const e of b.edits ?? []) writeFileSync(join(odir, e.file), apply(readFileSync(join(odir, e.file), 'utf8'), e));
      let od = embed(readFileSync(join(OLD, DOC), 'utf8'), odir); for (const e of b.doc ?? []) od = apply(od, e);
      writeFileSync(OLD_TMP, od);
      const oout = abs(join(WORK, `${c.id}.before.json`));
      const br = runBefore('tools/docs/diagrams/verify-architecture.ts', ['--dir', odir, '--doc', TMP_DOC, '--out', oout]);
      const bfailed = existsSync(oout) ? failedOf(oout) : ['(no result)'];
      before = { tool: `verify-architecture.ts at ${BEFORE}`, diagrams: b.asIs ? `those of ${BEFORE}, which already contained the defect` : `those of ${BEFORE} with the same defect`, exit: br.exit, failed: bfailed, passed: br.exit === 0, ok: br.exit === 0 };
    }
    const allOk = ok && (!before || before['applicable'] === false || before['ok'] === true);
    rows.push({ id: c.id, ...(c.finding ? { finding: c.finding } : {}), what: c.what, expected: c.expect, exit: r.status, failed, ok: allOk, ...(before ? { before } : {}) });
    console.log(`${allOk ? 'OK  ' : 'FAIL'} ${c.finding ? `[${c.finding}] ` : ''}${c.id.padEnd(26)} exit ${r.status} · failing ${failed.join(', ') || '—'}${before ? ` · before (${BEFORE}): ${before['applicable'] === false ? 'not applicable' : `exit ${before['exit']}${(before['failed'] as string[]).length ? ` (${(before['failed'] as string[]).join(', ')})` : ''}`}` : ''}`);
  }
} finally { rmSync(abs(TMP_DOC), { force: true }); rmSync(OLD_TMP, { force: true }); }

// ---- H26 · explorer evidence: the not_started → open edge, as the explorer of 8b4ef35 records it and as it is observed now
const oldExplore = spawnSync('node', ['--no-warnings', join(OLD, 'tools/docs/diagrams/explore-mission.ts')], { cwd: OLD, encoding: 'utf8', maxBuffer: 1 << 26, env: { ...process.env, GIT_DIR: abs('.git'), GIT_WORK_TREE: OLD } });
const oldLine = (oldExplore.stdout.split('\n').find((l) => /not_started → open/.test(l)) ?? '').trim();
const nowEdge = exploreMission('ui').attempt.find((e) => e.from === 'not_started' && e.to === 'open');
const h26 = { finding: 'H26', before: { tool: `explore-mission.ts at ${BEFORE}`, line: oldLine, note: 'edge added without observing it: «×1» regardless of what was run' }, now: { methods: nowEdge?.byMethod ?? null, count: nowEdge?.count ?? 0 }, ok: /×1\b/.test(oldLine) && (nowEdge?.count ?? 0) > 1 && (nowEdge?.byMethod['acceptTask']?.configs.length ?? 0) === 6 };
console.log(`${h26.ok ? 'OK  ' : 'FAIL'} [H26] not_started → open: before «${oldLine}» · now acceptTask ×${nowEdge?.count ?? 0} in ${nowEdge?.byMethod['acceptTask']?.configs.length ?? 0} configurations`);

const allOk = rows.every((r) => r.ok) && h26.ok;
writeFileSync(abs(OUT), JSON.stringify({ note: `Negative regression of the architecture verifier: each case introduces a single error in a copy of the diagrams (or of the document, with the diagrams embedded) and requires exit 1 and exactly the expected checks; the unchanged control requires exit 0. The D6 cases also run with the verifier of ${BEFORE} (end of D5) on the diagrams of that version with the same defect: «before.passed» records that the defect passed.`, cases: rows, explorer: h26, result: allOk ? 'REGRESSION OK' : 'REGRESSION FAILED' }, null, 2) + '\n');
record(OUT, { format: 'json', reproducibility: 'geometric', command: 'node --no-warnings tools/docs/validation/tests/architecture-diagrams.regression.ts', sources: ['tools/docs/validation/tests/architecture-diagrams.regression.ts', 'tools/docs/diagrams/verify-architecture.ts', 'tools/docs/diagrams/explore-mission.ts', 'tools/docs/lib/before.ts', DOC, { path: 'tools/docs/diagrams/verify-architecture.ts', ref: BEFORE }, { path: 'tools/docs/diagrams/explore-mission.ts', ref: BEFORE }] });
if (existsSync(abs(WORK))) rmSync(abs(WORK), { recursive: true, force: true });
console.log(allOk ? 'REGRESSION OK' : 'REGRESSION FAILED');
void execFileSync;
if (!allOk) process.exit(1);
