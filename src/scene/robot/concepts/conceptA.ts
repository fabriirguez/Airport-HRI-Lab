// Concept A · «Faro» (beacon). Own design (D-024). Slim column with a tilted lectern screen, a physical help button,
// a mast with a light beacon at ~1.8 m to be spotted over people during the escort, a rear "follow me" display and a
// floor halo on arrival. Local frame: Y up, +Z forward, pivot on the floor. All dimensions are design assumptions.
import * as THREE from 'three';
import { type ConceptRobot, type ConceptState, named, setLight, setScreen } from './common.ts';

export const A_PALETTE = { body: '#ece8df', base: '#2b3038', accent: '#00a7a0', arrive: '#3bb273', screenBg: '#0f1a1f', ink: '#ffffff' };
export const A_DIMENSIONS = { footprintDiameter: 0.54, columnTop: 0.95, screenCentre: 1.06, helpButton: 0.82, beacon: 1.8, rearDisplayCentre: 0.76 };

export function buildConceptA(): ConceptRobot {
  const P = A_PALETTE, g = new THREE.Group(); g.name = 'ConceptA-Faro';
  const std = (color: string, rough = 0.5, metal = 0.05) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
  const glow = (color: string) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.6, roughness: 0.3 });
  const add = (name: string, geo: THREE.BufferGeometry, mat: THREE.Material, pos: [number, number, number], rot?: [number, number, number], scale?: [number, number, number]) => {
    const m = new THREE.Mesh(geo, mat); m.name = name; m.position.set(...pos); if (rot) m.rotation.set(...rot); if (scale) m.scale.set(...scale); g.add(m); return m;
  };
  add('base', new THREE.CylinderGeometry(0.27, 0.27, 0.16, 40), std(P.base, 0.8), [0, 0.08, 0]);
  add('bumper', new THREE.TorusGeometry(0.255, 0.018, 8, 40), std('#4a515c', 0.7), [0, 0.05, 0], [Math.PI / 2, 0, 0]);
  // column (elliptical section) from the base to 0.95 m
  add('body', new THREE.CylinderGeometry(0.17, 0.23, 0.79, 40), std(P.body), [0, 0.555, 0], undefined, [1, 1, 0.86]);
  add('shoulder', new THREE.CylinderGeometry(0.12, 0.17, 0.06, 40), std(P.body), [0, 0.98, 0], undefined, [1, 1, 0.86]);
  // lectern on top of the column: tilted touch screen (landscape) at ~1.06 m
  const lectern = new THREE.Group(); lectern.position.set(0, A_DIMENSIONS.screenCentre, 0.04); lectern.rotation.x = -0.6; g.add(lectern);
  const shell = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.25, 0.05), std(P.base, 0.6)); shell.name = 'lectern'; lectern.add(shell);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.215), new THREE.MeshBasicMaterial({ color: P.screenBg })); screen.name = 'frontScreen'; screen.position.z = 0.027; lectern.add(screen);
  // physical help button with a light ring on the front of the column, below the lectern
  add('helpButton', new THREE.CylinderGeometry(0.042, 0.042, 0.025, 28), std('#ffffff', 0.3), [0, A_DIMENSIONS.helpButton, 0.17], [Math.PI / 2, 0, 0]);
  add('helpRing', new THREE.TorusGeometry(0.056, 0.01, 8, 32), glow(P.accent), [0, A_DIMENSIONS.helpButton, 0.166]);
  add('statusLine', new THREE.BoxGeometry(0.014, 0.4, 0.01), glow(P.accent), [0, 0.42, 0.19]);
  // mast + beacon (visible over people during the escort)
  add('mast', new THREE.CylinderGeometry(0.016, 0.02, 0.8, 12), std(P.base, 0.5, 0.4), [0, 1.35, -0.08]);
  add('beacon', new THREE.CylinderGeometry(0.07, 0.07, 0.1, 32), glow(P.accent), [0, A_DIMENSIONS.beacon, -0.08]);
  add('beaconCap', new THREE.CylinderGeometry(0.075, 0.075, 0.015, 32), std(P.base, 0.4, 0.3), [0, A_DIMENSIONS.beacon + 0.058, -0.08]);
  // rear "follow me" display (portrait) on the back of the body
  add('rearDisplay', new THREE.PlaneGeometry(0.24, 0.3), new THREE.MeshBasicMaterial({ color: P.screenBg }), [0, A_DIMENSIONS.rearDisplayCentre, -0.181], [0, Math.PI, 0]);
  // floor halo shown on arrival
  const halo = add('arrivalHalo', new THREE.RingGeometry(0.5, 0.62, 64), glow(P.arrive), [0, 0.012, 0], [-Math.PI / 2, 0, 0]);
  (halo.material as THREE.MeshStandardMaterial).transparent = true; (halo.material as THREE.MeshStandardMaterial).opacity = 0.85;

  const robot: ConceptRobot = { id: 'A', name: 'Faro', group: g, state: 'idle', setState(requested: ConceptState, dest = 'A') {
    robot.state = requested;
    const state: ConceptState = requested === 'paused' || requested === 'waiting' || requested === 'follow_wait' || requested === 'blocked' ? 'guiding' : requested; // A is a record only
    const front = named(g, 'frontScreen'), rear = named(g, 'rearDisplay');
    const base = { bg: P.screenBg, fg: P.ink, accent: P.accent };
    setLight(named(g, 'beacon'), state === 'arrived' ? P.arrive : state === 'idle' ? '#cfe9e7' : P.accent, state === 'idle' ? 0.25 : 1.2);
    setLight(named(g, 'helpRing'), P.accent, state === 'idle' || state === 'help' ? 1.4 : 0.15);
    setLight(named(g, 'statusLine'), state === 'arrived' ? P.arrive : P.accent, state === 'guiding' || state === 'arrived' ? 1.1 : 0.2);
    named(g, 'arrivalHalo').visible = state === 'arrived';
    if (state === 'idle') { setScreen(front, { ...base, title: '¿Necesitas ayuda?', sub: 'Toca la pantalla o pulsa el botón' }); setScreen(rear, { ...base, title: 'Asistente de guía', sub: 'Airport HRI Lab' }); }
    if (state === 'help') { setScreen(front, { ...base, title: '¿A qué mostrador vas?', buttons: [`Mostrador ${dest}`, 'Otro destino'] }); setScreen(rear, { ...base, title: 'Atendiendo', sub: 'Un momento' }); }
    if (state === 'guiding') { setScreen(front, { ...base, title: `Vamos al Mostrador ${dest}`, sub: 'Pulsa el botón para parar' }); setScreen(rear, { ...base, title: 'Sígueme', big: dest, sub: `Mostrador ${dest}` }); }
    if (state === 'arrived') { setScreen(front, { ...base, accent: P.arrive, title: `Has llegado · Mostrador ${dest}`, check: true, sub: 'Espera en la zona marcada' }); setScreen(rear, { ...base, accent: P.arrive, title: 'Llegada', big: dest }); }
  } };
  robot.setState('idle');
  return robot;
}
