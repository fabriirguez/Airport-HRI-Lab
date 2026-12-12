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
// Usage: node --no-warnings tools/docs/validation/tests/t4-integrity.regression.ts
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { abs, REPO } from '../../lib/env.ts';
import { record } from '../../lib/manifest.ts';
import { loadCheckin, loadPlan } from '../../lib/sources.ts';
import { glbMeshNameIssues } from '../glb.ts';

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

// ------------------------------------------------------------------ cases
type Expect = { scenario?: 'ab' | 'facturacion'; section: 'identity' | 'plan'; id: string; problem: RegExp; alsoOk?: string[] };
interface Case { name: string; args: string[]; expect: Expect[]; change: string }
const cases: Case[] = [];
const variant = (sc: 'ab' | 'facturacion', name: string, edit: (j: Gltf, bin: Buffer) => string) => { const { json, bin } = readGlb(GLB[sc]); const change = edit(json, bin); return { path: writeGlb(`${DIR}/${name}.glb`, json, bin), change }; };
{ const v = variant('ab', 'dup-id', (j) => { j.nodes[child(j, terminal(j), 'I2')]!.name = 'I1'; return 'A/B: el grupo I2 se renombra «I1» (dos grupos de nivel superior con el mismo nombre)'; });
  cases.push({ name: 'identificador duplicado en un GLB', change: v.change, args: ['--glb-ab', v.path], expect: [{ scenario: 'ab', section: 'identity', id: 'I1', problem: /duplicado/ }] }); }
{ const v = variant('ab', 'node-like-name', (j) => { j.nodes[child(j, terminal(j), 'I3')]!.name = 'Node_198'; return 'A/B: el grupo I3 se renombra «Node_198», el identificador estable de un grupo sin nombre'; });
  cases.push({ name: 'nombre que coincide con la convención Node_<índice>', change: v.change, args: ['--glb-ab', v.path], expect: [{ scenario: 'ab', section: 'identity', id: 'Node_198', problem: /Node_<índice>|duplicado/ }] }); }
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
{ const row = blockB.barriers[0]!; const v = variant('facturacion', 'post-absent', (j, bin) => { const n = moveVertices(j, bin, barrierNode(j, bin, 'CK-B'), (p) => Math.abs(p.x - row.x0) < 0.031 && Math.abs(p.z - row.y) < 0.031 && p.y > 0.03); return `facturación: se desplazan 1000 m los ${n} vértices del poste extremo x0 = ${row.x0.toFixed(2)} de QB-CK-B-0 (la base y la cinta se conservan)`; });
  cases.push({ name: 'poste ausente (extremo de la fila, junto al final de la cinta)', change: v.change, args: ['--glb-facturacion', v.path], expect: [{ scenario: 'facturacion', section: 'plan', id: 'QB-CK-B-0', problem: new RegExp(`poste\\(s\\) en x = ${row.x0.toFixed(2)}`), alsoOk: ['QB-CK-B-1'] }] }); }
{ const k = checkin.kiosks[1]!; const v = variant('facturacion', 'kiosk-absent', (j, bin) => { const g = child(j, terminal(j), 'kiosks'); const bodies = descendantMeshes(j, g).find((m) => Math.abs(worldBox(j, bin, m).min.y) < 0.01)!; const n = moveVertices(j, bin, bodies, (p) => Math.abs(p.x - k.x) < 0.4 && Math.abs(p.z - k.y) < 0.4); return `facturación: se desplazan 1000 m los ${n} vértices del cuerpo de KIOSK-2`; });
  cases.push({ name: 'quiosco ausente', change: v.change, args: ['--glb-facturacion', v.path], expect: [{ scenario: 'facturacion', section: 'plan', id: 'KIOSK-2', problem: /cuerpo ausente/, alsoOk: ['KIOSK-1', 'KIOSK-3'] }] }); }
{ const v = variant('facturacion', 'barrier-mesh-absent', (j, bin) => { const blk = child(j, child(j, terminal(j), 'checkin'), 'block-CK-A'); const m = barrierNode(j, bin, 'CK-A'); const par = parentOf(j).get(m)!; removeChild(j, par, m); void blk; return 'facturación: desaparece la malla fusionada de cintas del bloque CK-A'; });
  cases.push({ name: 'desaparición completa de la malla fusionada de cintas', change: v.change, args: ['--glb-facturacion', v.path], expect: [{ scenario: 'facturacion', section: 'plan', id: 'QB-CK-A-0', problem: /malla fusionada de cintas del bloque CK-A ausente/ }, { scenario: 'facturacion', section: 'plan', id: 'QB-CK-A-1', problem: /malla fusionada de cintas del bloque CK-A ausente/, alsoOk: ['QB-CK-B-0', 'QB-CK-B-1'] }] }); }
{ const v = variant('facturacion', 'kiosk-mesh-absent', (j) => { const t = terminal(j); removeChild(j, t, child(j, t, 'kiosks')); return 'facturación: desaparece el grupo «kiosks» con sus mallas fusionadas'; });
  cases.push({ name: 'desaparición completa de la malla fusionada de quioscos', change: v.change, args: ['--glb-facturacion', v.path], expect: ['KIOSK-1', 'KIOSK-2', 'KIOSK-3'].map((id) => ({ scenario: 'facturacion' as const, section: 'plan' as const, id, problem: /malla fusionada de cuerpos de quiosco ausente/ })) }); }

