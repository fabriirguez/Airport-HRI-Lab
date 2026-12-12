// D.2/D6 · Negative regression of the architecture verifier (tools/docs/diagrams/verify-architecture.ts). Each case copies
// the diagrams, introduces ONE error and runs the verifier against a temporary ARCHITECTURE.md with the altered diagrams
// embedded (so the failure is the expected check, not the embedded-copy check M-1); it requires exit 1 and EXACTLY the
// expected failing checks. The unmodified copy is the positive control (exit 0).
// D6 (independent review): the cases of the gaps found in D2 — an event of another code path on an edge, swapped C09
// qualifiers or attempt outcomes, a step() transition not marked «automática», API-only transitions missing or in the
// wrong row, a component that does not exist, a wildcard path that matches nothing, a wrong block of origin or the old
// «solo 7976663», the old deceleration, Web Lock and replay claims, a view named as the receiver of a message it does not
// handle — are ALSO run with the verifier as it was at the end of D5 (8b4ef35, lib/before.ts) on the diagrams of that
// version, with the same defect where it can be expressed there, to record that the defect passed before. The explorer
// evidence of the vacuous not_started → open edge (H26) is recorded as well.
// Nothing under docs/ is modified: the temporary documents are removed afterwards.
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
  { id: 'control', what: 'copia sin cambios (control positivo)', expect: [] },
  // ---- D2 cases (adapted to the v1.1 wording)
  { id: 'fsm-invented-edge', what: 'ARQ-05: transición idle → guide que no existe', edits: [{ file: 'ARQ-05-robot-fsm.mmd', from: '  arrived --> guide : requestGuide() tras «Elegir otro mostrador»\n', to: '  arrived --> guide : requestGuide() tras «Elegir otro mostrador»\n  idle --> guide : requestGuide()\n' }], expect: ['R-2'] },
  { id: 'fsm-missing-edge', what: 'ARQ-05: falta blocked → paused', edits: [{ file: 'ARQ-05-robot-fsm.mmd', from: /^ {2}blocked --> paused .*\n/m, to: '' }], expect: ['R-2', 'R-6'] }, // D6: R-6 also reports stopRobot() unnamed
  { id: 'fsm-invented-state', what: 'ARQ-05: estado patrol que no existe', edits: [{ file: 'ARQ-05-robot-fsm.mmd', from: '  arrived --> guide : requestGuide() tras «Elegir otro mostrador»\n', to: '  arrived --> guide : requestGuide() tras «Elegir otro mostrador»\n  idle --> patrol : automática · step()\n' }], expect: ['R-1'] },
  { id: 'fsm-wrong-method', what: 'ARQ-05: arrived → guide atribuida a resumeRobot()', edits: [{ file: 'ARQ-05-robot-fsm.mmd', from: '  arrived --> guide : requestGuide() tras', to: '  arrived --> guide : resumeRobot() tras' }], expect: ['R-3', 'R-6'] },
  { id: 'panel-api-only-edge', what: 'ARQ-06: choose → guiding por resumeRobot() (solo la API la admite)', edits: [{ file: 'ARQ-06-panel-fsm.mmd', from: '  guiding --> arrived : automática · step() · robot.arrived\n', to: '  guiding --> arrived : automática · step() · robot.arrived\n  choose --> guiding : resumeRobot()\n' }], expect: ['K-2'] },
  { id: 'attempt-invented-edge', what: 'ARQ-09: closed → open que no existe', edits: [{ file: 'ARQ-09-session-lifecycle.mmd', from: '  not_started --> not_started', to: '  closed --> open : acceptTask()\n  not_started --> not_started' }], expect: ['A-2'] },
  { id: 'unknown-event', what: 'ARQ-06: robot.follow_lost cambiado por robot.follow_started', edits: [{ file: 'ARQ-06-panel-fsm.mmd', from: 'step() · robot.follow_lost', to: 'step() · robot.follow_started' }], expect: ['N-1', 'K-3'] },
  { id: 'unknown-message', what: 'ARQ-04: «hello» cambiado por «ping»', edits: [{ file: 'ARQ-04-windows.mmd', from: /«hello»/g, to: '«ping»' }], expect: ['N-2', 'P-1', 'P-5'] }, // D6: P-5 also reports that no view sends «ping»
  { id: 'unknown-op', what: 'ARQ-11: op=debrief cambiado por op=finish', edits: [{ file: 'ARQ-11-c09-sequence.mmd', from: 'op=debrief', to: 'op=finish' }], expect: ['N-3', 'P-3'] },
  { id: 'unknown-view', what: 'ARQ-13: vista ?view=patrol', edits: [{ file: 'ARQ-13-cases.mmd', from: 'Teclado, foco, role=status', to: 'Teclado, foco, role=status ?view=patrol' }], expect: ['N-4'] },
  { id: 'invented-call', what: 'ARQ-01: llamada startPatrol() inexistente', edits: [{ file: 'ARQ-01-general.mmd', from: 'buildGrid() · findPath()', to: 'buildGrid() · findPath() · startPatrol()' }], expect: ['N-5'] },
  { id: 'wrong-figure', what: 'ARQ-08: umbral de pérdida 5 m en vez de 6 m', edits: [{ file: 'ARQ-08-kinematics-following.mmd', from: 'mayor que 6 m durante 2 s', to: 'mayor que 5 m durante 2 s' }], expect: ['F-1'] },
  { id: 'wrong-import-count', what: 'ARQ-02: apps → scene con 16 imports de valor', edits: [{ file: 'ARQ-02-layers.mmd', from: '"17 valor · 1 tipo"', to: '"16 valor · 1 tipo"' }], expect: ['L-1'] },
  { id: 'wrong-case-status', what: 'ARQ-13: C07 marcado como Implementado', edits: [{ file: 'ARQ-13-cases.mmd', from: '"Parcial · sin condición táctil ni notas con marca temporal"', to: '"Implementado · sin condición táctil ni notas con marca temporal"' }], expect: ['C-1'] },
  { id: 'wrong-version-claim', what: 'ARQ-13: C04 «no en 8a91a40» hacia ?view=researcher, que ya existe en 8a91a40', edits: [{ file: 'ARQ-13-cases.mmd', from: 'ResearcherApp<br/>sesión', to: 'ResearcherApp · ?view=researcher<br/>sesión' }, { file: 'ARQ-13-cases.mmd', from: '"Fuera del simulador · aporta el registro"', to: '"Fuera del simulador · aporta el registro · no en 8a91a40, desde el bloque 8"' }], expect: ['C-2'] },
  { id: 'broken-code-line', what: 'ARCHITECTURE.md: requestGuide() enlazado a una línea que no lo contiene', doc: [{ file: DOC, from: '[`requestGuide()`](../src/sim/mission/mission.ts#L259)', to: '[`requestGuide()`](../src/sim/mission/mission.ts#L260)' }], expect: ['M-3'] },
  // ---- D6 cases
  { id: 'event-other-path-arrival', finding: 'H25', what: 'ARQ-05: guide → arrived etiquetada con system.attempt_closed (lo emite updateZones, no la llegada)', edits: [{ file: 'ARQ-05-robot-fsm.mmd', from: 'guide --> arrived : automática · step() · robot.arrived', to: 'guide --> arrived : automática · step() · system.attempt_closed' }], expect: ['R-3'],
    before: { edits: [{ file: 'ARQ-05-robot-fsm.mmd', from: 'guide --> arrived : step() · robot.arrived', to: 'guide --> arrived : step() · system.attempt_closed' }] } },
  { id: 'event-other-path-unblock', finding: 'H25', what: 'ARQ-05: blocked → guide etiquetada con robot.follow_lost (lo emite updateFollowing)', edits: [{ file: 'ARQ-05-robot-fsm.mmd', from: 'blocked --> guide : automática · step() · robot.unblocked', to: 'blocked --> guide : automática · step() · robot.follow_lost' }], expect: ['R-3'],
    before: { edits: [{ file: 'ARQ-05-robot-fsm.mmd', from: 'blocked --> guide : step() · robot.unblocked', to: 'blocked --> guide : step() · robot.follow_lost' }] } },
  { id: 'swapped-c09-qualifiers', finding: 'H25', what: 'ARQ-06: route y screen_choice intercambiados en las respuestas C09 desde welcome', edits: [{ file: 'ARQ-06-panel-fsm.mmd', from: 'welcome --> confirm : C09 wizardRespond() route', to: 'welcome --> confirm : C09 wizardRespond() screen_choice' }, { file: 'ARQ-06-panel-fsm.mmd', from: 'welcome --> choose : C09 wizardRespond() screen_choice', to: 'welcome --> choose : C09 wizardRespond() route' }], expect: ['K-3'],
    before: { edits: [{ file: 'ARQ-06-panel-fsm.mmd', from: 'welcome --> confirm : C09 wizardRespond() route', to: 'welcome --> confirm : C09 wizardRespond() screen_choice' }, { file: 'ARQ-06-panel-fsm.mmd', from: 'welcome --> choose : C09 wizardRespond() screen_choice', to: 'welcome --> choose : C09 wizardRespond() route' }] } },
  { id: 'swapped-outcomes', finding: 'H25', what: 'ARQ-09: desenlaces intercambiados entre el cierre automático y el abandono', edits: [{ file: 'ARQ-09-session-lifecycle.mmd', from: 'step() · success_independent o success_assisted ·', to: 'step() · abandoned ·' }, { file: 'ARQ-09-session-lifecycle.mmd', from: 'con el intento abierto · abandoned ·', to: 'con el intento abierto · success_independent o success_assisted ·' }], expect: ['A-3'],
    before: { edits: [{ file: 'ARQ-09-session-lifecycle.mmd', from: 'step() · success_independent o success_assisted ·', to: 'step() · abandoned ·' }, { file: 'ARQ-09-session-lifecycle.mmd', from: 'o reinicio · abandoned ·', to: 'o reinicio · success_independent o success_assisted ·' }] } },
  { id: 'automatic-not-marked', finding: 'H25', what: 'ARQ-05: guide → blocked (la hace step()) sin la marca «automática»', edits: [{ file: 'ARQ-05-robot-fsm.mmd', from: 'guide --> blocked : automática · step()', to: 'guide --> blocked : step()' }], expect: ['R-3'], before: 'n/a' },
  { id: 'api-only-rows-missing', finding: 'H27', what: 'ARQ-OBS-1 sin las dos transiciones de C09 (openDestinations() sin botón)', doc: [{ file: DOC, from: /^\| `welcome` → `choose` \(C09\) .*\n/m, to: '' }, { file: DOC, from: /^\| `idle` → `interact` \(C09\) .*\n/m, to: '' }], expect: ['X-1'], before: { asIs: true } },
  { id: 'api-only-wrong-row', finding: 'H27', what: 'ARQ-OBS-1: el método de una transición escrito en la fila de otra', doc: [{ file: DOC, from: '| `choose` → `guiding` | `resumeRobot()` |', to: '| `choose` → `guiding` | `stopRobot()` |' }], expect: ['X-1'],
    before: { doc: [{ file: DOC, from: '| `choose` → `guiding` | `resumeRobot()` |', to: '| `choose` → `guiding` | `stopRobot()` |' }] } },
  { id: 'bare-name-missing', finding: 'H28', what: 'ARQ-01: componente PatrolPanel (sin paréntesis) que no existe', edits: [{ file: 'ARQ-01-general.mmd', from: 'RobotConceptsApp · D-024', to: 'RobotConceptsApp · PatrolPanel · D-024' }], expect: ['N-7'],
    before: { edits: [{ file: 'ARQ-01-general.mmd', from: 'RobotConceptsApp · D-024', to: 'RobotConceptsApp · PatrolPanel · D-024' }] } },
  { id: 'glob-path-no-match', finding: 'H28', what: 'ARQ-03: «src/data/*.json», que no corresponde a ningún archivo (los JSON están en subcarpetas)', edits: [{ file: 'ARQ-03-information-flow.mmd', from: 'src/data/**/*.json', to: 'src/data/*.json' }], expect: ['N-6'], before: { asIs: true } },
  { id: 'wrong-block', finding: 'H04', what: 'ARQ-13: la inspección (C01) atribuida al bloque 9', edits: [{ file: 'ARQ-13-cases.mmd', from: 'no en 8a91a40, desde el bloque 8"| INS', to: 'no en 8a91a40, desde el bloque 9"| INS' }], expect: ['C-2'], before: { asIs: true } },
  { id: 'solo-7976663', finding: 'H04', what: 'ARQ-13: vuelve la afirmación «solo 7976663» para C09', edits: [{ file: 'ARQ-13-cases.mmd', from: 'Implementado · no en 8a91a40, desde el bloque 9"| OPE', to: 'Implementado · solo 7976663"| OPE' }], expect: ['C-3', 'C-4'], before: { asIs: true } },
  { id: 'old-deceleration', finding: 'H01', what: 'ARQ-08: «frena a 1,0 m/s²» en lugar del perfil de llegada de 0,5 m/s²', edits: [{ file: 'ARQ-08-kinematics-following.mmd', from: 'acelera a 0,5 m/s² · al llegar frena con el perfil brake: 0,5 m/s²', to: 'acelera a 0,5 m/s² y frena a 1,0 m/s²' }], expect: ['F-1'], before: { asIs: true } },
  { id: 'old-web-lock', finding: 'H06', what: 'ARQ-04: «8 intentos de 250 ms» (son 9 intentos, 8 reintentos)', edits: [{ file: 'ARQ-04-windows.mmd', from: '9 intentos (8 reintentos cada 250 ms)', to: '8 intentos de 250 ms' }], expect: ['F-1'], before: { asIs: true } },
  { id: 'old-replay-schema', finding: 'H07', what: 'ARQ-12: la reproducción «exige session@0.1 o @0.2» (solo exige el prefijo)', edits: [{ file: 'ARQ-12-c10-replay.mmd', from: 'exige que schema empiece por airport-hri-lab/session@', to: 'exige session@0.1 o @0.2' }], expect: ['F-1'], before: { asIs: true } },
  { id: 'operator-receives-export', finding: 'H08', what: 'ARQ-03: «export» y «bye» llegan a un nodo «ResearcherApp · OperatorApp» (el operador no atiende «export»)', edits: [{ file: 'ARQ-03-information-flow.mmd', from: '  EX -->|"«export» · «bye»"| RV', to: '  EX -->|"«export» · «bye»"| RVO["ResearcherApp · OperatorApp"]' }], expect: ['P-5'], before: { asIs: true } },
];

