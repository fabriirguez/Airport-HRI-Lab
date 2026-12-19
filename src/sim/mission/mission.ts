// MissionSim: one guided-escort attempt in the T4-P2 didactic section. Pure TypeScript, deterministic, fixed time step.
// Success rule (D-016, revised in D-019): the attempt closes with success only when
//   (1) the LAST destination requested to the robot is the task's counter, and
//   (2) the PASSENGER stays `dwellSeconds` inside that counter's wait zone, counted from the moment both hold.
// The robot arriving on its own never closes the attempt. Reaching the task's counter while the last guidance request
// pointed elsewhere (or without any request) is recorded but is NOT a guided success; the passenger can rectify by
// asking the robot for the right counter.
import type { FloorPlan } from '../world/floorplan.ts'; import type { GraphicsIdentity } from './graphics.ts'; // Enhanced P-4 (§5.10)
import { pointInShape } from '../world/geometry.ts';
import type { Vec2, Shape } from '../world/geometry.ts';
import { type Scenario, type Destination, resolveDestinations } from '../world/scenario.ts';
import { planWithFurniture, type ResolvedCheckin } from '../world/checkin.ts';
import { BUILD, type BuildInfo } from '../build/buildInfo.ts';
import { hashOf } from '../build/hash.ts';
import { buildGrid, DEFAULT_NAV_PARAMS, type Grid, type NavParams } from '../nav/grid.ts';
import { findPath } from '../nav/astar.ts';
import { EventLog, type SimEvent } from '../events/eventLog.ts';
import { RobotController, DEFAULT_ROBOT_MOTION, type RobotMotionParams } from '../robot/robotController.ts';
import { PassengerController, DEFAULT_PASSENGER, type PassengerInput, type PassengerParams } from '../passenger/passengerController.ts';
import { WIZARD_CHANNEL, expectedResponse, responseById, type WizardScript, type RequestCategory } from '../wizard/script.ts';

export const APP_VERSION = '0.4.0-b9'; // human label only (approved by Work for block 9); the code is identified by meta.build (block 6)
export const SESSION_SCHEMA = 'airport-hri-lab/session@0.3' as const; // 0.3: graphics identity (Enhanced P-4); 0.1/0.2 files stay readable
export type SessionType = 'demo' | 'pilot' | 'study';
export type AttemptStatus = 'not_started' | 'open' | 'closed';
export type Outcome = 'success_independent' | 'success_assisted' | 'abandoned';
/** every screen of the passenger panel (exhaustive list: the state catalogue must cover each one, block 8) */
export const KIOSK_SCREENS = ['welcome', 'choose', 'confirm', 'guiding', 'paused', 'arrived', 'follow_wait', 'wizard_reply'] as const;
export type KioskScreen = typeof KIOSK_SCREENS[number];
/** every state of the robot FSM (exhaustive list: the state catalogue must cover each one, block 8) */
export const ROBOT_STATES = ['idle', 'interact', 'guide', 'paused', 'arrived', 'waiting_passenger', 'blocked'] as const;
/** `paused` = stopped by the passenger («Detener»); `waiting_passenger` = adaptive following: the passenger fell behind
 *  (block 7); `blocked` = collisions on: the passenger is in front of the robot (block 7). */
export type RobotState = typeof ROBOT_STATES[number];

