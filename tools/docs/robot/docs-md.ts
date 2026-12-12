// B6 · Generated robot documents (deterministic, from the extracted data): COMPONENTS.md, STATES.md, DIMENSIONS.md and
// robot/data/companero.dimensions.json. Usage: node --no-warnings tools/docs/robot/docs-md.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { abs } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';
import { companeroDimensions } from './dimensions.ts';

const R = 'docs/technical/robot';
const n0 = (v: number) => (Math.abs(v - Math.round(v)) < 0.05 ? String(Math.round(v)) : v.toFixed(1).replace('.', ','));
const cmd = 'node --no-warnings tools/docs/robot/docs-md.ts';
const geo = JSON.parse(readFileSync(abs(`${R}/data/companero.geometry.json`), 'utf8')) as { meshes: Array<{ name: string; path: string; geometry: string; params: Record<string, unknown>; vertices: number; triangles: number; local: { position: number[]; rotation: number[] }; bboxWorldMm: { min: number[]; max: number[]; size: number[]; centre: number[] }; material: Record<string, unknown>; source: string }>; meshCount: number; triangles: number; envelopeMm: Record<string, { min: number[]; max: number[] }> };
const PART_NO = ['plinth', 'body', 'band', 'bezel', 'frontScreen', 'helpGrip', 'helpLabel', 'rearDisplay', 'pole', 'flagBack', 'flagFront', 'arrivalArc'];
const LABEL: Record<string, string> = { plinth: 'Zócalo', body: 'Cuerpo (carcasa)', band: 'Anillo luminoso 360°', bezel: 'Marco de pantalla', frontScreen: 'Pantalla frontal', helpGrip: 'Asidero «Pedir ayuda»', helpLabel: 'Rótulo impreso', rearDisplay: 'Pantalla trasera', pole: 'Mástil', flagBack: 'Banderín · cara trasera', flagFront: 'Banderín · cara delantera', arrivalArc: 'Arco de suelo' };
const FN: Record<string, string> = { plinth: 'visual', body: 'visual', band: 'señal de estado (color e intensidad)', bezel: 'visual', frontScreen: 'pantalla informativa (texto por estado); lo pulsable es el panel HTML', helpGrip: 'señal (brilla en espera y ayuda); sin función física', helpLabel: 'texto impreso; cambia en C09', rearDisplay: 'pantalla informativa trasera (ruta activa)', pole: 'visual', flagBack: 'señal: letra de destino o ✓ (según estado)', flagFront: 'señal: letra de destino o ✓ (según estado)', arrivalArc: 'señal de espera y llegada (según estado)' };

const { dims } = await companeroDimensions();
const dimOut = `${R}/data/companero.dimensions.json`;
writeFileSync(abs(dimOut), JSON.stringify({ schema: 'airport-hri-lab/robot-dimensions@1', units: 'mm', source: 'src/scene/robot/concepts/conceptB.ts @ 7976663', method: 'Box3 de las mallas reales, parámetros de geometría y raycast (tools/docs/robot/dimensions.ts)', dims }, null, 2) + '\n');
record(dimOut, { format: 'json', reproducibility: 'geometric', command: cmd, units: 'mm', sources: ['src/scene/robot/concepts/conceptB.ts', 'src/sim/nav/grid.ts', 'tools/docs/robot/dimensions.ts'] });

