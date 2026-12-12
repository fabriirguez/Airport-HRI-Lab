// D.1 · Integrity regressions of tools/docs/validation/t4-compare.ts (and of the shared GLB utility): every case runs the
// REAL validation on a modified copy of its inputs (tools/docs/.cache/regression, ignored by Git) and requires a
// non-satisfactory exit code AND a structured result that names the affected element; the published inputs must pass.
//  · identifiers: duplicated top-level id in a GLB; a named node colliding with the Node_<index> convention; two Blender
//    objects normalising to the same id (suffix .NNN);
//  · absence: a glass group, a glass pane, a queue-barrier row, one post of a row, one kiosk, and the complete
//    disappearance of the merged barrier mesh of a block and of the merged kiosk mesh;
//  · shared utility: a robot GLB with a duplicated mesh name is reported by glbMeshNameIssues.
// Element absence is simulated by removing nodes from the scene graph or by moving the selected vertices 1000 m away
// (the accessor min/max are updated, so the copies stay valid glTF and the failure is not a validator error).
// D6 (independent review): one case per gap found in the D1 validation — a belt missing while its posts and bases remain,
// the floor missing (facturación) or altered (A/B), corrupt GLBs, a wait-zone ring 5 mm off, a Blender group with one mesh
// object less, an element copied below an unnamed group, a `.NNN` group name and an empty Blender object — plus the
// corrected Node_<index> and post cases. Each D6 case is ALSO run with the tool as it was at the end of D5 (8b4ef35,
// lib/before.ts) to record that it passed before (or how it failed: an uncaught exception, another reason).
// Usage: node --no-warnings tools/docs/validation/tests/t4-integrity.regression.ts
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { abs, REPO } from '../../lib/env.ts';
import { record } from '../../lib/manifest.ts';
import { loadCheckin, loadPlan } from '../../lib/sources.ts';
import { glbMeshNameIssues, glbTopGroups } from '../glb.ts';
import { BEFORE, runBefore } from '../../lib/before.ts';

const DIR = 'tools/docs/.cache/regression/integrity', OUT = 'docs/technical/validation/t4/integrity-regression.json';
const GLB = { ab: 'docs/technical/models/t4/terminal_ab_geometry.glb', facturacion: 'docs/technical/models/t4/terminal_facturacion_geometry.glb' } as const;
const BBOXES = 'docs/technical/validation/t4/blender_bboxes.json', ROBOT = 'docs/technical/models/robot/companero_geometry.glb';
rmSync(abs(DIR), { recursive: true, force: true }); mkdirSync(abs(DIR), { recursive: true });
const checkin = loadCheckin(loadPlan());