export interface MissionParams {
  robotNav: NavParams; passengerNav: NavParams; robotMotion: RobotMotionParams; passenger: PassengerParams;
  /** metres; the passenger can use the robot screen only within this distance. SIMULATION ASSUMPTION (D-018) */ kioskRange: number;
  /** ms between pose samples (R14). SIMULATION ASSUMPTION (D-016) */ poseIntervalMs: number;
  /** block 7 (D-031): adaptive following. SIMULATION ASSUMPTIONS, not real sensor specifications. Distances are between the
   *  CENTRES of robot and passenger in the plan; times run on the SIMULATION clock, evaluated once per 50 ms step. */
  following: FollowingParams;
  /** block 7 (D-031): passenger–robot collisions with the declared footprints (robotNav / passengerNav footprintRadius). */
  collisions: CollisionParams;
  /** block 9 (D-033): ABSENT = scripted control through the robot screen (historical default, same params hash as before).
   *  Present = C09 «Mago de Oz»: an operator hears the oral request and presents scripted written responses. */
  control?: ControlParams;
}
export interface ControlParams { mode: 'wizard'; channel: typeof WIZARD_CHANNEL; scriptId: string }
export interface FollowingParams {
  /** 'fixed' = historical behaviour (the robot guides regardless of the passenger); 'adaptive' = waits when left behind */
  mode: 'fixed' | 'adaptive';
  /** m: separation strictly above this, sustained `lostSeconds`, makes the robot stop and wait */ lostDistance: number;
  /** s */ lostSeconds: number;
  /** m: separation at or below this, sustained `recoverSeconds`, enables «Reanudar» (no automatic resume) */ recoverDistance: number;
  /** s */ recoverSeconds: number;
}
export interface CollisionParams {
  /** 'off' = historical behaviour (footprints may overlap); 'on' = no overlap, the robot stops in front of the passenger */
  mode: 'off' | 'on';
  /** m added to the sum of footprint radii: the robot does not take a step that would bring it closer to the passenger
   *  than that distance (its real displacement is checked before it is applied, whatever its heading) */ frontMargin: number;
  /** m of hysteresis: once blocked, a step is allowed again only if it keeps at least block distance + this */ releaseMargin: number;
}
export const DEFAULT_MISSION_PARAMS: MissionParams = {
  robotNav: DEFAULT_NAV_PARAMS, passengerNav: { footprintRadius: 0.25, clearance: 0 },
  robotMotion: DEFAULT_ROBOT_MOTION, passenger: DEFAULT_PASSENGER, kioskRange: 4, poseIntervalMs: 200,
  following: { mode: 'fixed', lostDistance: 6, lostSeconds: 2, recoverDistance: 3, recoverSeconds: 1 },
  collisions: { mode: 'off', frontMargin: 0.3, releaseMargin: 0.2 },
};
export interface SessionMeta {
  /** unique id of this passenger session (one browser tab lifetime) */ sessionId: string;
  appVersion: string; scenarioId: string; floorplanId: string; floorplanHash: string; sessionType: SessionType;
  participantCode: string; condition: string; seed: number; simSpeed: number; createdAt: string;
  timeModel: string;
  /** code that produced the session: full commit, UTC build time, working-tree state (block 6) */
  build: BuildInfo;
  /** effective configuration: SHA-256 of the canonical JSON of each part, and of the four together (block 6) */
  config: ConfigIdentity;
  /** block 7: the two independent conditions of this session (also inside `params`, hence in `config.paramsHash`) */
  conditions: { following: FollowingParams['mode']; collisions: CollisionParams['mode']; control: 'scripted' | 'wizard'; channel: 'screen' | typeof WIZARD_CHANNEL; /** P-4: the graphics profile selected for the session (0.3; absent before) */ graphics?: string };
  /** block 8: single-key shortcuts of the passenger view (W/A/S/D, Q/E, F, V) at the START of the session; later changes
   *  are `participant.shortcuts_changed` events. An interface setting, not a simulation parameter: outside the hashes. */
  input: { singleKeyShortcuts: 'on' | 'off' };
  /** block 9: true for sessions produced by automated tests (`?test=automated`); never participant data */
  automatedTest: boolean; /** P-4 (§5.10): graphics identity of the session (0.3; absent in 0.1/0.2 files = the Academic Edition scene) */ graphics?: GraphicsIdentity;
}
export interface ConfigIdentity {
  scenarioId: string; scenarioHash: string;
  floorplanId: string; floorplanHash: string;
  /** null when the scenario uses no check-in configuration (A/B mission) */
  checkinId: string | null; checkinHash: string | null;
  paramsHash: string;
  /** block 9: C09 script of a «Mago de Oz» session (null otherwise); its hash enters effectiveHash only when present */
  wizardScriptId: string | null; wizardScriptHash: string | null;
  /** hash of { scenarioHash, floorplanHash, checkinHash, paramsHash } (+ wizardScriptHash in C09 sessions) */
  effectiveHash: string;
}
export const TIME_MODEL = 't_elapsed = simulation clock (ms; fixed 50 ms steps at simSpeed x real time; catches up after background throttling); t_real = real monotonic ms since session start; t_wall = ISO wall clock (informative)';
/** `attempt`: the attempt that was current when the pose was CAPTURED (session@0.2; absent in 0.1 files). */
export interface Pose { t: number; attempt: number; robot: { x: number; y: number; h: number }; passenger: { x: number; y: number; h: number } }
export interface AttemptState {
  attempt: number; status: AttemptStatus; taskId: string | null; targetCounterId: string | null;
  /** simulation ms */ acceptedAt: number | null; /** simulation ms */ closedAt: number | null;
  /** real ms since session start */ acceptedAtReal: number | null; /** real ms since session start */ closedAtReal: number | null;
  outcome: Outcome | null;
  selectedCounterId: string | null;
  /** last destination requested to the robot (the one that counts for success) */ guideRequestedFor: string | null;
  /** simulation ms of the last guidance request */ guideRequestedAt: number | null;
  helps: number; errors: number;
}
export interface Snapshot {
  t: number; attempt: AttemptState; kiosk: KioskScreen; canUseKiosk: boolean;
  robot: { position: Vec2; heading: number; speed: number; state: RobotState; remaining: number; path: Vec2[] };
  passenger: { position: Vec2; heading: number; inZoneOf: string | null };
  distances: { robotToPassenger: number; passengerToTargetZone: number | null };
  /** Everything the researcher needs to explain why an open attempt is (not yet) a guided success (D-019). */
  arrival: ArrivalState;
  destinations: Array<{ counterId: string; kind: 'counter' | 'flight' | 'desk'; label: Record<string, string>; place: Record<string, string>; short: string; waitZone: { id: string; shape: Shape; robotStop: Vec2 } }>;
  task: { id: string; instruction: Record<string, string>; targetCounterId: string } | null;
  meta: SessionMeta;
  /** block 7: adaptive following and collision status (modes 'fixed'/'off' keep the timers at 0) */
  follow: { mode: FollowingParams['mode']; separationMs: number; recoveryMs: number; recovered: boolean };
  collision: { mode: CollisionParams['mode']; blocked: boolean };
  /** block 8: current single-key shortcut setting of the passenger view */
  input: { singleKeyShortcuts: 'on' | 'off' };
  /** block 9: control of the robot's dialogue */
  control: { mode: 'scripted' | 'wizard'; channel: 'screen' | typeof WIZARD_CHANNEL };
  /** block 9: operator state of the current attempt (C09 sessions only). Read by the operator and researcher views; the
   *  passenger view uses only `reply` (what the robot screen says) and `debrief`. */
  wizard: WizardSnapshot | null;
}
export interface WizardSnapshot {
  scriptId: string; turn: number; turnOpen: boolean; transcript: string | null; category: RequestCategory | null;
  expectedResponseId: string | null; responded: boolean; ambiguousSoFar: number;
  reply: { responseId: string; text: string; screen: 'choose' | null } | null; debrief: boolean;
  /** response applied to the kiosk state whose painting the passenger view has not confirmed yet */
  awaitingPresentation: { attempt: number; turn: number; responseId: string; screen: KioskScreen } | null;
}
export interface ArrivalState {
  robotArrived: boolean;
  /** last destination requested to the robot */ requestedCounterId: string | null;
  targetCounterId: string | null;
  /** wait zone the passenger is standing in, if any */ zoneCounterId: string | null;
  /** distance from the passenger to the edge of the requested counter's wait zone (0 inside); null if nothing requested */
  distanceToRequestedZone: number | null;
  /** true when standing in the task counter's zone AND the last request is that counter */ countsForSuccess: boolean;
  /** ms accumulated towards the dwell: since both conditions hold when countsForSuccess, else since entering the zone */
  dwellElapsedMs: number;
  dwellRequiredMs: number;
}
export interface ExportedSession {
  schema: typeof SESSION_SCHEMA;
  meta: SessionMeta; params: MissionParams; robotHome: { position: Vec2; heading: number };
  attempts: AttemptState[]; events: SimEvent[]; poses: Pose[];
  /** review of 4b041ce: instant of THIS export (cut). Intervals still open (a wait, a block) are measured up to it in the
   *  summary; the attempt is not closed and a later export measures again from the events, so nothing is counted twice. */
  exportedAt: { t_elapsed: number; t_real: number; t_wall: string };
}

export class MissionSim {
  readonly log: EventLog; readonly robotGrid: Grid; readonly passengerGrid: Grid;
  readonly robot: RobotController; readonly passenger: PassengerController;
  readonly destinations: Destination[]; readonly meta: SessionMeta;
  private tMs = 0; private nextPoseAt = 0; private poses: Pose[] = [];
  private robotState: RobotState = 'idle'; private kiosk: KioskScreen = 'welcome';
  private robotPath: Vec2[] = []; private zone: string | null = null; private zoneEnteredAt = 0; private zoneErrorLogged = false; private unguidedLogged = false;
  private attemptState: AttemptState; private closedAttempts: AttemptState[] = [];
  /** block 7 timers (simulation ms): continuous separation, continuous recovery, start of the current wait / block */
  private sepMs = 0; private recMs = 0; private recovered = false; private waitStartedAt = 0; private blockedAt = 0;
  /** block 8: current state of the single-key shortcuts (initial value in meta.input) */
  private shortcuts: 'on' | 'off' = 'on';

