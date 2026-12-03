// Procedural T4-P2 didactic section built ONLY from the floorplan JSON (D-013). Plan (x, y) → world (x, height, y).
// Heights, roof wave, colours and furniture are SIMULATION ASSUMPTIONS (D-018); recognisable T4 grammar only:
// Y-shaped pillars with a colour gradient, undulating bamboo ceiling with light strips, glazed facade, check-in islands.
import { useMemo } from 'react';
import * as THREE from 'three';
import type { FloorPlan, PlanElement } from '../sim/world/floorplan.ts';
import type { Shape } from '../sim/world/geometry.ts';
import { bambooTexture, floorTexture, signTexture } from './textures.ts';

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
  const tex = useMemo(() => { const t = floorTexture(); t.repeat.set(plan.width / 1.5, plan.height / 1.5); return t; }, [plan]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[plan.width / 2, 0, plan.height / 2]} name="floor">
      <planeGeometry args={[plan.width, plan.height]} /><meshStandardMaterial map={tex} roughness={0.35} metalness={0.05} />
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
  const tex = useMemo(() => { const t = bambooTexture(); t.repeat.set(plan.width / 4, plan.height / 4); return t; }, [plan]);
  if (!visible) return null;
  return (
    <group name="roof">
      <mesh geometry={geom}><meshStandardMaterial map={tex} side={THREE.DoubleSide} roughness={0.8} /></mesh>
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
  const arms = useMemo(() => [-1, 1].map((side) => {
    const top = new THREE.Vector3(side * 3.6, roofY(c.cx + side * 3.6) - ROOF_AMPLITUDE * 0.15 - 0.2, 0);
    const bottom = new THREE.Vector3(0, trunkTop, 0);
    const mid = bottom.clone().add(top).multiplyScalar(0.5), len = top.distanceTo(bottom);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(bottom).normalize());
    return { mid, len, q };
  }), [c.cx]);
  return (
    <group position={[c.cx, 0, c.cy]} name={el.id}>
      <mesh position={[0, 0.6, 0]}><cylinderGeometry args={[c.r * 0.75, c.r, 1.2, 20]} /><meshStandardMaterial color="#b9b4aa" roughness={0.9} /></mesh>
      <mesh position={[0, 1.2 + (trunkTop - 1.2) / 2, 0]}><cylinderGeometry args={[0.28, 0.34, trunkTop - 1.2, 16]} /><meshStandardMaterial color={color} roughness={0.5} metalness={0.3} /></mesh>
      {arms.map((a, i) => (
        <mesh key={i} position={a.mid} quaternion={a.q}><cylinderGeometry args={[0.16, 0.24, a.len, 12]} /><meshStandardMaterial color={color} roughness={0.5} metalness={0.3} /></mesh>
      ))}
    </group>
  );
}

function Island({ el, index }: { el: PlanElement; index: number }) {
  const s = rect(el.shape);
  const cx = s.x + s.w / 2, cz = s.y + s.h / 2;
  return (
    <group name={el.id}>
      <mesh position={[cx, 0.55, cz]}><boxGeometry args={[s.w, 1.1, s.h]} /><meshStandardMaterial color="#eef0f2" roughness={0.5} /></mesh>
      <mesh position={[cx, 1.11, cz]}><boxGeometry args={[s.w + 0.05, 0.04, s.h + 0.05]} /><meshStandardMaterial color="#5e6872" roughness={0.4} /></mesh>
      <mesh position={[cx, 1.4, cz]}><boxGeometry args={[0.5, 2.8, s.h - 1]} /><meshStandardMaterial color="#c9ced4" roughness={0.6} /></mesh>
      <Sign lines={[`Isla ${index}`, 'Facturación']} position={[cx, 3.6, s.y + s.h + 0.05]} width={3.4} height={1.0} />
      <Sign lines={[`Isla ${index}`, 'Facturación']} position={[cx, 3.6, s.y - 0.05]} width={3.4} height={1.0} />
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

export function Terminal({ plan, showRoof = true, showZones = true }: { plan: FloorPlan; showRoof?: boolean; showZones?: boolean }) {
  let islandIndex = 0;
  return (
    <group name="terminal">
      <hemisphereLight args={['#fffaf0', '#b9b2a6', 1.6]} />
      <directionalLight position={[60, 40, 90]} intensity={1.4} />
      <ambientLight intensity={0.25} />
      <Floor plan={plan} />
      <Roof plan={plan} visible={showRoof} />
      {plan.elements.map((el) => {
        switch (el.type) {
          case 'column': return <Column key={el.id} el={el} plan={plan} />;
          case 'island': islandIndex++; return <Island key={el.id} el={el} index={islandIndex} />;
          case 'counter': return <Counter key={el.id} el={el} />;
          case 'blocked': return <Blocked key={el.id} el={el} />;
          case 'glass': return <Glass key={el.id} el={el} height={roofY(rect(el.shape).x) - 1} />;
          case 'wall': return <Wall key={el.id} el={el} plan={plan} />;
          case 'poi': return <Poi key={el.id} el={el} />;
          default: return null;
        }
      })}
      {showZones && plan.waitZones.map((w) => { const c = circ(w.shape); return <WaitZoneMark key={w.id} cx={c.cx} cy={c.cy} r={c.r} label={`Mostrador ${w.counterId.replace('CK-', '')}`} />; })}
      <Sign lines={['Facturación · Check-in', 'Mostradores A · B · C']} position={[plan.start.position.x, 5.6, plan.start.position.y - 10]} width={5} height={1.1} />
    </group>
  );
}
