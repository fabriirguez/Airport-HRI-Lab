// State catalogue (block 8, F2-3 / R10 / C01): every state of the robot FSM and every screen of the passenger panel,
// reachable directly in the inspection view (`?view=inspect&state=ST-xx`, F2-2) and documented in
// docs/STATE_CATALOGUE.md, which is GENERATED from this list (tests/unit/stateCatalogue.test.ts).
// Each entry is built by driving the REAL mission with its public actions and fixed steps (the passenger is placed
// where a participant would be), so the inspected screen is the one a participant sees. Nothing here is a session:
// the inspection view neither records participant data nor talks to the researcher view.
import { MissionSim, DEFAULT_MISSION_PARAMS, type MissionParams, type RobotState, type KioskScreen, type AttemptStatus } from '../../sim/mission/mission.ts';
import { PLAN, CHECKIN, SCENARIOS, C09_SCRIPT } from '../../data/mission.ts';
import { WIZARD_CHANNEL } from '../../sim/wizard/script.ts';
import type { KioskView } from '../shared/kioskModel.ts';

export type ScenarioKey = 'ab' | 'facturacion';
export interface CatalogueEntry {
  id: string;
  name: string;
  group: 'Tarea' | 'Pantalla del robot' | 'Acompañamiento' | 'Seguimiento adaptativo' | 'Llegada y cierre' | 'Errores del participante' | 'Panel de facturación' | 'Sistema' | 'Mago de Oz (C09)';
  scenario: ScenarioKey; following: 'fixed' | 'adaptive'; collisions: 'off' | 'on';
  /** block 9: C09 «Mago de Oz» control (absent = scripted screen) */
  control?: 'wizard';
  /** how a participant reaches it in a real session (Spanish, for the catalogue) */
  reach: string;
  /** extra passenger-view state: the readable check-in board open, or the second-window notice instead of the view */
  ui?: { board?: boolean; gate?: 'busy'; debrief?: boolean };
  /** declared result; null = not applicable (the second-window notice has no mission) */
  expect: { robot: RobotState | null; kiosk: KioskScreen | null; view: KioskView | null; attempt: AttemptStatus | null; recovered?: boolean; errors?: number; boardReadable?: boolean };
  /** registered participant error shown by the entry (events `participant.error`), if any */
  errorKind?: 'wrong_destination_requested' | 'wrong_counter_reached';
  build?: (sim: MissionSim) => void;
}

const DT = 0.05;
const step = (sim: MissionSim, n: number) => { for (let i = 0; i < n; i++) sim.step(DT); };
const until = (sim: MissionSim, pred: () => boolean, max = 4000, each?: () => void) => { for (let i = 0; i < max && !pred(); i++) { each?.(); sim.step(DT); } };
const dist = (sim: MissionSim) => Math.hypot(sim.robot.position.x - sim.passenger.position.x, sim.robot.position.y - sim.passenger.position.y);
/** place the passenger k metres behind the robot, facing it (a participant following the robot) */
const behind = (sim: MissionSim, k: number) => {
  const h = sim.robot.heading;
  sim.passenger.position = { x: sim.robot.position.x - Math.cos(h) * k, y: sim.robot.position.y - Math.sin(h) * k };
  sim.passenger.heading = h;
};
const faceRobot = (sim: MissionSim) => { sim.passenger.heading = Math.atan2(sim.robot.position.y - sim.passenger.position.y, sim.robot.position.x - sim.passenger.position.x); };
const zoneCentre = (id: string) => { const z = PLAN.waitZones.find((w) => w.id === id)!.shape; if (z.kind !== 'circle') throw new Error(`zone ${id} is not a circle`); return { x: z.cx, y: z.cy }; };
const state = (sim: MissionSim) => sim.snapshot().robot.state;

