// Loads the REAL data of the simulator in Node, through the simulator's own schemas and resolvers (read-only).
// Mirrors src/data/mission.ts, which uses bundler JSON imports that Node cannot run directly.
import { readFileSync } from 'node:fs';
import { floorPlanSchema, type FloorPlan } from '../../../src/sim/world/floorplan.ts';
import { scenarioSchema, type Scenario } from '../../../src/sim/world/scenario.ts';
import { checkinConfigSchema, resolveCheckin, type ResolvedCheckin } from '../../../src/sim/world/checkin.ts';
import { wizardScriptSchema, type WizardScript } from '../../../src/sim/wizard/script.ts';
import { abs } from './env.ts';

export const PATHS = {
  svg: 'floorplans/t4-p2-checkin.svg',
  plan: 'src/data/floorplans/t4-p2-checkin.json',
  checkin: 'src/data/checkin/t4-p2.checkin.json',
  scenarioAB: 'src/data/scenarios/t4-p2-checkin.scenario.json',
  scenarioCheckin: 'src/data/scenarios/t4-p2-facturacion.scenario.json',
  wizardScript: 'src/data/wizard/c09.script.json',
  conceptB: 'src/scene/robot/concepts/conceptB.ts',
  conceptA: 'src/scene/robot/concepts/conceptA.ts',
  conceptCommon: 'src/scene/robot/concepts/common.ts',
  terminal: 'src/scene/Terminal.tsx',
  checkinScene: 'src/scene/Checkin.tsx',
  actors: 'src/scene/Actors.tsx',
  robotController: 'src/sim/robot/robotController.ts',
  grid: 'src/sim/nav/grid.ts',
  mission: 'src/sim/mission/mission.ts',
} as const;

const json = (p: string): unknown => JSON.parse(readFileSync(abs(p), 'utf8'));
export const loadPlan = (): FloorPlan => floorPlanSchema.parse(json(PATHS.plan));
export const loadScenarios = (): { ab: Scenario; facturacion: Scenario } => ({ ab: scenarioSchema.parse(json(PATHS.scenarioAB)), facturacion: scenarioSchema.parse(json(PATHS.scenarioCheckin)) });
export const loadCheckin = (plan: FloorPlan = loadPlan()): ResolvedCheckin => resolveCheckin(plan, checkinConfigSchema.parse(json(PATHS.checkin)));
export const loadWizardScript = (): WizardScript => wizardScriptSchema.parse(json(PATHS.wizardScript));
