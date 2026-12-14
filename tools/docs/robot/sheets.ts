// B2 · Robot sheets ROB-001…ROB-010, all derived from the real meshes (hidden-line views), the dimensions computed from
// the geometry (dimensions.ts), the state table read from setState() and the renders/textures exported in B3/B4.
// Usage: node --no-warnings tools/docs/robot/sheets.ts [ROB-001 ROB-002 …]   (default: all)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as THREE from 'three';
import { abs } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';
import { VIEWS, ISO } from '../lib/hlr.ts';
import { closeBrowser } from '../sheet/export.ts';
import { FRAME, LW, line, rect, scaleBar, text, wrap, INK, TB } from '../sheet/sheet.ts';
import { balloon, centreLine, dimH, dimV, drawView, image, leader, place, table, viewLabel } from '../sheet/draw.ts';
import { companeroDimensions } from './dimensions.ts';
import { meta, view, writeSheet, STATE_DEPENDENT } from './common.ts';

const want = new Set(process.argv.slice(2));
const run = (id: string) => want.size === 0 || want.has(id);
const { dims } = await companeroDimensions();
const D = (id: string) => { const d = dims.find((x) => x.id === id); if (!d) throw new Error(`dimension ${id}`); return d.valueMm; };
const n0 = (v: number) => (Math.abs(v - Math.round(v)) < 0.05 ? String(Math.round(v)) : v.toFixed(1));
const SRC = ['src/scene/robot/concepts/conceptB.ts', 'src/scene/robot/concepts/common.ts'];
const dataUri = (p: string, mime = 'image/png') => `data:${mime};base64,${readFileSync(abs(p)).toString('base64')}`;
/** Down-sampled JPEG copy (tools/docs/.cache) embedded as a data URI, so that sheets stay self-contained but light. */
function embed(p: string, maxPx = 900, quality = 85): string {
  mkdirSync(abs('tools/docs/.cache/embed'), { recursive: true });
  const out = abs(`tools/docs/.cache/embed/${p.replace(/[\/]/g, '_').replace(/\.(png|jpg)$/, '')}_${maxPx}.jpg`);
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', String(quality), '-Z', String(maxPx), abs(p), '--out', out], { stdio: 'ignore' });
  return `data:image/jpeg;base64,${readFileSync(out).toString('base64')}`;
}
const pngEmbed = (p: string) => dataUri(p, 'image/png');

// ------------------------------------------------------------------------------------------------ ROB-001
if (run('ROB-001')) {
  const k = 100; // 1:10
  const F = place(await view('companero', VIEWS.front), 88, 250, k);
  const S = place(await view('companero', VIEWS.leftSide), 192, 250, k);
  const T = place(await view('companero', VIEWS.top), 318, 98, k);
  const pm = F.r.perMesh, ps = S.r.perMesh, pt = T.r.perMesh;
  let c = drawView(F) + drawView(S) + drawView(T);
  // center lines
  c += centreLine(F.X(0), F.Y(-0.02), F.X(0), F.Y(1.99)) + centreLine(T.X(0), T.Y(0.6), T.X(0), T.Y(-0.28)) + centreLine(T.X(-0.54), T.Y(0), T.X(0.54), T.Y(0));
  // front view: heights from the floor (parallel dimensioning), left side
  const xl = F.X(pm['band']!.minX);
  c += dimV(F.Y(0), F.Y(D('H') / 1000), xl - 30, F.X(pm['plinth']!.minX), F.X(pm['pole']!.minX), n0(D('H')));
  c += dimV(F.Y(0), F.Y(D('body.top') / 1000), xl - 22, F.X(pm['plinth']!.minX), F.X(pm['body']!.minX), n0(D('body.top')));
  c += dimV(F.Y(0), F.Y(pm['band']!.maxY), xl - 14, F.X(pm['plinth']!.minX), xl, n0(pm['band']!.maxY * 1000));
  c += dimV(F.Y(0), F.Y(pm['band']!.minY), xl - 7, F.X(pm['plinth']!.minX), xl, n0(pm['band']!.minY * 1000));
  // front view: interface heights, right side
  const xr = F.X(pm['band']!.maxX);
  c += dimV(F.Y(0), F.Y(D('screen.c') / 1000), xr + 21, F.X(pm['plinth']!.maxX), F.X(pm['bezel']!.maxX), n0(D('screen.c')));
  c += dimV(F.Y(0), F.Y(D('grip.c') / 1000), xr + 14, F.X(pm['plinth']!.maxX), F.X(pm['helpGrip']!.maxX), n0(D('grip.c')));
  c += dimV(F.Y(0), F.Y(D('plinth.h') / 1000), xr + 7, F.X(pm['plinth']!.maxX), F.X(pm['plinth']!.maxX), n0(D('plinth.h')));
  // front view: widths
  c += dimH(F.X(pm['band']!.minX), F.X(pm['band']!.maxX), F.Y(0) + 9, F.Y(pm['band']!.minY), F.Y(pm['band']!.minY), n0(D('W')));
  c += dimH(F.X(pm['plinth']!.minX), F.X(pm['plinth']!.maxX), F.Y(0) + 16, F.Y(0), F.Y(0), n0(D('plinth.size')));
  // side view: depths
  c += dimH(S.X(ps['band']!.minX), S.X(ps['helpGrip']!.maxX), S.Y(0) + 9, S.Y(ps['band']!.minY), S.Y(ps['helpGrip']!.minY), n0(D('Dp')));
  c += dimH(S.X(ps['body']!.minX), S.X(ps['body']!.maxX), S.Y(0) + 16, S.Y(ps['body']!.minY), S.Y(ps['body']!.minY), n0(400));
  c += dimH(S.X((ps['pole']!.minX + ps['pole']!.maxX) / 2), S.X(0), S.Y(1.40), S.Y(1.40), S.Y(ps['body']!.maxY), n0(Math.abs(-D('pole.axis'))));
  c += centreLine(S.X(0), S.Y(-0.02), S.X(0), S.Y(1.99));
  c += leader(S.X((ps['pole']!.minX + ps['pole']!.maxX) / 2), S.Y(1.62), S.X(0.12), S.Y(1.70), `Mast Ø${n0(D('pole.d'))}–Ø18 · L ${n0(D('pole.len'))}`);
  c += leader(S.X((ps['flagFront']!.minX + ps['flagFront']!.maxX) / 2), S.Y(1.86), S.X(0.12), S.Y(1.86), `Pennant ${n0(D('flag.size'))} × 240 (state-dependent)`);
  // top view: arc and pole
  const arcR = 0.56, arcIn = 0.45;
  c += leader(T.X(-arcR * Math.cos(Math.PI * 0.2)), T.Y(arcR * Math.sin(Math.PI * 0.2)), T.X(-0.62), T.Y(0.1), `R${n0(arcIn * 1000)}–R${n0(arcR * 1000)} · 126°`, 'end');
  c += text(T.X(-0.62) - 4, T.Y(0.1) + 4, 'floor arc (state-dependent)', { size: 2.2, anchor: 'end' });
  c += leader(T.X((pt['pole']!.minX + pt['pole']!.maxX) / 2), T.Y((pt['pole']!.minY + pt['pole']!.maxY) / 2), T.X(0.5), T.Y(0.42), 'Mast (120, −120)');
  c += leader(T.X(0.1), T.Y(-0.235), T.X(0.45), T.Y(-0.32), 'Front (+Z)');
  c += dimH(T.X(pt['band']!.minX), T.X(pt['band']!.maxX), T.Y(-0.24) + 10, T.Y(pt['band']!.minY), T.Y(pt['band']!.minY), n0(D('W')));
  // view labels and reference arrow B (top view placed out of projection position, ISO 128-30)
  c += viewLabel(F.X(0), F.Y(1.95) - 8, 'ELEVATION', 'front view');
  c += viewLabel(S.X(-0.16), S.Y(1.95) - 8, 'LEFT SIDE VIEW', 'observer at −X');
  c += viewLabel(T.X(0), T.Y(-0.24) + 21, 'VIEW B (top)', 'out of projection position');
  c += `<g data-role="ref-arrow">${line(F.X(-0.1), F.Y(1.95) - 18, F.X(-0.1), F.Y(1.95) - 11, LW.narrow)}<polygon points="${F.X(-0.1)},${F.Y(1.95) - 9.5} ${F.X(-0.1) - 1},${F.Y(1.95) - 12.5} ${F.X(-0.1) + 1},${F.Y(1.95) - 12.5}" fill="${INK}"/>${text(F.X(-0.1) - 3, F.Y(1.95) - 15, 'B', { size: 3.2, weight: 700, anchor: 'end' })}</g>`;
  c += scaleBar(FRAME.x0 + 10, FRAME.y1 - 8, 500, 10, 'mm');
  await writeSheet(meta('ROB-001', 'Compañero · general arrangement drawing', 1, {
    scale: '1:10',
    notes: [
      'Dimensions in mm derived from the geometry of the simulated model (Box3 of the buildConceptB meshes, commit 7976663), rounded to 1 mm. This is not a manufacturing drawing.',
      'First-angle projection (ISO 5456-2). View B is out of its projection position and is identified by a reference arrow (ISO 128-30).',
      'Phantom line (dash and double dot): parts visible only in some states (pennant: guiding, stopped, waiting and arrival; floor arc: waiting and arrival). See ROB-007.',
      `Compared with the design constants (B_DIMENSIONS): the effective depth is ${n0(D('Dp'))} mm (constant 420; the grip protrudes) and the shell reaches ${n0(D('body.top'))} mm (bodyTop = 1240 is the start of the mast). Observations in ROB-005.`,
    ],
  }), c, SRC);
}

