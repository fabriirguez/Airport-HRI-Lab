// SVG (semantic layers) -> FloorPlan JSON + inventory. Deterministic output. Usage: node tools/floorplan/compile.ts [in.svg] [out.json] [inventory.md]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname } from 'node:path';
import { parseSync } from 'svgson';
import type { INode } from 'svgson';
import { floorPlanSchema, type FloorPlan, type PlanElement, type Counter, type WaitZone, type ElementType } from '../../src/sim/world/floorplan.ts';
import type { Shape } from '../../src/sim/world/geometry.ts';

const LAYER_TYPES: Record<string, ElementType> = {
  footprint: 'footprint', walls: 'wall', glass: 'glass', columns: 'column', islands: 'island', counters: 'counter',
  'nav-blocked': 'blocked', 'nav-slow': 'slow', pois: 'poi', waitZones: 'waitZone', start: 'start',
};

export function compileFloorplan(svgText: string): { plan: FloorPlan; inventory: string } {
  const root = parseSync(svgText);
  const vb = (root.attributes['viewBox'] ?? '').split(/\s+/).map(Number);
  if (vb.length !== 4) throw new Error('svg needs viewBox');
  const id = root.attributes['data-floorplan-id'];
  if (!id) throw new Error('svg needs data-floorplan-id');
  const version = Number(root.attributes['data-version'] ?? '1');
  const cellSize = Number(root.attributes['data-cell-size'] ?? '0.25');

  const groups = root.children.filter((n) => n.type === 'element' && n.name === 'g');
  const meta = groups.find((g) => g.attributes['id'] === 'meta');
  const scaleEl = meta?.children.find((n) => n.attributes['id'] === 'scale');
  if (!scaleEl) throw new Error('meta/scale missing');
  const scaleLen = Math.hypot(num(scaleEl, 'x2') - num(scaleEl, 'x1'), num(scaleEl, 'y2') - num(scaleEl, 'y1'));
  const svgUnitsPerMetre = scaleLen / Number(scaleEl.attributes['data-metres']);
  const k = 1 / svgUnitsPerMetre;

  const elements: PlanElement[] = [];
  for (const g of groups) {
    const layer = g.attributes['id'] ?? '';
    if (layer === 'meta' || layer === 'ref') continue;
    const type = LAYER_TYPES[layer];
    if (!type) throw new Error(`unknown layer <g id="${layer}">`);
    for (const n of g.children.filter((c) => c.type === 'element')) {
      const eid = n.attributes['id'];
      if (!eid) throw new Error(`element without id in layer ${layer}`);
      const sources = tokens(n.attributes['data-source'] ?? g.attributes['data-source']);
      const assumptions = tokens(n.attributes['data-assumption'] ?? g.attributes['data-assumption']);
      if (sources.length + assumptions.length === 0) throw new Error(`element ${eid} (layer ${layer}) has neither data-source nor data-assumption`);
      const label: Record<string, string> = {};
      const attrs: Record<string, string> = {};
      for (const [a, v] of Object.entries(n.attributes)) {
        const m = /^data-label-([a-z]{2})$/.exec(a);
        if (m) label[m[1]!] = v;
        else if (a.startsWith('data-') && !['data-source', 'data-assumption'].includes(a)) attrs[a.slice(5)] = v;
      }
      const provenance = sources.length && assumptions.length ? 'mixed' : sources.length ? 'documented-relative' : 'didactic';
      elements.push({ id: eid, type, shape: toShape(n, k), label, attrs, sources, assumptions, provenance });
    }
  }
  elements.sort((a, b) => (a.type === b.type ? a.id.localeCompare(b.id) : a.type.localeCompare(b.type)));

  const waitZones: WaitZone[] = elements.filter((e) => e.type === 'waitZone').map((e) => {
    const [sx, sy] = (e.attrs['robot-stop'] ?? '').split(',').map(Number);
    if (!Number.isFinite(sx) || !Number.isFinite(sy)) throw new Error(`waitZone ${e.id} needs data-robot-stop="x,y"`);
    return { id: e.id, counterId: must(e.attrs['counter'], `${e.id} data-counter`), shape: e.shape, robotStop: { x: sx * k, y: sy * k }, dwellSeconds: Number(e.attrs['dwell-seconds'] ?? '3') };
  });
  const counters: Counter[] = elements.filter((e) => e.type === 'counter').map((e) => ({
    id: e.id, islandId: must(e.attrs['island'], `${e.id} data-island`), face: must(e.attrs['face'], `${e.id} data-face`) as Counter['face'],
    shape: e.shape, label: e.label, waitZoneId: waitZones.find((w) => w.counterId === e.id)?.id ?? null,
  }));
  for (const c of counters) if (!elements.some((e) => e.type === 'island' && e.id === c.islandId)) throw new Error(`counter ${c.id} references unknown island ${c.islandId}`);
  for (const w of waitZones) if (!counters.some((c) => c.id === w.counterId)) throw new Error(`waitZone ${w.id} references unknown counter ${w.counterId}`);
  const startEl = elements.find((e) => e.type === 'start');
  if (!startEl || startEl.shape.kind !== 'circle') throw new Error('start layer needs one circle');

  const body = {
    id, version, units: 'm' as const,
    axes: 'x east, y south (towards the kerb); origin top-left of the sector; 1 unit = 1 m' as const,
    width: vb[2]! * k, height: vb[3]! * k, cellSize,
    scale: { svgUnitsPerMetre, sources: tokens(scaleEl.attributes['data-source']), assumptions: tokens(scaleEl.attributes['data-assumption']) },
    elements, counters, waitZones,
    start: { id: startEl.id, position: { x: startEl.shape.cx, y: startEl.shape.cy }, radius: startEl.shape.r },
  };
  const floorplanHash = createHash('sha256').update(JSON.stringify(body)).digest('hex');
  const plan = floorPlanSchema.parse({ ...body, floorplanHash });
  return { plan, inventory: renderInventory(plan) };
}