// ------------------------------------------------------------------ GLB editing (JSON chunk + BIN chunk)
interface Node { name?: string; mesh?: number; children?: number[]; translation?: number[]; rotation?: number[]; scale?: number[]; matrix?: number[] }
interface Gltf { nodes: Node[]; meshes: Array<{ primitives: Array<{ attributes: Record<string, number> }> }>; accessors: Array<{ bufferView: number; byteOffset?: number; count: number; min?: number[]; max?: number[] }>; bufferViews: Array<{ byteOffset?: number; byteStride?: number }> }
const readGlb = (p: string) => { const b = readFileSync(abs(p)), L = b.readUInt32LE(12); return { json: JSON.parse(b.subarray(20, 20 + L).toString('utf8')) as Gltf, bin: Buffer.from(b.subarray(20 + L + 8)) }; };
function writeGlb(p: string, json: Gltf, bin: Buffer): string {
  let js = Buffer.from(JSON.stringify(json), 'utf8'); const pad = (4 - (js.length % 4)) % 4; js = Buffer.concat([js, Buffer.alloc(pad, 0x20)]);
  const h = Buffer.alloc(12), jh = Buffer.alloc(8), bh = Buffer.alloc(8);
  h.write('glTF', 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(12 + 8 + js.length + 8 + bin.length, 8);
  jh.writeUInt32LE(js.length, 0); jh.write('JSON', 4); bh.writeUInt32LE(bin.length, 0); bh.write('BIN\0', 4);
  writeFileSync(abs(p), Buffer.concat([h, jh, js, bh, bin])); return p;
}
const local = (n: Node) => { const m = new THREE.Matrix4(); if (n.matrix) m.fromArray(n.matrix); else m.compose(new THREE.Vector3(...(n.translation ?? [0, 0, 0])), new THREE.Quaternion(...(n.rotation ?? [0, 0, 0, 1])), new THREE.Vector3(...(n.scale ?? [1, 1, 1]))); return m; };
const parentOf = (j: Gltf) => { const m = new Map<number, number>(); j.nodes.forEach((n, i) => (n.children ?? []).forEach((c) => m.set(c, i))); return m; };
const worldOf = (j: Gltf, i: number) => { const par = parentOf(j), chain: number[] = []; for (let k: number | undefined = i; k !== undefined; k = par.get(k)) chain.unshift(k); return chain.reduce((m, k) => m.multiply(local(j.nodes[k]!)), new THREE.Matrix4()); };
const terminal = (j: Gltf) => j.nodes.findIndex((n) => n.name === 'terminal');
const child = (j: Gltf, parent: number, name: string) => { const c = (j.nodes[parent]!.children ?? []).find((k) => j.nodes[k]!.name === name); if (c === undefined) throw new Error(`no hay nodo «${name}»`); return c; };
const descendantMeshes = (j: Gltf, i: number): number[] => [...(j.nodes[i]!.mesh !== undefined ? [i] : []), ...(j.nodes[i]!.children ?? []).flatMap((c) => descendantMeshes(j, c))];
const removeChild = (j: Gltf, parent: number, c: number) => { j.nodes[parent]!.children = (j.nodes[parent]!.children ?? []).filter((k) => k !== c); };
function worldBox(j: Gltf, bin: Buffer, nodeIdx: number) { const w = worldOf(j, nodeIdx), b = new THREE.Box3(), v = new THREE.Vector3(); for (const p of j.meshes[j.nodes[nodeIdx]!.mesh!]!.primitives) { const a = j.accessors[p.attributes['POSITION']!]!, bv = j.bufferViews[a.bufferView]!, off = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0), st = bv.byteStride ?? 12; for (let k = 0; k < a.count; k++) { const o = off + k * st; b.expandByPoint(v.set(bin.readFloatLE(o), bin.readFloatLE(o + 4), bin.readFloatLE(o + 8)).applyMatrix4(w)); } } return b; }
/** Moves the vertices of a mesh node that satisfy a WORLD-space predicate 1000 m along local z; updates min/max. */
function moveVertices(j: Gltf, bin: Buffer, nodeIdx: number, pred: (v: THREE.Vector3) => boolean): number {
  const w = worldOf(j, nodeIdx), v = new THREE.Vector3(); let moved = 0;
  for (const p of j.meshes[j.nodes[nodeIdx]!.mesh!]!.primitives) {
    const ai = p.attributes['POSITION']!, a = j.accessors[ai]!, bv = j.bufferViews[a.bufferView]!, off = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0), st = bv.byteStride ?? 12;
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (let k = 0; k < a.count; k++) {
      const o = off + k * st; v.set(bin.readFloatLE(o), bin.readFloatLE(o + 4), bin.readFloatLE(o + 8));
      if (pred(v.clone().applyMatrix4(w))) { bin.writeFloatLE(bin.readFloatLE(o + 8) + 1000, o + 8); moved++; }
      for (let c = 0; c < 3; c++) { const x = bin.readFloatLE(o + 4 * c); mn[c] = Math.min(mn[c]!, x); mx[c] = Math.max(mx[c]!, x); }
    }
    if (a.min && a.max) { a.min = mn.map((x) => Math.fround(x)); a.max = mx.map((x) => Math.fround(x)); }
  }
  return moved;
}
/** D6 · Applies `fn` to the WORLD position of the vertices of a mesh node that satisfy `pred` (written back in local
 *  coordinates); updates min/max so the copy stays valid glTF. */
function transformVertices(j: Gltf, bin: Buffer, nodeIdx: number, pred: (v: THREE.Vector3) => boolean, fn: (v: THREE.Vector3) => THREE.Vector3): number {
  const w = worldOf(j, nodeIdx), inv = w.clone().invert(), v = new THREE.Vector3(); let n = 0;
  for (const p of j.meshes[j.nodes[nodeIdx]!.mesh!]!.primitives) {
    const a = j.accessors[p.attributes['POSITION']!]!, bv = j.bufferViews[a.bufferView]!, off = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0), st = bv.byteStride ?? 12;
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (let k = 0; k < a.count; k++) {
      const o = off + k * st; v.set(bin.readFloatLE(o), bin.readFloatLE(o + 4), bin.readFloatLE(o + 8));
      const wv = v.clone().applyMatrix4(w);
      if (pred(wv)) { const l = fn(wv).applyMatrix4(inv); bin.writeFloatLE(l.x, o); bin.writeFloatLE(l.y, o + 4); bin.writeFloatLE(l.z, o + 8); n++; }
      for (let c = 0; c < 3; c++) { const x = bin.readFloatLE(o + 4 * c); mn[c] = Math.min(mn[c]!, x); mx[c] = Math.max(mx[c]!, x); }
    }
    if (a.min && a.max) { a.min = mn.map((x) => Math.fround(x)); a.max = mx.map((x) => Math.fround(x)); }
  }
  return n;
}
/** D6 · Deep copy of a node subtree (new node objects, same meshes): the copy is valid glTF (no node with two parents). */
function copySubtree(j: Gltf, i: number): number { const n = j.nodes[i]!; const copy: Node = { ...n, children: (n.children ?? []).map((c) => copySubtree(j, c)) }; if (!copy.children!.length) delete copy.children; j.nodes.push(copy); return j.nodes.length - 1; }

