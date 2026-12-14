// F.3.3 · Full reproducibility check. Every generated resource of the manifest is produced again with the documented
// commands, in an ISOLATED worktree of the committed state (tools/docs/.cache/repro.noindex/tree, ignored by Git), never over the
// files of the main tree; then each output is compared with the committed one and classified:
//   - binary      identical SHA-256;
//   - metadata    PDF identical once its creation/modification dates and document ID are blanked, or text identical once
//                 ISO timestamps are blanked (same content, different generation time);
//   - pixels      PNG or JPEG whose decoded pixels are identical (lib/png.ts; JPEG decoded through sips to PNG), or PDF
//                 whose rasterization (sips) is identical;
//   - geometric   GLB with the same nodes and the same world boxes (≤ 1e-6 m), read from its own vertex data;
//   - differs     none of the above; the size of the difference is reported (share of differing samples, largest delta);
//   - not regenerated  the output was not rewritten by the run (its generator failed or does not write it there).
// F.3.1 (Codex review of F.3, F3R-11…F3R-14): only GENERATION metadata is blanked (the /Info dates and the trailer /ID of
// a PDF; generatedAt and builtAtUtc of a JSON document), every page of a PDF is counted and compared, the mesh nodes of a GLB
// are compared as a multiset (duplicates kept), and a .blend is equivalent only through the native inspection of the
// regenerated file itself (blender-inspect.ts runs after the Blender generators). Helpers in lib/compare.ts.
// In the MAIN tree the tool writes only docs/technical/validation/reproducibility.json and its manifest entry.
// Phases: --prepare (worktree at HEAD, npm ci at the root and in tools/docs, the caches outside Git copied: private release,
// verified against release.json, and the delivery build of 7976663), --run (the commands, in the documented order, one log
// each), --compare (writes docs/technical/validation/reproducibility.json in the MAIN tree). Without a phase, all three.
// Usage: node --no-warnings tools/docs/validation/reproducibility.ts [--prepare] [--run] [--compare]
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { abs, REPO, sha256File } from '../lib/env.ts';
import { entries, record } from '../lib/manifest.ts';
import { pixelDiff, pixelHash } from '../lib/png.ts';
import { blendEquivalent, compareGlbNodes, glbMeshNodes, jsonBlankGeneration, pdfBlankGeneration, pdfPages } from '../lib/compare.ts';

// «.noindex»: Spotlight does not index the folder (a worktree with two node_modules made the machine busy during F.3)
const BASE = 'tools/docs/.cache/repro.noindex', TREE = abs(`${BASE}/tree`), LOGS = abs(`${BASE}/logs`), OUT = 'docs/technical/validation/reproducibility.json';
const phases = ['--prepare', '--run', '--compare'].filter((p) => process.argv.includes(p));
const all = phases.length === 0, has = (p: string) => all || phases.includes(p);
const sh = (cmd: string, args: string[], cwd: string) => execFileSync(cmd, args, { cwd, encoding: 'utf8', maxBuffer: 1 << 28 }).trim();

