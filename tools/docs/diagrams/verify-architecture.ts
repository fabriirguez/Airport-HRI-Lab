// D.2 · Verifies that the architecture diagrams (docs/technical/diagrams/architecture/ARQ-*.mmd) and docs/ARCHITECTURE.md
// describe the REAL code of the tagged version, and nothing else. Every check is computed from src/ (read only):
//   - layer dependencies (ARQ-02): import statements of every src file, value and type imports, external packages;
//   - state machines (ARQ-05 robot, ARQ-06 panel, ARQ-09 attempt): the edges observed driving the real MissionSim with the
//     panel's own buttons (explore-mission.ts, mode 'ui') must equal the diagram's edges; every method and event named on an
//     edge must have produced that edge; the transitions only the API accepts (mode 'api') must be listed in ARCHITECTURE.md;
//   - names: event types, channel message kinds («kind»), operator ops (op=…), ?view= values, called symbols (`name()`) and
//     src paths of every diagram must exist in the code; ARQ-04 must show every message kind and ARQ-11 every operator op;
//   - figures: each number printed in a diagram is recomputed from the code or the data (FACTS below);
//   - cases (ARQ-13): status of C01–C10 as in docs/TRACEABILITY.md §5 «Estado al cierre»; «solo 7976663» checked with git;
//   - ARCHITECTURE.md: each embedded ```mermaid block is byte-identical to its .mmd; links, anchors and #Lnn lines resolve.
// D6 (independent review of phase D): edge labels are checked LINE BY LINE — methods, events of the same code path and
// qualifiers (C09 response kind, attempt outcome) must have produced that edge; transitions made by step() must be marked
// «automática» and no other; the API-only transitions are computed per configuration and must equal the ARQ-OBS-1 rows;
// bare identifiers and src paths with wildcards are checked; «no en 8a91a40, desde el bloque N» is checked with git.
// Writes docs/technical/validation/architecture-verification.json. Exit 1 when any check fails.
// Usage: node --no-warnings tools/docs/diagrams/verify-architecture.ts [--dir <diagrams>] [--doc <md>] [--out <json>]
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { abs, git, SOURCE_TAG, sourceCommit } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';
import { checkMarkdownLinks } from '../lib/markdown.ts';
import { loadPlan, loadScenarios, loadWizardScript } from '../lib/sources.ts';
import { exploreMission, CONFIGS, type ObservedEdge } from './explore-mission.ts';
import { ROBOT_STATES, KIOSK_SCREENS, DEFAULT_MISSION_PARAMS, SESSION_SCHEMA, MissionSim } from '../../../src/sim/mission/mission.ts';
import { DEFAULT_ROBOT_MOTION, RobotController } from '../../../src/sim/robot/robotController.ts';
import { DEFAULT_PASSENGER } from '../../../src/sim/passenger/passengerController.ts';
import { buildGrid, DEFAULT_NAV_PARAMS } from '../../../src/sim/nav/grid.ts';
import { FAITHFUL_TEXT_VERSIONS } from '../../../src/sim/replay/replay.ts';
import { STALE_MS } from '../../../src/apps/shared/session.ts';
import { CHANNEL_NAME, PASSENGER_LOCK } from '../../../src/apps/shared/channel.ts';

const arg = (k: string) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : undefined; };
// --dir / --doc / --out let the regression check altered copies; only the default output is recorded in the manifest
const DIR = arg('--dir') ?? 'docs/technical/diagrams/architecture', DOC = arg('--doc') ?? 'docs/ARCHITECTURE.md', OUT = arg('--out') ?? 'docs/technical/validation/architecture-verification.json';
type Check = { id: string; diagram: string; claim: string; ok: boolean; detail?: unknown };
const checks: Check[] = [];
const check = (id: string, diagram: string, claim: string, ok: boolean, detail?: unknown) => checks.push({ id, diagram, claim, ok, ...(detail === undefined ? {} : { detail }) });
const es = (n: number, d = 3) => String(Number(n.toFixed(d))).replace('.', ',');
const eqSet = (a: Iterable<string>, b: Iterable<string>) => { const A = [...new Set(a)].sort(), B = [...new Set(b)].sort(); return { ok: A.length === B.length && A.every((x, i) => x === B[i]), onlyDiagram: A.filter((x) => !B.includes(x)), onlyCode: B.filter((x) => !A.includes(x)) }; };

