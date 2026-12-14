// F.3.1 · Negative regression of the findings of the Codex review of F.3 (F3R-1…F3R-17) that a tool can show. Each case
// builds its input in memory (PNG, PDF, GLB, JSON) or alters a committed file in memory, runs the corrected function and,
// where the earlier code can be run on the same input, that code too («before»: lib/png.ts of 066f939, the rules of
// png-metadata.ts and reproducibility.ts of 8685d1c copied verbatim, f3-e2e-map.ts of 8685d1c run on the same report).
// The documentary findings (report, guide, manifest text) are checked on the committed files.
// Writes docs/technical/validation/f3-tools-regression.json. Exit 1 if a case does not behave as expected.
// Usage: node --no-warnings tools/docs/validation/tests/f3-tools.regression.ts
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { abs } from '../../lib/env.ts';
import { record } from '../../lib/manifest.ts';
import { decode, isBlenderMetadata, LOCAL_PATH, pixelDiff, pixelHash, textMetadata } from '../../lib/png.ts';
import { blendEquivalent, compareGlbNodes, glbMeshNodes, jsonBlankGeneration, pdfBlankGeneration, pdfPages } from '../../lib/compare.ts';
import { ASSIGN } from '../f3-e2e-map.ts';
import { checkinIsolated, exportOk, inspectionOk, operatorOk, replaySame, type Exported } from '../f3-checks.ts';

const OUT = 'docs/technical/validation/f3-tools-regression.json', WORK = abs('tools/docs/.cache/f3-tools-regression');
rmSync(WORK, { recursive: true, force: true }); mkdirSync(WORK, { recursive: true });
const git = (ref: string, path: string) => execFileSync('git', ['show', `${ref}:${path}`], { cwd: abs('.') });
type Row = { finding: string; id: string; what: string; expected: string; result: string; before?: { code: string; result: string }; ok: boolean; detail?: unknown };
const rows: Row[] = [];
const add = (r: Omit<Row, 'ok'>, ok: boolean) => { rows.push({ ...r, ok }); console.log(`${ok ? 'OK  ' : 'FAIL'} [${r.finding}] ${r.id.padEnd(40)} ${r.result}${r.before ? ` · before: ${r.before.result}` : ''}`); };