// the documented order (TOOLS.md §7, robot/README.md «Regenerate», t4/README.md «How it is regenerated», phases D–F);
// the masks of the two Blender generators are normalized right after them (png-metadata.ts, F.3); Cycles with the samples
// recorded in the manifest for the committed renders (robot 128, T4 64, CPU)
const ROBOT_MASKS = ['front', 'leftSide', 'top'].map((v) => `docs/technical/validation/robot/blender_${v}_mask.png`);
const T4_MASKS = ['ab', 'facturacion'].map((v) => `docs/technical/validation/t4/blender_${v}_top_mask.png`);
const T4_SVGS = ['001', '002', '003', '004', '005', '006', '008', '009', '010', '011'].map((s) => `docs/technical/t4/sheets/T4-${s}.svg`).join(',');
const MMD = ['architecture/ARQ-01-general', 'architecture/ARQ-02-layers', 'architecture/ARQ-03-information-flow', 'architecture/ARQ-04-windows', 'architecture/ARQ-05-robot-fsm', 'architecture/ARQ-06-panel-fsm', 'architecture/ARQ-07-navigation', 'architecture/ARQ-08-kinematics-following', 'architecture/ARQ-09-session-lifecycle', 'architecture/ARQ-10-events-export', 'architecture/ARQ-11-c09-sequence', 'architecture/ARQ-12-c10-replay', 'architecture/ARQ-13-cases', 'robot-functional-architecture'];
export const COMMANDS: string[][] = [
  ['tools/docs/audit/verify-audit.ts'], ['tools/docs/sheet/template.ts'],
  ['tools/docs/robot/extract.ts'], ['tools/docs/robot/export-glb.ts'], ['tools/docs/robot/browser.ts'], ['tools/docs/robot/blender.ts', '--samples', '128'],
  ['tools/docs/validation/png-metadata.ts', '--normalize', ...ROBOT_MASKS], ['tools/docs/validation/robot-compare.ts'],
  ['tools/docs/robot/sheets.ts'], ['tools/docs/robot/dxf.ts'], ['tools/docs/robot/docs-md.ts'],
  ['tools/docs/t4/browser.ts'], ['tools/docs/t4/data.ts'], ['tools/docs/t4/blender.ts', '--samples', '64'], ['tools/docs/validation/png-metadata.ts', '--normalize', ...T4_MASKS],
  ['tools/docs/t4/blender.ts', '--bboxes-only'], ['tools/docs/t4/sheets.ts'], ['tools/docs/t4/docs-md.ts'], ['tools/docs/t4/release.ts'],
  ['tools/docs/validation/t4-compare.ts'],
  ...MMD.map((m) => ['tools/docs/diagrams/render-mermaid.ts', `docs/technical/diagrams/${m}.mmd`]),
  ['tools/docs/audit/floorplan-previews.ts', '--write', 'docs/floorplans/t4-p2-checkin-plan.png', 'docs/floorplans/t4-p2-checkin-routes.png', 'docs/floorplans/comparison/t4-p2-comparison.png'], ['tools/docs/audit/floorplan-previews.ts'],
  ['tools/docs/apps/captures.ts'], ['tools/docs/diagrams/verify-architecture.ts'], ['tools/docs/traceability/build-coverage.ts'],
  ['tools/docs/i18n/retext-json.ts'], ['tools/docs/readme/facts.ts'], ['tools/docs/readme/identity.ts'], ['tools/docs/readme/preview.ts'], ['tools/docs/readme/check-readme.ts'],
  ['tools/docs/validation/sheet-layout.ts'], ['tools/docs/validation/blender-inspect.ts'],
  ['tools/docs/validation/t4-compare.ts', '--blender-bboxes', 'docs/technical/validation/t4/blender_bboxes_from_blend.json', '--out', 'docs/technical/validation/t4/comparison-from-blend.json'],
  ['tools/docs/validation/ef1-routes.ts'], ['tools/docs/validation/robot-pdf-scale.ts'], ['tools/docs/validation/robot-pdf-scale.ts', '--sheets', T4_SVGS, '--out', 'docs/technical/validation/t4/pdf-scale.json'],
  ['tools/docs/validation/tests/gltf-validation.regression.ts'], ['tools/docs/validation/tests/hlr-chain.regression.ts'], ['tools/docs/validation/tests/pdf-scale.regression.ts'],
  ['tools/docs/validation/tests/t4-blender.regression.ts'], ['tools/docs/validation/tests/t4-integrity.regression.ts'], ['tools/docs/validation/tests/architecture-diagrams.regression.ts'],
  ['tools/docs/validation/tests/readme-evidence.regression.ts'], ['tools/docs/validation/tests/final-validation.regression.ts'],
  ['tools/docs/i18n/check-originals.ts'], ['tools/docs/validation/png-metadata.ts'], ['tools/docs/validation/references.ts'],
  // F.3.1 (F3R-5): the determinism check is a generator of the manifest too (determinism.json)
  ['tools/docs/validation/determinism.ts'],
];

