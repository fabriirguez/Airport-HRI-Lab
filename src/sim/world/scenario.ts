// Scenario configuration: which physical counters are selectable destinations. Adding a destination touches config only.
import { z } from 'zod';
import type { FloorPlan, Counter, WaitZone } from './floorplan.ts';
import { waitZoneFor } from './floorplan.ts';

const vec2 = z.object({ x: z.number(), y: z.number() });
export const taskSchema = z.object({
  id: z.string(),
  /** Destination the participant is asked to reach (must be one of `destinations`). */
  targetCounterId: z.string(),
  instruction: z.record(z.string(), z.string()),
});
export const scenarioSchema = z.object({
  id: z.string(),
  floorplanId: z.string(),
  startId: z.string(),
  destinations: z.array(z.object({ counterId: z.string(), label: z.record(z.string(), z.string()) })).min(1),
  /** Where the robot waits before the mission and its heading in radians (0 = +x/east, π/2 = +y/south). SIMULATION ASSUMPTION. */
  robotHome: z.object({ position: vec2, heading: z.number() }).optional(),
  tasks: z.array(taskSchema).default([]),
});
export type Scenario = z.infer<typeof scenarioSchema>;
export interface Destination { counterId: string; label: Record<string, string>; counter: Counter; waitZone: WaitZone }

/** Resolves the selectable destinations against the floorplan. Throws if a configured destination has no physical counter or wait zone. */
export function resolveDestinations(plan: FloorPlan, scenario: Scenario): Destination[] {
  if (scenario.floorplanId !== plan.id) throw new Error(`scenario ${scenario.id} targets floorplan ${scenario.floorplanId}, got ${plan.id}`);
  if (plan.start.id !== scenario.startId) throw new Error(`start ${scenario.startId} not found in floorplan`);
  return scenario.destinations.map((d) => {
    const counter = plan.counters.find((c) => c.id === d.counterId);
    if (!counter) throw new Error(`destination ${d.counterId} is not a physical counter of ${plan.id}`);
    const waitZone = waitZoneFor(plan, d.counterId);
    if (!waitZone) throw new Error(`counter ${d.counterId} has no wait zone`);
    return { counterId: d.counterId, label: d.label, counter, waitZone };
  });
}
/** Physical counters that exist in the sector but are not selectable in this scenario. */
export function unselectableCounters(plan: FloorPlan, scenario: Scenario): Counter[] {
  const ids = new Set(scenario.destinations.map((d) => d.counterId));
  return plan.counters.filter((c) => !ids.has(c.id));
}
