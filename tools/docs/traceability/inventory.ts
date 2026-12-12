// Inventory of every element visible in the final simulator, with its source file and symbol.
// Robot meshes, plan elements and check-in furniture are ENUMERATED FROM THE REAL OBJECTS/DATA (nothing can be missed);
// the procedural pieces of the React scene (Terminal.tsx, Checkin.tsx, Actors.tsx) and the HTML overlays are listed by
// hand with a code needle whose line is resolved at build time, so the reference cannot drift silently.
// E (D-035): element names, layers and scenarios are English; the IDs (ROB-B.estado.…, CK.block.…) and the code needles
// are kept, because documents cite the IDs and the needles must match the frozen Spanish code.
import * as THREE from 'three';
import { buildConceptB } from '../../../src/scene/robot/concepts/conceptB.ts';
import { MISSION_LOOKS } from '../../../src/scene/robot/concepts/common.ts';
import { loadCheckin, loadPlan, PATHS } from '../lib/sources.ts';

export type Layer = 'robot' | 'robot-state' | 'passenger' | 'terminal' | 'furniture' | 'light' | 'html-interface';
/** `ab` and `facturacion` are the scenario ids of src/data; `both` = either scenario */
export type Scenario = 'both' | 'ab' | 'facturacion';
export interface InventoryItem {
  id: string; element: string; layer: Layer; scenario: Scenario;
  file: string; needle: string | RegExp;
  /** phase that must document it (B robot, C terminal, D/E functional interface) */ phase: 'B' | 'C' | 'D';
  note?: string;
}

const ROBOT_LABELS: Record<string, string> = {
  plinth: 'Dark plinth', body: 'Body (shell)', band: '360° light ring', bezel: 'Front screen bezel',
  frontScreen: 'Front screen', helpGrip: 'Grip «Pedir ayuda» (Ask for help), illuminated', helpLabel: 'Printed label «Pedir ayuda» / «Pide ayuda hablando» (Ask for help / Ask for help by speaking)',
  rearDisplay: 'Rear screen', pole: 'Pennant mast', flagBack: 'Pennant · back face', flagFront: 'Pennant · front face',
  arrivalArc: 'Light arc on the floor (wait / arrival)',
};

export function robotItems(): InventoryItem[] {
  const r = buildConceptB(); const out: InventoryItem[] = [];
  r.group.traverse((o) => {
    if (!(o as THREE.Mesh).isMesh) return;
    out.push({ id: `ROB-B.${o.name}`, element: ROBOT_LABELS[o.name] ?? o.name, layer: 'robot', scenario: 'both', file: PATHS.conceptB, needle: o.name === 'bezel' || o.name === 'frontScreen' || o.name === 'flagBack' || o.name === 'flagFront' ? `.name = '${o.name}'` : `add('${o.name}'`, phase: 'B' });
  });
  out.push({ id: 'ROB-B.panel', element: 'Front panel group (bezel + screen), not rotated', layer: 'robot', scenario: 'both', file: PATHS.conceptB, needle: 'const panel = new THREE.Group()', phase: 'B' });
  out.push({ id: 'ROB-B.flag', element: 'Pennant group (visible depending on the state)', layer: 'robot', scenario: 'both', file: PATHS.conceptB, needle: "flag.name = 'flag'", phase: 'B' });
  out.push({ id: 'ROB-B.pose', element: 'Placement of the robot in the scene (position and heading)', layer: 'robot', scenario: 'both', file: PATHS.actors, needle: 'export const headingToRotY', phase: 'B' });
  for (const s of MISSION_LOOKS) out.push({ id: `ROB-B.estado.${s}`, element: `Visual appearance in the «${s}» state (ring, grip, pennant, arc, screens)`, layer: 'robot-state', scenario: 'both', file: PATHS.conceptB, needle: 'setState(state: ConceptState', phase: 'B' });
  out.push({ id: 'ROB-B.estado.c09-oral', element: 'C09 variant: label «Pide ayuda hablando» (Ask for help by speaking), screen without a button', layer: 'robot-state', scenario: 'both', file: PATHS.conceptB, needle: "detail?.oral ? 'Pide ayuda hablando'", phase: 'B' });
  out.push({ id: 'ROB-B.texturas', element: 'Canvas textures of the screens, label and pennant', layer: 'robot-state', scenario: 'both', file: PATHS.conceptCommon, needle: 'export function screenTexture', phase: 'B' });
  return out;
}