  readonly plan: FloorPlan; readonly scenario: Scenario; readonly params: MissionParams; readonly checkin: ResolvedCheckin | null;
  /** block 9: C09 script (only in «Mago de Oz» sessions) and the operator's state for the current attempt */
  readonly script: WizardScript | null = null;
  private wiz = freshWizard();
  private readonly seenCommands = new Set<string>();
  private readonly wallNow: () => string;
  constructor(plan: FloorPlan, scenario: Scenario, meta: Partial<SessionMeta> = {}, params: MissionParams = DEFAULT_MISSION_PARAMS, clocks: { wall?: () => string; real?: () => number } = {}, checkin?: ResolvedCheckin, wizardScript?: WizardScript) {
    this.plan = plan; this.scenario = scenario; this.params = params;
    // block 9: the C09 mode exists only for its approved configuration (A/B mission, task T-A, fixed guiding, no collisions)
    if (params.control) {
      const why = wizardConfigProblem(scenario, params, wizardScript);
      if (why) throw new Error(`C09 «Mago de Oz»: ${why}`);
      this.script = wizardScript!;
    }
    this.wallNow = clocks.wall ?? (() => new Date().toISOString());
    // the check-in configuration takes part ONLY when the scenario declares it (the A/B mission ignores it: no furniture
    // obstacles in its grids and no check-in hash in its identity) — block 6, defect found while hashing the config
    const ck = scenario.checkinId ? checkin : undefined;
    this.checkin = ck ?? null;
    this.log = new EventLog({ ...clocks, attempt: () => this.attemptState?.attempt ?? 1 });
    this.destinations = resolveDestinations(plan, scenario, ck);
    // queue barriers and kiosks of the check-in configuration are obstacles for both grids (review of d63cb71)
    const navPlan = ck ? planWithFurniture(plan, ck) : plan;
    this.robotGrid = buildGrid(navPlan, params.robotNav);
    this.passengerGrid = buildGrid(navPlan, params.passengerNav);
    const home = this.robotHome();
    this.robot = new RobotController(home.position, home.heading, params.robotMotion);
    this.passenger = new PassengerController(plan.start.position, -Math.PI / 2, this.passengerGrid, params.passenger);
    // block 7: with collisions on, the robot's declared footprint is an obstacle the passenger cannot enter
    this.passenger.radius = params.passengerNav.footprintRadius;
    if (params.collisions.mode === 'on') this.passenger.blockers = () => [{ position: this.robot.position, radius: params.robotNav.footprintRadius }];
    // block 7 (review of 4b041ce): the robot checks its REAL next displacement; it never moves the passenger
    if (params.collisions.mode === 'on') this.robot.canMove = (from, to) => {
      const P = this.passenger.position, now = this.dist(from, P), next = this.dist(to, P);
      const keep = this.blockDistance() + (this.robotState === 'blocked' ? params.collisions.releaseMargin : 0);
      return next >= keep || next > now; // moving away is always allowed
    };
    this.meta = {
      sessionId: 'S-LOCAL', appVersion: APP_VERSION, scenarioId: scenario.id, floorplanId: plan.id, floorplanHash: plan.floorplanHash,
      sessionType: 'demo', participantCode: 'P-DEMO', condition: 'screen-only', seed: 0, simSpeed: 1, createdAt: clocks.wall ? clocks.wall() : new Date().toISOString(),
      timeModel: TIME_MODEL, build: BUILD, config: configIdentity(plan, scenario, params, ck, wizardScript),
      conditions: { following: params.following.mode, collisions: params.collisions.mode, control: params.control ? 'wizard' : 'scripted', channel: params.control ? params.control.channel : 'screen' },
      input: { singleKeyShortcuts: 'on' }, automatedTest: false, ...meta,
    };
    this.shortcuts = this.meta.input.singleKeyShortcuts;
    this.attemptState = this.freshAttempt(1);
    this.log.push(0, 'system', 'system.session_created', { ...this.meta });
    this.samplePose(true);
  }

  robotHome(): { position: Vec2; heading: number } {
    return this.scenario.robotHome ?? { position: { x: this.plan.start.position.x, y: this.plan.start.position.y - 2.5 }, heading: Math.PI / 2 };
  }
  get now(): number { return this.tMs; }
  events(): readonly SimEvent[] { return this.log.all(); }

  // ---------------------------------------------------------------- participant / moderator actions
  acceptTask(taskId: string): boolean {
    if (this.attemptState.status !== 'not_started') return false;
    const task = this.scenario.tasks.find((t) => t.id === taskId);
    if (!task) throw new Error(`unknown task ${taskId}`);
    // durations are computed from the SAME rounded stamps that the events carry, so they can be recomputed exactly (R4)
    const accepted = this.log.push(this.tMs, 'participant', 'participant.task_accepted', { attempt: this.attemptState.attempt, taskId, targetCounterId: task.targetCounterId });
    this.attemptState = { ...this.attemptState, status: 'open', taskId, targetCounterId: task.targetCounterId, acceptedAt: accepted.t_elapsed, acceptedAtReal: accepted.t_real };
    return true;
  }
  canUseKiosk(): boolean { return this.dist(this.robot.position, this.passenger.position) <= this.params.kioskRange; }