const rows = PART_NO.map((n, i) => { const m = geo.meshes.find((x) => x.name === n)!; const mat = m.material as { type: string; color: string; roughness?: number; metalness?: number; emissive?: string; emissiveIntensity?: number; toneMapped?: boolean; transparent?: boolean; opacity?: number };
  return `| ${i + 1} | \`${n}\` | ${LABEL[n]} | ${m.path.includes('/') ? m.path.split(' / ')[0] : '(raíz)'} | ${m.geometry.replace('Geometry', '')} | ${m.bboxWorldMm.size.map(n0).join(' × ')} | (${m.bboxWorldMm.centre.map(n0).join(', ')}) | ${mat.type.replace('Mesh', '').replace('Material', '')} ${mat.color}${mat.roughness !== undefined ? ` · r ${mat.roughness} · m ${mat.metalness}` : ''}${mat.emissive && mat.emissive !== '#000000' ? ` · emisión ${mat.emissive} × ${mat.emissiveIntensity}` : ''}${mat.toneMapped === false ? ' · sin tone mapping' : ''}${mat.transparent ? ` · opacidad ${mat.opacity}` : ''} | ${m.triangles} | ${FN[n]} | [L${m.source.split(':').at(-1)}](../../../src/scene/robot/concepts/conceptB.ts#L${m.source.split(':').at(-1)}) |`; }).join('\n');
const comp = `# Compañero · tabla de componentes

Generada por \`tools/docs/robot/docs-md.ts\` a partir de [data/companero.geometry.json](data/companero.geometry.json), que se extrae ejecutando \`buildConceptB()\` (\`src/scene/robot/concepts/conceptB.ts\`, commit \`7976663\`). **Son todas las piezas que existen en el modelo: ${geo.meshCount} mallas, ${geo.triangles} triángulos.** No hay ruedas, motores, sensores, batería, chasis ni piezas internas (ver [CAPABILITIES.md](CAPABILITIES.md)).

Sistema del robot: +Y arriba, +Z hacia delante, origen en el suelo y en el centro de la huella. Envolvente y centro en mm (Box3 en el sistema del robot). Material: tipo three.js, color base, rugosidad (r), metalicidad (m) y emisión. Los colores y la emisión del anillo, el asidero, el banderín y el arco cambian con el estado ([STATES.md](STATES.md)).

| Nº | Pieza | Nombre | Grupo | Geometría | Envolvente x × y × z | Centro (x, y, z) | Material (estado inicial) | Triáng. | Función | Código |
|---|---|---|---|---|---|---|---|---|---|---|
${rows}

Envolvente total sin el arco de suelo: **480 × 450 × 1950 mm** (x × z × y). Con el arco (solo visible en espera y llegada): x ±499 mm, z de −560 a +240 mm. Láminas: [ROB-001](sheets/ROB-001.pdf) (general), [ROB-003](sheets/ROB-003.pdf) (despiece), [ROB-005](sheets/ROB-005.pdf) (envolvente). Modelo: [companero_geometry.glb](../models/robot/companero_geometry.glb).
`;
writeFileSync(abs(`${R}/COMPONENTS.md`), comp);
record(`${R}/COMPONENTS.md`, { format: 'md', reproducibility: 'geometric', command: cmd, sources: [`${R}/data/companero.geometry.json`, 'tools/docs/robot/docs-md.ts'] });