// ------------------------------------------------------------------ run
type Res = { identity: Array<{ scenario: string; source: string; id: string; problem: string }>; plan: { rows: Array<{ scenario: string; id: string; ok: boolean; problem?: string }> } };
const runCompare = (tag: string, args: string[]) => { const out = `${DIR}/compare.${tag}.json`; const r = spawnSync('node', ['--no-warnings', 'tools/docs/validation/t4-compare.ts', ...args, '--out', out], { cwd: REPO, encoding: 'utf8' }); return { exit: r.status, json: existsSync(abs(out)) ? (JSON.parse(readFileSync(abs(out), 'utf8')) as Res) : null, stderr: r.stderr.slice(-300) }; };
const rows: Array<Record<string, unknown>> = [];
cases.forEach((c, i) => {
  const r = runCompare(`case${i + 1}`, c.args);
  const found = c.expect.map((e) => {
    const hit = e.section === 'identity' ? r.json?.identity.find((p) => p.id === e.id && (!e.scenario || p.scenario === e.scenario) && e.problem.test(p.problem)) : r.json?.plan.rows.find((p) => p.id === e.id && (!e.scenario || p.scenario === e.scenario) && !p.ok && e.problem.test(p.problem ?? ''));
    const others = (e.alsoOk ?? []).map((id) => ({ id, ok: !!r.json?.plan.rows.find((p) => p.id === id && p.scenario === e.scenario)?.ok }));
    return { id: e.id, section: e.section, reported: hit ? (('problem' in hit ? hit.problem : '') as string) : null, othersStillOk: others };
  });
  const ok = r.exit !== 0 && r.exit !== null && r.json !== null && found.every((f) => f.reported !== null && f.othersStillOk.every((o) => o.ok));
  rows.push({ case: c.name, change: c.change, exit: r.exit, structuredResult: r.json !== null, found, ok, ...(r.json ? {} : { stderr: r.stderr }) });
  console.log(`${ok ? 'OK   ' : 'FALLA'} ${c.name}: código ${r.exit} · ${found.map((f) => `${f.section} ${f.id} → ${f.reported ?? 'NO DETECTADO'}${f.othersStillOk.length ? ` (siguen bien: ${f.othersStillOk.filter((o) => o.ok).map((o) => o.id).join(', ')})` : ''}`).join(' · ')}`);
});
const pos = runCompare('published', []);
const positiveOk = pos.exit === 0 && pos.json !== null && pos.json.identity.length === 0;
console.log(`${positiveOk ? 'OK   ' : 'FALLA'} entradas publicadas: código ${pos.exit} · identificadores ${pos.json?.identity.length === 0 ? 'únicos' : 'con problemas'}`);
// shared utility, robot: a duplicated mesh name in a robot GLB is reported
const { json: rj, bin: rb } = readGlb(ROBOT); const meshNodes = rj.nodes.map((n, i) => (n.mesh !== undefined ? i : -1)).filter((i) => i >= 0); const dupName = rj.nodes[meshNodes[0]!]!.name!; rj.nodes[meshNodes[1]!]!.name = dupName;
const robotIssues = glbMeshNameIssues(writeGlb(`${DIR}/robot-dup.glb`, rj, rb)), robotClean = glbMeshNameIssues(ROBOT);
const robotOk = robotIssues.some((p) => p.id === dupName && /duplicado/.test(p.problem)) && robotClean.length === 0;
console.log(`${robotOk ? 'OK   ' : 'FALLA'} utilidad compartida (robot): nombre «${dupName}» duplicado → ${robotIssues.map((p) => p.problem).join('; ') || 'NO DETECTADO'} · GLB publicado sin problemas: ${robotClean.length === 0}`);
const passed = rows.every((r) => r['ok']) && positiveOk && robotOk;
writeFileSync(abs(OUT), JSON.stringify({ test: 'Cada caso ejecuta t4-compare.ts sobre una copia modificada de sus entradas y exige código de salida no satisfactorio y un resultado estructurado que nombre el elemento afectado; con las entradas publicadas, código 0 e identificadores únicos', cases: rows, positive: { exit: pos.exit, identityProblems: pos.json?.identity.length ?? null }, sharedUtilityRobot: { duplicatedName: dupName, reported: robotIssues, publishedIssues: robotClean }, passed }, null, 2) + '\n');
record(OUT, { format: 'json', reproducibility: 'visual', command: 'node --no-warnings tools/docs/validation/tests/t4-integrity.regression.ts', sources: [GLB.ab, GLB.facturacion, BBOXES, ROBOT, 'tools/docs/validation/t4-compare.ts', 'tools/docs/validation/glb.ts', 'tools/docs/validation/tests/t4-integrity.regression.ts'] });
console.log(passed ? 'REGRESIÓN OK' : 'REGRESIÓN FALLA');
if (!passed) process.exitCode = 1;
