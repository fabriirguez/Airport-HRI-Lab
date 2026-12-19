// Complete-frame statistics (Master Plan v1.0 §5.8, §8.3; Codex F-3). Pure aggregation, Node-testable; the WebGL parts
// (GPU timer) are isolated in GpuTimer and only run in a browser.
// A visual frame = everything rendered between two presentations: the probe resets renderer.info at the start of the frame
// and reads it after the last pass, so calls/triangles cover every pass. Per frame it records the presentation interval
// (rAF to rAF: bounded by the display refresh, NOT the hardware's capacity), the CPU time of the frame (JS + command
// submission) and, where EXT_disjoint_timer_query_webgl2 exists, the GPU time of all its passes.

export interface FrameSample { t: number; presentMs: number | null; cpuMs: number; calls: number; triangles: number }
export interface Dist { n: number; max: number; p50: number; p95: number; p99: number; mean: number }
export interface SecondAgg { s: number; frames: number; maxPresentMs: number | null; maxCpuMs: number; maxGpuMs: number | null; maxCalls: number; maxTriangles: number }

/** Percentile as in tools/bench/defense-rehearsal.ts (sorted[floor(p·n)], clamped), so the numbers stay comparable. */
export function dist(values: number[]): Dist | null {
  if (!values.length) return null;
  const d = [...values].sort((a, b) => a - b), n = d.length;
  const at = (p: number) => d[Math.min(n - 1, Math.floor(p * n))]!;
  const r = (x: number) => Math.round(x * 1000) / 1000;
  return { n, max: r(d[n - 1]!), p50: r(at(0.5)), p95: r(at(0.95)), p99: r(at(0.99)), mean: r(d.reduce((a, b) => a + b, 0) / n) };
}

export class FrameStats {
  private samples: FrameSample[] = [];
  private gpu: Array<{ t: number; ms: number }> = [];
  private lastT: number | null = null;
  private t0: number | null = null;
  disjoint = 0;
  private readonly cap: number;
  constructor(cap = 60_000) { this.cap = cap; }
  /** one complete frame; t = rAF timestamp (ms) */
  add(t: number, cpuMs: number, calls: number, triangles: number): void {
    if (this.t0 === null) this.t0 = t;
    const presentMs = this.lastT === null ? null : t - this.lastT;
    this.lastT = t;
    if (this.samples.length < this.cap) this.samples.push({ t, presentMs, cpuMs, calls, triangles });
  }
  addGpu(t: number, ms: number): void { if (this.gpu.length < this.cap) this.gpu.push({ t, ms }); }
  reset(): void { this.samples = []; this.gpu = []; this.lastT = null; this.t0 = null; this.disjoint = 0; }
  snapshot() {
    const s = this.samples, present = s.map((x) => x.presentMs).filter((x): x is number => x !== null);
    const t0 = this.t0 ?? 0, perSecond = new Map<number, SecondAgg>();
    for (const x of s) {
      const k = Math.floor((x.t - t0) / 1000);
      const a = perSecond.get(k) ?? { s: k, frames: 0, maxPresentMs: null, maxCpuMs: 0, maxGpuMs: null, maxCalls: 0, maxTriangles: 0 };
      a.frames++; a.maxCpuMs = Math.max(a.maxCpuMs, x.cpuMs); a.maxCalls = Math.max(a.maxCalls, x.calls); a.maxTriangles = Math.max(a.maxTriangles, x.triangles);
      if (x.presentMs !== null) a.maxPresentMs = Math.max(a.maxPresentMs ?? 0, x.presentMs);
      perSecond.set(k, a);
    }
    for (const g of this.gpu) { const a = perSecond.get(Math.floor((g.t - t0) / 1000)); if (a) a.maxGpuMs = Math.max(a.maxGpuMs ?? 0, g.ms); }
    const round = (a: SecondAgg): SecondAgg => ({ ...a, maxPresentMs: a.maxPresentMs === null ? null : Math.round(a.maxPresentMs * 100) / 100, maxCpuMs: Math.round(a.maxCpuMs * 100) / 100, maxGpuMs: a.maxGpuMs === null ? null : Math.round(a.maxGpuMs * 100) / 100 });
    return {
      frames: s.length,
      durationMs: s.length > 1 ? Math.round(s[s.length - 1]!.t - s[0]!.t) : 0,
      presentMs: dist(present), cpuMs: dist(s.map((x) => x.cpuMs)), gpuMs: dist(this.gpu.map((g) => g.ms)),
      calls: dist(s.map((x) => x.calls)), triangles: dist(s.map((x) => x.triangles)),
      presentOver33: present.filter((x) => x > 33.4).length, presentOver50: present.filter((x) => x > 50).length,
      gpuSamples: this.gpu.length, gpuDisjointDiscarded: this.disjoint,
      perSecond: [...perSecond.values()].sort((a, b) => a.s - b.s).map(round),
    };
  }
}
export type FrameSnapshot = ReturnType<FrameStats['snapshot']>;

type TimerExt = { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number };
/** GPU time of a whole frame with EXT_disjoint_timer_query_webgl2 (one query around all passes; results read later). */
export class GpuTimer {
  readonly available: boolean;
  private readonly ext: TimerExt | null;
  private active: { q: WebGLQuery; t: number } | null = null;
  private pending: Array<{ q: WebGLQuery; t: number }> = [];
  private readonly gl: WebGL2RenderingContext | WebGLRenderingContext;
  constructor(gl: WebGL2RenderingContext | WebGLRenderingContext) {
    this.gl = gl;
    const isGl2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
    this.ext = isGl2 ? (gl.getExtension('EXT_disjoint_timer_query_webgl2') as TimerExt | null) : null;
    this.available = Boolean(this.ext);
  }
  begin(t: number): void {
    if (!this.ext || this.active || this.pending.length > 8) return;
    const g = this.gl as WebGL2RenderingContext, q = g.createQuery();
    if (!q) return;
    g.beginQuery(this.ext.TIME_ELAPSED_EXT, q); this.active = { q, t };
  }
  end(): void {
    if (!this.ext || !this.active) return;
    (this.gl as WebGL2RenderingContext).endQuery(this.ext.TIME_ELAPSED_EXT); this.pending.push(this.active); this.active = null;
  }
  /** Reads finished queries; disjoint results (the GPU timer was disturbed) are discarded and counted. */
  poll(onResult: (t: number, ms: number) => void, onDisjoint: () => void): void {
    if (!this.ext) return;
    const g = this.gl as WebGL2RenderingContext;
    const disjoint = Boolean(g.getParameter(this.ext.GPU_DISJOINT_EXT));
    while (this.pending.length) {
      const p = this.pending[0]!;
      if (!g.getQueryParameter(p.q, g.QUERY_RESULT_AVAILABLE)) break;
      this.pending.shift();
      if (disjoint) onDisjoint(); else onResult(p.t, Number(g.getQueryParameter(p.q, g.QUERY_RESULT)) / 1e6);
      g.deleteQuery(p.q);
    }
  }
  dispose(): void { const g = this.gl as WebGL2RenderingContext; for (const p of this.pending) g.deleteQuery(p.q); if (this.active) g.deleteQuery(this.active.q); this.pending = []; this.active = null; }
}