// ------------------------------------------------------------------ cases
type Expect = { scenario?: 'ab' | 'facturacion'; section: 'identity' | 'plan' | 'blender' | 'files'; id: string; problem: RegExp; notProblem?: RegExp; alsoOk?: string[] };
/** D6 cases: how the tool of the end of D5 behaved on the same input — 'pass' (exit 0: the defect went unnoticed),
 *  'uncaught' (it stopped with an exception, no structured result) or 'other' (it failed, for another reason) */
interface Case { name: string; args: string[]; expect: Expect[]; change: string; d6?: string; before?: 'pass' | 'uncaught' | 'other' }
const cases: Case[] = [];
const variant = (sc: 'ab' | 'facturacion', name: string, edit: (j: Gltf, bin: Buffer) => string) => { const { json, bin } = readGlb(GLB[sc]); const change = edit(json, bin); return { path: writeGlb(`${DIR}/${name}.glb`, json, bin), change }; };
{ const v = variant('ab', 'dup-id', (j) => { j.nodes[child(j, terminal(j), 'I2')]!.name = 'I1'; return 'A/B: el grupo I2 se renombra «I1» (dos grupos de nivel superior con el mismo nombre)'; });
  cases.push({ name: 'identificador duplicado en un GLB', change: v.change, args: ['--glb-ab', v.path], expect: [{ scenario: 'ab', section: 'identity', id: 'I1', problem: /duplicado/ }] }); }
// D6 (H21): until D5 this case renamed I3 «Node_198», which is ALSO the id of an existing unnamed group, so the duplicate
// check fired as well and the case passed even without the Node_<index> check. The name now collides with no group, and
// the case requires the Node_<index> reason and no duplicate.
{ const v = variant('ab', 'node-like-name', (j) => { j.nodes[child(j, terminal(j), 'I3')]!.name = 'Node_5000'; return 'A/B: el grupo I3 se renombra «Node_5000» (forma Node_<índice>, sin coincidir con ningún grupo existente)'; });
  cases.push({ name: 'nombre que coincide con la convención Node_<índice>', d6: 'H21', change: v.change, args: ['--glb-ab', v.path], expect: [{ scenario: 'ab', section: 'identity', id: 'Node_5000', problem: /Node_<índice>/, notProblem: /duplicad|repetido/ }] }); }
{ const bb = JSON.parse(readFileSync(abs(BBOXES), 'utf8')) as { topObjects: Record<string, Array<Record<string, unknown>>> }; const i1 = bb.topObjects['ab']!.find((t) => t['base'] === 'I1')!; bb.topObjects['ab']!.push({ ...i1, name: 'I1.001' }); const p = `${DIR}/blender-dup.json`; writeFileSync(abs(p), JSON.stringify(bb));
  cases.push({ name: 'dos objetos de Blender con el mismo identificador normalizado', change: 'cajas de Blender A/B: se añade un objeto «I1.001» que se normaliza a I1', args: ['--blender-bboxes', p], expect: [{ scenario: 'ab', section: 'identity', id: 'I1', problem: /mismo identificador normalizado/ }] }); }
{ const v = variant('ab', 'glass-absent', (j) => { const t = terminal(j); removeChild(j, t, child(j, t, 'S-3')); return 'A/B: se quita el grupo S-3 (vidrio) del grafo de escena'; });
  cases.push({ name: 'vidrio ausente', change: v.change, args: ['--glb-ab', v.path], expect: [{ scenario: 'ab', section: 'plan', id: 'S-3', problem: /grupo ausente/ }] }); }
{ const v = variant('ab', 'pane-absent', (j, bin) => { const g = child(j, terminal(j), 'S-3'); const pane = descendantMeshes(j, g).find((m) => { const b = worldBox(j, bin, m); return b.max.x - b.min.x > 10; })!; removeChild(j, g, pane); return 'A/B: se quita el paño de S-3; quedan sus montantes'; });
  cases.push({ name: 'paño ausente', change: v.change, args: ['--glb-ab', v.path], expect: [{ scenario: 'ab', section: 'plan', id: 'S-3', problem: /paño ausente/ }] }); }
