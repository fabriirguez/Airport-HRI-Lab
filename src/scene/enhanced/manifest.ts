// Runtime asset manifest of the Enhanced Edition (Master Plan v1.0 §5.10 (a), §6.2, §15.3). Pure and unit-tested.
// `public/enhanced/manifest.json` lists every runtime file with its SHA-256 and every kit module with its pivot, nominal
// size and geometric category (§5.11). The loader verifies each file against it before parsing, so the identifier of the
// visual resources actually used is verifiable (SHA-256 of the manifest + per-file hashes).

export const ASSET_MANIFEST_SCHEMA = 'airport-hri-lab/enhanced-assets@1' as const;

export type GeometryCategory = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
export interface AssetFile {
  /** path relative to the manifest (no leading slash, no '..') */
  path: string;
  sha256: string;
  bytes: number;
  kind: 'glb' | 'ktx2' | 'bin' | 'image';
  /** P-7: light files live in Git; heavy packs are release assets fetched and verified by a script */
  storage: 'git' | 'release';
}
export interface KitModule {
  id: string;
  file: string;
  title: string;
  /** §5.11 category: A floor-standing solid, B overhead, C suspended signage, D floor mark, E actor, F exterior */
  category: GeometryCategory;
  /** where the origin of the module sits, in words; checked numerically by the build (tools/enhanced) */
  pivot: string;
  /** design size in metres, glTF axes (x, y up, z) */
  nominalSize: [number, number, number];
  /** size measured on the optimised GLB by the build */
  measuredSize: [number, number, number];
  triangles: number;
  materials: string[];
  source: { blend: string; script: string };
  /** how the resolver places instances from the plan (e.g. planType 'column' → one instance per column element; 'glass'
   *  → the named glass element; 'roof_bay' → bays of `length` m at x0 = phaseX0 + length·k) */
  placement: { planType: string; anchor: string; element?: string; phaseX0?: number; length?: number; x0?: number };
  /** where the dimensions come from (sources or SIMULATION ASSUMPTION with its decision) */
  provenance: string;
}
export interface AssetManifest {
  schema: typeof ASSET_MANIFEST_SCHEMA;
  kitVersion: string;
  license: string;
  generator: Record<string, string>;
  files: AssetFile[];
  modules: KitModule[];
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string' && v.length > 0;
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isVec3 = (v: unknown): v is [number, number, number] => Array.isArray(v) && v.length === 3 && v.every((x) => isNum(x) && x >= 0);
const SHA256 = /^[0-9a-f]{64}$/;
const safePath = (p: unknown): p is string => isStr(p) && !p.startsWith('/') && !p.split('/').includes('..') && !p.includes('\\');

/** Validates the parsed JSON and returns it typed; throws an Error listing every problem found. */
export function parseAssetManifest(json: unknown): AssetManifest {
  const errors: string[] = [];
  const need = (ok: boolean, msg: string) => { if (!ok) errors.push(msg); };
  if (!isObj(json)) throw new Error('asset manifest: not an object');
  need(json['schema'] === ASSET_MANIFEST_SCHEMA, `schema must be ${ASSET_MANIFEST_SCHEMA}`);
  need(isStr(json['kitVersion']), 'kitVersion missing');
  need(isStr(json['license']), 'license missing');
  need(isObj(json['generator']) && Object.values(json['generator']).every(isStr), 'generator must map tool → version');
  const files = Array.isArray(json['files']) ? json['files'] : (errors.push('files must be an array'), []);
  const paths = new Set<string>();
  files.forEach((f, i) => {
    if (!isObj(f)) { errors.push(`files[${i}] not an object`); return; }
    need(safePath(f['path']), `files[${i}].path must be relative, without '..'`);
    need(typeof f['sha256'] === 'string' && SHA256.test(f['sha256']), `files[${i}].sha256 must be 64 lower-case hex digits`);
    need(isNum(f['bytes']) && (f['bytes'] as number) > 0, `files[${i}].bytes must be > 0`);
    need(['glb', 'ktx2', 'bin', 'image'].includes(f['kind'] as string), `files[${i}].kind invalid`);
    need(f['storage'] === 'git' || f['storage'] === 'release', `files[${i}].storage must be git or release`);
    if (isStr(f['path'])) { need(!paths.has(f['path']), `files[${i}].path duplicated`); paths.add(f['path']); }
  });
  const modules = Array.isArray(json['modules']) ? json['modules'] : (errors.push('modules must be an array'), []);
  const ids = new Set<string>();
  modules.forEach((m, i) => {
    if (!isObj(m)) { errors.push(`modules[${i}] not an object`); return; }
    need(isStr(m['id']) && /^[a-z][a-z0-9_]*$/.test(m['id'] as string), `modules[${i}].id must be lower_snake_case`);
    if (isStr(m['id'])) { need(!ids.has(m['id']), `modules[${i}].id duplicated`); ids.add(m['id']); }
    need(isStr(m['file']) && paths.has(m['file'] as string), `modules[${i}].file must be one of files[].path`);
    need(['A', 'B', 'C', 'D', 'E', 'F'].includes(m['category'] as string), `modules[${i}].category must be A–F`);
    for (const k of ['title', 'pivot', 'provenance']) need(isStr(m[k]), `modules[${i}].${k} missing`);
    need(isVec3(m['nominalSize']), `modules[${i}].nominalSize must be [x, y, z] ≥ 0`);
    need(isVec3(m['measuredSize']), `modules[${i}].measuredSize must be [x, y, z] ≥ 0`);
    need(isNum(m['triangles']) && (m['triangles'] as number) > 0, `modules[${i}].triangles must be > 0`);
    need(Array.isArray(m['materials']) && (m['materials'] as unknown[]).every((x) => isStr(x) && /^M_[a-z0-9_]+$/.test(x as string)), `modules[${i}].materials must be M_<name>`);
    need(isObj(m['source']) && isStr(m['source']['blend']) && isStr(m['source']['script']), `modules[${i}].source needs blend and script`);
    need(isObj(m['placement']) && isStr(m['placement']['planType']) && isStr(m['placement']['anchor']), `modules[${i}].placement needs planType and anchor`);
  });
  if (errors.length) throw new Error(`asset manifest invalid:\n- ${errors.join('\n- ')}`);
  return json as unknown as AssetManifest;
}

/** Hex SHA-256 of bytes with the Web Crypto API (browser, Node ≥ 19). */
export async function sha256Hex(bytes: ArrayBuffer | Uint8Array): Promise<string> {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const digest = await crypto.subtle.digest('SHA-256', view as unknown as ArrayBuffer);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
