// Check-in configuration (D-028): ONE source for the boarding card, the FIDS board, the elevated signs, the desk numbers,
// the robot's screens and its navigation target. Pure TypeScript, validated with zod, resolved against the floorplan.
// Flights and airlines are fictional; the numbering is a didactic assumption unless the research note records a source.
import { z } from 'zod';
import type { FloorPlan, WaitZone, PlanElement } from './floorplan.ts';
import type { Vec2 } from './geometry.ts';

const vec2 = z.object({ x: z.number(), y: z.number() });
const text = z.record(z.string(), z.string());
const face = z.enum(['west', 'east']);
export const checkinConfigSchema = z.object({
  id: z.string(),
  floorplanId: z.string(),
  numbering: z.object({
    pitch: z.number().positive(), perFace: z.number().int().positive(), margin: z.number().nonnegative(),
    direction: z.enum(['north', 'south']),
    faces: z.array(z.object({ islandId: z.string(), face, first: z.number().int().nonnegative() })).min(1),
    provenance: z.string(),
  }),
  deskZone: z.object({ offset: z.number().positive(), radius: z.number().positive(), robotStopOffset: z.number().positive(), dwellSeconds: z.number().positive() }),
  airlines: z.array(z.object({ code: z.string().min(2).max(3), name: z.string(), color: z.string() })).min(1),
  blocks: z.array(z.object({ id: z.string(), letter: z.string().min(1).max(2), islandId: z.string(), face, counters: z.array(z.number().int()).min(1), queueZoneId: z.string(), airline: z.string() })).min(1),
  flights: z.array(z.object({
    id: z.string(), airline: z.string(), number: z.string(), destination: z.object({ iata: z.string().length(3), city: text }),
    std: z.string().regex(/^\d{2}:\d{2}$/), blockId: z.string(), status: text, seat: z.string(),
  })).min(1),
  board: z.object({ position: vec2, height: z.number().positive(), width: z.number().positive(), readableWithin: z.number().positive() }),
  kiosks: z.object({ spots: z.array(vec2) }).default({ spots: [] }),
  barriers: z.object({ from: z.number().positive(), to: z.number().positive(), posts: z.number().int().min(2) }).default({ from: 0.8, to: 2.4, posts: 3 }),
});
export type CheckinConfig = z.infer<typeof checkinConfigSchema>;
export type Airline = CheckinConfig['airlines'][number];
export type Flight = CheckinConfig['flights'][number];

export interface Desk {
  number: number; islandId: string; islandRef: string; face: 'west' | 'east';
  /** centre of the desk front on the island face (plan coordinates) and the outward normal (+x east / -x west) */
  position: Vec2; normal: 1 | -1;
  blockId: string | null; enabled: boolean;
}
export interface Block {
  id: string; letter: string; islandId: string; islandRef: string; face: 'west' | 'east'; airline: Airline;
  desks: Desk[]; range: { first: number; last: number }; label: Record<string, string>; queueZone: WaitZone; flights: Flight[];
  /** extent of the block along the face (plan y) and the face x */
  yMin: number; yMax: number; faceX: number;
  /** queue barrier rows (belts) at both edges of the queue lane: from x0 to x1 at plan y */
  barriers: Array<{ x0: number; x1: number; y: number }>;
}
export interface FidsRow { flight: Flight; airline: Airline; block: Block }
export interface ResolvedCheckin {
  config: CheckinConfig; desks: Desk[]; blocks: Block[]; flights: Flight[]; airlines: Airline[]; rows: FidsRow[];
  /** wait zones of individual desks (counterId = DESK-<number>), merged into the plan's zones by the mission */
  deskWaitZones: WaitZone[];
  /** navigation obstacles derived from the furniture (queue belts, kiosks), as `blocked` plan elements */
  obstacles: PlanElement[];
  kiosks: Vec2[];
  faceRanges: Array<{ islandId: string; islandRef: string; face: 'west' | 'east'; first: number; last: number }>;
  islandRanges: Array<{ islandId: string; islandRef: string; first: number; last: number }>;
  deskByNumber(n: number): Desk | undefined; blockById(id: string): Block | undefined; flightById(id: string): Flight | undefined; airlineByCode(code: string): Airline | undefined;
}

