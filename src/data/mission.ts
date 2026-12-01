// Loads and validates the approved floorplan and scenario (single geometric source, D-013).
import planJson from './floorplans/t4-p2-checkin.json';
import scenarioJson from './scenarios/t4-p2-checkin.scenario.json';
import robotParamsJson from './robot/robot-params.json';
import { floorPlanSchema } from '../sim/world/floorplan.ts';
import { scenarioSchema } from '../sim/world/scenario.ts';

export const PLAN = floorPlanSchema.parse(planJson);
export const SCENARIO = scenarioSchema.parse(scenarioJson);
export interface RobotLook { width: number; height: number; depth: number; baseHeight: number; bodyTaper: number; screenWidth: number; screenHeight: number; screenCenterHeight: number; headRadius: number; accentColor: string; bodyColor: string; screenColor: string }
export const ROBOT_LOOK = robotParamsJson as unknown as RobotLook;
