// Procedural T4-P2 didactic section built ONLY from the floorplan JSON (D-013). Plan (x, y) → world (x, height, y).
// Heights, roof wave, colours and furniture are SIMULATION ASSUMPTIONS (D-018); recognisable T4 grammar only:
// Y-shaped pillars with a colour gradient, undulating bamboo ceiling with light strips, glazed facade, check-in islands.
import { useMemo } from 'react';
import * as THREE from 'three';
import type { FloorPlan, PlanElement } from '../sim/world/floorplan.ts';
import type { Shape } from '../sim/world/geometry.ts';
import { bambooTexture, floorTexture, signTexture } from './textures.ts';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { ResolvedCheckin } from '../sim/world/checkin.ts';
import { rangeLabel } from '../sim/world/checkin.ts';
import { CheckinFurniture } from './Checkin.tsx';

export const ROOF_BASE = 13; // m, assumption
export const ROOF_AMPLITUDE = 1.4; // m, assumption
const roofY = (x: number) => ROOF_BASE + ROOF_AMPLITUDE * Math.cos((2 * Math.PI * (x - 6)) / 18);

const rect = (s: Shape) => { if (s.kind !== 'rect') throw new Error('rect expected'); return s; };
const circ = (s: Shape) => { if (s.kind !== 'circle') throw new Error('circle expected'); return s; };

function Sign({ lines, big, position, rotationY = 0, width = 3.2, height = 0.8, accent }: { lines: string[]; big?: string; position: [number, number, number]; rotationY?: number; width?: number; height?: number; accent?: string }) {
  const tex = useMemo(() => signTexture(lines, { big, accent, width: 1024, height: Math.round((1024 * height) / width) }), [lines.join('|'), big, accent, width, height]);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh userData={{ atlas: true }}><planeGeometry args={[width, height]} /><meshBasicMaterial map={tex} side={THREE.FrontSide} toneMapped={false} /></mesh>
      <mesh rotation={[0, Math.PI, 0]} userData={{ atlas: true }}><planeGeometry args={[width, height]} /><meshBasicMaterial map={tex} side={THREE.FrontSide} toneMapped={false} /></mesh>
    </group>
  );
}

function Floor({ plan }: { plan: FloorPlan }) {
  const tex = useMemo(() => { const t = floorTexture(); t.repeat.set(plan.width / 3, plan.height / 3); return t; }, [plan]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[plan.width / 2, 0, plan.height / 2]} name="floor">
      <planeGeometry args={[plan.width, plan.height]} /><meshStandardMaterial map={tex} roughness={0.5} metalness={0.02} />
    </mesh>
  );
}

/** Roof light strips: over the void bands (T4 'canyons', T-13) when the plan has them; otherwise two default strips. */
function lightStrips(plan: FloorPlan): number[] {
  const bands = plan.elements.filter((e) => e.id.startsWith('BAND') && e.shape.kind === 'rect').map((e) => e.shape as { y: number; h: number });
  if (bands.length === 0) return [8, 47];
  return [1.5, bands[0]!.y + bands[0]!.h / 2];
}

