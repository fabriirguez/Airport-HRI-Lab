// Enhanced Edition · G.1 asset pipeline (Master Plan v1.0 §6): ONE command from the Blender source to the runtime files.
//   Blender (pinned 5.3.1, headless) builds the module and its .blend and exports the raw GLB (explicit exporter settings)
//   → glTF-Transform 4.5.1: dedup, prune (attributes kept), weld, Meshopt compression with quantisation (no flatten, no
//     join, no simplify, no palette: names and pivots must survive, §6.2)
//   → Khronos glTF-Validator: 0 errors and 0 warnings (on the uncompressed and on the final file)
//   → kit checks: names, materials, no cameras/lights, pivot on the floor, size vs nominal, category-A footprint, budgets
//   → public/enhanced/models/<id>.glb + public/enhanced/manifest.json (SHA-256 of every file) + a validation report.
// Usage:  node --no-warnings tools/enhanced/build-assets.ts            (build, then verify)
//         node --no-warnings tools/enhanced/build-assets.ts --check    (rebuild in .cache and compare with the committed files)
// Requires: Blender 5.3.1 (BLENDER env or /Applications/Blender.app) and `npm ci --prefix tools/enhanced`.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, existsSync, copyFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO, type Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld, meshopt, getBounds } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import { createRequire } from 'node:module';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
// gltf-validator ships no type declarations: required with an explicit type, as tools/docs/validation/glb.ts does
type ValidatorMessage = { code: string; severity: number; message: string; pointer?: string };
const validator = createRequire(import.meta.url)('gltf-validator') as { validateBytes(data: Uint8Array, opts?: Record<string, unknown>): Promise<{ issues: { numErrors: number; numWarnings: number; numInfos: number; numHints: number; messages: ValidatorMessage[] }; validatorVersion: string }> };
const r = (p: string) => join(ROOT, p);
const CHECK = process.argv.includes('--check');
const BLENDER = process.env['BLENDER'] ?? '/Applications/Blender.app/Contents/MacOS/Blender';
const CACHE = r('tools/enhanced/.cache');
const KIT = JSON.parse(readFileSync(r('assets/enhanced/kit.json'), 'utf8'));
const sha = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');
const pkgVersion = (name: string) => JSON.parse(readFileSync(r(`tools/enhanced/node_modules/${name}/package.json`), 'utf8')).version as string;
const NAME = /^[a-z][a-z0-9_]*(__[a-z0-9_]+)*$/, MAT = /^M_[a-z0-9_]+$/;
mkdirSync(CACHE, { recursive: true });

// ---- Blender: version pinned (the manifest records it)
const blenderVersion = execFileSync(BLENDER, ['--version'], { encoding: 'utf8' }).split('\n')[0]!.replace('Blender ', '').trim();
if (blenderVersion !== KIT.blender) throw new Error(`Blender ${blenderVersion} found; the kit is pinned to ${KIT.blender}`);
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

async function validate(bytes: Uint8Array) {
  const rep = await validator.validateBytes(bytes, { maxIssues: 200 });
  return { numErrors: rep.issues.numErrors, numWarnings: rep.issues.numWarnings, numInfos: rep.issues.numInfos, numHints: rep.issues.numHints, messages: rep.issues.messages.map((m) => ({ code: m.code, severity: m.severity, message: m.message, pointer: m.pointer })), validatorVersion: rep.validatorVersion };
}