// ------------------------------------------------------------------------------------------------ ROB-002
if (run('ROB-002')) {
  const k = 50; // 1:20
  const Fr = place(await view('companero', VIEWS.front), 128, 175, k);
  const Bo = place(await view('companero', VIEWS.bottom), 128, 34, k);
  const To = place(await view('companero', VIEWS.top), 128, 218, k);
  const Ri = place(await view('companero', VIEWS.rightSide), 66, 175, k);
  const Le = place(await view('companero', VIEWS.leftSide), 196, 175, k);
  const Re = place(await view('companero', VIEWS.rear), 262, 175, k);
  let c = '';
  for (const p of [Fr, Bo, To, Ri, Le, Re]) c += drawView(p);
  c += viewLabel(Fr.X(0), 183, 'A · ELEVATION', 'front');
  c += viewLabel(Ri.X(0.16), 183, 'C · RIGHT SIDE', 'observer at +X');
  c += viewLabel(Le.X(-0.16), 183, 'D · LEFT SIDE', 'observer at −X');
  c += viewLabel(Re.X(0), 183, 'E · REAR', 'observer at −Z');
  c += viewLabel(Bo.X(0), 68, 'F · BOTTOM', 'from below');
  c += viewLabel(To.X(0), 238, 'B · TOP', 'plan');
  for (const p of [Fr, Ri, Le, Re]) c += line(p.X(-0.62), p.Y(0), p.X(0.62), p.Y(0), LW.thin); // floor line
  c += scaleBar(FRAME.x0 + 10, FRAME.y1 - 8, 1000, 20, 'mm');
  await writeSheet(meta('ROB-002', 'Compañero · orthographic views', 2, {
    scale: '1:20',
    notes: [
      'Six views in first-angle arrangement (ISO 5456-2) obtained by orthographic projection of the real meshes with hidden-line removal; hidden lines dashed.',
      'Phantom line (dash and double dot): pennant and floor arc, which depend on the state (they do not hide other lines). Dimensions in ROB-001 and ROB-005.',
      'Side views are named after the position of the observer relative to the elevation (ISO): the robot faces +Z, toward the observer of the elevation.',
    ],
  }), c, SRC);
}

