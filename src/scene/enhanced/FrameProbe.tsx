// Read-only complete-frame probe (Master Plan v1.0 §5.8; Codex F-3). Mounted only when the URL asks for it (`?probe=frame`)
// or by the Enhanced development views, so the default Academic (legacy) page behaves exactly as v1.0.
// While mounted: renderer.info.autoReset = false and the counters are reset once per frame, before the first pass, and read
// after the last one (R3F addEffect / addAfterEffect wrap every rAF tick without taking over rendering, unlike a positive
// useFrame priority). It exposes window.__hriFrameStats[name] = { snapshot(), reset() } and changes nothing in the scene.
import { useEffect } from 'react';
import { addAfterEffect, addEffect, useThree } from '@react-three/fiber';
import type * as THREE from 'three';
import { FrameStats, GpuTimer } from './frameStats.ts';

export const frameProbeRequested = (search: string): boolean => new URLSearchParams(search).get('probe') === 'frame';

/** Bytes of the textures and geometries reachable from the scene (estimate: RGBA8 + full mip chain for uncompressed images). */
export function memoryEstimate(scene: THREE.Object3D) {
  const geos = new Set<THREE.BufferGeometry>(), texs = new Set<THREE.Texture>();
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    geos.add(m.geometry);
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) for (const v of Object.values(mat as unknown as Record<string, unknown>)) if (v && (v as THREE.Texture).isTexture) texs.add(v as THREE.Texture);
  });
  let geometryBytes = 0, textureBytes = 0;
  for (const g of geos) { for (const a of Object.values(g.attributes)) geometryBytes += ((a as THREE.BufferAttribute).array?.byteLength ?? 0); if (g.index) geometryBytes += g.index.array.byteLength; }
  for (const t of texs) { const img = t.image as { width?: number; height?: number } | undefined; if (img?.width && img.height) textureBytes += Math.round(img.width * img.height * 4 * (t.generateMipmaps ? 4 / 3 : 1)); }
  return { geometries: geos.size, textures: texs.size, geometryBytes, textureBytes, note: 'estimate from the scene graph: uncompressed RGBA8 textures with mipmaps; compressed formats are counted when they exist (G.2)' };
}

export function FrameProbe({ name }: { name: string }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const stats = new FrameStats();
    const timer = new GpuTimer(gl.getContext());
    const previous = gl.info.autoReset;
    gl.info.autoReset = false;
    let cpuStart = 0, frameT = 0;
    const offBefore = addEffect((t) => {
      timer.poll((ts, ms) => stats.addGpu(ts, ms), () => { stats.disjoint++; });
      frameT = t; cpuStart = performance.now();
      gl.info.reset();
      timer.begin(t);
    });
    const offAfter = addAfterEffect(() => {
      timer.end();
      stats.add(frameT, performance.now() - cpuStart, gl.info.render.calls, gl.info.render.triangles);
    });
    const w = window as unknown as { __hriFrameStats?: Record<string, unknown> };
    w.__hriFrameStats = { ...(w.__hriFrameStats ?? {}), [name]: {
      snapshot: () => ({ ...stats.snapshot(), gpuTimer: { available: timer.available, extension: timer.available ? 'EXT_disjoint_timer_query_webgl2' : null }, programs: gl.info.programs?.length ?? null, memory: { renderer: { ...gl.info.memory }, ...memoryEstimate(scene) }, pixelRatio: gl.getPixelRatio(), buffer: [gl.domElement.width, gl.domElement.height] }),
      reset: () => stats.reset(),
    } };
    return () => {
      offBefore(); offAfter(); timer.dispose(); gl.info.autoReset = previous;
      const ww = window as unknown as { __hriFrameStats?: Record<string, unknown> };
      if (ww.__hriFrameStats) delete ww.__hriFrameStats[name];
    };
  }, [gl, scene, name]);
  return null;
}
