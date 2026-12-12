// C8 · Regression of the polyline chaining of lib/hlr.ts (error found in phase C): when chained segments run A → B and
// back B → A (e.g. coincident top and bottom edges of a box seen from above), the former collinear simplification
// dropped the reversal point and the polyline collapsed, losing that edge AND every edge chained after it.
// Each case checks that every input segment is still covered by the output polylines; the former algorithm (copied
// below only as the reference of the defect) must lose segments in the reversal cases, the current one none.
// Usage: node --no-warnings tools/docs/validation/tests/hlr-chain.regression.ts
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { abs } from '../../lib/env.ts';
import { record } from '../../lib/manifest.ts';
import { chain, hiddenLines, type Pt } from '../../lib/hlr.ts';

/** Former chain() up to C7, verbatim except for its name (reference of the defect, not used anywhere else). */
function chainBefore(segs: Pt[][], res: number): Pt[][] {
  const q = (p: Pt) => `${Math.round(p[0] / (res * 0.25))},${Math.round(p[1] / (res * 0.25))}`;
  const ends = new Map<string, number[]>(); const used = new Uint8Array(segs.length);
  segs.forEach((s, i) => { for (const p of [s[0]!, s[s.length - 1]!]) { const k = q(p); ends.set(k, [...(ends.get(k) ?? []), i]); } });
  const out: Pt[][] = [];
  for (let i = 0; i < segs.length; i++) {
    if (used[i]) continue; used[i] = 1;
    let line = [...segs[i]!];
    for (const dir of [1, -1]) for (;;) {
      const tip = dir === 1 ? line[line.length - 1]! : line[0]!;
      const next = (ends.get(q(tip)) ?? []).find((j) => !used[j]);
      if (next === undefined) break;
      used[next] = 1; let s = [...segs[next]!];
      if (q(s[0]!) !== q(tip)) s = s.reverse();
      line = dir === 1 ? [...line, ...s.slice(1)] : [...s.reverse().slice(0, -1), ...line];
    }
    const simp: Pt[] = [line[0]!];
    for (let k = 1; k < line.length - 1; k++) { const a = simp[simp.length - 1]!, b = line[k]!, c = line[k + 1]!; const cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(cross) > res * res * 0.05) simp.push(b); }
    simp.push(line[line.length - 1]!);
    const len = simp.reduce((s, p, k) => (k ? s + Math.hypot(p[0] - simp[k - 1]![0], p[1] - simp[k - 1]![1]) : 0), 0);
    if (len >= res) out.push(simp);
  }
  return out;
}

const distSeg = (p: Pt, a: Pt, b: Pt) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy; const t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0; return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy)); };
/** An input segment is preserved if three points on it (1/4, 1/2, 3/4) lie on some output polyline segment. */
const covered = (seg: Pt[], out: Pt[][], tol: number) => [0.25, 0.5, 0.75].every((t) => { const p: Pt = [seg[0]![0] + (seg[1]![0] - seg[0]![0]) * t, seg[0]![1] + (seg[1]![1] - seg[0]![1]) * t]; return out.some((l) => l.some((_, i) => i > 0 && distSeg(p, l[i - 1]!, l[i]!) <= tol)); });
const A: Pt = [0, 0], B: Pt = [1, 0], C: Pt = [1, 1], D: Pt = [0, 1], E: Pt = [0, 2];
const res = 0.001, tol = 1e-6;
// reversal = the chain runs A → B → A: the former algorithm must lose segments there; the controls must not change
const synthetic: Array<{ name: string; segs: Pt[][]; reversal: boolean; simplifies?: boolean }> = [
  { name: 'A→B, B→A y después B→C, C→D', segs: [[A, B], [B, A], [B, C], [C, D]], reversal: true },
  { name: 'vuelta atrás en mitad de una cadena: E→D, D→A, A→B, B→A, A→D', segs: [[E, D], [D, A], [A, B], [B, A], [A, D]], reversal: true },
  { name: 'control: el mismo cuadrado recorrido dos veces en el mismo sentido (sin vuelta atrás)', segs: [[A, B], [B, C], [C, D], [D, A], [A, B], [B, C], [C, D], [D, A]], reversal: false },
  { name: 'control: tramo colineal hacia delante (se sigue simplificando a dos puntos)', segs: [[A, [0.5, 0]], [[0.5, 0], B]], reversal: false, simplifies: true },
];
const rows = synthetic.map((c) => {
  const before = chainBefore(c.segs, res), now = chain(c.segs, res);
  const kept = (out: Pt[][]) => c.segs.filter((s) => covered(s, out, tol)).length;
  return { case: c.name, inputSegments: c.segs.length, keptBefore: kept(before), keptNow: kept(now), pointsNow: now.reduce((n, l) => n + l.length, 0), ok: kept(now) === c.segs.length && (c.reversal ? kept(before) < c.segs.length : kept(before) === c.segs.length) && (!c.simplifies || (now.length === 1 && now[0]!.length === 2)) };
});
// a real box seen from above with the hidden-line engine: its four top edges must be drawn
const g = new THREE.BoxGeometry(14, 1.1, 36.5); g.translate(54, 0.55, 29.25);
const r = hiddenLines([{ name: 'isla', mesh: new THREE.Mesh(g) }], { id: 'top', dir: [0, -1, 0], up: [0, 0, -1] }, { res: 0.05 });
const top: Pt[][] = [[[47, -11], [61, -11]], [[61, -11], [61, -47.5]], [[61, -47.5], [47, -47.5]], [[47, -47.5], [47, -11]]];
const boxKept = top.filter((s) => covered(s, r.visible, 1e-6)).length;
rows.push({ case: 'caja 14 × 1,1 × 36,5 m vista desde arriba (isla): cuatro aristas superiores', inputSegments: 4, keptBefore: NaN, keptNow: boxKept, pointsNow: r.visible.reduce((n, l) => n + l.length, 0), ok: boxKept === 4 });
const ok = rows.every((x) => x.ok);
const OUT = 'docs/technical/validation/hlr-chain-regression.json';
writeFileSync(abs(OUT), JSON.stringify({ test: 'El encadenado de polilíneas conserva las aristas de los recorridos A→B→A y todas las siguientes; el algoritmo anterior las perdía', rows, passed: ok }, null, 2) + '\n');
record(OUT, { format: 'json', reproducibility: 'geometric', command: 'node --no-warnings tools/docs/validation/tests/hlr-chain.regression.ts', sources: ['tools/docs/lib/hlr.ts', 'tools/docs/validation/tests/hlr-chain.regression.ts'] });
for (const x of rows) console.log(`${x.case}: ${x.keptNow}/${x.inputSegments} aristas conservadas${Number.isFinite(x.keptBefore) ? ` (antes ${x.keptBefore}/${x.inputSegments})` : ''} ${x.ok ? 'OK' : 'FALLA'}`);
console.log(ok ? 'REGRESIÓN OK' : 'REGRESIÓN FALLA');
if (!ok) process.exitCode = 1;