// ---------------------------------------------------------------- PNG built in memory
const chunk = (type: string, data: Buffer) => { const t = Buffer.from(type, 'latin1'), len = Buffer.alloc(4), crc = Buffer.alloc(4); len.writeUInt32BE(data.length); crc.writeUInt32BE(crc32(Buffer.concat([t, data])) >>> 0); return Buffer.concat([len, t, data, crc]); };
function png(o: { w: number; h: number; colorType: number; bitDepth: number; rows: number[][]; plte?: number[]; trns?: number[]; text?: Array<[string, Buffer]> }): Buffer {
  const ih = Buffer.alloc(13); ih.writeUInt32BE(o.w, 0); ih.writeUInt32BE(o.h, 4); ih[8] = o.bitDepth; ih[9] = o.colorType;
  const raw = Buffer.concat(o.rows.map((r) => Buffer.from([0, ...r])));
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), ...(o.plte ? [chunk('PLTE', Buffer.from(o.plte))] : []), ...(o.trns ? [chunk('tRNS', Buffer.from(o.trns))] : []), ...(o.text ?? []).map(([t, d]) => chunk(t, d)), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
writeFileSync(join(WORK, 'png.066f939.ts'), git('066f939', 'tools/docs/lib/png.ts'));
const old = (await import(pathToFileURL(join(WORK, 'png.066f939.ts')).href)) as { pixelHash: (b: Buffer) => { sha256: string }; pixelDiff: (a: Buffer, b: Buffer) => { differingShare?: number }; textMetadata: (b: Buffer) => Array<{ keyword: string; value: string | null }> };
const same = (f: (b: Buffer) => { sha256: string }, a: Buffer, b: Buffer) => (f(a).sha256 === f(b).sha256 ? 'same hash' : 'different hash');
{
  // F3R-7 · transparent red against opaque red, the bytes of the second PLTE spelling «tRNS» and the alpha of the first
  const a = png({ w: 1, h: 1, colorType: 3, bitDepth: 8, rows: [[0]], plte: [255, 0, 0], trns: [0, 255] });
  const b = png({ w: 1, h: 1, colorType: 3, bitDepth: 8, rows: [[0]], plte: [255, 0, 0, 0x74, 0x52, 0x4e, 0x53, 0, 255] });
  const r = same(pixelHash, a, b), o = same(old.pixelHash, a, b);
  add({ finding: 'F3R-7', id: 'png-palette-alpha-collision', what: 'index 0 transparent red (tRNS) against opaque red (no tRNS, longer PLTE)', expected: 'different hash', result: r, before: { code: 'lib/png.ts of 066f939', result: o }, detail: { a: Array.from(decode(a).rgba), b: Array.from(decode(b).rgba) } }, r === 'different hash' && o === 'same hash');
}
{
  // F3R-8 · the same displayed pixel: padding bits of a 1-bit row, and an unused palette entry
  const a = png({ w: 1, h: 1, colorType: 3, bitDepth: 1, rows: [[0x00]], plte: [0, 0, 255, 255, 255, 0] }), b = png({ w: 1, h: 1, colorType: 3, bitDepth: 1, rows: [[0x7f]], plte: [0, 0, 255, 255, 255, 0] });
  const r = same(pixelHash, a, b), o = same(old.pixelHash, a, b);
  add({ finding: 'F3R-8', id: 'png-padding-bits', what: '1-bit indexed pixel 0 with padding bits 0000000 against 1111111', expected: 'same hash', result: r, before: { code: 'lib/png.ts of 066f939', result: o } }, r === 'same hash' && o === 'different hash');
  const c = png({ w: 1, h: 1, colorType: 3, bitDepth: 8, rows: [[0]], plte: [255, 0, 0] }), d = png({ w: 1, h: 1, colorType: 3, bitDepth: 8, rows: [[0]], plte: [255, 0, 0, 0, 255, 0] });
  const r2 = same(pixelHash, c, d), o2 = same(old.pixelHash, c, d);
  add({ finding: 'F3R-8', id: 'png-unused-palette-entry', what: 'red pixel, palette with and without an unused green entry', expected: 'same hash', result: r2, before: { code: 'lib/png.ts of 066f939', result: o2 } }, r2 === 'same hash' && o2 === 'different hash');
  const e = png({ w: 1, h: 1, colorType: 2, bitDepth: 8, rows: [[10, 20, 30]] }), f = png({ w: 1, h: 1, colorType: 6, bitDepth: 8, rows: [[10, 20, 30, 255]] });
  const r3 = same(pixelHash, e, f);
  add({ finding: 'F3R-8', id: 'png-rgb-against-opaque-rgba', what: 'the same color stored as RGB and as opaque RGBA (positive control of the normalization)', expected: 'same hash', result: r3 }, r3 === 'same hash');
}
{
  // F3R-9 · the same indices with another palette: a change of pixels
  const a = png({ w: 2, h: 1, colorType: 3, bitDepth: 8, rows: [[0, 0]], plte: [255, 0, 0] }), b = png({ w: 2, h: 1, colorType: 3, bitDepth: 8, rows: [[0, 0]], plte: [0, 0, 255] });
  const d = pixelDiff(a, b), o = old.pixelDiff(a, b);
  add({ finding: 'F3R-9', id: 'png-diff-palette-colors', what: 'two red pixels against two blue ones, same indices', expected: 'differs', result: (d.differingShare ?? 0) > 0 ? 'differs' : 'equal', before: { code: 'lib/png.ts of 066f939', result: (o.differingShare ?? 0) > 0 ? 'differs' : 'equal' }, detail: d }, (d.differingShare ?? 0) > 0 && (o.differingShare ?? 0) === 0);
}
{
  // F3R-10 · text chunks: personal paths in zTXt / iTXt / Windows form; a lone date is not Blender's
  const z = Buffer.concat([Buffer.from('Comment\0\0', 'latin1'), deflateSync(Buffer.from('saved from /home/example/project', 'latin1'))]);
  const i1 = Buffer.concat([Buffer.from('Source\0\0\0\0\0', 'latin1'), Buffer.from('/Users/example/project/file.blend', 'utf8')]);
  const i2 = Buffer.concat([Buffer.from('Source\0\x01\0\0\0', 'latin1'), deflateSync(Buffer.from('/Users/example/compressed', 'utf8'))]);
  const t1 = Buffer.from('File\0C:\\Users\\alice\\render.blend', 'latin1'), t2 = Buffer.from('File\0C:/Users/alice/render.blend', 'latin1');
  const img = png({ w: 1, h: 1, colorType: 0, bitDepth: 8, rows: [[0]], text: [['zTXt', z], ['iTXt', i1], ['iTXt', i2], ['tEXt', t1], ['tEXt', t2]] });
  const now = textMetadata(img).map((m) => LOCAL_PATH.test(m.value)), before = old.textMetadata(img).map((m) => m.value !== null && /\/Users\/|\/home\/|[A-Z]:\\\\/.test(m.value));
  add({ finding: 'F3R-10', id: 'png-local-path-in-every-text-chunk', what: 'personal folder in zTXt (/home), iTXt plain and compressed (/Users), tEXt C:\\Users and C:/Users', expected: 'detected in 5/5', result: `detected in ${now.filter(Boolean).length}/5`, before: { code: 'png-metadata.ts of 8685d1c (LOCAL) on lib/png.ts of 066f939', result: `detected in ${before.filter(Boolean).length}/5 (only C:/Users, through its «/Users/»)` } }, now.every(Boolean) && JSON.stringify(before) === JSON.stringify([false, false, false, false, true]));
  const OLD_KEYS = new Set(['File', 'Date', 'Time', 'Frame', 'Camera', 'Scene', 'RenderTime', 'Lens', 'Marker', 'Memory', 'Hostname', 'Note', 'FrameRange', 'Strip']);
  const oldBlender = (k: string[]) => k.some((x) => OLD_KEYS.has(x)) && k.some((x) => x === 'RenderTime' || x === 'Date');
  add({ finding: 'F3R-10', id: 'png-lone-date-not-blender', what: 'a PNG whose only text chunk is «Date»', expected: 'not Blender', result: isBlenderMetadata(['Date']) ? 'Blender' : 'not Blender', before: { code: 'png-metadata.ts of 8685d1c', result: oldBlender(['Date']) ? 'Blender' : 'not Blender' } }, !isBlenderMetadata(['Date']) && oldBlender(['Date']));
  const bl = ['File', 'Date', 'Time', 'Frame', 'Camera', 'Scene', 'RenderTime'];
  add({ finding: 'F3R-10', id: 'png-blender-stamps-detected', what: 'the seven keywords Blender wrote into the F.2 renders (positive control)', expected: 'Blender', result: isBlenderMetadata(bl) ? 'Blender' : 'not Blender' }, isBlenderMetadata(bl));
}