const blockA = checkin.blocks.find((b) => b.id === 'CK-A')!, blockB = checkin.blocks.find((b) => b.id === 'CK-B')!;
const barrierNode = (j: Gltf, bin: Buffer, blockId: string) => { const blk = child(j, child(j, terminal(j), 'checkin'), `block-${blockId}`); return descendantMeshes(j, blk).find((m) => worldBox(j, bin, m).max.y < 1)!; };
{ const row = blockA.barriers[1]!; const v = variant('facturacion', 'row-absent', (j, bin) => { const n = moveVertices(j, bin, barrierNode(j, bin, 'CK-A'), (p) => Math.abs(p.z - row.y) < 0.25); return `facturación: se desplazan 1000 m los ${n} vértices de la fila QB-CK-A-1 (y = ${row.y.toFixed(2)})`; });
  cases.push({ name: 'fila de cintas ausente', change: v.change, args: ['--glb-facturacion', v.path], expect: [{ scenario: 'facturacion', section: 'plan', id: 'QB-CK-A-1', problem: /fila ausente/, alsoOk: ['QB-CK-A-0', 'QB-CK-B-0', 'QB-CK-B-1'] }] }); }
// D6 (H22): until D5 the predicate (y > 0.03) also moved the 12 belt-end vertices at x0 and the description said the belt
// was kept. Now only the 32 vertices of the post top (y = 0.95 m) move: base and belt are untouched, and the case requires
// the post reason and no belt problem.
{ const row = blockB.barriers[0]!; const v = variant('facturacion', 'post-absent', (j, bin) => { const n = moveVertices(j, bin, barrierNode(j, bin, 'CK-B'), (p) => Math.abs(p.x - row.x0) < 0.031 && Math.abs(p.z - row.y) < 0.031 && p.y > 0.94); return `facturación: se desplazan 1000 m los ${n} vértices de la cabeza del poste extremo x0 = ${row.x0.toFixed(2)} de QB-CK-B-0 (y = 0,95 m); la base y la cinta no se tocan`; });
  cases.push({ name: 'poste ausente (extremo de la fila, junto al final de la cinta)', d6: 'H22', change: v.change, args: ['--glb-facturacion', v.path], expect: [{ scenario: 'facturacion', section: 'plan', id: 'QB-CK-B-0', problem: new RegExp(`poste\\(s\\) en x = ${row.x0.toFixed(2)}`), notProblem: /cinta/, alsoOk: ['QB-CK-B-1'] }] }); }
{ const k = checkin.kiosks[1]!; const v = variant('facturacion', 'kiosk-absent', (j, bin) => { const g = child(j, terminal(j), 'kiosks'); const bodies = descendantMeshes(j, g).find((m) => Math.abs(worldBox(j, bin, m).min.y) < 0.01)!; const n = moveVertices(j, bin, bodies, (p) => Math.abs(p.x - k.x) < 0.4 && Math.abs(p.z - k.y) < 0.4); return `facturación: se desplazan 1000 m los ${n} vértices del cuerpo de KIOSK-2`; });
  cases.push({ name: 'quiosco ausente', change: v.change, args: ['--glb-facturacion', v.path], expect: [{ scenario: 'facturacion', section: 'plan', id: 'KIOSK-2', problem: /cuerpo ausente/, alsoOk: ['KIOSK-1', 'KIOSK-3'] }] }); }
{ const v = variant('facturacion', 'barrier-mesh-absent', (j, bin) => { const blk = child(j, child(j, terminal(j), 'checkin'), 'block-CK-A'); const m = barrierNode(j, bin, 'CK-A'); const par = parentOf(j).get(m)!; removeChild(j, par, m); void blk; return 'facturación: desaparece la malla fusionada de cintas del bloque CK-A'; });
  cases.push({ name: 'desaparición completa de la malla fusionada de cintas', change: v.change, args: ['--glb-facturacion', v.path], expect: [{ scenario: 'facturacion', section: 'plan', id: 'QB-CK-A-0', problem: /malla fusionada de cintas del bloque CK-A ausente/ }, { scenario: 'facturacion', section: 'plan', id: 'QB-CK-A-1', problem: /malla fusionada de cintas del bloque CK-A ausente/, alsoOk: ['QB-CK-B-0', 'QB-CK-B-1'] }] }); }
{ const v = variant('facturacion', 'kiosk-mesh-absent', (j) => { const t = terminal(j); removeChild(j, t, child(j, t, 'kiosks')); return 'facturación: desaparece el grupo «kiosks» con sus mallas fusionadas'; });
  cases.push({ name: 'desaparición completa de la malla fusionada de quioscos', change: v.change, args: ['--glb-facturacion', v.path], expect: ['KIOSK-1', 'KIOSK-2', 'KIOSK-3'].map((id) => ({ scenario: 'facturacion' as const, section: 'plan' as const, id, problem: /malla fusionada de cuerpos de quiosco ausente/ })) }); }

