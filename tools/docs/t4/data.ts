// C · T4 data computed with the simulator's OWN code (read-only): destinations (resolveDestinations), navigation plans
// (planWithFurniture only when the scenario declares a check-in configuration, as Mission does, mission.ts L191–198),
// occupancy grids (buildGrid with DEFAULT_MISSION_PARAMS) and A* routes (findPath, as tools/floorplan/figure.ts and
// Mission.guide()). Also the own T-12 measurements converted to metres at the reference scale (no T-12 image is used).
// Usage: node --no-warnings tools/docs/t4/data.ts   → docs/technical/t4/data/{navigation,t12-schematic}.json
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { abs } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';
import { loadCheckin, loadPlan, loadScenarios, PATHS } from '../lib/sources.ts';
import { buildGrid, type Grid } from '../../../src/sim/nav/grid.ts';
import { findPath, type PathResult } from '../../../src/sim/nav/astar.ts';
import { DEFAULT_MISSION_PARAMS } from '../../../src/sim/mission/mission.ts';
import { resolveDestinations, type Destination } from '../../../src/sim/world/scenario.ts';
import { planWithFurniture, type ResolvedCheckin } from '../../../src/sim/world/checkin.ts';
import type { FloorPlan } from '../../../src/sim/world/floorplan.ts';

export const SCENARIOS = ['ab', 'facturacion'] as const;
export type ScenarioKey = (typeof SCENARIOS)[number];
export const DATA_DIR = 'docs/technical/t4/data';
export const MEASUREMENTS = 'docs/floorplans/comparison/t12-p14-measurements.json';
export const SCALE = 'docs/floorplans/comparison/t4-p2-scale.json';
export const ROUTES_REF = 'docs/floorplans/t4-p2-checkin-routes.json';
export const NAV_SOURCES = [PATHS.plan, PATHS.checkin, PATHS.scenarioAB, PATHS.scenarioCheckin, 'src/sim/nav/grid.ts', 'src/sim/nav/astar.ts', 'src/sim/mission/mission.ts', 'src/sim/world/scenario.ts', 'src/sim/world/checkin.ts'];

export interface Route { id: string; kind: Destination['kind']; label: string; place: string; robotStop: { x: number; y: number }; waitCentre: { x: number; y: number }; waitRadius: number; robot: PathResult | null; passenger: PathResult | null }
export interface ScenarioNav { key: ScenarioKey; scenarioId: string; withFurniture: boolean; navPlan: FloorPlan; robotGrid: Grid; passengerGrid: Grid; routes: Route[]; home: { x: number; y: number }; start: { x: number; y: number } }

export function navigation(): { plan: FloorPlan; checkin: ResolvedCheckin; nav: Record<ScenarioKey, ScenarioNav> } {
  const plan = loadPlan(), checkin = loadCheckin(plan), sc = loadScenarios();
  const one = (key: ScenarioKey): ScenarioNav => {
    const scenario = sc[key], ck = scenario.checkinId ? checkin : undefined;
    const navPlan = ck ? planWithFurniture(plan, ck) : plan;
    const robotGrid = buildGrid(navPlan, DEFAULT_MISSION_PARAMS.robotNav), passengerGrid = buildGrid(navPlan, DEFAULT_MISSION_PARAMS.passengerNav);
    const home = scenario.robotHome!.position, start = plan.start.position;
    const routes = resolveDestinations(plan, scenario, ck).map((d): Route => {
      const s = d.waitZone.shape, c = s.kind === 'circle' ? { x: s.cx, y: s.cy } : d.waitZone.robotStop;
      return { id: d.counterId, kind: d.kind, label: d.label['es']!, place: d.place['es']!, robotStop: d.waitZone.robotStop, waitCentre: c, waitRadius: s.kind === 'circle' ? s.r : 0, robot: findPath(robotGrid, home, d.waitZone.robotStop), passenger: findPath(passengerGrid, start, c) };
    });
    return { key, scenarioId: scenario.id, withFurniture: !!ck, navPlan, robotGrid, passengerGrid, routes, home, start };
  };
  return { plan, checkin, nav: { ab: one('ab'), facturacion: one('facturacion') } };
}

