// B3 · Geometry-only GLB exports in Node (deterministic, reproducibility class 'geometric'): every modelled part visible,
// materials with their base colours, no canvas textures (they need a browser: see browser.ts).
// Usage: node --no-warnings tools/docs/robot/export-glb.ts
import { mkdirSync, writeFileSync } from 'node:fs';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { abs } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';
import { buildModel, modelInfo, type ModelId } from './models.ts';

// Minimal browser shim needed by GLTFExporter in Node (same as tools/robot-proto/build-robot.mjs).
if (typeof (globalThis as { FileReader?: unknown }).FileReader === 'undefined') {
  (globalThis as unknown as { FileReader: unknown }).FileReader = class {
    result: unknown; onloadend?: () => void;
    readAsArrayBuffer(blob: Blob) { void blob.arrayBuffer().then((b) => { this.result = b; this.onloadend?.(); }); }
    readAsDataURL(blob: Blob) { void blob.arrayBuffer().then((b) => { this.result = 'data:application/octet-stream;base64,' + Buffer.from(b).toString('base64'); this.onloadend?.(); }); }
  };
}

export const MODELS_DIR = 'docs/technical/models/robot';
const OUT: Array<[ModelId, string]> = [['companero', 'companero_geometry.glb'], ['provisional', 'provisional_8a91a40.glb'], ['faro', 'faro_geometry.glb']];

mkdirSync(abs(MODELS_DIR), { recursive: true });
for (const [id, file] of OUT) {
  const { group } = await buildModel(id);
  group.traverse((o) => { o.visible = true; });
  const glb = await new GLTFExporter().parseAsync(group, { binary: true, onlyVisible: false });
  const path = `${MODELS_DIR}/${file}`;
  writeFileSync(abs(path), Buffer.from(glb as ArrayBuffer));
  record(path, {
    format: 'glb', reproducibility: 'geometric', command: 'node --no-warnings tools/docs/robot/export-glb.ts', units: 'm', axes: 'glTF 2.0: +Y up, +Z forward (front of the robot), metres', variant: `${id} · todas las piezas visibles · sin texturas`,
    sources: id === 'provisional' ? [{ path: 'src/scene/robot/buildRobot.ts', ref: '8a91a40' }, { path: 'src/data/robot/robot-params.json', ref: '8a91a40' }, 'tools/docs/robot/export-glb.ts'] : [...modelInfo(id).files, 'tools/docs/robot/export-glb.ts'],
    limitations: ['Sin texturas canvas (pantallas, rótulo y banderín con su color base): ver las variantes por estado exportadas en el navegador.', ...(id === 'provisional' ? ['La textura de pantalla de 8a91a40 se dibujaba en el componente React Actors.tsx y no forma parte del constructor: no se exporta.'] : [])],
  });
  console.log(`${path} · ${(glb as ArrayBuffer).byteLength} bytes`);
}