/** English names of the Spanish labels of src/data/floorplans/t4-p2-checkin.json (the data keep their `label.es`) */
const PLAN_LABEL_EN: Record<string, string> = {
  'Banda de huecos (sur)': 'Void band (south)', 'Pilar en Y (dibujado)': 'Y-shaped pillar (drawn)',
  'Vestíbulo de facturación (R2–R5) y paso de acceso AC-2': 'Check-in hall (R2–R5) and access passage AC-2', 'Muro sur del vestíbulo': 'South wall of the hall',
  'Isla 1': 'Island 1', 'Isla 2': 'Island 2', 'Isla 3': 'Island 3', 'Isla 4': 'Island 4',
  'Punto de información (hito aproximado, según T-02)': 'Information point (approximate landmark, per T-02)', 'Control de seguridad (referencia central al fondo)': 'Security control (central reference at the back)',
  'Inicio (boca del acceso AC-2)': 'Start (mouth of access AC-2)', 'Corte de la sección (eje del pasillo R5/R6, centro del vestíbulo)': 'Section cut (axis of aisle R5/R6, center of the hall)',
  'Muro norte (huecos hacia el control de seguridad)': 'North wall (openings toward the security control)', 'Corte de la sección (eje del pasillo R1/R2)': 'Section cut (axis of aisle R1/R2)',
};
export function planItems(): InventoryItem[] {
  const plan = loadPlan();
  const name = (l?: Record<string, string>) => l?.['en'] ?? (l?.['es'] !== undefined ? PLAN_LABEL_EN[l['es']] ?? l['es'] : undefined);
  return plan.elements.map((e) => ({ id: `T4.${e.id}`, element: `${e.type}: ${name(e.label) ?? e.id}`, layer: 'terminal' as const, scenario: 'both' as const, file: PATHS.svg, needle: `id="${e.id}"`, phase: 'C' as const }));
}

export function checkinItems(): InventoryItem[] {
  const ck = loadCheckin(); const out: InventoryItem[] = [];
  const faces = new Map<string, number>(); for (const d of ck.desks) faces.set(`${d.islandRef}-${d.face}`, (faces.get(`${d.islandRef}-${d.face}`) ?? 0) + 1);
  for (const [k, n] of faces) out.push({ id: `CK.desks.${k}`, element: `Front of ${n} counters, gantry and number strip (island ${k})`, layer: 'furniture', scenario: 'facturacion', file: PATHS.checkinScene, needle: 'function DeskFace', phase: 'C' });
  for (const b of ck.blocks) out.push({ id: `CK.block.${b.id}`, element: `Raised sign and belts of block ${b.range.first}–${b.range.last}`, layer: 'furniture', scenario: 'facturacion', file: PATHS.checkinScene, needle: 'function BlockSignage', phase: 'C' });
  out.push({ id: 'CK.board', element: 'Departures / check-in board (FIDS) at the mouth of AC-2', layer: 'furniture', scenario: 'facturacion', file: PATHS.checkinScene, needle: 'function Board', phase: 'C' });
  out.push({ id: 'CK.kiosks', element: `Self check-in kiosks (${ck.kiosks.length})`, layer: 'furniture', scenario: 'facturacion', file: PATHS.terminal, needle: 'function SelfServiceKiosks', phase: 'C' });
  return out;
}

