// Check-in furniture and signage built ONLY from the check-in configuration resolved against the floorplan (D-028):
// desk fronts and number strips on every island face, elevated block signs over the aisle, queue barriers at the
// block entrances and the departures board at the AC-2 mouth. Dimensions are SIMULATION ASSUMPTIONS (estimates).
// Number strips and the board keep their own full-resolution textures (userData.noBatch), the rest may be batched.
import { useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { ResolvedCheckin, Desk, Block } from '../sim/world/checkin.ts';
import { numberStripTexture, blockSignTexture, boardTexture, BOARD_ASPECT, STRIP_CELL, STRIP_H } from './checkinTextures.ts';

export const DESK = { height: 1.05, depth: 0.14, gap: 0.2, stripBottom: 2.1, stripHeight: 0.6, gantry: 2.0 }; // m, assumptions
const STRIP_H_M = DESK.stripHeight;

/** One island face: merged desk fronts (1 mesh), gantry (1 mesh) and the number strip (1 mesh, full-resolution texture). */
function DeskFace({ desks, checkin }: { desks: Desk[]; checkin: ResolvedCheckin }) {
  const pitch = checkin.config.numbering.pitch;
  const face = desks[0]!, faceX = face.position.x, normal = face.normal;
  // as seen from the aisle, left→right: west face = north→south (y ascending), east face = south→north
  const ordered = useMemo(() => [...desks].sort((a, b) => (normal === -1 ? a.position.y - b.position.y : b.position.y - a.position.y)), [desks, normal]);
  const yMin = Math.min(...desks.map((d) => d.position.y)) - pitch / 2, yMax = Math.max(...desks.map((d) => d.position.y)) + pitch / 2;
  const len = yMax - yMin, yC = (yMin + yMax) / 2;
  const fronts = useMemo(() => {
    const parts = desks.map((d) => { const g = new THREE.BoxGeometry(DESK.depth, DESK.height, pitch - DESK.gap); g.translate(faceX + normal * DESK.depth / 2, DESK.height / 2, d.position.y); return g; });
    return mergeGeometries(parts)!;
  }, [desks, faceX, normal, pitch]);
  const tops = useMemo(() => {
    const parts = desks.map((d) => { const g = new THREE.BoxGeometry(DESK.depth + 0.06, 0.05, pitch - DESK.gap + 0.04); g.translate(faceX + normal * DESK.depth / 2, DESK.height + 0.025, d.position.y); return g; });
    return mergeGeometries(parts)!;
  }, [desks, faceX, normal, pitch]);
  const strip = useMemo(() => numberStripTexture(ordered, (id) => (id ? checkin.blockById(id)?.airline : undefined)), [ordered, checkin]);
  const stripW = (STRIP_CELL * ordered.length) / STRIP_CELL * pitch; // one cell per desk → exactly the face run
  const rotY = normal === -1 ? -Math.PI / 2 : Math.PI / 2; // plane normal towards the aisle
  const posts = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    for (let y = yMin; y <= yMax + 0.01; y += Math.max(1, Math.round(3.6 / pitch)) * pitch) { const g = new THREE.BoxGeometry(0.08, DESK.gantry, 0.08); g.translate(faceX + normal * 0.3, DESK.gantry / 2, Math.min(y, yMax)); parts.push(g); }
    const beam = new THREE.BoxGeometry(0.1, 0.1, len); beam.translate(faceX + normal * 0.3, DESK.gantry + 0.05, yC); parts.push(beam);
    return mergeGeometries(parts)!;
  }, [yMin, yMax, len, yC, faceX, normal, pitch]);
  return (
    <group name={`desks-${face.islandId}-${face.face}`}>
      <mesh geometry={fronts}><meshStandardMaterial color="#f3f4f6" roughness={0.5} /></mesh>
      <mesh geometry={tops}><meshStandardMaterial color="#3a4149" roughness={0.4} metalness={0.2} /></mesh>
      <mesh geometry={posts}><meshStandardMaterial color="#5e6872" roughness={0.5} metalness={0.4} /></mesh>
      <mesh position={[faceX + normal * 0.31, DESK.stripBottom + STRIP_H_M / 2, yC]} rotation={[0, rotY, 0]} userData={{ noBatch: true }} name={`strip-${face.islandId}-${face.face}`}>
        <planeGeometry args={[stripW, STRIP_H_M * (STRIP_H / STRIP_H) ]} /><meshBasicMaterial map={strip} toneMapped={false} side={THREE.FrontSide} />
      </mesh>
    </group>
  );
}

