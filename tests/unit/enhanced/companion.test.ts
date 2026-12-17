// Enhanced G.5 · Compañero industrial finish (Master Plan v1.0 §7.3 invariants): the detail stays inside the v1.0 envelope and
// footprint, no signal part moves or changes material, one extra mesh, and the arrival arc is turned to the front (OBS-2).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildConceptB, B_DIMENSIONS as D } from '../../../src/scene/robot/concepts/conceptB.ts';
import { applyCompanionDetail, companionDetailGeometry } from '../../../src/scene/enhanced/companion.ts';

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
