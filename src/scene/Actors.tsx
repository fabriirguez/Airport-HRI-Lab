// Robot and passenger actors. Poses are read every frame from a getter (no React re-render per frame).
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { buildConceptB } from './robot/concepts/conceptB.ts';
import { lookKey, type RobotLook } from '../apps/shared/robotLook.ts';

export interface PoseGetter { (): { x: number; y: number; heading: number } }
/** Plan heading (atan2 in x-east / y-south) → three.js rotation.y for a model whose local forward is +Z. */
export const headingToRotY = (h: number): number => Math.PI / 2 - h;

/** The Airport HRI Lab robot: own design B «Compañero» (D-024), driven by the mission through robotLookFor (D-025). */
export function RobotActor({ pose, look }: { pose: PoseGetter; look: RobotLook }) {
  const robot = useMemo(() => buildConceptB(), []);
  const ref = useRef<THREE.Group>(null);
  const key = lookKey(look);
  useEffect(() => { robot.setState(look.state, look.destination, look.choices, { confirming: look.confirming, confirmingPlace: look.confirmingPlace, place: look.place, chooseTitle: look.chooseTitle, confirmTitle: look.confirmTitle, route: look.route, recovered: look.recovered, oral: look.oral }); }, [robot, key]); // eslint-disable-line react-hooks/exhaustive-deps
  useFrame(() => { const p = pose(); if (ref.current) { ref.current.position.set(p.x, 0, p.y); ref.current.rotation.y = headingToRotY(p.heading); } });
  return <group ref={ref} name="robot"><primitive object={robot.group} /></group>;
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
