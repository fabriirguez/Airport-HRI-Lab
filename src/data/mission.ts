// Loads and validates the approved floorplan and scenario (single geometric source, D-013).
import planJson from './floorplans/t4-p2-checkin.json';
import scenarioJson from './scenarios/t4-p2-checkin.scenario.json';
import { floorPlanSchema } from '../sim/world/floorplan.ts';
import { scenarioSchema } from '../sim/world/scenario.ts';

export const PLAN = floorPlanSchema.parse(planJson);
export const SCENARIO = scenarioSchema.parse(scenarioJson);