export function gridStats(g: Grid) {
  let blocked = 0; const by: Record<string, number> = {};
  for (let i = 0; i < g.blocked.length; i++) if (g.blocked[i]) { blocked++; const k = g.blockedBy[i]!; by[k] = (by[k] ?? 0) + 1; }
  return { cols: g.cols, rows: g.rows, cellSize: g.cellSize, cells: g.cols * g.rows, blocked, free: g.cols * g.rows - blocked, inflation: +g.inflation.toFixed(4), guaranteedClearance: +g.guaranteedClearance.toFixed(4), discretisationMargin: +g.discretisationMargin.toFixed(4), blockedBy: Object.fromEntries(Object.entries(by).sort((a, b) => b[1] - a[1])) };
}
/** Cells blocked in `b` but free in `a` (e.g. the furniture of the check-in scenario), grouped by the blocking element. */
export function gridDiff(a: Grid, b: Grid) {
  let added = 0, removed = 0; const by: Record<string, number> = {};
  for (let i = 0; i < a.blocked.length; i++) {
    if (!a.blocked[i] && b.blocked[i]) { added++; const k = b.blockedBy[i]!; by[k] = (by[k] ?? 0) + 1; }
    if (a.blocked[i] && !b.blocked[i]) removed++;
  }
  return { newlyBlocked: added, newlyFree: removed, newlyBlockedBy: by };
}

// ------------------------------------------------------------------ T-12 own measurements → metres (schematic)
interface Px { x0: number; x1: number; y0?: number; y1?: number; id: string; note?: string }
interface Measurements { hall: { west: number; east: number; north: number; south: number }; islands: Px[]; pillars: { y: number; x: number[] }; coreBand: { north: number; south: number }; accesses: Px[]; security: { labelX: number; labelY: number; passagesX: number[] }; raster: { readingErrorPx: number } }
interface ScaleJson { referenceValue: { mPerPx: number }; identificationAssumption: { observedRangeMPerPx: [number, number] }; metres: Record<string, { px: number; mAtRef: number; rangeByAxes: [number, number]; rangeWithReading: [number, number] }> }
export const loadMeasurements = () => JSON.parse(readFileSync(abs(MEASUREMENTS), 'utf8')) as Measurements;
export const loadScale = () => JSON.parse(readFileSync(abs(SCALE), 'utf8')) as ScaleJson;

/** Hall-relative metres (x from the west wall centre line, y from the north wall centre line) at the reference scale. */
export function t12Schematic() {
  const m = loadMeasurements(), s = loadScale(), k = s.referenceValue.mPerPx, [kLo, kHi] = s.identificationAssumption.observedRangeMPerPx;
  const X = (px: number) => +((px - m.hall.west) * k).toFixed(2), Y = (py: number) => +((py - m.hall.north) * k).toFixed(2);
  const islands = m.islands.map((r) => ({ id: r.id, x0: X(r.x0), x1: X(r.x1), y0: Y(r.y0!), y1: Y(r.y1!), ...(r.note ? { note: r.note } : {}) }));
  const aisle = (a: string, b: string) => { const p = m.islands.find((r) => r.id === a)!, q = m.islands.find((r) => r.id === b)!; return (p.x1 + q.x0) / 2; };
  // the simulated sector spans from the R1/R2 aisle to the R5/R6 aisle (hall centre); model x = hall x − sectionWest
  const sectionWestPx = aisle('R1', 'R2'), sectionEastPx = aisle('R5', 'R6');
  return {
    scaleMPerPx: k, scaleRangeMPerPx: [kLo, kHi], readingErrorPx: m.raster.readingErrorPx,
    hall: { length: X(m.hall.east), depth: Y(m.hall.south), lengthRange: [+((m.hall.east - m.hall.west) * kLo).toFixed(2), +((m.hall.east - m.hall.west) * kHi).toFixed(2)], depthRange: [+((m.hall.south - m.hall.north) * kLo).toFixed(2), +((m.hall.south - m.hall.north) * kHi).toFixed(2)] },
    islands,
    pillars: { y: Y(m.pillars.y), x: m.pillars.x.map(X) },
    coreBand: { y0: Y(m.coreBand.north), y1: Y(m.coreBand.south) },
    accesses: m.accesses.map((a) => ({ id: a.id, x0: X(a.x0), x1: X(a.x1), width: +((a.x1 - a.x0) * k).toFixed(2) })),
    security: { label: { x: X(m.security.labelX), y: Y(m.security.labelY) }, passagesX: m.security.passagesX.map(X) },
    section: { west: X(sectionWestPx), east: X(sectionEastPx), length: +((sectionEastPx - sectionWestPx) * k).toFixed(2), lengthRange: [+((sectionEastPx - sectionWestPx) * kLo).toFixed(2), +((sectionEastPx - sectionWestPx) * kHi).toFixed(2)] },
    metres: s.metres,
  };
}