const st = JSON.parse(readFileSync(abs(`${R}/data/companero.states.json`), 'utf8')) as { states: Array<{ id: string; label: string; band: { emissive: string; intensity: number }; helpGrip: { intensity: number }; flag: { visible: boolean; letter: string | null; emissive: string }; arrivalArc: { visible: boolean; emissive: string }; helpLabel: string; frontScreen: { title: string; big: string | null; sub: string | null; buttons: string[] }; rearScreen: { title: string; big: string | null; sub: string | null } }> };
const sr = st.states.map((s) => `| \`${s.id}\` | ${s.label} | ${s.band.emissive} × ${s.band.intensity} | ${s.helpGrip.intensity} | ${s.flag.visible ? `«${s.flag.letter}» ${s.flag.emissive}` : '—'} | ${s.arrivalArc.visible ? s.arrivalArc.emissive : '—'} | ${[s.frontScreen.title, s.frontScreen.big, s.frontScreen.sub, s.frontScreen.buttons.length ? `[${s.frontScreen.buttons.join('] [')}]` : null].filter(Boolean).join(' · ')} | ${[s.rearScreen.title, s.rearScreen.big, s.rearScreen.sub].filter(Boolean).join(' · ')} | ${s.helpLabel} | [frente](../renders/webgl/companero_${s.id}_front.jpg) · [espalda](../renders/webgl/companero_${s.id}_back.jpg) · [GLB](../models/robot/companero_${s.id}.glb) |`).join('\n');
const states = `# Compañero · estados visuales

Generada a partir de [data/companero.states.json](data/companero.states.json): para cada variante se llama al \`setState()\` real de \`buildConceptB\` (destino «A», opciones «Mostrador A» y «Mostrador B») y se leen los materiales y los textos de las pantallas. Lámina: [ROB-007](sheets/ROB-007.pdf). Correspondencia con la simulación: \`robotLookFor\` en \`src/apps/shared/robotLook.ts\`.

| Variante | Descripción | Anillo (emisión × intensidad) | Asidero | Banderín | Arco | Pantalla frontal | Pantalla trasera | Rótulo | Evidencia |
|---|---|---|---|---|---|---|---|---|---|
${sr}

## Correspondencia misión → aspecto (\`robotLookFor\`)

| Estado de la simulación | Variante |
|---|---|
| Intento abierto, robot \`idle\` | \`idle\` |
| Panel en «choose» o «confirm», o robot \`interact\` | \`help\` (\`help-confirm\` al confirmar) |
| Robot \`guide\` | \`guiding\` |
| Robot \`paused\` | \`paused\` |
| Robot \`waiting_passenger\` (seguimiento adaptativo, opcional) | \`follow_wait\` |
| Robot \`blocked\` (colisiones, opcional) | \`blocked\` |
| Robot \`arrived\` (ha llegado; el pasajero aún no ha cumplido los 3 s) | \`waiting\` |
| Intento cerrado con éxito | \`arrived\` |
| Sesión C09 (\`control = wizard\`) | variante oral (\`idle-oral\`); la respuesta del guion se muestra en \`help\` |

Durante una rectificación (el pasajero vuelve a elegir con una ruta activa), la pantalla frontal sigue al panel (\`help\`) mientras la trasera, el banderín, el anillo y el arco mantienen la ruta activa (D-025).
`;
writeFileSync(abs(`${R}/STATES.md`), states);
record(`${R}/STATES.md`, { format: 'md', reproducibility: 'geometric', command: cmd, sources: [`${R}/data/companero.states.json`, 'tools/docs/robot/docs-md.ts'] });

const dm = dims.map((d) => `| \`${d.id}\` | ${d.label} | **${n0(d.valueMm)}** | ${d.declaredMm !== undefined ? n0(d.declaredMm) : '—'} | ${d.from} | ${d.note ?? ''} |`).join('\n');
const dimsMd = `# Compañero · cotas y procedencia

Generada por \`tools/docs/robot/docs-md.ts\` ([data/companero.dimensions.json](data/companero.dimensions.json)). Cada cota se **calcula sobre la geometría implementada** (Box3 de las mallas, parámetros de las geometrías three.js o raycast) y, cuando existe, se compara con la constante de diseño de \`B_DIMENSIONS\` (\`conceptB.ts\` L10). Todas las dimensiones del robot son **supuestos de diseño del proyecto** (D-024): no son medidas de un robot fabricado ni del robot de Incheon.

| ID | Cota | Valor (mm) | Constante declarada (mm) | Cómo se obtiene | Nota |
|---|---|---|---|---|---|
${dm}
`;
writeFileSync(abs(`${R}/DIMENSIONS.md`), dimsMd);
record(`${R}/DIMENSIONS.md`, { format: 'md', reproducibility: 'geometric', command: cmd, sources: [dimOut, 'tools/docs/robot/docs-md.ts'] });
console.log('COMPONENTS.md · STATES.md · DIMENSIONS.md · companero.dimensions.json');
