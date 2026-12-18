// Enhanced Edition G.2 · the architectural pilot section (Master Plan v1.0 §13), shared by the development view
// (?view=enhanced-pilot) and the in-context integration (?enhanced=pilot in the passenger and researcher windows).
// The v1.0 <Terminal> stays the source of everything that is not replaced; the replaced objects are hidden BEFORE the
// static batch is built (so they are not merged), the v1.0 roof and floor are clipped inside the section, and the kit
// modules are placed by the plan resolver from the plan JSON and the check-in configuration. Nothing here changes the
// plan, the grid, navigation, collisions, the mission, the signals or the exported data.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PLAN } from '../../data/mission.ts';
import type { ResolvedCheckin } from '../../sim/world/checkin.ts';
import { Terminal, ROOF_BASE, ROOF_AMPLITUDE } from '../Terminal.tsx';
import { StaticBatch } from '../StaticBatch.tsx';
import { B_PALETTE } from '../robot/concepts/conceptB.ts';
import { applyCompanionDetail } from './companion.ts';
import { publishSceneGraphics } from './graphicsSession.ts';
import { AssetRegistry, loadAssetManifest, type LoadedManifest, type LoadedModule } from './assets.ts';
import { placementsFor, type Placement, type PlacementSpec } from './placement.ts';
import { PILOT_SECTION, PILOT_MODULES, CHECKIN_MODULES, ROOF_MODULES, SECTOR, TERMINAL, modulesFor, replacedFor, roofRemainder, type PilotScope } from './pilotSection.ts';
import { EnhancedShadows, floorOcclusionTexture, ContactShadows, BlockSignFaces, Exterior, AvatarOnFloor } from './lighting.tsx';

/** G.3 lighting tier: 'g2' keeps the G.2 look (development parameter); the profiles add shadows, occlusion, the captured
 *  environment, physical glass and the block-sign faces. */
export type LightingTier = 'g2' | 'performance' | 'balanced' | 'cinematic';
export interface KitLook { tier: LightingTier; shadows: boolean; floorAo: THREE.Texture | null }

const roofY = (x: number) => ROOF_BASE + ROOF_AMPLITUDE * Math.cos((2 * Math.PI * (x - 6)) / 18); // Terminal.tsx roofY
// the v1.0 colour gradient of the trees along x (Terminal.tsx Column), applied per instance
const COLUMN_FROM = new THREE.Color('#f2c14e'), COLUMN_TO = new THREE.Color('#e5683c');
export const pilotCounters = { batchesCreated: 0, batchesDisposed: 0, materialsCreated: 0, materialsDisposed: 0 };

/** Own image-based light of a daylit hall, generated in code from emissive panels (no file, no network: R15, §5.4). It is
 *  given to the KIT materials and the K6 robot finish only: the v1.0 materials of <Terminal> keep the v1.0 lighting. */
