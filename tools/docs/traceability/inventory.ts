// Inventory of every element visible in the final simulator, with its source file and symbol.
// Robot meshes, plan elements and check-in furniture are ENUMERATED FROM THE REAL OBJECTS/DATA (nothing can be missed);
// the procedural pieces of the React scene (Terminal.tsx, Checkin.tsx, Actors.tsx) and the HTML overlays are listed by
// hand with a code needle whose line is resolved at build time, so the reference cannot drift silently.
import * as THREE from 'three';
import { buildConceptB } from '../../../src/scene/robot/concepts/conceptB.ts';
import { MISSION_LOOKS } from '../../../src/scene/robot/concepts/common.ts';
import { loadCheckin, loadPlan, PATHS } from '../lib/sources.ts';

export type Layer = 'robot' | 'robot-estado' | 'pasajero' | 'terminal' | 'mobiliario' | 'luz' | 'interfaz-html';
export type Scenario = 'ambos' | 'ab' | 'facturacion';
export interface InventoryItem {
  id: string; element: string; layer: Layer; scenario: Scenario;
  file: string; needle: string | RegExp;
  /** phase that must document it (B robot, C terminal, D/E functional interface) */ phase: 'B' | 'C' | 'D';
  note?: string;
}

const ROBOT_LABELS: Record<string, string> = {
  plinth: 'Zócalo oscuro', body: 'Cuerpo (carcasa)', band: 'Anillo luminoso 360°', bezel: 'Marco de la pantalla frontal',
  frontScreen: 'Pantalla frontal', helpGrip: 'Asidero «Pedir ayuda» (luminoso)', helpLabel: 'Rótulo impreso «Pedir ayuda» / «Pide ayuda hablando»',
  rearDisplay: 'Pantalla trasera', pole: 'Mástil del banderín', flagBack: 'Banderín · cara trasera', flagFront: 'Banderín · cara delantera',
  arrivalArc: 'Arco luminoso en el suelo (espera / llegada)',
};

export function robotItems(): InventoryItem[] {
  const r = buildConceptB(); const out: InventoryItem[] = [];
  r.group.traverse((o) => {
    if (!(o as THREE.Mesh).isMesh) return;
    out.push({ id: `ROB-B.${o.name}`, element: ROBOT_LABELS[o.name] ?? o.name, layer: 'robot', scenario: 'ambos', file: PATHS.conceptB, needle: o.name === 'bezel' || o.name === 'frontScreen' || o.name === 'flagBack' || o.name === 'flagFront' ? `.name = '${o.name}'` : `add('${o.name}'`, phase: 'B' });
  });
  out.push({ id: 'ROB-B.panel', element: 'Grupo del panel frontal (marco + pantalla), sin rotación', layer: 'robot', scenario: 'ambos', file: PATHS.conceptB, needle: 'const panel = new THREE.Group()', phase: 'B' });
  out.push({ id: 'ROB-B.flag', element: 'Grupo del banderín (visible según estado)', layer: 'robot', scenario: 'ambos', file: PATHS.conceptB, needle: "flag.name = 'flag'", phase: 'B' });
  out.push({ id: 'ROB-B.pose', element: 'Colocación del robot en la escena (posición y rumbo)', layer: 'robot', scenario: 'ambos', file: PATHS.actors, needle: 'export const headingToRotY', phase: 'B' });
  for (const s of MISSION_LOOKS) out.push({ id: `ROB-B.estado.${s}`, element: `Aspecto visual en el estado «${s}» (anillo, asidero, banderín, arco, pantallas)`, layer: 'robot-estado', scenario: 'ambos', file: PATHS.conceptB, needle: 'setState(state: ConceptState', phase: 'B' });
  out.push({ id: 'ROB-B.estado.c09-oral', element: 'Variante C09: rótulo «Pide ayuda hablando», pantalla sin botón', layer: 'robot-estado', scenario: 'ambos', file: PATHS.conceptB, needle: "detail?.oral ? 'Pide ayuda hablando'", phase: 'B' });
  out.push({ id: 'ROB-B.texturas', element: 'Texturas canvas de pantallas, rótulo y banderín', layer: 'robot-estado', scenario: 'ambos', file: PATHS.conceptCommon, needle: 'export function screenTexture', phase: 'B' });
  return out;
}

export function planItems(): InventoryItem[] {
  const plan = loadPlan();
  return plan.elements.map((e) => ({ id: `T4.${e.id}`, element: `${e.type}: ${e.label?.['es'] ?? e.id}`, layer: 'terminal' as const, scenario: 'ambos' as const, file: PATHS.svg, needle: `id="${e.id}"`, phase: 'C' as const }));
}

export function checkinItems(): InventoryItem[] {
  const ck = loadCheckin(); const out: InventoryItem[] = [];
  const faces = new Map<string, number>(); for (const d of ck.desks) faces.set(`${d.islandRef}-${d.face}`, (faces.get(`${d.islandRef}-${d.face}`) ?? 0) + 1);
  for (const [k, n] of faces) out.push({ id: `CK.desks.${k}`, element: `Frente de ${n} mostradores, pórtico y tira de números (isla ${k})`, layer: 'mobiliario', scenario: 'facturacion', file: PATHS.checkinScene, needle: 'function DeskFace', phase: 'C' });
  for (const b of ck.blocks) out.push({ id: `CK.block.${b.id}`, element: `Rótulo elevado y cintas del bloque ${b.range.first}–${b.range.last}`, layer: 'mobiliario', scenario: 'facturacion', file: PATHS.checkinScene, needle: 'function BlockSignage', phase: 'C' });
  out.push({ id: 'CK.board', element: 'Panel de salidas / facturación (FIDS) en la boca de AC-2', layer: 'mobiliario', scenario: 'facturacion', file: PATHS.checkinScene, needle: 'function Board', phase: 'C' });
  out.push({ id: 'CK.kiosks', element: `Quioscos de autofacturación (${ck.kiosks.length})`, layer: 'mobiliario', scenario: 'facturacion', file: PATHS.terminal, needle: 'function SelfServiceKiosks', phase: 'C' });
  return out;
}

