// F.2 · Direct inspection of the two original .blend files (docs/technical/models/robot/companero.blend and
// terminal_t4.blend of the private release docs-t4-models-c1). Each file is COPIED to tools/docs/.cache/blender-inspect
// and the copy is opened in Blender (tools/docs/blender/inspect_blend.py); the originals are hashed before and after and
// must not change, and nothing is saved. From what the files hold (not from the scripts that built them) it compares:
//   robot · the 12 meshes of the «Original» collection: world boxes against the boxes recorded when the file was built
//           (validation/robot/blender_bboxes.json) and against the boxes of the real builder (robot/data/companero.geometry.json),
//           and the envelope without the arrival arc against robot/data/companero.dimensions.json;
//   T4    · the boxes per top-level element and per top-level object of each scenario collection against those recorded
//           when the file was built (validation/t4/blender_bboxes.json), which t4-compare.ts compares with the GLB; the
//           number of mesh objects and the scene box of each scenario against the textured GLB of the release.
// It also lists collections, materials, images (packed or not), cameras and lights, and renders new orthographic views
// with Workbench (robot: front, left, top; T4: plan without the roof and south view of each scenario).
// Writes docs/technical/validation/blender-inspection.json, docs/technical/validation/blender-inspection/*.png and
// docs/technical/validation/t4/blender_bboxes_from_blend.json (the T4 boxes measured from the .blend, in the format of
// validation/t4/blender_bboxes.json, for «t4-compare.ts --blender-bboxes»; written here since the Codex review of F.2,
// it was derived from this inspection by hand before).
// Usage: node --no-warnings tools/docs/validation/blender-inspect.ts
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { join } from 'node:path';
import * as THREE from 'three';
import { abs, REPO, sha256File } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';
import { loadSceneGlb } from '../t4/scene.ts';
import { pixelHash, textMetadata } from '../lib/png.ts';

const BLENDER = '/Applications/Blender.app/Contents/MacOS/Blender', SCRIPT = 'tools/docs/blender/inspect_blend.py';
const WORK = 'tools/docs/.cache/blender-inspect', OUT = 'docs/technical/validation/blender-inspection.json', IMG = 'docs/technical/validation/blender-inspection';
const REL = 'tools/docs/.cache/release', REL_JSON = 'docs/technical/models/t4/release.json';
rmSync(abs(WORK), { recursive: true, force: true }); mkdirSync(abs(join(WORK, 'renders')), { recursive: true }); mkdirSync(abs(IMG), { recursive: true });

// the release asset, verified against release.json
const rel = JSON.parse(readFileSync(abs(REL_JSON), 'utf8')) as { assets: Array<{ asset: string; sha256: string }> };
if (!existsSync(abs(`${REL}/terminal_t4.blend`))) execFileSync('gh', ['release', 'download', 'docs-t4-models-c1', '--dir', abs(REL)], { cwd: REPO });
for (const a of rel.assets) if (sha256File(`${REL}/${a.asset}`) !== a.sha256) throw new Error(`${a.asset}: SHA-256 differs from release.json`);
const FILES = { robot: 'docs/technical/models/robot/companero.blend', t4: `${REL}/terminal_t4.blend` } as const;
const before = Object.fromEntries(Object.entries(FILES).map(([k, p]) => [k, sha256File(p)]));