function Roof({ plan, visible }: { plan: FloorPlan; visible: boolean }) {
  const geom = useMemo(() => {
    const g = new THREE.PlaneGeometry(plan.width, plan.height, Math.round(plan.width), 2);
    g.rotateX(Math.PI / 2); g.translate(plan.width / 2, 0, plan.height / 2);
    const pos = g.attributes['position']!;
    for (let i = 0; i < pos.count; i++) pos.setY(i, roofY(pos.getX(i)));
    g.computeVertexNormals(); return g;
  }, [plan]);
  const tex = useMemo(() => { const t = bambooTexture(); t.repeat.set(plan.width / 3, plan.height / 3); return t; }, [plan]);
  // rooflights along each wave crest (T4: 'punctuated by rooflights', >550 in T4) and steel ribs following the wave;
  // counts, sizes and spacing are assumptions (D-029)
  const skylights = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    for (let x = 6; x < plan.width; x += 18) for (let z = 4; z < plan.height - 1; z += 6) { const g = new THREE.CircleGeometry(1.25, 24); g.rotateX(Math.PI / 2); g.translate(x, roofY(x) - 0.08, z); parts.push(g); }
    return mergeGeometries(parts)!;
  }, [plan]);
  const ribs = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    for (let z = 4.5; z < plan.height; z += 9) {
      const pts: THREE.Vector3[] = []; for (let x = 0; x <= plan.width; x += 1) pts.push(new THREE.Vector3(x, roofY(x) - 0.3, z));
      parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.round(plan.width), 0.09, 8, false));
    }
    return mergeGeometries(parts)!;
  }, [plan]);
  if (!visible) return null;
  return (
    <group name="roof">
      <mesh geometry={geom}><meshStandardMaterial map={tex} side={THREE.DoubleSide} roughness={0.85} /></mesh>
      <mesh geometry={skylights}><meshBasicMaterial color="#f7fbff" toneMapped={false} /></mesh>
      <mesh geometry={ribs}><meshStandardMaterial color="#737b84" roughness={0.5} metalness={0.5} /></mesh>
      {lightStrips(plan).map((z) => (
        <mesh key={z} position={[plan.width / 2, ROOF_BASE - ROOF_AMPLITUDE - 0.05, z]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[plan.width, 2.2]} /><meshBasicMaterial color="#fbf6e6" side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

const COLUMN_FROM = new THREE.Color('#f2c14e'), COLUMN_TO = new THREE.Color('#e5683c');
function Column({ el, plan }: { el: PlanElement; plan: FloorPlan }) {
  const c = circ(el.shape);
  const color = useMemo(() => COLUMN_FROM.clone().lerp(COLUMN_TO, c.cx / plan.width), [c.cx, plan.width]);
  const trunkTop = 7;
  // 'tree': trunk and FOUR inclined branches (RSHP), two along the hall (x) and two across it (plan y). Assumed geometry.
  const arms = useMemo(() => [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([sx, sz]) => {
    const top = new THREE.Vector3(sx! * 3.6, roofY(c.cx + sx! * 3.6) - ROOF_AMPLITUDE * 0.15 - 0.2, sz! * 3.6);
    const bottom = new THREE.Vector3(0, trunkTop, 0);
    const mid = bottom.clone().add(top).multiplyScalar(0.5), len = top.distanceTo(bottom);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(bottom).normalize());
    return { mid, len, q };
  }), [c.cx]);
  return (
    <group position={[c.cx, 0, c.cy]} name={el.id}>
      <mesh position={[0, 0.6, 0]}><cylinderGeometry args={[c.r * 0.75, c.r, 1.2, 20]} /><meshStandardMaterial color="#b9b4aa" roughness={0.9} /></mesh>
      <mesh position={[0, 1.2 + (trunkTop - 1.2) / 2, 0]}><cylinderGeometry args={[0.3, 0.38, trunkTop - 1.2, 16]} /><meshStandardMaterial color={color} roughness={0.45} metalness={0.35} /></mesh>
      <mesh position={[0, trunkTop, 0]}><sphereGeometry args={[0.36, 16, 12]} /><meshStandardMaterial color={color} roughness={0.45} metalness={0.35} /></mesh>
      {arms.map((a, i) => (
        <mesh key={i} position={a.mid} quaternion={a.q}><cylinderGeometry args={[0.16, 0.24, a.len, 12]} /><meshStandardMaterial color={color} roughness={0.5} metalness={0.3} /></mesh>
      ))}
    </group>
  );
}

function Island({ el, index, range }: { el: PlanElement; index: number; range?: { islandRef: string; first: number; last: number } }) {
  const s = rect(el.shape);
  const cx = s.x + s.w / 2, cz = s.y + s.h / 2;
  const lines = range ? [`Isla ${range.islandRef}`, `Mostradores ${rangeLabel(range.first, range.last)}`] : [`Isla ${index}`, 'Facturación'];
  const signW = range ? 4.8 : 3.4, signH = range ? 1.4 : 1.0, signY = range ? 4.4 : 3.6;
  return (
    <group name={el.id}>
      <mesh position={[cx, 0.55, cz]}><boxGeometry args={[s.w, 1.1, s.h]} /><meshStandardMaterial color="#f3f4f5" roughness={0.35} metalness={0.05} /></mesh>
      <mesh position={[cx, 1.11, cz]}><boxGeometry args={[s.w + 0.05, 0.04, s.h + 0.05]} /><meshStandardMaterial color="#3f4852" roughness={0.3} metalness={0.4} /></mesh>
      <mesh position={[cx, 1.4, cz]}><boxGeometry args={[0.5, 2.8, s.h - 1]} /><meshStandardMaterial color="#d7dbe0" roughness={0.45} /></mesh>
      <Sign lines={lines} position={[cx, signY, s.y + s.h + 0.05]} width={signW} height={signH} />
      <Sign lines={lines} position={[cx, signY, s.y - 0.05]} width={signW} height={signH} />
    </group>
  );
}

function Counter({ el }: { el: PlanElement }) {
  const s = rect(el.shape);
  const face = el.attrs['face'] ?? 'west';
  const letter = el.id.replace('CK-', '');
  const normal = face === 'west' ? -1 : 1;
  const x = face === 'west' ? s.x : s.x + s.w, cz = s.y + s.h / 2;
  return (
    <group name={el.id}>
      <mesh position={[x + normal * 0.03, 0.55, cz]}><boxGeometry args={[0.06, 1.0, s.h]} /><meshStandardMaterial color="#2f6fdb" roughness={0.4} /></mesh>
      <mesh position={[x + normal * 0.4, 1.3, cz]}><cylinderGeometry args={[0.04, 0.04, 2.6, 8]} /><meshStandardMaterial color="#5e6872" /></mesh>
      <Sign lines={[`Mostrador ${letter}`, 'Counter ' + letter]} big={letter} position={[x + normal * 0.4, 2.75, cz]} rotationY={Math.PI / 2} width={2.6} height={0.85} />
    </group>
  );
}

function WaitZoneMark({ cx, cy, r, label }: { cx: number; cy: number; r: number; label: string }) {
  // label: the block range when a configured block queues here, else the counter letter
  const tex = useMemo(() => signTexture([label], { bg: '#e8eef6', fg: '#1f2b3a', width: 1024, height: 256 }), [label]);
  return (
    <group position={[cx, 0.01, cy]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[r - 0.1, r, 48]} /><meshBasicMaterial color="#2f6fdb" /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, -Math.PI / 2]} position={[0, 0.002, 0]} userData={{ atlas: true }}><planeGeometry args={[1.8, 0.45]} /><meshBasicMaterial map={tex} /></mesh>
    </group>
  );
}

function Blocked({ el }: { el: PlanElement }) {
  const s = rect(el.shape);
  const cx = s.x + s.w / 2, cz = s.y + s.h / 2;
  if (el.id.startsWith('BAND')) {
    // void band (crossed boxes in T-12): dark recess edged by a low glass balustrade; the gaps are the access bridges
    const rail = (x: number, z: number, w: number, d: number, k: string) => <mesh key={k} position={[x, 0.55, z]}><boxGeometry args={[w, 1.1, d]} /><meshStandardMaterial color="#cfe3ef" transparent opacity={0.35} /></mesh>;
    return (
      <group name={el.id}>
        <mesh position={[cx, 0.015, cz]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[s.w, s.h]} /><meshStandardMaterial color="#3b434c" roughness={0.9} /></mesh>
        {rail(s.x, cz, 0.05, s.h, 'w')}{rail(s.x + s.w, cz, 0.05, s.h, 'e')}{rail(cx, s.y + s.h, s.w, 0.05, 's')}
      </group>
    );
  }
  if (el.id.includes('QUEUE')) {
    const posts = Math.max(2, Math.round(s.w / 1.5) + 1);
    return (
      <group name={el.id}>
        {Array.from({ length: posts }, (_, i) => <mesh key={i} position={[s.x + (i * s.w) / (posts - 1), 0.5, cz]}><cylinderGeometry args={[0.03, 0.03, 1, 8]} /><meshStandardMaterial color="#9aa1aa" metalness={0.6} roughness={0.3} /></mesh>)}
        <mesh position={[cx, 0.92, cz]}><boxGeometry args={[s.w, 0.05, 0.02]} /><meshStandardMaterial color="#2f4b7a" /></mesh>
      </group>
    );
  }
  if (el.id.includes('SEAT')) {
    const rows = Math.floor(s.h / 1.6);
    return (
      <group name={el.id}>
        {Array.from({ length: rows }, (_, i) => (
          <group key={i} position={[cx, 0, s.y + 0.8 + i * 1.6]}>
            <mesh position={[0, 0.42, 0]}><boxGeometry args={[s.w - 0.4, 0.08, 0.5]} /><meshStandardMaterial color="#3a4a5c" /></mesh>
            <mesh position={[0, 0.7, -0.22]}><boxGeometry args={[s.w - 0.4, 0.5, 0.06]} /><meshStandardMaterial color="#3a4a5c" /></mesh>
          </group>
        ))}
      </group>
    );
  }
  return (
    <group name={el.id}>
      {Array.from({ length: Math.max(1, Math.floor(s.w / 0.7)) }, (_, i) => (
        <mesh key={i} position={[s.x + 0.35 + i * 0.7, 0.5, cz]}><boxGeometry args={[0.5, 1.0, s.h - 0.4]} /><meshStandardMaterial color="#a9b1ba" metalness={0.5} roughness={0.4} /></mesh>
      ))}
    </group>
  );
}

function Glass({ el, height }: { el: PlanElement; height: number }) {
  const s = rect(el.shape);
  if (el.id.startsWith('G-DOOR')) {
    return <mesh name={el.id} position={[s.x + s.w / 2, 1.3, s.y + s.h / 2]}><boxGeometry args={[s.w, 2.6, 0.1]} /><meshStandardMaterial color="#9ec9e2" transparent opacity={0.25} /></mesh>;
  }
  const z = s.y + s.h / 2;
  const mullions = Math.max(1, Math.round(s.w / 3));
  return (
    <group name={el.id}>
      <mesh position={[s.x + s.w / 2, height / 2, z]}><boxGeometry args={[s.w, height, 0.05]} /><meshStandardMaterial color="#bfe0f2" transparent opacity={0.28} roughness={0.05} metalness={0.1} /></mesh>
      {Array.from({ length: mullions + 1 }, (_, i) => <mesh key={i} position={[s.x + (i * s.w) / mullions, height / 2, z]}><boxGeometry args={[0.08, height, 0.12]} /><meshStandardMaterial color="#6d7882" /></mesh>)}
    </group>
  );
}

function Wall({ el, plan }: { el: PlanElement; plan: FloorPlan }) {
  const s = rect(el.shape);
  if (el.id === 'W-SECURITY') {
    return (
      <group name={el.id}>
        <mesh position={[s.x + s.w / 2, 0.005, s.y + s.h / 2]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[s.w, s.h]} /><meshStandardMaterial color="#7d8790" /></mesh>
        <mesh position={[s.x + s.w / 2, 1.25, s.y + s.h]}><boxGeometry args={[s.w, 2.5, 0.06]} /><meshStandardMaterial color="#c4d6e2" transparent opacity={0.45} /></mesh>
        <Sign lines={['Control de seguridad', 'Security control']} position={[plan.width / 2, 4.2, s.y + s.h + 0.1]} width={6} height={1.2} />
      </group>
    );
  }
  // section boundary (cut of a larger hall): shown as a translucent neutral partition
  return <mesh name={el.id} position={[s.x + s.w / 2, 2, s.y + s.h / 2]}><boxGeometry args={[s.w, 4, s.h]} /><meshStandardMaterial color="#b0b6bd" transparent opacity={0.35} /></mesh>;
}

function Poi({ el }: { el: PlanElement }) {
  const c = circ(el.shape);
  if (el.attrs['kind'] === 'security') {
    // central reference at the back (D-021): a large hanging sign; the control itself lies beyond the section
    return <Sign lines={['Control de seguridad', 'Security control']} position={[Math.min(c.cx, 138), 6.2, c.cy + 1]} width={8} height={1.5} />;
  }
  if (el.attrs['kind'] !== 'info') return null;
  return (
    <group name={el.id} position={[c.cx, 0, c.cy]}>
      <mesh position={[0, 0.55, 0]}><cylinderGeometry args={[c.r, c.r, 1.1, 24]} /><meshStandardMaterial color="#f5f7f9" /></mesh>
      <mesh position={[0, 1.6, 0]}><cylinderGeometry args={[0.04, 0.04, 2.2, 8]} /><meshStandardMaterial color="#5e6872" /></mesh>
      <Sign lines={['Información', 'Information']} big="i" accent="#4caf50" position={[0, 2.7, 0]} width={2.4} height={0.75} />
    </group>
  );
}

function SelfServiceKiosks({ spots }: { spots: Array<{ x: number; y: number }> }) {
  const bodies = useMemo(() => mergeGeometries(spots.map((s) => { const g = new THREE.BoxGeometry(0.55, 1.35, 0.55); g.translate(s.x, 0.675, s.y); return g; }))!, [spots]);
  const screens = useMemo(() => mergeGeometries(spots.map((s) => { const g = new THREE.BoxGeometry(0.06, 0.34, 0.46); g.rotateZ(-0.35); g.translate(s.x + 0.3, 1.25, s.y); return g; }))!, [spots]);
  return (
    <group name="kiosks">
      <mesh geometry={bodies}><meshStandardMaterial color="#c9ced4" roughness={0.55} metalness={0.15} /></mesh>
      <mesh geometry={screens}><meshStandardMaterial color="#9fd9e3" emissive="#5fb8c6" emissiveIntensity={0.6} roughness={0.3} /></mesh>
    </group>
  );
}

export function Terminal({ plan, showRoof = true, showZones = true, checkin }: { plan: FloorPlan; showRoof?: boolean; showZones?: boolean; checkin?: ResolvedCheckin }) {
  let islandIndex = 0;
  const zoneLabel = (w: FloorPlan['waitZones'][number]) => { const b = checkin?.blocks.find((x) => x.queueZone.id === w.id); return b ? `Mostradores ${rangeLabel(b.range.first, b.range.last)}` : `Mostrador ${w.counterId.replace('CK-', '')}`; };
  return (
    <group name="terminal">
      {/* block 10 visual pass: less flat ambient, a stronger warm key from the roof side and a cool fill from the glazed facade
          (south, plan y+). Intensities are estimates (D-029); no shadow maps, to keep the draw-call budget (M-7). */}
      <hemisphereLight args={['#fff3dc', '#8d8a84', 1.15]} />
      <directionalLight position={[60, 40, 90]} intensity={1.7} color="#fff6e6" />
      <directionalLight position={[plan.width / 2, 18, plan.height + 60]} intensity={0.75} color="#d9e6ff" />
      <directionalLight position={[-40, 30, -60]} intensity={0.35} color="#ffffff" />
      <ambientLight intensity={0.12} />
      {checkin && checkin.kiosks.length > 0 && <SelfServiceKiosks spots={checkin.kiosks} />}
      <Floor plan={plan} />
      <Roof plan={plan} visible={showRoof} />
      {plan.elements.map((el) => {
        switch (el.type) {
          case 'column': return <Column key={el.id} el={el} plan={plan} />;
          case 'island': islandIndex++; return <Island key={el.id} el={el} index={islandIndex} range={checkin?.islandRanges.find((r) => r.islandId === el.id)} />;
          case 'counter': return checkin ? null : <Counter key={el.id} el={el} />; // with a check-in configuration the block signage replaces the counter marker
          case 'blocked': return <Blocked key={el.id} el={el} />;
          case 'glass': return <Glass key={el.id} el={el} height={roofY(rect(el.shape).x) - 1} />;
          case 'wall': return <Wall key={el.id} el={el} plan={plan} />;
          case 'poi': return <Poi key={el.id} el={el} />;
          default: return null;
        }
      })}
      {showZones && plan.waitZones.map((w) => { const c = circ(w.shape); return <WaitZoneMark key={w.id} cx={c.cx} cy={c.cy} r={c.r} label={zoneLabel(w)} />; })}
      {checkin ? <CheckinFurniture checkin={checkin} /> : <Sign lines={['Facturación · Check-in', 'Mostradores A · B · C']} position={[plan.start.position.x, 5.6, plan.start.position.y - 10]} width={5} height={1.1} />}
    </group>
  );
}
