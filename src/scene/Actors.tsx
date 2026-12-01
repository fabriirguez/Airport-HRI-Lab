// Robot and passenger actors. Poses are read every frame from a getter (no React re-render per frame).
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { buildRobot } from './robot/buildRobot.ts';
import { ROBOT_LOOK } from '../data/mission.ts';
import type { RobotState, KioskScreen } from '../sim/mission/mission.ts';
import { KIOSK_TITLE, counterLabel } from '../apps/shared/kioskCopy.ts';

export interface PoseGetter { (): { x: number; y: number; heading: number } }
/** Plan heading (atan2 in x-east / y-south) → three.js rotation.y for a model whose local forward is +Z. */
export const headingToRotY = (h: number): number => Math.PI / 2 - h;

const STATE_COLOR: Record<RobotState, string> = { idle: '#8a939c', interact: '#2f6fdb', guide: '#2e9d57', paused: '#e0a526', arrived: '#2f6fdb' };

function screenCanvas(screen: KioskScreen, counter: string | null): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 300; c.height = 420;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 300, 420);
  g.fillStyle = '#1f2b3a'; g.font = '700 30px system-ui, Helvetica, Arial'; g.textAlign = 'center';
  const words = KIOSK_TITLE[screen].split(' '); const lines: string[] = []; let cur = '';
  for (const w of words) { if ((cur + ' ' + w).trim().length > 14) { lines.push(cur.trim()); cur = w; } else cur += ' ' + w; }
  lines.push(cur.trim());
  lines.forEach((l, i) => g.fillText(l, 150, 90 + i * 40));
  if (counter && screen !== 'choose' && screen !== 'welcome') { g.fillStyle = '#2f6fdb'; g.font = '800 44px system-ui, Helvetica, Arial'; g.fillText(counterLabel(counter), 150, 330); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function RobotActor({ pose, state, screen, counter }: { pose: PoseGetter; state: RobotState; screen: KioskScreen; counter: string | null }) {
  const parts = useMemo(() => buildRobot(ROBOT_LOOK), []);
  const ref = useRef<THREE.Group>(null);
  useEffect(() => { (parts.statusRing.material as THREE.MeshStandardMaterial).color.set(STATE_COLOR[state]); (parts.statusRing.material as THREE.MeshStandardMaterial).emissive.set(STATE_COLOR[state]); }, [state, parts]);
  useEffect(() => {
    const t = screenCanvas(screen, counter); const m = parts.screen.material as THREE.MeshBasicMaterial;
    m.map?.dispose(); m.map = t; m.needsUpdate = true;
  }, [screen, counter, parts]);
  useFrame(() => { const p = pose(); if (ref.current) { ref.current.position.set(p.x, 0, p.y); ref.current.rotation.y = headingToRotY(p.heading); } });
  return <group ref={ref} name="robot"><primitive object={parts.group} /></group>;
}

export function PassengerAvatar({ pose }: { pose: PoseGetter }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => { const p = pose(); if (ref.current) { ref.current.position.set(p.x, 0, p.y); ref.current.rotation.y = headingToRotY(p.heading); } });
  return (
    <group ref={ref} name="passenger">
      <mesh position={[0, 0.85, 0]}><capsuleGeometry args={[0.22, 1.1, 6, 12]} /><meshStandardMaterial color="#e0663a" /></mesh>
      <mesh position={[0, 1.62, 0]}><sphereGeometry args={[0.13, 16, 12]} /><meshStandardMaterial color="#f0c8a0" /></mesh>
      <mesh position={[0, 1.62, 0.15]}><boxGeometry args={[0.08, 0.04, 0.08]} /><meshStandardMaterial color="#222" /></mesh>
    </group>
  );
}
