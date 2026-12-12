// B2 (evaluation) · Editable DXF (AutoCAD R12 / AC1009, plain ASCII, no dependency) of the six orthographic views of
// Compañero, drawn at 1:1 in MILLIMETRES of the model (first-angle arrangement), from the same hidden-line computation as
// ROB-002. Layers: VISIBLE (continuous), OCULTA (dashed), FANTASMA (phantom, state-dependent parts), TEXTO.
// Usage: node --no-warnings tools/docs/robot/dxf.ts
import { writeFileSync } from 'node:fs';
import { abs } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';
import { VIEWS, type Pt } from '../lib/hlr.ts';
import { view } from './common.ts';

const OUT = 'docs/technical/robot/sheets/ROB-002.dxf';
// view origins in model mm (first angle: top below the front view, bottom above, left view on the right…)
const LAYOUT: Array<[keyof typeof VIEWS, number, number, string]> = [
  ['front', 0, 0, 'A ALZADO'], ['rightSide', -1300, 0, 'C LATERAL DERECHA (observador en +X)'], ['leftSide', 1300, 0, 'D LATERAL IZQUIERDA (observador en -X)'],
  ['rear', 2600, 0, 'E POSTERIOR'], ['top', 0, -900, 'B SUPERIOR'], ['bottom', 0, 2700, 'F INFERIOR'],
];
const g = (code: number, v: string | number) => `${code}\n${v}\n`;
let ents = '';
const lineEnt = (layer: string, a: Pt, b: Pt, ox: number, oy: number) => g(0, 'LINE') + g(8, layer) + g(10, (a[0] * 1000 + ox).toFixed(3)) + g(20, (a[1] * 1000 + oy).toFixed(3)) + g(30, 0) + g(11, (b[0] * 1000 + ox).toFixed(3)) + g(21, (b[1] * 1000 + oy).toFixed(3)) + g(31, 0);
const textEnt = (s: string, x: number, y: number, h = 40) => g(0, 'TEXT') + g(8, 'TEXTO') + g(10, x) + g(20, y) + g(30, 0) + g(40, h) + g(1, s);
let count = 0;
for (const [v, ox, oy, label] of LAYOUT) {
  const r = await view('companero', VIEWS[v]!);
  for (const [layer, lines] of [['VISIBLE', r.visible], ['OCULTA', r.hidden], ['FANTASMA', r.phantom]] as const) for (const l of lines) for (let i = 1; i < l.length; i++) { ents += lineEnt(layer, l[i - 1]!, l[i]!, ox, oy); count++; }
  ents += textEnt(label, ox - 400, oy + (v === 'top' ? -700 : v === 'bottom' ? -650 : -150), 35);
}
ents += textEnt('Airport HRI Lab · Compañero · ROB-002 (DXF de evaluación) · unidades: mm · escala 1:1 del modelo · commit 7976663', -1300, -1800, 40);
ents += textEnt('Generado desde las mallas de buildConceptB (tools/docs/robot/dxf.ts). No es un plano de fabricación.', -1300, -1870, 30);
const ltype = (name: string, desc: string, pattern: number[]) => g(0, 'LTYPE') + g(2, name) + g(70, 0) + g(3, desc) + g(72, 65) + g(73, pattern.length) + g(40, pattern.reduce((s, x) => s + Math.abs(x), 0)) + pattern.map((p) => g(49, p)).join('');
const layerT = (name: string, color: number, lt: string) => g(0, 'LAYER') + g(2, name) + g(70, 0) + g(62, color) + g(6, lt);
const dxf = g(0, 'SECTION') + g(2, 'HEADER') + g(9, '$ACADVER') + g(1, 'AC1009') + g(9, '$INSBASE') + g(10, 0) + g(20, 0) + g(30, 0) + g(9, '$LUNITS') + g(70, 2) + g(9, '$LTSCALE') + g(40, 10) + g(0, 'ENDSEC')
  + g(0, 'SECTION') + g(2, 'TABLES')
  + g(0, 'TABLE') + g(2, 'LTYPE') + g(70, 4) + ltype('CONTINUOUS', 'Solid line', []) + ltype('DASHED', '__ __ __', [6, -3]) + ltype('PHANTOM', '____ _ _ ____', [12, -3, 2, -3, 2, -3]) + g(0, 'ENDTAB')
  + g(0, 'TABLE') + g(2, 'LAYER') + g(70, 4) + layerT('VISIBLE', 7, 'CONTINUOUS') + layerT('OCULTA', 8, 'DASHED') + layerT('FANTASMA', 1, 'PHANTOM') + layerT('TEXTO', 7, 'CONTINUOUS') + g(0, 'ENDTAB')
  + g(0, 'ENDSEC') + g(0, 'SECTION') + g(2, 'ENTITIES') + ents + g(0, 'ENDSEC') + g(0, 'EOF');
writeFileSync(abs(OUT), dxf);
record(OUT, { format: 'dxf (R12/AC1009)', reproducibility: 'geometric', command: 'node --no-warnings tools/docs/robot/dxf.ts', units: 'mm', axes: 'vistas en el plano XY del DXF, Y hacia arriba', sources: ['src/scene/robot/concepts/conceptB.ts', 'tools/docs/robot/dxf.ts', 'tools/docs/lib/hlr.ts'], limitations: ['Evaluación: solo líneas (sin cotas asociativas). R12 no declara unidades en la cabecera: el texto del dibujo indica mm.'] });
console.log(`${OUT} · ${count} líneas`);
