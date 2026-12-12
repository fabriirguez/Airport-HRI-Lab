// FloorPlan JSON + nav grid -> own schematic plan view (SVG) with inventory colors, blocked cells and an example route.
// Usage: node tools/floorplan/render.ts [plan.json] [scenario.json] [out.svg] [destinationId]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { floorPlanSchema, type FloorPlan, type PlanElement } from '../../src/sim/world/floorplan.ts';
import { scenarioSchema, resolveDestinations, unselectableCounters } from '../../src/sim/world/scenario.ts';
import { buildGrid, blockedRuns, DEFAULT_NAV_PARAMS } from '../../src/sim/nav/grid.ts';
import { findPath } from '../../src/sim/nav/astar.ts';

const COLORS: Record<string, string> = { 'documented-relative': '#1d6fb8', didactic: '#d9822b', mixed: '#7a4fb3' };
const FILL: Record<PlanElement['type'], string> = {
  footprint: 'none', wall: '#5b6470', glass: '#9ec9e2', column: '#f2c14e', island: '#c9d2dc', counter: '#2f6fdb',
  blocked: '#e0b0b0', slow: '#fff2b2', poi: '#4caf50', waitZone: 'rgba(76,175,80,0.25)', start: 'rgba(31,111,184,0.25)',
};

