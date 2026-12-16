// GLB loading, integrity check and GPU-resource lifecycle of the Enhanced Edition kit (Master Plan v1.0 §5.7).
// - Every runtime file is fetched as bytes, its SHA-256 is computed and compared with the manifest BEFORE parsing; a
//   mismatch is an error, never a silent substitution (§5.10).
// - three's own GLTFLoader with the Meshopt decoder bundled by Vite (WASM inline: no network, R15). The KTX2 loader keeps
//   three r187's default transcoder location, `new URL('../libs/basis/…', import.meta.url)`, which Vite emits as local
//   assets (dist/assets/basis_transcoder-*.js|wasm): offline, one copy, Apache-2.0 notices in
//   public/enhanced/decoders/. It is attached only when a renderer is given (KTX2Loader.detectSupport needs one).
// - Reference counting: the same module acquired twice is parsed once; the last release disposes every geometry,
//   material and texture it created, so renderer.info.memory returns to its previous value.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { parseAssetManifest, sha256Hex, type AssetManifest, type KitModule } from './manifest.ts';

// Vite's base URL ('/' in tests); read without vite/client types, which the project does not load
const base = (): string => (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL || '/';
export const ENHANCED_BASE = `${base()}enhanced/`;

type FetchLike = (url: string) => Promise<{ ok: boolean; status: number; arrayBuffer(): Promise<ArrayBuffer> }>;

export interface LoadedManifest { manifest: AssetManifest; sha256: string; url: string }

/** Fetches, hashes and validates the manifest. Its SHA-256 identifies the set of visual resources. */
export async function loadAssetManifest(url = `${ENHANCED_BASE}manifest.json`, fetchImpl: FetchLike = (u) => fetch(u)): Promise<LoadedManifest> {
  const res = await fetchImpl(url);
  if (!res.ok) throw new Error(`asset manifest: HTTP ${res.status} at ${url}`);
  const bytes = await res.arrayBuffer();
  const manifest = parseAssetManifest(JSON.parse(new TextDecoder().decode(bytes)));
  return { manifest, sha256: await sha256Hex(bytes), url };
}

export interface ModuleStats { meshes: number; triangles: number; materials: number; textures: number; geometryBytes: number }
export interface LoadedModule {
  module: KitModule;
  url: string;
  bytes: number;
  expectedSha256: string;
  actualSha256: string;
  /** the parsed glTF scene; instances share its geometries and materials */
  scene: THREE.Group;
  stats: ModuleStats;
}
export interface ModuleHandle { readonly loaded: LoadedModule; release(): void }

/** Counts what a parsed scene holds (unique geometries, materials and textures). Pure three.js, testable in Node. */
export function sceneStats(root: THREE.Object3D): ModuleStats {
  const geos = new Set<THREE.BufferGeometry>(), mats = new Set<THREE.Material>(), texs = new Set<THREE.Texture>();
  let meshes = 0, triangles = 0;
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    meshes++; geos.add(m.geometry);
    const g = m.geometry; triangles += (g.index ? g.index.count : g.getAttribute('position').count) / 3;
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) { mats.add(mat); for (const t of texturesOf(mat)) texs.add(t); }
  });
  let geometryBytes = 0;
  for (const g of geos) { for (const a of Object.values(g.attributes)) geometryBytes += (a as THREE.BufferAttribute).array.byteLength; if (g.index) geometryBytes += g.index.array.byteLength; }
  return { meshes, triangles: Math.round(triangles), materials: mats.size, textures: texs.size, geometryBytes };
}

function texturesOf(mat: THREE.Material): THREE.Texture[] {
  const out: THREE.Texture[] = [];
  for (const v of Object.values(mat as unknown as Record<string, unknown>)) if (v instanceof THREE.Texture) out.push(v);
  return out;
}

export interface DisposeReport { geometries: number; materials: number; textures: number; bitmapsClosed: number }
const isImageBitmap = (d: unknown): d is ImageBitmap => typeof ImageBitmap !== 'undefined' && d instanceof ImageBitmap;

/** Disposes every geometry, material and texture under root, each ONCE even when shared by several meshes or materials
 *  (compressed textures included), and closes the ImageBitmap behind each image source once, even when several textures
 *  share that source (GLTFLoader clones textures that differ only in sampler or transform). Returns what was released. */
export function disposeScene(root: THREE.Object3D): DisposeReport {
  const geos = new Set<THREE.BufferGeometry>(), mats = new Set<THREE.Material>(), texs = new Set<THREE.Texture>();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    geos.add(m.geometry);
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) { mats.add(mat); for (const t of texturesOf(mat)) texs.add(t); }
  });
  const sources = new Set<unknown>();
  for (const t of texs) { sources.add((t as THREE.Texture & { source?: { data?: unknown } }).source?.data ?? t.image); t.dispose(); }
  let bitmapsClosed = 0;
  for (const d of sources) if (isImageBitmap(d)) { d.close(); bitmapsClosed++; }
  for (const m of mats) m.dispose();
  for (const g of geos) g.dispose();
  return { geometries: geos.size, materials: mats.size, textures: texs.size, bitmapsClosed };
}