const T = PATHS.terminal;
export function sceneItems(): InventoryItem[] {
  const i = (id: string, element: string, needle: string, scenario: Scenario = 'both', layer: Layer = 'terminal', file: string = T, note?: string): InventoryItem => ({ id, element, layer, scenario, file, needle, phase: layer === 'html-interface' ? 'D' : 'C', ...(note ? { note } : {}) });
  return [
    i('T4.scene.floor', 'Tiled floor (texture)', 'function Floor'),
    i('T4.scene.roof', 'Undulating bamboo roof (13 ± 1.4 m, period 18 m)', 'function Roof'),
    i('T4.scene.skylights', 'Skylights on the crests of the roof', 'const skylights = useMemo'),
    i('T4.scene.ribs', 'Steel ribs under the roof', 'const ribs = useMemo'),
    i('T4.scene.lightStrips', 'Light strips under the roof', 'function lightStrips'),
    i('T4.scene.column', 'Y-shaped tree (base, shaft, knot and four arms) on each pillar', 'function Column'),
    i('T4.scene.island', 'Check-in island (body, coping, central spine, head signs)', 'function Island'),
    i('T4.scene.counterMarker', 'Counter marker A/B/C (blue panel, post and sign)', 'function Counter', 'ab'),
    i('T4.scene.waitZoneMark', 'Wait zone mark on the floor (ring and sign)', 'function WaitZoneMark'),
    i('T4.scene.band', 'Void band: dark floor and glass railing', 'function Blocked'),
    i('T4.scene.glass', 'Glazed facade with mullions (height = roof − 1 m)', 'function Glass'),
    i('T4.scene.wall', 'Translucent partition at the section cut / north wall', 'function Wall'),
    i('T4.scene.poiInfo', 'Information point (cylindrical desk and «i» sign)', 'function Poi'),
    i('T4.scene.securitySign', 'Hanging sign «Control de seguridad» (Security control)', "kind'] === 'security'"),
    i('T4.scene.fallbackSign', 'Sign «Facturación · Check-in · Mostradores A · B · C» (Check-in · Counters A · B · C)', "'Mostradores A · B · C'", 'ab'),
    i('T4.scene.lights', 'Lighting: hemispheric, three directional and ambient (no shadows)', '<hemisphereLight', 'both', 'light'),
    i('PAX.avatar', 'Passenger avatar (capsule, head, nose) in the observation and researcher views', 'export function PassengerAvatar', 'both', 'passenger', PATHS.actors),
    i('UI.kiosk', 'HTML panel of the robot screen (what can be pressed)', 'function Kiosk', 'both', 'html-interface', 'src/apps/passenger/PassengerApp.tsx'),
    i('UI.taskCard', 'Task card / boarding pass (modal dialog)', 'function TaskCard', 'both', 'html-interface', 'src/apps/passenger/PassengerApp.tsx'),
    i('UI.disclaimer', 'Strip «Prototipo académico · escenario hipotético…» (Academic prototype · hypothetical scenario…)', 'Prototipo académico', 'both', 'html-interface', 'src/apps/passenger/PassengerApp.tsx'),
    i('UI.controls', 'Controls help, «Observar al robot» ("Observe the robot"), single-key shortcuts', 'controls-help', 'both', 'html-interface', 'src/apps/passenger/PassengerApp.tsx'),
    i('UI.researcher', 'Researcher view (isometric, 2D map, state, events, export)', 'export function ResearcherApp', 'both', 'html-interface', 'src/apps/researcher/ResearcherApp.tsx'),
    i('UI.operator', 'C09 operator view (Wizard of Oz)', 'export function OperatorApp', 'ab', 'html-interface', 'src/apps/operator/OperatorApp.tsx'), // D6: C09 only runs on the A/B mission (wizardConfigProblem)
    i('UI.replay', 'Session replayer', 'export function ReplayApp', 'both', 'html-interface', 'src/apps/replay/ReplayApp.tsx'),
    i('UI.inspect', 'Inspection mode of the state catalogue', 'export function InspectApp', 'both', 'html-interface', 'src/apps/inspect/InspectApp.tsx'),
  ];
}

export const allItems = (): InventoryItem[] => [...robotItems(), ...sceneItems().filter((x) => x.layer === 'passenger'), ...planItems(), ...checkinItems(), ...sceneItems().filter((x) => x.layer !== 'passenger')];
