// Proposal C (D-021): compiles the proposal SVG (NOT the active floorplan), measures robot and passenger routes to the
// destinations with the real navigation code, and renders the review figure. Usage: node tools/floorplan/proposal.ts [ckbY]
import { readFileSync, writeFileSync } from 'node:fs';
import { compileFloorplan } from './compile.ts';
import { routesFigure } from './figure.ts';
import { buildGrid, DEFAULT_NAV_PARAMS } from '../../src/sim/nav/grid.ts';
import { findPath } from '../../src/sim/nav/astar.ts';
import { scenarioSchema, resolveDestinations } from '../../src/sim/world/scenario.ts';

const template = readFileSync('docs/floorplans/comparison/t4-p2-proposal-C.template.svg', 'utf8');
export function build(ckbTop: number) {
  const svg = template.replaceAll('__CKB_Y__', String(ckbTop)).replaceAll('__CKB_C__', String(ckbTop + 2));
  const { plan, inventory } = compileFloorplan(svg);
  const scenario = scenarioSchema.parse({
    id: 't4-p2-proposal-c', floorplanId: plan.id, startId: 'START-1',
    destinations: [{ counterId: 'CK-A', label: { es: 'Mostrador A' } }, { counterId: 'CK-B', label: { es: 'Mostrador B' } }],
    robotHome: { position: { x: 44, y: 51.5 }, heading: Math.PI / 2 }, tasks: [],
  });
  const robotGrid = buildGrid(plan, DEFAULT_NAV_PARAMS), passengerGrid = buildGrid(plan, { footprintRadius: 0.25, clearance: 0 });
  const paths: Record<string, Array<{ x: number; y: number }>> = {};
  const routes = Object.fromEntries(resolveDestinations(plan, scenario).map((d) => {
    const robot = findPath(robotGrid, scenario.robotHome!.position, d.waitZone.robotStop);
    const c = d.waitZone.shape.kind === 'circle' ? { x: d.waitZone.shape.cx, y: d.waitZone.shape.cy } : d.waitZone.robotStop;
    const passenger = findPath(passengerGrid, plan.start.position, c);
    if (robot) paths[d.counterId] = robot.points;
    return [d.counterId, { robotM: robot ? +robot.length.toFixed(2) : null, passengerM: passenger ? +passenger.length.toFixed(2) : null }];
  }));
  return { svg, plan, inventory, scenario, routes, paths };
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop()!)) {
  // choose CK-B's position on I3's west face so that the robot routes to A and B are as equal as possible (Maestro §2)
  let best = { y: 0, diff: Infinity, routes: {} as Record<string, { robotM: number | null; passengerM: number | null }> };
  for (let y = 12; y <= 43; y += 0.5) {
    const { routes } = build(y);
    const diff = Math.abs((routes['CK-A']!.robotM ?? 0) - (routes['CK-B']!.robotM ?? 1e9));
    if (diff < best.diff) best = { y, diff, routes };
  }
  const ckbY = Number(process.argv[2] ?? best.y);
  const r = build(ckbY);
  writeFileSync('docs/floorplans/comparison/t4-p2-proposal-C.svg', r.svg.replace('<!--', '<!-- Generado por tools/floorplan/proposal.ts desde la plantilla (CK-B con rutas A/B igualadas).\n'));
  writeFileSync('docs/floorplans/comparison/t4-p2-proposal-C.compiled.json', JSON.stringify({ ckbTop: ckbY, routes: r.routes, floorplanHash: r.plan.floorplanHash }, null, 2) + '\n');
  writeFileSync('docs/floorplans/comparison/t4-p2-proposal-C-inventory.md', r.inventory.replace('# Inventario del floorplan', '# Inventario de la PROPUESTA C (no activa)'));
  writeFileSync('docs/floorplans/comparison/t4-p2-proposal-C-figure.svg', routesFigure(r.plan, r.scenario, {
    title: 'Propuesta C (D-021, pendiente) · entrada, inicio y destinos en el sector T4-P2',
    subtitle: 'Elaboración propia a partir de T-12 p. 14 (islas R2–R5) escalado con 350 × 57 m (T-14) y contrastado con el módulo de 18 m (T-13) · escala 0,27149–0,27536 m/px según el eje · no es el mapa activo',
  }).svg);
  console.log(JSON.stringify({ ckbTop: ckbY, bestSearch: { y: best.y, diff: +best.diff.toFixed(2) }, routes: r.routes, hash: r.plan.floorplanHash.slice(0, 12) }, null, 1));
}