// ------------------------------------------------------------------------------------------------ ROB-003
const EXPLODE: Record<string, [number, number, number]> = {
  plinth: [0, -0.32, 0], body: [0, 0, 0], band: [0, -0.16, 0], bezel: [0, 0, 0.32], frontScreen: [0, 0, 0.42],
  helpGrip: [0, 0, 0.3], helpLabel: [0, -0.06, 0.38], rearDisplay: [0, 0, -0.3], pole: [0, 0.22, 0], flagBack: [0, 0.4, -0.05], flagFront: [0, 0.4, 0.05], arrivalArc: [0, -0.5, 0],
};
const PART_NO = ['plinth', 'body', 'band', 'bezel', 'frontScreen', 'helpGrip', 'helpLabel', 'rearDisplay', 'pole', 'flagBack', 'flagFront', 'arrivalArc'];
if (run('ROB-003')) {
  const offs = Object.fromEntries(Object.entries(EXPLODE).map(([n, v]) => [n, new THREE.Vector3(...v)]));
  writeFileSync(abs('docs/technical/robot/data/companero.exploded.json'), JSON.stringify({ note: 'ILLUSTRATIVE offsets of the exploded view (m, three.js axes). The real positions are those in companero.geometry.json; here the parts are only separated to make them visible.', offsets: EXPLODE }, null, 2) + '\n');
  record('docs/technical/robot/data/companero.exploded.json', { format: 'json', reproducibility: 'geometric', command: 'node --no-warnings tools/docs/robot/sheets.ts ROB-003', sources: ['tools/docs/robot/sheets.ts'], units: 'm' });
  const E = place(await view('companero', ISO, { offsets: offs, key: 'exploded' }), 118, 205, 80);
  const geo = JSON.parse(readFileSync(abs('docs/technical/robot/data/companero.geometry.json'), 'utf8')) as { meshes: Array<{ name: string; geometry: string; bboxWorldMm: { size: number[] }; material: { type: string; color: string | null }; source: string }> };
  let c = drawView(E, { hidden: false });
  // balloons: projected center of each exploded part
  const iso = (v: THREE.Vector3) => { const f = new THREE.Vector3(...ISO.dir).normalize(), up = new THREE.Vector3(...ISO.up); const r = new THREE.Vector3().crossVectors(f, up).normalize(), u = new THREE.Vector3().crossVectors(r, f).normalize(); return [v.dot(r), v.dot(u)] as const; };
  const { group } = await (await import('./models.ts')).buildModel('companero'); group.traverse((o) => { o.visible = true; }); group.updateMatrixWorld(true);
  // balloons in two columns (left: parts left of the axis), ordered by height so that leaders do not cross
  const pts = PART_NO.map((n, i) => { const b = new THREE.Box3().setFromObject(group.getObjectByName(n)!), ctr = b.getCenter(new THREE.Vector3()).add(offs[n]!); const [x, y] = iso(ctr); return { i, px: E.X(x), py: E.Y(y), left: x < 0.02 }; });
  for (const side of [true, false]) {
    const col = pts.filter((p) => p.left === side).sort((a, b) => a.py - b.py);
    let prev = -Infinity;
    for (const p of col) { const y = Math.max(Math.min(262, p.py), prev + 9); prev = y; c += balloon(String(p.i + 1), side ? 38 : 205, y, p.px, p.py); }
  }
  const P = (m: { geometry: string; params: Record<string, unknown> }) => { const p = m.params as Record<string, number>; const q = (v: number) => n0(v * 1000);
    switch (m.geometry) {
      case 'RoundedBoxGeometry': return `${q(p['width']!)}×${q(p['height']!)}×${q(p['depth']!)} r${q(p['radius']!)} s${p['segments']}`;
      case 'PlaneGeometry': return `${q(p['width']!)}×${q(p['height']!)}`;
      case 'CylinderGeometry': return `Ø${q(2 * p['radiusBottom']!)}→Ø${q(2 * p['radiusTop']!)} L${q(p['height']!)} (${p['radialSegments']} sides)`;
      case 'RingGeometry': return `R${q(p['innerRadius']!)}–${q(p['outerRadius']!)} · ${Math.round((p['thetaLength']! * 180) / Math.PI)}°`;
      case 'ExtrudeGeometry': return 'ring 480×420 r140 / 450×390 r125, h50';
      case 'ShapeGeometry': return 'pennant 180×240, notch 0.78 H';
      default: return m.geometry;
    } };
  const rows = [['No.', 'Part', 'Geometry', 'Parameters (mm)', 'Envelope x×y×z', 'Material', 'Source']];
  PART_NO.forEach((n, i) => { const m = geo.meshes.find((x) => x.name === n)!; rows.push([String(i + 1), n, m.geometry.replace('Geometry', ''), P(m as never), m.bboxWorldMm.size.map((v) => n0(v)).join('×'), `${m.material.type.replace('Mesh', '').replace('Material', '')} ${m.material.color ?? ''}`, `L${m.source.split(':').at(-1)}`]); });
  const t = table(TB.x, 22, [7, 21, 19, 54, 31, 34, 14], rows, { size: 2.0, rowH: 4.4 });
  c += t.svg + text(TB.x, 19, 'PARTS LIST (12 modeled meshes)', { size: 2.8, weight: 700 });
  const foot = ['Parameters = actual arguments of the three.js geometry in conceptB.ts (s = segments, r = rounding radius).', 'Envelope = Box3 in the robot frame. Source = line of src/scene/robot/concepts/conceptB.ts.', 'Color = base color; ring, grip, pennant and arc change color and emission with the state (ROB-007).'];
  foot.forEach((l, i) => { c += text(TB.x, 22 + t.h + 5 + i * 3.4, l, { size: 2.1 }); });
  await writeSheet(meta('ROB-003', 'Compañero · exploded view of modeled parts', 3, {
    scale: 'not to scale', projection: null,
    notes: [
      'Isometric axonometric exploded view of the 12 meshes that exist in the model (buildConceptB). There are no wheels, motors, sensors, battery, chassis or internal parts, and none are drawn.',
      'The offsets are illustrative (robot/data/companero.exploded.json); the real positions are in robot/data/companero.geometry.json and in ROB-001.',
      'The bezel and the front screen hang from an unnamed group centered at y = 1030, z = 216 mm; the pennant is a «flag» group with two single-sided faces.',
    ],
  }), c, [...SRC, 'docs/technical/robot/data/companero.geometry.json'], { explodeOffsets: EXPLODE });
}