// ------------------------------------------------------------------ D6 cases (one per gap of the independent review)
type Blender = { topObjects: Record<string, Array<{ name: string; base: string; meshes: number; min: number[] | null; max: number[] | null }>> } & Record<string, unknown>;
const blenderVariant = (name: string, edit: (bb: Blender) => void) => { const bb = JSON.parse(readFileSync(abs(BBOXES), 'utf8')) as Blender; edit(bb); const p = `${DIR}/blender-${name}.json`; writeFileSync(abs(p), JSON.stringify(bb)); return p; };
/** what a re-import of the altered GLB would record for one group: its new box (and mesh count) */
const reimport = (bb: Blender, sc: 'ab' | 'facturacion', glbPath: string, id: string) => { const g = glbTopGroups(glbPath).groups[id]!; const t = bb.topObjects[sc]!.find((o) => o.name === id); if (t) { t.min = g.min; t.max = g.max; t.meshes = g.meshNodes; } else bb.topObjects[sc]!.push({ name: id, base: id.replace(/\.\d{3}$/, ''), meshes: g.meshNodes, min: g.min, max: g.max }); }; // base = name without .NNN, as build_t4_blend.py records it
// H16 · belt missing, posts and bases kept. Its vertices collapse onto the centre of the x0 base (zero-area triangles), so
// the boxes of the block and of the group do not change: only the belt disappears. (Moving them 1000 m away would ALSO
// change the group box, a second defect that the earlier tool caught through Blender.)
{ const row = blockA.barriers[0]!; const v = variant('facturacion', 'belt-absent', (j, bin) => { const n = transformVertices(j, bin, barrierNode(j, bin, 'CK-A'), (p) => Math.abs(p.z - row.y) < 0.02 && p.y > 0.86 && p.y < 0.94, () => new THREE.Vector3(row.x0, 0.01, row.y)); return `facturación: los ${n} vértices de la cinta de QB-CK-A-0 (entre 0,875 y 0,925 m) colapsan en el centro de la base x0; postes y bases intactos, caja del bloque sin cambios`; });
  cases.push({ name: 'cinta ausente con postes y bases presentes', d6: 'H16', before: 'pass', change: v.change, args: ['--glb-facturacion', v.path], expect: [{ scenario: 'facturacion', section: 'plan', id: 'QB-CK-A-0', problem: /cinta ausente/, notProblem: /poste/, alsoOk: ['QB-CK-A-1', 'QB-CK-B-0', 'QB-CK-B-1'] }] }); }
// H18 · floor missing in facturación (also from its Blender import, as a re-import would)
{ const v = variant('facturacion', 'floor-absent', (j) => { const t = terminal(j); removeChild(j, t, child(j, t, 'floor')); return 'facturación: se quita el grupo «floor» (y su objeto de la importación de Blender)'; });
  const bb = blenderVariant('floor-absent', (b) => { b.topObjects['facturacion'] = b.topObjects['facturacion']!.filter((o) => o.base !== 'floor'); });
  cases.push({ name: 'suelo ausente en facturación', d6: 'H18', before: 'pass', change: v.change, args: ['--glb-facturacion', v.path, '--blender-bboxes', bb], expect: [{ scenario: 'facturacion', section: 'plan', id: 'floor', problem: /suelo ausente/ }] }); }
// H18 · floor altered in A/B: its east edge 10 m short (Blender re-import with the same altered box)
{ const v = variant('ab', 'floor-altered', (j, bin) => { const f = descendantMeshes(j, child(j, terminal(j), 'floor'))[0]!; const n = transformVertices(j, bin, f, (p) => p.x > 100, (p) => p.setX(134)); return `A/B: los ${n} vértices del borde este del suelo pasan de x = 144 a x = 134 m (importación de Blender con la misma caja alterada)`; });
  const bb = blenderVariant('floor-altered', (b) => reimport(b, 'ab', v.path, 'floor'));
  cases.push({ name: 'suelo alterado en A/B', d6: 'H18', before: 'pass', change: v.change, args: ['--glb-ab', v.path, '--blender-bboxes', bb], expect: [{ scenario: 'ab', section: 'plan', id: 'floor', problem: /desviación 10 m/ }] }); }