export const deskZoneId = (n: number) => `DESK-${n}`;
export const rangeLabel = (first: number, last: number) => (first === last ? `${first}` : `${first}–${last}`);

export function resolveCheckin(plan: FloorPlan, config: CheckinConfig): ResolvedCheckin {
  if (config.floorplanId !== plan.id) throw new Error(`check-in config ${config.id} targets floorplan ${config.floorplanId}, got ${plan.id}`);
  const island = (id: string) => {
    const el = plan.elements.find((e) => e.type === 'island' && e.id === id);
    if (!el || el.shape.kind !== 'rect') throw new Error(`island ${id} not found or not a rect`);
    return { rect: el.shape, ref: el.attrs['ref'] ?? id };
  };
  const airlines = config.airlines;
  const airlineByCode = (code: string) => airlines.find((a) => a.code === code);
  const n = config.numbering;
  const usable = n.perFace * n.pitch + 2 * n.margin;
  const desks: Desk[] = [];
  const faceRanges: ResolvedCheckin['faceRanges'] = [];
  for (const f of n.faces) {
    const { rect, ref } = island(f.islandId);
    if (usable > rect.h + 1e-6) throw new Error(`${f.islandId} ${f.face}: ${n.perFace} desks × ${n.pitch} m + margins exceed the face length ${rect.h} m`);
    const faceX = f.face === 'west' ? rect.x : rect.x + rect.w, normal: 1 | -1 = f.face === 'west' ? -1 : 1;
    const y0 = rect.y + (rect.h - n.perFace * n.pitch) / 2 + n.pitch / 2; // centred run of desks
    for (let i = 0; i < n.perFace; i++) {
      const slot = n.direction === 'north' ? n.perFace - 1 - i : i; // 'north': numbers grow towards -y
      desks.push({ number: f.first + i, islandId: f.islandId, islandRef: ref, face: f.face, position: { x: faceX, y: y0 + slot * n.pitch }, normal, blockId: null, enabled: false });
    }
    faceRanges.push({ islandId: f.islandId, islandRef: ref, face: f.face, first: f.first, last: f.first + n.perFace - 1 });
  }
  const numbers = desks.map((d) => d.number);
  if (new Set(numbers).size !== numbers.length) throw new Error('desk numbers are not unique');
  const deskByNumber = (num: number) => desks.find((d) => d.number === num);

  const blocks: Block[] = config.blocks.map((b) => {
    const airline = airlineByCode(b.airline); if (!airline) throw new Error(`block ${b.id}: unknown airline ${b.airline}`);
    const zone = plan.waitZones.find((w) => w.id === b.queueZoneId); if (!zone) throw new Error(`block ${b.id}: queue zone ${b.queueZoneId} not in floorplan`);
    const bdesks = b.counters.map((c) => { const d = deskByNumber(c); if (!d) throw new Error(`block ${b.id}: desk ${c} does not exist`); if (d.islandId !== b.islandId || d.face !== b.face) throw new Error(`block ${b.id}: desk ${c} is not on ${b.islandId} ${b.face}`); d.blockId = b.id; d.enabled = true; return d; });
    const ys = bdesks.map((d) => d.position.y), half = n.pitch / 2;
    const first = Math.min(...b.counters), last = Math.max(...b.counters);
    const { ref } = island(b.islandId);
    const faceX = bdesks[0]!.position.x, normal = bdesks[0]!.normal, yMin = Math.min(...ys) - half, yMax = Math.max(...ys) + half;
    const barriers = [yMin, yMax].map((y) => ({ x0: Math.min(faceX + normal * config.barriers.from, faceX + normal * config.barriers.to), x1: Math.max(faceX + normal * config.barriers.from, faceX + normal * config.barriers.to), y }));
    return { id: b.id, letter: b.letter, islandId: b.islandId, islandRef: ref, face: b.face, airline, desks: bdesks, range: { first, last },
      label: { es: `Mostradores ${rangeLabel(first, last)}`, en: `Counters ${rangeLabel(first, last)}` }, queueZone: zone, flights: [],
      yMin, yMax, faceX, barriers };
  });
  const blockById = (id: string) => blocks.find((b) => b.id === id);
  const flights = config.flights.map((f) => {
    if (!airlineByCode(f.airline)) throw new Error(`flight ${f.id}: unknown airline ${f.airline}`);
    const b = blockById(f.blockId); if (!b) throw new Error(`flight ${f.id}: unknown block ${f.blockId}`);
    b.flights.push(f); return f;
  });
  const rows: FidsRow[] = [...flights].sort((a, b) => a.std.localeCompare(b.std)).map((f) => ({ flight: f, airline: airlineByCode(f.airline)!, block: blockById(f.blockId)! }));
  const dz = config.deskZone;
  const deskWaitZones: WaitZone[] = desks.map((d) => ({
    id: `WZ-${deskZoneId(d.number)}`, counterId: deskZoneId(d.number), dwellSeconds: dz.dwellSeconds,
    shape: { kind: 'circle', cx: d.position.x + d.normal * dz.offset, cy: d.position.y, r: dz.radius },
    robotStop: { x: d.position.x + d.normal * dz.robotStopOffset, y: d.position.y },
  }));
  const blocked = (id: string, x: number, y: number, w: number, h: number): PlanElement => ({ id, type: 'blocked', shape: { kind: 'rect', x, y, w, h }, label: {}, attrs: { furniture: 'true' }, sources: [], assumptions: ['D-028 furniture'], provenance: 'didactic' });
  const obstacles: PlanElement[] = [
    ...blocks.flatMap((b) => b.barriers.map((r, i) => blocked(`QB-${b.id}-${i}`, r.x0, r.y - 0.05, r.x1 - r.x0, 0.1))),
    ...config.kiosks.spots.map((k, i) => blocked(`KIOSK-${i + 1}`, k.x - 0.275, k.y - 0.275, 0.55, 0.55)),
  ];
  const islandRanges = [...new Set(faceRanges.map((f) => f.islandId))].map((id) => { const fs = faceRanges.filter((f) => f.islandId === id); return { islandId: id, islandRef: fs[0]!.islandRef, first: Math.min(...fs.map((f) => f.first)), last: Math.max(...fs.map((f) => f.last)) }; });
  return { config, desks, blocks, flights, airlines, rows, deskWaitZones, obstacles, kiosks: config.kiosks.spots, faceRanges, islandRanges, deskByNumber, blockById, flightById: (id) => flights.find((f) => f.id === id), airlineByCode };
}

/** Labels shared by the card, the panel, the signs, the kiosk and the robot (one source). */
export const flightLabel = (f: Flight, lang = 'es') => `${f.airline} ${f.number} · ${f.destination.city[lang] ?? f.destination.city['es']}`;
export const placeOfBlock = (b: Block, lang = 'es') => `${b.label[lang] ?? b.label['es']} · Isla ${b.islandRef}`;
export const placeOfDesk = (d: Desk, lang = 'es') => `${lang === 'en' ? 'Counter' : 'Mostrador'} ${d.number} · Isla ${d.islandRef}`;
/** The floorplan plus the furniture obstacles of the check-in configuration (for the navigation grids). */
export const planWithFurniture = (plan: FloorPlan, checkin: ResolvedCheckin): FloorPlan => ({ ...plan, elements: [...plan.elements, ...checkin.obstacles] });
