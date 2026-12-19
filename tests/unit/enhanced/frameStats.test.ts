// Enhanced G.1: complete-frame statistics (Master Plan v1.0 §5.8, §8.3; Codex F-3).
import { describe, it, expect } from 'vitest';
import { dist, FrameStats } from '../../../src/scene/enhanced/frameStats.ts';

describe('frame statistics', () => {
  it('uses the same percentile definition as the v1.0 benchmark (sorted[floor(p·n)])', () => {
    const d = dist(Array.from({ length: 100 }, (_, i) => i + 1))!;
    expect(d).toMatchObject({ n: 100, max: 100, p50: 51, p95: 96, p99: 100 });
  });
  it('keeps the maximum FRAME, not the maximum of per-second samples', () => {
    const s = new FrameStats();
    // 60 frames per second for 3 s; one frame with 99 calls in the middle of second 1
    for (let i = 0; i < 180; i++) s.add(i * (1000 / 60), 1, i === 75 ? 99 : 30, i === 75 ? 50_000 : 10_000);
    const snap = s.snapshot();
    expect(snap.frames).toBe(180);
    expect(snap.calls!.max).toBe(99); expect(snap.triangles!.max).toBe(50_000);
    expect(snap.perSecond.find((x) => x.s === 1)!.maxCalls).toBe(99);
    expect(snap.perSecond.find((x) => x.s === 0)!.maxCalls).toBe(30);
    expect(snap.presentMs!.p50).toBeCloseTo(1000 / 60, 3);
  });
  it('separates presentation, CPU and GPU, and reports GPU as absent when no timer exists', () => {
    const s = new FrameStats();
    s.add(0, 2, 10, 100); s.add(16.7, 3, 10, 100); s.add(33.4, 4, 10, 100);
    const snap = s.snapshot();
    expect(snap.presentMs!.n).toBe(2); expect(snap.cpuMs!.max).toBe(4); expect(snap.gpuMs).toBeNull();
    s.addGpu(16.7, 1.25); expect(s.snapshot().gpuMs!.max).toBe(1.25);
  });
});
