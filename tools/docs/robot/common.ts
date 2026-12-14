// Shared pieces of the robot sheets: hidden-line views of the real models, sheet metadata, writing + export + manifest.
import { mkdirSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { hiddenLines, type HlrMesh, type HlrResult, type ViewDef } from '../lib/hlr.ts';
import { abs, rel, sourceCommit } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';
import { exportSheet } from '../sheet/export.ts';
import { sheet, type SheetMeta } from '../sheet/sheet.ts';
import { buildModel, type ModelId } from './models.ts';

export const SHEETS_DIR = 'docs/technical/robot/sheets';
// F.2 (2026-12-13): revision B of every robot sheet (title block captions 2.2 mm; ROB-005 scale cell and OBS-1 label);
// ROB-008 goes to C. History in docs/technical/robot/README.md.
export const REVISION = 'B', REVISION_DATE = '2026-12-13', SHEET_COUNT = 10;
/** Parts drawn with the phantom line type: visible only in some states (pennant: guiding/stopped/waiting/arrived;
 *  floor arc: waiting/arrived). They are drawn whole and do not hide other lines. */
export const STATE_DEPENDENT = new Set(['flagBack', 'flagFront', 'arrivalArc']);

export async function hlrMeshes(id: ModelId, opts: { offsets?: Record<string, THREE.Vector3>; phantom?: Set<string> } = {}): Promise<HlrMesh[]> {
  const { group } = await buildModel(id);
  group.traverse((o) => { o.visible = true; }); group.updateMatrixWorld(true);
  const out: HlrMesh[] = [];
  group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) out.push({ name: m.name, mesh: m, phantom: (opts.phantom ?? (id === 'companero' ? STATE_DEPENDENT : new Set())).has(m.name), offset: opts.offsets?.[m.name] }); });
  return out;
}
const cache = new Map<string, HlrResult>();
export async function view(id: ModelId, v: ViewDef, opts: { offsets?: Record<string, THREE.Vector3>; key?: string; res?: number } = {}): Promise<HlrResult> {
  const k = `${id}|${v.id}|${opts.key ?? ''}`;
  if (!cache.has(k)) cache.set(k, hiddenLines(await hlrMeshes(id, { offsets: opts.offsets }), v, { res: opts.res ?? 0.0005 }));
  return cache.get(k)!;
}

export function meta(id: string, title: string, no: number, o: Partial<SheetMeta> & { scale: string }): SheetMeta {
  return {
    id, title, revision: REVISION, revisionDate: REVISION_DATE, units: 'mm', projection: 'first-angle',
    sourceGeometry: ['src/scene/robot/concepts/conceptB.ts (buildConceptB)'], sourceCommit: sourceCommit().slice(0, 7),
    script: 'tools/docs/robot/sheets.ts', sheetNo: no, sheetCount: SHEET_COUNT, ...o,
  };
}

/** Writes the SVG, exports PDF + PNG and records the three files in the manifest. */
export async function writeSheet(m: SheetMeta, content: string, sources: string[], params: Record<string, unknown> = {}): Promise<string> {
  const dir = m.id.startsWith('VAL-') ? 'docs/technical/validation/robot' : SHEETS_DIR;
  mkdirSync(abs(dir), { recursive: true });
  const base = `${dir}/${m.id}`;
  writeFileSync(abs(`${base}.svg`), sheet(m, content));
  const r = await exportSheet(`${base}.svg`);
  const common = { command: 'node --no-warnings tools/docs/robot/sheets.ts', sources: [...sources, 'tools/docs/robot/sheets.ts', 'tools/docs/lib/hlr.ts', 'tools/docs/sheet/sheet.ts', 'tools/docs/sheet/draw.ts'], units: m.units, axes: 'three.js: +Y up, +Z forward (robot frame)', params: { scale: m.scale, projection: m.projection, ...params } };
  record(`${base}.svg`, { ...common, format: 'svg', reproducibility: content.includes('<image') ? 'visual' : 'geometric', ...(content.includes('<image') ? { limitations: ['Embeds raster images (renders or textures): visual reproducibility; the vector lines are geometric.'] } : {}) });
  record(r.pdf, { ...common, format: 'pdf', reproducibility: 'visual', limitations: ['PDF with embedded system fonts: the binary varies between machines; the vector geometry does not.'] });
  record(r.png, { ...common, format: 'png', reproducibility: 'visual', limitations: ['Preview; does not replace the SVG/PDF.'] });
  console.log(`${rel(`${base}.svg`)} · MediaBox ${JSON.stringify(r.mediaBox)}`);
  return base;
}