const r2 = (v: number) => +v.toFixed(2);
const pathJson = (p: PathResult | null) => (p ? { length: r2(p.length), expanded: p.expanded, cells: p.cells.length, points: p.points.map((q) => [r2(q.x), r2(q.y)]) } : null);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { plan, checkin, nav } = navigation();
  const ref = JSON.parse(readFileSync(abs(ROUTES_REF), 'utf8')) as { routes: Record<string, { robotM: number; passengerM: number }> };
  const out = {
    schema: 'airport-hri-lab/t4-navigation@1',
    note: 'Calculado con el código del simulador (buildGrid, findPath, resolveDestinations, planWithFurniture) sin modificarlo. Coordenadas de plano en metros: x hacia el este, y hacia el sur. Rutas A* suavizadas por línea de visión (findPath, smooth = true), como en la misión.',
    params: { robotNav: DEFAULT_MISSION_PARAMS.robotNav, passengerNav: DEFAULT_MISSION_PARAMS.passengerNav, cellSize: plan.cellSize },
    floorplanHash: plan.floorplanHash,
    scenarios: Object.fromEntries(SCENARIOS.map((k) => {
      const n = nav[k];
      return [k, {
        scenarioId: n.scenarioId, withFurniture: n.withFurniture, furniture: n.withFurniture ? checkin.obstacles.map((o) => o.id) : [],
        robotHome: n.home, start: n.start,
        robotGrid: gridStats(n.robotGrid), passengerGrid: gridStats(n.passengerGrid),
        routes: n.routes.map((r) => ({ id: r.id, kind: r.kind, label: r.label, place: r.place, robotStop: r.robotStop, waitCentre: r.waitCentre, waitRadius: r.waitRadius, robot: pathJson(r.robot), passenger: pathJson(r.passenger) })),
      }];
    })),
    furnitureEffect: { robot: gridDiff(nav.ab.robotGrid, nav.facturacion.robotGrid), passenger: gridDiff(nav.ab.passengerGrid, nav.facturacion.passengerGrid) },
    referenceRoutes: { file: ROUTES_REF, check: nav.ab.routes.map((r) => ({ id: r.id, robotM: r.robot ? r2(r.robot.length) : null, robotRef: ref.routes[r.id]?.robotM ?? null, passengerM: r.passenger ? r2(r.passenger.length) : null, passengerRef: ref.routes[r.id]?.passengerM ?? null })) },
  };
  const NAV = `${DATA_DIR}/navigation.json`;
  writeFileSync(abs(NAV), JSON.stringify(out, null, 2) + '\n');
  record(NAV, { format: 'json', reproducibility: 'geometric', command: 'node --no-warnings tools/docs/t4/data.ts', units: 'm', axes: 'plano: x este, y sur', sources: [...NAV_SOURCES, ROUTES_REF, 'tools/docs/t4/data.ts'] });
  const T12 = `${DATA_DIR}/t12-schematic.json`;
  writeFileSync(abs(T12), JSON.stringify({ schema: 'airport-hri-lab/t4-t12-schematic@1', note: 'Mediciones propias (píxeles del ráster de T-12 p. 14) convertidas a metros con la escala de referencia de t4-p2-scale.json. Coordenadas relativas al vestíbulo: x desde el eje del muro oeste, y desde el eje del muro norte. No contiene ni reproduce la imagen de T-12 (T-11).', ...t12Schematic() }, null, 2) + '\n');
  record(T12, { format: 'json', reproducibility: 'geometric', command: 'node --no-warnings tools/docs/t4/data.ts', units: 'm', axes: 'vestíbulo: x este desde el muro oeste, y sur desde el muro norte', sources: [MEASUREMENTS, SCALE, 'tools/docs/t4/data.ts'] });
  for (const k of SCENARIOS) {
    const s = out.scenarios[k]!;
    console.log(`${k}: robot ${s.robotGrid.blocked}/${s.robotGrid.cells} bloqueadas · pasajero ${s.passengerGrid.blocked}/${s.passengerGrid.cells} · ` + s.routes.map((r) => `${r.id} robot ${r.robot?.length ?? '—'} m pasajero ${r.passenger?.length ?? '—'} m`).join(' · '));
  }
  console.log('referencia A/B:', JSON.stringify(out.referenceRoutes.check));
  console.log('efecto del mobiliario:', JSON.stringify(out.furnitureEffect));
}