const apply = (text: string, e: Edit) => { const out = text.replace(e.from, e.to); if (out === text) throw new Error(`la alteración no se aplicó: ${String(e.from)}`); return out; };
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
    const failed = existsSync(out) ? failedOf(out) : ['(sin resultado)'];
    const ok = c.expect.length === 0 ? r.status === 0 && failed.length === 0 : r.status === 1 && c.expect.every((id) => failed.includes(id)) && failed.every((id) => c.expect.includes(id));
    // ---- the verifier of 8b4ef35, on the diagrams of that version with the same defect (or as they were)
    let before: Record<string, unknown> | undefined;
    if (c.before === 'n/a') before = { applicable: false, note: 'requisito nuevo de D6: no existía en la versión anterior' };
    else if (c.before || c.id === 'control') {
      const b = c.before ?? {};
      const odir = abs(join(WORK, `${c.id}.before`)); cpSync(OLD_SRC, odir, { recursive: true });
      for (const e of b.edits ?? []) writeFileSync(join(odir, e.file), apply(readFileSync(join(odir, e.file), 'utf8'), e));
      let od = embed(readFileSync(join(OLD, DOC), 'utf8'), odir); for (const e of b.doc ?? []) od = apply(od, e);
      writeFileSync(OLD_TMP, od);
      const oout = abs(join(WORK, `${c.id}.before.json`));
      const br = runBefore('tools/docs/diagrams/verify-architecture.ts', ['--dir', odir, '--doc', TMP_DOC, '--out', oout]);
      const bfailed = existsSync(oout) ? failedOf(oout) : ['(sin resultado)'];
      before = { tool: `verify-architecture.ts en ${BEFORE}`, diagrams: b.asIs ? `los de ${BEFORE}, que ya contenían el defecto` : `los de ${BEFORE} con el mismo defecto`, exit: br.exit, failed: bfailed, passed: br.exit === 0, ok: br.exit === 0 };
    }
    const allOk = ok && (!before || before['applicable'] === false || before['ok'] === true);
    rows.push({ id: c.id, ...(c.finding ? { finding: c.finding } : {}), what: c.what, expected: c.expect, exit: r.status, failed, ok: allOk, ...(before ? { before } : {}) });
    console.log(`${allOk ? 'OK   ' : 'FALLA'} ${c.finding ? `[${c.finding}] ` : ''}${c.id.padEnd(26)} salida ${r.status} · fallan ${failed.join(', ') || '—'}${before ? ` · antes (${BEFORE}): ${before['applicable'] === false ? 'no aplicable' : `salida ${before['exit']}${(before['failed'] as string[]).length ? ` (${(before['failed'] as string[]).join(', ')})` : ''}`}` : ''}`);
  }
} finally { rmSync(abs(TMP_DOC), { force: true }); rmSync(OLD_TMP, { force: true }); }