export function useHallEnvironment(rich = false): THREE.Texture | null {
  const gl = useThree((s) => s.gl);
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    const scene = new THREE.Scene(), owned: Array<THREE.BufferGeometry | THREE.Material> = [];
    const panel = (w: number, h: number, color: string, k: number, pos: [number, number, number], rot: [number, number, number]) => {
      const g = new THREE.PlaneGeometry(w, h), m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(g, m); mesh.position.set(...pos); mesh.rotation.set(...rot); scene.add(mesh); owned.push(g, m);
    };
    // eye at the origin, 1.6 m above the floor; south (+z) = the glazed facade
    panel(80, 80, '#c9c8c4', 0.55, [0, -1.6, 0], [-Math.PI / 2, 0, 0]);   // light stone floor, lit
    panel(80, 80, '#bfa27a', 0.42, [0, 10.8, 0], [Math.PI / 2, 0, 0]);    // bamboo ceiling, warm bounce
    panel(80, 13, '#e4edf6', 2.4, [0, 5, 30], [0, Math.PI, 0]);          // daylight through the facade
    panel(80, 13, '#a9adb1', 0.35, [0, 5, -30], [0, 0, 0]);              // far hall, north
    panel(60, 13, '#b4b1aa', 0.4, [-30, 5, 0], [0, Math.PI / 2, 0]);
    panel(60, 13, '#b4b1aa', 0.4, [30, 5, 0], [0, -Math.PI / 2, 0]);
    for (const x of [-18, 0, 18]) for (const z of [-18, -6, 6, 18]) panel(2.5, 2.5, '#f7fbff', 5, [x, 10.7, z], [Math.PI / 2, 0, 0]); // skylights
    if (rich) {
      // G.3 (Balanced, Cinematic): a richer hall in code — darker wave troughs across the ceiling, more skylights along the
      // crests, the facade's mullions against the daylight, the islands as low masses. Generated, never captured from the
      // scene (a capture compiles a second shader variant of every material and keeps it: GN-1 programs budget)
      for (let x = -36; x <= 36; x += 9) panel(3, 80, '#8a6a45', 0.35, [x, 10.75, 0], [Math.PI / 2, 0, 0]);
      for (const x of [-27, -9, 9, 27]) for (let z = -30; z <= 30; z += 6) panel(1.8, 1.8, '#f7fbff', 6, [x, 10.65, z], [Math.PI / 2, 0, 0]);
      for (let x = -36; x <= 36; x += 3) panel(x % 9 === 0 ? 0.25 : 0.12, 13, '#5d666f', 0.4, [x, 5, 29.9], [0, Math.PI, 0]);
      for (const x of [-24, 0, 24]) panel(14, 1.2, '#d9d6cf', 0.5, [x, -0.4, -8], [0, 0, 0]);
    }
    const pmrem = new THREE.PMREMGenerator(gl), rt = pmrem.fromScene(scene, 0.03);
    pmrem.dispose(); for (const o of owned) o.dispose(); // the panels and the generator are not needed once the map exists
    setTex(rt.texture);
    return () => { setTex(null); rt.dispose(); };
  }, [gl]);
  return tex;
}

/** Loads (and verifies by SHA-256) every module of the pilot while mounted; releases them on unmount. */
export function usePilotKit(registry: AssetRegistry, enabled = true, modules: readonly string[] = PILOT_MODULES): { manifest: LoadedManifest | null; loaded: Record<string, LoadedModule> | null; error: string | null } {
  const gl = useThree((s) => s.gl);
  const [manifest, setManifest] = useState<LoadedManifest | null>(null);
  const [loaded, setLoaded] = useState<Record<string, LoadedModule> | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { registry.useRenderer(gl); }, [registry, gl]);
  useEffect(() => { let alive = true; loadAssetManifest().then((m) => alive && setManifest(m), (e: Error) => alive && setError(e.message)); return () => { alive = false; }; }, []);
  useEffect(() => {
    if (!manifest || !enabled) return;
    let alive = true; const handles: Array<{ release(): void }> = [];
    Promise.all(modules.map((id) => registry.acquire(manifest.manifest, id))).then((hs) => {
      handles.push(...hs);
      if (!alive) { for (const h of hs) h.release(); return; }
      setLoaded(Object.fromEntries(hs.map((h) => [h.loaded.module.id, h.loaded])));
    }, (e: Error) => { if (alive) setError(e.message); });
    // the kit leaves the scene in this commit; its GPU resources are released right after
    return () => { alive = false; setLoaded(null); queueMicrotask(() => { for (const h of handles) h.release(); }); };
  }, [manifest, enabled, registry, modules]);
  return { manifest, loaded, error };
}

/** The kit of the section drawn as STATIC BATCHES, one draw call per material key, like <StaticBatch> does for v1.0 (M-7):
 *  every placement of every module is baked into world space; untextured materials that share (roughness, metallic, side,
 *  transparency) are merged with their colour in the vertices (the per-instance tree tint too); textured, emissive and
 *  transparent materials are merged per material. The batch geometries and materials belong to this view; the registry
 *  still owns and disposes the loaded modules and their textures. */