  openDestinations(): boolean {
    if (!this.interactive() || !['welcome', 'arrived', 'confirm', 'paused', 'follow_wait'].includes(this.kiosk)) return false;
    this.setKiosk('choose');
    if (this.robotState === 'idle') this.setRobotState('interact');
    this.log.push(this.tMs, 'participant', 'participant.kiosk_destinations_opened', {});
    return true;
  }
  selectDestination(counterId: string): boolean {
    if (!this.interactive() || this.kiosk !== 'choose') return false;
    if (!this.destinations.some((d) => d.counterId === counterId)) throw new Error(`${counterId} is not a selectable destination`);
    const correct = counterId === this.attemptState.targetCounterId;
    this.attemptState = { ...this.attemptState, selectedCounterId: counterId };
    this.wiz.selection = null; // C09: the participant chose on screen; a previous operator routing no longer applies
    this.log.push(this.tMs, 'participant', 'participant.destination_selected', { counterId, correct });
    this.setKiosk('confirm');
    return true;
  }
  requestGuide(): boolean {
    const counterId = this.attemptState.selectedCounterId;
    if (!this.interactive() || this.kiosk !== 'confirm' || !counterId) return false;
    const dest = this.destinations.find((d) => d.counterId === counterId)!;
    const path = findPath(this.robotGrid, this.robot.position, dest.waitZone.robotStop);
    this.log.push(this.tMs, 'participant', 'participant.guide_requested', { counterId });
    if (counterId !== this.attemptState.targetCounterId) {
      this.attemptState = { ...this.attemptState, errors: this.attemptState.errors + 1 };
      // C09 (review of PR #19): the observed action is kept, with its provenance — the destination was chosen by the
      // participant on screen, routed by the operator following the script, or routed by the operator against it
      const sel = this.script ? this.wiz.selection : null;
      const provenance = !this.script ? {} : { provenance: sel?.destination === counterId ? (sel.deviation ? 'operator_route_after_deviation' : 'operator_route') : 'participant_choice', operatorTurn: sel?.destination === counterId ? sel.turn : null };
      this.log.push(this.tMs, 'participant', 'participant.error', { kind: 'wrong_destination_requested', counterId, targetCounterId: this.attemptState.targetCounterId, ...provenance });
    }
    if (!path) { this.log.push(this.tMs, 'robot', 'robot.no_route', { counterId }); return false; }
    this.attemptState = { ...this.attemptState, guideRequestedFor: counterId, guideRequestedAt: this.tMs };
    this.unguidedLogged = false;
    this.robotPath = path.points;
    this.robot.setPath(path.points); // also clears a proximity hold
    this.resetFollowTimers();
    this.setRobotState('guide');
    this.setKiosk('guiding');
    this.log.push(this.tMs, 'robot', 'robot.guide_started', { counterId, pathLength: round(path.length), waypoints: path.points.length });
    return true;
  }
  stopRobot(): boolean {
    // «Detener» works while guiding or while blocked by proximity (the manual pause then replaces the block)
    if (!this.interactive() || (this.robotState !== 'guide' && this.robotState !== 'blocked')) return false;
    if (this.robotState === 'blocked') this.endBlock('manual_pause');
    this.robot.pause(); this.setRobotState('paused'); this.setKiosk('paused'); this.resetFollowTimers();
    this.log.push(this.tMs, 'participant', 'participant.robot_stop_requested', {});
    return true;
  }
  /** «Reanudar»: after a manual pause, or after a wait for the passenger once the distance has been recovered (block 7). */
  resumeRobot(): boolean {
    if (!this.interactive()) return false;
    if (this.robotState === 'paused') {
      this.robot.resume(); this.setRobotState('guide'); this.setKiosk('guiding'); this.resetFollowTimers();
      this.log.push(this.tMs, 'participant', 'participant.robot_resume_requested', { after: 'manual_pause' });
      return true;
    }
    if (this.robotState === 'waiting_passenger' && this.recovered) {
      const waitedMs = Math.round(this.tMs - this.waitStartedAt);
      this.robot.resume(); this.setRobotState('guide'); this.setKiosk('guiding'); this.resetFollowTimers();
      this.log.push(this.tMs, 'participant', 'participant.robot_resume_requested', { after: 'follow_wait' });
      this.log.push(this.tMs, 'robot', 'robot.follow_resumed', { waitedMs });
      return true;
    }
    return false;
  }
  setPassengerInput(input: PassengerInput): void { this.passenger.input = { ...input }; }
  /** Participant switched camera. Observing the robot never moves the passenger (input is ignored meanwhile). */
  logCamera(view: 'firstPerson' | 'observeRobot'): void { this.log.push(this.tMs, 'participant', 'participant.camera_changed', { view }); }
  /** Single-key shortcuts switched on/off in the passenger view (block 8, WCAG 2.1.4). Logged only when it changes. */
  setSingleKeyShortcuts(enabled: boolean): boolean {
    const v = enabled ? 'on' : 'off';
    if (v === this.shortcuts) return false;
    this.shortcuts = v;
    this.log.push(this.tMs, 'participant', 'participant.shortcuts_changed', { singleKeyShortcuts: v });
    return true;
  }
  /** Participant opened/closed the readable check-in board (D-028). */
  noteBoard(open: boolean): void { this.log.push(this.tMs, 'participant', 'participant.board_consulted', { open }); }
  markHelp(note = ''): boolean {
    if (this.attemptState.status !== 'open') return false;
    this.attemptState = { ...this.attemptState, helps: this.attemptState.helps + 1 };
    this.log.push(this.tMs, 'moderator', 'moderator.help_given', { note });
    return true;
  }
  abandon(reason = 'participant gave up'): boolean {
    if (this.attemptState.status !== 'open') return false;
    this.log.push(this.tMs, 'moderator', 'moderator.abandon_marked', { reason });
    this.close('abandoned');
    return true;
  }
  /** Moderator: start a new attempt from the initial state (robot and passenger back home). Previous attempts stay in the log. */
  resetAttempt(): void {
    if (this.attemptState.status === 'open') this.abandon('reset by moderator');
    this.closedAttempts.push(this.attemptState);
    const home = this.robotHome();
    this.robot.position = { ...home.position }; this.robot.heading = home.heading; this.robot.setPath([]); this.robot.state = 'idle'; this.robot.faceTarget = null; this.robot.hold = false;
    this.resetFollowTimers();
    this.passenger.position = { ...this.plan.start.position }; this.passenger.heading = -Math.PI / 2; this.passenger.input = { forward: 0, strafe: 0, turn: 0 };
    this.robotPath = []; this.zone = null; this.zoneErrorLogged = false; this.unguidedLogged = false;
    if (this.wiz.awaiting) this.log.push(this.tMs, 'robot', 'robot.presentation_unconfirmed', { turn: this.wiz.awaiting.turn, responseId: this.wiz.awaiting.responseId, reason: 'attempt_reset' });
    this.robotState = 'idle'; this.kiosk = 'welcome'; this.wiz = freshWizard(); // C09: turns are numbered per attempt
    this.attemptState = this.freshAttempt(this.attemptState.attempt + 1);
    this.log.push(this.tMs, 'moderator', 'moderator.attempt_reset', { attempt: this.attemptState.attempt });
  }

