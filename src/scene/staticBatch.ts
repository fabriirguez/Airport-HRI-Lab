// Static batching for the researcher view (M-7: ≤ 60 draw calls). Pure three.js, testable in Node.
// The terminal is still built by <Terminal> (single source of geometry); this merges its static meshes AFTER mounting:
//  - meshes without a texture are grouped by material type and parameters, with each mesh's colour baked into a vertex
//    colour attribute (one draw call per group);
//  - sign meshes (userData.atlas) are merged into ONE mesh whose texture is an atlas of all the sign canvases;
//  - meshes with other textures (floor, roof) are left untouched.
// The original meshes stay in the scene graph, hidden, so the scene keeps its structure and names.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface BatchStats { sourceMeshes: number; batches: number; atlasSigns: number; atlasSize: [number, number] | null; skipped: number }
export interface BatchResult { group: THREE.Group; stats: BatchStats; dispose(): void }
export interface BatchOptions { atlasWidth?: number; atlasScale?: number; padding?: number }

type ColorMaterial = THREE.MeshStandardMaterial | THREE.MeshBasicMaterial;
const isColorMaterial = (m: THREE.Material): m is ColorMaterial => m instanceof THREE.MeshStandardMaterial || m instanceof THREE.MeshBasicMaterial;

/** Key of the material parameters that must match to share one draw call (the colour goes to the vertices). */
function materialKey(m: ColorMaterial): string {
  const common = [m.type, m.transparent ? `t${m.opacity}` : 'o', m.side, m.toneMapped ? 1 : 0, m.depthWrite ? 1 : 0];
  return m instanceof THREE.MeshStandardMaterial ? [...common, m.roughness, m.metalness].join('|') : common.join('|');
}

/** Geometry in the root's frame, non-indexed, with only the attributes the batch needs (+ vertex colour). */
function prepare(mesh: THREE.Mesh, toRoot: THREE.Matrix4, color: THREE.Color | null, keepUv: boolean): THREE.BufferGeometry {
  const src = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', src.getAttribute('position').clone());
  if (src.getAttribute('normal')) g.setAttribute('normal', src.getAttribute('normal').clone()); else g.computeVertexNormals();
  if (keepUv) g.setAttribute('uv', src.getAttribute('uv').clone());
  if (color) {
    const n = g.getAttribute('position').count, c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { c[i * 3] = color.r; c[i * 3 + 1] = color.g; c[i * 3 + 2] = color.b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  }
  g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(toRoot, mesh.matrixWorld));
  src.dispose();
  return g;
}

/** Shelf-packs the sign canvases (scaled) into one atlas. Returns each texture's rectangle in atlas pixels. */
function packAtlas(textures: THREE.Texture[], width: number, scale: number, pad: number) {
  const rects = new Map<string, { x: number; y: number; w: number; h: number }>();
  let x = pad, y = pad, rowH = 0;
  for (const t of textures) {
    const img = t.image as { width: number; height: number };
    const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
    if (x + w + pad > width) { x = pad; y += rowH + pad; rowH = 0; }
    rects.set(t.uuid, { x, y, w, h });
    x += w + pad; rowH = Math.max(rowH, h);
  }
  return { rects, height: y + rowH + pad };
}