/** Environment strength per kit material; the floor gets less (calibrated: the robot must not lose contrast against it). */
const ENV_INTENSITY: Record<string, number> = { M_floor_stone: 0.35 };
interface KitBatch { key: string; material: THREE.Material; geos: THREE.BufferGeometry[]; vertexColors: boolean }
function bakeGeometry(src: THREE.BufferGeometry, m: THREE.Matrix4, keepUv: boolean, color: THREE.Color | null, lutU?: number, worldUv1 = false): THREE.BufferGeometry {
  // float attributes (the GLB is quantised), in world space; uv/tangent only where the material needs them
  const g = new THREE.BufferGeometry(), pos = src.getAttribute('position'), n = pos.count;
  const copy = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, size: number) => { const out = new Float32Array(n * size); for (let i = 0; i < n; i++) for (let c = 0; c < size; c++) out[i * size + c] = a.getComponent(i, c); return new THREE.BufferAttribute(out, size); };
  g.setAttribute('position', copy(pos, 3));
  const nor = src.getAttribute('normal'); if (nor) g.setAttribute('normal', copy(nor, 3)); else g.computeVertexNormals();
  if (keepUv) { const uv = src.getAttribute('uv'); if (uv) g.setAttribute('uv', copy(uv, 2)); const tg = src.getAttribute('tangent'); if (tg) g.setAttribute('tangent', copy(tg, 4)); }
  if (color) { const c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = color.r; c[i * 3 + 1] = color.g; c[i * 3 + 2] = color.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  if (lutU !== undefined) { const uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { uv[i * 2] = lutU; uv[i * 2 + 1] = 0.5; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
  if (src.index) g.setIndex(Array.from({ length: src.index.count }, (_, i) => src.index!.getX(i)));
  g.applyMatrix4(m);
  if (worldUv1) { const p = g.getAttribute('position'), uv1 = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv1[i * 2] = p.getX(i) / PLAN.width; uv1[i * 2 + 1] = 1 - p.getZ(i) / PLAN.height; } g.setAttribute('uv1', new THREE.BufferAttribute(uv1, 2)); }
  return g;
}
function KitBatches({ parts, envMap, look }: { parts: Array<{ loaded: LoadedModule; placements: Placement[]; tint?: (p: Placement) => THREE.Color }>; envMap: THREE.Texture | null; look: KitLook }) {
  const built = useMemo(() => {
    const batches = new Map<string, KitBatch>();
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    // every opaque untextured material goes to ONE batch: colour in the vertices, roughness and metallic read per vertex from
    // a small palette texture (G = roughness, B = metallic, as three reads roughnessMap and metalnessMap) addressed by a uv
    const palette: Array<[number, number]> = [];
    for (const { loaded } of parts) loaded.scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if ((o as THREE.Mesh).isMesh && m && !m.map && !m.transparent && m.emissive.getHex() === 0 && !palette.some(([r, mt]) => r === m.roughness && mt === m.metalness)) palette.push([m.roughness, m.metalness]); });
    const lutData = new Uint8Array(Math.max(1, palette.length) * 4);
    palette.forEach(([r, mt], i) => { lutData.set([255, Math.round(r * 255), Math.round(mt * 255), 255], i * 4); });
    const lut = new THREE.DataTexture(lutData, Math.max(1, palette.length), 1, THREE.RGBAFormat);
    lut.magFilter = lut.minFilter = THREE.NearestFilter; lut.generateMipmaps = false; lut.colorSpace = THREE.NoColorSpace; lut.needsUpdate = true;
    const lutU = (r: number, mt: number) => (palette.findIndex(([a, b]) => a === r && b === mt) + 0.5) / palette.length;
    for (const { loaded, placements, tint } of parts) {
      loaded.scene.updateMatrixWorld(true);
      const overhead = ROOF_MODULES.includes(loaded.module.id); // the roof never casts shadows (it would shade the whole hall)
      loaded.scene.traverse((o) => {
        const mesh = o as THREE.Mesh; if (!mesh.isMesh) return;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        const special = Boolean(mat.map) || mat.transparent || mat.emissive.getHex() !== 0;
        const key = special ? `mat:${mat.name}` : overhead ? 'kit-opaque-overhead' : 'kit-opaque';
        let b = batches.get(key);
        if (!b) {
          // opaque solids of the kit are closed or face their viewer: front faces only
          const material = special ? mat.clone() : new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, roughnessMap: lut, metalnessMap: lut, side: THREE.FrontSide, vertexColors: true });
          if (special) material.side = mat.transparent ? THREE.DoubleSide : THREE.FrontSide; // fewer shader variants
          if (mat.name === 'M_floor_stone') { material.polygonOffset = true; material.polygonOffsetFactor = -2; material.polygonOffsetUnits = -2; }
          material.name = special ? mat.name : key; pilotCounters.materialsCreated++;
          if (special && mat.transparent && (look.tier === 'balanced' || look.tier === 'cinematic')) {
            // G.3 glass: physical, reflecting the hall (environment) with a slight blue-green tint; still one draw call
            const glass = new THREE.MeshPhysicalMaterial({ name: mat.name, color: '#d4e6ec', transparent: true, opacity: 0.2, roughness: 0.03, metalness: 0, ior: 1.5, specularIntensity: 1, side: THREE.DoubleSide, depthWrite: false });
            material.dispose(); b = { key, material: glass, geos: [], vertexColors: false }; batches.set(key, b);
          }
          if (mat.name === 'M_floor_stone' && look.floorAo) { const f = b?.material ?? material; (f as THREE.MeshStandardMaterial).aoMap = look.floorAo; (f as THREE.MeshStandardMaterial).aoMapIntensity = 0.75; }
          if (!batches.has(key)) { b = { key, material, geos: [], vertexColors: !special }; batches.set(key, b); }
        }
        for (const p of placements) {
          q.setFromAxisAngle(up, p.rotationY);
          m4.compose(new THREE.Vector3(...p.position), q, new THREE.Vector3(...p.scale)).multiply(mesh.matrixWorld);
          const col = special ? null : (tint && mat.name === 'M_tree_paint' ? tint(p) : mat.color);
          b!.geos.push(bakeGeometry(mesh.geometry, m4, special, col, special ? undefined : lutU(mat.roughness, mat.metalness), mat.name === 'M_floor_stone' && Boolean(look.floorAo)));
        }
      });
    }
    const group = new THREE.Group(); group.name = 'kit-batches';
    const meshes: THREE.Mesh[] = [];
    for (const b of batches.values()) {
      const geo = mergeGeometries(b.geos); for (const g of b.geos) g.dispose();
      if (!geo) throw new Error(`could not merge kit batch ${b.key}`);
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, b.material); mesh.name = b.key; group.add(mesh); meshes.push(mesh); pilotCounters.batchesCreated++;
      // only the actors cast (Cinematic, §5.2): the kit receives their shadows, never casts (no long architectural shadows, §4.3)
      if (look.shadows) mesh.receiveShadow = b.key === 'kit-opaque' || b.material.name === 'M_floor_stone';
    }
    return { group, meshes, lut };
  }, [parts, look]);
  useEffect(() => {
    for (const m of built.meshes) { const s = m.material as THREE.MeshStandardMaterial; s.envMap = envMap; s.envMapIntensity = ENV_INTENSITY[s.name] ?? 0.75; s.needsUpdate = true; }
  }, [built, envMap]);
  useEffect(() => () => {
    for (const m of built.meshes) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); pilotCounters.batchesDisposed++; pilotCounters.materialsDisposed++; }
    built.lut.dispose();
  }, [built]);
  return <primitive object={built.group} dispose={null} />;
}

