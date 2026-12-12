// Shared environment for the documentation tools (docs branch only). Nothing here is imported by the simulator.
// The geometry source is always the tagged final version: src/ and tests/ must be identical to SOURCE_TAG.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { REVISION } from 'three';

export const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
export const SOURCE_TAG = 'final-2026-12-11';
export const DOCS = resolve(REPO, 'docs/technical');

export const git = (...args: string[]): string => execFileSync('git', args, { cwd: REPO, encoding: 'utf8' }).trim();
export const sourceCommit = (): string => git('rev-parse', `${SOURCE_TAG}^{commit}`);
export const headCommit = (): string => git('rev-parse', 'HEAD');
export const treeClean = (): boolean => git('status', '--porcelain') === '';
/** Repo-relative POSIX path (used in every manifest and document). */
export const rel = (p: string): string => relative(REPO, resolve(REPO, p)).split('\\').join('/');
export const abs = (p: string): string => resolve(REPO, p);

export const sha256 = (data: string | Uint8Array): string => createHash('sha256').update(data).digest('hex');
export const sha256File = (p: string): string => sha256(readFileSync(abs(p)));

/** 1-based line of the first occurrence of `needle` in a repo file (for code ↔ document traceability). */
export function lineOf(file: string, needle: string | RegExp): number | null {
  const lines = readFileSync(abs(file), 'utf8').split('\n');
  const i = lines.findIndex((l) => (typeof needle === 'string' ? l.includes(needle) : needle.test(l)));
  return i < 0 ? null : i + 1;
}

export function toolVersions(extra: Record<string, string> = {}): Record<string, string> {
  return { node: process.version, three: `0.${REVISION}.0`, ...extra };
}