const TASK: Record<ScenarioKey, string> = { ab: 'T-A', facturacion: 'T-ZM2041' };
const TARGET: Record<ScenarioKey, string> = { ab: 'CK-A', facturacion: 'ZM2041' };
const accept = (sim: MissionSim, k: ScenarioKey) => { sim.acceptTask(TASK[k]); faceRobot(sim); };
const confirm = (sim: MissionSim, k: ScenarioKey, dest = TARGET[k]) => { accept(sim, k); sim.openDestinations(); sim.selectDestination(dest); };
const guide = (sim: MissionSim, k: ScenarioKey, dest = TARGET[k]) => { confirm(sim, k, dest); sim.requestGuide(); };
/** guide and follow 2 m behind for n steps */
const guideFor = (sim: MissionSim, k: ScenarioKey, n: number, dest = TARGET[k]) => { guide(sim, k, dest); for (let i = 0; i < n; i++) { behind(sim, 2); sim.step(DT); } behind(sim, 2); };
const followToArrival = (sim: MissionSim, k: ScenarioKey, dest = TARGET[k]) => { guide(sim, k, dest); until(sim, () => state(sim) === 'arrived', 4000, () => behind(sim, 2)); behind(sim, 2); };
const waitForPassenger = (sim: MissionSim) => { guide(sim, 'ab'); until(sim, () => state(sim) === 'waiting_passenger'); };

