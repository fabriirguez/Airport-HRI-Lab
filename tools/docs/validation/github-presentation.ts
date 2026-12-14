// F.4 · The presentation of the repository as github.com renders it, read through the authenticated API (the repository is
// private; no browser session is used). For a branch or commit it fetches GitHub's own HTML rendering of README.md and
// README.es.md (Accept: application/vnd.github.html+json) and checks, against the tree of that commit on GitHub:
//   - every image and every <picture> source (light and dark variants) points to a file that exists, with its size;
//   - every relative link points to a file or folder that exists, and every in-page anchor to a heading of the page;
//   - the Mermaid blocks are present (GitHub draws them in the browser);
//   - images carry a width, so that they scale on narrow (mobile) screens;
// and it reads the repository settings (visibility, default branch, description) and whether CITATION.cff is on the
// default branch, which «Cite this repository» needs.
// Writes docs/technical/validation/github-presentation.json (or --out). Exit 1 if an image, link or anchor is broken.
// Usage: node --no-warnings tools/docs/validation/github-presentation.ts [--ref <branch or sha>] [--out <json>]
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { abs } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';

const arg = (k: string, d?: string) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1]! : d; };
const REPO = 'fabriirguez/Airport-HRI-Lab', REF = arg('--ref', 'docs/presentacion-ingenieria')!, OUT = arg('--out', 'docs/technical/validation/github-presentation.json')!;
const gh = (path: string, accept?: string) => execFileSync('gh', ['api', ...(accept ? ['-H', `Accept: ${accept}`] : []), path], { encoding: 'utf8', maxBuffer: 1 << 28 });
const ghJson = <T>(path: string) => JSON.parse(gh(path)) as T;
/** a lookup that may answer 404 (e.g. CITATION.cff on the default branch before the merge): null, without printing it */
const tryJson = <T>(path: string): T | null => { try { return JSON.parse(execFileSync('gh', ['api', path], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })) as T; } catch { return null; } };