if (has('--prepare')) {
  if (existsSync(TREE)) { spawnSync('git', ['worktree', 'remove', '--force', TREE], { cwd: REPO }); rmSync(TREE, { recursive: true, force: true }); }
  spawnSync('git', ['worktree', 'prune'], { cwd: REPO });
  mkdirSync(abs(BASE), { recursive: true });
  sh('git', ['worktree', 'add', '--detach', TREE, 'HEAD'], REPO);
  sh('npm', ['ci', '--no-audit', '--no-fund'], TREE); sh('npm', ['ci', '--no-audit', '--no-fund'], join(TREE, 'tools/docs'));
  for (const c of ['release', 'final-dist']) cpSync(abs(`tools/docs/.cache/${c}`), join(TREE, `tools/docs/.cache/${c}`), { recursive: true });
  const rel = JSON.parse(readFileSync(abs('docs/technical/models/t4/release.json'), 'utf8')) as { assets: Array<{ asset: string; sha256: string }> };
  for (const a of rel.assets) if (sha256File(join(TREE, 'tools/docs/.cache/release', a.asset)) !== a.sha256) throw new Error(`${a.asset}: the copied release asset differs from release.json`);
  writeFileSync(join(TREE, '..', 'prepared.json'), JSON.stringify({ commit: sh('git', ['rev-parse', 'HEAD'], TREE), at: new Date().toISOString() }, null, 2));
  console.log(`worktree ready at ${TREE} (${sh('git', ['rev-parse', '--short', 'HEAD'], TREE)})`);
}

if (has('--run')) {
  rmSync(LOGS, { recursive: true, force: true }); mkdirSync(LOGS, { recursive: true });
  const runs: Array<{ n: number; command: string; exit: number | null; seconds: number }> = [];
  const t0 = Date.now();
  COMMANDS.forEach((c, i) => {
    const s = Date.now(), r = spawnSync('node', ['--no-warnings', ...c], { cwd: TREE, encoding: 'utf8', maxBuffer: 1 << 28 });
    writeFileSync(join(LOGS, `${String(i + 1).padStart(2, '0')}.log`), `$ node --no-warnings ${c.join(' ')}\n${r.stdout ?? ''}\n${r.stderr ?? ''}\nexit ${r.status}\n`);
    runs.push({ n: i + 1, command: `node --no-warnings ${c.join(' ')}`, exit: r.status, seconds: Math.round((Date.now() - s) / 1000) });
    console.log(`${r.status === 0 ? 'OK  ' : 'FAIL'} ${String(i + 1).padStart(2)} ${c.join(' ').slice(0, 110)} · ${runs.at(-1)!.seconds} s`);
  });
  writeFileSync(join(TREE, '..', 'run.json'), JSON.stringify({ startedAt: new Date(t0).toISOString(), startedMs: t0, finishedAt: new Date().toISOString(), runs }, null, 2));
}

