// Scenario configuration: which destinations the participant can ask the robot for. Adding a destination touches config only.
// Destination kinds (D-028): 'counter' = a physical counter of the floorplan with its wait zone (defense A/B scenario);
// 'flight' = a fictional flight of the check-in configuration → the robot guides to the queue entrance of its block;
// 'desk' = an individual desk number → the robot guides to that desk's wait zone.
import { z } from 'zod';
import type { FloorPlan, Counter, WaitZone } from './floorplan.ts';
import { waitZoneFor } from './floorplan.ts';
import { deskZoneId, flightLabel, placeOfBlock, placeOfDesk, type ResolvedCheckin } from './checkin.ts';

const vec2 = z.object({ x: z.number(), y: z.number() });
const text = z.record(z.string(), z.string());
export const taskSchema = z.object({
  id: z.string(),
  /** Destination the participant is asked to reach (must be one of `destinations`): counter id, flight id or DESK-<n>. */
  targetCounterId: z.string(),
  instruction: text,
  /** Flight shown on the participant's boarding card (check-in scenario). Defaults to the target flight. */
  flightId: z.string().optional(),
});
const destinationSchema = z.union([
  z.object({ kind: z.literal('counter').default('counter'), counterId: z.string(), label: text }),
  z.object({ kind: z.literal('flight'), id: z.string() }),
  z.object({ kind: z.literal('desk'), number: z.number().int() }),
]);
export const scenarioSchema = z.object({
  id: z.string(),
  floorplanId: z.string(),
  /** Check-in configuration this scenario uses (flight/desk destinations, boarding card, FIDS rows). */
  checkinId: z.string().optional(),
  startId: z.string(),
  destinations: z.array(destinationSchema).min(1),
  /** Where the robot waits before the mission and its heading in radians (0 = +x/east, π/2 = +y/south). SIMULATION ASSUMPTION. */
  robotHome: z.object({ position: vec2, heading: z.number() }).optional(),
  tasks: z.array(taskSchema).default([]),
});
export type Scenario = z.infer<typeof scenarioSchema>;
export type DestinationKind = 'counter' | 'flight' | 'desk';
export interface Destination {
  /** generic destination id (kept as `counterId` for compatibility with the session schema and the events) */
  counterId: string; kind: DestinationKind;
  /** what the participant chooses on the robot's screen (e.g. "Mostrador A", "ZM 2041 · Londres", "Mostrador 839") */
  label: Record<string, string>;
  /** where the robot guides to (e.g. "Mostradores 850–853 · Isla R3"); same as label for counters */
  place: Record<string, string>;
  /** short identifier for the robot's banner and big text (letter, airline code or desk number) */
  short: string;
  counter?: Counter; waitZone: WaitZone; flightId?: string; blockId?: string;
}

/** Resolves the selectable destinations against the floorplan (and the check-in configuration for flight/desk kinds). */
export function resolveDestinations(plan: FloorPlan, scenario: Scenario, checkin?: ResolvedCheckin): Destination[] {
  if (scenario.floorplanId !== plan.id) throw new Error(`scenario ${scenario.id} targets floorplan ${scenario.floorplanId}, got ${plan.id}`);
  if (plan.start.id !== scenario.startId) throw new Error(`start ${scenario.startId} not found in floorplan`);
  if (scenario.checkinId && (!checkin || checkin.config.id !== scenario.checkinId)) throw new Error(`scenario ${scenario.id} needs check-in configuration ${scenario.checkinId}`);
  return scenario.destinations.map((d): Destination => {
    if (d.kind === 'counter') {
      const counter = plan.counters.find((c) => c.id === d.counterId);
      if (!counter) throw new Error(`destination ${d.counterId} is not a physical counter of ${plan.id}`);
      const waitZone = waitZoneFor(plan, d.counterId);
      if (!waitZone) throw new Error(`counter ${d.counterId} has no wait zone`);
      return { counterId: d.counterId, kind: 'counter', label: d.label, place: d.label, short: d.counterId.replace('CK-', ''), counter, waitZone };
    }
    if (!checkin) throw new Error(`scenario ${scenario.id}: ${d.kind} destinations need a check-in configuration`);
    if (d.kind === 'flight') {
      const f = checkin.flightById(d.id); if (!f) throw new Error(`destination flight ${d.id} not in check-in configuration`);
      const b = checkin.blockById(f.blockId)!;
      return { counterId: f.id, kind: 'flight', label: { es: flightLabel(f, 'es'), en: flightLabel(f, 'en') }, place: { es: placeOfBlock(b, 'es'), en: placeOfBlock(b, 'en') }, short: f.airline, waitZone: b.queueZone, flightId: f.id, blockId: b.id };
    }
    const desk = checkin.deskByNumber(d.number); if (!desk) throw new Error(`destination desk ${d.number} not in check-in configuration`);
    const waitZone = checkin.deskWaitZones.find((w) => w.counterId === deskZoneId(d.number))!;
    return { counterId: deskZoneId(d.number), kind: 'desk', label: { es: `Mostrador ${d.number}`, en: `Counter ${d.number}` }, place: { es: placeOfDesk(desk, 'es'), en: placeOfDesk(desk, 'en') }, short: String(d.number), waitZone };
  });
}
/** Physical counters that exist in the sector but are not selectable in this scenario. */
export function unselectableCounters(plan: FloorPlan, scenario: Scenario): Counter[] {
  const ids = new Set(scenario.destinations.map((d) => (d.kind === 'counter' ? d.counterId : '')));
  return plan.counters.filter((c) => !ids.has(c.id));
}