// ---------------------------------------------------------------- PDF and JSON
const pdf = (info: string, content: string, pages = 1) => {
  const objs = [`1 0 obj\n<</Producer (test)\n/CreationDate (${info})\n/ModDate (${info})>>\nendobj\n`, '2 0 obj\n<</Type /Catalog /Pages 3 0 R>>\nendobj\n', `3 0 obj\n<</Type /Pages /Count ${pages} /Kids [${Array.from({ length: pages }, (_, k) => `${4 + k} 0 R`).join(' ')}]>>\nendobj\n`,
    ...Array.from({ length: pages }, (_, k) => `${4 + k} 0 obj\n<</Type /Page /Parent 3 0 R /Contents ${4 + pages} 0 R>>\nendobj\n`), `${4 + pages} 0 obj\n<</Length ${content.length}>>\nstream\n${content}\nendstream\nendobj\n`];
  return Buffer.from(`%PDF-1.4\n${objs.join('')}trailer\n<</Size ${5 + pages} /Root 2 0 R /Info 1 0 R>>\nstartxref\n0\n%%EOF\n`, 'latin1');
};
const OLD_BLANK_PDF = (b: Buffer) => Buffer.from(b.toString('latin1').replace(/\/(CreationDate|ModDate)\s*\([^)]*\)/g, '/$1 ()').replace(/\/ID\s*\[\s*<[0-9a-fA-F]*>\s*<[0-9a-fA-F]*>\s*\]/g, '/ID []'), 'latin1');
const OLD_BLANK_TEXT = (s: string) => s.replace(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z/g, '<t>');
{
  // F3R-11 · a date shown on the page is content; only the /Info dates are generation metadata
  const a = pdf('D:20261213', 'BT (/CreationDate (AAA)) Tj ET'), b = pdf('D:20261214', 'BT (/CreationDate (BBB)) Tj ET');
  const now = pdfBlankGeneration(a).bytes.equals(pdfBlankGeneration(b).bytes), before = OLD_BLANK_PDF(a).equals(OLD_BLANK_PDF(b));
  add({ finding: 'F3R-11', id: 'pdf-date-on-the-page-is-content', what: 'two PDFs whose pages show different text «/CreationDate (…)»; their /Info dates differ too', expected: 'differs', result: now ? 'same once blanked' : 'differs', before: { code: 'reproducibility.ts of 8685d1c (BLANK_PDF)', result: before ? 'same once blanked' : 'differs' } }, !now && before);
  const c = pdf('D:20261213', 'BT (A) Tj ET'), d = pdf('D:20261214', 'BT (A) Tj ET'), g = pdfBlankGeneration(c);
  add({ finding: 'F3R-11', id: 'pdf-info-dates-blanked', what: 'the same page, different /Info dates (positive control)', expected: 'same once blanked', result: g.bytes.equals(pdfBlankGeneration(d).bytes) ? 'same once blanked' : 'differs', detail: g.blanked }, g.bytes.equals(pdfBlankGeneration(d).bytes));
  const j1 = JSON.stringify({ generatedAt: '2026-12-13T10:00:00.000Z', event: { eventAt: '2026-12-13T10:00:00.000Z' } }), j2 = JSON.stringify({ generatedAt: '2026-12-14T10:00:00.000Z', event: { eventAt: '2026-12-14T09:00:00.000Z' } });
  const nowJ = jsonBlankGeneration(j1)!.text === jsonBlankGeneration(j2)!.text, beforeJ = OLD_BLANK_TEXT(j1) === OLD_BLANK_TEXT(j2);
  add({ finding: 'F3R-11', id: 'json-data-timestamp-is-data', what: 'two JSON documents that differ in generatedAt and in a data timestamp (eventAt)', expected: 'differs', result: nowJ ? 'same once blanked' : 'differs', before: { code: 'reproducibility.ts of 8685d1c (BLANK_TEXT)', result: beforeJ ? 'same once blanked' : 'differs' } }, !nowJ && beforeJ);
}
{
  // F3R-11, completed after the focused review of F.3.1: an «/Info n g R» written in a page is content, not the trailer's
  writeFileSync(join(WORK, 'compare.a049a08.ts'), git('a049a08', 'tools/docs/lib/compare.ts'));
  const oc = (await import(pathToFileURL(join(WORK, 'compare.a049a08.ts')).href)) as { pdfBlankGeneration: (b: Buffer) => { bytes: Buffer } };
  const a = pdf('D:1', 'BT (/Info 5 0 R /CreationDate (AAA)) Tj ET'), b = pdf('D:1', 'BT (/Info 5 0 R /CreationDate (BBB)) Tj ET');
  const now = pdfBlankGeneration(a).bytes.equals(pdfBlankGeneration(b).bytes), before = oc.pdfBlankGeneration(a).bytes.equals(oc.pdfBlankGeneration(b).bytes);
  add({ finding: 'F3R-11', id: 'pdf-info-reference-in-page-content', what: 'two PDFs whose page shows «/Info 5 0 R /CreationDate (AAA)» against «(BBB)», object 5 being that page content', expected: 'differs', result: now ? 'same once blanked' : 'differs', before: { code: 'lib/compare.ts of a049a08', result: before ? 'same once blanked' : 'differs' } }, !now && before);
  // positive control on a real sheet: its /Info dates changed in memory (same length) are still blanked
  const real = readFileSync(abs('docs/technical/robot/sheets/ROB-001.pdf')), t = real.toString('latin1'), m = /\/CreationDate \(D:(\d{14})/.exec(t)!;
  const other = Buffer.from(t.replaceAll(`D:${m[1]}`, 'D:20990101000000'), 'latin1'), g = pdfBlankGeneration(real);
  add({ finding: 'F3R-11', id: 'pdf-real-sheet-info-dates', what: 'ROB-001.pdf against itself with other /Info dates (Chrome PDF, classic xref; positive control)', expected: 'same once blanked', result: g.bytes.equals(pdfBlankGeneration(other).bytes) && !real.equals(other) ? 'same once blanked' : 'differs', detail: g.blanked }, g.bytes.equals(pdfBlankGeneration(other).bytes) && !real.equals(other));
}
{
  // F3R-12 · a page added after an identical first page
  const a = pdf('D:1', 'BT (A) Tj ET', 1), b = pdf('D:1', 'BT (A) Tj ET', 2);
  add({ finding: 'F3R-12', id: 'pdf-page-count', what: 'one page against two pages with the same first page', expected: 'page counts 1 and 2', result: `page counts ${pdfPages(a)} and ${pdfPages(b)}`, before: { code: 'reproducibility.ts of 8685d1c', result: 'not counted; sips rasterizes the first page only' } }, pdfPages(a) === 1 && pdfPages(b) === 2);
}

// ---------------------------------------------------------------- GLB built in memory
function glb(nodes: Array<{ name: string; t: number[] }>): string {
  const pos = Buffer.alloc(36); [0, 0, 0, 1, 0, 0, 0, 1, 0].forEach((v, k) => pos.writeFloatLE(v, k * 4));
  const json = { asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: nodes.map((_, k) => k) }], nodes: nodes.map((n) => ({ name: n.name, mesh: 0, translation: n.t })), meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }], accessors: [{ bufferView: 0, count: 3, componentType: 5126, type: 'VEC3', min: [0, 0, 0], max: [1, 1, 0] }], bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: 36 }], buffers: [{ byteLength: 36 }] };
  let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 0x20)]);
  const head = Buffer.alloc(12), jh = Buffer.alloc(8), bh = Buffer.alloc(8);
  head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + 36, 8); jh.writeUInt32LE(js.length, 0); jh.write('JSON', 4); bh.writeUInt32LE(36, 0); bh.write('BIN\0', 4, 'latin1');
  const p = join(WORK, `g${Math.random().toString(36).slice(2)}.glb`); writeFileSync(p, Buffer.concat([head, jh, js, bh, pos])); return p;
}
{
  // F3R-13 · two mesh nodes named alike against one of them
  const two = glb([{ name: 'same', t: [0, 0, 0] }, { name: 'same', t: [5, 0, 0] }]), one = glb([{ name: 'same', t: [5, 0, 0] }]);
  const c = compareGlbNodes(glbMeshNodes(two), glbMeshNodes(one));
  writeFileSync(join(WORK, 'glb.8685d1c.ts'), git('8685d1c', 'tools/docs/validation/glb.ts').toString('utf8').replace("from '../lib/env.ts'", `from '${pathToFileURL(abs('tools/docs/lib/env.ts')).href}'`));
  const og = (await import(pathToFileURL(join(WORK, 'glb.8685d1c.ts')).href)) as { glbBoxes: (p: string) => Record<string, unknown> };
  const beforeSame = JSON.stringify(Object.keys(og.glbBoxes(two))) === JSON.stringify(Object.keys(og.glbBoxes(one))) && JSON.stringify(og.glbBoxes(two)) === JSON.stringify(og.glbBoxes(one));
  add({ finding: 'F3R-13', id: 'glb-duplicate-node-names', what: 'GLB with two mesh nodes named «same» against a GLB with one of them', expected: 'differs', result: c.equal ? 'equal' : 'differs', before: { code: 'glbBoxes (validation/glb.ts) as used by reproducibility.ts of 8685d1c', result: beforeSame ? 'equal' : 'differs' }, detail: c }, !c.equal && c.nodes[0] === 2 && c.nodes[1] === 1 && beforeSame);
}

