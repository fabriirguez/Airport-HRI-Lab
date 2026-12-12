// C · Generated T4 documents (deterministic, from the scene geometry, the plan, the check-in configuration and the
// navigation data): DIMENSIONS.md, NAVIGATION.md, OBSERVATIONS.md and data/t4.dimensions.json. README.md and SOURCES.md
// are written by hand. Usage: node --no-warnings tools/docs/t4/docs-md.ts
import { readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { abs, lineOf } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';
import { loadCheckin, loadPlan, PATHS } from '../lib/sources.ts';
import { groupBox, meshBox, scene, sourceConst } from './common.ts';
import { loadSceneGlb } from './scene.ts';
import { t12Schematic, MEASUREMENTS, SCALE } from './data.ts';

const D = 'docs/technical/t4', cmd = 'node --no-warnings tools/docs/t4/docs-md.ts';
const T = 'src/scene/Terminal.tsx', CK = 'src/scene/Checkin.tsx';
const plan = loadPlan(), checkin = loadCheckin(plan), t = t12Schematic(), M = t.metres;
const m2 = (v: number) => (Math.round(v * 100) / 100).toFixed(2).replace('.', ',');
const m3 = (v: number) => (Math.round(v * 1000) / 1000).toFixed(3).replace('.', ',');
const code = (file: string, needle: string) => { const l = lineOf(file, needle); return `[${file.split('/').at(-1)} L${l}](../../../${file}#L${l})`; };
const el = (id: string) => plan.elements.find((e) => e.id === id)!;
const fp = el('SECTOR').shape, fpDepth = fp.kind === 'polygon' ? Math.max(...fp.points.filter((p) => p.x === 144).map((p) => p.y)) : NaN;
const roofSurf = new THREE.Box3().setFromBufferAttribute(scene('ab').filter((m) => m.path === 'roof')[0]!.mesh.geometry.attributes['position'] as THREE.BufferAttribute);
const ROOF_BASE = sourceConst(T, 'ROOF_BASE'), ROOF_AMPLITUDE = sourceConst(T, 'ROOF_AMPLITUDE'), DESK = sourceConst(CK, 'DESK', true);

// ------------------------------------------------------------------ dimensions (value measured on the meshes)
type Cls = 'documentada' | 'inferida' | 'didáctica' | 'supuesto' | 'implementada';
interface Dim { id: string; element: string; value: number; unit: 'm'; measuredOn: string; cls: Cls; basis: string; uncertainty: string; code: string }
const i2 = meshBox('ab', 'I2', 0), i1 = meshBox('ab', 'I1', 0), py2 = meshBox('ab', 'PY-2', 1), py3 = meshBox('ab', 'PY-3', 1), b2 = meshBox('ab', 'BAND-2', 0), b3 = meshBox('ab', 'BAND-3', 0), s3 = meshBox('ab', 'S-3', 0);
const wNorth = meshBox('ab', 'W-NORTH', 0), wWest = meshBox('ab', 'W-WEST', 0), spine = meshBox('ab', 'I2', 2), base = meshBox('ab', 'PY-2', 0), knot = meshBox('ab', 'PY-2', 2);
const rng = (k: string) => `T-12: ${m2(M[k]!.mAtRef)} (escalas ${m2(M[k]!.rangeByAxes[0])}–${m2(M[k]!.rangeByAxes[1])}; con lectura ${m2(M[k]!.rangeWithReading[0])}–${m2(M[k]!.rangeWithReading[1])})`;
const strip = meshBox('facturacion', 'checkin/desks-I2-west/strip-I2-west', 0), gant = meshBox('facturacion', 'checkin/desks-I2-west', 2), sign = meshBox('facturacion', 'checkin/block-CK-A', 1), board = groupBox('facturacion', (m) => m.path === 'checkin/board/board-face');
const kiosk = meshBox('facturacion', 'kiosks', 0);
const dims: Dim[] = [
  { id: 'T4.sector.width', element: 'Largo del sector (x)', value: meshBox('ab', 'W-NORTH', 0).max.x, unit: 'm', measuredOn: 'muro W-NORTH', cls: 'inferida', basis: 'D-021: 4 pasos de isla entre los ejes de los pasillos R1/R2 y R5/R6', uncertainty: `T-12: ${m2(t.section.length)} (${m2(t.section.lengthRange[0])}–${m2(t.section.lengthRange[1])})`, code: code(PATHS.plan, '"width": 144') },
  { id: 'T4.sector.depth', element: 'Fondo del vestíbulo (límite del sector)', value: fpDepth, unit: 'm', measuredOn: 'polígono SECTOR (plano)', cls: 'documentada', basis: 'T-14: edificio de 350 × 57 m', uncertainty: rng('hallDepth'), code: code(PATHS.plan, '"id": "SECTOR"') },
  { id: 'T4.facade.axis', element: 'Eje de la fachada acristalada (y)', value: (s3.min.z + s3.max.z) / 2, unit: 'm', measuredOn: 'paño de S-3', cls: 'implementada', basis: 'rectángulos S-1…S-5 del plano (y 56,6–57,0)', uncertainty: '—', code: code(T, 'function Glass') },
  { id: 'T4.island.width', element: 'Ancho de isla', value: i2.max.x - i2.min.x, unit: 'm', measuredOn: 'cuerpo de I2', cls: 'inferida', basis: 'T-12 × escala, redondeado (D-021)', uncertainty: rng('islandWidth'), code: code(T, 'function Island') },
  { id: 'T4.island.length', element: 'Largo de isla (N–S)', value: i2.max.z - i2.min.z, unit: 'm', measuredOn: 'cuerpo de I2', cls: 'inferida', basis: 'T-12 × escala (D-021)', uncertainty: rng('islandLength'), code: code(T, 'function Island') },
  { id: 'T4.island.pitch', element: 'Paso entre islas', value: i2.min.x - i1.min.x, unit: 'm', measuredOn: 'cuerpos de I1 e I2', cls: 'inferida', basis: 'T-12 × escala = 2 × 18 m (T-13), D-021', uncertainty: rng('islandPitch'), code: code(PATHS.plan, '"id": "I2"') },
  { id: 'T4.aisle', element: 'Pasillo entre islas', value: i2.min.x - i1.max.x, unit: 'm', measuredOn: 'cuerpos de I1 e I2', cls: 'inferida', basis: 'paso − ancho (D-021)', uncertainty: '—', code: code(PATHS.plan, '"id": "I2"') },
  { id: 'T4.clear.north', element: 'Holgura norte de las islas', value: i2.min.z, unit: 'm', measuredOn: 'cuerpo de I2 (desde y = 0)', cls: 'inferida', basis: 'T-12 × escala (D-021)', uncertainty: rng('northClear'), code: code(PATHS.plan, '"id": "I2"') },
  { id: 'T4.clear.south', element: 'Holgura sur de las islas (hasta y = 57)', value: fpDepth - i2.max.z, unit: 'm', measuredOn: 'cuerpo de I2 y SECTOR', cls: 'didáctica', basis: 'ajustada para que el fondo sume 57 m (D-021)', uncertainty: rng('southClear'), code: code(PATHS.plan, '"id": "I2"') },
  { id: 'T4.band.depth', element: 'Banda de huecos (y = 57 → fin)', value: b3.max.z - fpDepth, unit: 'm', measuredOn: 'suelo de BAND-3', cls: 'inferida', basis: 'T-12 × escala (D-021)', uncertainty: rng('southBand'), code: code(T, 'function Blocked') },
  { id: 'T4.access.AC2', element: 'Ancho del acceso AC-2', value: b3.min.x - b2.max.x, unit: 'm', measuredOn: 'hueco BAND-2 / BAND-3', cls: 'inferida', basis: 'T-12 × escala (D-021)', uncertainty: rng('accessWidthAC2'), code: code(PATHS.plan, '"id": "BAND-3"') },
  { id: 'T4.pillar.pitch', element: 'Paso de los pilares en Y', value: (py3.min.x + py3.max.x) / 2 - (py2.min.x + py2.max.x) / 2, unit: 'm', measuredOn: 'fustes de PY-2 y PY-3', cls: 'inferida', basis: 'como aparecen dibujados en T-12 (D-021); T-13 da puntales cada 18 m', uncertainty: rng('pillarPitch'), code: code(T, 'function Column') },
  { id: 'T4.pillar.row', element: 'Fila de pilares (y)', value: (py2.min.z + py2.max.z) / 2, unit: 'm', measuredOn: 'fuste de PY-2', cls: 'inferida', basis: 'a media profundidad de las islas, como en T-12', uncertainty: `T-12: ${m2(t.pillars.y)}`, code: code(PATHS.plan, '"id": "PY-2"') },
  { id: 'T4.pillar.trunkTop', element: 'Altura del fuste (nudo)', value: (knot.min.y + knot.max.y) / 2, unit: 'm', measuredOn: 'nudo de PY-2', cls: 'supuesto', basis: 'D-029 (acabado procedural)', uncertainty: 'sin fuente', code: code(T, 'const trunkTop = 7') },
  { id: 'T4.pillar.base', element: 'Zócalo del pilar: altura · Ø inferior', value: base.max.y, unit: 'm', measuredOn: 'zócalo de PY-2', cls: 'supuesto', basis: `D-029; Ø ${m2(base.max.x - base.min.x)} = 2 × radio del círculo del plano`, uncertainty: 'sin fuente', code: code(T, 'cylinderGeometry args={[c.r * 0.75') },
  { id: 'T4.roof.crest', element: 'Cubierta: altura de cresta', value: roofSurf.max.y, unit: 'm', measuredOn: 'superficie de cubierta', cls: 'supuesto', basis: `ROOF_BASE ${m2(ROOF_BASE)} + ROOF_AMPLITUDE ${m2(ROOF_AMPLITUDE)} (D-018, D-029)`, uncertainty: 'sin fuente', code: code(T, 'export const ROOF_BASE') },
  { id: 'T4.roof.trough', element: 'Cubierta: altura de valle', value: roofSurf.min.y, unit: 'm', measuredOn: 'superficie de cubierta', cls: 'supuesto', basis: 'D-018, D-029; periodo 18 m (módulo de T-13), cresta en x = 6 m', uncertainty: 'sin fuente', code: code(T, 'const roofY') },
  { id: 'T4.island.body', element: 'Altura del cuerpo de isla', value: i2.max.y, unit: 'm', measuredOn: 'cuerpo de I2', cls: 'supuesto', basis: 'D-018', uncertainty: 'sin fuente', code: code(T, 'function Island') },
  { id: 'T4.island.spine', element: 'Altura de la espina central', value: spine.max.y, unit: 'm', measuredOn: 'espina de I2', cls: 'supuesto', basis: 'D-018', uncertainty: 'sin fuente', code: code(T, 'function Island') },
  { id: 'T4.wall.cut', element: 'Tabiques de corte W-WEST / W-EAST (altura)', value: wWest.max.y, unit: 'm', measuredOn: 'W-WEST', cls: 'didáctica', basis: 'límite del sector modelado, no un muro real (D-021)', uncertainty: '—', code: code(T, 'function Wall') },
  { id: 'T4.wall.north', element: 'Muro norte (altura · espesor)', value: wNorth.max.y, unit: 'm', measuredOn: 'W-NORTH', cls: 'supuesto', basis: `espesor ${m2(wNorth.max.z - wNorth.min.z)} del plano; altura D-018`, uncertainty: 'sin fuente', code: code(T, 'function Wall') },
  { id: 'T4.desk.pitch', element: 'Paso de mostradores', value: checkin.config.numbering.pitch, unit: 'm', measuredOn: 'configuración de facturación (posiciones de mostrador)', cls: 'supuesto', basis: 'D-028 (cotas estimadas)', uncertainty: 'sin fuente', code: code(PATHS.checkin, '"pitch"') },
  { id: 'T4.desk.height', element: 'Altura del frente de mostrador', value: DESK['height']!, unit: 'm', measuredOn: 'frentes de I2 oeste', cls: 'supuesto', basis: 'D-028', uncertainty: 'sin fuente', code: code(CK, 'export const DESK') },
  { id: 'T4.desk.gantry', element: 'Pórtico (altura con viga)', value: gant.max.y, unit: 'm', measuredOn: 'pórtico de I2 oeste', cls: 'supuesto', basis: 'D-028', uncertainty: 'sin fuente', code: code(CK, 'export const DESK') },
  { id: 'T4.desk.strip', element: 'Tira de números (borde superior)', value: strip.max.y, unit: 'm', measuredOn: 'tira de I2 oeste', cls: 'supuesto', basis: `de ${m2(strip.min.y)} a ${m2(strip.max.y)} m (D-028)`, uncertainty: 'sin fuente', code: code(CK, 'export const DESK') },
  { id: 'T4.block.sign', element: 'Rótulo de bloque (borde inferior del marco)', value: sign.min.y, unit: 'm', measuredOn: 'marco del rótulo CK-A', cls: 'supuesto', basis: `marco ${m2(sign.max.x - sign.min.x)} × ${m2(sign.max.y - sign.min.y)} m (D-028)`, uncertainty: 'sin fuente', code: code(CK, 'function BlockSignage') },
  { id: 'T4.board.width', element: 'Panel de salidas (ancho)', value: board.max.x - board.min.x, unit: 'm', measuredOn: 'cara del panel', cls: 'supuesto', basis: `borde inferior a ${m2(board.min.y)} m, visible entero desde START-1 (D-028)`, uncertainty: 'sin fuente', code: code(PATHS.checkin, '"board"') },
  { id: 'T4.kiosk', element: 'Quiosco de autofacturación (huella)', value: 0.55, unit: 'm', measuredOn: `cuerpos de quiosco (Box3 ${m2(kiosk.max.x - kiosk.min.x)} × ${m2(kiosk.max.z - kiosk.min.z)} los tres)`, cls: 'supuesto', basis: 'D-028', uncertainty: 'sin fuente', code: code(T, 'function SelfServiceKiosks') },
];
const JSONOUT = `${D}/data/t4.dimensions.json`;
writeFileSync(abs(JSONOUT), JSON.stringify({ schema: 'airport-hri-lab/t4-dimensions@1', units: 'm', method: 'Box3 de las mallas de la escena real (GLB exportado de <Terminal>), salvo donde se indica', classes: { documentada: 'publicada por una fuente verificada', inferida: 'proporción medida en T-12 × escala de referencia (D-021)', didáctica: 'decisión de diseño de la simulación', supuesto: 'supuesto de simulación sin fuente (estimado)', implementada: 'resulta del código a partir de otros valores' }, dims: dims.map((d) => ({ ...d, value: Number(d.value.toFixed(4)) })) }, null, 2) + '\n');
record(JSONOUT, { format: 'json', reproducibility: 'geometric', command: cmd, units: 'm', sources: ['docs/technical/models/t4/terminal_ab_geometry.glb', 'docs/technical/models/t4/terminal_facturacion_geometry.glb', PATHS.plan, PATHS.checkin, MEASUREMENTS, SCALE, 'tools/docs/t4/docs-md.ts'] });

const dimTable = dims.map((d) => `| \`${d.id}\` | ${d.element} | **${m2(d.value)}** | ${d.measuredOn} | ${d.cls} | ${d.basis} | ${d.uncertainty} | ${d.code} |`).join('\n');
writeFileSync(abs(`${D}/DIMENSIONS.md`), `# T4-P2 · dimensiones con su procedencia

Generado por \`tools/docs/t4/docs-md.ts\`. Datos: [data/t4.dimensions.json](data/t4.dimensions.json). **Todos los valores se miden sobre las mallas de la escena real** (GLB exportado de \`<Terminal>\` en el commit \`7976663\`), salvo los dos que se leen de la configuración (paso de mostradores, huella del quiosco). La columna «Clase» dice de dónde viene el número; «Incertidumbre / referencia» da el rango de las mediciones propias sobre T-12 cuando existe.

Clases:
- **documentada:** publicada por una fuente verificada de [SOURCE_REGISTER.md](../../../SOURCE_REGISTER.md) (T-13, T-14).
- **inferida:** proporción medida por nosotros en T-12 y convertida con la escala de referencia ${String(t.scaleMPerPx).replace('.', ',')} m/px (rango ${String(t.scaleRangeMPerPx[0]).replace('.', ',')}–${String(t.scaleRangeMPerPx[1]).replace('.', ',')}), aprobada en D-021.
- **didáctica:** decisión de diseño de la simulación (situación de mostradores, zonas de espera, tabiques de corte).
- **supuesto:** **supuesto de simulación** sin fuente: alturas, cubierta, pilares y mobiliario (D-018, D-028, D-029). Son estimaciones; no se deben citar como medidas de la T4.
- **implementada:** resulta del código a partir de otros valores.

| ID | Elemento | Valor (m) | Medido sobre | Clase | Base | Incertidumbre / referencia | Código |
|---|---|---|---|---|---|---|---|
${dimTable}

## Diferencias conocidas con las referencias (documentadas, no corregidas)

- **Pilares.** El modelo tiene una sola fila de 5 árboles en Y cada 36 m, como aparecen **dibujados** en T-12 (D-021). T-13 describe una modulación estructural de 9 × 18 m y puntales cada 18 m en sentido longitudinal; el modelo no afirma el número real de soportes.
- **Cubierta.** La superficie solo varía con x (onda de ${m2(ROOF_AMPLITUDE)} m alrededor de ${m2(ROOF_BASE)} m, periodo 18 m). T-13 describe vigas de cubierta en ala de gaviota de 72 m de envergadura cada 9 m. El modelo es un acabado procedural (D-029), no una reconstrucción de la cubierta.
- **Fachada.** Montantes cada ≈ 3 m (\`Math.round(w / 3)\` por paño); T-13 da una modulación de fachada de 9 m. La altura de cada paño es la de la cubierta en su extremo oeste − 1 m (T4-OBS-2).
- **Color de los pilares.** Pasa de amarillo a naranja con x dentro del sector (\`COLUMN_FROM\` → \`COLUMN_TO\`); es un recurso visual del modelo, no una medida del gradiente real.
- **Holguras.** El ancho de isla (14,00) y la holgura sur (9,50) quedan fuera del rango por escalas y dentro del rango con lectura: el ancho se redondeó y la holgura sur se ajustó para que el fondo sume 57 m (D-021). Comparación completa en la lámina [T4-010](sheets/T4-010.pdf).
`);
record(`${D}/DIMENSIONS.md`, { format: 'markdown', reproducibility: 'geometric', command: cmd, sources: [JSONOUT, 'tools/docs/t4/docs-md.ts'] });

// ------------------------------------------------------------------ navigation
const nav = JSON.parse(readFileSync(abs(`${D}/data/navigation.json`), 'utf8')) as { params: { robotNav: { footprintRadius: number; clearance: number }; passengerNav: { footprintRadius: number; clearance: number }; cellSize: number }; scenarios: Record<'ab' | 'facturacion', { scenarioId: string; withFurniture: boolean; furniture: string[]; robotHome: { x: number; y: number }; start: { x: number; y: number }; robotGrid: { cols: number; rows: number; cells: number; blocked: number; inflation: number; guaranteedClearance: number; discretisationMargin: number }; passengerGrid: { blocked: number; cells: number; inflation: number }; routes: Array<{ id: string; kind: string; label: string; place: string; robotStop: { x: number; y: number }; waitCentre: { x: number; y: number }; robot: { length: number; expanded: number } | null; passenger: { length: number } | null }> }>; furnitureEffect: { robot: { newlyBlocked: number; newlyBlockedBy: Record<string, number> }; passenger: { newlyBlocked: number } }; referenceRoutes: { check: Array<{ id: string; robotM: number; robotRef: number; passengerM: number; passengerRef: number }> } };
const nf = (n: number) => n.toLocaleString('es-ES');
const sc = (k: 'ab' | 'facturacion') => nav.scenarios[k];
const routeRows = (['ab', 'facturacion'] as const).flatMap((k) => sc(k).routes.map((r) => `| ${k === 'ab' ? 'A/B' : 'facturación'} | ${r.label} | ${r.kind === 'flight' ? 'vuelo' : 'mostrador'} | ${r.place} | (${m2(r.robotStop.x)}; ${m2(r.robotStop.y)}) | ${r.robot ? m2(r.robot.length) : '—'} | ${r.passenger ? m2(r.passenger.length) : '—'} | ${r.robot ? nf(r.robot.expanded) : '—'} |`)).join('\n');
writeFileSync(abs(`${D}/NAVIGATION.md`), `# T4-P2 · navegación implementada (A/B frente a facturación)

Generado por \`tools/docs/t4/docs-md.ts\` desde [data/navigation.json](data/navigation.json), que \`tools/docs/t4/data.ts\` calcula con el código del simulador sin modificarlo: \`resolveDestinations\`, \`planWithFurniture\`, \`buildGrid\` y \`findPath\`. Láminas: [T4-008](sheets/T4-008.pdf) (rejillas) y [T4-009](sheets/T4-009.pdf) (rutas).

## Qué cambia entre escenarios

La misión usa el mobiliario de facturación como obstáculo **solo si el escenario declara la configuración de facturación** (${code('src/sim/mission/mission.ts', 'const navPlan = ck ? planWithFurniture(plan, ck) : plan')}):
- **A/B** (\`${sc('ab').scenarioId}\`): navega sin mobiliario. Dos destinos, los mostradores A y B.
- **Facturación** (\`${sc('facturacion').scenarioId}\`): navega con ${sc('facturacion').furniture.length} obstáculos de mobiliario (${sc('facturacion').furniture.join(', ')}). Destinos: tres vuelos (dos comparten la cola del bloque 796–799) y un mostrador por número.

## Rejillas

Celda de ${m2(nav.params.cellSize)} m, ${sc('ab').robotGrid.cols} × ${sc('ab').robotGrid.rows} = ${nf(sc('ab').robotGrid.cells)} celdas. Una celda está bloqueada si su centro queda a menos del **inflado** de un obstáculo o del borde del sector; inflado = huella + holgura + media diagonal de celda (${m3(sc('ab').robotGrid.discretisationMargin)} m).

| Rejilla | Huella + holgura (m) | Inflado (m) | Bloqueadas A/B | Bloqueadas facturación | Diferencia |
|---|---|---|---|---|---|
| Robot | ${m3(nav.params.robotNav.footprintRadius)} + ${m3(nav.params.robotNav.clearance)} (D-005) | ${m3(sc('ab').robotGrid.inflation)} | ${nf(sc('ab').robotGrid.blocked)} | ${nf(sc('facturacion').robotGrid.blocked)} | +${nf(nav.furnitureEffect.robot.newlyBlocked)} |
| Pasajero | ${m3(nav.params.passengerNav.footprintRadius)} + ${m3(nav.params.passengerNav.clearance)} | ${m3(sc('ab').passengerGrid.inflation)} | ${nf(sc('ab').passengerGrid.blocked)} | ${nf(sc('facturacion').passengerGrid.blocked)} | +${nf(nav.furnitureEffect.passenger.newlyBlocked)} |

Los recuentos del robot coinciden con la auditoría de la fase A (N-4 en [../validation/audit-verification.json](../validation/audit-verification.json)). Celdas añadidas por cada obstáculo de mobiliario (robot): ${Object.entries(nav.furnitureEffect.robot.newlyBlockedBy).map(([k, v]) => `${k} ${v}`).join(', ')}.

## Rutas A*

Robot: desde su reposo (${m2(sc('ab').robotHome.x)}; ${m2(sc('ab').robotHome.y)}) hasta la parada de la zona de espera de cada destino. Pasajero: desde START-1 (${m2(sc('ab').start.x)}; ${m2(sc('ab').start.y)}) hasta el centro de la zona de espera; es una **ruta de referencia**, porque en la sesión el pasajero lo mueve la persona participante. A* de 8 vecinos con suavizado por línea de visión (\`findPath\`).

| Escenario | Destino (pantalla) | Tipo | Lugar al que guía | Parada del robot | Robot (m) | Pasajero (m) | Nodos expandidos |
|---|---|---|---|---|---|---|---|
${routeRows}

Las rutas A/B coinciden con la referencia aprobada [docs/floorplans/t4-p2-checkin-routes.json](../../floorplans/t4-p2-checkin-routes.json) (D-022): ${nav.referenceRoutes.check.map((r) => `${r.id} ${m2(r.robotM)} / ${m2(r.passengerM)} m`).join('; ')}.

**Efecto del mobiliario:** a la misma cola del bloque 796–799 (zona WZ-CK-A), la ruta del robot no cambia (${m2(sc('facturacion').routes[0]!.robot!.length)} m), pero la de referencia del pasajero pasa de ${m2(sc('ab').routes[0]!.passenger!.length)} m a ${m2(sc('facturacion').routes[0]!.passenger!.length)} m porque las cintas de fila cierran el paso directo.
`);
record(`${D}/NAVIGATION.md`, { format: 'markdown', reproducibility: 'geometric', command: cmd, sources: [`${D}/data/navigation.json`, 'tools/docs/t4/docs-md.ts'] });

// ------------------------------------------------------------------ observations
const arms = (id: string) => [3, 4, 5, 6].map((i) => meshBox('ab', id, i));
const py1 = groupBox('ab', (m) => m.top === 'PY-1'), py5 = groupBox('ab', (m) => m.top === 'PY-5'), armE5 = arms('PY-5').reduce((a, b) => (b.max.x > a.max.x ? b : a));
const roofPos = scene('ab').filter((m) => m.path === 'roof')[0]!.mesh.geometry.attributes['position']!; const roofAt = new Map<number, number>();
for (let i = 0; i < roofPos.count; i++) roofAt.set(Math.round(roofPos.getX(i) * 1000) / 1000, roofPos.getY(i));
const glassGaps = ['S-1', 'S-2', 'S-3', 'S-4', 'S-5'].map((id) => { const g = meshBox('ab', id, 0); const hs = [...roofAt.entries()].filter(([x]) => x >= g.min.x - 1e-6 && x <= g.max.x + 1e-6).map(([, y]) => y - g.max.y); return { id, top: g.max.y, min: Math.min(...hs), max: Math.max(...hs) }; });
const signs = checkin.blocks.map((b) => { const ms = scene('facturacion').filter((m) => m.path.startsWith(`checkin/block-${b.id}`)); const bx = (i: number) => new THREE.Box3().setFromBufferAttribute(ms[i]!.mesh.geometry.attributes['position'] as THREE.BufferAttribute); return { id: b.id, plane: bx(0), twin: bx(1), frame: bx(2) }; });
const av = loadSceneGlb('docs/technical/models/t4/passenger_avatar.glb').map((m) => new THREE.Box3().setFromBufferAttribute(m.mesh.geometry.attributes['position'] as THREE.BufferAttribute));
writeFileSync(abs(`${D}/OBSERVATIONS.md`), `# T4-P2 · observaciones técnicas (sin corregir)

La versión entregada (\`final-2026-12-11\`, \`7976663\`) **no se modifica**. Estas observaciones se han medido sobre la geometría exportada de la escena real y se documentan como posibles mejoras futuras, igual que OBS-1 a OBS-3 del robot ([../robot/OBSERVATIONS.md](../robot/OBSERVATIONS.md)). Generado por \`tools/docs/t4/docs-md.ts\`.

| ID | Observación | Medida en la geometría | Código | Efecto visible | Mejora futura posible (no aplicada) |
|---|---|---|---|---|---|
| T4-OBS-1 | Los brazos de los pilares de los extremos **salen del sector**: se calculan a ±3,6 m del eje aunque PY-1 y PY-5 están a 0,6 m de los límites del sector (x = 0 y x = 144) | PY-1 llega a x = ${m2(py1.min.x)} m y PY-5 a x = ${m2(py5.max.x)} m (sector 0–144). El brazo este de PY-5 termina a ${m2(armE5.max.y)} m de altura, fuera de la cubierta | ${code(T, 'const arms = useMemo')} | En la vista general exterior el extremo del brazo de PY-5 asoma junto al borde de la cubierta ([render](../renders/webgl/t4_ab_overview.jpg)); en el interior no se percibe | Limitar los brazos al sector o recortar el sector con los pilares extremos fuera |
| T4-OBS-2 | Cada paño de fachada tiene **altura constante** (cubierta en su extremo oeste − 1 m) mientras la cubierta ondula sobre él | Distancia del borde superior del vidrio a la cubierta: ${glassGaps.map((g) => `${g.id} ${m2(g.min)} a ${m2(g.max)} m`).join('; ')} (negativo: el vidrio pasa por encima de la superficie de cubierta) | ${code(T, "case 'glass': return <Glass")} | Huecos y solapes entre vidrio y cubierta en el alzado sur ([T4-005](sheets/T4-005.pdf)) | Recortar el borde superior de cada paño con la función de la cubierta |
| T4-OBS-3 | El rótulo elevado de bloque se ve **en blanco**: sus dos caras con textura quedan dentro de la caja del marco | ${signs.map((s) => `${s.id}: caras en z = ${m3(s.plane.min.z)} y ${m3(s.twin.min.z)}; marco de z ${m3(s.frame.min.z)} a ${m3(s.frame.max.z)}`).join('; ')} | ${code(CK, 'boxGeometry args={[w + 0.08, h + 0.08, 0.04]}')} | Solo se ve el marco oscuro, en WebGL y en Cycles ([T4-007](sheets/T4-007.pdf)). La señalización del destino sigue presente en el panel de salidas y en las tiras de números | Separar las caras ±0,021 m del plano del marco, o reducir el grosor del marco |
| T4-OBS-4 | El avatar del pasajero **no toca el suelo**: la cápsula (radio 0,22, largo 1,10) está centrada a 0,85 m | Punto más bajo de la cápsula a ${m3(av[0]!.min.y)} m; cabeza hasta ${m3(av[1]!.max.y)} m | ${code('src/scene/Actors.tsx', 'capsuleGeometry args={[0.22, 1.1, 6, 12]}')} | Solo en las vistas de observación e investigador (la vista del pasajero es en primera persona) | Centrar la cápsula a 0,77 m |

Nota sobre T4-OBS-3 para la memoria, la presentación y las capturas de facturación: [T4-OBS-3_NOTA.md](T4-OBS-3_NOTA.md).

Otras diferencias de modelado, que no son defectos, están en [DIMENSIONS.md](DIMENSIONS.md) §«Diferencias conocidas».
`);
record(`${D}/OBSERVATIONS.md`, { format: 'markdown', reproducibility: 'geometric', command: cmd, sources: ['docs/technical/models/t4/terminal_ab_geometry.glb', 'docs/technical/models/t4/terminal_facturacion_geometry.glb', 'docs/technical/models/t4/passenger_avatar.glb', T, CK, 'src/scene/Actors.tsx', 'tools/docs/t4/docs-md.ts'] });
console.log(`DIMENSIONS.md (${dims.length} cotas) · NAVIGATION.md · OBSERVATIONS.md`);
console.log('OBS-2', JSON.stringify(glassGaps.map((g) => [g.id, m2(g.top), m2(g.min), m2(g.max)])));
console.log('OBS-3', JSON.stringify(signs.map((s) => [s.id, s.plane.min.z, s.twin.min.z, s.frame.min.z, s.frame.max.z])));