const T = PATHS.terminal;
export function sceneItems(): InventoryItem[] {
  const i = (id: string, element: string, needle: string, scenario: Scenario = 'ambos', layer: Layer = 'terminal', file: string = T, note?: string): InventoryItem => ({ id, element, layer, scenario, file, needle, phase: layer === 'interfaz-html' ? 'D' : 'C', ...(note ? { note } : {}) });
  return [
    i('T4.scene.floor', 'Suelo de losas (textura)', 'function Floor'),
    i('T4.scene.roof', 'Cubierta ondulada de bambú (13 ± 1,4 m, periodo 18 m)', 'function Roof'),
    i('T4.scene.skylights', 'Lucernarios en las crestas de la cubierta', 'const skylights = useMemo'),
    i('T4.scene.ribs', 'Costillas de acero bajo la cubierta', 'const ribs = useMemo'),
    i('T4.scene.lightStrips', 'Bandas de luz bajo la cubierta', 'function lightStrips'),
    i('T4.scene.column', 'Árbol en Y (zócalo, fuste, nudo y cuatro brazos) en cada pilar', 'function Column'),
    i('T4.scene.island', 'Isla de facturación (cuerpo, remate, espina central, rótulos de cabecera)', 'function Island'),
    i('T4.scene.counterMarker', 'Marcador de mostrador A/B/C (panel azul, poste y rótulo)', 'function Counter', 'ab'),
    i('T4.scene.waitZoneMark', 'Marca de zona de espera en el suelo (anillo y rótulo)', 'function WaitZoneMark'),
    i('T4.scene.band', 'Banda de huecos: suelo oscuro y barandilla de vidrio', 'function Blocked'),
    i('T4.scene.glass', 'Fachada acristalada con montantes (altura = cubierta − 1 m)', 'function Glass'),
    i('T4.scene.wall', 'Tabique translúcido de corte de la sección / muro norte', 'function Wall'),
    i('T4.scene.poiInfo', 'Punto de información (mostrador cilíndrico y rótulo «i»)', 'function Poi'),
    i('T4.scene.securitySign', 'Rótulo colgado «Control de seguridad»', "kind'] === 'security'"),
    i('T4.scene.fallbackSign', 'Rótulo «Facturación · Check-in · Mostradores A · B · C»', "'Mostradores A · B · C'", 'ab'),
    i('T4.scene.lights', 'Iluminación: hemisférica, tres direccionales y ambiental (sin sombras)', '<hemisphereLight', 'ambos', 'luz'),
    i('PAX.avatar', 'Avatar del pasajero (cápsula, cabeza, nariz) en vistas de observación e investigador', 'export function PassengerAvatar', 'ambos', 'pasajero', PATHS.actors),
    i('UI.kiosk', 'Panel HTML de la pantalla del robot (lo pulsable)', 'function Kiosk', 'ambos', 'interfaz-html', 'src/apps/passenger/PassengerApp.tsx'),
    i('UI.taskCard', 'Tarjeta de tarea / tarjeta de embarque (diálogo modal)', 'function TaskCard', 'ambos', 'interfaz-html', 'src/apps/passenger/PassengerApp.tsx'),
    i('UI.disclaimer', 'Franja «Prototipo académico · escenario hipotético…»', 'Prototipo académico', 'ambos', 'interfaz-html', 'src/apps/passenger/PassengerApp.tsx'),
    i('UI.controls', 'Ayuda de controles, «Observar al robot», atajos de una tecla', 'controls-help', 'ambos', 'interfaz-html', 'src/apps/passenger/PassengerApp.tsx'),
    i('UI.researcher', 'Vista del investigador (isométrica, mapa 2D, estado, eventos, exportación)', 'export function ResearcherApp', 'ambos', 'interfaz-html', 'src/apps/researcher/ResearcherApp.tsx'),
    i('UI.operator', 'Vista del operador C09 (Mago de Oz)', 'export function OperatorApp', 'ab', 'interfaz-html', 'src/apps/operator/OperatorApp.tsx'), // D6: C09 only runs on the A/B mission (wizardConfigProblem)
    i('UI.replay', 'Reproductor de sesiones', 'export function ReplayApp', 'ambos', 'interfaz-html', 'src/apps/replay/ReplayApp.tsx'),
    i('UI.inspect', 'Modo de inspección del catálogo de estados', 'export function InspectApp', 'ambos', 'interfaz-html', 'src/apps/inspect/InspectApp.tsx'),
  ];
}

export const allItems = (): InventoryItem[] => [...robotItems(), ...sceneItems().filter((x) => x.layer === 'pasajero'), ...planItems(), ...checkinItems(), ...sceneItems().filter((x) => x.layer !== 'pasajero')];