// ------------------------------------------------------------------------------------------------ ROB-005
if (run('ROB-005')) {
  const k = 100; // 1:10
  const T = place(await view('companero', VIEWS.top), 120, 140, k);
  const F = place(await view('companero', VIEWS.front), 262, 188, 50); // front view at 1:20
  const pt = T.r.perMesh;
  let c = drawView(T) + drawView(F, { hidden: false });
  const circ = (r: number, dash: string, label: string, ang: number) => `<circle cx="${T.X(0)}" cy="${T.Y(0)}" r="${r * k}" fill="none" stroke="${INK}" stroke-width="${LW.narrow}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>` + leader(T.X(r * Math.cos(ang)), T.Y(r * Math.sin(ang)), T.X(r * Math.cos(ang)) + (Math.cos(ang) > 0 ? 18 : -18), T.Y(r * Math.sin(ang)) - 6, label, Math.cos(ang) > 0 ? 'start' : 'end');
  c += circ(D('nav.r') / 1000, '1.5 1', `Navigation footprint r ${n0(D('nav.r'))} (simulated collision)`, 0.25);
  c += circ((D('nav.r') + D('nav.clear')) / 1000, '4 1.5', `Footprint + clearance r ${n0(D('nav.r') + D('nav.clear'))}`, -0.55);
  c += circ(0.6017767, '6 1.5 1 1.5', 'A* grid inflation r 602', -1.05);
  c += `<rect x="${T.X(pt['band']!.minX)}" y="${T.Y(pt['band']!.maxY)}" width="${(pt['band']!.maxX - pt['band']!.minX) * k}" height="${(0.45) * k}" fill="none" stroke="${INK}" stroke-width="${LW.thin}" stroke-dasharray="0.6 0.8"/>`;
  c += centreLine(T.X(-0.66), T.Y(0), T.X(0.66), T.Y(0)) + centreLine(T.X(0), T.Y(0.66), T.X(0), T.Y(-0.66));
  c += dimH(T.X(pt['band']!.minX), T.X(pt['band']!.maxX), T.Y(-0.24) + 34, T.Y(pt['band']!.minY), T.Y(pt['band']!.minY), `${n0(D('W'))} (envelope)`);
  c += dimV(T.Y(-0.24), T.Y(0.21), T.X(-0.6) - 8, T.X(-0.24), T.X(-0.24), `${n0(D('Dp'))}`);
  c += viewLabel(T.X(0), T.Y(0.66) - 6, 'PLAN · ENVELOPE AND COLLISION', 'top view · envelope and simulated collision');
  c += text(T.X(-0.66), T.Y(-0.66) + 10, `Maximum radius of the geometry (without arc): ${n0(D('r.max'))} mm ≤ 275 mm · checked vertex by vertex`, { size: 2.4 });
  c += text(T.X(-0.66), T.Y(-0.66) + 14, 'The floor arc (R450–560, only while waiting and on arrival) extends beyond the footprint: it is decorative and does not collide.', { size: 2.4 });
  // front view envelope
  const pm = F.r.perMesh;
  c += `<rect x="${F.X(pm['band']!.minX)}" y="${F.Y(1.95)}" width="${(pm['band']!.maxX - pm['band']!.minX) * 50}" height="${1.95 * 50}" fill="none" stroke="${INK}" stroke-width="${LW.thin}" stroke-dasharray="0.6 0.8"/>`;
  c += dimV(F.Y(0), F.Y(1.95), F.X(-0.24) - 8, F.X(-0.24), F.X(-0.24), n0(D('H')));
  c += dimH(F.X(pm['band']!.minX), F.X(pm['band']!.maxX), F.Y(0) + 7, F.Y(0), F.Y(0), n0(D('W')));
  c += viewLabel(F.X(0), F.Y(1.95) - 7, 'ELEVATION · ENVELOPE · 1:20', '480 × 450 × 1950 mm (without arc)');
  // OBS-1 detail at 1:1 of the mast base (side view), clipped
  const S1 = place(await view('companero', VIEWS.leftSide), 345 - (-0.12) * 1000, 70 + 1.24 * 1000, 1000);
  c += `<defs><clipPath id="det1"><circle cx="345" cy="72" r="26"/></clipPath></defs><g clip-path="url(#det1)">${drawView(S1, { hidden: false, lw: 0.35 })}</g><circle cx="345" cy="72" r="26" fill="none" stroke="${INK}" stroke-width="${LW.narrow}"/>`;
  c += leader(S1.X(-0.12), S1.Y(1.228), 318, 104, `Gap ${n0(D('gap.mast'))}–32.8 mm`, 'end') + text(314, 108, 'vertical raycast below the mast base', { size: 2.1, anchor: 'end' });
  c += viewLabel(345, 40, 'DETAIL OBS-1 · 1:1', 'mast base · side view');
  // F.2 (F-V02): the label sits outside the dashed envelope, with a leader to the marked mast base (it used to lie across
  // the envelope's edge)
  c += `<circle cx="${F.X(0.12)}" cy="${F.Y(1.24)}" r="3" fill="none" stroke="${INK}" stroke-width="${LW.narrow}"/>` + line(F.X(0.12) + 2.1, F.Y(1.24) - 2.1, F.X(0.24) + 4, F.Y(1.24) - 7, LW.thin) + text(F.X(0.24) + 5, F.Y(1.24) - 6.2, 'OBS-1', { size: 2.4, weight: 700 });
  const obs = table(FRAME.x0 + 8, FRAME.y1 - 50, [16, 110, 60], [
    ['ID', 'Observation (delivered version, not corrected)', 'Measured on the geometry'],
    ['OBS-1', 'The mast does not touch the shell: gap above the rounded corner', `${n0(D('gap.mast'))}–32.8 mm (raycast)`],
    ['OBS-2', 'The floor arc lies behind the robot; the code says «in front»', 'z from −560 to −204 mm'],
    ['OBS-3', 'Front panel vertical; the comment says «slightly tilted»', 'rotation (0, 0, 0)'],
  ], { size: 2.2 });
  c += obs.svg;
  c += scaleBar(FRAME.x0 + 10, FRAME.y1 - 56, 500, 10, 'mm');
  await writeSheet(meta('ROB-005', 'Compañero · envelope, collision and observations', 5, {
    scale: '1:10 (elevation 1:20, detail 1:1)',
    notes: [
      'The simulated collision does NOT use the mesh: it uses a circular footprint of r 275 mm (DEFAULT_NAV_PARAMS) with a clearance of 150 mm; the A* grid inflates obstacles by 602 mm.',
      'Effective envelope measured on the meshes: 480 × 450 × 1950 mm (without the floor arc).',
      'OBS-1 to OBS-3 are documented without correction: the delivered version (7976663) does not change. Details in robot/OBSERVATIONS.md.',
    ],
  }), c, [...SRC, 'src/sim/nav/grid.ts']);
}

// ------------------------------------------------------------------------------------------------ ROB-004
const fitPlace = (r: Awaited<ReturnType<typeof view>>, x0: number, y0: number, x1: number, y1: number) => {
  const k = Math.min((x1 - x0) / (r.bounds.maxX - r.bounds.minX), (y1 - y0) / (r.bounds.maxY - r.bounds.minY));
  const ox = (x0 + x1) / 2 - ((r.bounds.minX + r.bounds.maxX) / 2) * k, oy = (y0 + y1) / 2 + ((r.bounds.minY + r.bounds.maxY) / 2) * k;
  return place(r, ox, oy, k);
};
if (run('ROB-004')) {
  const A = fitPlace(await view('companero', ISO), 30, 30, 200, 270);
  let c = drawView(A, { hidden: false });
  c += viewLabel(115, 24, 'ISOMETRIC AXONOMETRIC VIEW', 'projection of the real meshes · no hidden lines');
  const web = 'docs/technical/renders/webgl/companero_guiding_3q-front.jpg', cyc = 'docs/technical/renders/cycles/companero_guiding_3q-front_cycles.jpg';
  c += image(215, 30, 88, 88, embed(web, 1000)) + viewLabel(259, 124, 'WebGL RENDER · application settings', '«guiding» state · RobotConceptsApp 3/4 camera');
  if (existsSync(abs(cyc))) c += image(312, 30, 88, 88, embed(cyc, 1000)) + viewLabel(356, 124, 'CYCLES RENDER · Blender', 'same GLB, studio lighting');
  await writeSheet(meta('ROB-004', 'Compañero · axonometric view', 4, {
    scale: 'not to scale', projection: null,
    notes: ['Isometric axonometric view (view direction (1, −1, −1)) of the 12 meshes, with phantom lines (dash and double dot) for the pennant and the floor arc, which depend on the state.', 'WebGL render: same settings as the robot view of the application (ACES, sRGB, RobotConceptsApp lights). Cycles render: GLB exported from the same geometry; materials converted by the glTF importer.', 'No render alters the shape or the dimensions of the model.'],
  }), c, [...SRC, web, ...(existsSync(abs(cyc)) ? [cyc] : [])]);
}