/** Every kit module of the section at its plan placements (check-in furniture only with a check-in configuration). */
export function PilotKit({ loaded, checkin, showRoof, envMap, scope = 'section', look = G2_LOOK }: { loaded: Record<string, LoadedModule>; checkin?: ResolvedCheckin; showRoof: boolean; envMap: THREE.Texture | null; scope?: PilotScope; look?: KitLook }) {
  const tint = useMemo(() => (p: Placement) => COLUMN_FROM.clone().lerp(COLUMN_TO, p.position[0] / PLAN.width), []);
  const parts = useMemo(() => {
    const out: Array<{ loaded: LoadedModule; placements: Placement[]; tint?: (p: Placement) => THREE.Color }> = [];
    for (const [id, l] of Object.entries(loaded)) {
      if (!showRoof && ROOF_MODULES.includes(id)) continue;
      if (!checkin && CHECKIN_MODULES.includes(id)) continue;
      const spec = l.module.placement as PlacementSpec;
      out.push({ loaded: l, placements: scope === 'section' ? sectionPlacements(spec, checkin) : scope === 'terminal' ? terminalPlacements(id, spec, checkin) : sectorPlacements(id, l, spec, checkin), tint: id.startsWith('ytree_upper') ? tint : undefined });
    }
    return out;
  }, [loaded, checkin, showRoof, tint, scope]);
  return <group name="enhanced-section"><KitBatches parts={parts} envMap={envMap} look={look} /></group>;
}

