// F.3 · Text metadata of the committed PNG files. Blender writes into every PNG it renders the render date and time, the
// render time, the frame, the camera, the scene and the path of the .blend, which includes the local user folder: the
// bytes change on every run, the pixels do not. This tool
//   - scans every PNG tracked by Git and lists its text chunks (tEXt, iTXt, zTXt, tIME);
//   - with --normalize <png…>, removes those chunks from the named files, keeping every other chunk byte for byte, and
//     requires the decoded pixels (lib/png.ts) to be identical before and after; the manifest entry keeps its generator,
//     command and inputs, gains this tool as an input and a limitation that says what was removed, and takes the new
//     size and SHA-256 (lib/manifest.ts amend());
//   - writes docs/technical/validation/png-metadata.json: per PNG the chunks found (values of keywords that hold a local
//     path are not copied), and a check that no tracked PNG keeps Blender metadata or a local path.
// The generators of the masks (robot/blender.ts, t4/blender.ts) are not changed: after running them again, run this tool
// with --normalize on their masks (TOOLS.md §4). blender-inspect.ts turns the metadata off in Blender itself.
// Usage: node --no-warnings tools/docs/validation/png-metadata.ts [--normalize <png> …]
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { abs, REPO, sha256File } from '../lib/env.ts';
import { amend, record } from '../lib/manifest.ts';
import { isBlenderMetadata, LOCAL_PATH, pixelHash, stripText, textMetadata } from '../lib/png.ts';

const TOOL = 'tools/docs/validation/png-metadata.ts', OUT = 'docs/technical/validation/png-metadata.json';
// F.3.1 (F3R-10): the text of tEXt, zTXt and iTXt is decoded; personal paths and Blender's metadata are told apart by
// lib/png.ts (LOCAL_PATH, isBlenderMetadata), so a lone date is not taken for Blender
const i = process.argv.indexOf('--normalize'), targets = i >= 0 ? process.argv.slice(i + 1).filter((a) => !a.startsWith('--')) : [];

const normalized: Array<Record<string, unknown>> = [];
for (const p of targets) {
  const before = readFileSync(abs(p)), meta = textMetadata(before);
  if (meta.length === 0) { normalized.push({ path: p, removed: [], note: 'no text chunk; left as it was' }); continue; }
  const after = stripText(before), pb = pixelHash(before), pa = pixelHash(after);
  if (pb.sha256 !== pa.sha256) throw new Error(`${p}: the decoded pixels would change`);
  writeFileSync(abs(p), after);
  const e = amend(p, (x) => ({
    ...x,
    sources: [...x.sources.filter((s) => s.path !== TOOL), { path: TOOL, sha256: sha256File(TOOL) }],
    command: x.command.includes(TOOL) ? x.command : `${x.command} && node --no-warnings ${TOOL} --normalize ${p}`,
    limitations: [...(x.limitations ?? []).filter((l) => !l.startsWith('F.3:')), `F.3: the text metadata written by the renderer (${meta.map((m) => m.keyword).join(', ')}) was removed by ${TOOL}; the decoded pixels are identical (SHA-256 ${pa.sha256.slice(0, 16)}…).`],
  }));
  normalized.push({ path: p, beforeRef: execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: REPO, encoding: 'utf8' }).trim(), bytesBefore: before.length, bytesAfter: after.length, sha256Before: createHash('sha256').update(before).digest('hex'), sha256After: e.sha256, removed: meta.map((m) => m.keyword), localPathRemoved: meta.some((m) => LOCAL_PATH.test(m.value)), pixels: { ...pa, identical: true } });
  console.log(`normalized ${p}: removed ${meta.map((m) => m.keyword).join(', ')} · pixels identical`);
}

// scan of every tracked PNG
const pngs = execFileSync('git', ['ls-files', '*.png'], { cwd: REPO, encoding: 'utf8' }).trim().split('\n').filter(Boolean);
const rows = pngs.map((p) => {
  const m = textMetadata(readFileSync(abs(p)));
  return { path: p, chunks: m.map((x) => ({ chunk: x.chunk, keyword: x.keyword, value: LOCAL_PATH.test(x.value) ? '(local path, not copied)' : x.value })), blender: isBlenderMetadata(m.map((x) => x.keyword)), localPath: m.some((x) => LOCAL_PATH.test(x.value)) };
}).filter((r) => r.chunks.length > 0);
const withBlender = rows.filter((r) => r.blender).map((r) => r.path), withLocal = rows.filter((r) => r.localPath).map((r) => r.path);
const prev = (() => { try { return JSON.parse(readFileSync(abs(OUT), 'utf8')) as { normalized?: Array<Record<string, unknown>> }; } catch { return {}; } })();
// F.3.1: the files normalized earlier are checked again on every scan, against their version before the normalization
// (beforeRef; the F.3 normalization was applied to the files of 5968f7a), with the pixel resolution of lib/png.ts
const recheck = (e: Record<string, unknown>) => {
  const p = e['path'] as string, ref = (e['beforeRef'] as string | undefined) ?? '5968f7a';
  const before = execFileSync('git', ['show', `${ref}:${p}`], { cwd: REPO, maxBuffer: 1 << 28 }), now = readFileSync(abs(p)), hb = pixelHash(before), hn = pixelHash(now);
  return { ...e, beforeRef: ref, pixels: { ...hn, identical: hb.sha256 === hn.sha256, hash: 'resolved RGBA, 16 bits per sample (lib/png.ts, F.3.1)' }, textChunksNow: textMetadata(now).length };
};
const norm = (targets.length ? normalized : (prev.normalized ?? [])).map((e) => ('path' in e && 'removed' in e && (e['removed'] as unknown[]).length ? recheck(e as Record<string, unknown>) : e));
const ok = withBlender.length === 0 && withLocal.length === 0 && norm.every((e) => (e as { pixels?: { identical?: boolean } }).pixels?.identical !== false);
writeFileSync(abs(OUT), JSON.stringify({
  note: 'Text chunks (tEXt, zTXt, iTXt decoded; tIME) of the PNG files tracked by Git. «normalized» = files whose text chunks were removed by this tool; on every scan each is checked again against its version before the normalization (beforeRef), comparing the resolved RGBA pixels (lib/png.ts, F.3.1). Values that hold a local path are not copied.',
  tracked: pngs.length, withTextChunks: rows.length, withBlenderMetadata: withBlender, withLocalPath: withLocal, passed: ok,
  normalized: norm, rows,
}, null, 2) + '\n');
record(OUT, { format: 'json', reproducibility: 'documentary', command: `node --no-warnings ${TOOL}`, sources: [TOOL, 'tools/docs/lib/png.ts'] });
console.log(`${pngs.length} tracked PNG · ${rows.length} with text chunks · Blender metadata ${withBlender.length} · local path ${withLocal.length}`);
for (const p of [...new Set([...withBlender, ...withLocal])]) console.log(`  ${p}`);
if (!ok) process.exitCode = 1;
