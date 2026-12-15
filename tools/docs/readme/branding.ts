// Branding of the repository (2026-12-15): derives the image shown by the READMEs and the GitHub social preview from the
// branding illustration supplied by the author, docs/assets/branding/source/Airport-HRI-Lab-Branding.png (1254 × 1254,
// PNG with alpha and a C2PA manifest: generated with ChatGPT, gpt-image). The source is checked by SHA-256 and never
// modified. Its alpha is not opaque anywhere (97 % over most of the image, less on the orange band), so the README image
// is made opaque and only its corners are made transparent, rounded to a radius of 22 px at 640 px (about 11 px at the
// 320 px the READMEs show): one PNG that reads the same on the light and the dark theme, loaded with a plain <img> and a
// relative path (GitHub Mobile does not resolve the <source srcset> of a <picture> in a private repository, which is what
// broke the previous header on iPhone). 640 px is twice the shown width (Retina) and keeps the PNG under 1 MiB (check
// S-1 of check-readme.ts). The social preview (1280 × 640, the size GitHub recommends) shows the whole illustration at
// 640 × 640 in the centre, over a blurred and darkened enlargement of itself: nothing is cropped and no text is added.
// Every output is recorded in the manifest.
// Usage: node --no-warnings tools/docs/readme/branding.ts
import { execFileSync } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { abs, sha256File } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';

const SOURCE = 'docs/assets/branding/source/Airport-HRI-Lab-Branding.png';
const SOURCE_SHA256 = '52cec70ea2a823012811b737a9910e20a8483ea9ac5d427ed267ada828152e2f';
const OUT = 'docs/assets/branding';
const TOOL = 'tools/docs/readme/branding.ts';
const got = sha256File(SOURCE);
if (got !== SOURCE_SHA256) throw new Error(`${SOURCE}: sha256 ${got}, expected ${SOURCE_SHA256}: the source illustration must not change`);
const ffmpeg = (...a: string[]) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...a], { stdio: ['ignore', 'inherit', 'inherit'] });
const ffmpegVersion = execFileSync('ffmpeg', ['-version'], { encoding: 'utf8' }).split('\n')[0]!.replace(/^ffmpeg version (\S+).*/, '$1');
const probe = (f: string) => execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', abs(f)], { encoding: 'utf8' }).trim();
mkdirSync(abs(OUT), { recursive: true });
const SIZE = 1254, README_PX = 640, RADIUS = 22; // README PNG: 640 px, corner radius 22 px
/** alpha of a rounded rectangle of radius r, anti-aliased over half a pixel (distance to the nearest corner centre) */
const rounded = (r: number) => `clip(${r}+0.5-hypot(max(max(${r}-X,0),max(X-(W-1-${r}),0)),max(max(${r}-Y,0),max(Y-(H-1-${r}),0))),0,1)`;
const opaque = "format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='255*gte(alpha(X,Y),1)'"; // the illustration made opaque

// 1. the README image: opaque, scaled to 640 px, transparent rounded corners, PNG with alpha
const readme = `${OUT}/branding.png`;
ffmpeg('-i', abs(SOURCE), '-filter_complex', `[0:v]${opaque},scale=${README_PX}:${README_PX}:flags=lanczos,format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='255*${rounded(RADIUS)}'`, '-frames:v', '1', '-pix_fmt', 'rgba', '-compression_level', '100', '-pred', 'mixed', abs(readme));
if (probe(readme) !== `${README_PX},${README_PX}`) throw new Error(`${readme}: not ${README_PX} × ${README_PX}`);
record(readme, { format: 'png', reproducibility: 'visual', command: `node --no-warnings ${TOOL}`, sources: [SOURCE, TOOL], tools: { ffmpeg: ffmpegVersion },
  params: { pixels: `${README_PX} × ${README_PX}`, shownWidthPx: 320, cornerRadiusPx: RADIUS, alpha: 'opaque except the rounded corners' },
  limitations: ['Conceptual branding illustration supplied by the author (generated with ChatGPT, gpt-image, per its C2PA manifest), not a capture of the simulator.', 'The source PNG is made opaque and scaled; its C2PA manifest is not carried over.'] });

// 2. the social preview: the whole illustration (opaque, flattened on #0d1117, full resolution) centred at 640 × 640 over a
//    blurred, darkened enlargement of itself; the flattened frame is kept only in the cache
const flat = 'tools/docs/.cache/branding-dark-flat.png'; mkdirSync(abs('tools/docs/.cache'), { recursive: true });
ffmpeg('-i', abs(SOURCE), '-filter_complex', `color=c=0x0d1117:s=${SIZE}x${SIZE}:d=1[bg];[0:v]${opaque}[fg];[bg][fg]overlay=format=auto,format=rgb24`, '-frames:v', '1', abs(flat));
const social = `${OUT}/social-preview.jpg`;
ffmpeg('-i', abs(flat), '-filter_complex', '[0:v]scale=1280:1280,crop=1280:640:0:320,boxblur=30:3,eq=brightness=-0.22:saturation=0.9[bg];[0:v]scale=640:640[fg];[bg][fg]overlay=320:0', '-frames:v', '1', '-pix_fmt', 'yuvj420p', '-q:v', '3', abs(social));
if (probe(social) !== '1280,640') throw new Error(`${social}: not 1280 × 640`);
record(social, { format: 'jpeg', reproducibility: 'visual', command: `node --no-warnings ${TOOL}`, sources: [SOURCE, TOOL], tools: { ffmpeg: ffmpegVersion },
  params: { canvas: '1280 × 640', illustration: '640 × 640 centred, opaque, on #0d1117', background: 'the same image enlarged to cover, box blur 30 (3 passes), brightness −0.22, saturation 0.9' },
  limitations: ['For GitHub Settings → General → Social preview, which has no API: uploaded by hand.', 'Conceptual branding illustration, not a capture of the simulator.'] });

for (const f of [readme, social]) {
  const bytes = statSync(abs(f)).size; if (bytes > 1048576) throw new Error(`${f}: ${bytes} bytes, over 1 MiB`);
  console.log(`${f}: ${probe(f).replace(',', ' × ')} · ${(bytes / 1024).toFixed(1)} KiB · sha256 ${sha256File(f).slice(0, 16)}`);
}
console.log('BRANDING OK');
