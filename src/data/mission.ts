// Loads and validates the approved floorplan, the check-in configuration and the scenarios (single geometric source, D-013).
import planJson from './floorplans/t4-p2-checkin.json';
import abScenarioJson from './scenarios/t4-p2-checkin.scenario.json';
import checkinScenarioJson from './scenarios/t4-p2-facturacion.scenario.json';
import checkinJson from './checkin/t4-p2.checkin.json';
import { floorPlanSchema } from '../sim/world/floorplan.ts';
import { scenarioSchema, type Scenario } from '../sim/world/scenario.ts';
import { checkinConfigSchema, resolveCheckin } from '../sim/world/checkin.ts';

export const PLAN = floorPlanSchema.parse(planJson);
/** Check-in configuration resolved against the plan: desks, blocks, flights, FIDS rows (D-028). */
export const CHECKIN = resolveCheckin(PLAN, checkinConfigSchema.parse(checkinJson));
/** Scenarios selectable with `?scenario=<key>`; the defense A/B mission stays the default (reproducible, D-028). */
export const SCENARIOS: Record<string, Scenario> = {
  ab: scenarioSchema.parse(abScenarioJson),
  facturacion: scenarioSchema.parse(checkinScenarioJson),
};
export const DEFAULT_SCENARIO_KEY = 'ab';
export const SCENARIO = SCENARIOS[DEFAULT_SCENARIO_KEY]!;
export function scenarioByKey(key: string | null | undefined): { key: string; scenario: Scenario } {
  const k = key && SCENARIOS[key] ? key : DEFAULT_SCENARIO_KEY;
  return { key: k, scenario: SCENARIOS[k]! };
}