const G2_LOOK: KitLook = { tier: 'g2', shadows: false, floorAo: null };

function sectionPlacements(spec: PlacementSpec, checkin?: ResolvedCheckin): Placement[] {
  const all = placementsFor(PLAN, spec, { range: PILOT_SECTION.x, checkin });
  return spec.planType === 'column' ? all.filter((p) => p.elementId === 'PY-2') : all;
}
/** G.4 · the whole terminal with the proper modules (pilotSection.ts TERMINAL). */
function terminalPlacements(id: string, spec: PlacementSpec, checkin?: ResolvedCheckin): Placement[] {
  if (TERMINAL.columnsByModule[id]) return TERMINAL.columnsByModule[id]!.flatMap((e) => placementsFor(PLAN, { ...spec, element: e }));
  switch (spec.planType) {
    case 'roof_bay': return placementsFor(PLAN, spec, { range: [0, PLAN.width] });
    case 'column': return placementsFor(PLAN, { ...spec, element: undefined });
    case 'island': return TERMINAL.islands.flatMap((e) => placementsFor(PLAN, { ...spec, element: e }));
    case 'desk': case 'desk_face': return TERMINAL.islands.flatMap((e) => placementsFor(PLAN, { ...spec, element: e }, { checkin }));
    default: return placementsFor(PLAN, spec); // facades (their own element), the terminal floor (x0 = 0)
  }
}
/** The sector cost proxy (pilotSection.ts SECTOR): every element of each module's type. */
function sectorPlacements(id: string, l: LoadedModule, spec: PlacementSpec, checkin?: ResolvedCheckin): Placement[] {
  const per = (ids: string[], f: (e: string) => Placement[]) => ids.flatMap(f);
  switch (spec.planType) {
    case 'roof_bay': return placementsFor(PLAN, spec, { range: [0, PLAN.width] });
    case 'column': return placementsFor(PLAN, spec);
    case 'island': return per(SECTOR.islands, (e) => placementsFor(PLAN, { ...spec, element: e }));
    case 'desk': case 'desk_face': return per(SECTOR.islands, (e) => placementsFor(PLAN, { ...spec, element: e }, { checkin }));
    case 'glass': {
      const len = l.module.nominalSize[0];
      return per(Object.keys(SECTOR.facades).filter((e) => SECTOR.facades[e] === id), (e) => placementsFor(PLAN, { ...spec, element: e }).map((p) => {
        const w = (PLAN.elements.find((x) => x.id === e)!.shape as { w: number }).w;
        return { ...p, scale: [w / len, 1, 1] as [number, number, number] };
      }));
    }
    case 'section': return SECTOR.floorTiles.map((x0) => ({ elementId: `FLOOR@${x0}`, position: [x0, 0, 0] as [number, number, number], rotationY: 0, scale: [1, 1, 1] as [number, number, number] }));
    default: return [];
  }
}

/** Hides the v1.0 objects the kit replaces and clips the v1.0 roof plane and floor inside the section. A LAYOUT effect: inside
 *  <StaticBatch> it runs before the batch is built, so the hidden meshes are not merged. Restored on unmount. */
