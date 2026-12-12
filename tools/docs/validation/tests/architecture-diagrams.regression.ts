// D.2 · Negative regression of the architecture verifier (tools/docs/diagrams/verify-architecture.ts): each case copies the
// diagrams, introduces ONE error of the kind the verifier must reject — a transition or state that does not exist, a missing
// transition, a method that does not produce an edge, an unknown event, view, message or operator op, an invented call, a
// wrong figure, a wrong import count, a wrong case status, a broken code reference — and requires exit 1 with the expected
// check among the failures. The unmodified copy is the positive control (exit 0). Nothing under docs/ is modified (the
// altered document of the last case is a temporary file next to the real one, removed afterwards).
// Usage: node --no-warnings tools/docs/validation/tests/architecture-diagrams.regression.ts
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { abs, REPO } from '../../lib/env.ts';
import { record } from '../../lib/manifest.ts';

const SRC = 'docs/technical/diagrams/architecture', DOC = 'docs/ARCHITECTURE.md', WORK = 'tools/docs/.cache/arch-regression';
const OUT = 'docs/technical/validation/architecture-regression.json';
type Edit = { file: string; from: string | RegExp; to: string };
interface Case { id: string; what: string; edits?: Edit[]; doc?: Edit; expect: string[] }
const CASES: Case[] = [
  { id: 'control', what: 'copia sin cambios (control positivo)', expect: [] },
  { id: 'fsm-invented-edge', what: 'ARQ-05: transición idle → guide que no existe', edits: [{ file: 'ARQ-05-robot-fsm.mmd', from: '  arrived --> guide : requestGuide()\n', to: '  arrived --> guide : requestGuide()\n  idle --> guide : requestGuide()\n' }], expect: ['R-2'] },
  { id: 'fsm-missing-edge', what: 'ARQ-05: falta blocked → paused', edits: [{ file: 'ARQ-05-robot-fsm.mmd', from: /^ {2}blocked --> paused .*\n/m, to: '' }], expect: ['R-2'] },
  { id: 'fsm-invented-state', what: 'ARQ-05: estado patrol que no existe', edits: [{ file: 'ARQ-05-robot-fsm.mmd', from: '  arrived --> guide : requestGuide()\n', to: '  arrived --> guide : requestGuide()\n  idle --> patrol : step()\n' }], expect: ['R-1'] },
  { id: 'fsm-wrong-method', what: 'ARQ-05: arrived → guide atribuida a resumeRobot()', edits: [{ file: 'ARQ-05-robot-fsm.mmd', from: '  arrived --> guide : requestGuide()', to: '  arrived --> guide : resumeRobot()' }], expect: ['R-3'] },
  { id: 'panel-api-only-edge', what: 'ARQ-06: choose → guiding por resumeRobot() (solo la API la admite)', edits: [{ file: 'ARQ-06-panel-fsm.mmd', from: '  guiding --> arrived : step() · robot.arrived\n', to: '  guiding --> arrived : step() · robot.arrived\n  choose --> guiding : resumeRobot()\n' }], expect: ['K-2'] },
  { id: 'attempt-invented-edge', what: 'ARQ-09: closed → open que no existe', edits: [{ file: 'ARQ-09-session-lifecycle.mmd', from: '  not_started --> not_started', to: '  closed --> open : acceptTask()\n  not_started --> not_started' }], expect: ['A-2'] },
  { id: 'unknown-event', what: 'ARQ-06: robot.follow_lost cambiado por robot.follow_started', edits: [{ file: 'ARQ-06-panel-fsm.mmd', from: 'step() · robot.follow_lost', to: 'step() · robot.follow_started' }], expect: ['N-1', 'K-3'] },
  { id: 'unknown-message', what: 'ARQ-04: «hello» cambiado por «ping»', edits: [{ file: 'ARQ-04-windows.mmd', from: /«hello»/g, to: '«ping»' }], expect: ['N-2', 'P-1'] },
  { id: 'unknown-op', what: 'ARQ-11: op=debrief cambiado por op=finish', edits: [{ file: 'ARQ-11-c09-sequence.mmd', from: 'op=debrief', to: 'op=finish' }], expect: ['N-3', 'P-3'] },
  { id: 'unknown-view', what: 'ARQ-13: vista ?view=patrol', edits: [{ file: 'ARQ-13-cases.mmd', from: 'Teclado, foco, role=status', to: 'Teclado, foco, role=status ?view=patrol' }], expect: ['N-4'] },
  { id: 'invented-call', what: 'ARQ-01: llamada startPatrol() inexistente', edits: [{ file: 'ARQ-01-general.mmd', from: 'buildGrid() · findPath()', to: 'buildGrid() · findPath() · startPatrol()' }], expect: ['N-5'] },
  { id: 'wrong-figure', what: 'ARQ-08: umbral de pérdida 5 m en vez de 6 m', edits: [{ file: 'ARQ-08-kinematics-following.mmd', from: 'mayor que 6 m durante 2 s', to: 'mayor que 5 m durante 2 s' }], expect: ['F-1'] },
  { id: 'wrong-import-count', what: 'ARQ-02: apps → scene con 16 imports de valor', edits: [{ file: 'ARQ-02-layers.mmd', from: '"17 valor · 1 tipo"', to: '"16 valor · 1 tipo"' }], expect: ['L-1'] },
  { id: 'wrong-case-status', what: 'ARQ-13: C07 marcado como Implementado', edits: [{ file: 'ARQ-13-cases.mmd', from: '"Parcial · sin condición táctil ni notas con marca temporal"', to: '"Implementado · sin condición táctil ni notas con marca temporal"' }], expect: ['C-1'] },
  { id: 'wrong-version-claim', what: 'ARQ-13: C04 «solo 7976663» hacia ?view=researcher, que ya existe en 8a91a40', edits: [{ file: 'ARQ-13-cases.mmd', from: 'ResearcherApp<br/>sesión', to: 'ResearcherApp · ?view=researcher<br/>sesión' }, { file: 'ARQ-13-cases.mmd', from: '"Fuera del simulador · aporta el registro"', to: '"Fuera del simulador · aporta el registro · solo 7976663"' }], expect: ['C-2'] },
  { id: 'broken-code-line', what: 'ARCHITECTURE.md: requestGuide() enlazado a una línea que no lo contiene', doc: { file: DOC, from: '[`requestGuide()`](../src/sim/mission/mission.ts#L259)', to: '[`requestGuide()`](../src/sim/mission/mission.ts#L260)' }, expect: ['M-3'] },
];