/** Geometric checks of the kit (§6.2, §5.11) on the optimised document. */
function kitChecks(doc: Document, mod: Record<string, any>) {
  const root = doc.getRoot(), scene = root.listScenes()[0]!;
  const problems: string[] = [];
  const nodes = root.listNodes(), meshes = root.listMeshes(), mats = root.listMaterials();
  for (const n of nodes) if (!NAME.test(n.getName())) problems.push(`node name «${n.getName()}» does not follow <module>__<part>`);
  for (const m of mats) if (!MAT.test(m.getName())) problems.push(`material name «${m.getName()}» does not follow M_<name>`);
  if (root.listCameras().length) problems.push('cameras present');
  if (root.listExtensionsUsed().some((e) => e.extensionName === 'KHR_lights_punctual')) problems.push('lights present');
  const top = scene.listChildren();
  if (top.length !== 1 || top[0]!.getName() !== mod.id) problems.push(`the scene must have one root node named ${mod.id}`);
  const extras = top[0]?.getExtras() ?? {};
  for (const [k, v] of Object.entries(mod.extras)) if (extras[k] !== v) problems.push(`root extras.${k} is ${JSON.stringify(extras[k])}, expected ${JSON.stringify(v)}`);
  const b = getBounds(scene), size = [0, 1, 2].map((i) => b.max[i]! - b.min[i]!);
  if (Math.abs(b.min[1]!) > 1e-3) problems.push(`pivot: lowest point at y = ${b.min[1]} (must be 0 ± 0.001: floor contact)`);
  for (const i of [0, 2]) if (Math.abs((b.min[i]! + b.max[i]!) / 2) > 1e-3) problems.push(`pivot: centre off-axis on ${'xyz'[i]} by ${(b.min[i]! + b.max[i]!) / 2}`);
  size.forEach((v, i) => { if (Math.abs(v - mod.nominalSize[i]) > 0.002) problems.push(`size ${'xyz'[i]} = ${v.toFixed(4)} m, nominal ${mod.nominalSize[i]} ± 0.002`); });
  // category A footprint (§5.11): every vertex up to the collision band (2.00 m) inside the plan circle + tolerance
  let maxRadial = 0, triangles = 0;
  for (const node of nodes) {
    const mesh = node.getMesh(); if (!mesh) continue;
    const wm = node.getWorldMatrix();
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute('POSITION')!, idx = prim.getIndices();
      triangles += (idx ? idx.getCount() : pos.getCount()) / 3;
      const v: number[] = [0, 0, 0];
      for (let i = 0; i < pos.getCount(); i++) {
        pos.getElement(i, v);
        const x = wm[0]! * v[0]! + wm[4]! * v[1]! + wm[8]! * v[2]! + wm[12]!, y = wm[1]! * v[0]! + wm[5]! * v[1]! + wm[9]! * v[2]! + wm[13]!, z = wm[2]! * v[0]! + wm[6]! * v[1]! + wm[10]! * v[2]! + wm[14]!;
        if (y <= 2.0) maxRadial = Math.max(maxRadial, Math.hypot(x, z));
      }
    }
  }
  const env = mod.referenceEnvelope;
  if (env.kind === 'circle' && maxRadial > env.radius + env.tolerance) problems.push(`category A footprint: radius ${maxRadial.toFixed(4)} m > ${env.radius} + ${env.tolerance}`);
  if (triangles > mod.budget.triangles) problems.push(`triangles ${triangles} > budget ${mod.budget.triangles}`);
  if (mats.length > mod.budget.materials) problems.push(`materials ${mats.length} > budget ${mod.budget.materials}`);
  return { problems, measuredSize: size.map((x) => +x.toFixed(4)) as [number, number, number], bounds: { min: b.min.map((x) => +x.toFixed(5)), max: b.max.map((x) => +x.toFixed(5)) }, maxRadialBelowBand: +maxRadial.toFixed(5), triangles, materials: mats.map((m) => m.getName()), nodes: nodes.map((n) => n.getName()), meshes: meshes.length };
}

const outDir = CHECK ? join(CACHE, 'check') : r('public/enhanced');
mkdirSync(join(outDir, 'models'), { recursive: true });
const manifest = { schema: 'airport-hri-lab/enhanced-assets@1', kitVersion: KIT.kitVersion, license: 'Own work. All rights reserved (LICENSE section 1); third-party decoders: decoders/THIRD_PARTY_NOTICES.md', generator: {} as Record<string, string>, files: [] as unknown[], modules: [] as unknown[] };
manifest.generator = { blender: blenderVersion, 'gltf-transform': pkgVersion('@gltf-transform/core'), meshoptimizer: pkgVersion('meshoptimizer'), 'gltf-validator': pkgVersion('gltf-validator'), 'build-assets': 'tools/enhanced/build-assets.ts' };
const report: Record<string, unknown> = { note: 'Enhanced G.1 pipeline report (tools/enhanced/build-assets.ts). Geometric outputs (GLB, manifest) must be byte-identical on rebuild; the .blend and the PNG captures are visual outputs.', generator: manifest.generator, modules: [] as unknown[] };