// ------------------------------------------------------------------------------------------------ ROB-006
if (run('ROB-006')) {
  const tex = (JSON.parse(readFileSync(abs('docs/technical/robot/textures/index.json'), 'utf8')) as { variants: Record<string, Record<string, string>> }).variants;
  const k = 200; // 1:5
  const F = place(await view('companero', VIEWS.front), 82, 30 + 1.2 * k, k);
  const R = place(await view('companero', VIEWS.rear), 82, 138 + 1.16 * k, k);
  let c = `<defs><clipPath id="hriF"><rect x="${F.X(-0.26)}" y="${F.Y(1.2)}" width="${0.52 * k}" height="${0.44 * k}"/></clipPath><clipPath id="hriR"><rect x="${R.X(-0.26)}" y="${R.Y(1.16)}" width="${0.52 * k}" height="${0.3 * k}"/></clipPath></defs>`;
  c += `<g clip-path="url(#hriF)">${drawView(F)}</g><g clip-path="url(#hriR)">${drawView(R)}</g>`;
  const pm = F.r.perMesh, pr = R.r.perMesh;
  c += dimH(F.X(pm['frontScreen']!.minX), F.X(pm['frontScreen']!.maxX), F.Y(pm['bezel']!.maxY) - 6, F.Y(pm['frontScreen']!.maxY), F.Y(pm['frontScreen']!.maxY), `${n0(D('screen.size'))} × 200 screen`);
  c += leader(F.X(pm['bezel']!.maxX), F.Y(1.1), F.X(0.32), F.Y(1.14), `Bezel ${n0(D('bezel.size'))} × 240 × 30`);
  c += leader(F.X(pm['helpGrip']!.maxX), F.Y(0.86), F.X(0.32), F.Y(0.9), `Grip ${n0(D('grip.size'))} × 50 × 50 · y ${n0(D('grip.c'))}`);
  c += leader(F.X(pm['helpLabel']!.maxX), F.Y(0.802), F.X(0.32), F.Y(0.8), `Label ${n0(D('label.size'))} × 45 · y ${n0(D('label.c'))}`);
  c += leader(F.X(0), F.Y(1.03), F.X(0.32), F.Y(1.02), `Screen center y ${n0(D('screen.c'))}`);
  c += viewLabel(F.X(0), F.Y(1.2) - 6, 'FRONT · INTERFACE', '1:5 · dimensions in mm from the floor');
  c += dimH(R.X(pr['rearDisplay']!.minX), R.X(pr['rearDisplay']!.maxX), R.Y(pr['rearDisplay']!.maxY) - 5, R.Y(pr['rearDisplay']!.maxY), R.Y(pr['rearDisplay']!.maxY), `${n0(D('rear.size'))} × 210`);
  c += viewLabel(R.X(0), R.Y(1.16) - 10, 'BACK · REAR SCREEN', `1:5 · center y ${n0(D('rear.c'))}`);
  // textures actually applied (browser export)
  const thumbs: Array<[string, string]> = [['idle', 'Idle'], ['idle-oral', 'Idle · C09'], ['help', 'Choose destination'], ['help-confirm', 'Confirm'], ['guiding', 'Guiding'], ['paused', 'Stopped'], ['follow_wait', 'Waiting for passenger'], ['blocked', 'Path blocked'], ['waiting', 'Robot waiting'], ['arrived', 'Arrival']];
  c += text(262, 26, 'FRONT SCREEN · actual textures per state (512 × 352 px)', { size: 2.6, weight: 700 });
  thumbs.forEach(([id, label], i) => { const x = 262 + (i % 3) * 48, y = 30 + Math.floor(i / 3) * 37; c += image(x, y, 46, 31.6, pngEmbed(tex[id]!['frontScreen']!)) + text(x, y + 34.6, `${label} (${id})`, { size: 2 }); });
  c += text(150, 136, 'PRINTED LABEL (512 × 104 px)', { size: 2.6, weight: 700 });
  c += image(150, 139, 66, 13.4, pngEmbed(tex['idle']!['helpLabel']!)) + text(150, 155.5, 'Default: «Pedir ayuda» ("Ask for help")', { size: 2 });
  c += image(150, 160, 66, 13.4, pngEmbed(tex['idle-oral']!['helpLabel']!)) + text(150, 176.5, 'C09: «Pide ayuda hablando» ("Ask for help by speaking")', { size: 2 });
  c += text(150, 186, 'PENNANT (192 × 256 px)', { size: 2.6, weight: 700 });
  [['guiding', 'Guiding (coral)'], ['paused', 'Stopped (amber)'], ['arrived', 'Arrival (green, ✓)']].forEach(([id, l], i) => { c += image(150 + i * 26, 189, 18, 24, pngEmbed(tex[id!]!['flagFront']!)) + text(150 + i * 26, 216, l!, { size: 2 }); });
  c += text(30, 224, 'REAR SCREEN · textures (512 × 352 px)', { size: 2.6, weight: 700 });
  [['idle', 'Idle'], ['help', 'Assisting'], ['guiding', 'Guiding'], ['paused', 'Stopped'], ['arrived', 'Arrival']].forEach(([id, l], i) => { c += image(30 + i * 38, 227, 36, 24.8, pngEmbed(tex[id!]!['rearDisplay']!)) + text(30 + i * 38, 255, l!, { size: 2 }); });
  await writeSheet(meta('ROB-006', 'Compañero · human–robot interface', 6, {
    scale: '1:5 (textures not to scale)',
    notes: [
      'What the participant presses is the HTML panel of the application (src/apps/passenger/PassengerApp.tsx, function Kiosk), available within ≤ 4 m of the robot (center to center). The 3D screens repeat the information: they have no click detection.',
      'The «Pedir ayuda» ("Ask for help") grip is an illuminated printed label with no physical function; in C09 the label reads «Pide ayuda hablando» ("Ask for help by speaking") and the request is heard by a human operator (Wizard of Oz), not by a speech recognizer.',
      'Textures: rasterized in the browser by the real code (screenTexture, labelTexture, flagTexture) with system fonts; the texts of each state are listed in robot/data/companero.states.json.',
    ],
  }), c, [...SRC, 'docs/technical/robot/textures/index.json']);
}

