// F.3.1 · Comparison helpers of validation/reproducibility.ts, pure (no side effects) so that
// validation/tests/f3-tools.regression.ts can test them. Each one answers a narrow question (Codex review of F.3):
//   - pdfPages: how many pages a PDF has (every page must be compared, F3R-12);
//   - pdfBlankGeneration: the PDF with ONLY its generation metadata blanked: /CreationDate and /ModDate inside the
//     document information dictionary that the trailer points to (/Info n g R), and the /ID of the trailer; a date anywhere
//     else (a page, a stream) is content and stays (F3R-11);
//   - jsonBlankGeneration: a JSON document without its generation fields (generatedAt, builtAtUtc) at any depth; any other
//     timestamp is data and stays (F3R-11);
//   - glbMeshNodes / compareGlbNodes: every mesh node of a GLB with its world box, duplicates kept, compared as multisets
//     of (name, box), so that a missing or duplicated node is a difference (F3R-13);
//   - blendEquivalent: a regenerated .blend is equivalent when it was inspected NATIVELY (blender-inspect.ts opened that
//     very file: the hash it recorded is the file's) and that inspection equals the committed one apart from the file
//     hashes (F3R-14).
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import * as THREE from 'three';

export function pdfPages(b: Buffer): number { return (b.toString('latin1').match(/\/Type\s*\/Page(?![a-zA-Z])/g) ?? []).length; }

/** the trailer dictionaries: classic «trailer << … >> startxref», and cross-reference streams («<< /Type /XRef … >> stream») */
function trailerDicts(s: string): Array<{ start: number; end: number }> {
  const out: Array<{ start: number; end: number }> = [];
  for (const m of s.matchAll(/trailer\s*<<[\s\S]*?>>\s*startxref/g)) out.push({ start: m.index!, end: m.index! + m[0].length });
  for (const m of s.matchAll(/(^|[\r\n])\d+\s+\d+\s+obj\s*<<[\s\S]*?>>\s*stream/g)) if (/\/Type\s*\/XRef\b/.test(m[0])) out.push({ start: m.index!, end: m.index! + m[0].length });
  return out;
}
/** byte offset of object n in the classic cross-reference table(s), or null */
function xrefOffset(s: string, n: number): number | null {
  for (const x of s.matchAll(/(^|[\r\n])xref\s*[\r\n]+/g)) {
    let k = x.index! + x[0].length;
    for (;;) {
      const h = /^(\d+)\s+(\d+)\s*[\r\n]+/.exec(s.slice(k, k + 40));
      if (!h) break;
      const first = Number(h[1]), count = Number(h[2]); k += h[0].length;
      if (n >= first && n < first + count) { const e = /^(\d{10})\s+\d{5}\s+n/.exec(s.slice(k + (n - first) * 20, k + (n - first) * 20 + 20)); return e ? Number(e[1]) : null; }
      k += count * 20;
    }
  }
  return null;
}
/** F.3.1 (F3R-11, completed after the focused review): the /Info reference is read only in the trailer dictionaries, and
 *  the information object is located through the cross-reference table (or, without one, at the start of a line); a
 *  «/Info n g R» or a date written in a page is content and stays */
export function pdfBlankGeneration(b: Buffer): { bytes: Buffer; blanked: string[] } {
  let s = b.toString('latin1');
  const blanked: string[] = [], trailers = trailerDicts(s);
  const refs = [...new Set(trailers.flatMap((t) => [...s.slice(t.start, t.end).matchAll(/\/Info\s+(\d+)\s+(\d+)\s+R/g)].map((m) => `${m[1]} ${m[2]}`)))];
  for (const ref of refs) {
    const [n, g] = ref.split(' ').map(Number) as [number, number];
    const off = xrefOffset(s, n);
    const at = off !== null && new RegExp(`^${n}\\s+${g}\\s+obj\\b`).test(s.slice(off, off + 30)) ? off : (() => { const m = new RegExp(`(^|[\\r\\n])${n}\\s+${g}\\s+obj\\b`).exec(s); return m ? m.index + m[1]!.length : -1; })();
    if (at < 0) continue;
    const end = s.indexOf('endobj', at);
    if (end < 0) continue;
    const obj = s.slice(at, end), next = obj.replace(/\/(CreationDate|ModDate)\s*\((?:\\.|[^\\)])*\)/g, (_x, k: string) => { blanked.push(`Info ${ref} /${k}`); return `/${k} ()`; });
    s = s.slice(0, at) + next + s.slice(end);
  }
  for (const t of trailerDicts(s).reverse()) s = s.slice(0, t.start) + s.slice(t.start, t.end).replace(/\/ID\s*\[\s*<[0-9a-fA-F]*>\s*<[0-9a-fA-F]*>\s*\]/g, () => { blanked.push('trailer /ID'); return '/ID []'; }) + s.slice(t.end);
  return { bytes: Buffer.from(s, 'latin1'), blanked };
}

export const GENERATION_FIELDS = new Set(['generatedAt', 'builtAtUtc']);
export function jsonBlankGeneration(text: string): { text: string; blanked: string[] } | null {
  let v: unknown;
  try { v = JSON.parse(text); } catch { return null; }
  const blanked: string[] = [];
  const walk = (x: unknown, at: string): unknown => {
    if (Array.isArray(x)) return x.map((y, i) => walk(y, `${at}[${i}]`));
    if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x as Record<string, unknown>).flatMap(([k, y]) => (GENERATION_FIELDS.has(k) ? (blanked.push(`${at}.${k}`), []) : [[k, walk(y, `${at}.${k}`)]])));
    return x;
  };
  return { text: JSON.stringify(walk(v, '$')), blanked };
}

