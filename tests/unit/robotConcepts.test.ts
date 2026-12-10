// Robot design concepts (D-024): envelope, legibility of the three moments, and cost against M-7.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildConceptA, A_DIMENSIONS } from '../../src/scene/robot/concepts/conceptA.ts';
import { buildConceptB, B_DIMENSIONS } from '../../src/scene/robot/concepts/conceptB.ts';
import { conceptCost, CONCEPT_STATES, named } from '../../src/scene/robot/concepts/common.ts';

const NAV_FOOTPRINT_RADIUS = 0.275; // robot footprint radius used by navigation (D-005, DEFAULT_NAV_PARAMS)
const emissive = (m: THREE.Mesh) => (m.material as THREE.MeshStandardMaterial).emissive.getHexString();

describe.each([
  ['A', buildConceptA, ['helpButton', 'helpRing', 'frontScreen', 'beacon', 'rearDisplay', 'arrivalHalo'], 'beacon', 'arrivalHalo'],
  ['B', buildConceptB, ['helpGrip', 'frontScreen', 'band', 'flag', 'rearDisplay', 'arrivalArc'], 'band', 'arrivalArc'],
] as const)('concept %s', (_id, build, parts, idLight, arrivalMark) => {
  it('every vertex of the body lies inside the circular navigation footprint and the robot stands on the floor', () => {
    const r = build(); r.setState('guiding'); r.group.updateMatrixWorld(true);
    let maxRadial = 0, minY = Infinity; const v = new THREE.Vector3();
    r.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || ['arrivalHalo', 'arrivalArc'].includes(m.name)) return; // floor light marks, not bodywork
      const pos = m.geometry.attributes['position']!;
      for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); maxRadial = Math.max(maxRadial, Math.hypot(v.x, v.z)); minY = Math.min(minY, v.y); }
    });
    expect(maxRadial).toBeLessThanOrEqual(NAV_FOOTPRINT_RADIUS + 1e-3);
    expect(Math.abs(minY)).toBeLessThan(1e-6);
  });
  it('has the parts for the three moments: ask for help (front), identify during the route (back/top), arrival', () => {
    const r = build(); for (const p of parts) expect(named(r.group, p)).toBeTruthy();
  });
  it('changes the identification light and shows the arrival mark only on arrival', () => {
    const r = build(); const looks: Record<string, string> = {};
    for (const s of CONCEPT_STATES) {
      r.setState(s, 'A'); looks[s] = emissive(named(r.group, idLight));
      expect(named(r.group, arrivalMark).visible).toBe(s === 'arrived');
    }
    expect(looks['arrived']).not.toBe(looks['guiding']);
    expect(looks['idle']).not.toBe(looks['guiding']);
  });
  it('front screen faces forward (+Z) and rear display faces backward (−Z)', () => {
    const r = build(); r.group.updateMatrixWorld(true);
    const dir = (name: string) => { const n = new THREE.Vector3(0, 0, 1); named(r.group, name).getWorldDirection(n); return n.z; };
    expect(dir('frontScreen')).toBeGreaterThan(0.5);
    expect(dir('rearDisplay')).toBeLessThan(-0.5);
  });
  it('reports its rendering cost (draw calls and triangles) for the M-7 budget', () => {
    const r = build(); r.setState('guiding');
    const c = conceptCost(r.group);
    expect(c.drawCalls).toBeLessThanOrEqual(20);
    expect(c.triangles).toBeLessThan(20_000);
  });
});

describe('identification height (design assumptions)', () => {
  it('A: beacon around 1.8 m; B: pennant top around 1.95 m — above the 1.60 m eye height used in the simulator', () => {
    expect(A_DIMENSIONS.beacon).toBeGreaterThan(1.6);
    expect(B_DIMENSIONS.pennantTop).toBeGreaterThan(1.6);
  });
});

describe('C09 printed label (block 9, review of PR #19)', () => {
  it('robot B reads «Pide ayuda hablando» under the grip while the request is oral, «Pedir ayuda» otherwise', () => {
    const r = buildConceptB();
    expect(r.group.userData['helpLabelText']).toBe('Pedir ayuda');
    r.setState('idle', 'A', [], { oral: true });
    expect(r.group.userData['helpLabelText']).toBe('Pide ayuda hablando');
    r.setState('idle', 'A', [], {});
    expect(r.group.userData['helpLabelText']).toBe('Pedir ayuda');
  });
});