  // ---------------------------------------------------------------- C09 «Mago de Oz» operator (block 9, D-033)
  // The operator hears the participant's oral request (no speech recognition) and acts through closed steps. Each step is
  // validated here, in the passenger's simulation, which owns the session; a refused step changes nothing. Turn
  // boundaries are MARKED BY HAND by the operator: they are not speech times detected automatically.
  /** Accepts a command id once: duplicates (a re-sent or double-clicked command) are refused. */
  acceptCommandId(id: string): boolean { if (this.seenCommands.has(id)) return false; this.seenCommands.add(id); return true; }
  /** Operator command refused: recorded with the operator's other data, never as a participant error. */
  noteOperatorRejection(op: string, reason: string, data: Record<string, unknown> = {}): void { this.log.push(this.tMs, 'operator', 'operator.command_rejected', { op, reason, ...data }); }
  private wizardGuard(turn?: number): string | null {
    if (!this.script) return 'not_wizard_session';
    if (this.attemptState.status !== 'open') return 'attempt_not_open';
    if (turn !== undefined && turn !== this.wiz.turn) return 'stale_turn';
    return null;
  }
  wizardTurnStart(): { ok: true; turn: number } | { ok: false; reason: string } {
    const g = this.wizardGuard(); if (g) return { ok: false, reason: g };
    if (this.wiz.open) return { ok: false, reason: 'turn_already_open' };
    const w = this.wiz, real = this.log.realNow();
    w.turn += 1; w.open = true; w.startedAt = this.tMs; w.startedAtReal = real; w.endedAt = null; w.endedAtReal = null; w.transcript = null; w.category = null; w.responded = false; w.expectedAtDecision = null;
    this.log.push(this.tMs, 'operator', 'operator.turn_started', { turn: w.turn, boundary: 'manual' }, real);
    return { ok: true, turn: w.turn };
  }
  wizardTurnEnd(turn: number): { ok: boolean; reason?: string } {
    const g = this.wizardGuard(turn); if (g) return { ok: false, reason: g };
    const w = this.wiz; if (!w.open) return { ok: false, reason: 'no_open_turn' };
    const real = this.log.realNow();
    w.open = false; w.endedAt = this.tMs; w.endedAtReal = real;
    this.log.push(this.tMs, 'operator', 'operator.turn_ended', { turn, boundary: 'manual', durationMs: Math.round(this.tMs - w.startedAt), durationRealMs: Math.round(real - w.startedAtReal) }, real);
    return { ok: true };
  }
  /** Manual transcription of what the operator heard (free text; NEVER shown to the participant). Each save is a revision. */
  wizardTranscribe(turn: number, text: string): { ok: boolean; reason?: string } {
    const g = this.wizardGuard(turn); if (g) return { ok: false, reason: g };
    if (this.wiz.turn === 0) return { ok: false, reason: 'no_turn' };
    const t = text.trim(); if (!t) return { ok: false, reason: 'empty_text' };
    this.wiz.transcript = t; this.wiz.revisions += 1;
    this.log.push(this.tMs, 'operator', 'operator.request_transcribed', { turn, text: t, origin: 'manual_transcription', revision: this.wiz.revisions });
    return { ok: true };
  }
  wizardClassify(turn: number, category: RequestCategory): { ok: boolean; reason?: string } {
    const g = this.wizardGuard(turn); if (g) return { ok: false, reason: g };
    const w = this.wiz; if (w.turn === 0) return { ok: false, reason: 'no_turn' };
    if (w.open) return { ok: false, reason: 'turn_not_ended' };
    if (w.responded) return { ok: false, reason: 'already_responded' };
    if (!this.script!.categories.some((c) => c.id === category)) return { ok: false, reason: 'unknown_category' };
    const changed = w.category !== null && w.category !== category;
    w.category = category;
    const destination = this.script!.categories.find((c) => c.id === category)!.destination ?? null;
    // every revision is kept (`reclassified`); the discrepancy with the task is decided by the FINAL classification of the
    // turn, i.e. the one in force when the turn is answered (review of PR #19: a correction before answering is not a
    // confirmed wrong request of the participant)
    this.log.push(this.tMs, 'operator', 'operator.request_classified', { turn, category, destination, expectedResponseId: expectedResponse(this.script!, category, w.ambiguous), reclassified: changed });
    return { ok: true };
  }
  /** Presents a response of the closed script. A response other than the one the script prescribes is presented (the
   *  operator decides) but recorded as an operator error (`script_deviation`). Routing a destination shows the existing
   *  confirmation: «Guíame» stays the participant's action. */
  wizardRespond(turn: number, responseId: string): { ok: boolean; reason?: string } {
    const g = this.wizardGuard(turn); if (g) return { ok: false, reason: g };
    const w = this.wiz, script = this.script!;
    if (w.turn === 0) return { ok: false, reason: 'no_turn' };
    if (w.open) return { ok: false, reason: 'turn_not_ended' };
    if (w.category === null) return { ok: false, reason: 'not_classified' };
    if (w.responded) return { ok: false, reason: 'already_responded' };
    if (this.attemptState.guideRequestedFor !== null) return { ok: false, reason: 'guidance_already_requested' };
    const r = responseById(script, responseId); if (!r) return { ok: false, reason: 'not_in_script' };
    const expected = expectedResponse(script, w.category, w.ambiguous), follows = responseId === expected;
    const real = this.log.realNow();
    w.responded = true; w.expectedAtDecision = expected;
    // final classification of this turn: a clear request for a destination other than the task's is a discrepancy with
    // the task, recorded (not corrected) once per answered turn
    const finalDest = script.categories.find((c) => c.id === w.category)?.destination ?? null;
    if (finalDest && finalDest !== this.attemptState.targetCounterId) this.log.push(this.tMs, 'system', 'system.request_target_discrepancy', { turn, requested: finalDest, target: this.attemptState.targetCounterId, basis: 'final_classification_of_turn' });
    // a previous response not yet confirmed on screen: it stays unconfirmed (recorded), this one replaces it
    if (w.awaiting) { this.log.push(this.tMs, 'robot', 'robot.presentation_unconfirmed', { turn: w.awaiting.turn, responseId: w.awaiting.responseId, reason: 'replaced' }); w.awaiting = null; }
    if (this.robotState === 'idle') this.setRobotState('interact');
    const screen = r.kind === 'route' ? 'confirm' : r.screen === 'choose' ? 'choose' : 'wizard_reply';
    const decision = { turn, responseId, expectedResponseId: expected, followsScript: follows, category: w.category, kind: r.kind, destination: r.destination ?? null, text: r.text?.['es'] ?? null, screen, decisionLatencyFromTurnEndMs: Math.round(this.tMs - (w.endedAt ?? this.tMs)), decisionLatencyFromTurnEndRealMs: Math.round(real - (w.endedAtReal ?? real)) };
    // DECISION of the operator and its application to the kiosk state (same instant, inside the simulation). The
    // presentation on screen is confirmed separately by the passenger view (`confirmResponsePresented`).
    this.log.push(this.tMs, 'operator', 'operator.response_selected', decision, real);
    if (!follows) this.log.push(this.tMs, 'operator', 'operator.error', { turn, kind: 'script_deviation', expectedResponseId: expected, chosenResponseId: responseId, category: w.category });
    if (w.category === 'ambiguous') w.ambiguous += 1;
    if (r.kind === 'route') {
      this.attemptState = { ...this.attemptState, selectedCounterId: r.destination! };
      this.setKiosk('confirm');
      w.selection = { destination: r.destination!, turn, deviation: !follows };
      w.ambiguous = 0; // a destination was routed: the clarification cycle ends
    } else {
      this.setKiosk(screen);
      this.wiz.reply = { responseId, text: r.text!['es'] ?? '', screen: r.screen ?? null };
    }
    w.awaiting = { turn, responseId, screen, decidedAt: this.tMs, decidedAtReal: real, turnEndedAt: w.endedAt ?? this.tMs, turnEndedAtReal: w.endedAtReal ?? real };
    return { ok: true };
  }
  /** The passenger view confirms that the response of the turn is painted on the PASSENGER PANEL (the HTML robot screen;
   *  not the 3D screen, which is not measured, and not that the participant read it). Once per response; a duplicate, a
   *  confirmation for another response or one after the screen moved on is refused and recorded. */
  confirmResponsePresented(attempt: number, turn: number, responseId: string, confirmedBy: 'passenger_panel' | 'test' = 'passenger_panel'): { ok: boolean; reason?: string } {
    if (!this.script) return { ok: false, reason: 'not_wizard_session' };
    const a = this.wiz.awaiting, key = `${attempt}/${turn}/${responseId}`;
    const reject = (reason: string) => { this.log.push(this.tMs, 'robot', 'robot.presentation_confirmation_rejected', { attempt, turn, responseId, reason, confirmedBy }); return { ok: false, reason }; };
    // review of 32121b4: the confirmation names its ATTEMPT; a late one from a previous attempt is refused even if the new
    // attempt has the same turn number and response pending
    if (attempt !== this.attemptState.attempt) return reject('other_attempt');
    if (!a) return reject(this.wiz.confirmed.has(key) ? 'duplicate' : 'nothing_pending');
    if (a.turn !== turn || a.responseId !== responseId) return reject('other_response');
    if (this.kiosk !== a.screen) return reject('screen_changed');
    const real = this.log.realNow();
    this.wiz.awaiting = null; this.wiz.confirmed.add(key);
    this.log.push(this.tMs, 'robot', 'robot.response_presented', {
      turn, responseId, screen: a.screen, confirmedBy,
      presentationLatencyFromDecisionMs: Math.round(this.tMs - a.decidedAt), presentationLatencyFromDecisionRealMs: Math.round(real - a.decidedAtReal),
      presentationLatencyFromTurnEndMs: Math.round(this.tMs - a.turnEndedAt), presentationLatencyFromTurnEndRealMs: Math.round(real - a.turnEndedAtReal),
    }, real);
    return { ok: true };
  }
  /** A note is addressed to a turn (0 = before the first turn); a late note for an earlier turn is refused (review of PR #19). */
  wizardNote(turn: number, text: string): { ok: boolean; reason?: string } {
    if (!this.script) return { ok: false, reason: 'not_wizard_session' };
    if (turn !== this.wiz.turn) return { ok: false, reason: 'stale_turn' };
    const t = text.trim(); if (!t) return { ok: false, reason: 'empty_text' };
    this.log.push(this.tMs, 'operator', 'operator.note', { turn, text: t });
    return { ok: true };
  }
  /** The final explanation of C09 (debriefing): only once the attempt is closed. */
  wizardDebrief(): { ok: boolean; reason?: string } {
    if (!this.script) return { ok: false, reason: 'not_wizard_session' };
    if (this.attemptState.status !== 'closed') return { ok: false, reason: 'attempt_not_closed' };
    if (this.wiz.debrief) return { ok: false, reason: 'already_shown' };
    this.wiz.debrief = true;
    this.log.push(this.tMs, 'operator', 'operator.debrief_shown', { scriptId: this.script.id, textStatus: this.script.debrief.status });
    return { ok: true };
  }