const base = { following: 'fixed', collisions: 'off' } as const;
/** C09 operator turns, as in the operator view: mark start and end, classify, present the response the script prescribes */
const turns = (sim: MissionSim, categories: Array<'clear_A' | 'clear_B' | 'ambiguous' | 'out_of_catalogue' | 'off_task'>) => {
  for (const c of categories) {
    const t = sim.wizardTurnStart(); if (!t.ok) throw new Error(`turn_start: ${t.reason}`);
    step(sim, 20); sim.wizardTurnEnd(t.turn); sim.wizardClassify(t.turn, c);
    const r = sim.wizardRespond(t.turn, sim.snapshot().wizard!.expectedResponseId!); if (!r.ok) throw new Error(`respond: ${r.reason}`);
    step(sim, 10);
  }
};
export const CATALOGUE: CatalogueEntry[] = [
  { id: 'ST-01', name: 'Tarea sin empezar', group: 'Tarea', scenario: 'ab', ...base,
    reach: 'Al abrir la vista del pasajero o tras «Reiniciar intento». La tarjeta de la tarea tapa la escena hasta pulsar «Empezar».',
    expect: { robot: 'idle', kiosk: 'welcome', view: 'standby', attempt: 'not_started' } },
  { id: 'ST-02', name: 'Bienvenida', group: 'Pantalla del robot', scenario: 'ab', ...base,
    reach: 'Tras «Empezar», con el pasajero a 4 m o menos del robot.',
    expect: { robot: 'idle', kiosk: 'welcome', view: 'welcome', attempt: 'open' }, build: (s) => accept(s, 'ab') },
  { id: 'ST-03', name: 'Elegir mostrador', group: 'Pantalla del robot', scenario: 'ab', ...base,
    reach: '«Pedir ayuda» en la bienvenida.',
    expect: { robot: 'interact', kiosk: 'choose', view: 'choose', attempt: 'open' }, build: (s) => { accept(s, 'ab'); s.openDestinations(); } },
  { id: 'ST-04', name: 'Elegir vuelo', group: 'Pantalla del robot', scenario: 'facturacion', ...base,
    reach: '«Pedir ayuda» en la bienvenida, en el escenario de facturación.',
    expect: { robot: 'interact', kiosk: 'choose', view: 'choose', attempt: 'open' }, build: (s) => { accept(s, 'facturacion'); s.openDestinations(); } },
  { id: 'ST-05', name: 'Confirmar mostrador', group: 'Pantalla del robot', scenario: 'ab', ...base,
    reach: 'Elegir un mostrador.',
    expect: { robot: 'interact', kiosk: 'confirm', view: 'confirm', attempt: 'open' }, build: (s) => confirm(s, 'ab') },
  { id: 'ST-06', name: 'Confirmar vuelo (cola de sus mostradores)', group: 'Pantalla del robot', scenario: 'facturacion', ...base,
    reach: 'Elegir un vuelo: la pantalla añade el bloque de mostradores y la isla.',
    expect: { robot: 'interact', kiosk: 'confirm', view: 'confirm', attempt: 'open' }, build: (s) => confirm(s, 'facturacion') },
  { id: 'ST-07', name: 'Guiando', group: 'Acompañamiento', scenario: 'ab', ...base,
    reach: '«Guíame» en la confirmación; el pasajero sigue al robot.',
    expect: { robot: 'guide', kiosk: 'guiding', view: 'guiding', attempt: 'open' }, build: (s) => guideFor(s, 'ab', 80) },
  { id: 'ST-08', name: 'Guiando a la cola del vuelo', group: 'Acompañamiento', scenario: 'facturacion', ...base,
    reach: '«Guíame» tras confirmar un vuelo.',
    expect: { robot: 'guide', kiosk: 'guiding', view: 'guiding', attempt: 'open' }, build: (s) => guideFor(s, 'facturacion', 80) },
  { id: 'ST-09', name: 'Pantalla fuera de alcance', group: 'Acompañamiento', scenario: 'ab', ...base,
    reach: 'El pasajero está a más de 4 m del robot (en cualquier pantalla): los botones desaparecen.',
    expect: { robot: 'guide', kiosk: 'guiding', view: 'out_of_range', attempt: 'open' },
    build: (s) => { guide(s, 'ab'); until(s, () => dist(s) > 4.5); faceRobot(s); } },
  { id: 'ST-10', name: 'Pausa a petición del pasajero', group: 'Acompañamiento', scenario: 'ab', ...base,
    reach: '«Detener» mientras guía.',
    expect: { robot: 'paused', kiosk: 'paused', view: 'paused', attempt: 'open' }, build: (s) => { guideFor(s, 'ab', 80); s.stopRobot(); } },
  { id: 'ST-11', name: 'Cambiar destino durante la pausa', group: 'Acompañamiento', scenario: 'ab', ...base,
    reach: '«Cambiar destino» en la pausa: el panel elige de nuevo y el robot sigue señalando la ruta activa hasta «Guíame».',
    expect: { robot: 'paused', kiosk: 'choose', view: 'choose', attempt: 'open' }, build: (s) => { guideFor(s, 'ab', 80); s.stopRobot(); s.openDestinations(); } },
  { id: 'ST-12', name: 'Bloqueo por proximidad', group: 'Acompañamiento', scenario: 'ab', following: 'fixed', collisions: 'on',
    reach: 'Con colisiones activadas, el pasajero se pone delante del robot mientras guía (D-031).',
    expect: { robot: 'blocked', kiosk: 'guiding', view: 'guiding', attempt: 'open' },
    build: (s) => {
      // in front along the robot's REAL direction of travel (it moves towards its next waypoint while it turns)
      guideFor(s, 'ab', 60); const p0 = { ...s.robot.position }; s.step(DT); behind(s, 2);
      const dx = s.robot.position.x - p0.x, dy = s.robot.position.y - p0.y, n = Math.hypot(dx, dy) || 1;
      s.passenger.position = { x: s.robot.position.x + (dx / n) * 0.9, y: s.robot.position.y + (dy / n) * 0.9 }; faceRobot(s);
      until(s, () => state(s) === 'blocked', 200);
    } },
  { id: 'ST-13', name: 'Espera: el pasajero se ha quedado atrás', group: 'Seguimiento adaptativo', scenario: 'ab', following: 'adaptive', collisions: 'off',
    reach: 'Con seguimiento adaptativo, más de 6 m durante 2 s: el robot se detiene. A esa distancia la pantalla queda fuera de alcance.',
    expect: { robot: 'waiting_passenger', kiosk: 'follow_wait', view: 'out_of_range', attempt: 'open', recovered: false },
    build: (s) => { waitForPassenger(s); faceRobot(s); } },
  { id: 'ST-14', name: 'Espera: cerca, pero aún sin recuperar', group: 'Seguimiento adaptativo', scenario: 'ab', following: 'adaptive', collisions: 'off',
    reach: 'Entre 3 y 4 m del robot que espera: antes de recuperar, o después de que la recuperación se retire al volver a superar los 3 m.',
    expect: { robot: 'waiting_passenger', kiosk: 'follow_wait', view: 'follow_wait', attempt: 'open', recovered: false },
    build: (s) => { waitForPassenger(s); behind(s, 2.5); step(s, 25); behind(s, 3.5); step(s, 2); } },
  { id: 'ST-15', name: 'Espera: distancia recuperada', group: 'Seguimiento adaptativo', scenario: 'ab', following: 'adaptive', collisions: 'off',
    reach: '3 m o menos durante 1 s continuo: se habilita «Reanudar». El robot no reanuda solo.',
    expect: { robot: 'waiting_passenger', kiosk: 'follow_wait', view: 'follow_wait', attempt: 'open', recovered: true },
    build: (s) => { waitForPassenger(s); behind(s, 2.5); step(s, 25); } },
  { id: 'ST-16', name: 'El robot ha llegado y espera', group: 'Llegada y cierre', scenario: 'ab', ...base,
    reach: 'El robot llega al punto de espera del destino pedido. El intento sigue abierto hasta que el pasajero pasa 3 s en la zona (D-019).',
    expect: { robot: 'arrived', kiosk: 'arrived', view: 'arrived', attempt: 'open' }, build: (s) => followToArrival(s, 'ab') },
  { id: 'ST-17', name: 'Éxito: el pasajero ha llegado', group: 'Llegada y cierre', scenario: 'ab', ...base,
    reach: '3 s en la zona del mostrador de la tarea, habiendo pedido ese mostrador (D-019).',
    expect: { robot: 'arrived', kiosk: 'arrived', view: 'success', attempt: 'closed' },
    build: (s) => { followToArrival(s, 'ab'); s.passenger.position = zoneCentre('WZ-CK-A'); faceRobot(s); step(s, 70); } },
  { id: 'ST-18', name: 'Error: destino incorrecto pedido', group: 'Errores del participante', scenario: 'ab', ...base,
    reach: '«Guíame» hacia un destino que no es el de la tarea. La pantalla no lo señala (D-018); el investigador ve `participant.error`.',
    expect: { robot: 'guide', kiosk: 'guiding', view: 'guiding', attempt: 'open', errors: 1 }, errorKind: 'wrong_destination_requested',
    build: (s) => guideFor(s, 'ab', 80, 'CK-B') },
  { id: 'ST-19', name: 'Error: mostrador incorrecto alcanzado', group: 'Errores del participante', scenario: 'ab', ...base,
    reach: '3 s en la zona de otro mostrador después de haber pedido guía. Se suma al error de destino si lo hubo.',
    expect: { robot: 'arrived', kiosk: 'arrived', view: 'arrived', attempt: 'open', errors: 2 }, errorKind: 'wrong_counter_reached',
    build: (s) => { followToArrival(s, 'ab', 'CK-B'); s.passenger.position = zoneCentre('WZ-CK-B'); faceRobot(s); step(s, 70); } },
  { id: 'ST-20', name: 'Intento abandonado', group: 'Llegada y cierre', scenario: 'ab', ...base,
    reach: '«Marcar abandono» en la vista del investigador.',
    expect: { robot: 'idle', kiosk: 'welcome', view: 'standby', attempt: 'closed' }, build: (s) => { accept(s, 'ab'); s.abandon('inspection'); } },
  { id: 'ST-21', name: 'Panel de facturación legible', group: 'Panel de facturación', scenario: 'facturacion', ...base,
    reach: 'F o «Panel de facturación (F)» a 14 m o menos del panel de la entrada.',
    ui: { board: true }, expect: { robot: 'idle', kiosk: 'welcome', view: 'welcome', attempt: 'open', boardReadable: true }, build: (s) => accept(s, 'facturacion') },
  { id: 'ST-22', name: 'Panel de facturación demasiado lejos', group: 'Panel de facturación', scenario: 'facturacion', ...base,
    reach: 'F lejos del panel: pide acercarse para leerlo.',
    ui: { board: true }, expect: { robot: 'idle', kiosk: 'welcome', view: 'out_of_range', attempt: 'open', boardReadable: false },
    build: (s) => { accept(s, 'facturacion'); s.passenger.position = zoneCentre('WZ-CK-A'); s.passenger.heading = Math.PI / 2; } },
  { id: 'ST-23', name: 'Segunda ventana de pasajero', group: 'Sistema', scenario: 'ab', ...base,
    reach: 'Abrir otra pestaña de pasajero con una sesión en curso: solo una ventana ejecuta la sesión.',
    ui: { gate: 'busy' }, expect: { robot: null, kiosk: null, view: null, attempt: null } },
  // block 9: C09 «Mago de Oz» (A/B, T-A, fixed guiding, no collisions). The operator's steps are those of the operator view.
  { id: 'ST-24', name: 'C09 · Bienvenida: petición oral', group: 'Mago de Oz (C09)', scenario: 'ab', ...base, control: 'wizard',
    reach: 'Tras «Empezar» en modo C09: la pantalla saluda sin botones; el participante pide ayuda de viva voz.',
    expect: { robot: 'idle', kiosk: 'welcome', view: 'welcome', attempt: 'open' }, build: (s) => accept(s, 'ab') },
  { id: 'ST-25', name: 'C09 · Primera aclaración', group: 'Mago de Oz (C09)', scenario: 'ab', ...base, control: 'wizard',
    reach: 'Petición ambigua: el operador presenta «¿A qué mostrador quieres ir?».',
    expect: { robot: 'interact', kiosk: 'wizard_reply', view: 'wizard_reply', attempt: 'open' }, build: (s) => { accept(s, 'ab'); turns(s, ['ambiguous']); } },
  { id: 'ST-26', name: 'C09 · Segunda aclaración', group: 'Mago de Oz (C09)', scenario: 'ab', ...base, control: 'wizard',
    reach: 'Sigue ambigua: «Dime la letra de tu mostrador».',
    expect: { robot: 'interact', kiosk: 'wizard_reply', view: 'wizard_reply', attempt: 'open' }, build: (s) => { accept(s, 'ab'); turns(s, ['ambiguous', 'ambiguous']); } },
  { id: 'ST-27', name: 'C09 · Salida en pantalla (no es una aclaración)', group: 'Mago de Oz (C09)', scenario: 'ab', ...base, control: 'wizard',
    reach: 'Tras dos aclaraciones sigue sin concretar: «Puedes elegir tu mostrador en la pantalla» y la lista de mostradores. Se registra aparte de las aclaraciones.',
    expect: { robot: 'interact', kiosk: 'choose', view: 'choose', attempt: 'open' }, build: (s) => { accept(s, 'ab'); turns(s, ['ambiguous', 'ambiguous', 'ambiguous']); } },
  { id: 'ST-28', name: 'C09 · Destino fuera del catálogo', group: 'Mago de Oz (C09)', scenario: 'ab', ...base, control: 'wizard',
    reach: 'Pide un destino que no está en la prueba: «En esta prueba puedo acompañarte al mostrador A o al B. ¿A cuál quieres ir?».',
    expect: { robot: 'interact', kiosk: 'wizard_reply', view: 'wizard_reply', attempt: 'open' }, build: (s) => { accept(s, 'ab'); turns(s, ['out_of_catalogue']); } },
  { id: 'ST-29', name: 'C09 · Confirmación tramitada (mostrador A)', group: 'Mago de Oz (C09)', scenario: 'ab', ...base, control: 'wizard',
    reach: 'Petición clara de A: el operador tramita A y aparece la confirmación existente; «Guíame» es del participante.',
    expect: { robot: 'interact', kiosk: 'confirm', view: 'confirm', attempt: 'open' }, build: (s) => { accept(s, 'ab'); turns(s, ['clear_A']); } },
  { id: 'ST-30', name: 'C09 · Petición clara de B (discrepancia registrada)', group: 'Mago de Oz (C09)', scenario: 'ab', ...base, control: 'wizard',
    reach: 'Pide B con claridad: se tramita B sin corregirla hacia A; la discrepancia con la tarea queda en los datos.',
    expect: { robot: 'interact', kiosk: 'confirm', view: 'confirm', attempt: 'open' }, build: (s) => { accept(s, 'ab'); turns(s, ['clear_B']); } },
  { id: 'ST-31', name: 'C09 · Explicación final', group: 'Mago de Oz (C09)', scenario: 'ab', ...base, control: 'wizard',
    reach: 'Cerrado el intento, el operador muestra la explicación final prevista en C09.',
    ui: { debrief: true }, expect: { robot: 'arrived', kiosk: 'arrived', view: 'success', attempt: 'closed' },
    build: (s) => { accept(s, 'ab'); turns(s, ['clear_A']); s.requestGuide(); until(s, () => state(s) === 'arrived', 4000, () => behind(s, 2)); s.passenger.position = zoneCentre('WZ-CK-A'); faceRobot(s); step(s, 70); s.wizardDebrief(); } },
  { id: 'ST-32', name: 'C09 · Petición ajena a la tarea', group: 'Mago de Oz (C09)', scenario: 'ab', ...base, control: 'wizard',
    reach: 'Pide algo que no es un mostrador: «Puedo ayudarte a llegar a un mostrador. ¿A qué mostrador quieres ir?». No es un error del participante.',
    expect: { robot: 'interact', kiosk: 'wizard_reply', view: 'wizard_reply', attempt: 'open' }, build: (s) => { accept(s, 'ab'); turns(s, ['off_task']); } },
];