type Gltf = { nodes: Array<{ name?: string; mesh?: number; children?: number[]; matrix?: number[]; translation?: number[]; rotation?: number[]; scale?: number[] }>; meshes: Array<{ primitives: Array<{ attributes: Record<string, number> }> }>; accessors: Array<{ bufferView: number; byteOffset?: number; count: number }>; bufferViews: Array<{ byteOffset?: number; byteStride?: number }>; scenes: Array<{ nodes: number[] }>; scene?: number };
/** every mesh node (traversal order, duplicates kept) with its world box from its own vertex data; same transforms as
 *  validation/glb.ts glbBoxes(), which keys the boxes by name and so keeps only the last of two nodes with the same name */
export function glbMeshNodes(path: string): Array<{ name: string; node: number; min: number[]; max: number[] }> {
  const b = readFileSync(path), jsonLen = b.readUInt32LE(12), json = JSON.parse(b.subarray(20, 20 + jsonLen).toString('utf8')) as Gltf, bin = b.subarray(20 + jsonLen + 8);
  const out: Array<{ name: string; node: number; min: number[]; max: number[] }> = [];
  const local = (n: Gltf['nodes'][number]) => { const m = new THREE.Matrix4(); if (n.matrix) m.fromArray(n.matrix); else m.compose(new THREE.Vector3(...(n.translation ?? [0, 0, 0]) as [number, number, number]), new THREE.Quaternion(...(n.rotation ?? [0, 0, 0, 1]) as [number, number, number, number]), new THREE.Vector3(...(n.scale ?? [1, 1, 1]) as [number, number, number])); return m; };
  const walk = (i: number, parent: THREE.Matrix4) => {
    const n = json.nodes[i]!, w = parent.clone().multiply(local(n));
    if (n.mesh !== undefined) {
      const box = new THREE.Box3(), v = new THREE.Vector3();
      for (const p of json.meshes[n.mesh]!.primitives) {
        const a = json.accessors[p.attributes['POSITION']!]!, bv = json.bufferViews[a.bufferView]!, off = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0), stride = bv.byteStride ?? 12;
        for (let k = 0; k < a.count; k++) { const o = off + k * stride; box.expandByPoint(v.set(bin.readFloatLE(o), bin.readFloatLE(o + 4), bin.readFloatLE(o + 8)).applyMatrix4(w)); }
      }
      out.push({ name: n.name ?? `node${i}`, node: i, min: box.min.toArray(), max: box.max.toArray() });
    }
    for (const c of n.children ?? []) walk(c, w);
  };
  for (const r of json.scenes[json.scene ?? 0]!.nodes) walk(r, new THREE.Matrix4());
  return out;
}
/** two lists of mesh nodes as multisets of (name, box): equal when they pair one to one within `tol` meters */
export function compareGlbNodes(a: ReturnType<typeof glbMeshNodes>, b: ReturnType<typeof glbMeshNodes>, tol = 1e-6): { equal: boolean; nodes: [number, number]; duplicateNames: [number, number]; maxDevM: number; unmatched: string[] } {
  const dupes = (l: typeof a) => l.length - new Set(l.map((x) => x.name)).size;
  const key = (x: (typeof a)[number]) => `${x.name}|${[...x.min, ...x.max].map((v) => v.toFixed(4)).join(',')}`;
  const sa = [...a].sort((x, y) => key(x).localeCompare(key(y))), sb = [...b].sort((x, y) => key(x).localeCompare(key(y)));
  let max = 0; const unmatched: string[] = [];
  for (let i = 0; i < Math.max(sa.length, sb.length); i++) {
    const x = sa[i], y = sb[i];
    if (!x || !y || x.name !== y.name) { unmatched.push(x ? x.name : y!.name); continue; }
    const d = Math.max(...[0, 1, 2].flatMap((k) => [Math.abs(x.min[k]! - y.min[k]!), Math.abs(x.max[k]! - y.max[k]!)]));
    max = Math.max(max, d); if (d > tol) unmatched.push(x.name);
  }
  return { equal: a.length === b.length && unmatched.length === 0, nodes: [a.length, b.length], duplicateNames: [dupes(a), dupes(b)], maxDevM: max, unmatched: unmatched.slice(0, 10) };
}

type Inspection = { files: Record<string, { sha256: string }>; robot: unknown; t4: unknown };
/** `kind` = robot | t4; `regeneratedSha` = SHA-256 of the regenerated .blend; the inspections as written by blender-inspect.ts */
export function blendEquivalent(committed: Inspection, regenerated: Inspection, kind: 'robot' | 't4', regeneratedSha: string): { equivalent: boolean; reason: string } {
  if (regenerated.files?.[kind]?.sha256 !== regeneratedSha) return { equivalent: false, reason: `the regenerated inspection did not open this .blend (its recorded SHA-256 is ${regenerated.files?.[kind]?.sha256?.slice(0, 12) ?? 'absent'})` };
  if (!isDeepStrictEqual(committed[kind], regenerated[kind])) return { equivalent: false, reason: `the native inspection of the regenerated .blend differs from the committed one (${kind})` };
  return { equivalent: true, reason: `native inspection of the regenerated file (blender-inspect.ts): its ${kind} section (collections, objects, vertices, boxes, materials) equals the committed one; only the file hash differs` };
}