// ---------------------------------------------------------------- .blend through its native inspection
{
  // F3R-14 · the committed inspection, altered in memory
  const insp = JSON.parse(readFileSync(abs('docs/technical/validation/blender-inspection.json'), 'utf8')) as { files: Record<string, { sha256: string }>; robot: { meshes: Array<{ vertices: number }> }; t4: unknown };
  const sha = insp.files['robot']!.sha256;
  const ok = blendEquivalent(insp, structuredClone(insp), 'robot', sha);
  const wrongFile = blendEquivalent(insp, structuredClone(insp), 'robot', 'f'.repeat(64));
  const changed = structuredClone(insp); changed.robot.meshes[0]!.vertices += 1;
  const geo = blendEquivalent(insp, changed, 'robot', sha);
  add({ finding: 'F3R-14', id: 'blend-needs-native-inspection-of-that-file', what: 'equivalence only when the regenerated inspection opened that very .blend and equals the committed one: same / other file / one vertex more', expected: 'equivalent / not / not', result: `${ok.equivalent ? 'equivalent' : 'not'} / ${wrongFile.equivalent ? 'equivalent' : 'not'} / ${geo.equivalent ? 'equivalent' : 'not'}`, before: { code: 'reproducibility.ts of 8685d1c', result: 'equivalent whenever blender_bboxes.json was identical, without opening the regenerated .blend' } }, ok.equivalent && !wrongFile.equivalent && !geo.equivalent);
}