/** Elevated sign over the aisle in front of the block (two faces, readable walking along the aisle) and queue barriers. */
function BlockSignage({ block }: { block: Block }) {
  const tex = useMemo(() => blockSignTexture(block), [block]);
  const yC = (block.yMin + block.yMax) / 2, normal = block.face === 'west' ? -1 : 1;
  const x = block.faceX + normal * 2.4, w = 4.2, h = (w * 680) / 2048, cy = 3.6 + h / 2;
  const barriers = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    for (const row of block.barriers) {
      const n = 3, xs = Array.from({ length: n }, (_, i) => row.x0 + ((row.x1 - row.x0) * i) / (n - 1));
      for (const px of xs) { const p = new THREE.CylinderGeometry(0.03, 0.03, 0.95, 10); p.translate(px, 0.475, row.y); parts.push(p); const b = new THREE.CylinderGeometry(0.17, 0.17, 0.02, 16); b.translate(px, 0.01, row.y); parts.push(b); }
      const belt = new THREE.BoxGeometry(row.x1 - row.x0, 0.05, 0.02); belt.translate((row.x0 + row.x1) / 2, 0.9, row.y); parts.push(belt);
    }
    return mergeGeometries(parts)!;
  }, [block]);
  return (
    <group name={`block-${block.id}`}>
      <group position={[x, cy, yC]}>
        <mesh userData={{ noBatch: true }} name={`blocksign-${block.id}`}><planeGeometry args={[w, h]} /><meshBasicMaterial map={tex} toneMapped={false} side={THREE.FrontSide} /></mesh>
        <mesh rotation={[0, Math.PI, 0]} userData={{ noBatch: true }}><planeGeometry args={[w, h]} /><meshBasicMaterial map={tex} toneMapped={false} side={THREE.FrontSide} /></mesh>
        <mesh position={[0, 0, 0]}><boxGeometry args={[w + 0.08, h + 0.08, 0.04]} /><meshStandardMaterial color="#10203a" roughness={0.6} /></mesh>
        {[-w / 2 + 0.3, w / 2 - 0.3].map((dx) => <mesh key={dx} position={[dx, h / 2 + 4.2, 0]}><cylinderGeometry args={[0.02, 0.02, 8.4, 8]} /><meshStandardMaterial color="#5e6872" /></mesh>)}
      </group>
      <mesh geometry={barriers}><meshStandardMaterial color="#9aa1aa" metalness={0.6} roughness={0.3} /></mesh>
    </group>
  );
}

/** Departures / check-in board at the AC-2 mouth, facing the entering passenger (plan +y = south). */
function Board({ checkin }: { checkin: ResolvedCheckin }) {
  const tex = useMemo(() => { const t = boardTexture(checkin.rows); (window as unknown as { __hriBoardLayout?: unknown }).__hriBoardLayout = t.userData['layout']; return t; }, [checkin]);
  const b = checkin.config.board, w = b.width, h = w / BOARD_ASPECT(checkin.rows.length);
  return (
    <group name="board" position={[b.position.x, b.height + h / 2, b.position.y]}>
      <mesh userData={{ noBatch: true }} name="board-face"><planeGeometry args={[w, h]} /><meshBasicMaterial map={tex} toneMapped={false} side={THREE.FrontSide} /></mesh>
      <mesh position={[0, 0, -0.03]}><boxGeometry args={[w + 0.1, h + 0.1, 0.05]} /><meshStandardMaterial color="#10203a" roughness={0.6} /></mesh>
      {[-w / 2 + 0.4, w / 2 - 0.4].map((dx) => <mesh key={dx} position={[dx, h / 2 + 3.6, 0]}><cylinderGeometry args={[0.025, 0.025, 7.2, 8]} /><meshStandardMaterial color="#5e6872" /></mesh>)}
    </group>
  );
}

export function CheckinFurniture({ checkin }: { checkin: ResolvedCheckin }) {
  const faces = useMemo(() => {
    const m = new Map<string, Desk[]>();
    for (const d of checkin.desks) { const k = `${d.islandId}|${d.face}`; m.set(k, [...(m.get(k) ?? []), d]); }
    return [...m.values()];
  }, [checkin]);
  return (
    <group name="checkin">
      {faces.map((desks) => <DeskFace key={`${desks[0]!.islandId}-${desks[0]!.face}`} desks={desks} checkin={checkin} />)}
      {checkin.blocks.map((b) => <BlockSignage key={b.id} block={b} />)}
      <Board checkin={checkin} />
    </group>
  );
}