/** One loaded VERSION of a module: identity = module id + SHA-256 of its file (a different file is never reused silently). */
interface Entry { key: string; moduleId: string; sha256: string; refs: number; disposed: boolean; promise: Promise<LoadedModule> }

export class AssetRegistry {
  private readonly entries = new Map<string, Entry>();
  private readonly loader = new GLTFLoader();
  private ktx2: KTX2Loader | null = null;
  private readonly baseUrl: string;
  private readonly fetchImpl: FetchLike;
  constructor(baseUrl: string = ENHANCED_BASE, fetchImpl: FetchLike = (u) => fetch(u)) {
    this.baseUrl = baseUrl; this.fetchImpl = fetchImpl;
    this.loader.setMeshoptDecoder(MeshoptDecoder);
  }
  /** Attaches the KTX2 loader (local transcoder) once a renderer exists. */
  useRenderer(renderer: THREE.WebGLRenderer): void {
    if (this.ktx2) return;
    this.ktx2 = new KTX2Loader().detectSupport(renderer); // default transcoder path: the Vite-bundled local copy
    this.loader.setKTX2Loader(this.ktx2);
  }
  /** Loads (once per id + SHA-256) and returns a handle; every acquire must be matched by one release. */
  async acquire(manifest: AssetManifest, moduleId: string): Promise<ModuleHandle> {
    const module = manifest.modules.find((m) => m.id === moduleId);
    if (!module) throw new Error(`kit module ${moduleId} not in the manifest`);
    const file = manifest.files.find((f) => f.path === module.file);
    if (!file) throw new Error(`kit module ${moduleId}: file ${module.file} not in the manifest`);
    const key = `${moduleId}@${file.sha256}`;
    let entry = this.entries.get(key);
    if (!entry) { entry = { key, moduleId, sha256: file.sha256, refs: 0, disposed: false, promise: this.load(manifest, module) }; this.entries.set(key, entry); }
    entry.refs++;
    let loaded: LoadedModule;
    try { loaded = await entry.promise; } catch (e) { this.releaseEntry(entry); throw e; }
    // dispose() ran while this load was in flight: the scene has been (or will be) disposed, so the handle must not exist
    if (entry.disposed) throw new Error(`asset registry disposed while ${moduleId} was loading`);
    let released = false;
    const owner = entry; // the handle is bound to ITS entry: after dispose() and a reload it cannot touch the new one
    return { loaded, release: () => { if (released) return; released = true; this.releaseEntry(owner); } };
  }
  private releaseEntry(entry: Entry): void {
    if (entry.disposed) return;
    entry.refs--;
    if (entry.refs > 0) return;
    entry.disposed = true;
    if (this.entries.get(entry.key) === entry) this.entries.delete(entry.key);
    void entry.promise.then((l) => disposeScene(l.scene), () => undefined);
  }
  /** Modules currently held: module id → total reference count (all versions). */
  held(): Record<string, number> {
    const out: Record<string, number> = {};
    for (const e of this.entries.values()) out[e.moduleId] = (out[e.moduleId] ?? 0) + e.refs;
    return out;
  }
  /** Versions currently held: `id@sha256` → reference count. */
  heldVersions(): Record<string, number> { return Object.fromEntries([...this.entries.values()].map((e) => [e.key, e.refs])); }
  /** Releases everything now; outstanding handles become inert and loads in flight fail. The registry stays usable. */
  dispose(): void {
    for (const e of this.entries.values()) { e.disposed = true; e.refs = 0; void e.promise.then((l) => disposeScene(l.scene), () => undefined); }
    this.entries.clear();
    this.ktx2?.dispose(); this.ktx2 = null;
  }

  private async load(manifest: AssetManifest, module: KitModule): Promise<LoadedModule> {
    const file = manifest.files.find((f) => f.path === module.file)!;
    const url = `${this.baseUrl}${file.path}`;
    const res = await this.fetchImpl(url);
    if (!res.ok) throw new Error(`kit file ${file.path}: HTTP ${res.status}`);
    const buf = await res.arrayBuffer();
    const actual = await sha256Hex(buf);
    if (actual !== file.sha256) throw new Error(`kit file ${file.path}: SHA-256 ${actual.slice(0, 12)}… differs from the manifest (${file.sha256.slice(0, 12)}…)`);
    if (buf.byteLength !== file.bytes) throw new Error(`kit file ${file.path}: ${buf.byteLength} bytes, manifest says ${file.bytes}`);
    const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => this.loader.parse(buf, url.slice(0, url.lastIndexOf('/') + 1), resolve as (g: unknown) => void, reject));
    gltf.scene.name = `kit:${module.id}`;
    return { module, url, bytes: buf.byteLength, expectedSha256: file.sha256, actualSha256: actual, scene: gltf.scene, stats: sceneStats(gltf.scene) };
  }
}