// ---- H26 · explorer evidence: the not_started → open edge, as the explorer of 8b4ef35 records it and as it is observed now
const oldExplore = spawnSync('node', ['--no-warnings', join(OLD, 'tools/docs/diagrams/explore-mission.ts')], { cwd: OLD, encoding: 'utf8', maxBuffer: 1 << 26, env: { ...process.env, GIT_DIR: abs('.git'), GIT_WORK_TREE: OLD } });
const oldLine = (oldExplore.stdout.split('\n').find((l) => /not_started → open/.test(l)) ?? '').trim();
const nowEdge = exploreMission('ui').attempt.find((e) => e.from === 'not_started' && e.to === 'open');
const h26 = { finding: 'H26', before: { tool: `explore-mission.ts en ${BEFORE}`, line: oldLine, note: 'arista añadida sin observarla: «×1» con independencia de lo ejecutado' }, now: { methods: nowEdge?.byMethod ?? null, count: nowEdge?.count ?? 0 }, ok: /×1\b/.test(oldLine) && (nowEdge?.count ?? 0) > 1 && (nowEdge?.byMethod['acceptTask']?.configs.length ?? 0) === 6 };
console.log(`${h26.ok ? 'OK   ' : 'FALLA'} [H26] not_started → open: antes «${oldLine}» · ahora acceptTask ×${nowEdge?.count ?? 0} en ${nowEdge?.byMethod['acceptTask']?.configs.length ?? 0} configuraciones`);