const apply = (text: string, e: Edit) => {
  const out = typeof e.from === 'string' ? text.replace(e.from, e.to) : text.replace(e.from, e.to);
  if (out === text) throw new Error(`la alteración no se aplicó: ${String(e.from)}`);
  return out;
};
rmSync(abs(WORK), { recursive: true, force: true }); mkdirSync(abs(WORK), { recursive: true });
const rows: Array<{ id: string; what: string; expected: string[]; exit: number; failed: string[]; ok: boolean }> = [];
const tmpDoc = 'docs/ARCHITECTURE.regression-tmp.md';
try {
  for (const c of CASES) {
    const dir = join(WORK, c.id); cpSync(abs(SRC), abs(dir), { recursive: true });
    for (const e of c.edits ?? []) writeFileSync(abs(join(dir, e.file)), apply(readFileSync(abs(join(dir, e.file)), 'utf8'), e));
    let doc = DOC;
    if (c.doc) { writeFileSync(abs(tmpDoc), apply(readFileSync(abs(DOC), 'utf8'), c.doc)); doc = tmpDoc; }
    const out = join(WORK, `${c.id}.json`);
    let exit = 0;
    try { execFileSync('node', ['--no-warnings', 'tools/docs/diagrams/verify-architecture.ts', '--dir', dir, '--doc', doc, '--out', out], { cwd: REPO, stdio: 'ignore' }); } catch (e) { exit = (e as { status?: number }).status ?? -1; }
    if (c.doc) rmSync(abs(tmpDoc), { force: true });
    const res = JSON.parse(readFileSync(abs(out), 'utf8')) as { checks: Array<{ id: string; ok: boolean }> };
    const failed = [...new Set(res.checks.filter((x) => !x.ok).map((x) => x.id))].sort();
    // a diagram edit also makes its embedded copy in ARCHITECTURE.md differ (M-1): expected, and not what the case tests
    const ok = c.expect.length === 0 ? exit === 0 && failed.length === 0 : exit === 1 && c.expect.every((id) => failed.includes(id)) && failed.every((id) => c.expect.includes(id) || id === 'M-1');
    rows.push({ id: c.id, what: c.what, expected: c.expect, exit, failed, ok });
    console.log(`${ok ? 'OK   ' : 'FALLA'} ${c.id.padEnd(22)} salida ${exit} · fallan ${failed.join(', ') || '—'}`);
  }
} finally { rmSync(abs(tmpDoc), { force: true }); }
const allOk = rows.every((r) => r.ok);
writeFileSync(abs(OUT), JSON.stringify({ note: 'Regresión negativa del verificador de arquitectura: cada caso introduce un único error en una copia de los diagramas (o del documento) y exige salida 1 con la comprobación esperada; el control sin cambios exige salida 0. M-1 (copia incrustada distinta) acompaña a toda alteración de un diagrama.', cases: rows, result: allOk ? 'REGRESIÓN OK' : 'REGRESIÓN FALLIDA' }, null, 2) + '\n');
record(OUT, { format: 'json', reproducibility: 'geometric', command: 'node --no-warnings tools/docs/validation/tests/architecture-diagrams.regression.ts', sources: ['tools/docs/validation/tests/architecture-diagrams.regression.ts', 'tools/docs/diagrams/verify-architecture.ts', 'tools/docs/diagrams/explore-mission.ts', DOC] });
if (existsSync(abs(WORK))) rmSync(abs(WORK), { recursive: true, force: true });
console.log(allOk ? 'REGRESIÓN OK' : 'REGRESIÓN FALLIDA');
if (!allOk) process.exit(1);
