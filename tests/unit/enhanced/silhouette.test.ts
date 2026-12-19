// Enhanced G.6 · H-6 (Master Plan v1.0 §7.4): the silhouette of the Enhanced Compañero against the v1.0 robot — the geometry
// of ROB-001/VAL-ROB-001 (buildConceptB, unchanged since 7976663) — in the front, side and top views, edge by edge, with the
// proposed tolerance of ±5 mm. The edges are exact: every triangle is cut by planes every 2 mm (no vertex sampling). The
// arrival arc is excluded (a floor marking, PC-G5-1); the mast collar is the documented OBS-1 fix (PC-G5-2) and is reported.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildConceptB, B_DIMENSIONS as D } from '../../../src/scene/robot/concepts/conceptB.ts';
import { applyCompanionDetail } from '../../../src/scene/enhanced/companion.ts';

type Axis = 0 | 1 | 2;
/** For planes `cut` = c (every `step` m in [lo, hi]), the min/max of coordinate `along` over every triangle the plane cuts. */
function profile(root: THREE.Object3D, cut: Axis, along: Axis, lo: number, hi: number, step = 0.002): Map<number, [number, number]> {
  root.updateMatrixWorld(true);
  const out = new Map<number, [number, number]>(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  root.traverseVisible((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh || o.name === 'arrivalArc') return;
    const pos = m.geometry.getAttribute('position'), idx = m.geometry.index, n = idx ? idx.count : pos.count;
    for (let t = 0; t < n; t += 3) {
      const v = [0, 1, 2].map((k) => { const i = idx ? idx.getX(t + k) : t + k; return [a, b, c][k]!.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).toArray() as number[]; });
      const cs = v.map((p) => p[cut]!), k0 = Math.ceil((Math.max(lo, Math.min(...cs)) - lo) / step - 1e-9), k1 = Math.floor((Math.min(hi, Math.max(...cs)) - lo) / step + 1e-9);
      for (let k = k0; k <= k1; k++) {
        const y = lo + k * step, hits: number[] = [];
        for (const [p, q] of [[v[0]!, v[1]!], [v[1]!, v[2]!], [v[2]!, v[0]!]]) {
          const dp = p[cut]! - y, dq = q[cut]! - y;
          if (dp === 0) hits.push(p[along]!);
          if (dp * dq < 0) hits.push(p[along]! + (q[along]! - p[along]!) * (dp / (dp - dq)));
        }
        if (!hits.length) continue;
        const key = Math.round(y * 1000), cur = out.get(key) ?? [Infinity, -Infinity];
        out.set(key, [Math.min(cur[0], ...hits), Math.max(cur[1], ...hits)]);
      }
    }
  });
  return out;
}
function compare(ref: Map<number, [number, number]>, enh: Map<number, [number, number]>) {
  let worst = 0, at = 0; const missing: number[] = [];
  for (const [k, [r0, r1]] of ref) { const e = enh.get(k); if (!e) { missing.push(k); continue; } const d = Math.max(Math.abs(e[0] - r0), Math.abs(e[1] - r1)); if (d > worst) { worst = d; at = k; } }
  const added = [...enh.keys()].filter((k) => !ref.has(k));
  return { worstMm: +(worst * 1000).toFixed(2), atMm: at, missing, added };
}
const robots = () => {
  const v1 = buildConceptB(); v1.setState('guiding', 'A');
  const enh = buildConceptB(); enh.setState('guiding', 'A'); applyCompanionDetail(enh.group, new THREE.MeshStandardMaterial());
  return { v1: v1.group, enh: enh.group };
};

describe('G.6 · H-6 silhouette of the Enhanced Compañero against ROB-001 (±5 mm per edge)', () => {
  const { v1, enh } = robots();
  const COLLAR: [number, number] = [1170, 1260]; // mm: the OBS-1 collar (PC-G5-2), from where it sinks into the shell to the mast
  it('front view (x edges per height) and side view (z edges per height): within ±5 mm outside the documented collar', () => {
    for (const along of [0, 2] as const) {
      const ref = profile(v1, 1, along, 0, D.pennantTop), e = profile(enh, 1, along, 0, D.pennantTop);
      const outside = (m: Map<number, [number, number]>) => new Map([...m].filter(([k]) => k < COLLAR[0] || k > COLLAR[1]));
      const r = compare(outside(ref), outside(e));
      console.log(`${along === 0 ? 'front' : 'side'} view: worst edge deviation ${r.worstMm} mm at y ${r.atMm} mm`);
      expect(r.worstMm).toBeLessThanOrEqual(5); expect(r.missing).toEqual([]); expect(r.added).toEqual([]);
      // the collar band: every edge is the v1.0 edge or the collar's own (centre 0.12 / −0.12 m, radius ≤ 32 mm), nothing else
      const [cMin, cMax] = along === 0 ? [0.12 - 0.032, 0.12 + 0.032] : [-0.12 - 0.032, -0.12 + 0.032];
      let collarMm = 0;
      for (const [k, [e0, e1]] of e) {
        if (k < COLLAR[0] || k > COLLAR[1]) continue;
        const r = ref.get(k) ?? [Infinity, -Infinity];
        expect(e0, `y ${k}`).toBeGreaterThanOrEqual(Math.min(r[0], cMin) - 0.001); expect(e1, `y ${k}`).toBeLessThanOrEqual(Math.max(r[1], cMax) + 0.001);
        collarMm = Math.max(collarMm, (ref.has(k) ? Math.max(0, r[0] - e0) + Math.max(0, e1 - r[1]) : e1 - e0) * 1000); // v1.0 gap under the mast: the whole collar
      }
      console.log(`${along === 0 ? 'front' : 'side'} view, collar band ${COLLAR[0]}–${COLLAR[1]} mm (OBS-1, documented): largest added width ${collarMm.toFixed(1)} mm, all of it the collar`);
    }
  });
  it('top view (z edges per x): within ±5 mm', () => {
    const r = compare(profile(v1, 0, 2, -0.26, 0.26), profile(enh, 0, 2, -0.26, 0.26));
    console.log(`top view: worst edge deviation ${r.worstMm} mm at x ${r.atMm} mm`);
    expect(r.worstMm).toBeLessThanOrEqual(5); expect(r.missing).toEqual([]); expect(r.added).toEqual([]);
  });
});