const repo = ghJson<{ visibility: string; default_branch: string; description: string | null; homepage: string | null; topics: string[]; license: { spdx_id: string } | null }>(`repos/${REPO}`);
const sha = ghJson<{ sha: string }>(`repos/${REPO}/commits/${encodeURIComponent(REF)}`).sha;
const tree = ghJson<{ tree: Array<{ path: string; type: string; size?: number }>; truncated: boolean }>(`repos/${REPO}/git/trees/${sha}?recursive=1`);
const files = new Map(tree.tree.filter((t) => t.type === 'blob').map((t) => [t.path, t.size ?? 0])), dirs = new Set(tree.tree.filter((t) => t.type === 'tree').map((t) => t.path));
const dec = (s: string) => decodeURIComponent(s.replace(/&amp;/g, '&'));
/** a URL of the rendered page → the repository path it points to, or null when it is not a file of this repository */
function repoPath(url: string, from: string): { path: string; anchor: string | null } | null {
  const u = dec(url), m = /^(?:https:\/\/github\.com)?\/fabriirguez\/Airport-HRI-Lab\/(?:blob|tree|raw)\/[^/]+\/([^#?]*)(?:#(.*))?/.exec(u)
    ?? /^https:\/\/raw\.githubusercontent\.com\/fabriirguez\/Airport-HRI-Lab\/[^/]+\/([^#?]*)/.exec(u);
  if (m) return { path: m[1]!.replace(/\/$/, ''), anchor: m[2] ?? null };
  if (/^(https?:|mailto:|#)/.test(u)) return null;
  const base = from.includes('/') ? from.slice(0, from.lastIndexOf('/') + 1) : '';
  const [p, a] = u.split('#'); const parts: string[] = [];
  for (const seg of (base + p).split('/')) { if (seg === '..') parts.pop(); else if (seg && seg !== '.') parts.push(seg); }
  return { path: parts.join('/'), anchor: a ?? null };
}
const pages = ['README.md', 'README.es.md'].map((doc) => {
  const html = gh(`repos/${REPO}/contents/${doc}?ref=${sha}`, 'application/vnd.github.html+json');
  const ids = new Set([...html.matchAll(/id="user-content-([^"]+)"/g)].map((m) => dec(m[1]!)));
  const imgs = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
  const images = imgs.map((t) => {
    const src = /\bsrc="([^"]+)"/.exec(t)?.[1] ?? '', canonical = /\bdata-canonical-src="([^"]+)"/.exec(t)?.[1] ?? null, width = /\bwidth="([^"]+)"/.exec(t)?.[1] ?? null;
    const target = repoPath(canonical ?? src, doc) ?? repoPath(src, doc);
    return { src: (canonical ?? src).slice(0, 160), path: target?.path ?? null, exists: target ? files.has(target.path) : null, bytes: target ? files.get(target.path) ?? null : null, width, alt: /\balt="([^"]*)"/.test(t) };
  });
  const sources = [...html.matchAll(/<source\b[^>]*>/g)].map((m) => { const s = /\bsrcset="([^"]+)"/.exec(m[0])?.[1] ?? '', media = /\bmedia="([^"]+)"/.exec(m[0])?.[1] ?? null, t = repoPath(s, doc); return { srcset: s.slice(0, 160), media, path: t?.path ?? null, exists: t ? files.has(t.path) : null }; });
  const links = [...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map((m) => m[1]!).filter((h) => !/^https?:\/\/(?!github\.com\/fabriirguez\/Airport-HRI-Lab|raw\.githubusercontent)/.test(h) && !h.startsWith('mailto:'));
  const linkRows = links.map((h) => {
    if (h.startsWith('#')) { const a = dec(h.slice(1)).replace(/^user-content-/, ''); return { href: h.slice(0, 120), kind: 'anchor', ok: ids.has(a) }; }
    const t = repoPath(h, doc); if (!t) return { href: h.slice(0, 120), kind: 'external', ok: true };
    const exists = files.has(t.path) || dirs.has(t.path) || t.path === '';
    return { href: h.slice(0, 120), kind: files.has(t.path) ? 'file' : 'folder', ok: exists, path: t.path, anchor: t.anchor };
  });
  const mermaid = (html.match(/data-type="mermaid"|class="[^"]*language-mermaid|lang="mermaid"/g) ?? []).length;
  return { doc, htmlBytes: html.length, headings: ids.size, images: images.length, imagesMissing: images.filter((i) => i.exists === false).map((i) => i.src), imagesWithoutWidth: images.filter((i) => !i.width).map((i) => i.src), imageBytes: images.reduce((s, i) => s + (i.bytes ?? 0), 0), largestImages: [...images].sort((a, b) => (b.bytes ?? 0) - (a.bytes ?? 0)).slice(0, 3).map((i) => ({ path: i.path, bytes: i.bytes })), pictureSources: sources, darkLightPairs: sources.filter((s) => /prefers-color-scheme/.test(s.media ?? '')).length, links: linkRows.length, brokenLinks: linkRows.filter((l) => !l.ok), mermaid };
});
const citationOnBranch = files.has('CITATION.cff'), citationOnDefault = tryJson(`repos/${REPO}/contents/CITATION.cff?ref=${repo.default_branch}`) !== null;
const broken = pages.flatMap((p) => [...p.imagesMissing, ...p.brokenLinks.map((l) => l.href), ...p.pictureSources.filter((s) => s.exists === false).map((s) => s.srcset)]);
const out = { note: 'GitHub rendering of both READMEs (authenticated API, the HTML github.com shows) checked against the tree of the same commit on GitHub. No browser session: the visual check in light and dark themes and on a phone is left to a person.', repository: REPO, ref: REF, sha, settings: { visibility: repo.visibility, defaultBranch: repo.default_branch, description: repo.description, homepage: repo.homepage, topics: repo.topics, license: repo.license?.spdx_id ?? null }, treeTruncated: tree.truncated, citation: { onBranch: citationOnBranch, onDefaultBranch: citationOnDefault, citeThisRepository: citationOnDefault ? 'available' : 'appears after CITATION.cff reaches the default branch (merge)' }, pages, broken, passed: broken.length === 0 && !tree.truncated };
writeFileSync(abs(OUT), JSON.stringify(out, null, 2) + '\n');
if (!process.argv.includes('--out')) record(OUT, { format: 'json', reproducibility: 'documentary', command: `node --no-warnings tools/docs/validation/github-presentation.ts --ref ${REF}`, sources: ['tools/docs/validation/github-presentation.ts', 'README.md', 'README.es.md'], limitations: ['Read from GitHub at the commit given in «sha»; depends on GitHub rendering at that date.'] });
for (const p of pages) console.log(`${p.doc}: ${p.headings} headings · ${p.images} images (${(p.imageBytes / 1048576).toFixed(2)} MiB), missing ${p.imagesMissing.length}, without width ${p.imagesWithoutWidth.length} · picture sources ${p.pictureSources.length} (${p.darkLightPairs} light/dark) · ${p.links} links, broken ${p.brokenLinks.length} · Mermaid ${p.mermaid}`);
console.log(`settings: ${repo.visibility}, default ${repo.default_branch} · CITATION.cff on branch ${citationOnBranch}, on ${repo.default_branch} ${citationOnDefault}`);
console.log(out.passed ? 'GITHUB PRESENTATION OK' : `GITHUB PRESENTATION: ${broken.length} broken`);
if (!out.passed) process.exitCode = 1;
