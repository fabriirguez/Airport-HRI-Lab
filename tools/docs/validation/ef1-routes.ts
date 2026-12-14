// F.2 · E-F1: why the route lengths recorded with proposal C (docs/floorplans/comparison/t4-p2-proposal-C.compiled.json,
// 2026-12-02, commit 33b6186) differ from those of the final version. The proposal tool of 33b6186 is run twice on the
// same plan (ckbTop = 43): as it was, and with ONLY src/sim/nav/astar.ts replaced by its version of 8a91a40, the commit that
// implemented D-022 (the path starts at the exact origin and ends at the exact goal, not at their cell centers). For each
// route it decomposes the D-022 length into the cell-center path plus the two end segments, and it checks:
//   - the run as it was reproduces the recorded figures;
//   - the run with the D-022 astar.ts gives the final figures of docs/technical/t4/data/navigation.json (A/B scenario);
//   - both runs expand the same cells, and D-022 length = center path + origin segment + goal segment;
//   - the plan of proposal C and the active floor plan v2 have the same geometry (they differ only in id, version, title,
//     description and therefore hash).
// The historical figures are not changed anywhere; this is the traceability of the difference.
// Writes docs/technical/validation/t4/ef1-routes.json. Exit 1 if any check fails.
// Usage: node --no-warnings tools/docs/validation/ef1-routes.ts
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { join, relative } from 'node:path';
import { beforeTree } from '../lib/before.ts';
import { abs } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';

const HIST = '33b6186', D022 = '8a91a40', OUT = 'docs/technical/validation/t4/ef1-routes.json';
const OLD = beforeTree(HIST), NEW = abs(`tools/docs/.cache/ef1-${HIST}-astar-${D022}`);
rmSync(NEW, { recursive: true, force: true }); cpSync(OLD, NEW, { recursive: true });
const astar = execFileSync('git', ['show', `${D022}:src/sim/nav/astar.ts`], { cwd: abs('.') });
writeFileSync(join(NEW, 'src/sim/nav/astar.ts'), astar);
// F.2 review (F2R-7): «only astar.ts» is checked exactly, on the two trees that are run (every file compared) and on the
// simulation code of the commit range (git diff --name-only over src/sim/, which also changed outside it: plan, scenario,
// tools/floorplan; the experiment does not use those changes, since it runs the tree of HIST)
const files = (d: string): string[] => readdirSync(d, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => relative(d, join(e.parentPath, e.name))).sort();
const treeDiff = [...new Set([...files(OLD), ...files(NEW)])].filter((f) => !existsSync(join(OLD, f)) || !existsSync(join(NEW, f)) || !readFileSync(join(OLD, f)).equals(readFileSync(join(NEW, f)))).sort();
const simDiff = execFileSync('git', ['diff', '--name-only', HIST, D022, '--', 'src/sim/'], { cwd: abs('.'), encoding: 'utf8' }).trim().split('\n').filter(Boolean);
const rangeDiff = execFileSync('git', ['diff', '--name-only', HIST, D022, '--', 'src/', 'tools/floorplan/'], { cwd: abs('.'), encoding: 'utf8' }).trim().split('\n').filter(Boolean);

type Build = { build: (y: number) => { plan: { floorplanHash: string } & Record<string, unknown>; scenario: { robotHome: { position: { x: number; y: number } } }; routes: Record<string, { robotM: number; passengerM: number }> } };
const old = (await import(join(OLD, 'tools/floorplan/proposal.ts'))) as Build, neu = (await import(join(NEW, 'tools/floorplan/proposal.ts'))) as Build;
const o = old.build(43), n = neu.build(43);
const recorded = JSON.parse(readFileSync(abs('docs/floorplans/comparison/t4-p2-proposal-C.compiled.json'), 'utf8')) as { ckbTop: number; routes: Record<string, { robotM: number; passengerM: number }>; floorplanHash: string };
const nav = JSON.parse(readFileSync(abs('docs/technical/t4/data/navigation.json'), 'utf8')) as { scenarios: { ab: { routes: Array<{ id: string; robot: { length: number }; passenger: { length: number } }> } } };
const final = Object.fromEntries(nav.scenarios.ab.routes.map((r) => [r.id, { robotM: r.robot.length, passengerM: r.passenger.length }]));