// H19 · corrupt GLBs: an accessor longer than its buffer, and a file cut in half
{ const v = variant('facturacion', 'corrupt-accessor', (j) => { const a = j.accessors[j.meshes[0]!.primitives[0]!.attributes['POSITION']!]!; a.count *= 1000; return `facturación: el accesor POSITION de la primera malla declara ${a.count} vértices (×1000), más de los que contiene su búfer`; });
  // observed with the tool of 8b4ef35: no exception — it read the invalid accessor as geometry and reported misleading
  // element failures (merged kiosk mesh absent, kiosks box different); the cut file below did end in an exception
  cases.push({ name: 'GLB corrupto (accesor fuera de su búfer)', d6: 'H19', before: 'other', change: v.change, args: ['--glb-facturacion', v.path], expect: [{ scenario: 'facturacion', section: 'files', id: '(GLB)', problem: /rechazado por el validador glTF/ }] }); }
{ const full = readFileSync(abs(GLB.ab)); const pth = `${DIR}/truncated.glb`; writeFileSync(abs(pth), full.subarray(0, Math.floor(full.length / 2)));
  cases.push({ name: 'GLB corrupto (archivo cortado por la mitad)', d6: 'H19', before: 'uncaught', change: 'A/B: el archivo se corta a la mitad de sus bytes', args: ['--glb-ab', pth], expect: [{ scenario: 'ab', section: 'files', id: '(GLB)', problem: /rechazado por el validador glTF|no se puede validar|no se puede leer/ }] }); }
// H20 · a wait-zone ring 5 mm off its zone (Blender re-import with the same altered box)
{ const plan = loadPlan(), wz = plan.waitZones[0]!, c = wz.shape as { cx: number; cy: number; r: number }; let ringTop = -1;
  const v = variant('ab', 'ring-offset', (j, bin) => { const t = terminal(j); for (const top of j.nodes[t]!.children ?? []) { if (j.nodes[top]!.name) continue; for (const m of descendantMeshes(j, top)) { const b = worldBox(j, bin, m); if (Math.abs((b.min.x + b.max.x) / 2 - c.cx) < 0.01 && Math.abs((b.min.z + b.max.z) / 2 - c.cy) < 0.01 && Math.abs((b.max.x - b.min.x) / 2 - c.r) < 0.01) { transformVertices(j, bin, m, () => true, (p) => p.setX(p.x + 0.005)); ringTop = top; } } } return `A/B: el anillo de la zona ${wz.id} se desplaza 5 mm en x (importación de Blender con la misma caja)`; });
  const bb = blenderVariant('ring-offset', (b) => reimport(b, 'ab', v.path, `Node_${ringTop}`));
  cases.push({ name: 'anillo de espera desplazado 5 mm', d6: 'H20', before: 'pass', change: v.change, args: ['--glb-ab', v.path, '--blender-bboxes', bb], expect: [{ scenario: 'ab', section: 'plan', id: wz.id, problem: /desviación 0.005 m/ }] }); }
// H23 · the Blender import of S-3 has one mesh object less, with the same box
{ const bb = blenderVariant('mesh-count', (b) => { const o = b.topObjects['ab']!.find((t) => t.base === 'S-3')!; o.meshes -= 1; });
  cases.push({ name: 'Blender con una malla menos en un grupo (misma caja)', d6: 'H23', before: 'pass', change: 'cajas de Blender A/B: el objeto S-3 tiene una malla menos y la misma caja (un montante interior perdido en la importación)', args: ['--blender-bboxes', bb], expect: [{ scenario: 'ab', section: 'blender', id: 'S-3', problem: /número de mallas distinto/ }] }); }
// H17 · a full copy of S-3, 30 m away, below a NEW UNNAMED top-level group (Blender re-import extended accordingly)
{ let wrap = -1; const v = variant('ab', 'dup-under-unnamed', (j) => { const t = terminal(j); const copy = copySubtree(j, child(j, t, 'S-3')); j.nodes.push({ children: [copy], translation: [0, 0, 30] }); wrap = j.nodes.length - 1; j.nodes[t]!.children!.push(wrap); return 'A/B: copia completa del grupo S-3, desplazada 30 m, dentro de un grupo nuevo SIN nombre de nivel superior (la importación de Blender incluye el grupo nuevo)'; });
  const bb = blenderVariant('dup-under-unnamed', (b) => reimport(b, 'ab', v.path, `Node_${wrap}`));
  cases.push({ name: 'elemento duplicado dentro de un grupo sin nombre', d6: 'H17', before: 'pass', change: v.change, args: ['--glb-ab', v.path, '--blender-bboxes', bb], expect: [{ scenario: 'ab', section: 'identity', id: 'S-3', problem: /repetido/ }] }); }