export function PilotOverrides({ root, checkin, showRoof, scope = 'section' }: { root: RefObject<THREE.Group | null>; checkin: boolean; showRoof: boolean; scope?: PilotScope }) {
  const gl = useThree((s) => s.gl);
  useLayoutEffect(() => {
    const r = root.current; if (!r) return;
    const hidden: THREE.Object3D[] = [], clipped: THREE.Material[] = [];
    const hide = (o: THREE.Object3D | undefined) => { if (o && o.visible) { o.visible = false; hidden.push(o); } };
    const rep = replacedFor(scope);
    for (const id of rep.groups) hide(r.getObjectByName(id));
    if (checkin) {
      for (const i of rep.islands) r.getObjectByName(i)?.children.forEach((c) => { if ((c as THREE.Mesh).isMesh) hide(c); });
      for (const f of rep.deskFaces) r.getObjectByName(f)?.children.forEach((c) => { if ((c as THREE.Mesh).isMesh && !c.name.startsWith('strip-')) hide(c); });
    }
    const [x0, x1] = PILOT_SECTION.x;
    const clip = (o: THREE.Object3D | undefined, planes: THREE.Plane[]) => {
      const m = (o as THREE.Mesh | undefined)?.material as THREE.Material | undefined; if (!m) return;
      m.clippingPlanes = planes; m.clipIntersection = true; m.needsUpdate = true; clipped.push(m);
    };
    const inX = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), x0), new THREE.Plane(new THREE.Vector3(1, 0, 0), -x1)];
    // the v1.0 floor is not clipped: the kit floor lies on it and wins the depth test (polygon offset in KitBatches)
    const roof = r.getObjectByName('roof');
    if (showRoof && roof) for (const c of roof.children) { const m = (c as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m?.map && scope === 'section') clip(c, inX); else hide(c); }
    const prev = gl.localClippingEnabled; gl.localClippingEnabled = true;
    return () => { gl.localClippingEnabled = prev; for (const m of clipped) { m.clippingPlanes = null; m.clipIntersection = false; m.needsUpdate = true; } for (const o of hidden) o.visible = true; };
  }, [gl, root, checkin, showRoof, scope]);
  return null;
}

/** The v1.0 roof's skylights, ribs and light strips OUTSIDE the section, built exactly as Terminal.tsx Roof builds them (the
 *  v1.0 ones are hidden because, once batched, they could not be cut). Same materials, so they batch like v1.0. */
export function LegacyRoofRemainder() {
  const parts = useMemo(() => {
    const rr = roofRemainder(PLAN);
    const sky = mergeGeometries(rr.skylights.map(([x, z]) => { const g = new THREE.CircleGeometry(1.25, 24); g.rotateX(Math.PI / 2); g.translate(x, roofY(x) - 0.08, z); return g; }))!;
    const ribs = mergeGeometries(rr.ribZ.flatMap((z) => rr.spans.map(([a, b]) => {
      const pts: THREE.Vector3[] = []; for (let x = a; x <= b + 1e-9; x += 1) pts.push(new THREE.Vector3(x, roofY(x) - 0.3, z));
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(1, Math.round(b - a)), 0.09, 8, false);
    })))!;
    const strips = mergeGeometries(rr.stripZ.flatMap((z) => rr.spans.map(([a, b]) => { const g = new THREE.PlaneGeometry(b - a, 2.2); g.rotateX(Math.PI / 2); g.translate((a + b) / 2, ROOF_BASE - ROOF_AMPLITUDE - 0.05, z); return g; })))!;
    return { sky, ribs, strips };
  }, []);
  useEffect(() => () => { parts.sky.dispose(); parts.ribs.dispose(); parts.strips.dispose(); }, [parts]);
  return (
    <group name="roof-remainder">
      <mesh geometry={parts.sky}><meshBasicMaterial color="#f7fbff" toneMapped={false} /></mesh>
      <mesh geometry={parts.ribs}><meshStandardMaterial color="#737b84" roughness={0.5} metalness={0.5} /></mesh>
      <mesh geometry={parts.strips}><meshBasicMaterial color="#fbf6e6" side={THREE.DoubleSide} /></mesh>
    </group>
  );
}

/** K6 · Compañero, first material pass (Master Plan §4.5, §13.3): the shell, plinth, bezel and pole of the v1.0 robot get
 *  Enhanced materials (satin-gloss clear-coated white shell, satin dark plinth, clear-coated bezel, anodised pole) with the
 *  own environment. Geometry, dimensions and EVERY signal material (band, grip, screens, label, pennant, arc) are untouched.
 *  The robot is found by its v1.0 name; the v1.0 materials are restored on unmount. */
