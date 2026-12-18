// Enhanced Edition G.3 · lighting and materials of the Enhanced profiles (Master Plan v1.0 §5.4–5.6). The v1.0 light rig of
// <Terminal> is KEPT (the robot's lit signal materials are calibrated against it, §14.3 rule 4); on top of it:
//  - real-time shadows of the ACTORS only (Cinematic, §5.2): robot and avatar cast with the v1.0 key light, the floor and the kit
//    receive; the robot does NOT receive (its signals keep the v1.0 appearance); the architecture never casts (§4.3);
//  - floor occlusion generated from the plan (islands, trees, kiosks, info desk): soft contact darkening of the indirect light;
//  - contact shadows under the robot and the avatar (every Enhanced profile);
//  - a richer generated environment of the hall (Balanced, Cinematic) for the reflections of glass, metal and stone;
//  - T4-OBS-3 corrected: the raised block signs show their faces (PC-G3-1, P-8) with corrected typography (PC-G6-1).
// Nothing here changes the plan, navigation, the signals' materials, the mission or the exported data.
import { useEffect, useLayoutEffect, useMemo, useState, type RefObject } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { FloorPlan } from '../../sim/world/floorplan.ts';
import type { ResolvedCheckin } from '../../sim/world/checkin.ts';
import { blockSignTextureEnhanced } from './signage.ts';

