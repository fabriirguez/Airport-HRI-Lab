// Concept B · «Compañero» (companion). Own design (D-024). Low rounded body with a 360° light band, a landscape screen
// with a help grip below it, a rear screen, and a tall pennant with the destination letter to be identified during the
// escort. Local frame: Y up, +Z forward, pivot on the floor. All dimensions are design assumptions.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { type ConceptRobot, type ConceptState, type LookDetail, named, setLight, setScreen } from './common.ts';

// button: fill of the on-screen buttons — #c23f25 gives 5.21:1 with white (block 8, approved by Work; #ff6a4d gave 2.83:1)
export const B_PALETTE = { body: '#f6f3ec', base: '#30343b', accent: '#ff6a4d', button: '#c23f25', arrive: '#3bb273', paused: '#f2b134', screenBg: '#1d1f24', ink: '#ffffff' };
export const B_DIMENSIONS = { width: 0.48, depth: 0.42, bodyTop: 1.24, screenCentre: 1.03, helpGrip: 0.86, band: 0.68, pennantTop: 1.95, rearScreenCentre: 1.0 };

function labelTexture(text: string, bg: string, fg: string): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = 512; c.height = 104; const x = c.getContext('2d')!;
  x.fillStyle = bg; x.fillRect(0, 0, 512, 104); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
  // the font shrinks so that a longer label («PIDE AYUDA HABLANDO», C09) fits the plate with a margin
  let px = 62; const label = text.toUpperCase();
  for (; px > 20; px -= 2) { x.font = `800 ${px}px system-ui, -apple-system, Helvetica, Arial, sans-serif`; if (x.measureText(label).width <= 480) break; }
  x.fillText(label, 256, 56);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function buildConceptB(): ConceptRobot {
  const P = B_PALETTE, D = B_DIMENSIONS, g = new THREE.Group(); g.name = 'ConceptB-Companero';
  const std = (color: string, rough = 0.5, metal = 0.05) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
  const glow = (color: string) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.6, roughness: 0.3 });
  const add = (name: string, geo: THREE.BufferGeometry, mat: THREE.Material, pos: [number, number, number], rot?: [number, number, number]) => {
    const m = new THREE.Mesh(geo, mat); m.name = name; m.position.set(...pos); if (rot) m.rotation.set(...rot); g.add(m); return m;
  };
  // block 10 visual pass: glossier shell and a satin dark plinth (finish only; the design and its dimensions do not change, D-024/D-025)
  add('plinth', new RoundedBoxGeometry(0.44, 0.14, 0.38, 4, 0.07), std(P.base, 0.55, 0.2), [0, 0.07, 0]);
  add('body', new RoundedBoxGeometry(D.width - 0.02, 1.1, D.depth - 0.02, 6, 0.12), std(P.body, 0.28, 0.04), [0, 0.12 + 0.55, 0]);
  // 360° light band: a rounded-rectangle ring extruded 5 cm (RoundedBoxGeometry would clamp the corner radius to 2.5 cm)
  const rr = (w: number, d: number, r: number) => { const sh = new THREE.Shape(); const x = w / 2, z = d / 2;
    sh.moveTo(-x + r, -z); sh.lineTo(x - r, -z); sh.quadraticCurveTo(x, -z, x, -z + r); sh.lineTo(x, z - r); sh.quadraticCurveTo(x, z, x - r, z);
    sh.lineTo(-x + r, z); sh.quadraticCurveTo(-x, z, -x, z - r); sh.lineTo(-x, -z + r); sh.quadraticCurveTo(-x, -z, -x + r, -z); return sh; };
  const ring = rr(D.width, D.depth, 0.14); ring.holes.push(rr(D.width - 0.03, D.depth - 0.03, 0.125) as unknown as THREE.Path);
  const bandGeo = new THREE.ExtrudeGeometry(ring, { depth: 0.05, bevelEnabled: false, curveSegments: 8 }); bandGeo.rotateX(-Math.PI / 2);
  add('band', bandGeo, glow(P.accent), [0, D.band - 0.025, 0]);
  // front: landscape screen inset, slightly tilted, with a help grip below
  // vertical screen proud of the flat front face (the body face is at z = 0.20), kept inside the circular footprint
  const panel = new THREE.Group(); panel.position.set(0, D.screenCentre, 0.216); g.add(panel);
  const bezel = new THREE.Mesh(new RoundedBoxGeometry(0.31, 0.24, 0.03, 3, 0.012), std(P.base, 0.35, 0.15)); bezel.name = 'bezel'; panel.add(bezel);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.2), new THREE.MeshBasicMaterial({ color: P.screenBg, toneMapped: false })); screen.name = 'frontScreen'; screen.position.z = 0.0165; panel.add(screen); // displays show their own colours: no tone mapping (block 8, measured contrast)
  add('helpGrip', new RoundedBoxGeometry(0.24, 0.05, 0.05, 3, 0.02), glow(P.accent), [0, D.helpGrip, D.depth / 2 + 0.005]);
  // printed label below the grip (above it the screen bezel would hide it): the front «Pedir ayuda» button (D-024 integration)
  const label = add('helpLabel', new THREE.PlaneGeometry(0.22, 0.045), new THREE.MeshBasicMaterial({ color: P.base, toneMapped: false }), [0, D.helpGrip - 0.058, D.depth / 2 + 0.001]);
  const labelTex = labelTexture('Pedir ayuda', P.base, '#ffffff'); if (labelTex) { (label.material as THREE.MeshBasicMaterial).map = labelTex; (label.material as THREE.MeshBasicMaterial).color.set('#ffffff'); }
  g.userData['helpLabelText'] = 'Pedir ayuda';
  // rear screen
  add('rearDisplay', new THREE.PlaneGeometry(0.32, 0.21), new THREE.MeshBasicMaterial({ color: P.screenBg, toneMapped: false }), [0, D.rearScreenCentre, -D.depth / 2 + 0.008], [0, Math.PI, 0]);
  // pennant: pole from the rear top and a flag with the destination letter (identification in a crowd)
  add('pole', new THREE.CylinderGeometry(0.009, 0.012, D.pennantTop - D.bodyTop, 10), std(P.base, 0.5, 0.4), [0.12, (D.pennantTop + D.bodyTop) / 2, -0.12]);
  // banner hanging from the pole TOWARDS the centre (inside the footprint); two single-sided faces so the letter reads
  // correctly from behind (the following passenger) and from the front
  const W = 0.18, H = 0.24, top = D.pennantTop, px = 0.12, pz = -0.12;
  const banner = (sign: 1 | -1) => {
    const sh = new THREE.Shape(); const X = (x: number) => sign * x;
    sh.moveTo(X(0), 0); sh.lineTo(X(W), 0); sh.lineTo(X(W), -H); sh.lineTo(X(W / 2), -H * 0.78); sh.lineTo(X(0), -H); sh.closePath();
    const geo = new THREE.ShapeGeometry(sh); const pos = geo.attributes['position']!, uvA = geo.attributes['uv']!;
    for (let i = 0; i < uvA.count; i++) uvA.setXY(i, sign === 1 ? pos.getX(i) / W : (pos.getX(i) + W) / W, (pos.getY(i) + H) / H);
    return geo;
  };
  const flag = new THREE.Group(); flag.name = 'flag'; flag.position.set(px, top, pz); g.add(flag);
  const flagMat = () => new THREE.MeshStandardMaterial({ color: P.accent, emissive: P.accent, emissiveIntensity: 0.35 });
  const flagBack = new THREE.Mesh(banner(1), flagMat()); flagBack.name = 'flagBack'; flagBack.rotation.y = Math.PI; flagBack.position.z = -0.002; flag.add(flagBack);
  const flagFront = new THREE.Mesh(banner(-1), flagMat()); flagFront.name = 'flagFront'; flagFront.position.z = 0.002; flag.add(flagFront);

  // floor arc in front on arrival
  const arc = add('arrivalArc', new THREE.RingGeometry(0.45, 0.56, 48, 1, Math.PI * 0.15, Math.PI * 0.7), glow(P.arrive), [0, 0.012, 0], [-Math.PI / 2, 0, 0]);
  (arc.material as THREE.MeshStandardMaterial).transparent = true; (arc.material as THREE.MeshStandardMaterial).opacity = 0.85;

  // banner texture: a single large letter (or ✓) filling the banner, legible at a distance
  const flagTexture = (letter: string, color: string) => {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas'); c.width = 192; c.height = 256; const x = c.getContext('2d')!;
    x.fillStyle = color; x.fillRect(0, 0, 192, 256);
    const px = letter.length <= 1 ? 170 : letter.length === 2 ? 120 : 88; // letter, airline code or desk number
    x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${px}px system-ui, -apple-system, Helvetica, Arial, sans-serif`;
    x.fillText(letter, 96, 112);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const robot: ConceptRobot = { id: 'B', name: 'Compañero', group: g, state: 'idle', setState(state: ConceptState, dest = 'A', choices?: string[], detail?: LookDetail) {
    robot.state = state; g.userData['look'] = state;
    // C09 (Work, review of PR #19): the printed label under the grip reads «Pide ayuda hablando» while the request is oral
    const labelText = detail?.oral ? 'Pide ayuda hablando' : 'Pedir ayuda';
    if (g.userData['helpLabelText'] !== labelText) {
      const lm = named(g, 'helpLabel').material as THREE.MeshBasicMaterial, tex = labelTexture(labelText, P.base, '#ffffff');
      if (tex) { lm.map?.dispose(); lm.map = tex; lm.needsUpdate = true; }
      g.userData['helpLabelText'] = labelText;
    }
    const front = named(g, 'frontScreen'), rear = named(g, 'rearDisplay');
    const base = { bg: P.screenBg, fg: P.ink, accent: P.accent, buttonBg: P.button };
    const ok = { ...base, accent: P.arrive };
    // FRONT screen = the interaction (follows the passenger's panel). Everything else (rear screen, banner, band, floor arc)
    // = the ACTIVE route: while the passenger chooses again, it keeps showing the previous route until «Guíame» (D-025).
    const route = state === 'help' && detail?.route ? detail.route : null;
    const sig: ConceptState = route ? route.state : state, sigDest = route ? route.destination : dest;
    const sigCounter = route?.place ?? detail?.place ?? `Mostrador ${sigDest}`;
    // amber = the robot is stopped: manual pause, waiting for the passenger (block 7) or blocked by proximity (block 7)
    const stopped = sig === 'paused' || sig === 'follow_wait' || sig === 'blocked';
    const bandColor = sig === 'arrived' ? P.arrive : sig === 'idle' ? '#ffe0d6' : stopped ? P.paused : P.accent;
    setLight(named(g, 'band'), bandColor, sig === 'idle' ? 0.25 : sig === 'help' ? 0.9 : 1.2);
    setLight(named(g, 'helpGrip'), P.accent, state === 'idle' || state === 'help' ? 1.2 : 0.15);
    // floor arc: coral while the robot waits ("wait here"), green on the passenger's success
    const arc = named(g, 'arrivalArc'); arc.visible = sig === 'waiting' || sig === 'arrived';
    setLight(arc, sig === 'arrived' ? P.arrive : P.accent, 0.9);
    const flagGroup = named(g, 'flag');
    flagGroup.visible = sig === 'guiding' || stopped || sig === 'waiting' || sig === 'arrived';
    const flagLetter = sig === 'arrived' ? '✓' : sigDest;
    g.userData['flag'] = flagGroup.visible ? flagLetter : null;
    const ft = flagTexture(flagLetter, sig === 'arrived' ? P.arrive : stopped ? P.paused : P.accent);
    for (const face of ['flagBack', 'flagFront']) {
      const fm = named(g, face).material as THREE.MeshStandardMaterial;
      fm.map = ft; fm.color.set(ft ? '#ffffff' : P.accent); fm.emissive.set(sig === 'arrived' ? P.arrive : P.accent); fm.emissiveMap = ft; fm.needsUpdate = true;
    }
    // rear screen (active route)
    if (sig === 'idle') setScreen(rear, { ...base, title: 'Asistente de guía', sub: 'Airport HRI Lab' });
    if (sig === 'help') setScreen(rear, { ...base, title: 'Atendiendo', sub: 'Un momento' });
    if (sig === 'guiding') setScreen(rear, { ...base, title: 'Sígueme', big: sigDest, sub: sigCounter });
    if (sig === 'paused' || sig === 'blocked') setScreen(rear, { ...base, accent: P.paused, title: 'Parado', big: sigDest, sub: sigCounter });
    if (sig === 'follow_wait') setScreen(rear, { ...base, accent: P.paused, title: 'Te espero aquí', big: sigDest, sub: sigCounter });
    if (sig === 'waiting') setScreen(rear, { ...base, title: `${sigCounter} · Te espero aquí`, big: sigDest });
    if (sig === 'arrived') setScreen(rear, { ...ok, title: 'Has llegado ✓', check: true, sub: sigCounter });
    // front screen (interaction)
    const counter = detail?.place ?? `Mostrador ${dest}`;
    const goingTo = counter.startsWith('Mostradores') ? `Vamos a los ${counter.charAt(0).toLowerCase()}${counter.slice(1)}` : `Vamos al ${counter}`;
    if (state === 'idle') setScreen(front, detail?.oral ? { ...base, title: 'Hola. ¿Te acompaño?' } : { ...base, title: 'Hola. ¿Te acompaño?', buttons: ['Pedir ayuda'] });
    if (state === 'help') {
      const c = detail?.confirming;
      // confirming: the same question as the panel, with the selected letter large so it can be recognised at a glance
      if (c) setScreen(front, { ...base, title: detail?.confirmTitle ?? '¿Te acompaño a este mostrador?', big: c, sub: `${detail?.confirmingPlace ?? `Mostrador ${c}`} · pulsa «Guíame»` });
      else setScreen(front, { ...base, title: detail?.chooseTitle ?? '¿A qué mostrador vas?', buttons: choices ?? [`Mostrador ${dest}`] });
    }
    if (state === 'guiding') setScreen(front, { ...base, title: goingTo, sub: 'Pulsa «Detener» en la pantalla' }); // names the panel button
    if (state === 'paused') setScreen(front, { ...base, accent: P.paused, title: 'Me he detenido', sub: 'Pulsa «Reanudar» para seguir' }); // names the panel button
    // block 7: waiting because the passenger fell behind; «Reanudar» only once the distance has been recovered
    if (state === 'follow_wait') setScreen(front, { ...base, accent: P.paused, title: 'Te espero aquí', big: dest, sub: detail?.recovered ? 'Pulsa «Reanudar» para seguir' : 'Acércate para continuar' });
    if (state === 'blocked') setScreen(front, { ...base, accent: P.paused, title: 'Hay alguien delante', sub: 'Me detengo hasta que quede libre' });
    if (state === 'waiting') setScreen(front, { ...base, title: `${counter} · Te espero aquí`, big: dest });
    if (state === 'arrived') setScreen(front, { ...ok, title: 'Has llegado ✓', check: true, sub: counter });
  } };
  robot.setState('idle');
  return robot;
}