export const ROBOT_FINISH_PARTS = ['body', 'plinth', 'bezel', 'pole'] as const;
export function RobotFinish({ envMap, castShadow = false, detail = false }: { envMap: THREE.Texture | null; castShadow?: boolean; detail?: boolean }) {
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    let raf = 0, done: (() => void) | null = null, tries = 0;
    const apply = () => {
      const robot = scene.getObjectByName('ConceptB-Companero');
      if (!robot) { if (tries++ < 600) raf = requestAnimationFrame(apply); return; }
      const swaps: Array<{ mesh: THREE.Mesh; prev: THREE.Material; next: THREE.Material }> = [];
      const make = (part: string): THREE.Material => {
        // calibrated (§14.3 rule 4, G.2 invariance run): the shell keeps the v1.0 base (roughness 0.28, metalness 0.04) and its
        // luminance, so the band/shell contrast of every look stays; the clear coat adds highlights of the direct lights only
        if (part === 'body') return new THREE.MeshPhysicalMaterial({ color: B_PALETTE.body, roughness: 0.28, metalness: 0.04, clearcoat: 0.35, clearcoatRoughness: 0.2 });
        // the bezel shares the shell's program (clear coat, no environment); plinth and pole keep the v1.0 material type with a
        // satin / anodised finish (one shader program in all, GN-1 programs budget)
        if (part === 'bezel') return new THREE.MeshPhysicalMaterial({ color: B_PALETTE.base, roughness: 0.32, metalness: 0.1, clearcoat: 0.7, clearcoatRoughness: 0.12 });
        if (part === 'pole') return new THREE.MeshStandardMaterial({ color: B_PALETTE.base, roughness: 0.32, metalness: 0.6 });
        return new THREE.MeshStandardMaterial({ color: B_PALETTE.base, roughness: 0.5, metalness: 0.25 });
      };
      robot.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && (ROBOT_FINISH_PARTS as readonly string[]).includes(m.name)) { const next = make(m.name); swaps.push({ mesh: m, prev: m.material as THREE.Material, next }); m.material = next; } });
      robot.userData['enhancedFinish'] = detail ? 'G.5 industrial finish' : 'K6 g2-pilot';
      // G.5: panel seams, mast collar (OBS-1), plinth bumper, rear grille in one dark satin mesh; arrival arc to the front (OBS-2)
      const detailMat = detail ? new THREE.MeshStandardMaterial({ color: '#2b2f35', roughness: 0.55, metalness: 0.2 }) : null;
      const det = detailMat ? applyCompanionDetail(robot, detailMat) : null;
      if (det && castShadow) det.mesh.castShadow = true;
      // shadows: the robot casts (grounding) but never receives, so its signals keep the v1.0 lighting
      const casters: THREE.Mesh[] = []; if (castShadow) robot.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.name !== 'arrivalArc' && m.name !== 'contact-shadow') { m.castShadow = true; casters.push(m); } });
      done = () => { for (const s of swaps) { s.mesh.material = s.prev; s.next.dispose(); } for (const m of casters) m.castShadow = false; det?.restore(); detailMat?.dispose(); delete robot.userData['enhancedFinish']; };
    };
    apply();
    return () => { cancelAnimationFrame(raf); done?.(); };
  }, [scene, envMap, castShadow, detail]);
  return null;
}

interface PilotState { active: true; scope: PilotScope; ready: boolean; readyAtMs: number | null; error: string | null; kitVersion: string | null; manifestSha256: string | null; modules: Array<{ id: string; sha256: string; verified: boolean }>; held: Record<string, number> }
/** In-context pilot (passenger or researcher window): the v1.0 scene batched as in v1.0, minus the replaced objects, plus the
 *  kit and the K6 finish. Renders nothing until the kit is verified and loaded (the hall appears complete or not at all); if
 *  the kit cannot be loaded, falls back to the v1.0 scene and reports it (window.__hriEnhancedPilot, console). */