export function renderPlan(plan: FloorPlan, scenarioJson: unknown, destinationId: string, meta: { title?: string; description?: string } = {}): { svg: string; route: { length: number; waypoints: number } | null } {
  const scenario = scenarioSchema.parse(scenarioJson);
  const destinations = resolveDestinations(plan, scenario);
  const unselectable = unselectableCounters(plan, scenario);
  const grid = buildGrid(plan, DEFAULT_NAV_PARAMS);
  const dest = destinations.find((d) => d.counterId === destinationId) ?? destinations[0]!;
  const path = findPath(grid, plan.start.position, dest.waitZone.robotStop);
  const S = 12; // px per meter
  const W = plan.width * S, H = plan.height * S, PAD = 20, LEG = 230;
  const out: string[] = [];
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W + 2 * PAD + LEG}" height="${H + 2 * PAD + 70}" font-family="Inter, Helvetica, Arial, sans-serif" font-size="11">`);
  out.push(`<rect width="100%" height="100%" fill="#ffffff"/>`);
  out.push(`<text x="${PAD}" y="16" font-size="15" font-weight="700">Airport HRI Lab · ${meta.title ?? plan.id} · own drawing · ${plan.id} v${plan.version}</text>`);
  out.push(`<text x="${PAD}" y="32" fill="#555">Academic prototype · hypothetical scenario · ${meta.description ?? ''} · hash ${plan.floorplanHash.slice(0, 12)}…</text>`);
  out.push(`<g transform="translate(${PAD},${PAD + 24})">`);
  // blocked cells (inflated by robot radius + clearance)
  out.push(`<g fill="#f4b6b6" opacity="0.55">`);
  for (const run of blockedRuns(grid)) out.push(`<rect x="${(run.c0 * grid.cellSize * S).toFixed(1)}" y="${(run.r * grid.cellSize * S).toFixed(1)}" width="${((run.c1 - run.c0 + 1) * grid.cellSize * S).toFixed(1)}" height="${(grid.cellSize * S).toFixed(1)}"/>`);
  out.push(`</g>`);
  // elements
  for (const e of plan.elements) {
    const stroke = COLORS[e.provenance]!;
    const s = e.shape;
    const common = `fill="${FILL[e.type]}" stroke="${stroke}" stroke-width="${e.type === 'footprint' ? 2 : 1}" stroke-dasharray="${e.provenance === 'didactic' ? '4 2' : 'none'}"`;
    if (s.kind === 'rect') out.push(`<rect x="${s.x * S}" y="${s.y * S}" width="${s.w * S}" height="${s.h * S}" ${common}><title>${e.id} · ${e.type} · ${e.provenance}</title></rect>`);
    else if (s.kind === 'circle') out.push(`<circle cx="${s.cx * S}" cy="${s.cy * S}" r="${s.r * S}" ${common}><title>${e.id} · ${e.type} · ${e.provenance}</title></circle>`);
    else out.push(`<polygon points="${s.points.map((p) => `${p.x * S},${p.y * S}`).join(' ')}" ${common}/>`);
  }
  // labels
  for (const e of plan.elements) {
    if (!['island', 'counter', 'poi', 'start', 'blocked', 'wall', 'waitZone'].includes(e.type) || e.id === 'W-SECURITY') continue;
    const s = e.shape; const c = s.kind === 'rect' ? { x: s.x + s.w / 2, y: s.y + s.h / 2 } : s.kind === 'circle' ? { x: s.cx, y: s.cy } : s.points[0]!;
    const txt = e.type === 'counter' ? e.id : e.type === 'island' ? `${e.id} (physical)` : e.type === 'waitZone' ? '' : e.id;
    if (!txt) continue;
    const dy = e.type === 'counter' ? -8 : 0;
    out.push(`<text x="${c.x * S}" y="${c.y * S + dy}" text-anchor="middle" dominant-baseline="middle" font-size="${e.type === 'counter' ? 11 : 10}" font-weight="${e.type === 'counter' || e.type === 'start' ? 700 : 400}" fill="#222">${txt}</text>`);
  }
  // selectable vs physical counters
  for (const d of destinations) { const s = d.counter!.shape; if (s.kind === 'rect') out.push(`<rect x="${(s.x - 0.3) * S}" y="${(s.y - 0.3) * S}" width="${(s.w + 0.6) * S}" height="${(s.h + 0.6) * S}" fill="none" stroke="#2f6fdb" stroke-width="2"/>`); }
  for (const c of unselectable) { const s = c.shape; if (s.kind === 'rect') out.push(`<rect x="${(s.x - 0.3) * S}" y="${(s.y - 0.3) * S}" width="${(s.w + 0.6) * S}" height="${(s.h + 0.6) * S}" fill="none" stroke="#888" stroke-width="1.5" stroke-dasharray="3 2"/>`); }
  // robot stops
  for (const w of plan.waitZones) out.push(`<circle cx="${w.robotStop.x * S}" cy="${w.robotStop.y * S}" r="3" fill="#e53935"/>`);
  // route
  if (path) {
    out.push(`<polyline points="${path.points.map((p) => `${p.x * S},${p.y * S}`).join(' ')}" fill="none" stroke="#e53935" stroke-width="2.5" stroke-linejoin="round"/>`);
    for (const p of path.points) out.push(`<circle cx="${p.x * S}" cy="${p.y * S}" r="2" fill="#e53935"/>`);
    out.push(`<text x="${(plan.start.position.x + 2) * S}" y="${(plan.start.position.y - 1.8) * S}" text-anchor="start" font-size="10" font-weight="700" fill="#e53935">route ${plan.start.id} → ${dest.counterId}: ${path.length.toFixed(1)} m, ${path.points.length} vertices</text>`);
  }
  // scale bar
  out.push(`<line x1="${2 * S}" y1="${(plan.height - 1.2) * S}" x2="${12 * S}" y2="${(plan.height - 1.2) * S}" stroke="#000" stroke-width="2"/><text x="${7 * S}" y="${(plan.height - 1.8) * S}" text-anchor="middle" font-size="10">10 m</text>`);
  out.push(`<text x="${W / 2}" y="${H + 14}" text-anchor="middle" fill="#555">▼ void band and roadway (south) · entrance via AC-2</text>`);
  out.push(`<text x="${W / 2}" y="-6" text-anchor="middle" fill="#555">▲ security checkpoint: central reference at the back (north)</text>`);
  out.push(`</g>`);
  // legend
  const lx = W + 2 * PAD, ly = PAD + 24;
  const items: Array<[string, string, string]> = [
    ['#1d6fb8', 'Solid blue stroke: documented relative position (T-12/T-02)', 'none'],
    ['#7a4fb3', 'Violet stroke: documented position, assumed dimensions (mixed)', 'none'],
    ['#d9822b', 'Dashed orange stroke: didactic location and dimension', 'none'],
    [FILL.island, 'Check-in island (physical geometry, blocks)', '#333'],
    [FILL.counter, 'Counter with simulator ID', '#333'],
    ['#2f6fdb', 'Blue frame: selectable destination (CK-A, CK-B)', 'none'],
    ['#888', 'Dashed gray frame: non-selectable physical counter (CK-C)', 'none'],
    [FILL.column, 'Y-shaped pillar (drawn in T-12, every 36 m)', '#333'],
    [FILL.glass, 'Glazed south wall of the hall', '#333'],
    [FILL.wall, 'North wall / section cut edges', '#333'],
    [FILL.blocked, 'Void band (not traversable)', '#333'],
    ['#f4b6b6', `Not traversable: inflation ${grid.inflation.toFixed(2)} m (radius, clearance and cell margin)`, 'none'],
    ['rgba(76,175,80,0.5)', 'Passenger wait zone (r 1.5 m, assumption)', '#4caf50'],
    ['#e53935', 'Robot stop and smoothed A* route', 'none'],
  ];
  out.push(`<g transform="translate(${lx},${ly})"><text font-weight="700" font-size="12">Legend</text>`);
  items.forEach(([fill, label, stroke], i) => {
    const y = 14 + i * 30;
    out.push(`<rect x="0" y="${y}" width="14" height="14" fill="${fill}" stroke="${stroke}"/>`);
    const words = label.split(' '); const l1: string[] = []; const l2: string[] = [];
    for (const w of words) ((l1.join(' ') + ' ' + w).length <= 34 && l2.length === 0 ? l1 : l2).push(w);
    out.push(`<text x="20" y="${y + 7}" font-size="9.5">${l1.join(' ')}</text><text x="20" y="${y + 18}" font-size="9.5">${l2.join(' ')}</text>`);
  });
  out.push(`<text x="0" y="${14 + items.length * 30 + 10}" font-size="9" fill="#555">Grid ${grid.cols} × ${grid.rows} cells of ${grid.cellSize} m</text>`);
  out.push(`</g></svg>`);
  return { svg: out.join('\n'), route: path ? { length: path.length, waypoints: path.points.length } : null };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop()!)) {
  const [planPath = 'src/data/floorplans/t4-p2-checkin.json', scPath = 'src/data/scenarios/t4-p2-checkin.scenario.json', out = 'docs/floorplans/t4-p2-checkin-plan.svg', destId = 'CK-A'] = process.argv.slice(2);
  const plan = floorPlanSchema.parse(JSON.parse(readFileSync(planPath, 'utf8')));
  const { compileFloorplan } = await import('./compile.ts');
  const { title, description } = compileFloorplan(readFileSync(`floorplans/${plan.id}.svg`, 'utf8'));
  // E (D-035): the header is English; the frozen floorplan keeps its Spanish data-title / data-description
  const EN: Record<string, string> = {
    'Sector de facturación T4-P2 · plano activo v2 (D-021)': 'T4-P2 check-in sector · active floor plan v2 (D-021)',
    'Islas R2–R5 de T-12 p. 14 con etiquetas propias I1–I4 · escala documental estimada C: rango por ejes 0,27149–0,27536 m/px (T-14 sobre T-12; contraste T-13; T-15 pendiente) · entrada AC-2 · A en la cara oeste de R3 (I2), B en la cara oeste de R4 (I3)':
      'Islands R2–R5 of T-12 p. 14 with own labels I1–I4 · estimated documentary scale C: range by centerlines 0.27149–0.27536 m/px (T-14 on T-12; cross-check T-13; T-15 pending) · entrance AC-2 · A on the west face of R3 (I2), B on the west face of R4 (I3)',
  };
  const { svg, route } = renderPlan(plan, JSON.parse(readFileSync(scPath, 'utf8')), destId, { title: title && (EN[title] ?? title), description: description && (EN[description] ?? description) });
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, svg);
  console.log(`rendered ${out}; route ${plan.start.id} -> ${destId}: ${route ? `${route.length.toFixed(2)} m, ${route.waypoints} waypoints` : 'NONE'}`);
}