// ------------------------------------------------------------------ comparison
const tmp = abs(`${BASE}/raster`);
function raster(path: string, tag: string, width?: number): Buffer {
  mkdirSync(tmp, { recursive: true });
  const out = join(tmp, `${tag}.png`);
  execFileSync('sips', ['-s', 'format', 'png', ...(width ? ['--resampleWidth', String(width)] : []), path, '--out', out], { stdio: 'ignore' });
  return readFileSync(out);
}
type Row = { path: string; reproducibility: string; generator: string; regenerated: boolean; result: 'binary' | 'metadata' | 'pixels' | 'geometric' | 'differs' | 'not regenerated' | 'missing'; detail?: unknown };
function compare(path: string, startedMs: number): Omit<Row, 'reproducibility' | 'generator'> {
  const a = abs(path), b = join(TREE, path);
  if (!existsSync(b)) return { path, regenerated: false, result: 'missing' };
  const regenerated = statSync(b).mtimeMs >= startedMs;
  if (!regenerated) return { path, regenerated, result: 'not regenerated' };
  if (!existsSync(a)) return { path, regenerated, result: 'missing', detail: 'not in the main tree' };
  if (sha256File(a) === sha256File(b)) return { path, regenerated, result: 'binary' };
  const x = readFileSync(a), y = readFileSync(b), ext = path.split('.').pop()!.toLowerCase();
  if (ext === 'png') return pixelHash(x).sha256 === pixelHash(y).sha256 ? { path, regenerated, result: 'pixels' } : { path, regenerated, result: 'differs', detail: pixelDiff(x, y) };
  if (ext === 'jpg' || ext === 'jpeg') { const p = raster(a, 'a'), q = raster(b, 'b'); return pixelHash(p).sha256 === pixelHash(q).sha256 ? { path, regenerated, result: 'pixels' } : { path, regenerated, result: 'differs', detail: pixelDiff(p, q) }; }
  if (ext === 'pdf') {
    const pages = [pdfPages(x), pdfPages(y)];
    if (pages[0] !== pages[1]) return { path, regenerated, result: 'differs', detail: { pages } };
    const pa = pdfBlankGeneration(x), pb = pdfBlankGeneration(y);
    if (pa.bytes.equals(pb.bytes)) return { path, regenerated, result: 'metadata', detail: { pages: pages[0], blanked: [...new Set([...pa.blanked, ...pb.blanked])] } };
    // sips rasterizes the first page only: a multi-page PDF that differs beyond its metadata is reported as different
    if (pages[0] !== 1) return { path, regenerated, result: 'differs', detail: { pages: pages[0], note: 'content differs; multi-page PDF not rasterized page by page' } };
    const p = raster(a, 'a', 2480), q = raster(b, 'b', 2480);
    return pixelHash(p).sha256 === pixelHash(q).sha256 ? { path, regenerated, result: 'pixels', detail: { pages: 1, raster: 'sips, 2480 px' } } : { path, regenerated, result: 'differs', detail: { pages: 1, raster2480: pixelDiff(p, q) } };
  }
  if (ext === 'glb') {
    try {
      const c = compareGlbNodes(glbMeshNodes(a), glbMeshNodes(b));
      return { path, regenerated, result: c.equal ? 'geometric' : 'differs', detail: c };
    } catch (e) { return { path, regenerated, result: 'differs', detail: `GLB not comparable: ${(e as Error).message}` }; }
  }
  if (['json', 'svg', 'md', 'csv', 'dxf', 'mmd', 'txt', 'html'].includes(ext)) {
    const s1 = x.toString('utf8'), t1 = y.toString('utf8');
    const ja = ext === 'json' ? jsonBlankGeneration(s1) : null, jb = ext === 'json' ? jsonBlankGeneration(t1) : null;
    if (ja && jb && ja.text === jb.text) return { path, regenerated, result: 'metadata', detail: { blanked: [...new Set([...ja.blanked, ...jb.blanked])] } };
    const la = s1.split('\n'), lb = t1.split('\n'); let changed = 0; for (let i = 0; i < Math.max(la.length, lb.length); i++) if ((la[i] ?? '') !== (lb[i] ?? '')) changed++;
    return { path, regenerated, result: 'differs', detail: { linesMain: la.length, linesRegenerated: lb.length, changedLines: changed } };
  }
  return { path, regenerated, result: 'differs', detail: `binary differs (${ext})` };
}

