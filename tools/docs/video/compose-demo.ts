// Demonstration video · step 2 of 2: montage of the takes recorded by record-demo.ts into one MP4 (H.264, 1920 × 1080,
// 30 fps, no audio). The frames of the simulator are used as they were captured: each take is cut between two of its
// marks and converted to constant 30 fps from the real frame timestamps (no speed change, no retouching). What is added:
//   - an opening and a closing card, and brief lower-third titles, drawn from HTML with the identity of the repository
//     (palette of docs/assets/readme/README.md, system font stack, the Spanish dark logo);
//   - fades of 0.6 s between takes.
// Every title names the video as a technical demonstration; the closing card says that the passenger is driven by a script
// and that no participant takes part. The figures in the titles (build, attempt, session) are read from recording.json.
// Writes <out>/<name>.mp4, <out>/thumbnail.jpg (a frame of that MP4) and <out>/contact-sheet.jpg (review only). With
// --repo it also writes, in the repository: docs/technical/video/demo-video.json, docs/technical/video/demo-session.json,
// docs/assets/readme/demo-video.jpg and the release copy tools/docs/.cache/release/<name>.mp4, recorded in the manifest.
// Usage: node --no-warnings tools/docs/video/compose-demo.ts --rec <recording folder> --out <folder> [--repo]
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { abs, sha256 } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';

const arg = (k: string, d?: string) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1]! : d; };
const REC = arg('--rec')!, OUT = arg('--out')!, REPO_OUTPUTS = process.argv.includes('--repo');
if (!REC || !OUT) throw new Error('usage: --rec <recording folder> --out <folder> [--repo]');
export const NAME = 'Airport-HRI-Lab_Academic-Edition-v1.0_demostracion-tecnica';
const RELEASE_TAG = 'academic-edition-v1.0', FPS = 30, FADE = 0.6, W = 1920, H = 1080;

type Frame = { file: string; ts: number };
type Rec = { chrome: string; webglRenderer: string; viewport: { width: number; height: number; deviceScaleFactor: number }; recordedAt: string; build: { shown: string; commit: string };
  attempt: { outcome: string; errors: number; helps: number; closedAt: number; acceptedAt: number }; robotStates: unknown[];
  session: { sessionId: string; participantCode: string; sessionType: string; schema: string; automatedTest: boolean; events: number; poses: number; attempts: number; sha256: string; build: { commit: string; treeClean: boolean } };
  takes: Array<{ name: string; mode: string; frames: Frame[]; fps: number; p95GapMs: number; maxGapMs: number; seconds: number; startedAt: number; stoppedAt: number }>; marks: Array<{ name: string; take: string; t: number }> };