// ------------------------------------------------------------------------------------------------ ROB-007
if (run('ROB-007')) {
  const st = (JSON.parse(readFileSync(abs('docs/technical/robot/data/companero.states.json'), 'utf8')) as { states: Array<{ id: string; band: { emissive: string; intensity: number }; helpGrip: { intensity: number }; flag: { visible: boolean; letter: string | null; emissive: string }; arrivalArc: { visible: boolean; emissive: string }; helpLabel: string; frontScreen: { title: string }; rearScreen: { title: string } }> }).states;
  let c = '';
  const sw = (hex: string) => `<rect width="3" height="3" fill="${hex}" stroke="${INK}" stroke-width="0.1"/>`;
  st.forEach((s, i) => {
    const x = 30 + i * 37.5;
    c += image(x, 22, 24, 36, embed(`docs/technical/renders/webgl/companero_${s.id}_front.jpg`, 360)) + image(x, 60, 24, 36, embed(`docs/technical/renders/webgl/companero_${s.id}_back.jpg`, 360));
    c += text(x + 12, 100, s.id, { size: 2.4, weight: 700, anchor: 'middle' });
  });
  c += text(26, 40, 'FRONT', { size: 2.4, weight: 700, rotate: -90, anchor: 'middle' }) + text(26, 78, 'BACK', { size: 2.4, weight: 700, rotate: -90, anchor: 'middle' });
  const rows = [['Variant', 'Ring (color · intensity)', 'Grip', 'Pennant', 'Floor arc', 'Front screen (title)', 'Rear screen (title)', 'Label']];
  st.forEach((s) => rows.push([s.id, `${s.band.emissive} · ${s.band.intensity}`, String(s.helpGrip.intensity), s.flag.visible ? `visible «${s.flag.letter}» ${s.flag.emissive}` : 'hidden', s.arrivalArc.visible ? `visible ${s.arrivalArc.emissive}` : 'hidden', s.frontScreen.title, s.rearScreen.title, s.helpLabel]));
  const t = table(26, 108, [22, 36, 14, 40, 28, 70, 66, 34], rows, { size: 2.0, rowH: 4.3 });
  c += t.svg;
  const map = [['Simulation state (MissionSim)', 'Appearance (robotLookFor)'], ['robot idle, attempt open', 'idle'], ['panel in «choose» / «confirm», or robot interact', 'help (help-confirm when confirming)'], ['robot guide', 'guiding'], ['robot paused', 'paused'], ['robot waiting_passenger (adaptive following)', 'follow_wait'], ['robot blocked (collisions on)', 'blocked'], ['robot arrived (it has arrived; the passenger not yet)', 'waiting'], ['attempt closed successfully', 'arrived'], ['C09 session (control = wizard)', 'oral variant; scripted reply in help']];
  const tm = table(26, 108 + t.h + 8, [92, 60], map, { size: 2.1, rowH: 4.3 });
  c += text(26, 108 + t.h + 6, 'MISSION → APPEARANCE MAPPING · src/apps/shared/robotLook.ts', { size: 2.6, weight: 700 }) + tm.svg;
  void sw;
  await writeSheet(meta('ROB-007', 'Compañero · visual behavior by state', 7, {
    scale: 'not to scale', projection: null,
    notes: ['Values read from the real materials after setState() (robot/data/companero.states.json). The renders use the settings of the robot view of the application.', 'Arrival is signaled by light (green ring), screens with «Has llegado ✓» ("You have arrived ✓"), the pennant (✓) and the floor arc; OBS-2: the arc lies behind the robot.', 'The pennant and the rear screen keep the active route while the passenger chooses again (D-025).'],
  }), c, [...SRC, 'src/apps/shared/robotLook.ts', 'docs/technical/robot/data/companero.states.json']);
}

// ------------------------------------------------------------------------------------------------ ROB-008
if (run('ROB-008')) {
  const svgSrc = readFileSync(abs('docs/technical/diagrams/robot-functional-architecture.svg'), 'utf8');
  const vb = /viewBox="([\d.\s-]+)"/.exec(svgSrc)![1]!.trim().split(/\s+/).map(Number);
  const W = 386, H = (W * vb[3]!) / vb[2]!;
  const id = /<svg id="([^"]+)"/.exec(svgSrc)![1]!;
  const inner = svgSrc.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  let c = `<svg id="${id}" class="flowchart" x="22" y="26" width="${W}" height="${H}" viewBox="${vb.join(' ')}">${inner}</svg>`;
  c += text(22, 22, 'LAYERED FUNCTIONAL ARCHITECTURE · implemented / not modeled / documented / proposals', { size: 3, weight: 700 });
  c += text(22, 26 + H + 6, 'Solid arrows: data or control flow inside the simulator. Dashed arrows: relation to what is not modeled, the real reference robot or a proposal.', { size: 2.3 });
  await writeSheet(meta('ROB-008', 'Compañero · functional architecture', 8, {
    // D6: revision B — the only content change is the deceleration of the kinematics box (independent review of phase D)
    // F.2: revision C — title block captions 2.2 mm; the labels «what can be pressed» and «drive type (§2)» of E2
    revision: 'C',
    scale: 'not to scale', projection: null, units: 'mm',
    sourceGeometry: ['docs/technical/diagrams/robot-functional-architecture.mmd'],
    notes: ['Rev. C (2026-12-13, F.2): title block captions enlarged to 2.2 mm; the diagram labels «what can be pressed» and «drive type (§2)» (E2) are kept.', 'Rev. B (2026-12-12, D6): corrected the deceleration of the kinematics. On arrival, the robot brakes at 0.5 m/s² (profile √(2·a·d)); 1.0 m/s² is only the cap for speed reduction (pause, wait or tight turn). Rev. A said «braking 1.0».', 'IMPLEMENTED: what exists in the code of 7976663 (sources in robot/CAPABILITIES.md). NOT MODELED: does not exist in the prototype and is not represented as existing.', 'DOCUMENTED: facts about the Incheon robot with a source in SOURCE_REGISTER.md; its sensors, dimensions and drive are not published (ROBOT_SPECIFICATION.md §2).', 'FUTURE PROPOSALS: possible lines of work, without specification or commitment; they are not features of the prototype.'],
  }), c, ['docs/technical/diagrams/robot-functional-architecture.mmd', 'ROBOT_SPECIFICATION.md']);
}

