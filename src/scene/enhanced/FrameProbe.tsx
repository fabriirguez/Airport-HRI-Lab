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

/** Bytes of the textures and geometries DRAWN by the scene (estimate: RGBA8 + full mip chain for uncompressed images).
 *  G.6: only visible meshes count — objects kept hidden (the originals that <StaticBatch> merged, the v1.0 objects the
 *  Enhanced kit replaces) are never drawn, so their buffers and textures are never uploaded; `allMeshes` keeps the former
 *  whole-graph figure for comparison with the G.2–G.5 evidence. */
export function memoryEstimate(scene: THREE.Object3D) {
  const count = (visibleOnly: boolean) => {
    const geos = new Set<THREE.BufferGeometry>(), texs = new Set<THREE.Texture>();
    const visit = (o: THREE.Object3D) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      geos.add(m.geometry);
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) for (const v of Object.values(mat as unknown as Record<string, unknown>)) if (v && (v as THREE.Texture).isTexture) texs.add(v as THREE.Texture);
    };
    if (visibleOnly) scene.traverseVisible(visit); else scene.traverse(visit);
    let geometryBytes = 0, textureBytes = 0;
    for (const g of geos) { for (const a of Object.values(g.attributes)) geometryBytes += ((a as THREE.BufferAttribute).array?.byteLength ?? 0); if (g.index) geometryBytes += g.index.array.byteLength; }
    const sized = [...texs].map((t) => { const img = t.image as { width?: number; height?: number } | undefined; return { name: t.name || t.uuid.slice(0, 8), w: img?.width ?? 0, h: img?.height ?? 0, bytes: img?.width && img.height ? Math.round(img.width * img.height * 4 * (t.generateMipmaps ? 4 / 3 : 1)) : 0 }; });
    for (const t of sized) textureBytes += t.bytes;
    return { geometries: geos.size, textures: texs.size, geometryBytes, textureBytes, largest: sized.sort((x, y) => y.bytes - x.bytes).slice(0, 6) };
  };
  const visible = count(true), all = count(false);
  return { geometries: visible.geometries, textures: visible.textures, geometryBytes: visible.geometryBytes, textureBytes: visible.textureBytes, largestTextures: visible.largest, allMeshes: { geometries: all.geometries, textures: all.textures, geometryBytes: all.geometryBytes, textureBytes: all.textureBytes }, note: 'estimate from the visible scene graph: uncompressed RGBA8 textures with mipmaps; compressed formats are counted when they exist (G.2); allMeshes = whole graph including hidden objects (G.2–G.5 figure)' };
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
