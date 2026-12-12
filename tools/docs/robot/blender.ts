// B4 · Runs Blender (external, /Applications/Blender.app) on the exported GLB: .blend, bounding boxes, silhouettes and
// Cycles renders. Usage: node --no-warnings tools/docs/robot/blender.ts [--samples 192]
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { abs, REPO } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';

export const BLENDER = process.env['BLENDER'] ?? '/Applications/Blender.app/Contents/MacOS/Blender';
if (!existsSync(BLENDER)) { console.error(`Blender no encontrado en ${BLENDER} (brew install --cask blender, o variable BLENDER).`); process.exit(2); }
const version = execFileSync(BLENDER, ['--version'], { encoding: 'utf8' }).split('\n')[0]!.trim();
const samples = Number(process.argv[process.argv.indexOf('--samples') + 1]) || 192;
const device = process.argv.includes('--gpu') ? 'GPU' : 'CPU';
const exploded = JSON.parse(readFileSync(abs('docs/technical/robot/data/companero.exploded.json'), 'utf8')) as { offsets: Record<string, number[]> };
const cfg = {
  repo: REPO, geometryGlb: 'docs/technical/models/robot/companero_geometry.glb',
  stateGlbs: ['idle', 'help', 'guiding', 'paused', 'waiting', 'arrived'], lineup: ['idle', 'help', 'guiding', 'paused', 'waiting', 'arrived'],
  explode: exploded.offsets, explodeLift: 0.55, samples, device,
  extent: { front: { l: -0.6, r: 0.6, b: -0.05, t: 2.0 }, leftSide: { l: -0.65, r: 0.35, b: -0.05, t: 2.0 }, top: { l: -0.6, r: 0.6, b: -0.3, t: 0.65 } },
  bboxOut: 'docs/technical/validation/robot/blender_bboxes.json', valDir: 'docs/technical/validation/robot', cyclesDir: 'docs/technical/renders/cycles',
  blendOut: 'docs/technical/models/robot/companero.blend',
};
for (const d of [cfg.valDir, cfg.cyclesDir]) mkdirSync(abs(d), { recursive: true });
const cfgPath = abs('tools/docs/.cache/blender-robot.json'); mkdirSync(abs('tools/docs/.cache'), { recursive: true }); writeFileSync(cfgPath, JSON.stringify(cfg));
const t0 = Date.now();
const log = execFileSync(BLENDER, ['-b', '--factory-startup', '-P', abs('tools/docs/blender/build_robot_blend.py'), '--', cfgPath], { encoding: 'utf8', maxBuffer: 1 << 28 });
if (!log.includes('BLEND_DONE')) { console.error(log.slice(-4000)); process.exit(1); }
console.log(`${version} · ${(Date.now() - t0) / 1000} s`);
const tools = { blender: version, importer: 'glTF-Blender-IO (bundled with Blender)' };
const src = ['tools/docs/blender/build_robot_blend.py', 'tools/docs/robot/blender.ts', cfg.geometryGlb];
// JPEG for the Cycles renders (size), PNG kept for masks
for (const f of readdirSync(abs(cfg.cyclesDir)).filter((x) => x.endsWith('.png'))) {
  const png = `${cfg.cyclesDir}/${f}`, jpg = png.replace(/\.png$/, '.jpg');
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '90', abs(png), '--out', abs(jpg)], { stdio: 'ignore' }); rmSync(abs(png));
  record(jpg, { format: 'jpeg', reproducibility: 'visual', command: 'node --no-warnings tools/docs/robot/blender.ts', variant: f.replace('.png', ''), sources: [...src, ...cfg.stateGlbs.map((s) => `docs/technical/models/robot/companero_${s}.glb`)], tools, params: { samples, engine: 'Cycles', device }, limitations: ['Render de presentación: materiales convertidos por el importador glTF (Principled BSDF); iluminación de estudio propia. La forma y las dimensiones son las del GLB.'] });
}
record(cfg.blendOut, { format: 'blend', reproducibility: 'visual', command: 'node --no-warnings tools/docs/robot/blender.ts', sources: src, tools, units: 'm', axes: 'Blender Z-up (importado de glTF Y-up)', limitations: ['Modelo de malla editable, no CAD de fabricación. Colecciones: Original (no editar), Estados, Despiece (duplicados enlazados), Estudio.'] });
record(cfg.bboxOut, { format: 'json', reproducibility: 'geometric', command: 'node --no-warnings tools/docs/robot/blender.ts', sources: src, tools, units: 'm', axes: 'glTF' });
for (const v of Object.keys(cfg.extent)) record(`${cfg.valDir}/blender_${v}_mask.png`, { format: 'png', reproducibility: 'visual', command: 'node --no-warnings tools/docs/robot/blender.ts', variant: `silueta ortográfica ${v} (Workbench)`, units: '1 px = 1 mm', sources: src, tools });