type Obj = { name: string; type: string; collections: string[]; vertices?: number; triangles?: number; min?: number[]; max?: number[]; materials?: Array<string | null> };
type Insp = { blender: string; fileVersion: number[]; units: unknown; collections: { children: Array<{ name: string; allObjects: number }> }; objects: Obj[]; materials: Array<{ name: string; images: string[] }>; images: Array<{ name: string; packed: boolean; source: string; size: number[] }>; cameras: unknown[]; lights: unknown[]; groups: Record<string, Record<string, { min: number[]; max: number[] }>>; topObjects: Record<string, Array<{ name: string; meshes: number; min: number[]; max: number[] }>>; renders: Array<{ name: string }> };
function inspect(kind: 'robot' | 't4'): Insp {
  const copy = abs(join(WORK, `${kind}.copy.blend`)), out = abs(join(WORK, `${kind}.json`));
  copyFileSync(abs(FILES[kind]), copy);
  writeFileSync(abs(join(WORK, `${kind}.cfg.json`)), JSON.stringify({ kind, out, renders: abs(join(WORK, 'renders')), res: kind === 'robot' ? 1200 : 1600 }));
  const r = spawnSync(BLENDER, ['-b', '--factory-startup', copy, '-P', abs(SCRIPT), '--', abs(join(WORK, `${kind}.cfg.json`))], { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (!/INSPECT_DONE/.test(r.stdout ?? '')) throw new Error(`Blender failed on ${kind}: ${(r.stderr ?? '').slice(-800)}${(r.stdout ?? '').slice(-800)}`);
  return JSON.parse(readFileSync(out, 'utf8')) as Insp;
}
const dev = (a: number[], b: number[]) => Math.max(...a.map((x, i) => Math.abs(x - b[i]!)));
const checks: Array<{ id: string; ok: boolean; detail: unknown }> = [];

// ------------------------------------------------------------------ robot
const R = inspect('robot');
const orig = R.objects.filter((o) => o.type === 'MESH' && o.collections.some((c) => c.startsWith('Original')));
const archR = (JSON.parse(readFileSync(abs('docs/technical/validation/robot/blender_bboxes.json'), 'utf8')) as { objects: Record<string, { min: number[]; max: number[] }> }).objects;
const geo = (JSON.parse(readFileSync(abs('docs/technical/robot/data/companero.geometry.json'), 'utf8')) as { meshes: Array<{ name: string; bboxWorldMm: { min: number[]; max: number[] } }> }).meshes;
const dimList = (JSON.parse(readFileSync(abs('docs/technical/robot/data/companero.dimensions.json'), 'utf8')) as { dims: Array<{ id: string; valueMm: number }> }).dims;
const dim = (id: string) => dimList.find((d) => d.id === id)!.valueMm;
const rRows = orig.map((o) => {
  const a = archR[o.name], gm = geo.find((m) => m.name === o.name);
  return { name: o.name, vertices: o.vertices, triangles: o.triangles, vsBuild: a ? Math.max(dev(o.min!, a.min), dev(o.max!, a.max)) : null, vsBuilderMm: gm ? Math.max(dev(o.min!.map((x) => x * 1000), gm.bboxWorldMm.min), dev(o.max!.map((x) => x * 1000), gm.bboxWorldMm.max)) : null };
});
const noArc = orig.filter((o) => o.name !== 'arrivalArc');
const env = [0, 1, 2].map((i) => (Math.max(...noArc.map((o) => o.max![i]!)) - Math.min(...noArc.map((o) => o.min![i]!))) * 1000);
checks.push({ id: 'robot · 12 meshes in «Original», the 12 of the builder', ok: orig.length === 12 && geo.every((m) => orig.some((o) => o.name === m.name)), detail: orig.map((o) => o.name) });
checks.push({ id: 'robot · boxes equal to those recorded when the .blend was built (≤ 1e-6 m)', ok: rRows.every((r) => r.vsBuild !== null && r.vsBuild <= 1e-6), detail: Math.max(...rRows.map((r) => r.vsBuild ?? Infinity)) });
checks.push({ id: 'robot · boxes equal to those of the real builder (≤ 0.05 mm, float32)', ok: rRows.every((r) => r.vsBuilderMm !== null && r.vsBuilderMm <= 0.05), detail: Math.max(...rRows.map((r) => r.vsBuilderMm ?? Infinity)) });
checks.push({ id: 'robot · envelope without the arc = W × D × H of companero.dimensions.json (≤ 0.05 mm)', ok: Math.abs(env[0]! - dim('W')) <= 0.05 && Math.abs(env[2]! - dim('Dp')) <= 0.05 && Math.abs(env[1]! - dim('H')) <= 0.05, detail: { blenderMm: env.map((x) => +x.toFixed(3)), measured: { W: dim('W'), H: dim('H'), D: dim('Dp') } } });

// ------------------------------------------------------------------ T4
const T = inspect('t4');
const archT = JSON.parse(readFileSync(abs('docs/technical/validation/t4/blender_bboxes.json'), 'utf8')) as { axes: unknown; groups: Insp['groups']; topObjects: Insp['topObjects'] };
const FROM_BLEND = 'docs/technical/validation/t4/blender_bboxes_from_blend.json';
writeFileSync(abs(FROM_BLEND), JSON.stringify({ blender: T.blender, importer: '(read from the saved terminal_t4.blend, F.2 inspection)', axes: archT.axes, note: 'Boxes measured in F.2 by opening a copy of terminal_t4.blend (tools/docs/blender/inspect_blend.py), with the rules of build_t4_blend.py.', topObjects: T.topObjects, groups: T.groups }, null, 1) + '\n');
const tRows: Array<Record<string, unknown>> = [];
for (const sc of ['ab', 'facturacion'] as const) {
  const fg = T.groups[sc] ?? {}, ag = archT.groups[sc] ?? {};
  const gNames = JSON.stringify(Object.keys(fg).sort()) === JSON.stringify(Object.keys(ag).sort());
  const gDev = Math.max(...Object.keys(ag).map((k) => (fg[k] ? Math.max(dev(fg[k]!.min, ag[k]!.min), dev(fg[k]!.max, ag[k]!.max)) : Infinity)));
  const ft = T.topObjects[sc] ?? [], at = archT.topObjects[sc] ?? [];
  const tNames = JSON.stringify(ft.map((x) => [x.name, x.meshes])) === JSON.stringify(at.map((x) => [x.name, x.meshes]));
  const tDev = Math.max(...at.map((a) => { const f = ft.find((x) => x.name === a.name); return f ? Math.max(dev(f.min, a.min), dev(f.max, a.max)) : Infinity; }));
  // the textured GLB that the .blend imported: number of meshes and scene box
  const glb = loadSceneGlb(`${REL}/terminal_${sc}_textured.glb`), box = new THREE.Box3();
  for (const m of glb) box.union(new THREE.Box3().setFromBufferAttribute(m.mesh.geometry.attributes['position'] as THREE.BufferAttribute));
  const meshes = T.objects.filter((o) => o.type === 'MESH' && o.collections.some((c) => c.startsWith('T4 · ') && c.includes(`terminal_${sc}`)));
  const bmin = [0, 1, 2].map((i) => Math.min(...meshes.map((o) => o.min![i]!))), bmax = [0, 1, 2].map((i) => Math.max(...meshes.map((o) => o.max![i]!)));
  const sceneDev = Math.max(dev(bmin, box.min.toArray()), dev(bmax, box.max.toArray()));
  tRows.push({ scenario: sc, groups: Object.keys(fg).length, groupNamesEqual: gNames, groupMaxDevM: gDev, topObjects: ft.length, topObjectsEqual: tNames, topObjectMaxDevM: tDev, blendMeshObjects: meshes.length, glbPrimitives: glb.length, sceneBoxMaxDevM: sceneDev });
  checks.push({ id: `T4 ${sc} · groups and top-level objects equal to those recorded when the .blend was built (≤ 1e-6 m)`, ok: gNames && tNames && gDev <= 1e-6 && tDev <= 1e-6, detail: { groups: Object.keys(fg).length, topObjects: ft.length, groupMaxDevM: gDev, topObjectMaxDevM: tDev } });
  // F.2 review (F2R-8): the number of mesh objects of the .blend must equal the meshes of the GLB, not only be recorded
  checks.push({ id: `T4 ${sc} · same number of meshes as the textured GLB of the release, and the same scene box (≤ 1 mm)`, ok: meshes.length === glb.length && sceneDev <= 0.001, detail: { sceneDev, blendMeshObjects: meshes.length, glbPrimitives: glb.length } });
}

// ------------------------------------------------------------------ originals untouched, renders copied
const after = Object.fromEntries(Object.entries(FILES).map(([k, p]) => [k, sha256File(p)]));
checks.push({ id: 'the two original .blend files are unchanged (SHA-256 before = after)', ok: JSON.stringify(before) === JSON.stringify(after), detail: after });
const renders = [...R.renders, ...T.renders].map((r) => { const dst = `${IMG}/${r.name}`; copyFileSync(abs(join(WORK, 'renders', r.name)), abs(dst)); return dst; });
// F.3: the renders are written without metadata (inspect_blend.py turns Blender's stamps off), so the same .blend gives the
// same bytes; their decoded pixels are recorded
const renderMeta = renders.map((p) => ({ path: p, textChunks: textMetadata(readFileSync(abs(p))).map((m) => m.keyword), pixels: pixelHash(readFileSync(abs(p))) }));
checks.push({ id: 'the renders carry no text metadata (no date, render time or local path)', ok: renderMeta.every((r) => r.textChunks.length === 0), detail: renderMeta.filter((r) => r.textChunks.length).map((r) => `${r.path}: ${r.textChunks.join(', ')}`) });
const summary = (I: Insp) => ({ blender: I.blender, fileVersion: I.fileVersion.join('.'), units: I.units, collections: I.collections.children.map((c) => ({ name: c.name, objects: c.allObjects })), objects: I.objects.length, meshes: I.objects.filter((o) => o.type === 'MESH').length, triangles: I.objects.reduce((s, o) => s + (o.triangles ?? 0), 0), materials: I.materials.length, materialsWithImages: I.materials.filter((m) => m.images.length).length, images: I.images.map((i) => ({ name: i.name, packed: i.packed, source: i.source, size: i.size })), cameras: I.cameras, lights: I.lights });
const ok = checks.every((c) => c.ok);
writeFileSync(abs(OUT), JSON.stringify({ note: 'Inspection of the original .blend files, opened from copies (originals hashed before and after; nothing saved). Boxes are world boxes of the evaluated vertices in glTF axes (x, y up, z), meters. «Recorded when built» = validation/robot/blender_bboxes.json and validation/t4/blender_bboxes.json, which robot-compare.ts and t4-compare.ts compare with the GLB.', files: { robot: { path: FILES.robot, sha256: after['robot'] }, t4: { path: `release docs-t4-models-c1 / terminal_t4.blend`, sha256: after['t4'] } }, robot: { summary: summary(R), meshes: rRows, envelopeWithoutArcMm: env }, t4: { summary: summary(T), scenarios: tRows }, renders: renderMeta.map((r) => ({ path: r.path, width: r.pixels.width, height: r.pixels.height, pixelSha256: r.pixels.sha256 })), checks, passed: ok }, null, 2) + '\n');
const tools = { blender: R.blender };
record(OUT, { format: 'json', reproducibility: 'geometric', command: 'node --no-warnings tools/docs/validation/blender-inspect.ts', sources: ['tools/docs/validation/blender-inspect.ts', 'tools/docs/lib/png.ts', SCRIPT, FILES.robot, 'docs/technical/validation/robot/blender_bboxes.json', 'docs/technical/validation/t4/blender_bboxes.json', 'docs/technical/robot/data/companero.geometry.json', 'docs/technical/robot/data/companero.dimensions.json', REL_JSON, `${REL}/terminal_t4.blend`, `${REL}/terminal_ab_textured.glb`, `${REL}/terminal_facturacion_textured.glb`], tools });
record(FROM_BLEND, { format: 'json', reproducibility: 'geometric', command: 'node --no-warnings tools/docs/validation/blender-inspect.ts', sources: ['tools/docs/validation/blender-inspect.ts', SCRIPT, `${REL}/terminal_t4.blend`, 'docs/technical/validation/t4/blender_bboxes.json'], tools, limitations: ['Measured on a copy of terminal_t4.blend opened in Blender; the file built in phase C recorded validation/t4/blender_bboxes.json with the same rules.'] });
for (const p of renders) record(p, { format: 'png', reproducibility: 'visual', command: 'node --no-warnings tools/docs/validation/blender-inspect.ts', sources: [SCRIPT, p.includes('robot_') ? FILES.robot : `${REL}/terminal_t4.blend`], tools, limitations: ['Workbench render of a copy of the .blend from a new orthographic camera; evidence that the file opens and holds this geometry, not a presentation render.'] });
for (const c of checks) console.log(`${c.ok ? 'OK  ' : 'FAIL'} ${c.id} · ${JSON.stringify(c.detail).slice(0, 160)}`);
console.log(ok ? 'BLENDER INSPECTION OK' : 'BLENDER INSPECTION FAILED');
if (!ok) process.exitCode = 1;