const rec = JSON.parse(readFileSync(join(REC, 'recording.json'), 'utf8')) as Rec;
// the recording must be of the frozen build (clean tree), an automated test with the attempt closed, and session.json must
// be the very file it recorded (hash and metadata): otherwise the titles below would state what the frames do not show
{
  const sessionText = readFileSync(join(REC, 'session.json')), sj = JSON.parse(sessionText.toString('utf8')) as { meta: { sessionId: string; participantCode: string; automatedTest?: boolean; build: { commit: string; treeClean: boolean } } };
  const problems = [
    ...((rec as { passed?: boolean }).passed === false ? ['the recorder marked the recording as not valid'] : []),
    ...(/^7976663/.test(rec.build.commit) && /árbol limpio/.test(rec.build.shown) ? [] : [`build shown «${rec.build.shown}»`]),
    ...(/^7976663/.test(rec.session.build.commit) && rec.session.build.treeClean === true ? [] : ['session build not 7976663 with a clean tree']),
    ...(rec.session.automatedTest === true ? [] : ['session not flagged as automated test']),
    ...(rec.attempt.outcome === 'success_independent' ? [] : [`attempt outcome ${rec.attempt.outcome}`]),
    ...(sha256(sessionText) === rec.session.sha256 ? [] : ['session.json is not the file of recording.json (SHA-256)']),
    ...(sj.meta.sessionId === rec.session.sessionId && sj.meta.participantCode === rec.session.participantCode && sj.meta.automatedTest === true && sj.meta.build.commit === rec.session.build.commit ? [] : ['session.json metadata differ from recording.json']),
  ];
  if (problems.length) throw new Error(`recording refused: ${problems.join('; ')}`);
}
mkdirSync(join(OUT, 'clips'), { recursive: true }); mkdirSync(join(OUT, 'titles'), { recursive: true });
const at = (take: string, name: string) => { const m = rec.marks.find((x) => x.take === take && x.name === name); if (!m) throw new Error(`no mark ${take}/${name}`); return m.t; };
const take = (name: string) => rec.takes.find((t) => t.name === name)!;
const firstFrame = (name: string) => take(name).frames[0]!.ts;
const ffmpeg = (...a: string[]) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...a], { stdio: ['ignore', 'inherit', 'inherit'] });
/** width and height from the SOF marker of a JPEG file */
function jpegSize(file: string): { width: number; height: number } {
  const b = readFileSync(file);
  for (let i = 2; i + 9 < b.length;) { const m = b[i + 1]!; if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) }; i += 2 + b.readUInt16BE(i + 2); }
  throw new Error(`${file}: no SOF marker`);
}
const probe = (f: string) => JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration,size,bit_rate:stream=codec_name,profile,level,width,height,pix_fmt,r_frame_rate,nb_frames,color_space,color_primaries,color_transfer,color_range', '-of', 'json', f], { encoding: 'utf8' })) as { streams: Array<Record<string, string | number>>; format: Record<string, string> };