  // ---------------------------------------------------------------- simulation step
  step(dt: number): void {
    this.tMs += dt * 1000;
    this.passenger.step(dt);
    // block 7: following once per step, after the passenger moves and before the robot moves; the proximity block is decided
    // by the robot's own displacement check (canMove) during its step
    if (this.params.following.mode === 'adaptive') this.updateFollowing(dt);
    const arrivedNow = this.robot.step(dt);
    this.updateCollisionAfterStep();
    if (arrivedNow) {
      this.setRobotState('arrived'); this.setKiosk('arrived');
      // turn to face the wait zone of the requested counter: the robot's front and floor arc point to where to wait (D-025)
      const zone = this.destinations.find((d) => d.counterId === this.attemptState.guideRequestedFor)?.waitZone.shape;
      if (zone && zone.kind === 'circle') this.robot.faceTarget = { x: zone.cx, y: zone.cy };
      const inZone = this.zoneOf(this.passenger.position);
      this.log.push(this.tMs, 'robot', 'robot.arrived', {
        counterId: this.attemptState.guideRequestedFor, robotToPassenger: round(this.dist(this.robot.position, this.passenger.position)),
        passengerInTargetZone: inZone !== null && inZone === this.attemptState.targetCounterId,
      });
    }
    this.updateZones();
    this.samplePose(false);
  }