for (const mod of KIT.modules) {
  const raw = join(CACHE, `${mod.id}.raw.glb`);
  const cfg = {
    module: mod, outGlb: raw,
    outBlend: CHECK ? join(CACHE, `${mod.id}.blend`) : r(mod.blend),
    outRenderWorkbench: join(CACHE, `${mod.id}-blender-workbench.png`),
    outRenderCycles: join(CACHE, `${mod.id}-blender-cycles.png`),
    cyclesSamples: 48,
  };
  mkdirSync(dirname(cfg.outBlend), { recursive: true }); mkdirSync(r('docs/enhanced/g1'), { recursive: true });
  const cfgPath = join(CACHE, `${mod.id}.blender.json`); writeFileSync(cfgPath, JSON.stringify(cfg, null, 2));
  const t0 = Date.now();
  const out = execFileSync(BLENDER, ['-b', '--factory-startup', '-P', r('tools/enhanced/blender/build_kit_module.py'), '--', cfgPath], { encoding: 'utf8', maxBuffer: 1 << 26 });
  const done = out.split('\n').find((l) => l.startsWith('KIT_DONE'));
  if (!done) throw new Error(`Blender did not finish ${mod.id}:\n${out.slice(-3000)}`);
  const blenderSeconds = (Date.now() - t0) / 1000;
  // captures: Blender writes PNG in .cache; the committed evidence is JPEG q90 (macOS sips), as in the documentation phases
  if (!CHECK) for (const [png, jpg] of [[cfg.outRenderWorkbench, r(`docs/enhanced/g1/${mod.id}-blender-workbench.jpg`)], [cfg.outRenderCycles, r(`docs/enhanced/g1/${mod.id}-blender-cycles.jpg`)]] as const) execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '90', png, '--out', jpg], { stdio: 'ignore' });
  // ---- glTF-Transform
  const rawBytes = new Uint8Array(readFileSync(raw));
  const doc = await io.readBinary(rawBytes);
  await doc.transform(dedup(), prune({ keepAttributes: true, keepLeaves: false }), weld());
  const uncompressed = await io.writeBinary(doc);
  await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  const finalBytes = await io.writeBinary(doc);
  const finalPath = join(outDir, mod.glb);
  writeFileSync(finalPath, finalBytes);
  // ---- validation and kit checks (on the file as written, read back)
  const vRaw = await validate(rawBytes), vUncompressed = await validate(uncompressed), vFinal = await validate(finalBytes);
  const checks = kitChecks(await io.readBinary(finalBytes), mod);
  const failures = [...checks.problems];
  for (const [label, v] of [['raw', vRaw], ['uncompressed', vUncompressed], ['final', vFinal]] as const) if (v.numErrors || v.numWarnings) failures.push(`glTF-Validator (${label}): ${v.numErrors} errors, ${v.numWarnings} warnings`);
  const entry = { id: mod.id, blenderSeconds, raw: { bytes: rawBytes.byteLength, sha256: sha(rawBytes) }, uncompressed: { bytes: uncompressed.byteLength, sha256: sha(uncompressed) }, final: { path: mod.glb, bytes: finalBytes.byteLength, sha256: sha(finalBytes) }, validator: { raw: vRaw, uncompressed: vUncompressed, final: vFinal }, checks, failures };
  (report['modules'] as unknown[]).push(entry);
  if (failures.length) { writeFileSync(join(CACHE, 'report.failed.json'), JSON.stringify(report, null, 2)); throw new Error(`${mod.id}: ${failures.join('; ')}`); }
  manifest.files.push({ path: mod.glb, sha256: sha(finalBytes), bytes: finalBytes.byteLength, kind: 'glb', storage: 'git' });
  manifest.modules.push({ id: mod.id, file: mod.glb, title: mod.title, category: mod.category, pivot: mod.pivot, nominalSize: mod.nominalSize, measuredSize: checks.measuredSize, triangles: checks.triangles, materials: checks.materials, source: { blend: mod.blend, script: 'tools/enhanced/blender/build_kit_module.py' }, placement: mod.placement, provenance: mod.provenance });
  console.log(`${mod.id}: Blender ${blenderSeconds.toFixed(1)} s · raw ${rawBytes.byteLength} B → final ${finalBytes.byteLength} B · ${checks.triangles} triangles · size ${checks.measuredSize.join(' × ')} m · validator ${vFinal.numErrors}/${vFinal.numWarnings}/${vFinal.numInfos} (errors/warnings/infos) · sha256 ${sha(finalBytes).slice(0, 12)}…`);
}

const manifestText = JSON.stringify(manifest, null, 2) + '\n';
writeFileSync(join(outDir, 'manifest.json'), manifestText);
report['manifest'] = { sha256: sha(new TextEncoder().encode(manifestText)), bytes: manifestText.length };
if (CHECK) {
  // determinism / clean-install reproduction: the geometric outputs must equal the committed ones byte for byte
  const diffs: string[] = [];
  for (const f of ['manifest.json', ...KIT.modules.map((m: { glb: string }) => m.glb)]) {
    const a = readFileSync(join(outDir, f)), b = existsSync(r(`public/enhanced/${f}`)) ? readFileSync(r(`public/enhanced/${f}`)) : Buffer.alloc(0);
    if (sha(a) !== sha(b)) diffs.push(`${f}: rebuilt ${sha(a).slice(0, 12)}… ≠ committed ${sha(b).slice(0, 12)}…`);
  }
  writeFileSync(join(CACHE, 'check-report.json'), JSON.stringify({ ...report, comparedWithCommitted: diffs.length ? diffs : 'identical' }, null, 2));
  if (diffs.length) { console.error('NOT REPRODUCED\n' + diffs.join('\n')); process.exit(1); }
  console.log('REPRODUCED: manifest and GLB byte-identical to the committed files');
} else {
  mkdirSync(r('docs/enhanced/g1'), { recursive: true });
  writeFileSync(r('docs/enhanced/g1/pipeline-report.json'), JSON.stringify(report, null, 2) + '\n');
  copyFileSync(join(outDir, 'manifest.json'), join(CACHE, 'manifest.last.json'));
  console.log('written public/enhanced/manifest.json and docs/enhanced/g1/pipeline-report.json');
}