// ------------------------------------------------------------------------------------------------ ROB-009
if (run('ROB-009')) {
  const geo = JSON.parse(readFileSync(abs('docs/technical/robot/data/provisional.geometry.json'), 'utf8')) as { meshes: Array<{ name: string; geometry: string; params: Record<string, number>; bboxWorldMm: { min: number[]; max: number[]; size: number[]; centre: number[] }; material: { type: string; color: string | null }; source: string; local: { rotation: number[] } }> };
  const M = (n: string) => geo.meshes.find((m) => m.name === n)!;
  // tilt and screen center computed with the SAME formula as buildRobot.ts@8a91a40 L16–L22 from its params
  const pp = JSON.parse(readFileSync(abs('tools/docs/.cache/8a91a40/src/data/robot/robot-params.json'), 'utf8')) as Record<string, number>;
  const rr = Math.min(pp['width']!, pp['depth']!) / 2, headY = pp['height']! - pp['headRadius']!, bodyH = headY - pp['headRadius']! * 0.6 - pp['baseHeight']!;
  const tilt = Math.atan((rr - rr * pp['bodyTaper']!) / bodyH);
  const k = 100;
  const F = place(await view('provisional', VIEWS.front), 70, 230, k), S = place(await view('provisional', VIEWS.leftSide), 158, 230, k), T = place(await view('provisional', VIEWS.top), 300, 132, k);
  let c = drawView(F) + drawView(S) + drawView(T);
  c += centreLine(F.X(0), F.Y(-0.02), F.X(0), F.Y(1.44)) + centreLine(S.X(0), S.Y(-0.02), S.X(0), S.Y(1.44)) + centreLine(T.X(-0.32), T.Y(0), T.X(0.32), T.Y(0)) + centreLine(T.X(0), T.Y(0.32), T.X(0), T.Y(-0.32));
  const H = Math.max(...geo.meshes.map((m) => m.bboxWorldMm.max[1]!)) / 1000;
  c += dimV(F.Y(0), F.Y(H), F.X(-0.275) - 14, F.X(-0.275), F.X(-0.16), n0(H * 1000));
  c += dimV(F.Y(0), F.Y(M('base').bboxWorldMm.max[1]! / 1000), F.X(-0.275) - 7, F.X(-0.275), F.X(-0.275), n0(M('base').bboxWorldMm.max[1]!));
  c += dimV(F.Y(0), F.Y(pp['screenCenterHeight']!), F.X(0.275) + 10, F.X(0.275), F.X(0.15), n0(pp['screenCenterHeight']! * 1000));
  c += dimH(F.X(-0.275), F.X(0.275), F.Y(0) + 8, F.Y(0), F.Y(0), `Ø${n0(M('base').bboxWorldMm.size[0]!)}`);
  c += dimH(F.X(-0.15), F.X(0.15), F.Y(M('screen').bboxWorldMm.min[1]! / 1000) + 6, F.Y(M('screen').bboxWorldMm.min[1]! / 1000), F.Y(M('screen').bboxWorldMm.min[1]! / 1000), '300 screen');

  c += leader(S.X(M('screen').bboxWorldMm.centre[2]! / 1000), S.Y(1.0), S.X(0.36), S.Y(0.9), `Screen 300 × 420 tilted ${(((tilt) * 180) / Math.PI).toFixed(2)}° backward`) + text(S.X(0.36) + 4, S.Y(0.9) + 4, 'atan((r − r·taper) / body height), L21', { size: 2.1 });
  c += viewLabel(F.X(0), F.Y(H) - 7, 'ELEVATION') + viewLabel(S.X(0), S.Y(H) - 7, 'LEFT SIDE', 'observer at −X') + viewLabel(T.X(0), T.Y(0.3) - 6, 'VIEW B (top)', 'out of projection position');
  const rows = [['Part (variable)', 'Geometry', 'Envelope x×y×z (mm)', 'Material', 'Line']];
  for (const m of geo.meshes) rows.push([m.name, m.geometry.replace('Geometry', ''), m.bboxWorldMm.size.map((v) => n0(v)).join('×'), `${m.material.type.replace('Mesh', '').replace('Material', '')} ${m.material.color ?? ''}`, `L${m.source.split(':').at(-1)}`]);
  const t = table(232, 24, [28, 24, 50, 54, 14], rows, { size: 2.1 });
  c += t.svg + text(232, 21, 'PARTS · buildRobot.ts @ 8a91a40', { size: 2.8, weight: 700 });
  c += scaleBar(FRAME.x0 + 10, FRAME.y1 - 8, 500, 10, 'mm');
  await writeSheet(meta('ROB-009', 'Provisional robot (8a91a40) · reduced drawing', 9, {
    scale: '1:10', sourceGeometry: ['src/scene/robot/buildRobot.ts @ 8a91a40', 'src/data/robot/robot-params.json @ 8a91a40'],
    notes: ['Robot of the academic reference 8a91a40, the one that appears in cases C01–C10 of the academic report. Parametric archetype (D-005): it is not the design of the Incheon robot.', 'Geometry reconstructed by running the original builder of 8a91a40 (git archive) unchanged. The part names are the variable identifiers of the code (only `screen` had a name).', 'The screen texture was drawn in the React component Actors.tsx of 8a91a40 and is not part of the builder: the GLB (models/robot/provisional_8a91a40.glb) does not include it.'],
  }), c, [], { provisionalCommit: '8a91a40' });
}

// ------------------------------------------------------------------------------------------------ ROB-010
if (run('ROB-010')) {
  const { modelInfo } = await import('./models.ts');
  const ids = ['proto', 'provisional', 'faro', 'companero'] as const;
  const k = 50; const floorY = 150; let c = line(24, floorY, 405, floorY, LW.thin);
  const rows = [['', 'Phase 0 prototype', 'Provisional robot', 'Concept A «Faro»', 'Concept B «Compañero»']];
  const info: Record<string, string[]> = {};
  for (const [i, id] of ids.entries()) {
    const r = await view(id, VIEWS.front); const x = 60 + i * 88;
    const p = place(r, x, floorY, k); c += drawView(p);
    const g = JSON.parse(readFileSync(abs(`docs/technical/robot/data/${id}.geometry.json`), 'utf8')) as { meshCount: number; triangles: number; envelopeMm: { all: { min: number[]; max: number[] }; withoutArrivalArc?: { min: number[]; max: number[] } } };
    const e = g.envelopeMm.withoutArrivalArc ?? g.envelopeMm.all; const mi = modelInfo(id);
    c += viewLabel(x, floorY + 9, mi.name.replace(' (final version)', '').replace(' (parametric archetype)', '').replace(' (archetype)', ''), `${mi.commit} · ${mi.date}`);
    info[id] = [`${n0(e.max[0]! - e.min[0]!)} × ${n0(e.max[2]! - e.min[2]!)} × ${n0(e.max[1]! - e.min[1]!)}`, `${g.meshCount} / ${g.triangles}`, mi.decisions.join(', '), ({ proto: 'Form study (phase 0)', provisional: 'Cases C01–C10 of the academic report', faro: 'Proposal not chosen', companero: 'Robot of the final simulator' } as Record<string, string>)[id]!];
  }
  ['Envelope x × z × y (mm)', 'Meshes / triangles', 'Decisions', 'Role'].forEach((h, j) => rows.push([h, ...ids.map((id) => info[id]![j]!)]));
  const t = table(24, 172, [34, 42, 42, 42, 44], rows, { size: 2.0, rowH: 4.6 });
  c += t.svg;
  await writeSheet(meta('ROB-010', 'Robot design evolution', 10, {
    scale: '1:20', projection: null, sourceGeometry: ['tools/robot-proto/robot-geometry.mjs', 'buildRobot.ts @ 8a91a40', 'conceptA.ts', 'conceptB.ts'],
    notes: ['Front elevations at the same scale and on the same floor line, computed with the original builders of each version.', 'The phase 0 prototype includes a «sensorBand» band that its own code describes as a generic marker, not as a sensor of the real robot. Faro: all its parts visible.', 'Compañero replaces the archetype in the mission (D-025); Faro is kept as a record of the proposal that was not chosen (D-024).'],
  }), c, ['tools/robot-proto/robot-geometry.mjs', 'src/scene/robot/concepts/conceptA.ts', ...SRC]);
}

