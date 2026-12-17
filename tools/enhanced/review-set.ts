// Enhanced G.2 · blind, randomised side-by-side image set for the expert design review of GN-5 (Master Plan v1.0 §13.6):
// for every station, the legacy and the pilot capture (same pose and resolution) renamed A/B in a random order; the key is a
// separate file, to be opened only after rating. Deterministic for a given seed. Not a study with participants.
// Usage: node --no-warnings tools/enhanced/review-set.ts [seed]
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const SRC = 'docs/enhanced/g2', OUT = 'docs/enhanced/g2/review';
const seed = Number(process.argv[2] ?? 20261216);
let s = seed >>> 0; const rnd = () => ((s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 2 ** 32);
const items = [
  ...['CS-1', 'CS-2', 'CS-3', 'CS-4', 'CS-5', 'CS-6', 'G-1', 'G-2'].map((st) => ({ id: st, legacy: `pilot-${st}-legacy.jpg`, pilot: `pilot-${st}-enhanced.jpg` })),
  ...['1-start', '2-guiding', '3-escort-chase', '4-at-block-chase', 'researcher'].map((m) => ({ id: `M-${m}`, legacy: `mission-${m}-legacy.jpg`, pilot: `mission-${m}-pilot.jpg` })),
];
mkdirSync(OUT, { recursive: true });
const key: Record<string, { A: string; B: string }> = {};
items.forEach((it, i) => {
  if (!existsSync(`${SRC}/${it.legacy}`) || !existsSync(`${SRC}/${it.pilot}`)) throw new Error(`missing capture for ${it.id}`);
  const n = String(i + 1).padStart(2, '0'), pilotFirst = rnd() < 0.5;
  const [a, b] = pilotFirst ? [it.pilot, it.legacy] : [it.legacy, it.pilot];
  // review copies at 1200 px wide (macOS sips), to keep the repository light; the full captures stay in docs/enhanced/g2
  for (const [src, dst] of [[a, `${n}-A.jpg`], [b, `${n}-B.jpg`]] as const) execFileSync('sips', ['-Z', '1200', '-s', 'formatOptions', '82', `${SRC}/${src}`, '--out', `${OUT}/${dst}`], { stdio: 'ignore' });
  key[n] = { A: pilotFirst ? 'pilot' : 'legacy', B: pilotFirst ? 'legacy' : 'pilot' };
});
writeFileSync(`${OUT}/KEY-open-after-rating.json`, JSON.stringify({ seed, note: 'Which image of each pair is legacy (v1.0) and which is the pilot. Open only after rating.', pairs: Object.fromEntries(Object.entries(key).map(([n, k]) => [n, { ...k, view: items[Number(n) - 1]!.id }])) }, null, 2) + '\n');
const rows = Object.keys(key).map((n) => `| ${n} | ${items[Number(n) - 1]!.id} | ![${n} A](${n}-A.jpg) | ![${n} B](${n}-B.jpg) | | | | |`).join('\n');
writeFileSync(`${OUT}/README.md`, `# G.2 pilot · blind review set (GN-5)

Expert design review by Fabricio and Work (Master Plan v1.0 §13.6): **not a study with participants**. For each pair, which image is better (A, B or same) on each criterion. The pairs come in a random order and the key is in \`KEY-open-after-rating.json\` (seed ${seed}, \`tools/enhanced/review-set.ts\`): open it only after rating.

Criteria: (1) recognisability of the T4 grammar (roof, trees, glazing, islands); (2) professional finish; (3) robot identity preserved; (4) legibility of signs and screens. GN-5 passes if the pilot is rated better in (1) and (2) and **no pair is worse in (4)**.

| Pair | View | A | B | (1) T4 grammar | (2) finish | (3) robot identity | (4) legibility |
|---|---|---|---|---|---|---|---|
${rows}
`);
console.log(`review set: ${items.length} pairs in ${OUT}`);
