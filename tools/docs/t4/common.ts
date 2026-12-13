// Shared pieces of the T4 sheets: sheet metadata with the mandatory disclaimer, hidden-line views of the REAL scene
// (geometry GLB exported from <Terminal>), mesh boxes for the dimensions, plan-shape drawing, 2D cropping, north arrow,
// raster maps (BMP → PNG with macOS sips) and writing + export + manifest.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { abs, rel, sourceCommit } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';
import { hiddenLines, type ClipPlane, type HlrResult, type Pt, type ViewDef } from '../lib/hlr.ts';
import { exportSheet } from '../sheet/export.ts';
import { f, INK, LW, sheet, text, type SheetMeta } from '../sheet/sheet.ts';
import type { Placed } from '../sheet/draw.ts';
import { hlrInput, loadSceneGlb, type SceneMesh } from './scene.ts';
import type { Shape } from '../../../src/sim/world/geometry.ts';

export const SHEETS_DIR = 'docs/technical/t4/sheets';
// F.2 (2026-12-13): revision B of every T4 sheet (title block captions 2.2 mm; texts of 1.8–1.95 mm raised to 2.0 mm;
// T4-004 and T4-011 numbering notes, T4-009 spelling, T4-011 scale bar). History in docs/technical/t4/README.md.
export const REVISION = 'B', REVISION_DATE = '2026-12-13', SHEET_COUNT = 11;
export const DISCLAIMER = `Own didactic reconstruction · not an official Aena drawing · commit ${sourceCommit().slice(0, 7)}`;
export const GLB = { ab: 'docs/technical/models/t4/terminal_ab_geometry.glb', facturacion: 'docs/technical/models/t4/terminal_facturacion_geometry.glb' } as const;
export const SCENE_SRC = ['src/scene/Terminal.tsx', 'src/scene/Checkin.tsx', 'src/data/floorplans/t4-p2-checkin.json'];

/** Numeric constants read from the scene sources (Node cannot import .tsx): `export const NAME = 13;` or an object literal
 *  of numbers. Throws if the declaration is not found, so a renamed constant cannot silently fall back to a guess. */
export function sourceConst(path: string, name: string): number;
export function sourceConst(path: string, name: string, object: true): Record<string, number>;
export function sourceConst(path: string, name: string, object?: true): number | Record<string, number> {
  const src = readFileSync(abs(path), 'utf8');
  const m = new RegExp(`export const ${name} = (\\{[^}]*\\}|[\\d.]+);`).exec(src);
  if (!m) throw new Error(`${name} not found in ${path}`);
  if (!object) return Number(m[1]);
  return Object.fromEntries([...m[1]!.matchAll(/(\w+):\s*([\d.]+)/g)].map((x) => [x[1]!, Number(x[2])]));
}

/** Plan views: three.js +Y up; plan x = east = paper right; plan y = south = paper down (north up). */
export const V: Record<string, ViewDef> = {
  top: { id: 'top', dir: [0, -1, 0], up: [0, 0, -1] },
  south: { id: 'south', dir: [0, 0, -1], up: [0, 1, 0] }, // observer south of the facade looking north: x east → right
  north: { id: 'north', dir: [0, 0, 1], up: [0, 1, 0] }, // observer north looking south: x east → left
  west: { id: 'west', dir: [1, 0, 0], up: [0, 1, 0] }, // observer west looking east: plan y (south) → right
  east: { id: 'east', dir: [-1, 0, 0], up: [0, 1, 0] }, // observer east looking west: plan y (south) → left
  iso: { id: 'iso', dir: [1, -1.15, -1], up: [0, 1, 0] }, // from the south-west, above
};

const scenes = new Map<string, SceneMesh[]>();
export function scene(k: keyof typeof GLB): SceneMesh[] { if (!scenes.has(k)) scenes.set(k, loadSceneGlb(GLB[k])); return scenes.get(k)!; }
const views = new Map<string, HlrResult>();
export function view(k: keyof typeof GLB, v: ViewDef, o: { key: string; keep?: (m: SceneMesh) => boolean; clip?: ClipPlane; res?: number }): HlrResult {
  const id = `${k}|${v.id}|${o.key}`;
  if (!views.has(id)) views.set(id, hiddenLines(hlrInput(scene(k), o.keep ?? (() => true)), v, { res: o.res ?? 0.05, ...(o.clip ? { clip: o.clip } : {}) }));
  return views.get(id)!;
}

