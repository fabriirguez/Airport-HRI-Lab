// FloorPlan model + zod schema. Single geometric source for the 3D scene, the navigation grid and the 2D map.
import { z } from 'zod';
import type { Shape, Vec2 } from './geometry.ts';

const vec2 = z.object({ x: z.number(), y: z.number() });
const shape = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('rect'), x: z.number(), y: z.number(), w: z.number().positive(), h: z.number().positive() }),
  z.object({ kind: z.literal('circle'), cx: z.number(), cy: z.number(), r: z.number().positive() }),
  z.object({ kind: z.literal('polygon'), points: z.array(vec2).min(3) }),
]);

export const ELEMENT_TYPES = ['footprint', 'wall', 'glass', 'column', 'island', 'counter', 'blocked', 'slow', 'poi', 'waitZone', 'start'] as const;
export type ElementType = (typeof ELEMENT_TYPES)[number];
/** Element types that block the navigation grid. `counter` is inside an island; `poi` blocks only when `obstacle` is true. */
export const OBSTACLE_TYPES: ReadonlySet<ElementType> = new Set(['wall', 'glass', 'column', 'island', 'counter', 'blocked']);

const provenance = z.enum(['documented-relative', 'didactic', 'mixed']);

export const planElementSchema = z.object({
  id: z.string().min(1),
  type: z.enum(ELEMENT_TYPES),
  shape,
  label: z.record(z.string(), z.string()).default({}),
  attrs: z.record(z.string(), z.string()).default({}),
  sources: z.array(z.string()),
  assumptions: z.array(z.string()),
  provenance,
}).refine((e) => e.sources.length + e.assumptions.length > 0, { message: 'element needs data-source or data-assumption' });

export const counterSchema = z.object({
  id: z.string(), islandId: z.string(), face: z.enum(['north', 'south', 'east', 'west']),
  shape, label: z.record(z.string(), z.string()), waitZoneId: z.string().nullable(),
});
export const waitZoneSchema = z.object({
  id: z.string(), counterId: z.string(), shape, robotStop: vec2, dwellSeconds: z.number().positive(),
});

export const floorPlanSchema = z.object({
  id: z.string(),
  version: z.number().int(),
  units: z.literal('m'),
  axes: z.literal('x east, y south (towards the kerb); origin top-left of the sector; 1 unit = 1 m'),
  width: z.number().positive(),
  height: z.number().positive(),
  cellSize: z.number().positive(),
  scale: z.object({ svgUnitsPerMetre: z.number().positive(), sources: z.array(z.string()), assumptions: z.array(z.string()) }),
  elements: z.array(planElementSchema),
  counters: z.array(counterSchema),
  waitZones: z.array(waitZoneSchema),
  start: z.object({ id: z.string(), position: vec2, radius: z.number().positive() }),
  floorplanHash: z.string().length(64),
});

export type PlanElement = z.infer<typeof planElementSchema>;
export type Counter = z.infer<typeof counterSchema>;
export type WaitZone = z.infer<typeof waitZoneSchema>;
export type FloorPlan = z.infer<typeof floorPlanSchema>;

export function obstacles(plan: FloorPlan): PlanElement[] {
  return plan.elements.filter((e) => OBSTACLE_TYPES.has(e.type) || (e.type === 'poi' && e.attrs['obstacle'] === 'true'));
}
export function footprint(plan: FloorPlan): Shape {
  const f = plan.elements.find((e) => e.type === 'footprint');
  if (!f) throw new Error('floorplan has no footprint');
  return f.shape;
}
export function waitZoneFor(plan: FloorPlan, counterId: string): WaitZone | undefined {
  return plan.waitZones.find((w) => w.counterId === counterId);
}
export type { Shape, Vec2 };