export function PilotScene({ checkin, showRoof = true, scope = 'section', tier = 'g2', lighting = null }: { checkin?: ResolvedCheckin; showRoof?: boolean; scope?: PilotScope; tier?: LightingTier; lighting?: { shadowMap: number; hallEnvironment: boolean } | null }) {
  const registry = useMemo(() => new AssetRegistry(), []);
  useEffect(() => () => registry.dispose(), [registry]);
  const modules = useMemo(() => modulesFor(scope), [scope]);
  const { manifest, loaded, error } = usePilotKit(registry, true, modules);
  const env = useHallEnvironment(Boolean(lighting?.hallEnvironment));
  const g3 = tier !== 'g2';
  const centre: [number, number, number] = scope === 'section' ? [47, 0, 30] : [72, 0, 30];
  const sectorWide = scope !== 'section';
  const shadows = g3 && showRoof && (lighting?.shadowMap ?? 0) > 0;
  const floorAo = useMemo(() => (g3 ? floorOcclusionTexture(PLAN, checkin) : null), [g3, checkin]);
  useEffect(() => () => floorAo?.dispose(), [floorAo]);
  const look = useMemo<KitLook>(() => ({ tier, shadows, floorAo }), [tier, shadows, floorAo]);
  const ref = useRef<THREE.Group>(null);
  // scene ready (§8.2): time from navigation start to the first commit with the verified kit
  const readyAt = useRef<number | null>(null); if (loaded && readyAt.current === null) readyAt.current = Math.round(performance.now());
  const state: PilotState = { active: true, scope, ready: Boolean(loaded), readyAtMs: readyAt.current, error, kitVersion: manifest?.manifest.kitVersion ?? null, manifestSha256: manifest?.sha256 ?? null, modules: Object.values(loaded ?? {}).map((l) => ({ id: l.module.id, sha256: l.actualSha256, verified: l.actualSha256 === l.expectedSha256 })), held: registry.held() };
  const stateRef = useRef(state); stateRef.current = state;
  useEffect(() => { const w = window as unknown as { __hriEnhancedPilot?: unknown }; w.__hriEnhancedPilot = { state: () => stateRef.current }; return () => { delete w.__hriEnhancedPilot; }; }, []);
  useEffect(() => { if (error) console.warn(`[Enhanced pilot] kit not loaded, showing the v1.0 scene: ${error}`); }, [error]);
  // P-4 (§5.10): report the verified resources actually drawn, or the fallback to the v1.0 scene and why
  useEffect(() => {
    if (error) publishSceneGraphics({ state: 'fallback', assets: null, reason: `assets: ${error}` });
    else if (loaded && manifest) publishSceneGraphics({ state: 'ready', reason: null, assets: { kitVersion: manifest.manifest.kitVersion, manifestSha256: manifest.sha256, files: Object.values(loaded).map((l) => ({ path: l.module.file, sha256: l.actualSha256 })).sort((a, b) => a.path.localeCompare(b.path)) } });
  }, [loaded, manifest, error]);
  const glForLoss = useThree((s) => s.gl);
  useEffect(() => {
    const c = glForLoss.domElement, lost = (e: Event) => { e.preventDefault(); publishSceneGraphics({ state: 'fallback', assets: null, reason: 'webgl_context_lost' }); };
    c.addEventListener('webglcontextlost', lost); return () => c.removeEventListener('webglcontextlost', lost);
  }, [glForLoss]);
  if (error) return <StaticBatch key={checkin ? 'checkin' : 'plain'}><Terminal plan={PLAN} checkin={checkin} showRoof={showRoof} /></StaticBatch>;
  if (!loaded) return null;
  return (
    <>
      <StaticBatch key={checkin ? 'checkin' : 'plain'}>
        <group ref={ref} name="pilot-legacy"><Terminal plan={PLAN} checkin={checkin} showRoof={showRoof} /></group>
        <PilotOverrides root={ref} checkin={Boolean(checkin)} showRoof={showRoof} scope={scope} />
        {showRoof && scope === 'section' && <LegacyRoofRemainder />}
        {g3 && <BlockSignFaces root={ref} checkin={checkin} />}
      </StaticBatch>
      <PilotKit loaded={loaded} checkin={checkin} showRoof={showRoof} envMap={env} scope={scope} look={look} />
      <RobotFinish envMap={env} castShadow={shadows} detail={g3} />
      {g3 && <ContactShadows />}
      {g3 && <AvatarOnFloor />}
      {g3 && showRoof && <Exterior />}
      {shadows && <EnhancedShadows root={ref} mapSize={lighting!.shadowMap} centre={centre} half={sectorWide ? 85 : 48} />}
    </>
  );
}
