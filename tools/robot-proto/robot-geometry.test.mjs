import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildRobot } from './robot-geometry.mjs';

const params = JSON.parse(readFileSync(new URL('./robot-params.json', import.meta.url), 'utf8'));

test('bounding box matches the parameter envelope (±2 cm) and sits on the floor', () => {
  const box = new THREE.Box3().setFromObject(buildRobot(params));
  const s = new THREE.Vector3(); box.getSize(s);
  assert.ok(Math.abs(s.y - params.height) < 0.02, `height ${s.y}`);
  assert.ok(s.x <= params.width + 0.02 && s.z <= params.depth + 0.02, `footprint ${s.x} x ${s.z}`);
  assert.ok(Math.abs(box.min.y) < 1e-6, 'base must rest on y=0');
});

test('changing height moves the screen and head accordingly', () => {
  const tall = buildRobot({ ...params, height: 1.6, screenCenterHeight: 1.25 });
  const head = tall.getObjectByName('head');
  const screen = tall.getObjectByName('screen');
  assert.ok(head.position.y > 1.4);
  assert.ok(Math.abs(screen.position.y - 1.25) < 1e-9);
});

test('screen and heading marker are on the forward (+Z) side and inside the footprint', () => {
  const r = buildRobot(params);
  const halfFootprint = Math.min(params.width, params.depth) / 2;
  const screen = r.getObjectByName('screen');
  const marker = r.getObjectByName('headingMarker');
  assert.ok(screen.position.z > 0 && screen.position.z + 0.01 <= halfFootprint);
  assert.ok(marker.position.z > 0 && marker.position.z + 0.05 <= halfFootprint);
});
