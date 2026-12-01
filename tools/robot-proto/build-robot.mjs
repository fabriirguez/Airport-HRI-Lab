// Builds the procedural robot archetype from robot-params.json and writes robot-proto.glb.
// Runs in Node (no DOM). The same build function is intended to be ported to src/scene/robot in Phase 2.
import { readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { buildRobot } from './robot-geometry.mjs';

// Minimal browser shims needed by GLTFExporter in Node.
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class {
    readAsArrayBuffer(blob) { blob.arrayBuffer().then((b) => { this.result = b; this.onloadend?.(); }); }
    readAsDataURL(blob) { blob.arrayBuffer().then((b) => { this.result = 'data:application/octet-stream;base64,' + Buffer.from(b).toString('base64'); this.onloadend?.(); }); }
  };
}

const params = JSON.parse(readFileSync(new URL('./robot-params.json', import.meta.url), 'utf8'));
const robot = buildRobot(params);

// Report metrics
const box = new THREE.Box3().setFromObject(robot);
const size = new THREE.Vector3(); box.getSize(size);
let triangles = 0, meshes = 0;
robot.traverse((o) => { if (o.isMesh) { meshes++; const g = o.geometry; triangles += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
console.log(JSON.stringify({ bbox: { x: +size.x.toFixed(3), y: +size.y.toFixed(3), z: +size.z.toFixed(3) }, minY: +box.min.y.toFixed(3), meshes, triangles }, null, 2));

const exporter = new GLTFExporter();
const glb = await exporter.parseAsync(robot, { binary: true });
const out = new URL('./robot-proto.glb', import.meta.url);
writeFileSync(out, Buffer.from(glb));
console.log('written', out.pathname, Buffer.from(glb).byteLength, 'bytes');
