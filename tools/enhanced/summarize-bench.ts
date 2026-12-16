// Enhanced G.1 · Markdown tables of the G.1 benchmark files (Master Plan v1.0 §8.3): presentation interval, CPU and GPU time
// per complete frame reported SEPARATELY, with the frame maxima of calls and triangles. Read-only.
// Usage: node --no-warnings tools/enhanced/summarize-bench.ts <bench json>…
import { readFileSync } from 'node:fs';

type Dist = { n: number; max: number; p50: number; p95: number; p99: number; mean: number } | null;
type Snap = { frames: number; presentMs: Dist; cpuMs: Dist; gpuMs: Dist; calls: Dist; triangles: Dist; presentOver33: number; presentOver50: number; gpuSamples: number; gpuDisjointDiscarded: number; gpuTimer?: { available: boolean }; programs?: number | null; pixelRatio?: number; buffer?: [number, number] };
type Result = { config: string; run: number; passenger: { avgFps: number; p50Ms: number; p95Ms: number; p99Ms: number; maxMs: number }; researcher: { avgFps: number; p95Ms: number; maxMs: number }; passengerRender: { calls: number; triangles: number } | null; researcherRender: { calls: number; triangles: number } | null; jsHeapMB: number | null; frameStats?: { passenger: Snap | null; researcher: Snap | null }; loadAvg?: { start: number[]; end: number[] } };
type File = { machine: { scenario: string; chrome: string; commit: string; treeClean: boolean; query?: string; researcherQuery?: string; loadAvgAtStart?: number[] }; verification?: { buildMatchesHead: boolean; outcomes: Record<string, number> }; results: Result[] };

const f = (d: Dist, k: keyof NonNullable<Dist>) => (d ? String(d[k]) : '—');
for (const path of process.argv.slice(2)) {
  const j = JSON.parse(readFileSync(path, 'utf8')) as File;
  console.log(`\n**${path.split('/').pop()}** · scenario ${j.machine.scenario} · ${j.machine.chrome} · commit ${j.machine.commit} (tree clean ${j.machine.treeClean}) · query «${j.machine.query ?? ''}» · build = HEAD ${j.verification?.buildMatchesHead} · outcomes ${JSON.stringify(j.verification?.outcomes ?? {})}\n`);
  console.log('| Config | Run | View | rAF FPS | rAF p50/p95/p99/max (ms) | Calls (last frame) | Tris (last frame) | Heap MB | Load start→end |');
  console.log('|---|---|---|---|---|---|---|---|---|');
  for (const r of j.results) {
    const ld = r.loadAvg ? `${r.loadAvg.start[0]} → ${r.loadAvg.end[0]}` : '—';
    console.log(`| ${r.config} | ${r.run} | P | ${r.passenger.avgFps} | ${r.passenger.p50Ms} / ${r.passenger.p95Ms} / ${r.passenger.p99Ms} / ${r.passenger.maxMs} | ${r.passengerRender?.calls ?? '—'} | ${r.passengerRender?.triangles ?? '—'} | ${r.jsHeapMB ?? '—'} | ${ld} |`);
    console.log(`| | | R | ${r.researcher.avgFps} | — / ${r.researcher.p95Ms} / — / ${r.researcher.maxMs} | ${r.researcherRender?.calls ?? '—'} | ${r.researcherRender?.triangles ?? '—'} | — | |`);
  }
  if (!j.results.some((r) => r.frameStats?.passenger)) continue;
  console.log('\nComplete frames (all passes), separately: presentation interval, CPU time, GPU time; frame maxima of calls and triangles\n');
  console.log('| Config | Run | View | Frames | Presentation p50/p95/p99/max (ms) | CPU p50/p95/p99/max (ms) | GPU p50/p95/p99/max (ms) | GPU samples (disjoint) | Calls p50/max | Tris p50/max |');
  console.log('|---|---|---|---|---|---|---|---|---|---|');
  for (const r of j.results) for (const [v, s] of [['P', r.frameStats?.passenger], ['R', r.frameStats?.researcher]] as const) {
    if (!s) continue;
    const q = (d: Dist) => `${f(d, 'p50')} / ${f(d, 'p95')} / ${f(d, 'p99')} / ${f(d, 'max')}`;
    console.log(`| ${v === 'P' ? r.config : ''} | ${v === 'P' ? r.run : ''} | ${v} | ${s.frames} | ${q(s.presentMs)} | ${q(s.cpuMs)} | ${s.gpuMs ? q(s.gpuMs) : 'not available'} | ${s.gpuSamples} (${s.gpuDisjointDiscarded}) | ${f(s.calls, 'p50')} / ${f(s.calls, 'max')} | ${f(s.triangles, 'p50')} / ${f(s.triangles, 'max')} |`);
  }
}