const allOk = rows.every((r) => r.ok) && h26.ok;
writeFileSync(abs(OUT), JSON.stringify({ note: `Regresión negativa del verificador de arquitectura: cada caso introduce un único error en una copia de los diagramas (o del documento, con los diagramas incrustados) y exige salida 1 y exactamente las comprobaciones esperadas; el control sin cambios exige salida 0. Los casos D6 se ejecutan además con el verificador de ${BEFORE} (final de D5) sobre los diagramas de esa versión con el mismo defecto: «before.passed» registra que el defecto pasaba.`, cases: rows, explorer: h26, result: allOk ? 'REGRESIÓN OK' : 'REGRESIÓN FALLIDA' }, null, 2) + '\n');
record(OUT, { format: 'json', reproducibility: 'geometric', command: 'node --no-warnings tools/docs/validation/tests/architecture-diagrams.regression.ts', sources: ['tools/docs/validation/tests/architecture-diagrams.regression.ts', 'tools/docs/diagrams/verify-architecture.ts', 'tools/docs/diagrams/explore-mission.ts', 'tools/docs/lib/before.ts', DOC, { path: 'tools/docs/diagrams/verify-architecture.ts', ref: BEFORE }, { path: 'tools/docs/diagrams/explore-mission.ts', ref: BEFORE }] });
if (existsSync(abs(WORK))) rmSync(abs(WORK), { recursive: true, force: true });
console.log(allOk ? 'REGRESIÓN OK' : 'REGRESIÓN FALLIDA');
void execFileSync;
if (!allOk) process.exit(1);