export function batchStatic(root: THREE.Object3D, opts: BatchOptions = {}): BatchResult {
  const width = opts.atlasWidth ?? 1024, scale = opts.atlasScale ?? 0.5, pad = opts.padding ?? 4;
  root.updateWorldMatrix(true, true);
  const toRoot = root.matrixWorld.clone().invert();
  const colorGroups = new Map<string, { material: ColorMaterial; meshes: THREE.Mesh[] }>();
  const signs: THREE.Mesh[] = [];
  let skipped = 0;
  root.traverseVisible((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || (mesh as THREE.InstancedMesh).isInstancedMesh || mesh.userData['noBatch']) return;
    const m = mesh.material;
    if (Array.isArray(m) || !isColorMaterial(m)) { skipped++; return; }
    if (m.map) { if (mesh.userData['atlas'] && m instanceof THREE.MeshBasicMaterial) signs.push(mesh); else skipped++; return; }
    const key = materialKey(m);
    const entry = colorGroups.get(key) ?? { material: m, meshes: [] };
    entry.meshes.push(mesh); colorGroups.set(key, entry);
  });

  const group = new THREE.Group(); group.name = 'static-batches';
  const disposables: Array<{ dispose(): void }> = [];
  const hidden: THREE.Mesh[] = [];
  for (const [key, { material, meshes }] of colorGroups) {
    const merged = mergeGeometries(meshes.map((mesh) => prepare(mesh, toRoot, (mesh.material as ColorMaterial).color, false)));
    if (!merged) throw new Error(`could not merge batch ${key}`);
    const mat = material.clone(); mat.color.set('#ffffff'); mat.vertexColors = true;
    // transparent surfaces in one draw call cannot be depth-sorted against each other: do not let them hide one another
    if (mat.transparent) mat.depthWrite = false;
    const out = new THREE.Mesh(merged, mat); out.name = `batch:${key}`;
    group.add(out); disposables.push(merged, mat); hidden.push(...meshes);
  }

  let atlasSize: [number, number] | null = null;
  // signs are grouped by the material settings that change how they look (tone mapping, side): usually one atlas
  const signGroups = new Map<string, THREE.Mesh[]>();
  for (const s of signs) { const m = s.material as THREE.MeshBasicMaterial, k = `${m.toneMapped ? 1 : 0}|${m.side}`; signGroups.set(k, [...(signGroups.get(k) ?? []), s]); }
  for (const [key, list] of signGroups) {
    const textures = [...new Map(list.map((s) => { const t = (s.material as THREE.MeshBasicMaterial).map!; return [t.uuid, t] as const; })).values()];
    const { rects, height } = packAtlas(textures, width, scale, pad);
    atlasSize = [width, Math.max(height, atlasSize?.[1] ?? 0)];
    let atlas: THREE.CanvasTexture | null = null;
    if (typeof document !== 'undefined') {
      const c = document.createElement('canvas'); c.width = width; c.height = height;
      const g2 = c.getContext('2d')!;
      for (const t of textures) { const r = rects.get(t.uuid)!; g2.drawImage(t.image as CanvasImageSource, r.x, r.y, r.w, r.h); }
      atlas = new THREE.CanvasTexture(c); atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 8;
      disposables.push(atlas);
    }
    const geoms = list.map((s) => {
      const g = prepare(s, toRoot, null, true);
      const r = rects.get((s.material as THREE.MeshBasicMaterial).map!.uuid)!, uv = g.getAttribute('uv');
      // texture v = 1 is the top row of the canvas (flipY): map the sign's [0,1]² into its rectangle of the atlas
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (r.x + uv.getX(i) * r.w) / width, 1 - (r.y + (1 - uv.getY(i)) * r.h) / height);
      return g;
    });
    const merged = mergeGeometries(geoms);
    if (!merged) throw new Error('could not merge a sign atlas batch');
    const src = list[0]!.material as THREE.MeshBasicMaterial;
    const mat = new THREE.MeshBasicMaterial({ map: atlas, toneMapped: src.toneMapped, side: src.side });
    const out = new THREE.Mesh(merged, mat); out.name = `batch:signs-atlas|${key}`;
    group.add(out); disposables.push(merged, mat); hidden.push(...list);
  }

  for (const mesh of hidden) mesh.visible = false;
  const stats: BatchStats = { sourceMeshes: hidden.length, batches: group.children.length, atlasSigns: signs.length, atlasSize, skipped };
  return {
    group, stats,
    dispose() { for (const d of disposables) d.dispose(); for (const mesh of hidden) mesh.visible = true; group.removeFromParent(); },
  };
}
