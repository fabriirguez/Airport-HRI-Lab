// Procedural guide-robot archetype (ported from tools/robot-proto/robot-geometry.mjs). Schematic representation: it is
// NOT the design of the real Incheon robot (D-005). Local frame: Y up, +Z forward, pivot on the floor.
import * as THREE from 'three';
import type { RobotLook } from '../../data/mission.ts';

export interface RobotParts { group: THREE.Group; statusRing: THREE.Mesh; screen: THREE.Mesh }
export function buildRobot(p: RobotLook): RobotParts {
  const g = new THREE.Group(); g.name = 'GuideRobotArchetype';
  const body = new THREE.MeshStandardMaterial({ color: p.bodyColor, roughness: 0.55, metalness: 0.05 });
  const accent = new THREE.MeshStandardMaterial({ color: p.accentColor, roughness: 0.4, emissive: p.accentColor, emissiveIntensity: 0.4 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2b2f36', roughness: 0.8 });
  const screenMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const r = Math.min(p.width, p.depth) / 2;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.95, p.baseHeight, 32), dark); base.position.y = p.baseHeight / 2; g.add(base);
  const bumper = new THREE.Mesh(new THREE.TorusGeometry(r - 0.025, 0.025, 10, 32), accent); bumper.rotation.x = Math.PI / 2; bumper.position.y = p.baseHeight * 0.35; g.add(bumper);
  const headY = p.height - p.headRadius, bodyBottom = p.baseHeight, bodyTop = headY - p.headRadius * 0.6, bodyH = bodyTop - bodyBottom;
  const bodyMesh = new THREE.Mesh(new THREE.CylinderGeometry(r * p.bodyTaper, r, bodyH, 32), body); bodyMesh.position.y = bodyBottom + bodyH / 2; g.add(bodyMesh);
  // The screen follows the body taper: tilted back by the cone angle and placed just outside the surface at its centre,
  // so neither its lower nor its upper edge intersects the body.
  const tAt = (p.screenCenterHeight - bodyBottom) / bodyH, rAt = r + (r * p.bodyTaper - r) * tAt;
  const tilt = Math.atan((r - r * p.bodyTaper) / bodyH);
  const panel = new THREE.Group(); panel.position.set(0, p.screenCenterHeight, rAt + 0.012); panel.rotation.x = -tilt; g.add(panel);
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(p.screenWidth + 0.03, p.screenHeight + 0.03, 0.012), dark); panel.add(bezel);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(p.screenWidth, p.screenHeight), screenMat); screen.name = 'screen'; screen.position.z = 0.007; panel.add(screen);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(r * p.bodyTaper * 0.98, r * p.bodyTaper * 0.98, 0.06, 32), new THREE.MeshStandardMaterial({ color: '#9aa1aa', roughness: 0.6 })); neck.position.y = bodyTop - 0.02; g.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(p.headRadius, 32, 24), body); head.position.y = headY; g.add(head);
  const face = new THREE.Mesh(new THREE.SphereGeometry(p.headRadius * 1.005, 32, 16, -0.6, 1.2, 1.05, 0.75), new THREE.MeshStandardMaterial({ color: '#11151b', roughness: 0.15, metalness: 0.2 }));
  face.position.y = headY; face.rotation.y = 0; g.add(face);
  const statusRing = new THREE.Mesh(new THREE.TorusGeometry(p.headRadius * 0.92, 0.014, 8, 40), accent.clone()); statusRing.rotation.x = Math.PI / 2; statusRing.position.y = headY - p.headRadius * 0.45; g.add(statusRing);
  return { group: g, statusRing, screen };
}
