// Proposal C (D-021): compiles the proposal SVG (NOT the active floorplan), measures robot and passenger routes to the
// destinations with the real navigation code, and renders the review figure. Usage: node tools/floorplan/proposal.ts [ckbY]
import { readFileSync, writeFileSync } from 'node:fs';
import { compileFloorplan } from './compile.ts';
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
  writeFileSync('docs/floorplans/comparison/t4-p2-proposal-C-figure.svg', simpleFigure(r));
  console.log(JSON.stringify({ ckbTop: ckbY, bestSearch: { y: best.y, diff: +best.diff.toFixed(2) }, routes: r.routes, hash: r.plan.floorplanHash.slice(0, 12) }, null, 1));
}

/** Simple review figure: entrance, start point, destinations, robot routes and key dimensions only (own drawing). */
function simpleFigure(r: ReturnType<typeof build>): string {
  const S = 9, PX = 40, PY = 70, W = 144 * S, H = 80 * S;
  const X = (x: number) => PX + x * S, Y = (y: number) => PY + y * S;
  const el = (id: string) => r.plan.elements.find((e) => e.id === id)!;
  const rect = (id: string) => { const sh = el(id).shape; if (sh.kind !== 'rect') throw new Error(id); return sh; };
  const circ = (id: string) => { const sh = el(id).shape; if (sh.kind !== 'circle') throw new Error(id); return sh; };
  const o: string[] = [];
  o.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W + 2 * PX + 290}" height="${H + PY + 70}" font-family="Inter, Helvetica, Arial, sans-serif" font-size="13"><rect width="100%" height="100%" fill="#fff"/>`);
  o.push(`<text x="${PX}" y="26" font-size="18" font-weight="700">Propuesta C (D-021, pendiente) · entrada, inicio y destinos en el sector T4-P2</text>`);
  o.push(`<text x="${PX}" y="48" fill="#555">Elaboración propia a partir de T-12 p. 14 (islas R2–R5) escalado con 350 × 57 m (T-14) y contrastado con el módulo de 18 m (T-13) · escala 0,27149–0,27536 m/px según el eje · no es el mapa activo</text>`);
  // hall and south band
  o.push(`<rect x="${X(0)}" y="${Y(0)}" width="${144 * S}" height="${57 * S}" fill="#f6f7f8" stroke="#333" stroke-width="2"/>`);
  for (const id of ['BAND-1', 'BAND-2', 'BAND-3', 'BAND-4', 'BAND-5']) { const b = rect(id); o.push(`<rect x="${X(b.x)}" y="${Y(b.y)}" width="${b.w * S}" height="${b.h * S}" fill="#e6e8eb" stroke="#bbb"/>`); }
  o.push(`<text x="${X(100)}" y="${Y(68)}" text-anchor="middle" fill="#777">banda de huecos con pasos de acceso (20,5 m)</text>`);
  // entrance AC-2 (bridge) and other accesses
  o.push(`<rect x="${X(41.5)}" y="${Y(57)}" width="${5 * S}" height="${20.5 * S}" fill="#fde0dc" stroke="#e53935" stroke-width="3"/>`);
  o.push(`<text x="${X(44)}" y="${Y(79.5)}" text-anchor="middle" font-weight="700" fill="#e53935">ENTRADA · AC-2 (5 m)</text>`);
  o.push(`<text x="${X(44)}" y="${Y(76)}" text-anchor="middle" fill="#e53935" font-size="18">▲</text>`);
  // islands
  for (const [id, ref] of [['I1', 'R2'], ['I2', 'R3'], ['I3', 'R4'], ['I4', 'R5']] as const) {
    const b = rect(id), hl = id === 'I2' || id === 'I3';
    o.push(`<rect x="${X(b.x)}" y="${Y(b.y)}" width="${b.w * S}" height="${b.h * S}" fill="${hl ? '#dce8fb' : '#d5dbe1'}" stroke="${hl ? '#2f6fdb' : '#777'}" stroke-width="${hl ? 3 : 1.5}"/>`);
    o.push(`<text x="${X(b.x + b.w / 2)}" y="${Y(b.y + b.h / 2)}" text-anchor="middle" font-weight="700" fill="${hl ? '#2f6fdb' : '#555'}">${id}</text><text x="${X(b.x + b.w / 2)}" y="${Y(b.y + b.h / 2) + 17}" text-anchor="middle" fill="#666" font-size="11">(ref. ${ref})</text>`);
  }
  // pillars as drawn
  for (const id of ['PY-1', 'PY-2', 'PY-3', 'PY-4', 'PY-5']) { const c = circ(id); o.push(`<circle cx="${X(c.cx)}" cy="${Y(c.cy)}" r="7" fill="#f2c14e" stroke="#a0782a"/>`); }
  o.push(`<text x="${X(108)}" y="${Y(29) - 14}" text-anchor="middle" fill="#a0782a" font-size="10">pilar en Y dibujado (fila única, cada 36 m)</text>`);
  // destinations
  for (const [ck, label, color] of [['CK-A', 'A', '#2f6fdb'], ['CK-B', 'B', '#2f6fdb']] as const) {
    const c = r.plan.counters.find((k) => k.id === ck)!, w = r.plan.waitZones.find((z) => z.counterId === ck)!;
    if (c.shape.kind !== 'rect' || w.shape.kind !== 'circle') continue;
    o.push(`<rect x="${X(c.shape.x)}" y="${Y(c.shape.y)}" width="${Math.max(4, c.shape.w * S)}" height="${c.shape.h * S}" fill="${color}"/>`);
    o.push(`<circle cx="${X(w.shape.cx)}" cy="${Y(w.shape.cy)}" r="${w.shape.r * S}" fill="rgba(46,157,87,.25)" stroke="#2e9d57" stroke-width="2"/>`);
    o.push(`<text x="${X(c.shape.x) - 30}" y="${Y(c.shape.y + c.shape.h / 2) + 5}" text-anchor="end" font-size="16" font-weight="800" fill="${color}">DESTINO ${label}</text>`);
  }
  // robot routes
  const colors: Record<string, string> = { 'CK-A': '#e53935', 'CK-B': '#7a4fb3' };
  for (const [ck, pts] of Object.entries(r.paths)) {
    o.push(`<polyline points="${pts.map((p) => `${X(p.x)},${Y(p.y)}`).join(' ')}" fill="none" stroke="${colors[ck]}" stroke-width="3" stroke-dasharray="${ck === 'CK-B' ? '9 5' : 'none'}"/>`);
  }
  o.push(`<text x="${X(36)}" y="${Y(9)}" fill="#e53935" font-weight="700">ruta del robot a A: ${r.routes['CK-A']!.robotM} m</text>`);
  o.push(`<text x="${X(63)}" y="${Y(55)}" fill="#7a4fb3" font-weight="700">ruta del robot a B: ${r.routes['CK-B']!.robotM} m</text>`);
  // start and robot home
  const st = r.plan.start.position, rh = r.scenario.robotHome!.position;
  o.push(`<circle cx="${X(st.x)}" cy="${Y(st.y)}" r="${S}" fill="#e0663a" stroke="#fff" stroke-width="2"/><text x="${X(st.x) + 14}" y="${Y(st.y) + 5}" font-weight="700" fill="#e0663a">INICIO · START-1</text>`);
  o.push(`<circle cx="${X(rh.x)}" cy="${Y(rh.y)}" r="6" fill="#2f6fdb"/><text x="${X(rh.x) - 10}" y="${Y(rh.y) - 6}" text-anchor="end" fill="#2f6fdb" font-size="11">robot</text>`);
  // info point and security reference
  const info = circ('POI-INFO-1'); o.push(`<circle cx="${X(info.cx)}" cy="${Y(info.cy)}" r="10" fill="#4caf50"/><text x="${X(info.cx)}" y="${Y(info.cy) + 5}" text-anchor="middle" fill="#fff" font-weight="800">i</text><text x="${X(info.cx) + 14}" y="${Y(info.cy) + 5}" fill="#2e7d32" font-size="11">información (hito aproximado, T-02)</text>`);
  o.push(`<text x="${X(144)}" y="${Y(0) - 8}" text-anchor="end" fill="#555">▲ control de seguridad: referencia central al fondo (centro del vestíbulo = borde este de la sección)</text>`);
  // key dimensions
  const dim = (x1: number, y1: number, x2: number, y2: number, t: string, dx = 0, dy = -6) => o.push(`<line x1="${X(x1)}" y1="${Y(y1)}" x2="${X(x2)}" y2="${Y(y2)}" stroke="#222" stroke-width="1.2" marker-start="url(#a)" marker-end="url(#a)"/><text x="${(X(x1) + X(x2)) / 2 + dx}" y="${(Y(y1) + Y(y2)) / 2 + dy}" text-anchor="middle" font-size="11" fill="#222">${t}</text>`);
  o.splice(1, 0, '<defs><marker id="a" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,5 L10,0 L10,10 z" fill="#222"/></marker></defs>');
  dim(18, 5, 54, 5, 'paso 36 m (2 × 18 m)');
  dim(119, 50, 133, 50, '14 m', 0, 16);
  dim(6, 11, 6, 47.5, '36,5 m', 0, -26);
  dim(147, 0, 147, 57, '57 m', 22, 4);
  // scale bar
  o.push(`<line x1="${X(2)}" y1="${Y(82) - 6}" x2="${X(12)}" y2="${Y(82) - 6}" stroke="#000" stroke-width="3"/><text x="${X(7)}" y="${Y(82) - 12}" text-anchor="middle" font-size="11">10 m</text>`);
  // legend
  const lx = W + PX + 80;
  o.push(`<g transform="translate(${lx},${PY})" font-size="12"><text font-weight="700">Clave</text>
<rect y="14" width="16" height="16" fill="#fde0dc" stroke="#e53935" stroke-width="2"/><text x="24" y="27">entrada AC-2</text>
<circle cx="8" cy="48" r="8" fill="#e0663a"/><text x="24" y="52">punto de inicio START-1</text>
<rect y="66" width="16" height="16" fill="#dce8fb" stroke="#2f6fdb" stroke-width="2"/><text x="24" y="79">islas de los destinos (R3, R4)</text>
<circle cx="8" cy="100" r="8" fill="rgba(46,157,87,.25)" stroke="#2e9d57" stroke-width="2"/><text x="24" y="104">zona de espera (3 s)</text>
<line x1="0" y1="124" x2="16" y2="124" stroke="#e53935" stroke-width="3"/><text x="24" y="128">ruta del robot a A</text>
<line x1="0" y1="146" x2="16" y2="146" stroke="#7a4fb3" stroke-width="3" stroke-dasharray="6 3"/><text x="24" y="150">ruta del robot a B</text>
<circle cx="8" cy="170" r="7" fill="#f2c14e" stroke="#a0782a"/><text x="24" y="174">pilar en Y (dibujado)</text>
<circle cx="8" cy="194" r="8" fill="#4caf50"/><text x="24" y="198">información (aprox.)</text>
<text y="228" fill="#555" font-size="11">Rutas calculadas con el A* del</text><text y="243" fill="#555" font-size="11">simulador (radio 0,275 + holgura</text><text y="258" fill="#555" font-size="11">0,15 m).</text></g>`);
  o.push('</svg>');
  return o.join('\n');
}