// ---------------------------------------------------------------- the functional rehearsal predicates
{
  const exp = JSON.parse(readFileSync(abs('docs/technical/validation/f3/defense-backup-session-ab.json'), 'utf8')) as Exported & { meta: Record<string, unknown> };
  const notAuto = structuredClone(exp); notAuto.meta.automatedTest = false;
  const noClose = structuredClone(exp); noClose.events = noClose.events.filter((e) => e.type !== 'system.attempt_closed');
  writeFileSync(join(WORK, 'f3-checks.a049a08.ts'), git('a049a08', 'tools/docs/validation/f3-checks.ts'));
  const ock = (await import(pathToFileURL(join(WORK, 'f3-checks.a049a08.ts')).href)) as { exportOk: (e: Exported) => boolean };
  const openRaw = structuredClone(exp) as unknown as { attempts: Array<Record<string, unknown>> }; const la = openRaw.attempts.at(-1)!; la['status'] = 'open'; la['closedAt'] = null; la['closedAtReal'] = null;
  const open = openRaw as unknown as Exported;
  const moved = structuredClone(exp); moved.events = moved.events.map((e) => ({ ...e, attempt: 99 }));
  add({ finding: 'F3R-15', id: 'export-attempt-closed-and-its-events', what: 'the backup session with attempt 1 set open (no closing time) / with every event moved to attempt 99 (completed after the focused review)', expected: 'fail / fail', result: `${exportOk(open) ? 'pass' : 'fail'} / ${exportOk(moved) ? 'pass' : 'fail'}`, before: { code: 'f3-checks.ts of a049a08', result: `${ock.exportOk(open) ? 'pass' : 'fail'} / ${ock.exportOk(moved) ? 'pass' : 'fail'}` } }, !exportOk(open) && !exportOk(moved) && ock.exportOk(open) && ock.exportOk(moved));
  add({ finding: 'F3R-15', id: 'export-automated-flag-and-attempt', what: 'the committed backup session / with meta.automatedTest = false / without its closing event', expected: 'pass / fail / fail', result: `${exportOk(exp) ? 'pass' : 'fail'} / ${exportOk(notAuto) ? 'pass' : 'fail'} / ${exportOk(noClose) ? 'pass' : 'fail'}`, before: { code: 'f3-rehearsal.ts of 8685d1c', result: 'the flag and the attempt were not read' } }, exportOk(exp) && !exportOk(notAuto) && !exportOk(noClose));
  const rh = JSON.parse(readFileSync(abs('docs/technical/validation/f3/rehearsal.json'), 'utf8')) as { replay: Array<{ screen: string[]; view: string[]; title: string[]; robot: string[]; attempt: unknown[] }> };
  const m = rh.replay[0]!, live = { kiosk: m.screen[0]!, view: m.view[0]!, title: m.title[0]!, robot: m.robot[0]!, attempt: m.attempt[0], rx: 0, ry: 0, px: 0, py: 0 };
  const wrong = { ...live, attempt: { ...(live.attempt as object), attempt: 99, helps: 50 } };
  add({ finding: 'F3R-16', id: 'replay-whole-attempt', what: 'a live moment of the committed rehearsal against itself / against the same with attempt 99 and 50 helps', expected: 'same / different', result: `${replaySame(live, { ...live }) ? 'same' : 'different'} / ${replaySame(live, wrong) ? 'same' : 'different'}`, before: { code: 'f3-rehearsal.ts of 8685d1c', result: 'same / same (only status, outcome and errors compared)' } }, replaySame(live, { ...live }) && !replaySame(live, wrong));
  const ab = ['CK-A', 'CK-B'], ck = ['ZM2041', 'ZM2043', 'ZK1187', 'DESK-785'];
  add({ finding: 'F3R-17', id: 'interfaces-by-their-own-elements', what: 'operator heading / an error page; inspection 32 links / 0; check-in destinations its own / the A/B ones', expected: 'pass/fail, pass/fail, pass/fail', result: `${operatorOk('Operador · C09 Mago de Oz', 1) ? 'pass' : 'fail'}/${operatorOk('Error: something went wrong while loading', 0) ? 'pass' : 'fail'}, ${inspectionOk(1, 32) ? 'pass' : 'fail'}/${inspectionOk(0, 0) ? 'pass' : 'fail'}, ${checkinIsolated(ck, ab) ? 'pass' : 'fail'}/${checkinIsolated(ab, ab) ? 'pass' : 'fail'}`, before: { code: 'f3-rehearsal.ts of 8685d1c', result: 'pass for any text longer than 40 characters, and for any non-empty destination list' } },
    operatorOk('Operador · C09 Mago de Oz', 1) && !operatorOk('Error: something went wrong while loading', 0) && inspectionOk(1, 32) && !inspectionOk(0, 0) && checkinIsolated(ck, ab) && !checkinIsolated(ab, ab));
}