// normalisation · a top-level group named «S-3.001» next to S-3 (and in the Blender import)
{ const v = variant('ab', 'suffix-name', (j) => { const t = terminal(j); const copy = copySubtree(j, child(j, t, 'S-3')); j.nodes[copy]!.name = 'S-3.001'; j.nodes[copy]!.translation = [0, 0, 30]; j.nodes[t]!.children!.push(copy); return 'A/B: copia de S-3 con el nombre «S-3.001» como grupo de nivel superior (también en la importación de Blender)'; });
  const bb = blenderVariant('suffix-name', (b) => reimport(b, 'ab', v.path, 'S-3.001'));
  cases.push({ name: 'nombre con sufijo .NNN en el GLB', d6: 'H17', before: 'other', change: v.change, args: ['--glb-ab', v.path, '--blender-bboxes', bb], expect: [{ scenario: 'ab', section: 'identity', id: 'S-3.001', problem: /sufijo \.NNN/ }] }); }
// H24 · an empty Blender object (no geometry) for S-3
{ const bb = blenderVariant('empty-object', (b) => { const o = b.topObjects['ab']!.find((t) => t.base === 'S-3')!; o.min = null; o.max = null; o.meshes = 0; });
  cases.push({ name: 'objeto de Blender sin geometría', d6: 'H24', before: 'other', change: 'cajas de Blender A/B: el objeto S-3 no tiene geometría (sin caja, 0 mallas)', args: ['--blender-bboxes', bb], expect: [{ scenario: 'ab', section: 'blender', id: 'S-3', problem: /sin geometría/, notProblem: /ambiguo/ }] }); }

// ------------------------------------------------------------------ run
type Res = { identity: Array<{ scenario: string; source: string; id: string; problem: string }>; plan: { rows: Array<{ scenario: string; id: string; ok: boolean; problem?: string }> }; blender?: { rows: Array<{ scenario: string; group: string; ok: boolean; problem?: string }> }; files?: Array<{ scenario: string; problem: string }> };
const runCompare = (tag: string, args: string[]) => { const out = `${DIR}/compare.${tag}.json`; const r = spawnSync('node', ['--no-warnings', 'tools/docs/validation/t4-compare.ts', ...args, '--out', out], { cwd: REPO, encoding: 'utf8' }); return { exit: r.status, json: existsSync(abs(out)) ? (JSON.parse(readFileSync(abs(out), 'utf8')) as Res) : null, stderr: r.stderr.slice(-300), uncaught: /\n\s+at /.test(r.stderr) }; };
/** problems reported for an id in one section (any row, ok or not) */
const problemsOf = (j: Res | null, e: Expect): string[] => !j ? [] : e.section === 'identity' ? j.identity.filter((p) => p.id === e.id && (!e.scenario || p.scenario === e.scenario)).map((p) => p.problem)
  : e.section === 'plan' ? j.plan.rows.filter((p) => p.id === e.id && (!e.scenario || p.scenario === e.scenario) && !p.ok).map((p) => p.problem ?? '')
  : e.section === 'blender' ? (j.blender?.rows ?? []).filter((p) => p.group === e.id && (!e.scenario || p.scenario === e.scenario) && !p.ok).map((p) => p.problem ?? '')
  : (j.files ?? []).filter((p) => !e.scenario || p.scenario === e.scenario).map((p) => p.problem);