if (has('--compare')) {
  const run = JSON.parse(readFileSync(join(TREE, '..', 'run.json'), 'utf8')) as { startedMs: number; startedAt: string; finishedAt: string; runs: Array<{ n: number; command: string; exit: number | null; seconds: number }> };
  const prepared = JSON.parse(readFileSync(join(TREE, '..', 'prepared.json'), 'utf8')) as { commit: string };
  const scriptOf = (c: string) => c.split(' ').find((t) => t.endsWith('.ts')) ?? '';
  const rows: Row[] = entries().filter((e) => !e.path.endsWith('manifest.json') && e.path !== OUT).map((e) => ({ ...compare(e.path, run.startedMs), reproducibility: e.reproducibility, generator: scriptOf(e.command) }));
  // the .blend files: equivalent only through the native inspection of the regenerated file (F3R-14)
  const INSP = 'docs/technical/validation/blender-inspection.json', treeInsp = join(TREE, INSP);
  const inspRegenerated = existsSync(treeInsp) && statSync(treeInsp).mtimeMs >= run.startedMs;
  for (const r of rows.filter((x) => x.path.endsWith('.blend') && x.result === 'differs')) {
    const kind = r.path.includes('companero') ? 'robot' : 't4';
    if (!inspRegenerated) { r.detail = 'compressed .blend differs byte for byte; no native inspection of the regenerated file in this run'; continue; }
    const v = blendEquivalent(JSON.parse(readFileSync(abs(INSP), 'utf8')), JSON.parse(readFileSync(treeInsp, 'utf8')), kind, sha256File(join(TREE, r.path)));
    r.detail = `compressed .blend differs byte for byte; ${v.reason}`;
    if (v.equivalent) r.result = 'geometric';
  }
  const count = (f: (r: Row) => boolean) => rows.filter(f).length;
  const classes = ['binary', 'metadata', 'pixels', 'geometric', 'differs', 'not regenerated', 'missing'] as const;
  const byRepro = Object.fromEntries(['geometric', 'visual', 'documentary'].map((k) => [k, Object.fromEntries(classes.map((c) => [c, count((r) => r.reproducibility === k && r.result === c)]))]));
  const geometricNotIdentical = rows.filter((r) => r.reproducibility === 'geometric' && r.result !== 'binary').map((r) => ({ path: r.path, result: r.result, detail: r.detail }));
  writeFileSync(abs(OUT), JSON.stringify({
    note: 'Full reproducibility check (F.3.3): every resource of the manifest produced again with the documented commands in an isolated worktree of the committed state, then compared with the committed file. binary = same SHA-256; metadata = same once ONLY the generation metadata is blanked (PDF: /CreationDate and /ModDate of the /Info dictionary, trailer /ID, same page count; JSON: generatedAt, builtAtUtc); pixels = same resolved RGBA pixels (PNG; JPEG and single-page PDF rasterized by sips); geometric = GLB whose mesh nodes pair one to one by name and world box (≤ 1e-6 m, duplicates kept), or a .blend whose native inspection equals the committed one; differs = none of these, with the size of the difference; not regenerated = not rewritten by the run.',
    commit: prepared.commit, startedAt: run.startedAt, finishedAt: run.finishedAt, commands: run.runs,
    mainTreeWrites: [OUT, 'docs/technical/validation/manifest.json (the entry of reproducibility.json only)'],
    notRegeneratedMeans: 'not rewritten during the run: an output of a run outside the generators (F.3 evidence of the clean clones), or of a generator absent from the commands above',
    summary: Object.fromEntries(classes.map((c) => [c, count((r) => r.result === c)])), byReproducibilityClass: byRepro, geometricNotBinary: geometricNotIdentical, rows,
  }, null, 2) + '\n');
  record(OUT, { format: 'json', reproducibility: 'documentary', command: 'node --no-warnings tools/docs/validation/reproducibility.ts', sources: ['tools/docs/validation/reproducibility.ts', 'tools/docs/lib/png.ts', 'tools/docs/lib/compare.ts'], tools: { sips: 'macOS sips' } });
  console.log(`${rows.length} outputs · ${classes.map((c) => `${c} ${count((r) => r.result === c)}`).join(' · ')}`);
  for (const r of rows.filter((x) => x.result === 'differs' || x.result === 'missing' || x.result === 'not regenerated')) console.log(`  ${r.result.padEnd(15)} ${r.path} ${r.detail ? JSON.stringify(r.detail).slice(0, 140) : ''}`);
}
