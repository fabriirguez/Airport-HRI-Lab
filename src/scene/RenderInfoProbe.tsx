// Read-only probe for the performance rehearsal (M-9): exposes the last frame's draw calls, triangles and GPU resources
// the drawing-buffer size and which robot model (and look) is in the scene. It changes nothing in the scene.
import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
export function RenderInfoProbe({ name }: { name: 'passenger' | 'researcher' }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const w = window as unknown as { __hriRenderInfo?: Record<string, () => unknown> };
    w.__hriRenderInfo = { ...(w.__hriRenderInfo ?? {}), [name]: () => ({
      calls: gl.info.render.calls, triangles: gl.info.render.triangles, lines: gl.info.render.lines,
      geometries: gl.info.memory.geometries, textures: gl.info.memory.textures,
      bufferWidth: gl.domElement.width, bufferHeight: gl.domElement.height, pixelRatio: gl.getPixelRatio(),
      robot: robotInScene(),
    }) };
    function robotInScene() {
      let found: { model: string; look: unknown } | null = null;
      scene.traverse((o) => { if (!found && o.name.startsWith('Concept')) found = { model: o.name, look: o.userData['look'] ?? null }; });
      return found;
    }
  }, [gl, scene, name]);
  return null;
}