export const entryById = (id: string | null | undefined): CatalogueEntry | undefined => CATALOGUE.find((e) => e.id === id);
export const paramsFor = (e: CatalogueEntry): MissionParams => ({
  ...DEFAULT_MISSION_PARAMS,
  following: { ...DEFAULT_MISSION_PARAMS.following, mode: e.following },
  collisions: { ...DEFAULT_MISSION_PARAMS.collisions, mode: e.collisions },
  ...(e.control === 'wizard' ? { control: { mode: 'wizard' as const, channel: WIZARD_CHANNEL, scriptId: C09_SCRIPT.id } } : {}),
});
/** Builds the mission of an entry. Fixed clocks: the inspection is deterministic and never a participant session. */
export function buildEntry(e: CatalogueEntry): MissionSim {
  const sim = new MissionSim(PLAN, SCENARIOS[e.scenario]!, { sessionId: `INSPECT-${e.id}`, participantCode: 'INSPECCION', sessionType: 'demo' }, paramsFor(e), { wall: () => '2026-01-01T00:00:00.000Z', real: () => 0 }, CHECKIN, e.control === 'wizard' ? C09_SCRIPT : undefined);
  e.build?.(sim);
  return sim;
}
/** Whether the passenger can read the board at its position (same rule as the passenger view). */
export const boardReadable = (sim: MissionSim): boolean => Math.hypot(sim.passenger.position.x - CHECKIN.config.board.position.x, sim.passenger.position.y - CHECKIN.config.board.position.y) <= CHECKIN.config.board.readableWithin;
