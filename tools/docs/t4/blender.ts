// C · Runs Blender (external, /Applications/Blender.app) on the TEXTURED T4 GLBs exported from the real <Terminal>
// (release staging, tools/docs/.cache/release): .blend, per-element bounding boxes, plan silhouettes without the roof
// and Cycles renders. Usage: node --no-warnings tools/docs/t4/blender.ts [--samples 64] [--bboxes-only]
// --bboxes-only (D.1): only rewrites validation/t4/blender_bboxes.json; the .blend, the silhouettes and the renders of
// the private release are not regenerated.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { abs, REPO } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';
import { T4_RELEASE } from './release.ts';

export const BLENDER = process.env['BLENDER'] ?? '/Applications/Blender.app/Contents/MacOS/Blender';
if (!existsSync(BLENDER)) { console.error(`Blender not found at ${BLENDER} (brew install --cask blender, or the BLENDER variable).`); process.exit(2); }
const version = execFileSync(BLENDER, ['--version'], { encoding: 'utf8' }).split('\n')[0]!.trim();
const samples = Number(process.argv[process.argv.indexOf('--samples') + 1]) || 64, bboxesOnly = process.argv.includes('--bboxes-only');
const cfg = {
  repo: REPO,
  glbs: { ab: `${T4_RELEASE.dir}/terminal_ab_textured.glb`, facturacion: `${T4_RELEASE.dir}/terminal_facturacion_textured.glb` },
  labels: { ab: 'escenario A/B', facturacion: 'escenario facturación' }, // collection names inside terminal_t4.blend (release, not rebuilt): kept in Spanish (D-035)
  topExtent: { l: 0, r: 144, b: -80, t: 0 }, mPerPx: 0.1, samples,
  // [name, scenario, camera (glTF), look-at, vertical fov, roof, size]: the same cameras as the WebGL views (browser.ts)
  renders: [
    ['t4_facturacion_cutaway_cycles', 'facturacion', [-30, 55, 110], [72, 0, 28], 40, false, [1600, 1000]],
    ['t4_facturacion_ck-a_cycles', 'facturacion', [44, 1.6, 30], [45, 1.45, 16], 70, true, [1600, 1000]],
  ],
  bboxOut: 'docs/technical/validation/t4/blender_bboxes.json', valDir: 'docs/technical/validation/t4', cyclesDir: 'docs/technical/renders/cycles',
  blendOut: `${T4_RELEASE.dir}/terminal_t4.blend`, bboxesOnly,
};
for (const g of Object.values(cfg.glbs)) if (!existsSync(abs(g))) { console.error(`Missing ${g}: first run node --no-warnings tools/docs/t4/browser.ts (or download the release ${T4_RELEASE.tag}).`); process.exit(2); }
for (const d of [cfg.valDir, cfg.cyclesDir]) mkdirSync(abs(d), { recursive: true });
const cfgPath = abs('tools/docs/.cache/blender-t4.json'); writeFileSync(cfgPath, JSON.stringify(cfg));
const t0 = Date.now();
const log = execFileSync(BLENDER, ['-b', '--factory-startup', '-P', abs('tools/docs/blender/build_t4_blend.py'), '--', cfgPath], { encoding: 'utf8', maxBuffer: 1 << 28 });
if (!log.includes('BLEND_DONE')) { console.error(log.slice(-4000)); process.exit(1); }
console.log(`${version} · ${(Date.now() - t0) / 1000} s`);
const tools = { blender: version, importer: 'glTF-Blender-IO (bundled with Blender)' };
const src = ['tools/docs/blender/build_t4_blend.py', 'tools/docs/t4/blender.ts', ...Object.values(cfg.glbs).map((p) => ({ path: p, sha256: T4_RELEASE.sha256(p) }))];
if (bboxesOnly) {
  record(cfg.bboxOut, { format: 'json', reproducibility: 'geometric', command: 'node --no-warnings tools/docs/t4/blender.ts --bboxes-only', sources: src, tools, units: 'm', axes: 'glTF' });
  console.log(`boxes only: ${cfg.bboxOut}`);
  process.exit(0);
}
for (const f of readdirSync(abs(cfg.cyclesDir)).filter((x) => x.startsWith('t4_') && x.endsWith('.png'))) {
  const png = `${cfg.cyclesDir}/${f}`, jpg = png.replace(/\.png$/, '.jpg');
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '90', abs(png), '--out', abs(jpg)], { stdio: 'ignore' }); rmSync(abs(png));
  record(jpg, { format: 'jpeg', reproducibility: 'visual', command: 'node --no-warnings tools/docs/t4/blender.ts', variant: f.replace('.png', ''), sources: src, tools, params: { samples, engine: 'Cycles', device: 'CPU' }, limitations: ['Presentation render: materials converted by the glTF importer (Principled BSDF), three suns with the direction of the scene lights and a warm sky; it is not the image of the application. Shape, dimensions and textures are those of the GLB.'] });
}
record(cfg.bboxOut, { format: 'json', reproducibility: 'geometric', command: 'node --no-warnings tools/docs/t4/blender.ts', sources: src, tools, units: 'm', axes: 'glTF' });
for (const k of Object.keys(cfg.glbs)) record(`${cfg.valDir}/blender_${k}_top_mask.png`, { format: 'png', reproducibility: 'visual', command: 'node --no-warnings tools/docs/t4/blender.ts', variant: `${k} · orthographic plan without roof or floor plane (Workbench)`, units: '1 px = 0.1 m', sources: src, tools, params: { extent: cfg.topExtent } });
console.log(`.blend at ${cfg.blendOut} (release ${T4_RELEASE.tag}); run tools/docs/t4/release.ts to record the hashes`);