const rows: Array<Record<string, unknown>> = [];
cases.forEach((c, i) => {
  const r = runCompare(`case${i + 1}`, c.args);
  const found = c.expect.map((e) => {
    const all = problemsOf(r.json, e), hit = all.find((p) => e.problem.test(p)) ?? null, wrong = e.notProblem ? all.filter((p) => e.notProblem!.test(p)) : [];
    const others = (e.alsoOk ?? []).map((id) => ({ id, ok: !!r.json?.plan.rows.find((p) => p.id === id && p.scenario === e.scenario)?.ok }));
    return { id: e.id, section: e.section, reported: hit, unexpectedReasons: wrong, othersStillOk: others };
  });
  // the failure must be the structured one expected, never an uncaught exception
  const ok = r.exit === 1 && r.json !== null && !r.uncaught && found.every((f) => f.reported !== null && f.unexpectedReasons.length === 0 && f.othersStillOk.every((o) => o.ok));
  let before: Record<string, unknown> | undefined;
  if (c.d6 && c.before) {
    const bout = abs(`${DIR}/before.case${i + 1}.json`);
    const b = runBefore('tools/docs/validation/t4-compare.ts', [...c.args.map((a) => (a.startsWith('--') ? a : abs(a))), '--out', bout]);
    const bj = existsSync(bout) ? (JSON.parse(readFileSync(bout, 'utf8')) as Res & { checks?: Record<string, boolean> }) : null;
    const observed = b.exit === 0 ? 'pass' : b.uncaught && !bj ? 'uncaught' : 'other';
    const reasons = bj ? [...bj.identity.map((p) => `${p.id}: ${p.problem}`), ...bj.plan.rows.filter((p) => !p.ok).map((p) => `${p.id}: ${p.problem}`), ...(bj.blender?.rows ?? []).filter((p) => !p.ok).map((p) => `${p.group}: ${p.problem}`)].slice(0, 4) : [];
    before = { tool: `t4-compare.ts en ${BEFORE}`, expected: c.before, observed, exit: b.exit, structuredResult: bj !== null, ...(observed === 'uncaught' ? { exception: (b.stderr.split('\n').find((l) => /Error/.test(l)) ?? '').trim() } : {}), ...(reasons.length ? { reasons } : {}), ok: observed === c.before };
  }
  const allOk = ok && (!before || before['ok'] === true);
  rows.push({ case: c.name, ...(c.d6 ? { finding: c.d6 } : {}), change: c.change, exit: r.exit, structuredResult: r.json !== null, found, ...(before ? { before } : {}), ok: allOk, ...(r.json ? {} : { stderr: r.stderr }) });
  console.log(`${allOk ? 'OK   ' : 'FALLA'} ${c.d6 ? `[${c.d6}] ` : ''}${c.name}: código ${r.exit} · ${found.map((f) => `${f.section} ${f.id} → ${f.reported ?? 'NO DETECTADO'}${f.unexpectedReasons.length ? ` (motivo inesperado: ${f.unexpectedReasons.join('; ')})` : ''}${f.othersStillOk.length ? ` (siguen bien: ${f.othersStillOk.filter((o) => o.ok).map((o) => o.id).join(', ')})` : ''}`).join(' · ')}${before ? ` · antes (${BEFORE}): ${before['observed']} (esperado ${before['expected']})` : ''}`);
});
const pos = runCompare('published', []);
const posBefore = runBefore('tools/docs/validation/t4-compare.ts', ['--out', abs(`${DIR}/before.published.json`)]);
const positiveOk = pos.exit === 0 && pos.json !== null && pos.json.identity.length === 0 && posBefore.exit === 0;
console.log(`${positiveOk ? 'OK   ' : 'FALLA'} entradas publicadas: código ${pos.exit} (antes, ${BEFORE}: ${posBefore.exit}) · identificadores ${pos.json?.identity.length === 0 ? 'únicos' : 'con problemas'}`);
// shared utility, robot: a duplicated mesh name in a robot GLB is reported
const { json: rj, bin: rb } = readGlb(ROBOT); const meshNodes = rj.nodes.map((n, i) => (n.mesh !== undefined ? i : -1)).filter((i) => i >= 0); const dupName = rj.nodes[meshNodes[0]!]!.name!; rj.nodes[meshNodes[1]!]!.name = dupName;
const robotIssues = glbMeshNameIssues(writeGlb(`${DIR}/robot-dup.glb`, rj, rb)), robotClean = glbMeshNameIssues(ROBOT);
const robotOk = robotIssues.some((p) => p.id === dupName && /duplicado/.test(p.problem)) && robotClean.length === 0;
console.log(`${robotOk ? 'OK   ' : 'FALLA'} utilidad compartida (robot): nombre «${dupName}» duplicado → ${robotIssues.map((p) => p.problem).join('; ') || 'NO DETECTADO'} · GLB publicado sin problemas: ${robotClean.length === 0}`);
const passed = rows.every((r) => r['ok']) && positiveOk && robotOk;
writeFileSync(abs(OUT), JSON.stringify({ test: 'Cada caso ejecuta t4-compare.ts sobre una copia modificada de sus entradas y exige código 1, un resultado estructurado que nombre el elemento afectado con el motivo esperado (y ningún motivo ajeno) y ninguna excepción; con las entradas publicadas, código 0 e identificadores únicos. Los casos D6 se ejecutan además con la herramienta de ' + BEFORE + ' (final de D5): «before.observed» registra si el defecto pasaba (pass), si la herramienta se detenía con una excepción (uncaught) o si fallaba por otro motivo (other)', cases: rows, positive: { exit: pos.exit, exitBefore: posBefore.exit, identityProblems: pos.json?.identity.length ?? null }, sharedUtilityRobot: { duplicatedName: dupName, reported: robotIssues, publishedIssues: robotClean }, passed }, null, 2) + '\n');
record(OUT, { format: 'json', reproducibility: 'visual', command: 'node --no-warnings tools/docs/validation/tests/t4-integrity.regression.ts', sources: [GLB.ab, GLB.facturacion, BBOXES, ROBOT, 'tools/docs/validation/t4-compare.ts', 'tools/docs/validation/glb.ts', 'tools/docs/validation/tests/t4-integrity.regression.ts', 'tools/docs/lib/before.ts', { path: 'tools/docs/validation/t4-compare.ts', ref: BEFORE }] });
console.log(passed ? 'REGRESIÓN OK' : 'REGRESIÓN FALLA');
if (!passed) process.exitCode = 1;