// ── the edit: cards and takes in order; each take between two marks (epoch seconds of the recording)
type Pos = 'passenger' | 'panel' | 'json' | 'replay';
type Title = { from: number; to: number; title: string; sub: string };
// holdFirst: Chrome sends a screencast frame only when the page paints; on a static page (the JSON file) the first frame
// comes when it starts to scroll, and the page has not changed before it, so that frame is held from the start of the clip
type Clip = { kind: 'card'; card: 'opening' | 'closing'; seconds: number } | { kind: 'take'; take: string; from: number; to: number; pos: Pos; titles: Title[]; holdFirst?: boolean };
const P = (n: string) => at('passenger', n), R = (n: string) => at('researcher', n), J = (n: string) => at('json', n), Y = (n: string) => at('replay', n);
const a = rec.attempt, s = rec.session, commit12 = rec.build.commit.slice(0, 12);
const date = rec.recordedAt.slice(0, 10).split('-').reverse().join('-');
const EDIT: Clip[] = [
  { kind: 'card', card: 'opening', seconds: 5.5 },
  { kind: 'take', take: 'passenger', from: P('welcome') + 0.2, to: P('success') + 4.0, pos: 'passenger', titles: [
    { from: P('welcome') + 0.9, to: P('start') - 0.2, title: 'Tarea del pasajero', sub: 'Llegar al mostrador A con ayuda del robot. El pasajero lo conduce un guion automatizado.' },
    { from: P('start') + 0.4, to: P('look') - 0.1, title: '«Compañero»', sub: 'El robot de servicio simulado del proyecto.' },
    { from: P('look') + 0.2, to: P('select') - 0.2, title: 'Terminal T4 · nivel 2', sub: 'Sector de facturación: reconstrucción didáctica a partir de referencias públicas (escenario hipotético).' },
    { from: P('select') + 0.2, to: P('guide') + 1.2, title: 'Selección del mostrador', sub: 'En la pantalla del robot: Pedir ayuda → Mostrador A → Guíame.' },
    { from: P('guide') + 1.8, to: P('guide') + 14, title: 'Guiado', sub: '«Sígueme»: el robot conduce al pasajero y muestra la distancia que queda.' },
    { from: P('guide') + 19, to: P('arrived') - 1.5, title: '«Compañero» · supuestos de simulación', sub: 'Diseño del proyecto: dimensiones y cinemática supuestas. Seguimiento fijo, colisiones desactivadas, tiempo real (×1).' },
    { from: P('arrived') - 0.6, to: P('success') - 0.3, title: 'Llegada', sub: 'El robot espera en el mostrador A; el pasajero entra en su zona de espera.' },
    { from: P('success'), to: P('success') + 4.0, title: 'Intento cerrado', sub: `Resultado ${a.outcome} · ${a.errors} errores · ${a.helps} ayudas.` },
  ] },
  { kind: 'take', take: 'researcher', from: R('panel'), to: R('export') + 2.8, pos: 'panel', titles: [
    { from: R('panel') + 0.8, to: R('export') - 1.9, title: 'Panel del investigador', sub: `Estado del intento, tiempo en tarea, condiciones y compilación ${commit12} (árbol limpio).` },
    { from: R('export') - 1.5, to: R('export') + 2.8, title: 'Exportación JSON', sub: `Un archivo por sesión: ${s.events} eventos, ${s.poses} poses y ${s.attempts} intento (esquema ${s.schema.split('/')[1]}).` },
  ] },
  { kind: 'take', take: 'json', from: J('file'), to: take('json').stoppedAt - 0.2, pos: 'json', holdFirst: true, titles: [
    { from: J('file') + 0.5, to: take('json').stoppedAt - 0.2, title: 'El archivo exportado', sub: `participantCode «${s.participantCode}» · sessionType «${s.sessionType}» · automatedTest: ${s.automatedTest}` },
  ] },
  // the replay page paints its first frame once the file is loaded: the clip starts there
  { kind: 'take', take: 'replay', from: Math.max(Y('empty') + 0.1, firstFrame('replay')), to: Y('prev-3') + 1.4, pos: 'replay', titles: [
    { from: Y('loaded'), to: Y('passenger-view') - 0.2, title: 'Replay (C10) · vista isométrica', sub: 'Carga el JSON exportado y reconstruye la sesión sin volver a simularla; aquí, a\u00a0×4.' },
    { from: Y('passenger-view') + 0.3, to: Y('pause') - 0.1, title: 'Replay · vista del pasajero', sub: 'Cada instante reconstruido: pantalla, estado del robot y posiciones.' },
    { from: Y('prev-1') - 0.2, to: Y('prev-3') + 1.4, title: 'Replay · eventos', sub: 'Saltos entre los eventos registrados de la sesión.' },
  ] },
  { kind: 'card', card: 'closing', seconds: 8 },
];