/** World box of the i-th mesh of a named group (scene-graph order: e.g. island body = 0, column trunk = 1). */
export function meshBox(k: keyof typeof GLB, path: string, i = 0): THREE.Box3 {
  const ms = scene(k).filter((m) => m.path === path);
  if (!ms[i]) throw new Error(`mesh ${path}[${i}] not in ${k}`);
  return new THREE.Box3().setFromBufferAttribute(ms[i]!.mesh.geometry.attributes['position'] as THREE.BufferAttribute);
}
export function groupBox(k: keyof typeof GLB, pred: (m: SceneMesh) => boolean): THREE.Box3 {
  const b = new THREE.Box3(); for (const m of scene(k).filter(pred)) b.union(new THREE.Box3().setFromBufferAttribute(m.mesh.geometry.attributes['position'] as THREE.BufferAttribute)); return b;
}

/** Keeps only the parts of the polylines inside a model-space window (Liang–Barsky per segment). */
export function crop(r: HlrResult, w: { x0: number; x1: number; y0: number; y1: number }): HlrResult {
  const clipSeg = (a: Pt, b: Pt): [Pt, Pt] | null => {
    let t0 = 0, t1 = 1; const dx = b[0] - a[0], dy = b[1] - a[1];
    for (const [p, q] of [[-dx, a[0] - w.x0], [dx, w.x1 - a[0]], [-dy, a[1] - w.y0], [dy, w.y1 - a[1]]] as const) {
      if (p === 0) { if (q < 0) return null; continue; }
      const t = q / p; if (p < 0) { if (t > t1) return null; if (t > t0) t0 = t; } else { if (t < t0) return null; if (t < t1) t1 = t; }
    }
    return [[a[0] + dx * t0, a[1] + dy * t0], [a[0] + dx * t1, a[1] + dy * t1]];
  };
  const run = (ls: Pt[][]) => {
    const out: Pt[][] = [];
    for (const l of ls) {
      let cur: Pt[] = [];
      for (let i = 1; i < l.length; i++) {
        const s = clipSeg(l[i - 1]!, l[i]!);
        if (!s) { if (cur.length > 1) out.push(cur); cur = []; continue; }
        if (cur.length && (Math.abs(cur[cur.length - 1]![0] - s[0][0]) > 1e-9 || Math.abs(cur[cur.length - 1]![1] - s[0][1]) > 1e-9)) { if (cur.length > 1) out.push(cur); cur = []; }
        if (!cur.length) cur.push(s[0]); cur.push(s[1]);
      }
      if (cur.length > 1) out.push(cur);
    }
    return out;
  };
  return { ...r, visible: run(r.visible), hidden: run(r.hidden), phantom: run(r.phantom), cut: run(r.cut) };
}

/** Plan shape (metres, plan coordinates) as an SVG path in paper mm, for a plan placed with paper = (ox + x·k, oy + y·k). */
export function shapePath(s: Shape, ox: number, oy: number, k: number): string {
  const X = (x: number) => f(ox + x * k), Y = (y: number) => f(oy + y * k);
  if (s.kind === 'rect') return `M${X(s.x)},${Y(s.y)}H${X(s.x + s.w)}V${Y(s.y + s.h)}H${X(s.x)}Z`;
  if (s.kind === 'circle') { const r = f(s.r * k); return `M${f(ox + (s.cx - s.r) * k)},${Y(s.cy)}a${r},${r} 0 1,0 ${f(2 * s.r * k)},0a${r},${r} 0 1,0 ${f(-2 * s.r * k)},0Z`; }
  return 'M' + s.points.map((p) => `${X(p.x)},${Y(p.y)}`).join('L') + 'Z';
}
/** Placement helper for plan (top) views: HLR y = −plan y, so Y(hlrY) = oy − hlrY·k = oy + planY·k. */
export const planXY = (p: Placed) => ({ px: (x: number) => p.X(x), py: (y: number) => p.Y(-y) });

/** 45° hatch as explicit lines clipped to a rectangle (paper mm): vector in the PDF, unlike an SVG pattern fill. */
export function hatchRect(x: number, y: number, w: number, h: number, step = 2, sw = 0.12): string {
  let d = '';
  for (let t = step; t < w + h; t += step) {
    // line x + y' = t inside [0,w]×[0,h] (y' measured upwards from the bottom edge)
    const ax = Math.max(0, t - h), bx = Math.min(w, t);
    if (bx - ax < 1e-6) continue;
    d += `M${f(x + ax)},${f(y + h - (t - ax))}L${f(x + bx)},${f(y + h - (t - bx))}`;
  }
  return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${sw}"/>`;
}
export function northArrow(x: number, y: number, s = 1): string {
  return `<g data-role="north">${`<circle cx="${f(x)}" cy="${f(y)}" r="${f(5 * s)}" fill="none" stroke="${INK}" stroke-width="${LW.narrow}"/>`}<polygon points="${f(x)},${f(y - 5 * s)} ${f(x + 2 * s)},${f(y + 3 * s)} ${f(x)},${f(y + 1.6 * s)} ${f(x - 2 * s)},${f(y + 3 * s)}" fill="${INK}"/>${text(x, y - 6.6 * s, 'N', { size: 3 * s, weight: 700, anchor: 'middle' })}</g>`;
}
/** Metres with two decimals and a decimal point (architectural dimensioning). */
export const m2 = (v: number) => (Math.round(v * 100) / 100).toFixed(2);
export const m3 = (v: number) => (Math.round(v * 1000) / 1000).toFixed(3);
export const m1 = (v: number) => (Math.round(v * 10) / 10).toFixed(1);