// ---------------------------------------------------------------- F3R-1: the E2E classification
{
  const report = abs('docs/technical/validation/f3/e2e-report.json');
  writeFileSync(join(WORK, 'f3-e2e-map.8685d1c.ts'), git('8685d1c', 'tools/docs/validation/f3-e2e-map.ts'));
  execFileSync('node', ['--no-warnings', join(WORK, 'f3-e2e-map.8685d1c.ts'), report, join(WORK, 'old-map.json')], { stdio: 'ignore' });
  const oldMap = JSON.parse(readFileSync(join(WORK, 'old-map.json'), 'utf8')) as { items: Array<{ item: string; tests: number }> };
  const rule = (spec: string, line: number) => ASSIGN.find((a) => a.spec === spec && a.line === line)!.items;
  const expect: Array<[string, number, string, boolean]> = [['following', 92, 'fol', false], ['following', 107, 'fol', false], ['keyboard', 79, 'fol', true], ['keyboard', 105, 'fol', true], ['mission', 180, 'exp', true], ['researcher-m7', 65, 'res', false], ['robot-b', 72, 'pas', false]];
  const wrongNow = expect.filter(([s, l, it, want]) => rule(s, l).includes(it as never) !== want).map(([s, l, it]) => `${s}:${l} ${it}`);
  const oldFol = oldMap.items.find((i) => /Adaptive/.test(i.item))?.tests;
  add({ finding: 'F3R-1', id: 'e2e-explicit-assignment', what: 'the seven tests Codex named: collisions and fixed-guiding tests are not adaptive following, the adaptive keyboard tests are, mission:180 exports, researcher-m7:65 is the passenger view, robot-b:72 is a helper', expected: 'all as stated', result: wrongNow.length ? `wrong: ${wrongNow.join(', ')}` : 'all as stated', before: { code: 'f3-e2e-map.ts of 8685d1c on the same report', result: `adaptive following counted ${oldFol} tests (2 of them without the condition; the 2 keyboard tests missed)` } }, wrongNow.length === 0 && oldFol === 4);
}