/** Shadows of the v1.0 key light (the warm directional light of <Terminal>, same direction), over the given area. */
export function EnhancedShadows({ root, mapSize, centre, half }: { root: RefObject<THREE.Group | null>; mapSize: number; centre: [number, number, number]; half: number }) {
  const gl = useThree((s) => s.gl), scene = useThree((s) => s.scene);
  useEffect(() => {
    const r = root.current; if (!r || mapSize <= 0) return;
    let key: THREE.DirectionalLight | null = null;
    r.traverse((o) => { const l = o as THREE.DirectionalLight; if (l.isDirectionalLight && !key && Math.abs(l.intensity - 1.7) < 1e-6) key = l; });
    if (!key) return;
    const light = key as THREE.DirectionalLight;
    const prev = { pos: light.position.clone(), target: light.target.position.clone(), cast: light.castShadow };
    const dir = light.position.clone().sub(light.target.position).normalize(); // keep the v1.0 direction
    light.target.position.set(...centre); scene.add(light.target);
    light.position.copy(light.target.position).addScaledVector(dir, 150);
    light.castShadow = true;
    const cam = light.shadow.camera as THREE.OrthographicCamera;
    cam.left = -half; cam.right = half; cam.top = half; cam.bottom = -half; cam.near = 1; cam.far = 320; cam.updateProjectionMatrix();
    light.shadow.mapSize.set(mapSize, mapSize); light.shadow.bias = -0.0004; light.shadow.normalBias = 0.03; light.shadow.radius = 2;
    // the shadow map is enabled by the canvas from its creation (Cinematic: <Canvas shadows="percentage">), so no material
    // compiles twice; the v1.0 floor outside the kit receives too
    const floor = r.getObjectByName('floor') as THREE.Mesh | undefined; if (floor) { floor.receiveShadow = true; (floor.material as THREE.Material).needsUpdate = true; }
    return () => {
      light.castShadow = prev.cast; light.position.copy(prev.pos); light.target.position.copy(prev.target); scene.remove(light.target);
      light.shadow.map?.dispose(); light.shadow.map = null;
      if (floor) { floor.receiveShadow = false; (floor.material as THREE.Material).needsUpdate = true; }
    };
  }, [gl, scene, root, mapSize, centre[0], centre[1], centre[2], half]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/** Floor occlusion from the plan (top-down canvas, blurred): islands, columns, kiosks and the info desk darken the indirect
 *  light around their feet. Red channel = occlusion, sampled with uv1 = (x / width, 1 − y / height). */
export function floorOcclusionTexture(plan: FloorPlan, checkin?: ResolvedCheckin): THREE.CanvasTexture {
  const W = 1024, H = Math.round((W * plan.height) / plan.width), s = W / plan.width;
  const a = document.createElement('canvas'); a.width = W; a.height = H;
  const g = a.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(0,0,0,0.6)';
  for (const e of plan.elements) {
    if (e.type === 'island' && e.shape.kind === 'rect') { const r = e.shape; g.fillRect((r.x - 0.35) * s, (r.y - 0.35) * s, (r.w + 0.7) * s, (r.h + 0.7) * s); }
    if ((e.type === 'column' || (e.type === 'poi' && e.attrs['kind'] === 'info')) && e.shape.kind === 'circle') { const c = e.shape; g.beginPath(); g.arc(c.cx * s, c.cy * s, (c.r + 0.45) * s, 0, Math.PI * 2); g.fill(); }
  }
  for (const k of checkin?.kiosks ?? []) g.fillRect((k.x - 0.5) * s, (k.y - 0.5) * s, 1.0 * s, 1.0 * s);
  const b = document.createElement('canvas'); b.width = W; b.height = H;
  const bg = b.getContext('2d')!; bg.filter = `blur(${Math.round(0.6 * s)}px)`; bg.drawImage(a, 0, 0);
  const t = new THREE.CanvasTexture(b); t.colorSpace = THREE.NoColorSpace; t.channel = 1; return t;
}

/** Soft contact shadows under the robot and the passenger avatar (radial gradient on the floor, inside the arrival arc). */
export function ContactShadows() {
  const scene = useThree((s) => s.scene);
  const tex = useMemo(() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);
  useEffect(() => {
    let raf = 0, tries = 0; const added: THREE.Mesh[] = [];
    const geo = new THREE.CircleGeometry(1, 32); geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
    const attach = () => {
      for (const [name, r] of [['ConceptB-Companero', 0.38], ['passenger', 0.34]] as const) {
        const host = scene.getObjectByName(name); if (!host || host.userData['contactShadow']) continue;
        const m = new THREE.Mesh(geo, mat); m.name = 'contact-shadow'; m.scale.setScalar(r); m.position.y = 0.004; m.renderOrder = -1;
        host.add(m); host.userData['contactShadow'] = true; added.push(m);
      }
      if (added.length < 2 && tries++ < 600) raf = requestAnimationFrame(attach);
    };
    attach();
    return () => { cancelAnimationFrame(raf); for (const m of added) { delete m.parent?.userData['contactShadow']; m.removeFromParent(); } geo.dispose(); mat.dispose(); tex.dispose(); };
  }, [scene, tex]);
  return null;
}

/** T4-OBS-3 (P-8, PC-G3-1): the textured faces of the raised block signs sit inside their frame box in v1.0 and are not seen;
 *  here they are moved 25 mm out of the box on each side. Content, size and position of the sign are those of v1.0.
 *  G.6 (PC-G6-1): the faces show the same content with corrected typography (signage.ts: no clipped range, no overlap). */
export function BlockSignFaces({ root, checkin }: { root: RefObject<THREE.Group | null>; checkin?: ResolvedCheckin }) {
  useLayoutEffect(() => {
    const moved: Array<{ o: THREE.Mesh; z: number; map: THREE.Texture | null }> = [], made: THREE.Texture[] = [];
    root.current?.traverse((o) => {
      if (!o.name.startsWith('blocksign-')) return;
      const block = checkin?.blocks.find((b) => o.name === `blocksign-${b.id}`);
      const tex = block ? blockSignTextureEnhanced(block) : null; if (tex) made.push(tex);
      for (const c of o.parent?.children ?? []) {
        const m = c as THREE.Mesh, mat = m.material as THREE.MeshBasicMaterial; if (!m.isMesh || !mat.map) continue;
        moved.push({ o: m, z: m.position.z, map: mat.map }); m.position.z = Math.abs(m.rotation.y) > 1 ? -0.025 : 0.025;
        if (tex) { mat.map = tex; mat.needsUpdate = true; }
      }
    });
    return () => { for (const { o, z, map } of moved) { o.position.z = z; const mat = o.material as THREE.MeshBasicMaterial; mat.map = map; mat.needsUpdate = true; } for (const t of made) t.dispose(); };
  }, [root, checkin]);
  return null;
}

/** Exterior beyond the facade (category F, §4.4): an abstract sky with a soft vertical gradient and a neutral ground beyond the
 *  void bands; no buildings, no aircraft, no branding. Outside the sector polygon; not walkable. */
export function Exterior() {
  const parts = useMemo(() => {
    const sky = new THREE.SphereGeometry(650, 32, 16), col = new Float32Array(sky.attributes['position']!.count * 3);
    const top = new THREE.Color('#9fc0dc'), horizon = new THREE.Color('#e8eef2');
    for (let i = 0; i < sky.attributes['position']!.count; i++) { const y = sky.attributes['position']!.getY(i) / 650; const c = horizon.clone().lerp(top, Math.max(0, Math.min(1, y * 2.2))); c.toArray(col, i * 3); }
    sky.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const ground = new THREE.PlaneGeometry(1400, 600); ground.rotateX(-Math.PI / 2); ground.translate(72, -0.03, 80 + 300);
    return { sky, ground, skyMat: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, depthWrite: false, fog: false }), groundMat: new THREE.MeshStandardMaterial({ color: '#b9b7b0', roughness: 0.95 }) };
  }, []);
  useEffect(() => () => { parts.sky.dispose(); parts.ground.dispose(); parts.skyMat.dispose(); parts.groundMat.dispose(); }, [parts]);
  return (
    <group name="exterior">
      <mesh geometry={parts.sky} material={parts.skyMat} position={[72, 0, 40]} renderOrder={-10} />
      <mesh geometry={parts.ground} material={parts.groundMat} />
    </group>
  );
}

/** T4-OBS-4 (Enhanced only): the v1.0 passenger avatar floats 0.08 m above the floor (capsule centred at 0.85 m); its parts are
 *  lowered 0.08 m so it stands on the floor. Not seen by the participant (first-person view); restored on unmount. */
export function AvatarOnFloor() {
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    let raf = 0, tries = 0, moved: THREE.Object3D[] = [];
    const apply = () => {
      const avatar = scene.getObjectByName('passenger');
      if (!avatar) { if (tries++ < 600) raf = requestAnimationFrame(apply); return; }
      moved = avatar.children.filter((c) => (c as THREE.Mesh).isMesh); for (const c of moved) c.position.y -= 0.08;
    };
    apply();
    return () => { cancelAnimationFrame(raf); for (const c of moved) c.position.y += 0.08; };
  }, [scene]);
  return null;
}