/** 24-bit BMP from an RGB callback, converted to PNG with sips (no image dependency). Returns the PNG path. */
export function writeRaster(path: string, w: number, h: number, rgb: (x: number, y: number) => [number, number, number]): string {
  const row = Math.ceil((w * 3) / 4) * 4, size = 54 + row * h, b = Buffer.alloc(size);
  b.write('BM', 0); b.writeUInt32LE(size, 2); b.writeUInt32LE(54, 10); b.writeUInt32LE(40, 14); b.writeInt32LE(w, 18); b.writeInt32LE(h, 22);
  b.writeUInt16LE(1, 26); b.writeUInt16LE(24, 28); b.writeUInt32LE(row * h, 34); b.writeInt32LE(2835, 38); b.writeInt32LE(2835, 42);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [r, g, bl] = rgb(x, h - 1 - y), o = 54 + y * row + x * 3; b[o] = bl; b[o + 1] = g; b[o + 2] = r; }
  const bmp = abs('tools/docs/.cache/raster.bmp'); mkdirSync(abs('tools/docs/.cache'), { recursive: true }); writeFileSync(bmp, b);
  execFileSync('sips', ['-s', 'format', 'png', bmp, '--out', abs(path)], { stdio: 'ignore' });
  return path;
}
export const pngUri = (p: string) => `data:image/png;base64,${readFileSync(abs(p)).toString('base64')}`;
/** Down-sampled JPEG copy (tools/docs/.cache) embedded as a data URI. */
export function jpegUri(p: string, maxPx = 1200, quality = 85): string {
  mkdirSync(abs('tools/docs/.cache/embed'), { recursive: true });
  const out = abs(`tools/docs/.cache/embed/${p.replace(/[\/]/g, '_').replace(/\.(png|jpg)$/, '')}_${maxPx}.jpg`);
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', String(quality), '-Z', String(maxPx), abs(p), '--out', out], { stdio: 'ignore' });
  return `data:image/jpeg;base64,${readFileSync(out).toString('base64')}`;
}

export function meta(id: string, title: string, no: number, o: Partial<SheetMeta> & { scale: string }): SheetMeta {
  return {
    id, title, revision: REVISION, revisionDate: REVISION_DATE, units: 'm', projection: null,
    sourceGeometry: ['src/scene/Terminal.tsx (<Terminal>)', 'src/data/floorplans/t4-p2-checkin.json'], sourceCommit: sourceCommit().slice(0, 7),
    script: 'tools/docs/t4/sheets.ts', sheetNo: no, sheetCount: SHEET_COUNT, disclaimer: DISCLAIMER, notesLeft: true, ...o,
  };
}

/** Writes the SVG, exports PDF + PNG and records the three files in the manifest. */
export async function writeSheet(m: SheetMeta, content: string, sources: string[], params: Record<string, unknown> = {}): Promise<string> {
  mkdirSync(abs(SHEETS_DIR), { recursive: true });
  const base = `${SHEETS_DIR}/${m.id}`;
  writeFileSync(abs(`${base}.svg`), sheet(m, content));
  const r = await exportSheet(`${base}.svg`);
  const common = { command: 'node --no-warnings tools/docs/t4/sheets.ts', sources: [...sources, 'tools/docs/t4/sheets.ts', 'tools/docs/t4/common.ts', 'tools/docs/t4/scene.ts', 'tools/docs/lib/hlr.ts', 'tools/docs/sheet/sheet.ts', 'tools/docs/sheet/draw.ts'], units: m.units, axes: 'plan: x east, y south (north up in the plans); elevations and sections: height upwards', params: { scale: m.scale, ...params } };
  const raster = content.includes('<image');
  record(`${base}.svg`, { ...common, format: 'svg', reproducibility: raster ? 'visual' : 'geometric', ...(raster ? { limitations: ['Embeds raster images (occupancy grids or renders): visual reproducibility; the vector lines are geometric.'] } : {}) });
  record(r.pdf, { ...common, format: 'pdf', reproducibility: 'visual', limitations: ['PDF with embedded system fonts: the binary varies between machines; the vector geometry does not.'] });
  record(r.png, { ...common, format: 'png', reproducibility: 'visual', limitations: ['Preview; does not replace the SVG/PDF.'] });
  console.log(`${rel(`${base}.svg`)} · MediaBox ${JSON.stringify(r.mediaBox)}`);
  return base;
}
