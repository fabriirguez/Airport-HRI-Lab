// Enhanced G.5 · Compañero industrial finish (Master Plan v1.0 §7.3 invariants): the detail stays inside the v1.0 envelope and
// footprint, no signal part moves or changes material, one extra mesh, and the arrival arc is turned to the front (OBS-2).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildConceptB, B_DIMENSIONS as D } from '../../../src/scene/robot/concepts/conceptB.ts';
import { applyCompanionDetail, companionDetailGeometry, bandGeometry, sectionRadius, BANDS, BODY } from '../../../src/scene/enhanced/companion.ts';

const SIGNALS = ['band', 'helpGrip', 'helpLabel', 'frontScreen', 'rearDisplay', 'flagBack', 'flagFront', 'arrivalArc', 'bezel', 'pole', 'body', 'plinth'];
const worldBox = (o: THREE.Object3D) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o); };
/** envelope of the robot without the arrival arc (§7.3: 480 × 450 × 1950 mm without the arc) */
const envelope = (g: THREE.Object3D) => { g.updateMatrixWorld(true); const b = new THREE.Box3(); g.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.name !== 'arrivalArc') b.union(new THREE.Box3().setFromObject(o, true)); }); return b; };

describe('G.5 · Compañero industrial finish', () => {
  it('every detail vertex lies inside the 0.275 m footprint and below the 1.95 m pennant top', () => {
    const g = companionDetailGeometry(), p = g.getAttribute('position');
    let maxR = 0, maxY = 0, minY = Infinity;
    for (let i = 0; i < p.count; i++) { maxR = Math.max(maxR, Math.hypot(p.getX(i), p.getZ(i))); maxY = Math.max(maxY, p.getY(i)); minY = Math.min(minY, p.getY(i)); }
    expect(maxR).toBeLessThanOrEqual(0.275); expect(maxY).toBeLessThanOrEqual(D.pennantTop); expect(minY).toBeGreaterThanOrEqual(0);
    expect(p.count / 3).toBeLessThan(5000); // triangles: the robot stays far below the Balanced limit (< 60 k)
  });
  it('G.6: seams and bumper stand 1.5–3 mm proud of the v1.0 surface at every height (no floating band, no coplanar faces)', () => {
    for (const [name, b] of Object.entries(BANDS)) {
      const p = bandGeometry(b).getAttribute('position'), s = b.surface, a = s.w / 2 - s.r, c = s.d / 2 - s.r;
      let min = Infinity, max = -Infinity;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const q = Math.hypot(Math.max(Math.abs(x) - a, 0), Math.max(Math.abs(z) - c, 0)) + Math.min(Math.max(Math.abs(x) - a, Math.abs(z) - c), 0);
        const d = q - sectionRadius(s, y); // signed distance to the ideal v1.0 section at that height
        if (d > 0) { min = Math.min(min, d); max = Math.max(max, d); }
      }
      expect(min, name).toBeGreaterThanOrEqual(b.proud - 0.0003); expect(max, name).toBeLessThanOrEqual(b.proud + 0.0001);
      expect(min, name).toBeGreaterThanOrEqual(0.0015); expect(max, name).toBeLessThanOrEqual(0.003);
    }
    // both seams on the straight part of the shell (seen side-on, never at a grazing angle), clear of the signals:
    // light band 0.655–0.705, help label 0.78–0.825, rear grille ≤ 0.34
    for (const s of [BANDS.seamLow, BANDS.seamHigh]) { expect(s.y).toBeGreaterThan(BODY.centreY - BODY.h / 2 + BODY.r); expect(s.y + s.h).toBeLessThan(BODY.centreY + BODY.h / 2 - BODY.r); }
    expect(BANDS.seamLow.y).toBeGreaterThan(0.34); expect(BANDS.seamLow.y + BANDS.seamLow.h).toBeLessThan(D.band - 0.025);
    expect(BANDS.seamHigh.y).toBeGreaterThan(D.band + 0.025); expect(BANDS.seamHigh.y + BANDS.seamHigh.h).toBeLessThan(D.helpGrip - 0.058 - 0.0225);
  });
  it('G.6: the collar rim sinks into the rounded shell top all round (no gap under it)', () => {
    const g = companionDetailGeometry(), p = g.getAttribute('position');
    const top = (x: number, z: number) => { const q = Math.hypot(Math.max(Math.abs(x) - (BODY.w / 2 - BODY.r), 0), Math.max(Math.abs(z) - (BODY.d / 2 - BODY.r), 0)); return BODY.centreY + BODY.h / 2 - BODY.r + Math.sqrt(Math.max(0, BODY.r ** 2 - q * q)); };
    let rim = 0;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (Math.hypot(x - 0.12, z + 0.12) < 0.0335 && Math.abs(y - 1.17) < 1e-4) { rim++; expect(y).toBeLessThan(top(x, z) - 0.01); } }
    expect(rim).toBeGreaterThan(20);
  });
  it('no signal part moves or changes material; one extra mesh; the envelope (without the arc) is unchanged', () => {
    const robot = buildConceptB(); robot.setState('guiding', 'A');
    const g = robot.group, named = (n: string) => g.getObjectByName(n)!;
    const before = Object.fromEntries(SIGNALS.map((n) => [n, { pos: named(n).getWorldPosition(new THREE.Vector3()).toArray(), mat: (named(n) as THREE.Mesh).material }]));
    const arcBefore = worldBox(named('arrivalArc')).getCenter(new THREE.Vector3());
    const meshesBefore = (() => { let k = 0; g.traverse((o) => { if ((o as THREE.Mesh).isMesh) k++; }); return k; })();
    const envBefore = envelope(g);
    const det = applyCompanionDetail(g, new THREE.MeshStandardMaterial());
    for (const n of SIGNALS) {
      expect(named(n).getWorldPosition(new THREE.Vector3()).toArray(), n).toEqual(before[n]!.pos);
      expect((named(n) as THREE.Mesh).material, n).toBe(before[n]!.mat);
    }
    let meshesAfter = 0; g.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshesAfter++; });
    expect(meshesAfter).toBe(meshesBefore + 1);
    const envAfter = envelope(g);
    for (const k of ['x', 'y', 'z'] as const) { expect(envAfter.min[k]).toBeGreaterThanOrEqual(envBefore.min[k] - 0.0031); expect(envAfter.max[k]).toBeLessThanOrEqual(envBefore.max[k] + 0.0031); }
    // OBS-2: the arc's centre moves from behind (z < 0) to the front (z > 0), same distance and height
    const arcAfter = worldBox(named('arrivalArc')).getCenter(new THREE.Vector3());
    expect(arcBefore.z).toBeLessThan(0); expect(arcAfter.z).toBeGreaterThan(0);
    expect(arcAfter.z).toBeCloseTo(-arcBefore.z, 6); expect(arcAfter.y).toBeCloseTo(arcBefore.y, 6);
    det.restore();
    expect(worldBox(named('arrivalArc')).getCenter(new THREE.Vector3()).z).toBeCloseTo(arcBefore.z, 6);
  });
});