// decomposition with the two astar.ts on the same grids
const { buildGrid, DEFAULT_NAV_PARAMS } = await import(join(OLD, 'src/sim/nav/grid.ts'));
const { findPath: fOld } = await import(join(OLD, 'src/sim/nav/astar.ts')), { findPath: fNew } = await import(join(NEW, 'src/sim/nav/astar.ts'));
const { resolveDestinations } = await import(join(OLD, 'src/sim/world/scenario.ts'));
type P = { x: number; y: number }; type Path = { cells: unknown[]; points: P[]; length: number };
const plan = o.plan as never, rg = buildGrid(plan, DEFAULT_NAV_PARAMS), pg = buildGrid(plan, { footprintRadius: 0.25, clearance: 0 });
const rows: Array<Record<string, unknown>> = [];
for (const d of resolveDestinations(plan, o.scenario) as Array<{ counterId: string; waitZone: { robotStop: P; shape: { kind: string; cx: number; cy: number } } }>) {
  const centre = d.waitZone.shape.kind === 'circle' ? { x: d.waitZone.shape.cx, y: d.waitZone.shape.cy } : d.waitZone.robotStop;
  for (const [who, g, from, to] of [['robot', rg, o.scenario.robotHome.position, d.waitZone.robotStop], ['passenger', pg, (o.plan as unknown as { start: { position: P } }).start.position, centre]] as const) {
    const a = fOld(g, from, to) as Path, b = fNew(g, from, to) as Path;
    const s0 = Math.hypot(from.x - a.points[0]!.x, from.y - a.points[0]!.y), s1 = Math.hypot(to.x - a.points.at(-1)!.x, to.y - a.points.at(-1)!.y);
    rows.push({ route: `${d.counterId} ${who}`, centrePathM: +a.length.toFixed(4), originSegmentM: +s0.toFixed(4), goalSegmentM: +s1.toFixed(4), sumM: +(a.length + s0 + s1).toFixed(4), d022PathM: +b.length.toFixed(4), sameCells: isDeepStrictEqual(a.cells, b.cells), decomposes: Math.abs(a.length + s0 + s1 - b.length) < 1e-9 });
  }
}
// the plan of proposal C against the active floor plan v2: geometry equal, metadata different
const active = JSON.parse(readFileSync(abs('src/data/floorplans/t4-p2-checkin.json'), 'utf8')) as Record<string, unknown>;
const META = new Set(['id', 'version', 'title', 'description', 'floorplanHash']);
const geom = (p: Record<string, unknown>) => Object.fromEntries(Object.entries(p).filter(([k]) => !META.has(k)));
const metaDiff = [...new Set([...Object.keys(active), ...Object.keys(o.plan)])].filter((k) => !isDeepStrictEqual(active[k], (o.plan as Record<string, unknown>)[k]));

const checks = [
  { id: 'historical-reproduced', ok: isDeepStrictEqual(o.routes, recorded.routes) && o.plan.floorplanHash === recorded.floorplanHash, detail: { run: o.routes, recorded: recorded.routes } },
  { id: 'd022-gives-final', ok: isDeepStrictEqual(n.routes, final), detail: { run: n.routes, navigationJson: final } },
  { id: 'same-plan-in-both-runs', ok: o.plan.floorplanHash === n.plan.floorplanHash, detail: o.plan.floorplanHash },
  { id: 'only-astar-changed', ok: isDeepStrictEqual(treeDiff, ['src/sim/nav/astar.ts']) && isDeepStrictEqual(simDiff, ['src/sim/nav/astar.ts']), detail: { filesThatDifferBetweenTheTwoTrees: treeDiff, srcSimChangedInRange: simDiff, srcAndToolsFloorplanChangedInRange: rangeDiff } },
  { id: 'decomposition', ok: rows.every((r) => r['sameCells'] === true && r['decomposes'] === true), detail: rows },
  { id: 'proposal-c-equals-active-geometry', ok: isDeepStrictEqual(geom(active), geom(o.plan as Record<string, unknown>)) && metaDiff.every((k) => META.has(k)), detail: { differingFields: metaDiff, activeHash: active['floorplanHash'], proposalHash: o.plan.floorplanHash } },
];
const ok = checks.every((c) => c.ok);
writeFileSync(abs(OUT), JSON.stringify({ note: `E-F1: the route lengths of proposal C (${HIST}) and of the final version. Same plan and same cells; the final lengths add the two segments that D-022 (${D022}, src/sim/nav/astar.ts) introduced between the exact origin and goal and the centers of their cells. The historical figures are kept as recorded.`, historicalCommit: HIST, d022Commit: D022, checks, passed: ok }, null, 2) + '\n');
record(OUT, { format: 'json', reproducibility: 'geometric', command: 'node --no-warnings tools/docs/validation/ef1-routes.ts', sources: ['tools/docs/validation/ef1-routes.ts', 'docs/floorplans/comparison/t4-p2-proposal-C.compiled.json', 'docs/technical/t4/data/navigation.json', 'src/data/floorplans/t4-p2-checkin.json', { path: 'tools/floorplan/proposal.ts', ref: HIST }, { path: 'src/sim/nav/astar.ts', ref: HIST }, { path: 'src/sim/nav/astar.ts', ref: D022 }] });
if (existsSync(NEW)) rmSync(NEW, { recursive: true, force: true });
for (const c of checks) console.log(`${c.ok ? 'OK  ' : 'FAIL'} ${c.id}`);
for (const r of rows) console.log(`  ${String(r['route']).padEnd(16)} ${r['centrePathM']} + ${r['originSegmentM']} + ${r['goalSegmentM']} = ${r['sumM']} (D-022 path ${r['d022PathM']})`);
console.log(ok ? 'E-F1 EXPLAINED' : 'E-F1 NOT EXPLAINED');
if (!ok) process.exitCode = 1;
