// Wraps static scene content and replaces its meshes by a few merged batches after mounting (M-7, researcher view).
// The children stay mounted (hidden), so <Terminal> remains the single source of geometry.
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import type * as THREE from 'three';
import { batchStatic } from './staticBatch.ts';
export function StaticBatch({ children }: { children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    const root = ref.current!;
    const result = batchStatic(root);
    root.add(result.group);
    root.userData['batchStats'] = result.stats;
    // read-only hook for the M-7 checks (like window.__hriRenderInfo)
    const w = window as unknown as { __hriBatchStats?: () => unknown };
    w.__hriBatchStats = () => result.stats;
    return () => { result.dispose(); delete root.userData['batchStats']; delete w.__hriBatchStats; };
  }, []);
  return <group ref={ref} name="static-batch">{children}</group>;
}