  private resetFollowTimers(): void { this.sepMs = 0; this.recMs = 0; this.recovered = false; }
  /** Adaptive following (block 7, D-031). Continuous thresholds on the simulation clock: any step that does not meet the
   *  condition sets its timer back to 0. The wait never resumes by itself and never touches a manual pause. */
  private updateFollowing(dt: number): void {
    const f = this.params.following, d = this.dist(this.robot.position, this.passenger.position), ms = dt * 1000;
    if (this.robotState === 'guide') {
      this.sepMs = d > f.lostDistance ? this.sepMs + ms : 0;
      if (this.sepMs >= f.lostSeconds * 1000 - 1e-6) {
        const sustainedMs = Math.round(this.sepMs);
        this.robot.pause(); this.setRobotState('waiting_passenger'); this.setKiosk('follow_wait');
        this.recMs = 0; this.recovered = false; this.waitStartedAt = this.tMs; this.sepMs = 0;
        this.log.push(this.tMs, 'robot', 'robot.follow_lost', { distanceM: round(d), thresholdM: f.lostDistance, sustainedMs });
      }
      return;
    }
    if (this.robotState === 'waiting_passenger') {
      if (d <= f.recoverDistance) {
        this.recMs += ms;
        if (!this.recovered && this.recMs >= f.recoverSeconds * 1000 - 1e-6) {
          this.recovered = true;
          this.log.push(this.tMs, 'robot', 'robot.follow_recovered', { distanceM: round(d), thresholdM: f.recoverDistance, sustainedMs: Math.round(this.recMs), waitedMs: Math.round(this.tMs - this.waitStartedAt) });
        }
      } else {
        // review of 4b041ce: recovery is revocable — leaving the threshold disables «Reanudar» and restarts the count
        if (this.recovered) {
          this.recovered = false;
          this.log.push(this.tMs, 'robot', 'robot.follow_recovery_revoked', { distanceM: round(d), thresholdM: f.recoverDistance, waitedMs: Math.round(this.tMs - this.waitStartedAt) });
        }
        this.recMs = 0;
      }
      return;
    }
    this.sepMs = 0; // any other state: the separation is not being counted
  }
  private blockDistance(): number { return this.params.robotNav.footprintRadius + this.params.passengerNav.footprintRadius + this.params.collisions.frontMargin; }
  /** Proximity block (block 7, D-031; review of 4b041ce): after the robot's step, a refused displacement means the
   *  passenger is in its way → `blocked`; an allowed displacement while blocked → released (hysteresis in `canMove`). */
  private updateCollisionAfterStep(): void {
    if (this.params.collisions.mode !== 'on') return;
    const d = this.dist(this.robot.position, this.passenger.position);
    if (this.robotState === 'guide' && this.robot.moveRefused) {
      this.blockedAt = this.tMs; this.setRobotState('blocked');
      this.log.push(this.tMs, 'robot', 'robot.blocked', { reason: 'passenger_in_path', distanceM: round(d), thresholdM: round(this.blockDistance()) });
    } else if (this.robotState === 'blocked' && !this.robot.moveRefused) {
      this.endBlock('passenger_clear'); this.setRobotState('guide');
    }
  }
  private endBlock(reason: 'passenger_clear' | 'manual_pause'): void {
    this.log.push(this.tMs, 'robot', 'robot.unblocked', { reason, blockedMs: Math.round(this.tMs - this.blockedAt), distanceM: round(this.dist(this.robot.position, this.passenger.position)) });
  }
  private updateZones(): void {
    const z = this.zoneOf(this.passenger.position);
    if (z !== this.zone) {
      if (this.zone) this.log.push(this.tMs, 'participant', 'participant.left_wait_zone', { counterId: this.zone });
      if (z) this.log.push(this.tMs, 'participant', 'participant.entered_wait_zone', { counterId: z });
      this.zone = z; this.zoneEnteredAt = this.tMs; this.zoneErrorLogged = false; this.unguidedLogged = false;
    }
    const a = this.attemptState;
    if (a.status !== 'open' || !z) return;
    const dwellMs = (this.destinations.find((d) => d.counterId === z)?.waitZone.dwellSeconds ?? 3) * 1000;
    if (z === a.targetCounterId) {
      if (a.guideRequestedFor === a.targetCounterId) {
        // dwell counts from the moment BOTH conditions hold (inside the zone AND last request = task counter)
        const since = Math.max(this.zoneEnteredAt, a.guideRequestedAt ?? 0);
        if (this.tMs - since >= dwellMs) this.close(a.helps > 0 ? 'success_assisted' : 'success_independent');
      } else if (!this.unguidedLogged && this.tMs - this.zoneEnteredAt >= dwellMs) {
        this.unguidedLogged = true;
        this.log.push(this.tMs, 'participant', 'participant.reached_target_unguided', { counterId: z, lastGuideRequestedFor: a.guideRequestedFor });
      }
      return;
    }
    if (a.guideRequestedFor !== null && !this.zoneErrorLogged && this.tMs - this.zoneEnteredAt >= dwellMs) {
      this.zoneErrorLogged = true;
      this.attemptState = { ...a, errors: a.errors + 1 };
      this.log.push(this.tMs, 'participant', 'participant.error', { kind: 'wrong_counter_reached', counterId: z, targetCounterId: a.targetCounterId });
    }
  }
  private close(outcome: Outcome): void {
    const a = this.attemptState, sim = Math.round(this.tMs), real = Math.round(this.log.realNow());
    this.attemptState = { ...a, status: 'closed', outcome, closedAt: sim, closedAtReal: real };
    this.log.push(sim, 'system', 'system.attempt_closed', {
      attempt: a.attempt, outcome, taskId: a.taskId, lastGuideRequestedFor: a.guideRequestedFor,
      timeOnTaskMs: sim - (a.acceptedAt ?? sim), timeOnTaskRealMs: real - (a.acceptedAtReal ?? real),
      errors: a.errors, helps: a.helps,
    }, real);
  }
  /** Passenger tab visibility (browsers throttle hidden tabs). Recorded so that durations can be interpreted. */
  noteVisibility(hidden: boolean): void { this.log.push(this.tMs, 'system', 'system.visibility_changed', { hidden }); }
  /** A single update had to catch up a real-time gap (hidden tab, slow frame). `capped` = part of the gap was not simulated. */
  noteTimeGap(realGapMs: number, simulatedMs: number, capped: boolean): void { this.log.push(this.tMs, 'system', 'system.time_gap', { realGapMs: Math.round(realGapMs), simulatedMs: Math.round(simulatedMs), capped }); } /** P-4 (§5.10): records the graphics identity of the session once. A later identity with another profile is rejected and logged (no change during a session); with `fallbackReason` the effective profile changes and the fallback is recorded with its moment */ noteGraphics(g: GraphicsIdentity, fallbackReason?: string): boolean { const prev = this.meta.graphics; if (prev && !fallbackReason && (prev.selected !== g.selected || prev.profileVersion !== g.profileVersion)) { this.log.push(this.tMs, 'system', 'system.graphics_change_rejected', { from: prev.selected, to: g.selected }); return false; } const fb = fallbackReason ? { t_elapsed: Math.round(this.tMs), from: prev?.effective ?? g.selected, to: g.effective, reason: fallbackReason } : null; this.meta.graphics = { ...g, fallbacks: [...(prev?.fallbacks ?? []), ...(fb ? [fb] : [])] }; this.meta.conditions.graphics = g.selected; if (!fb || !prev) this.log.push(this.tMs, 'system', 'system.graphics_identity', { selected: g.selected, effective: g.effective, profileVersion: g.profileVersion, manifestSha256: g.assets?.manifestSha256 ?? null }); if (fb) this.log.push(this.tMs, 'system', 'system.graphics_fallback', { from: fb.from, to: fb.to, reason: fb.reason }); return true; }

  // ---------------------------------------------------------------- views
  attempt(): AttemptState { return { ...this.attemptState }; }
  snapshot(): Snapshot {
    const task = this.scenario.tasks.find((t) => t.id === this.attemptState.taskId) ?? null;
    const target = this.destinations.find((d) => d.counterId === this.attemptState.targetCounterId);
    return {
      t: this.tMs, attempt: this.attempt(), kiosk: this.kiosk, canUseKiosk: this.canUseKiosk(),
      robot: { position: { ...this.robot.position }, heading: this.robot.heading, speed: this.robot.speed, state: this.robotState, remaining: this.robot.remainingDistance(), path: this.robotPath },
      passenger: { position: { ...this.passenger.position }, heading: this.passenger.heading, inZoneOf: this.zone },
      distances: {
        robotToPassenger: this.dist(this.robot.position, this.passenger.position),
        passengerToTargetZone: target && target.waitZone.shape.kind === 'circle' ? Math.max(0, this.dist(this.passenger.position, { x: target.waitZone.shape.cx, y: target.waitZone.shape.cy }) - target.waitZone.shape.r) : null,
      },
      arrival: this.arrivalState(),
      destinations: this.destinations.map((d) => ({ counterId: d.counterId, kind: d.kind, label: d.label, place: d.place, short: d.short, waitZone: { id: d.waitZone.id, shape: d.waitZone.shape, robotStop: d.waitZone.robotStop } })),
      task: task ? { id: task.id, instruction: task.instruction, targetCounterId: task.targetCounterId } : null,
      meta: this.meta,
      follow: { mode: this.params.following.mode, separationMs: Math.round(this.sepMs), recoveryMs: Math.round(this.recMs), recovered: this.recovered },
      collision: { mode: this.params.collisions.mode, blocked: this.robotState === 'blocked' },
      input: { singleKeyShortcuts: this.shortcuts },
      control: { mode: this.params.control ? 'wizard' : 'scripted', channel: this.params.control ? this.params.control.channel : 'screen' },
      wizard: this.script ? {
        scriptId: this.script.id, turn: this.wiz.turn, turnOpen: this.wiz.open, transcript: this.wiz.transcript, category: this.wiz.category,
        // once answered, the response the script prescribed AT THE DECISION (the ladder has moved on since)
        expectedResponseId: this.wiz.responded ? this.wiz.expectedAtDecision : this.wiz.category ? expectedResponse(this.script, this.wiz.category, this.wiz.ambiguous) : null,
        responded: this.wiz.responded, ambiguousSoFar: this.wiz.ambiguous, reply: this.wiz.reply, debrief: this.wiz.debrief,
        awaitingPresentation: this.wiz.awaiting ? { attempt: this.attemptState.attempt, turn: this.wiz.awaiting.turn, responseId: this.wiz.awaiting.responseId, screen: this.wiz.awaiting.screen } : null,
      } : null,
    };
  }
  exportSession(): ExportedSession {
    return {
      schema: SESSION_SCHEMA, meta: this.meta, params: this.params, robotHome: this.robotHome(),
      attempts: [...this.closedAttempts, this.attemptState], events: [...this.log.all()], poses: [...this.poses],
      exportedAt: { t_elapsed: Math.round(this.tMs), t_real: Math.round(this.log.realNow()), t_wall: this.wallNow() },
    };
  }