function renderInventory(plan: FloorPlan): string {
  const rows = plan.elements.map((e) => {
    const s = e.shape;
    const geom = s.kind === 'rect' ? `rect ${s.w.toFixed(2)} × ${s.h.toFixed(2)} m @ (${s.x.toFixed(2)}, ${s.y.toFixed(2)})`
      : s.kind === 'circle' ? `circle r ${s.r.toFixed(2)} m @ (${s.cx.toFixed(2)}, ${s.cy.toFixed(2)})` : `polygon ${s.points.length} pts`;
    const blocks = ['wall', 'glass', 'column', 'island', 'counter', 'blocked'].includes(e.type) || (e.type === 'poi' && e.attrs['obstacle'] === 'true');
    return `| ${e.id} | ${e.type} | ${geom} | ${e.label['es'] ?? ''} | ${e.provenance} | ${e.sources.join(' ') || '—'} | ${e.assumptions.join(' ') || '—'} | ${blocks ? 'sí' : 'no'} |`;
  });
  const counters = plan.counters.map((c) => `| ${c.id} | ${c.islandId} | ${c.face} | ${c.waitZoneId ?? '—'} | ${c.label['es'] ?? ''} |`);
  return [
    `# Inventario del floorplan \`${plan.id}\` (v${plan.version})`, '',
    `Generado por \`tools/floorplan/compile.ts\` a partir de \`floorplans/${plan.id}.svg\`. Hash: \`${plan.floorplanHash}\`. Sector: ${plan.width} × ${plan.height} m (cota supuesta). Celda del grid: ${plan.cellSize} m.`, '',
    '**Sección didáctica inspirada en la disposición relativa de T4-P2.** No es un recorte de un plano: las islas I1–I4 son una selección representativa de la fila de islas de T-12 (p. 14), sin correspondencia isla a isla ni calibración de escala (D-017).', '',
    'Procedencia: **documented-relative** = posición relativa tomada de una fuente (ID en SOURCE_REGISTER); **didactic** = dimensión o ubicación decidida por el equipo (ID en DECISIONS); **mixed** = posición relativa documentada con cotas supuestas.', '',
    `## Elementos (${plan.elements.length})`, '',
    '| ID | Tipo | Geometría | Etiqueta | Procedencia | Fuentes | Supuestos | Bloquea navegación |', '|---|---|---|---|---|---|---|---|', ...rows, '',
    `## Mostradores físicos (${plan.counters.length}) — los destinos seleccionables son un subconjunto definido en el escenario`, '',
    '| ID | Isla | Cara | Zona de espera | Etiqueta |', '|---|---|---|---|---|', ...counters, '',
    `## Inicio`, '', `\`${plan.start.id}\` en (${plan.start.position.x}, ${plan.start.position.y}), radio ${plan.start.radius} m.`, '',
  ].join('\n');
}

const num = (n: INode, a: string): number => { const v = Number(n.attributes[a]); if (!Number.isFinite(v)) throw new Error(`${n.attributes['id'] ?? n.name}: bad ${a}`); return v; };
const tokens = (s: string | undefined): string[] => (s ?? '').split(/\s+/).filter(Boolean);
const must = (v: string | undefined, what: string): string => { if (!v) throw new Error(`missing ${what}`); return v; };
function toShape(n: INode, k: number): Shape {
  if (n.name === 'rect') return { kind: 'rect', x: num(n, 'x') * k, y: num(n, 'y') * k, w: num(n, 'width') * k, h: num(n, 'height') * k };
  if (n.name === 'circle') return { kind: 'circle', cx: num(n, 'cx') * k, cy: num(n, 'cy') * k, r: num(n, 'r') * k };
  if (n.name === 'polygon') {
    const nums = (n.attributes['points'] ?? '').trim().split(/[\s,]+/).map(Number);
    const points = []; for (let i = 0; i + 1 < nums.length; i += 2) points.push({ x: nums[i]! * k, y: nums[i + 1]! * k });
    return { kind: 'polygon', points };
  }
  throw new Error(`unsupported element <${n.name}> (${n.attributes['id']})`);
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop()!)) {
  const [inp = 'floorplans/t4-p2-checkin.svg', out = 'src/data/floorplans/t4-p2-checkin.json', inv = 'docs/floorplans/t4-p2-checkin-inventory.md'] = process.argv.slice(2);
  const { plan, inventory } = compileFloorplan(readFileSync(inp, 'utf8'));
  mkdirSync(dirname(out), { recursive: true }); mkdirSync(dirname(inv), { recursive: true });
  writeFileSync(out, JSON.stringify(plan, null, 2) + '\n');
  writeFileSync(inv, inventory);
  console.log(`compiled ${inp} -> ${out} (${plan.elements.length} elements, ${plan.counters.length} counters, hash ${plan.floorplanHash.slice(0, 12)}…) and ${inv}`);
}
