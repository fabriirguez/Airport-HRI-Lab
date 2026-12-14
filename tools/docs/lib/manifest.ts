// Generation manifest (docs/technical/validation/manifest.json): one entry per generated resource, with its inputs,
// the exact source commit, the command, tool versions and the SHA-256 of the output.
// reproducibility: 'geometric' = byte-identical on regeneration (checked); 'visual' = GPU/Cycles/fonts may differ
// between machines, validated by tolerance instead of binary equality.
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { abs, headCommit, rel, sha256File, SOURCE_TAG, sourceCommit, toolVersions, treeClean } from './env.ts';

export const MANIFEST = 'docs/technical/validation/manifest.json';
export type Reproducibility = 'geometric' | 'visual' | 'documentary';

export interface ManifestInput { path: string; sha256?: string; ref?: string }
export interface ManifestEntry {
  path: string; format: string; bytes: number; sha256: string;
  reproducibility: Reproducibility;
  sources: ManifestInput[];
  sourceTag: string; sourceCommit: string;
  toolsCommit: string; toolsTreeClean: boolean;
  command: string;
  tools: Record<string, string>;
  units?: string; axes?: string; variant?: string;
  params?: Record<string, unknown>;
  limitations?: string[];
  /** heavy file published as an asset of a PRIVATE repository release instead of Git (Work, review of 6f84474) */
  release?: { tag: string; asset: string };
  generatedAt: string;
}
interface Manifest { schema: 'airport-hri-lab/docs-manifest@1'; note: string; entries: Record<string, ManifestEntry> }

function load(): Manifest {
  if (existsSync(abs(MANIFEST))) return JSON.parse(readFileSync(abs(MANIFEST), 'utf8')) as Manifest;
  return { schema: 'airport-hri-lab/docs-manifest@1', note: 'Generated resources of the engineering documentation. sha256 = output file; sources = inputs with their own sha256 (or a git ref for history files). reproducibility: geometric = byte-identical on regeneration; visual = tolerance-checked (GPU/Cycles/fonts); documentary = hand-written index or report.', entries: {} };
}

export type RecordOptions = Omit<ManifestEntry, 'path' | 'bytes' | 'sha256' | 'sourceTag' | 'sourceCommit' | 'toolsCommit' | 'toolsTreeClean' | 'generatedAt' | 'tools' | 'sources'> & { tools?: Record<string, string>; sources: Array<string | ManifestInput> };

/** Records (or replaces) the entry of a generated file. Inputs given as plain paths are hashed now. */
export function record(path: string, o: RecordOptions): ManifestEntry {
  const m = load();
  const p = rel(path);
  const entry: ManifestEntry = {
    path: p, format: o.format, bytes: statSync(abs(p)).size, sha256: sha256File(p), reproducibility: o.reproducibility,
    sources: o.sources.map((s) => (typeof s === 'string' ? { path: rel(s), sha256: sha256File(s) } : s)),
    sourceTag: SOURCE_TAG, sourceCommit: sourceCommit(), toolsCommit: headCommit(), toolsTreeClean: treeClean(),
    command: o.command, tools: toolVersions(o.tools ?? {}),
    ...(o.units ? { units: o.units } : {}), ...(o.axes ? { axes: o.axes } : {}), ...(o.variant ? { variant: o.variant } : {}),
    ...(o.params ? { params: o.params } : {}), ...(o.limitations ? { limitations: o.limitations } : {}), ...(o.release ? { release: o.release } : {}),
    generatedAt: new Date().toISOString(),
  };
  m.entries[p] = entry;
  const sorted = Object.fromEntries(Object.keys(m.entries).sort().map((k) => [k, m.entries[k]!]));
  writeFileSync(abs(MANIFEST), JSON.stringify({ ...m, entries: sorted }, null, 2) + '\n');
  return entry;
}

export function entries(): ManifestEntry[] { return Object.values(load().entries); }

/** F.3 · changes an existing entry in place (e.g. after a post-processing step that keeps the generator and its inputs):
 *  `fn` receives the entry and returns the new one; size and SHA-256 of the output are always taken from the file now */
export function amend(path: string, fn: (e: ManifestEntry) => ManifestEntry): ManifestEntry {
  const m = load(), p = rel(path), e = m.entries[p];
  if (!e) throw new Error(`${p}: no manifest entry to amend`);
  const next = { ...fn(e), path: p, bytes: statSync(abs(p)).size, sha256: sha256File(p) };
  m.entries[p] = next;
  writeFileSync(abs(MANIFEST), JSON.stringify(m, null, 2) + '\n');
  return next;
}
