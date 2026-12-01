// Procedural guide-robot archetype. Pure three.js, no DOM. Y up, metres.
import * as THREE from 'three';

export function buildRobot(p) {
  const g = new THREE.Group();
  g.name = 'GuideRobotArchetype';
  const body = new THREE.MeshStandardMaterial({ color: p.bodyColor, roughness: 0.6, metalness: 0.05 });
  const accent = new THREE.MeshStandardMaterial({ color: p.accentColor, roughness: 0.4 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2b2f36', roughness: 0.8 });
  const screen = new THREE.MeshStandardMaterial({ color: p.screenColor, roughness: 0.2, emissive: '#1b2a44', emissiveIntensity: 0.6 });

  const r = Math.min(p.width, p.depth) / 2;

  // Base (drive unit): low cylinder + rubber bumper ring
  const base = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.95, p.baseHeight, 32), dark);
  base.name = 'base'; base.position.y = p.baseHeight / 2; g.add(base);
  const bumper = new THREE.Mesh(new THREE.TorusGeometry(r - 0.025, 0.025, 10, 32), accent); // outer edge = r
  bumper.name = 'bumper'; bumper.rotation.x = Math.PI / 2; bumper.position.y = p.baseHeight * 0.35; g.add(bumper);

  // Body: tapered cylinder from base top to head bottom
  const headY = p.height - p.headRadius;            // head centre
  const bodyBottom = p.baseHeight;
  const bodyTop = headY - p.headRadius * 0.6;
  const bodyH = bodyTop - bodyBottom;
  const bodyMesh = new THREE.Mesh(new THREE.CylinderGeometry(r * p.bodyTaper, r, bodyH, 32), body);
  bodyMesh.name = 'body'; bodyMesh.position.y = bodyBottom + bodyH / 2; g.add(bodyMesh);

  // Front screen (touch display) slightly proud of the body surface
  const scr = new THREE.Mesh(new THREE.BoxGeometry(p.screenWidth, p.screenHeight, 0.02), screen);
  scr.name = 'screen';
  const tAt = (p.screenCenterHeight - bodyBottom) / bodyH;
  const rAtScreen = r + (r * p.bodyTaper - r) * tAt;
  scr.position.set(0, p.screenCenterHeight, rAtScreen * 0.92);
  g.add(scr);
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(p.screenWidth + 0.03, p.screenHeight + 0.03, 0.012), dark);
  bezel.name = 'bezel'; bezel.position.set(0, p.screenCenterHeight, rAtScreen * 0.92 - 0.006); g.add(bezel);

  // Head: sphere with a light ring (status indicator)
  const head = new THREE.Mesh(new THREE.SphereGeometry(p.headRadius, 32, 24), body);
  head.name = 'head'; head.position.y = headY; g.add(head);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(p.headRadius * 0.9, 0.012, 8, 40), accent);
  ring.name = 'statusRing'; ring.rotation.x = Math.PI / 2; ring.position.y = headY - p.headRadius * 0.2; g.add(ring);

  // Sensor placeholders: front "eyes" band (represents a generic forward sensor; not a claim about the real robot)
  const band = new THREE.Mesh(new THREE.BoxGeometry(p.headRadius * 1.2, 0.03, 0.02), dark);
  band.name = 'sensorBand'; band.position.set(0, headY + 0.02, p.headRadius * 0.95); g.add(band);

  // Forward marker (helps reading heading in top-down views)
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.1, 12), accent);
  arrow.name = 'headingMarker'; arrow.rotation.x = Math.PI / 2; arrow.position.set(0, p.baseHeight + 0.03, r - 0.08); g.add(arrow); // inside footprint

  return g;
}