// ---------------------------------------------------------------- the code (tagged tree = working tree, invariants)
const SRC = git('ls-tree', '-r', '--name-only', SOURCE_TAG, 'src').split('\n').filter(Boolean);
const CODE = SRC.filter((f) => /\.(ts|tsx)$/.test(f));
const text: Record<string, string> = Object.fromEntries(CODE.map((f) => [f, readFileSync(abs(f), 'utf8')]));
const src = (f: string) => text[f] ?? readFileSync(abs(f), 'utf8');
const EVENT_TYPES = new Map<string, string>();
for (const t of Object.values(text)) for (const m of t.matchAll(/\.push\([^,]+,\s*'([a-z]+)',\s*'([a-z_]+\.[a-z_]+)'/g)) EVENT_TYPES.set(m[2]!, m[1]!);
const CHANNEL_KINDS = [...src('src/apps/shared/channel.ts').matchAll(/kind: '([a-z_]+)'/g)].map((m) => m[1]!);
const WIZARD_OPS = /WizardOp = ([^;]+);/.exec(src('src/apps/shared/channel.ts'))![1]!.match(/'([a-z_]+)'/g)!.map((s) => s.slice(1, -1));
const MOD_CMDS = /ModeratorCmd = ([^;]+);/.exec(src('src/apps/shared/channel.ts'))![1]!.match(/'([a-z_]+)'/g)!.map((s) => s.slice(1, -1));
const viewsAt = (main: string) => [...main.matchAll(/view === '([a-z-]+)'/g)].map((m) => m[1]!);
const VIEWS = viewsAt(src('src/main.tsx')), VIEWS_8A91A40 = viewsAt(git('show', '8a91a40:src/main.tsx'));
const OUTCOMES = /Outcome = ([^;]+);/.exec(src('src/sim/mission/mission.ts'))![1]!.match(/'([a-z_]+)'/g)!.map((s) => s.slice(1, -1));
const FIDELITY = /Fidelity = ([^;]+);/.exec(src('src/sim/replay/replay.ts'))![1]!.match(/'([a-z_]+)'/g)!.map((s) => s.slice(1, -1));
const RESPONSE_KINDS = /kind: z\.enum\(\[([^\]]+)\]\)/.exec(src('src/sim/wizard/script.ts'))![1]!.match(/'([a-z_]+)'/g)!.map((s) => s.slice(1, -1));
const QUALIFIERS = [...RESPONSE_KINDS, ...OUTCOMES];
const ALL_SRC = Object.values(text).join('\n');
const MERMAID_WORDS = new Set(['stateDiagram', 'sequenceDiagram', 'flowchart', 'subgraph']);
/** git pathspec-like glob, strict: `*` does not cross `/`, `**` does */
const globRe = (g: string) => new RegExp('^' + g.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*\//g, '(?:.*/)?').replace(/\*\*/g, '.*').replace(/(?<!\.)\*/g, '[^/]*') + '$');

/** Is `name` defined in src? function/class/const, a method with its body, or a property holding a function. */
const defIn = (t: string, name: string) => new RegExp(`\\b(?:function|class)\\s+${name}\\b|\\b(?:const|let)\\s+${name}\\b|^[ \\t]+(?:(?:private|public|protected|readonly|static|async|get|set)\\s+)*${name}\\s*\\([^\\n]*\\)[^\\n;]*\\{|\\b${name}\\s*:\\s*\\(`, 'm').test(t);
/** platform / library / arithmetic calls named in the diagrams: they must appear as calls in the given file */
const EXTERNAL_CALLS: Record<string, string> = { 'navigator.locks.request': 'src/apps/passenger/PassengerApp.tsx', parse: 'src/data/mission.ts', cos: 'src/sim/robot/robotController.ts', min: 'src/sim/robot/robotController.ts', abs: 'src/sim/robot/robotController.ts' };
function symbolDefined(token: string): { ok: boolean; where: string | null } {
  if (EXTERNAL_CALLS[token]) { const f = EXTERNAL_CALLS[token]!; return { ok: src(f).includes(`${token}(`), where: f }; }
  const parts = token.split('.'), name = parts.at(-1)!;
  if (parts.length > 1) {
    const owner = parts[0]!, file = CODE.find((f) => new RegExp(`\\b(?:class|const)\\s+${owner}\\b`).test(text[f]!));
    return { ok: !!file && defIn(text[file]!, name), where: file ?? null };
  }
  const file = CODE.find((f) => defIn(text[f]!, name));
  return { ok: !!file, where: file ?? null };
}

// ---------------------------------------------------------------- the diagrams
const files = readdirSync(abs(DIR)).filter((f) => /^ARQ-\d\d-.*\.mmd$/.test(f)).sort();
const D: Record<string, string> = Object.fromEntries(files.map((f) => [f.slice(0, 6), readFileSync(abs(join(DIR, f)), 'utf8')]));
check('D-0', '*', '13 diagramas ARQ-01…ARQ-13', files.length === 13 && Array.from({ length: 13 }, (_, i) => `ARQ-${String(i + 1).padStart(2, '0')}`).every((k) => D[k]), files);
const body = (k: string) => D[k]!.split('\n').filter((l) => !l.trim().startsWith('%%')).join('\n');

for (const [k, t0] of Object.entries(D)) {
  const t = body(k);
  const ev = [...t.matchAll(/(?<![\w.])(participant|robot|moderator|operator|system)\.[a-z_]+/g)].map((m) => m[0]);
  const badEv = ev.filter((e) => !EVENT_TYPES.has(e));
  check('N-1', k, 'cada tipo de evento nombrado existe en el código', badEv.length === 0, { named: [...new Set(ev)].length, unknown: badEv });
  const kinds = [...t.matchAll(/«([a-z_]+)»/g)].map((m) => m[1]!);
  const badK = kinds.filter((x) => !CHANNEL_KINDS.includes(x));
  check('N-2', k, 'cada «tipo» de mensaje es un kind de ChannelMsg', badK.length === 0, { named: [...new Set(kinds)], unknown: badK });
  const ops = [...t.matchAll(/\bop=([a-z_]+)/g)].map((m) => m[1]!);
  check('N-3', k, 'cada op= es un WizardOp', ops.every((o) => WIZARD_OPS.includes(o)), { named: [...new Set(ops)] });
  const views = [...t.matchAll(/\?view=([a-z-]+)/g)].map((m) => m[1]!);
  check('N-4', k, 'cada ?view= existe en src/main.tsx', views.every((v) => VIEWS.includes(v)), { named: [...new Set(views)], code: VIEWS });
  // `id(` followed by `[`, `(` or `"` is Mermaid node-shape syntax, not a call
  const calls = [...new Set([...t.matchAll(/(?<![\w.])([A-Za-z_][\w]*(?:\.[A-Za-z_][\w]*)*)\((?![\["(])/g)].map((m) => m[1]!))];
  const unresolved = calls.map((c) => ({ c, r: symbolDefined(c) })).filter((x) => !x.r.ok).map((x) => x.c);
  check('N-5', k, 'cada símbolo llamado (name()) está definido en src o es una llamada de plataforma registrada', unresolved.length === 0, { named: calls.length, unresolved });
  // D6: a path with wildcards must match at least one tracked file (until D5 it was cut at the `*`)
  const paths = [...new Set([...t0.matchAll(/\bsrc\/[\w./*-]*[\w*]/g)].map((m) => m[0]))];
  const missing = paths.filter((p) => (p.includes('*') ? !SRC.some((f) => globRe(p).test(f)) : !existsSync(abs(p))));
  check('N-6', k, 'cada ruta src/… existe (con comodines: corresponde al menos a un archivo)', missing.length === 0, { named: paths.length, missing });
  // D6: names written WITHOUT parentheses (components, functions, variables in camelCase / PascalCase) must exist in src
  const bare = [...new Set([...t.matchAll(/(?<![\w.\/-])([A-Za-z_$]*[a-z][A-Z][A-Za-z0-9_]*)(?![\w(])/g)].map((m) => m[1]!))].filter((x) => !MERMAID_WORDS.has(x));
  const unknownBare = bare.filter((x) => !new RegExp(`\\b${x.replace(/\$/g, '\\$')}\\b`).test(ALL_SRC));
  check('N-7', k, 'cada nombre de código sin paréntesis existe en src', unknownBare.length === 0, { named: bare.length, unknown: unknownBare });
}

// ---------------------------------------------------------------- figures (each printed value recomputed)
const plan = loadPlan(), scen = loadScenarios(), script = loadWizardScript();
const rg = buildGrid(plan, DEFAULT_NAV_PARAMS), pg = buildGrid(plan, DEFAULT_MISSION_PARAMS.passengerNav);
const P = DEFAULT_MISSION_PARAMS, M = DEFAULT_ROBOT_MOTION, F = P.following, C = P.collisions;
const block = P.robotNav.footprintRadius + P.passengerNav.footprintRadius + C.frontMargin;
const has = (f: string, re: RegExp) => re.test(src(f));
// D6: deceleration MEASURED with the real RobotController (fixed 50 ms steps, straight 20 m path): the median rate while
// braking to arrive, the largest rate of that approach, and the rate after pause(). Measurement tolerance ±0.05 m/s²
// (10 % of accel) for the median of a discrete profile, fixed before measuring.
const decel = (() => {
  const dt = 0.05, rc = new RobotController({ x: 0, y: 0 }, 0); rc.setPath([{ x: 0, y: 0 }, { x: 20, y: 0 }]);
  const rates: number[] = []; let v0 = 0;
  for (let i = 0; i < 2000 && rc.state === 'moving'; i++) { rc.step(dt); if (rc.speed < v0 - 1e-9 && rc.state === 'moving') rates.push((v0 - rc.speed) / dt); v0 = rc.speed; }
  const sorted = [...rates].sort((a, b) => a - b), median = sorted[Math.floor(sorted.length / 2)] ?? NaN;
  const rp = new RobotController({ x: 0, y: 0 }, 0); rp.setPath([{ x: 0, y: 0 }, { x: 50, y: 0 }]); for (let i = 0; i < 80; i++) rp.step(dt);
  const vBefore = rp.speed; rp.pause(); rp.step(dt);
  return { arrivalMedian: Number(median.toFixed(3)), arrivalMax: Number(Math.max(...rates).toFixed(3)), pausedRate: Number(((vBefore - rp.speed) / dt).toFixed(3)), samples: rates.length };
})();
const acquire = Number(/tryAcquire\((\d+)\);/.exec(src('src/apps/passenger/PassengerApp.tsx'))?.[1] ?? NaN);
const PA = 'src/apps/passenger/PassengerApp.tsx', RC = 'src/sim/robot/robotController.ts';
const sample = new MissionSim(plan, scen.ab, {}, P, { wall: () => '2026-12-12T00:00:00.000Z', real: () => 0 });
const exportKeys = Object.keys(sample.exportSession()).join(' · '), eventKeys = Object.keys(sample.events()[0]!).join(' · ');
const actorCount = (a: string) => [...EVENT_TYPES.values()].filter((x) => x === a).length;
const FACTS: Array<[string, string, boolean]> = [
  ['ARQ-07', `${es(plan.width)} × ${es(plan.height)} m`, true], ['ARQ-07', `${plan.elements.length} elementos`, true], ['ARQ-07', `celda ${es(plan.cellSize)} m`, true],
  ['ARQ-07', `${rg.cols} × ${rg.rows} celdas`, rg.cols === pg.cols && rg.rows === pg.rows],
  ['ARQ-07', `inflation ${es(rg.inflation)} m`, true], ['ARQ-07', `huella ${es(DEFAULT_NAV_PARAMS.footprintRadius)} + holgura ${es(DEFAULT_NAV_PARAMS.clearance)} + media diagonal ${es(rg.discretisationMargin)}`, true],
  ['ARQ-07', `inflation ${es(pg.inflation)} m`, true], ['ARQ-07', `huella ${es(P.passengerNav.footprintRadius)} + holgura ${es(P.passengerNav.clearance)} + media diagonal ${es(pg.discretisationMargin)}`, true],
  ['ARQ-07', 'checkinId', scen.facturacion.checkinId !== undefined && scen.ab.checkinId === undefined],
  ['ARQ-08', `${es(DEFAULT_PASSENGER.walkSpeed)} m/s · giro ${es(DEFAULT_PASSENGER.turnRate)} rad/s`, true],
  ['ARQ-08', 'MissionSim.step(0,05 s)', has(PA, /const DT = 0\.05;/)], ['ARQ-03', 'step(0,05 s)', has(PA, /const DT = 0\.05;/)],
  ['ARQ-08', `samplePose() cada ${P.poseIntervalMs} ms`, true], ['ARQ-10', `cada ${P.poseIntervalMs} ms (${1000 / P.poseIntervalMs} Hz)`, true],
  ['ARQ-08', 'como máximo π/2 rad/s', M.turnRate === Math.PI / 2],
  ['ARQ-08', `mínimo de ${es(M.cruiseSpeed, 1).replace(/^1$/, '1,0')} m/s × turnFactor`, true], ['ARQ-08', 'nunca menor que 0,2', has(RC, /Math\.max\(0\.2, Math\.cos\(Math\.min\(Math\.abs\(err\), Math\.PI \/ 2\)\)\)/)],
  ['ARQ-08', `raíz de 2 × ${es(M.accel)} × (distancia restante − ${es(M.arriveTolerance * 0.5)})`, has(RC, /Math\.sqrt\(2 \* this\.params\.accel \* Math\.max\(0, remaining - this\.params\.arriveTolerance \* 0\.5\)\)/)],
  ['ARQ-08', `acelera a ${es(M.accel)} m/s² · al llegar frena con el perfil brake: ${es(M.accel)} m/s²`, Math.abs(decel.arrivalMedian - M.accel) <= 0.05],
  ['ARQ-08', `la velocidad baja como mucho ${es(M.accel * 2, 1).replace(/^1$/, '1,0')} m/s² por segundo`, has(RC, /this\.params\.accel \* 2 \* dt/) && decel.arrivalMax <= M.accel * 2 + 1e-6 && Math.abs(decel.pausedRate - M.accel * 2) <= 1e-6],
  ['ARQ-08', 'si lo rechaza, la velocidad pasa a 0 en ese paso', has(RC, /this\.moveRefused = true; this\.speed = 0;/)],
  ['ARQ-08', `a menos de ${es(block)} m`, true], ['ARQ-08', `o de ${es(block + C.releaseMargin)} m si ya está bloqueado`, true],
  ['ARQ-08', `a ${es(M.arriveTolerance)} m por debajo de 0,05 m/s`, has(RC, /this\.speed < 0\.05/)],
  ['ARQ-08', `mayor que ${es(F.lostDistance)} m durante ${es(F.lostSeconds)} s`, true], ['ARQ-08', `${es(F.recoverDistance)} m o menos durante ${es(F.recoverSeconds)} s`, true],
  ['ARQ-08', `se aleja de nuevo de ${es(F.recoverDistance)} m`, true], ['ARQ-05', `(${es(F.recoverDistance)} m durante ${es(F.recoverSeconds)} s)`, true],
  ['ARQ-06', `más de ${es(P.kioskRange)} m`, true],
  ['ARQ-04', `${acquire + 1} intentos (${acquire} reintentos cada 250 ms)`, has(PA, /if \(left > 0\) window\.setTimeout\(\(\) => tryAcquire\(left - 1\), 250\)/)],
  ['ARQ-04', `STALE_MS = ${STALE_MS} ms`, true], ['ARQ-04', CHANNEL_NAME, true], ['ARQ-04', PASSENGER_LOCK.split('/')[1]!, true],
  ['ARQ-04', 'cada 100 ms como mínimo', has(PA, /now - lastPub\.current < 100\)/)], ['ARQ-03', 'cada 100 ms como mínimo', has(PA, /now - lastPub\.current < 100\)/)],
  ['ARQ-04', 'lotes de 100 ms', has(PA, /setTimeout\(flushNow, 100\)/)], ['ARQ-03', 'lotes de 100 ms', has(PA, /setTimeout\(flushNow, 100\)/)],
  ['ARQ-03', 'temporizador de 100 ms', has(PA, /\}, 100\);\n\s*return \(\) => window\.clearInterval\(iv\)/)],
  ['ARQ-09', 'permanece 3 s', plan.waitZones.every((w) => w.dwellSeconds === 3) && has('src/sim/mission/mission.ts', /dwellSeconds \?\? 3\) \* 1000/)],
  ['ARQ-10', SESSION_SCHEMA, true], ['ARQ-10', exportKeys, true], ['ARQ-10', eventKeys, true],
  ...(['participant', 'robot', 'moderator', 'operator', 'system'] as const).map((a): [string, string, boolean] => ['ARQ-10', `${a} · ${actorCount(a)} tipos`, true]),
  ['ARQ-10', '_eventos.csv · origin = actor', has('src/sim/export/csv.ts', /_eventos\.csv/) && has('src/sim/export/csv.ts', /origin: e\.actor/)],
  ['ARQ-10', '_poses.csv · origin = sim', has('src/sim/export/csv.ts', /_poses\.csv/) && has('src/sim/export/csv.ts', /origin: 'sim'/)],
  ['ARQ-10', '_intentos.csv · origin = derived', has('src/sim/export/csv.ts', /_intentos\.csv/) && has('src/sim/export/csv.ts', /origin: 'derived'/)],
  ['ARQ-10', '_turnos.csv · origin = operator · solo C09', has('src/sim/export/csv.ts', /control === 'wizard'\) files\.push\(\{ name: `\$\{base\}_turnos\.csv`/) && has('src/sim/export/csv.ts', /origin: 'operator'/)],
  ['ARQ-11', `(${script.categories.map((c) => c.id).join(', ')})`, true], ['ARQ-11', `guion ${script.id}`, true],
  ['ARQ-12', `${FAITHFUL_TEXT_VERSIONS.join(' y ')}`, true], ['ARQ-12', FIDELITY.join(' · '), true],
  ['ARQ-12', 'velocidad ×0,5 ×1 ×2 ×4', has('src/apps/replay/ReplayApp.tsx', /const SPEEDS = \[0\.5, 1, 2, 4\];/)],
  ['ARQ-12', 'exige que schema empiece por airport-hri-lab/session@', has('src/apps/replay/ReplayApp.tsx', /s\.schema\.startsWith\('airport-hri-lab\/session@'\)/)],
  ['ARQ-13', `${(src('src/apps/inspect/stateCatalogue.ts').match(/id: 'ST-/g) ?? []).length} estados`, true],
  ['ARQ-13', 'guion c09-v2', script.id === 'c09-v2'],
];
for (const [k, txt, ok] of FACTS) check('F-1', k, `«${txt}» aparece y coincide con el código`, ok && body(k).includes(txt), { text: txt, codeCondition: ok, inDiagram: body(k).includes(txt) });

// ---------------------------------------------------------------- ARQ-02 · layer dependencies
const layerOf = (p: string) => (p === 'src/main.tsx' ? 'main' : /^src\/(\w+)/.exec(p)?.[1] ?? p);
const codeEdges: Record<string, { value: number; type: number }> = {}, codeExt: Record<string, number> = {};
for (const f of CODE) for (const m of text[f]!.matchAll(/^import\s+(type\s+)?[^;]*?from\s+['"]([^'"]+)['"]/gm)) {
  const spec = m[2]!, from = layerOf(f);
  if (spec.startsWith('.')) {
    const to = normalize(join(dirname(f), spec)), L = layerOf(to);
    if (L === from) continue;
    const e = (codeEdges[`${from}->${L}`] ??= { value: 0, type: 0 }); if (m[1]) e.type++; else e.value++;
  } else { const pkg = spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]!; codeExt[`${from}->${pkg}`] = (codeExt[`${from}->${pkg}`] ?? 0) + 1; }
}
const extName = Object.fromEntries([...D['ARQ-02']!.matchAll(/%% ext (\w+) = (\S+)/g)].map((m) => [m[1]!, m[2]!]));
const diaEdges: Record<string, { value: number; type: number }> = {}, diaExt: Record<string, number> = {};
for (const m of body('ARQ-02').matchAll(/(\w+) -->\|"(\d+) valor · (\d+) tipo"\| (\w+)/g)) diaEdges[`${m[1]}->${m[4]}`] = { value: Number(m[2]), type: Number(m[3]) };
for (const m of body('ARQ-02').matchAll(/(\w+) -\.->\|"(\d+)"\| (\w+)/g)) diaExt[`${m[1]}->${extName[m[3]!] ?? m[3]}`] = Number(m[2]);
const e1 = eqSet(Object.entries(diaEdges).map(([k, v]) => `${k} ${v.value}/${v.type}`), Object.entries(codeEdges).map(([k, v]) => `${k} ${v.value}/${v.type}`));
check('L-1', 'ARQ-02', 'aristas entre capas = sentencias import reales (valor/tipo)', e1.ok, e1);
const e2 = eqSet(Object.entries(diaExt).map(([k, v]) => `${k} ${v}`), Object.entries(codeExt).map(([k, v]) => `${k} ${v}`));
check('L-2', 'ARQ-02', 'dependencias externas por capa = imports reales', e2.ok, e2);
check('L-3', 'ARQ-02', 'src/sim no importa React, Three.js ni otras capas (solo zod)', Object.keys(codeEdges).every((k) => !k.startsWith('sim->')) && Object.keys(codeExt).filter((k) => k.startsWith('sim->')).every((k) => k === 'sim->zod'));

// ---------------------------------------------------------------- state machines vs the real mission
const ui = exploreMission('ui'), api = exploreMission('api');
type DEdge = { from: string; to: string; label: string };
const stateEdges = (k: string): DEdge[] => [...body(k).matchAll(/^\s*(\[\*\]|\w+)\s*-->\s*(\[\*\]|\w+)\s*(?::\s*(.*))?$/gm)].map((m) => ({ from: m[1]!, to: m[2]!, label: (m[3] ?? '').trim() }));
const notes = (k: string) => [...body(k).matchAll(/^\s*note [^:]+:\s*(.*)$/gm)].map((m) => m[1]!).join(' ');
function compareFsm(id: string, k: string, observed: ObservedEdge[], states: readonly string[], resetTo: string | null) {
  const edges = stateEdges(k).filter((e) => states.includes(e.from) && states.includes(e.to));
  const named = new Set(stateEdges(k).flatMap((e) => [e.from, e.to]).filter((s) => s !== '[*]' && states.includes(s)));
  const declared = new Set([...body(k).matchAll(/^\s*state "[^"]*" as (\w+)/gm)].map((m) => m[1]!));
  const foreign = stateEdges(k).flatMap((e) => [e.from, e.to]).filter((s) => s !== '[*]' && !states.includes(s) && !declared.has(s));
  check(`${id}-1`, k, 'los estados del diagrama son exactamente los del código', eqSet(named, states).ok && foreign.length === 0, { ...eqSet(named, states), foreign });
  // robot and panel: self-loops are not transitions, and the reset edges (to idle / welcome, without event) are covered by
  // the diagram's note (check -4); the attempt diagram draws every edge, including the reset of an unstarted attempt
  const resetOnly = (e: ObservedEdge) => e.methods.every((m) => m === 'resetAttempt');
  const obs = resetTo ? observed.filter((e) => e.from !== e.to && !(resetOnly(e) && e.to === resetTo)) : observed;
  const cmp = eqSet(edges.map((e) => `${e.from}->${e.to}`), obs.map((e) => `${e.from}->${e.to}`));
  check(`${id}-2`, k, 'aristas del diagrama = aristas observadas al ejecutar la misión real con los botones del panel', cmp.ok, cmp);
  // D6: each label LINE on its own (until D5 the lines of one pair were concatenated and the events were those of the
  // whole action batch): its methods produced the edge; its events were emitted by the same code path in the same
  // instant as the transition under one of those methods; its qualifiers were observed with those methods; a line
  // naming step() is marked «automática» and only those
  const methodsOf = (label: string) => [...label.matchAll(/([A-Za-z_]\w*)\(\)/g)].map((m) => m[1]!).filter((x) => x !== 'MissionSim');
  const bad: unknown[] = [];
  for (const e of edges) {
    const pair = `${e.from}->${e.to}`, o = obs.find((x) => `${x.from}->${x.to}` === pair); if (!o) continue;
    const methods = methodsOf(e.label);
    const events = [...e.label.matchAll(/(?<![\w.])(participant|robot|moderator|operator|system)\.[a-z_]+/g)].map((m) => m[0]);
    const quals = QUALIFIERS.filter((q) => new RegExp(`(?<![\\w])${q}(?![\\w])`).test(e.label));
    const seenE = new Set(methods.flatMap((m) => o.byMethod[m]?.events ?? [])), seenQ = new Set(methods.flatMap((m) => o.byMethod[m]?.qualifiers ?? []));
    const wrongM = methods.filter((m) => !o.byMethod[m]), wrongE = events.filter((x) => !seenE.has(x) && x !== 'robot.state_changed' && x !== 'robot.screen_changed'), wrongQ = quals.filter((q) => !seenQ.has(q));
    const auto = /(?<![\w])automática(?![\w])/.test(e.label), stepLine = methods.includes('step');
    const problems = [...(methods.length ? [] : ['la línea no nombra ningún método']), ...(auto !== stepLine ? [stepLine ? 'transición de step() sin marcar «automática»' : '«automática» en una transición que hace una acción'] : [])];
    if (wrongM.length || wrongE.length || wrongQ.length || problems.length) bad.push({ pair, line: e.label, wrongMethods: wrongM, wrongEvents: wrongE, wrongQualifiers: wrongQ, problems, observed: Object.fromEntries(methods.filter((m) => o.byMethod[m]).map((m) => [m, o.byMethod[m]])) });
  }
  // every method that produces the edge is named on one of its lines (reset edges of robot/panel: in the note)
  const notNamed = obs.flatMap((o) => { const named = new Set(edges.filter((e) => e.from === o.from && e.to === o.to).flatMap((e) => methodsOf(e.label))); return o.methods.filter((m) => !(resetTo && m === 'resetAttempt') && !named.has(m)).map((m) => `${o.from}->${o.to}: ${m}`); });
  check(`${id}-3`, k, 'cada línea de etiqueta: sus métodos producen la arista, sus eventos y calificadores salen del mismo camino de código, y «automática» marca exactamente las de step()', bad.length === 0, bad);
  check(`${id}-6`, k, 'las etiquetas nombran todos los métodos que producen cada arista', notNamed.length === 0, notNamed);
  if (resetTo) {
    const resets = observed.filter((e) => e.methods.includes('resetAttempt') && e.from !== e.to);
    check(`${id}-4`, k, `resetAttempt() lleva a ${resetTo} desde cualquier estado, sin evento de cambio (nota del diagrama)`, resets.every((e) => e.to === resetTo) && notes(k).includes('resetAttempt()'), resets.map((e) => `${e.from}->${e.to}`));
  }
}
const ATTEMPT = ['not_started', 'open', 'closed'] as const;
compareFsm('R', 'ARQ-05', ui.robot, ROBOT_STATES, 'idle');
compareFsm('K', 'ARQ-06', ui.kiosk, KIOSK_SCREENS, 'welcome');
compareFsm('A', 'ARQ-09', ui.attempt, ATTEMPT, null);
const fresh = sample.snapshot();
check('R-5', 'ARQ-05/06/09', 'estado inicial: robot idle, panel welcome, intento not_started', fresh.robot.state === 'idle' && fresh.kiosk === 'welcome' && fresh.attempt.status === 'not_started'
  && stateEdges('ARQ-05').some((e) => e.from === '[*]' && e.to === 'idle') && stateEdges('ARQ-06').some((e) => e.from === '[*]' && e.to === 'welcome'));
check('A-5', 'ARQ-09', 'los tres desenlaces del código aparecen y se observaron', OUTCOMES.every((o) => body('ARQ-09').includes(o)) && eqSet(ui.attempt.find((e) => e.from === 'open')?.outcomes ?? [], OUTCOMES).ok, { code: OUTCOMES, observed: ui.attempt.find((e) => e.from === 'open')?.outcomes });
const key = (e: ObservedEdge) => `${e.from}->${e.to}`;
// D6: API-only = (edge, method) observed with direct calls in a configuration where the interface never produced it — per
// configuration (until D5 the configurations were merged, which hid the C09 openDestinations() transitions)
type ApiOnly = { edge: string; method: string; configs: string[] };
const apiOnly: ApiOnly[] = [];
for (const kind of ['robot', 'kiosk', 'attempt'] as const) for (const e of api[kind]) {
  if (e.from === e.to) continue;
  for (const [m, o] of Object.entries(e.byMethod)) {
    const u = ui[kind].find((x) => key(x) === key(e))?.byMethod[m], cs = o.configs.filter((c) => !u?.configs.includes(c));
    if (cs.length) apiOnly.push({ edge: key(e), method: m, configs: cs });
  }
}
const doc = existsSync(abs(DOC)) ? readFileSync(abs(DOC), 'utf8') : '';
const obsSection = doc.split('**ARQ-OBS-1')[1]?.split('\n\n').slice(0, 3).join('\n\n') ?? '';
const obsRows = [...obsSection.matchAll(/^\| `(\w+)` → `(\w+)`( \(C09\))? \| `(\w+)\(\)` \|/gm)].map((m) => ({ edge: `${m[1]}->${m[2]}`, method: m[4]!, c09: !!m[3] }));
const C09_ID = CONFIGS.find((c) => c.wizard)!.id;
const xs = eqSet(obsRows.map((r) => `${r.edge} ${r.method}`), apiOnly.map((a) => `${a.edge} ${a.method}`));
const c09Mismatch = obsRows.filter((r) => { const a = apiOnly.find((x) => x.edge === r.edge && x.method === r.method); return a && (a.configs.length === 1 && a.configs[0] === C09_ID) !== r.c09; });
check('X-1', DOC, 'las filas de ARQ-OBS-1 son exactamente las transiciones que solo admite la API (por configuración), con «(C09)» cuando solo ocurren en C09', xs.ok && obsRows.length > 0 && c09Mismatch.length === 0, { ...xs, c09Mismatch, apiOnly });

// ---------------------------------------------------------------- coverage of the protocol and of the C09 turn
const kinds4 = [...body('ARQ-04').matchAll(/«([a-z_]+)»/g)].map((m) => m[1]!);
check('P-1', 'ARQ-04', 'ARQ-04 muestra los nueve kinds de ChannelMsg', eqSet(kinds4, CHANNEL_KINDS).ok, eqSet(kinds4, CHANNEL_KINDS));
check('P-2', 'ARQ-04', 'ARQ-04 nombra las cuatro órdenes del moderador', MOD_CMDS.every((c) => new RegExp(`\\b${c}\\b`).test(body('ARQ-04'))), MOD_CMDS);
const ops11 = [...body('ARQ-11').matchAll(/\bop=([a-z_]+)/g)].map((m) => m[1]!);
check('P-3', 'ARQ-11', 'ARQ-11 muestra las siete operaciones del operador', eqSet(ops11, WIZARD_OPS).ok, eqSet(ops11, WIZARD_OPS));
// D6: who sends and who receives each «kind» — every view named as the SENDER of a message must post that kind in its source
// (`post({ kind: '…'`), and every view named as a RECEIVER must handle it (`m.kind === '…'`). Sequence diagrams: by the
// participant's component; flowcharts: by the components named in the node labels (a node naming two views requires both).
const appFile = (name: string) => CODE.find((f) => new RegExp(`export function ${name}\\(`).test(text[f]!));
const posts = (app: string, kind: string) => { const f = appFile(app); return !!f && new RegExp(`post\\(\\{ kind: '${kind}'`).test(text[f]!); };
const handles = (app: string, kind: string) => { const f = appFile(app); return !!f && new RegExp(`m\\.kind === '${kind}'`).test(text[f]!); };
const appsIn = (label: string) => [...new Set([...label.matchAll(/\b([A-Z]\w*App)\b/g)].map((m) => m[1]!))];
const roleProblems: string[] = []; let roleChecks = 0;
for (const [k] of Object.entries(D)) {
  const t = body(k);
  if (/^\s*sequenceDiagram/m.test(t)) {
    const part = Object.fromEntries([...t.matchAll(/^\s*(?:participant|actor) (\w+) as (.*)$/gm)].map((m) => [m[1]!, appsIn(m[2]!)]));
    for (const m of t.matchAll(/^\s*(\w+)-{1,2}>>(\w+): (.*)$/gm)) for (const kind of [...m[3]!.matchAll(/«([a-z_]+)»/g)].map((x) => x[1]!)) {
      for (const app of part[m[1]!] ?? []) { roleChecks++; if (!posts(app, kind)) roleProblems.push(`${k}: ${app} no envía «${kind}»`); }
      for (const app of part[m[2]!] ?? []) { roleChecks++; if (!handles(app, kind)) roleProblems.push(`${k}: ${app} no atiende «${kind}»`); }
    }
  } else if (/^\s*flowchart/m.test(t)) {
    // node labels are defined on their own line OR inline on an edge (`A -->|"…"| B["label"]`)
    const label = Object.fromEntries([...t.matchAll(/(?<![\w|])(\w+)\[\(?"([^"]*)"\)?\]/g)].map((m) => [m[1]!, m[2]!]));
    for (const m of t.matchAll(/^\s*(\w+)(?:\[\(?"[^"]*"\)?\])? -->\|"([^"]*)"\| (\w+)/gm)) for (const kind of [...m[2]!.matchAll(/«([a-z_]+)»/g)].map((x) => x[1]!)) {
      for (const app of appsIn(label[m[1]!] ?? '')) { roleChecks++; if (!posts(app, kind)) roleProblems.push(`${k}: ${app} no envía «${kind}»`); }
      for (const app of appsIn(label[m[3]!] ?? '')) { roleChecks++; if (!handles(app, kind)) roleProblems.push(`${k}: ${app} no atiende «${kind}»`); }
    }
  }
}
check('P-5', 'ARQ-03/04', 'cada vista nombrada como emisora de un mensaje lo envía en su código y cada receptora lo atiende', roleProblems.length === 0, { checked: roleChecks, problems: roleProblems });
const wizEv = [...EVENT_TYPES.keys()].filter((e) => e.startsWith('operator.') && e !== 'operator.command_rejected');
check('P-4', 'ARQ-11', 'ARQ-11 nombra los eventos del operador de un turno', wizEv.filter((e) => e !== 'operator.error').every((e) => body('ARQ-11').includes(e)), wizEv);

// ---------------------------------------------------------------- ARQ-13 · cases and versions
const trace = readFileSync(abs('docs/TRACEABILITY.md'), 'utf8').split(/^## \d+\. Estado al cierre/m)[1] ?? '';
const caseRows = Object.fromEntries([...trace.matchAll(/^\| (C\d\d) [^|]+\| ([^\n]+) \|$/gm)].map((m) => [m[1]!, m[2]!]));
const expected = (row: string) => (/\*\*Parcial\*\*/.test(row) ? 'Parcial' : /Fuera del simulador/.test(row) ? 'Fuera del simulador' : /Sin funciones específicas/.test(row) ? 'Sin funciones específicas' : 'Implementado');
const caseEdges = [...body('ARQ-13').matchAll(/^\s*(C\d\d) -->\|"([^"]+)"\| (\w+)/gm)].map((m) => ({ c: m[1]!, label: m[2]!, to: m[3]! }));
const caseBad = Object.entries(caseRows).filter(([c, row]) => !caseEdges.some((e) => e.c === c && e.label.startsWith(expected(row))));
check('C-1', 'ARQ-13', 'el estado de cada caso coincide con docs/TRACEABILITY.md §5 «Estado al cierre»', Object.keys(caseRows).length === 10 && caseBad.length === 0, { cases: Object.keys(caseRows), mismatches: caseBad.map(([c, r]) => ({ case: c, expected: expected(r) })) });
const nodeLabel = (id: string) => new RegExp(`^\\s*${id}\\["([^"]+)"\\]`, 'm').exec(body('ARQ-13'))?.[1] ?? '';
// D6: «no en 8a91a40, desde el bloque N» (until D5 «solo 7976663», which was wrong: these views were added in blocks 8–10,
// before the final version). Checked with git: the view is absent from 8a91a40/src/main.tsx, and the commit that ADDED the
// component file of the view is «Block N: …», an ancestor of the tag and not of 8a91a40.
const MAIN = src('src/main.tsx');
const fileOfView = (v: string) => { const comp = new RegExp(`view === '${v}' \\? <(\\w+) />`).exec(MAIN)?.[1]; const imp = comp ? new RegExp(`import \\{[^}]*\\b${comp}\\b[^}]*\\} from '\\./([^']+)'`).exec(MAIN)?.[1] : undefined; return imp ? `src/${imp}` : null; };
const addedIn = (f: string) => { const log = git('log', '--diff-filter=A', '--format=%h %s', SOURCE_TAG, '--', f).split('\n').filter(Boolean); const last = log.at(-1) ?? ''; const sha = last.split(' ')[0] ?? ''; let ancestorOf8a = true; try { git('merge-base', '--is-ancestor', sha, '8a91a40'); } catch { ancestorOf8a = false; } return { sha, subject: last.slice(sha.length + 1), block: Number(/^Block (\d+):/.exec(last.slice(sha.length + 1))?.[1] ?? NaN), ancestorOf8a }; };
const chrono = caseEdges.filter((e) => /no en 8a91a40, desde el bloque \d+/.test(e.label)).map((e) => { const view = /\?view=([a-z-]+)/.exec(nodeLabel(e.to))?.[1] ?? null, f = view ? fileOfView(view) : null, a = f ? addedIn(f) : null; return { case: e.c, view, file: f, claimedBlock: Number(/desde el bloque (\d+)/.exec(e.label)![1]), added: a }; });
check('C-2', 'ARQ-13', '«no en 8a91a40, desde el bloque N»: la vista no está en 8a91a40 y el commit que añadió su componente es del bloque N, posterior a 8a91a40', chrono.length > 0 && chrono.every((c) => c.view && VIEWS.includes(c.view) && !VIEWS_8A91A40.includes(c.view) && c.added && c.added.block === c.claimedBlock && !c.added.ancestorOf8a), { claims: chrono, views8a91a40: VIEWS_8A91A40 });
const newViews = VIEWS.filter((v) => !VIEWS_8A91A40.includes(v) && ['inspect', 'operator', 'replay'].includes(v));
check('C-3', 'ARQ-13', 'toda vista de un caso ausente en 8a91a40 lleva su bloque de origen', newViews.every((v) => chrono.some((c) => c.view === v)), newViews);
check('C-4', 'ARQ-13', 'ningún diagrama afirma «solo 7976663»', Object.keys(D).every((k) => !body(k).includes('solo 7976663')));

// ---------------------------------------------------------------- ARCHITECTURE.md
check('M-0', DOC, 'ARCHITECTURE.md existe', doc.length > 0);
const blocks = [...doc.matchAll(/<!-- (ARQ-\d\d) -->\n```mermaid\n([\s\S]*?)```/g)].map((m) => ({ k: m[1]!, def: m[2]! }));
check('M-1', DOC, 'los 13 diagramas están incrustados y son idénticos a sus .mmd', blocks.length === 13 && blocks.every((b) => D[b.k] === b.def), blocks.filter((b) => D[b.k] !== b.def).map((b) => b.k));
check('M-2', DOC, 'cada diagrama tiene su SVG generado', files.every((f) => existsSync(abs(join(DIR, f.replace(/\.mmd$/, '.svg'))))), files.filter((f) => !existsSync(abs(join(DIR, f.replace(/\.mmd$/, '.svg'))))));
const links = doc ? checkMarkdownLinks(DOC) : { links: 0, problems: [] };
check('M-3', DOC, 'enlaces, anclas y líneas de código de ARCHITECTURE.md resuelven', links.problems.length === 0, links);
const docEv = [...new Set([...doc.matchAll(/`((?:participant|robot|moderator|operator|system)\.[a-z_]+)`/g)].map((m) => m[1]!))];
check('M-4', DOC, 'cada tipo de evento citado en ARCHITECTURE.md existe', docEv.every((e) => EVENT_TYPES.has(e)), docEv.filter((e) => !EVENT_TYPES.has(e)));
const docPaths = [...new Set([...doc.matchAll(/`(src\/[\w./-]*[\w])`/g)].map((m) => m[1]!))];
check('M-5', DOC, 'cada ruta src/… citada en ARCHITECTURE.md existe', docPaths.every((p) => existsSync(abs(p))), docPaths.filter((p) => !existsSync(abs(p))));

// ---------------------------------------------------------------- result
const failed = checks.filter((c) => !c.ok);
const summarizeExp = (x: typeof ui) => ({ mode: x.mode, seed: x.seed, episodes: x.episodes, actionsPerEpisode: x.actionsPerEpisode, actions: x.actions, configs: x.configs.map((c) => c.id), eventTypesObserved: x.eventTypes.length, robot: x.robot.map((e) => ({ edge: key(e), byMethod: e.byMethod, count: e.count })), kiosk: x.kiosk.map((e) => ({ edge: key(e), byMethod: e.byMethod, count: e.count })), attempt: x.attempt.map((e) => ({ edge: key(e), byMethod: e.byMethod, count: e.count })) });
writeFileSync(abs(OUT), JSON.stringify({
  note: 'Verificación de los diagramas de arquitectura (ARQ-01…ARQ-13) y de docs/ARCHITECTURE.md contra el código de la versión etiquetada. Las máquinas de estados se comparan con las transiciones observadas al ejecutar la misión real (explore-mission.ts, semilla fija): modo ui = solo los botones que muestra el panel; modo api = los métodos públicos llamados en cualquier estado.',
  sourceTag: SOURCE_TAG, sourceCommit: sourceCommit(), eventTypes: EVENT_TYPES.size, channelKinds: CHANNEL_KINDS, wizardOps: WIZARD_OPS, views: VIEWS, views8a91a40: VIEWS_8A91A40,
  apiOnlyTransitions: apiOnly, deceleration: decel, exploration: { ui: summarizeExp(ui), api: summarizeExp(api) },
  checks, passed: checks.length - failed.length, failed: failed.length,
}, null, 2) + '\n');
if (OUT.startsWith('docs/')) record(OUT, { format: 'json', reproducibility: 'geometric', command: 'node --no-warnings tools/docs/diagrams/verify-architecture.ts', sources: [DOC, ...files.map((f) => join(DIR, f)), 'tools/docs/diagrams/verify-architecture.ts', 'tools/docs/diagrams/explore-mission.ts', 'docs/TRACEABILITY.md'] });
for (const c of failed) console.log('FALLA', c.id, c.diagram, c.claim, JSON.stringify(c.detail ?? '').slice(0, 600));
console.log(`${checks.length - failed.length}/${checks.length} comprobaciones · ${EVENT_TYPES.size} tipos de evento · transiciones solo API: ${apiOnly.map((x) => `${x.edge} [${x.method}] (${x.configs.length} conf.)`).join('; ') || '—'} · deceleración medida: llegada ${decel.arrivalMedian} m/s² (máx. ${decel.arrivalMax}), pausa ${decel.pausedRate}`);
if (failed.length) process.exit(1);
