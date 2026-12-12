// C · Heavy T4 models kept OUT of Git (size budget, Work review of 6f84474): textured scene GLBs and the Blender model.
// They are staged in tools/docs/.cache/release (gitignored), recorded in the manifest with their SHA-256 and published as
// assets of a versioned release of the PRIVATE repository. No Git LFS.
// Usage: node --no-warnings tools/docs/t4/release.ts             → records the staged files (manifest + release.json)
//        node --no-warnings tools/docs/t4/release.ts --publish   → also creates the private release and uploads them
//        node --no-warnings tools/docs/t4/release.ts --download  → downloads the assets into the staging folder
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { abs, git, REPO, sha256File, sourceCommit } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';

export const T4_RELEASE = {
  tag: 'docs-t4-models-c1', title: 'Airport HRI Lab · modelos pesados de la T4 (documentación de ingeniería, fase C, versión 1)',
  dir: 'tools/docs/.cache/release',
  files: ['terminal_ab_textured.glb', 'terminal_facturacion_textured.glb', 'terminal_t4.blend'],
  sha256: (p: string) => sha256File(p),
};
const INDEX = 'docs/technical/models/t4/release.json';

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const gh = (...a: string[]) => execFileSync('gh', a, { cwd: REPO, encoding: 'utf8' }).trim();
  if (process.argv.includes('--download')) {
    mkdirSync(abs(T4_RELEASE.dir), { recursive: true });
    gh('release', 'download', T4_RELEASE.tag, '--dir', abs(T4_RELEASE.dir), '--clobber');
    console.log(`descargado en ${T4_RELEASE.dir}; verifica con tools/docs/validation/manifest-check.ts`);
    process.exit(0);
  }
  const files = T4_RELEASE.files.map((f) => `${T4_RELEASE.dir}/${f}`);
  for (const p of files) if (!existsSync(abs(p))) { console.error(`Falta ${p} (tools/docs/t4/browser.ts y tools/docs/t4/blender.ts lo generan).`); process.exit(2); }
  const visual = 'visual' as const;
  const meta: Record<string, { command: string; sources: string[]; limitations: string[]; variant: string }> = {
    'terminal_ab_textured.glb': { command: 'node --no-warnings tools/docs/t4/browser.ts', variant: 'escenario A/B · con texturas canvas', sources: ['src/scene/Terminal.tsx', 'src/scene/textures.ts', 'src/data/floorplans/t4-p2-checkin.json', 'tools/docs/web/terminal.tsx', 'tools/docs/t4/browser.ts'], limitations: ['Texturas canvas generadas en el navegador (fuentes del sistema): el binario puede variar entre equipos; la geometría coincide con terminal_ab_geometry.glb.'] },
    'terminal_facturacion_textured.glb': { command: 'node --no-warnings tools/docs/t4/browser.ts', variant: 'escenario facturación · con texturas canvas (tiras de números, rótulos, panel de vuelos)', sources: ['src/scene/Terminal.tsx', 'src/scene/Checkin.tsx', 'src/scene/textures.ts', 'src/scene/checkinTextures.ts', 'src/data/floorplans/t4-p2-checkin.json', 'src/data/checkin/t4-p2.checkin.json', 'tools/docs/web/terminal.tsx', 'tools/docs/t4/browser.ts'], limitations: ['Texturas canvas generadas en el navegador (fuentes del sistema): el binario puede variar entre equipos; la geometría coincide con terminal_facturacion_geometry.glb.'] },
    'terminal_t4.blend': { command: 'node --no-warnings tools/docs/t4/blender.ts', variant: 'modelo editable con ambos escenarios (colecciones T4 · A/B y T4 · facturación) y estudio', sources: ['tools/docs/blender/build_t4_blend.py', 'tools/docs/t4/blender.ts'], limitations: ['Modelo de malla importado del GLB, no CAD ni BIM. Cámaras y soles en la colección Estudio; la geometría no se modifica.'] },
  };
  const rows = files.map((p) => { const f = p.split('/').at(-1)!; return { asset: f, bytes: statSync(abs(p)).size, sha256: sha256File(p), producedBy: meta[f]!.command }; });
  for (const p of files) { const f = p.split('/').at(-1)!, m = meta[f]!; record(p, { format: f.split('.').at(-1)!, reproducibility: visual, command: m.command, variant: m.variant, units: 'm', sources: m.sources, limitations: m.limitations, release: { tag: T4_RELEASE.tag, asset: f } }); }
  writeFileSync(abs(INDEX), JSON.stringify({ schema: 'airport-hri-lab/docs-release@1', tag: T4_RELEASE.tag, title: T4_RELEASE.title, visibility: 'release del repositorio privado (sin Git LFS); no distribuir', sourceCommit: sourceCommit(), download: `gh release download ${T4_RELEASE.tag} --dir ${T4_RELEASE.dir}  (o: node --no-warnings tools/docs/t4/release.ts --download)`, assets: rows }, null, 2) + '\n');
  record(INDEX, { format: 'json', reproducibility: 'documentary', command: 'node --no-warnings tools/docs/t4/release.ts', sources: files.map((p) => ({ path: p, sha256: sha256File(p) })) });
  for (const r of rows) console.log(`${r.asset} · ${(r.bytes / 1048576).toFixed(2)} MB · ${r.sha256}`);
  if (process.argv.includes('--publish')) {
    const branch = git('rev-parse', '--abbrev-ref', 'HEAD');
    const notes = `Modelos pesados de la documentación de ingeniería (fase C), fuera de Git por presupuesto de tamaño. Repositorio privado: no distribuir.\n\nGeometría del simulador en la etiqueta final-2026-12-11 (${sourceCommit().slice(0, 7)}); rama de documentación ${branch} (${git('rev-parse', '--short', 'HEAD')}).\n\n| Archivo | Bytes | SHA-256 |\n|---|---|---|\n${rows.map((r) => `| ${r.asset} | ${r.bytes} | \`${r.sha256}\` |`).join('\n')}\n\nÍndice y hashes en docs/technical/models/t4/release.json y docs/technical/validation/manifest.json.`;
    const notesPath = abs('tools/docs/.cache/release-notes.md'); writeFileSync(notesPath, notes);
    let exists = true; try { gh('release', 'view', T4_RELEASE.tag); } catch { exists = false; }
    if (exists) gh('release', 'upload', T4_RELEASE.tag, ...files.map(abs), '--clobber');
    else gh('release', 'create', T4_RELEASE.tag, ...files.map(abs), '--target', branch, '--title', T4_RELEASE.title, '--notes-file', notesPath, '--prerelease');
    console.log(`release ${T4_RELEASE.tag} ${exists ? 'actualizada' : 'creada'} (privada, prerelease)`);
  }
}
