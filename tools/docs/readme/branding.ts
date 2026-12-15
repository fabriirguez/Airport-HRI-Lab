// Branding of the repository (2026-12-15): derives the images shown by the READMEs and the GitHub social preview from the
// branding illustration supplied by the author, docs/assets/branding/source/Airport-HRI-Lab-Branding.png (1254 × 1254,
// PNG with alpha and a C2PA manifest: generated with ChatGPT, gpt-image). The source is checked by SHA-256 and never
// modified. Its alpha is not opaque anywhere (97 % over most of the image, less on the orange band), so it is flattened
// on the two backgrounds of GitHub: white for the light theme and #0d1117 for the dark one, with corners rounded to a
// radius of 44 px (about 14 px at the 400 px the READMEs show) so that the corners carry the theme background. The social preview (1280 × 640,
// the size GitHub recommends) shows the whole illustration at 640 × 640 in the centre, over a blurred and darkened
// enlargement of itself: nothing is cropped and no text is added. Every output is a JPEG under 1 MiB (check S-1 of
// check-readme.ts) and is recorded in the manifest.
// Usage: node --no-warnings tools/docs/readme/branding.ts
import { execFileSync } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { abs, sha256File } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';

const SOURCE = 'docs/assets/branding/source/Airport-HRI-Lab-Branding.png';
const SOURCE_SHA256 = '52cec70ea2a823012811b737a9910e20a8483ea9ac5d427ed267ada828152e2f';
const OUT = 'docs/assets/branding';
const TOOL = 'tools/docs/readme/branding.ts';
const SIZE = 1254;
const RADIUS = 44; // px in the 1254 px image
// alpha of a rounded rectangle, anti-aliased over half a pixel: the distance to the nearest corner centre against the radius
const ROUNDED = `clip(${RADIUS}+0.5-hypot(max(max(${RADIUS}-X,0),max(X-(W-1-${RADIUS}),0)),max(max(${RADIUS}-Y,0),max(Y-(H-1-${RADIUS}),0))),0,1)`;

const got = sha256File(SOURCE);
if (got !== SOURCE_SHA256) throw new Error(`${SOURCE}: sha256 ${got}, expected ${SOURCE_SHA256}: the source illustration must not change`);
const ffmpeg = (...a: string[]) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...a], { stdio: ['ignore', 'inherit', 'inherit'] });
const ffmpegVersion = execFileSync('ffmpeg', ['-version'], { encoding: 'utf8' }).split('\n')[0]!.replace(/^ffmpeg version (\S+).*/, '$1');
const probe = (f: string) => execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', abs(f)], { encoding: 'utf8' }).trim();
mkdirSync(abs(OUT), { recursive: true });

// 1. the illustration with rounded corners, flattened on each GitHub background, full resolution, JPEG 4:4:4 at quality 2 (~200 KB)
const flat: Record<'light' | 'dark', string> = { light: 'white', dark: '0x0d1117' };
for (const [theme, color] of Object.entries(flat)) {
  const out = `${OUT}/branding-${theme}.jpg`;
  ffmpeg('-i', abs(SOURCE), '-filter_complex', `color=c=${color}:s=${SIZE}x${SIZE}:d=1[bg];[0:v]format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='alpha(X,Y)*${ROUNDED}'[fg];[bg][fg]overlay=format=auto,format=rgb24`, '-frames:v', '1', '-pix_fmt', 'yuvj444p', '-q:v', '2', abs(out));
  if (probe(out) !== `${SIZE},${SIZE}`) throw new Error(`${out}: not ${SIZE} × ${SIZE}`);
  record(out, { format: 'jpeg', reproducibility: 'visual', command: `node --no-warnings ${TOOL}`, sources: [SOURCE, TOOL], tools: { ffmpeg: ffmpegVersion }, variant: theme,
    params: { background: theme === 'light' ? '#ffffff' : '#0d1117', cornerRadiusPx: RADIUS, pixelFormat: 'yuvj444p', quality: 2 },
    limitations: ['Conceptual branding illustration supplied by the author (generated with ChatGPT, gpt-image, per its C2PA manifest), not a capture of the simulator.', `The source PNG is flattened on the ${theme}-theme background of GitHub; its C2PA manifest is not carried over to the JPEG.`] });
}

// 2. the social preview: the whole illustration centred at 640 × 640 over a blurred, darkened enlargement of itself
const social = `${OUT}/social-preview.jpg`;
ffmpeg('-i', abs(`${OUT}/branding-dark.jpg`), '-filter_complex', '[0:v]scale=1280:1280,crop=1280:640:0:320,boxblur=30:3,eq=brightness=-0.22:saturation=0.9[bg];[0:v]scale=640:640[fg];[bg][fg]overlay=320:0', '-frames:v', '1', '-pix_fmt', 'yuvj420p', '-q:v', '3', abs(social));
if (probe(social) !== '1280,640') throw new Error(`${social}: not 1280 × 640`);
record(social, { format: 'jpeg', reproducibility: 'visual', command: `node --no-warnings ${TOOL}`, sources: [`${OUT}/branding-dark.jpg`, TOOL], tools: { ffmpeg: ffmpegVersion },
  params: { canvas: '1280 × 640', illustration: '640 × 640 centred', background: 'the dark-theme image enlarged to cover, box blur 30 (3 passes), brightness −0.22, saturation 0.9' },
  limitations: ['For GitHub Settings → General → Social preview, which has no API: uploaded by hand.', 'Conceptual branding illustration, not a capture of the simulator.'] });

for (const f of [`${OUT}/branding-light.jpg`, `${OUT}/branding-dark.jpg`, social]) {
  const bytes = statSync(abs(f)).size; if (bytes > 1048576) throw new Error(`${f}: ${bytes} bytes, over 1 MiB`);
  console.log(`${f}: ${probe(f).replace(',', ' × ')} · ${(bytes / 1024).toFixed(1)} KiB · sha256 ${sha256File(f).slice(0, 16)}`);
}
console.log('BRANDING OK');