// ── titles and cards, drawn from HTML (transparent PNG for the lower thirds)
const FONT = `-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif`;
const C = { coral: '#ff6a4d', slate: '#30343b', shell: '#f6f3ec', screen: '#1d1f24', muted: '#c8ccd3' };
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const logo = readFileSync(abs('docs/assets/readme/logo-dark.es.svg'), 'utf8');
const PLACE: Record<Pos, string> = { passenger: 'left:24px;bottom:112px;max-width:840px', panel: 'left:24px;bottom:40px;max-width:900px', json: 'right:40px;bottom:40px;max-width:860px', replay: 'left:24px;bottom:40px;max-width:780px' };
const page0 = (body: string, bg: string) => `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;width:${W}px;height:${H}px;background:${bg};font-family:${FONT};-webkit-font-smoothing:antialiased}
.lt{position:absolute;box-sizing:border-box;background:rgba(29,31,36,.88);border-left:6px solid ${C.coral};border-radius:12px;padding:15px 26px 17px;color:${C.shell};box-shadow:0 8px 28px rgba(0,0,0,.28)}
.ov{font-size:14px;font-weight:700;letter-spacing:.16em;color:${C.coral};text-transform:uppercase;margin-bottom:5px}
.ti{font-size:33px;font-weight:650;line-height:1.15}.su{font-size:21px;color:${C.muted};margin-top:6px;line-height:1.32}
.card{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding:0 170px;color:${C.shell}}
.card svg{width:820px;height:auto}.rule{width:96px;height:6px;border-radius:3px;background:${C.coral};margin:34px 0 26px}
.big{font-size:46px;font-weight:700;line-height:1.15}.mid{font-size:26px;color:${C.muted};margin-top:14px;line-height:1.4}
.li{font-size:24px;color:${C.shell};line-height:1.45;margin:6px 0;padding-left:26px;position:relative}.li:before{content:'';position:absolute;left:0;top:.62em;width:10px;height:10px;border-radius:2px;background:${C.coral}}
.foot{font-size:20px;color:${C.muted};margin-top:40px;line-height:1.5}</style></head><body>${body}</body></html>`;
const lowerThird = (t: Title, pos: Pos) => page0(`<div class="lt" style="${PLACE[pos]}"><div class="ov">Demostración técnica</div><div class="ti">${esc(t.title)}</div><div class="su">${esc(t.sub)}</div></div>`, 'transparent');
const CARDS = {
  opening: page0(`<div class="card">${logo}<div class="rule"></div><div class="big">Academic Edition v1.0 · demostración técnica</div>
    <div class="mid">Ejecución real del simulador: versión funcional <b>final-2026-12-11</b> (${rec.build.commit.slice(0, 7)}), build de producción de un clon limpio.</div>
    <div class="mid">Sesión de prueba automatizada, sin participantes · grabada el ${date}.</div></div>`, C.screen),
  closing: page0(`<div class="card">${logo.replace('<svg ', '<svg style="width:560px" ')}<div class="rule"></div><div class="big">Demostración técnica · Academic Edition v1.0</div><div style="margin-top:22px">
    <div class="li">Simulador real, versión <b>final-2026-12-11</b> (${rec.build.commit.slice(0, 7)}, árbol limpio), en Google Chrome: vista de 1280 × 720 a escala 1,5, vídeo de 1920 × 1080.</div>
    <div class="li">El pasajero lo conduce un guion automatizado (sesión «${esc(s.participantCode)}», prueba automática): no participa ninguna persona.</div>
    <div class="li">No se ha realizado ningún estudio con participantes; el vídeo no muestra resultados de personas.</div>
    <div class="li">Títulos y fundidos añadidos en el montaje; las imágenes del simulador no se han retocado ni escalado.</div></div>
    <div class="foot">Fabricio Andree Rodriguez Laura · «Robótica de Servicio», UCJC · Ingeniería en Robótica e IA<br>github.com/fabriirguez/Airport-HRI-Lab · repositorio privado</div></div>`, C.screen),
};
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const tp = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })).newPage();
const draw = async (html: string, file: string, transparent: boolean) => { await tp.setContent(html); await tp.evaluate(() => document.fonts.ready); await tp.screenshot({ path: file, omitBackground: transparent }); };
for (const c of ['opening', 'closing'] as const) await draw(CARDS[c], join(OUT, 'titles', `${c}.png`), false);