// ---------------------------------------------------------------- documentary findings, on the committed files
{
  // the links of the guide's tables (its explanation quotes the wrong form «/&following=adaptive» on purpose)
  const guide = readFileSync(abs('docs/DEFENSE_GUIDE.md'), 'utf8').split('\n').filter((l) => l.startsWith('|')).join('\n');
  add({ finding: 'F3R-6', id: 'guide-query-strings', what: 'no link in the tables of the guide appends a parameter to a path without «?»; the adaptive link is ?following=adaptive', expected: 'none, and the link present', result: /4173\/&|4173\/\?[^`\s]*\?/.test(guide) ? 'a malformed URL remains' : guide.includes('http://localhost:4173/?following=adaptive') ? 'none, and the link present' : 'adaptive link missing' }, !/4173\/&|4173\/\?[^`\s]*\?/.test(guide) && guide.includes('http://localhost:4173/?following=adaptive'));
  const man = JSON.parse(readFileSync(abs('docs/technical/validation/manifest.json'), 'utf8')) as { entries: Record<string, { limitations?: string[] }> };
  const lim = ['defense-rehearsal-m2-f3-ab.json', 'defense-rehearsal-m2-f3-checkin.json'].map((f) => (man.entries[`docs/technical/validation/f3/${f}`]?.limitations ?? []).join(' '));
  add({ finding: 'F3R-3', id: 'manifest-performance-power', what: 'the manifest entries of the two performance files state the power they were measured on', expected: 'battery', result: lim.every((l) => /Measured on battery/.test(l) && !/Measured on mains power/.test(l)) ? 'battery' : 'mains power or absent' }, lim.every((l) => /Measured on battery/.test(l) && !/Measured on mains power/.test(l)));
}

const allOk = rows.every((r) => r.ok);
rmSync(WORK, { recursive: true, force: true });
writeFileSync(abs(OUT), JSON.stringify({ note: 'F.3.1 · negative regression of the findings of the Codex review of F.3 that a tool can show (F3R-1, F3R-3, F3R-6 on the committed files; F3R-7…F3R-17 on inputs built or altered in memory). «before» is the earlier code on the same input where it can run.', cases: rows, result: allOk ? 'REGRESSION OK' : 'REGRESSION FAILED' }, null, 2) + '\n');
record(OUT, { format: 'json', reproducibility: 'documentary', command: 'node --no-warnings tools/docs/validation/tests/f3-tools.regression.ts', sources: ['tools/docs/validation/tests/f3-tools.regression.ts', 'tools/docs/lib/png.ts', 'tools/docs/lib/compare.ts', 'tools/docs/validation/f3-e2e-map.ts', 'tools/docs/validation/f3-checks.ts', 'docs/DEFENSE_GUIDE.md', 'docs/technical/validation/f3/e2e-report.json', 'docs/technical/validation/f3/defense-backup-session-ab.json', 'docs/technical/validation/f3/rehearsal.json', 'docs/technical/validation/blender-inspection.json', { path: 'tools/docs/lib/png.ts', ref: '066f939' }, { path: 'tools/docs/validation/glb.ts', ref: '8685d1c' }, { path: 'tools/docs/validation/f3-e2e-map.ts', ref: '8685d1c' }, { path: 'tools/docs/lib/compare.ts', ref: 'a049a08' }, { path: 'tools/docs/validation/f3-checks.ts', ref: 'a049a08' }, 'docs/technical/robot/sheets/ROB-001.pdf'] });
console.log(allOk ? 'REGRESSION OK' : 'REGRESSION FAILED');
if (!allOk) process.exitCode = 1;