// ------------------------------------------------------------------------------------------------ VAL-ROB-001 (validation sheet)
if (run('VAL-ROB-001')) {
  const cmp = JSON.parse(readFileSync(abs('docs/technical/validation/robot/comparison.json'), 'utf8')) as { boundingBoxes: { maxGlbDiff: number; maxBlenderDiff: number; tolerance: number }; silhouettes: { views: Record<string, { iouWebglBlender: number; drawnLinesOnGeometry: number; drawnLinesOnGeometryAll?: number; renderedOutlineDrawn: number; edgeOnSamplesByPart?: Record<string, number> }> } };
  const EXT = { front: { l: -0.6, r: 0.6, b: -0.05, t: 2.0 }, leftSide: { l: -0.65, r: 0.35, b: -0.05, t: 2.0 } } as const;
  let c = '';
  for (const [row, v] of (['front', 'leftSide'] as const).entries()) {
    const e = EXT[v], hmm = 94, sc = hmm / ((e.t - e.b) * 1000), wmm = (e.r - e.l) * 1000 * sc, y0 = 30 + row * 116;
    let x = 26;
    c += text(26, y0 - 4, v === 'front' ? 'ELEVATION · silhouettes at 1 px = 1 mm' : 'LEFT SIDE · silhouettes at 1 px = 1 mm', { size: 2.6, weight: 700 });
    for (const [p, l] of [[`docs/technical/validation/robot/webgl_${v}_shaded.png`, 'WebGL (application)'], [`docs/technical/validation/robot/blender_${v}_mask.png`, 'Blender (silhouette)']] as const) { c += image(x, y0, wmm, hmm, embed(p, 700)) + text(x + wmm / 2, y0 + hmm + 5, l, { size: 2.2, anchor: 'middle' }); x += wmm + 6; }
    const r = await view('companero', VIEWS[v]!); const P = place(r, x - e.l * 1000 * sc, y0 + e.t * 1000 * sc, 1000 * sc);
    c += `<g opacity="0.22">${image(x, y0, wmm, hmm, embed(`docs/technical/validation/robot/webgl_${v}_mask.png`, 700), false)}</g>`;
    c += drawView(P, { lw: 0.25 }).replace(/stroke="#111111"/g, 'stroke="#d1341c"');
    c += rect(x, y0, wmm, hmm, LW.thin) + text(x + wmm / 2, y0 + hmm + 5, 'Drawing (lines) over the silhouette', { size: 2.2, anchor: 'middle' });
  }
  const app = 'docs/technical/renders/app/app_robot-concepts_board-B.jpg';
  c += image(232, 24, 176, 105.6, embed(app, 1400)) + text(232, 133.5, 'Capture of the real application: ?view=robot-concepts&board=B (src/ identical to 7976663)', { size: 2.2 });
  const sv = cmp.silhouettes.views; const pct = (n: number) => `${(100 * n).toFixed(2)} %`;
  const edgeOn = ['front', 'leftSide', 'top'].map((v) => { const p = Object.entries(cmp.silhouettes.views[v]!.edgeOnSamplesByPart ?? {}); return p.length ? `${{ front: 'elevation', leftSide: 'side', top: 'plan' }[v]}: ${p.map(([k, n]) => `${k} ${n}`).join(', ')}` : null; }).filter(Boolean).join('; ') || 'none';
  const rows = [['Check', 'Elevation', 'Side', 'Plan', 'Threshold'],
    ['WebGL / Blender silhouette IoU', ...['front', 'leftSide', 'top'].map((v) => sv[v]!.iouWebglBlender.toFixed(4)), '≥ 0.98'],
    ['Drawing lines on the geometry (all)', ...['front', 'leftSide', 'top'].map((v) => pct(sv[v]!.drawnLinesOnGeometryAll ?? sv[v]!.drawnLinesOnGeometry)), '—'],
    ['  without edge-on flat parts ¹', ...['front', 'leftSide', 'top'].map((v) => pct(sv[v]!.drawnLinesOnGeometry)), '≥ 99 %'],
    ['Rendered outline drawn', ...['front', 'leftSide', 'top'].map((v) => pct(sv[v]!.renderedOutlineDrawn)), '≥ 98 %']];
  const t = table(232, 145, [62, 26, 26, 26, 22], rows, { size: 2.2 });
  c += text(232, 142, 'SIMULATOR · DRAWING · BLENDER CORRESPONDENCE', { size: 2.8, weight: 700 }) + t.svg;
  c += text(232, 145 + t.h + 6, `Per-part envelopes (12): GLB max. ${cmp.boundingBoxes.maxGlbDiff.toFixed(3)} mm · Blender max. ${cmp.boundingBoxes.maxBlenderDiff.toFixed(3)} mm`, { size: 2.3 }) + text(232, 145 + t.h + 10, `relative to the source (tolerance ${String(cmp.boundingBoxes.tolerance)} mm; the source JSON rounds to 0.1 mm).`, { size: 2.3 });
  await writeSheet(meta('VAL-ROB-001', 'Validation · simulator, drawing and Blender', 1, {
    scale: 'not to scale', projection: null, sheetCount: 1,
    notes: ['Orthographic silhouettes at 1 px = 1 mm of the same geometry: WebGL with the application settings and Blender (Workbench) from the exported GLB. Data: validation/robot/comparison.json.', 'The drawing lines (in red) are overlaid on the WebGL silhouette with the same transformation; the pennant and the arc appear as phantom lines (dash and double dot).', 'The silhouette does not distinguish textures: the visual equivalence of screens and labels is verified in ROB-006 (textures exported by the same code).', `¹ Filtered figure, not a total coverage: it excludes the samples of the flat parts seen exactly edge-on (${edgeOn}), which are drawn as a line but WebGL does not rasterize. Criterion changed in phase C after fixing the chaining in lib/hlr.ts; in B the figure was 100 % because the bug lost those edges.`],
  }), c, ['docs/technical/validation/robot/comparison.json']);
}

await closeBrowser();
export {};