// ── each take → a clip at constant 30 fps, from the real frame timestamps
const clips: Array<{ file: string; seconds: number; origin?: number }> = [];
let k = 0;
/** recording time (epoch s) of the first frame of each take clip: the time 0 of its encoded clip */
const origins = new Map<Clip, number>();
for (const c of EDIT) {
  const file = join(OUT, 'clips', `${String(k++).padStart(2, '0')}.mp4`);
  if (c.kind === 'card') {
    ffmpeg('-loop', '1', '-framerate', String(FPS), '-t', String(c.seconds), '-i', join(OUT, 'titles', `${c.card}.png`), '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-r', String(FPS), file);
  } else {
    const fr = take(c.take).frames; let i0 = 0; fr.forEach((f, i) => { if (f.ts <= c.from) i0 = i; });
    // each JPEG is opened with a 1/1000 time base (option framerate 1000): with the default of the image demuxer (25 per
    // second) the frame times would be rounded to 40 ms before the conversion to 30 fps, duplicating and dropping frames
    const lines = ['ffconcat version 1.0']; let seconds = 0, origin: number | null = null;
    for (let i = i0; i < fr.length && fr[i]!.ts < c.to; i++) {
      const start = i === i0 && c.holdFirst ? c.from : Math.max(fr[i]!.ts, c.from), end = Math.min(fr[i + 1]?.ts ?? c.to, c.to);
      if (end > start) { origin ??= start; lines.push(`file '${join(REC, 'takes', c.take, fr[i]!.file)}'`, 'option framerate 1000', `duration ${(end - start).toFixed(6)}`); seconds += end - start; }
    }
    // the concat demuxer drops the duration of its last entry unless that file is listed once more; the clip is then cut
    // at the sum of the durations (-t)
    lines.push(lines.at(-3)!, 'option framerate 1000');
    origins.set(c, origin!);
    writeFileSync(`${file}.txt`, lines.join('\n') + '\n');
    // every frame of the clip must be 1920 × 1080 (size read from its JPEG header): nothing is scaled or cropped
    for (let i = i0; i < fr.length && fr[i]!.ts < c.to; i++) {
      const d = jpegSize(join(REC, 'takes', c.take, fr[i]!.file));
      if (d.width !== W || d.height !== H) throw new Error(`take ${c.take}, ${fr[i]!.file}: ${d.width} × ${d.height}, not ${W} × ${H}`);
    }
    // JPEG = full-range BT.601 → limited-range BT.709 (HD video)
    ffmpeg('-f', 'concat', '-safe', '0', '-i', `${file}.txt`, '-t', seconds.toFixed(3), '-vf', `fps=${FPS},scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-r', String(FPS), file);
  }
  clips.push({ file, seconds: Number(probe(file).streams[0]!.nb_frames) / FPS, ...(c.kind === 'take' ? { origin: origins.get(c)! } : {}) });
}

// ── timeline: clip i starts at Σ(previous) − i·FADE; titles placed from their marks
const starts = clips.map((_, i) => clips.slice(0, i).reduce((x, c) => x + c.seconds, 0) - i * FADE);
const total = starts.at(-1)! + clips.at(-1)!.seconds;
// a title is placed from the first frame of its clip (its time 0) and kept clear of the fades: it starts after the fade in
// and ends before the fade out of the encoded clip; a title that ends inside the clip keeps its own end
const placed: Array<{ png: string; start: number; end: number; title: string; sub: string; pos: Pos }> = [];
for (const [i, c] of EDIT.entries()) if (c.kind === 'take') for (const t of c.titles) {
  const png = join(OUT, 'titles', `t${String(placed.length).padStart(2, '0')}.png`); await draw(lowerThird(t, c.pos), png, true);
  const o = clips[i]!.origin!, from = Math.max(t.from - o, i > 0 ? FADE : 0), to = Math.min(t.to - o, clips[i]!.seconds - (i < EDIT.length - 1 ? FADE : 0));
  placed.push({ png, start: +(starts[i]! + from).toFixed(3), end: +(starts[i]! + to).toFixed(3), title: t.title, sub: t.sub, pos: c.pos });
}
await browser.close();

// ── final encode: fades between clips, titles faded in and out (0.35 s), H.264 High, yuv420p, BT.709, faststart
const inputs: string[] = [], graph: string[] = [];
clips.forEach((c) => inputs.push('-i', c.file));
placed.forEach((p) => inputs.push('-loop', '1', '-framerate', String(FPS), '-t', (p.end - p.start).toFixed(3), '-i', p.png));
clips.forEach((_, i) => graph.push(`[${i}:v]settb=AVTB,fps=${FPS},setsar=1,format=yuv420p[c${i}]`));
let last = 'c0';
for (let i = 1; i < clips.length; i++) { graph.push(`[${last}][c${i}]xfade=transition=fade:duration=${FADE}:offset=${(starts[i]!).toFixed(3)}[x${i}]`); last = `x${i}`; }
placed.forEach((p, j) => {
  const d = p.end - p.start, n = clips.length + j;
  graph.push(`[${n}:v]format=rgba,fade=t=in:st=0:d=0.35:alpha=1,fade=t=out:st=${(d - 0.35).toFixed(3)}:d=0.35:alpha=1,scale=out_color_matrix=bt709:out_range=tv,format=yuva420p,setpts=PTS+${p.start}/TB[o${j}]`);
  graph.push(`[${last}][o${j}]overlay=enable='between(t,${p.start},${p.end})':eof_action=pass[v${j}]`); last = `v${j}`;
});
// the colour of HD video, written into the stream (primaries, transfer, matrix, limited range)
graph.push(`[${last}]setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv[out]`); last = 'out';
const mp4 = join(OUT, `${NAME}.mp4`);
ffmpeg(...inputs, '-filter_complex', graph.join(';'), '-map', `[${last}]`, '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-profile:v', 'high', '-level:v', '4.1', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-g', String(2 * FPS),
  '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', '-map_metadata', '-1',
  '-metadata', 'title=Airport HRI Lab · Academic Edition v1.0 · demostración técnica',
  '-metadata', `comment=Technical demonstration of the frozen version final-2026-12-11 (${rec.build.commit.slice(0, 7)}); the passenger is driven by a script (automated test); no participant data.`, mp4);

// ── thumbnail: a frame of the MP4 itself (guiding, with its title), 1280 × 720; and a contact sheet for review
const thumbAt = +(starts[1]! + (P('guide') + 6 - clips[1]!.origin!)).toFixed(3);
const thumb = join(OUT, 'thumbnail.jpg');
ffmpeg('-ss', String(thumbAt), '-i', mp4, '-frames:v', '1', '-vf', 'scale=1280:720:flags=lanczos', '-q:v', '3', thumb);
ffmpeg('-i', mp4, '-vf', 'fps=1/5,scale=480:270,tile=5x5:padding=4:color=white', '-frames:v', '1', join(OUT, 'contact-sheet.jpg'));

const info = probe(mp4), v = info.streams[0]!;
const fileHash = sha256(readFileSync(mp4)), bytes = statSync(mp4).size;
console.log(`${NAME}.mp4: ${(bytes / 1048576).toFixed(1)} MiB · ${Number(info.format.duration).toFixed(2)} s · ${v.codec_name} ${v.profile} ${v.width}×${v.height} ${v.r_frame_rate} ${v.pix_fmt} · sha256 ${fileHash.slice(0, 16)}`);
console.log(`timeline: ${clips.map((c, i) => `${starts[i]!.toFixed(1)}+${c.seconds.toFixed(1)}`).join(' · ')} = ${total.toFixed(2)} s; thumbnail at ${thumbAt} s`);

if (REPO_OUTPUTS) {
  mkdirSync(abs('docs/technical/video'), { recursive: true }); mkdirSync(abs('tools/docs/.cache/release'), { recursive: true });
  const releaseCopy = `tools/docs/.cache/release/${NAME}.mp4`; copyFileSync(mp4, abs(releaseCopy));
  copyFileSync(join(REC, 'session.json'), abs('docs/technical/video/demo-session.json'));
  copyFileSync(thumb, abs('docs/assets/readme/demo-video.jpg'));
  const summary = {
    note: 'Demonstration video of the Academic Edition v1.0: a technical demonstration on the frozen version, recorded by tools/docs/video/record-demo.ts and edited by compose-demo.ts. The passenger is driven by the script (automated test): no participant takes part and the video shows no participant result. The frames of the simulator are not retouched; only titles and fades are added.',
    video: { file: `${NAME}.mp4`, release: RELEASE_TAG, bytes, sha256: fileHash, duration: +Number(info.format.duration).toFixed(3), codec: v.codec_name, profile: v.profile, level: v.level, width: v.width, height: v.height, frameRate: v.r_frame_rate, pixelFormat: v.pix_fmt, color: { space: v.color_space, primaries: v.color_primaries, transfer: v.color_transfer, range: v.color_range }, audio: 'none', bitRate: Number(info.format.bit_rate) },
    thumbnail: { file: 'docs/assets/readme/demo-video.jpg', fromVideoAtSeconds: thumbAt, width: 1280, height: 720, sha256: sha256(readFileSync(thumb)) },
    recording: { recordedAt: rec.recordedAt, chrome: rec.chrome, webglRenderer: rec.webglRenderer, browserViewport: rec.viewport, framePixels: { width: W, height: H }, build: rec.build, attempt: rec.attempt, robotStates: rec.robotStates,
      session: { ...rec.session, file: 'docs/technical/video/demo-session.json' }, takes: rec.takes.map((t) => ({ name: t.name, capture: t.mode, frames: t.frames.length, seconds: t.seconds, capturedFps: t.fps, p95FrameGapMs: t.p95GapMs, maxFrameGapMs: t.maxGapMs })) },
    edit: { fps: FPS, fadeSeconds: FADE, clips: EDIT.map((c, i) => c.kind === 'card' ? { card: c.card, start: +starts[i]!.toFixed(3), seconds: +clips[i]!.seconds.toFixed(3) } : { take: c.take, start: +starts[i]!.toFixed(3), seconds: +clips[i]!.seconds.toFixed(3), fromRecordingSecond: +(clips[i]!.origin! - take(c.take).startedAt).toFixed(3), toRecordingSecond: +(c.to - take(c.take).startedAt).toFixed(3), speed: 1, capture: take(c.take).mode, ...(c.holdFirst ? { holdFirstFrame: true } : {}) }),
      titles: placed.map((p) => ({ start: p.start, end: p.end, overline: 'Demostración técnica', title: p.title, sub: p.sub, position: p.pos })) },
  };
  writeFileSync(abs('docs/technical/video/demo-video.json'), JSON.stringify(summary, null, 2) + '\n');
  const tools = ['tools/docs/video/record-demo.ts', 'tools/docs/video/compose-demo.ts'];
  const limits = ['Recorded in real time on one machine: a new recording gives a different video (timing of the frames, path of the passenger); the edit is reproducible from the same frames, which are not kept.'];
  record('docs/technical/video/demo-session.json', { format: 'json', reproducibility: 'visual', command: 'node --no-warnings tools/docs/video/record-demo.ts --out <folder>', sources: [tools[0]!], limitations: ['The session exported from the researcher view during the recording; a new recording gives a new session.'] });
  record(releaseCopy, { format: 'mp4', reproducibility: 'visual', command: 'node --no-warnings tools/docs/video/compose-demo.ts --rec <folder> --out <folder> --repo', sources: [...tools, 'docs/technical/video/demo-session.json', 'docs/assets/readme/logo-dark.es.svg'], limitations: limits, release: { tag: RELEASE_TAG, asset: `${NAME}.mp4` } });
  record('docs/assets/readme/demo-video.jpg', { format: 'jpeg', reproducibility: 'visual', command: 'node --no-warnings tools/docs/video/compose-demo.ts --rec <folder> --out <folder> --repo', sources: [...tools, 'docs/technical/video/demo-session.json'], limitations: [`A frame of the MP4 at ${thumbAt} s, scaled to 1280 × 720.`, ...limits] });
  record('docs/technical/video/demo-video.json', { format: 'json', reproducibility: 'visual', command: 'node --no-warnings tools/docs/video/compose-demo.ts --rec <folder> --out <folder> --repo', sources: [...tools, 'docs/technical/video/demo-session.json', 'docs/assets/readme/demo-video.jpg'], limitations: limits });
  console.log('repository outputs written and recorded in the manifest');
}