  private arrivalState(): ArrivalState {
    const a = this.attemptState, z = this.zone;
    const requested = this.destinations.find((d) => d.counterId === a.guideRequestedFor);
    const zoneDest = this.destinations.find((d) => d.counterId === (z ?? a.targetCounterId));
    const dwellRequiredMs = (zoneDest?.waitZone.dwellSeconds ?? 3) * 1000;
    const countsForSuccess = z !== null && z === a.targetCounterId && a.guideRequestedFor === a.targetCounterId;
    const since = countsForSuccess ? Math.max(this.zoneEnteredAt, a.guideRequestedAt ?? 0) : this.zoneEnteredAt;
    let distanceToRequestedZone: number | null = null;
    if (requested && requested.waitZone.shape.kind === 'circle') {
      const c = requested.waitZone.shape;
      distanceToRequestedZone = Math.max(0, this.dist(this.passenger.position, { x: c.cx, y: c.cy }) - c.r);
    }
    return {
      robotArrived: this.robotState === 'arrived', requestedCounterId: a.guideRequestedFor, targetCounterId: a.targetCounterId,
      zoneCounterId: z, distanceToRequestedZone, countsForSuccess,
      dwellElapsedMs: z ? Math.max(0, Math.min(this.tMs - since, dwellRequiredMs)) : 0, dwellRequiredMs,
    };
  }

  // ---------------------------------------------------------------- helpers
  private interactive(): boolean { return this.attemptState.status === 'open' && this.canUseKiosk(); }
  private freshAttempt(n: number): AttemptState {
    return { attempt: n, status: 'not_started', taskId: null, targetCounterId: null, acceptedAt: null, closedAt: null, acceptedAtReal: null, closedAtReal: null, outcome: null, selectedCounterId: null, guideRequestedFor: null, guideRequestedAt: null, helps: 0, errors: 0 };
  }
  private setKiosk(k: KioskScreen): void {
    this.wiz.reply = null; // any change of screen ends a presented reply
    if (k === this.kiosk) return;
    if (this.wiz.awaiting && this.wiz.awaiting.screen === this.kiosk) { this.log.push(this.tMs, 'robot', 'robot.presentation_unconfirmed', { turn: this.wiz.awaiting.turn, responseId: this.wiz.awaiting.responseId, reason: 'screen_changed' }); this.wiz.awaiting = null; }
    this.kiosk = k; this.log.push(this.tMs, 'robot', 'robot.screen_changed', { screen: k });
  }
  private setRobotState(s: RobotState): void { if (s !== this.robotState) { const from = this.robotState; this.robotState = s; this.log.push(this.tMs, 'robot', 'robot.state_changed', { from, to: s }); } }
  /** Destination whose wait zone contains p. Several destinations may share one physical zone (two flights of the same
   *  block): the task target is preferred, then the last requested destination, then the first match. */
  private zoneOf(p: Vec2): string | null {
    const inside = this.destinations.filter((d) => pointInShape(p, d.waitZone.shape));
    if (inside.length === 0) return null;
    const a = this.attemptState;
    return (inside.find((d) => d.counterId === a.targetCounterId) ?? inside.find((d) => d.counterId === a.guideRequestedFor) ?? inside[0]!).counterId;
  }
  private dist(a: Vec2, b: Vec2): number { return Math.hypot(a.x - b.x, a.y - b.y); }
  private samplePose(force: boolean): void {
    if (!force && this.tMs < this.nextPoseAt) return;
    this.poses.push({ t: Math.round(this.tMs), attempt: this.attemptState.attempt, robot: { x: round(this.robot.position.x), y: round(this.robot.position.y), h: round(this.robot.heading) }, passenger: { x: round(this.passenger.position.x), y: round(this.passenger.position.y), h: round(this.passenger.heading) } });
    this.nextPoseAt = this.tMs + this.params.poseIntervalMs;
  }
}
const round = (v: number): number => Math.round(v * 1000) / 1000;

/** Identity of the effective configuration of a mission (block 6): what the simulation actually used. */
export function configIdentity(plan: FloorPlan, scenario: Scenario, params: MissionParams, checkin?: ResolvedCheckin | null, wizardScript?: WizardScript | null): ConfigIdentity {
  const scenarioHash = hashOf(scenario), paramsHash = hashOf(params), checkinHash = checkin ? hashOf(checkin.config) : null;
  const wizardScriptHash = params.control && wizardScript ? hashOf(wizardScript) : null;
  // scripted sessions keep exactly the effective hash of block 8; C09 sessions add the script
  const parts = wizardScriptHash ? { scenarioHash, floorplanHash: plan.floorplanHash, checkinHash, paramsHash, wizardScriptHash } : { scenarioHash, floorplanHash: plan.floorplanHash, checkinHash, paramsHash };
  return {
    scenarioId: scenario.id, scenarioHash, floorplanId: plan.id, floorplanHash: plan.floorplanHash,
    checkinId: checkin ? checkin.config.id : null, checkinHash, paramsHash,
    wizardScriptId: wizardScriptHash ? wizardScript!.id : null, wizardScriptHash, effectiveHash: hashOf(parts),
  };
}

/** Operator state of one attempt (C09). */
function freshWizard() {
  return {
    turn: 0, open: false, startedAt: 0, startedAtReal: 0, endedAt: null as number | null, endedAtReal: null as number | null,
    transcript: null as string | null, category: null as RequestCategory | null, responded: false, expectedAtDecision: null as string | null, revisions: 0,
    ambiguous: 0, reply: null as WizardSnapshot['reply'], debrief: false,
    /** destination routed by the operator and still the current selection; `deviation` = routed against the script */
    selection: null as { destination: string; turn: number; deviation: boolean } | null,
    /** response applied to the kiosk and not yet confirmed as painted by the passenger view */
    awaiting: null as { turn: number; responseId: string; screen: KioskScreen; decidedAt: number; decidedAtReal: number; turnEndedAt: number; turnEndedAtReal: number } | null,
    confirmed: new Set<string>(),
  };
}
/** Why a configuration cannot run in C09 mode (null = valid): A/B mission, task T-A, fixed guiding, no collisions (Work). */
export function wizardConfigProblem(scenario: Scenario, params: MissionParams, script?: WizardScript): string | null {
  if (!params.control) return null;
  if (!script) return 'missing script';
  if (params.control.scriptId !== script.id) return `script ${params.control.scriptId} not loaded`;
  if (params.control.channel !== script.channel) return 'channel does not match the script';
  if (scenario.id !== script.scenarioId) return `scenario ${scenario.id} is not ${script.scenarioId}`;
  if (params.following.mode !== 'fixed') return 'requires fixed guiding';
  if (params.collisions.mode !== 'off') return 'requires collisions off';
  return null;
}

