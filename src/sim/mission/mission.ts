// MissionSim: one guided-escort attempt in the T4-P2 didactic section. Pure TypeScript, deterministic, fixed time step.
// Success rule (D-016, revised in D-019): the attempt closes with success only when
//   (1) the LAST destination requested to the robot is the task's counter, and
//   (2) the PASSENGER stays `dwellSeconds` inside that counter's wait zone, counted from the moment both hold.
// The robot arriving on its own never closes the attempt. Reaching the task's counter while the last guidance request
// pointed elsewhere (or without any request) is recorded but is NOT a guided success; the passenger can rectify by
// asking the robot for the right counter.
import type { FloorPlan } from '../world/floorplan.ts';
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

export const APP_VERSION = '0.2.3-rehearsal.1'; // human label only; the code is identified by meta.build (block 6)
export const SESSION_SCHEMA = 'airport-hri-lab/session@0.2' as const;
export type SessionType = 'demo' | 'pilot' | 'study';
export type AttemptStatus = 'not_started' | 'open' | 'closed';
export type Outcome = 'success_independent' | 'success_assisted' | 'abandoned';
export type KioskScreen = 'welcome' | 'choose' | 'confirm' | 'guiding' | 'paused' | 'arrived';
export type RobotState = 'idle' | 'interact' | 'guide' | 'paused' | 'arrived';

export interface MissionParams {
  robotNav: NavParams; passengerNav: NavParams; robotMotion: RobotMotionParams; passenger: PassengerParams;
  /** metres; the passenger can use the robot screen only within this distance. SIMULATION ASSUMPTION (D-018) */ kioskRange: number;
  /** ms between pose samples (R14). SIMULATION ASSUMPTION (D-016) */ poseIntervalMs: number;
}
export const DEFAULT_MISSION_PARAMS: MissionParams = {
  robotNav: DEFAULT_NAV_PARAMS, passengerNav: { footprintRadius: 0.25, clearance: 0 },
  robotMotion: DEFAULT_ROBOT_MOTION, passenger: DEFAULT_PASSENGER, kioskRange: 4, poseIntervalMs: 200,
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
}
export interface ConfigIdentity {
  scenarioId: string; scenarioHash: string;
  floorplanId: string; floorplanHash: string;
  /** null when the scenario uses no check-in configuration (A/B mission) */
  checkinId: string | null; checkinHash: string | null;
  paramsHash: string;
  /** hash of { scenarioHash, floorplanHash, checkinHash, paramsHash } */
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
}

export class MissionSim {
  readonly log: EventLog; readonly robotGrid: Grid; readonly passengerGrid: Grid;
  readonly robot: RobotController; readonly passenger: PassengerController;
  readonly destinations: Destination[]; readonly meta: SessionMeta;
  private tMs = 0; private nextPoseAt = 0; private poses: Pose[] = [];
  private robotState: RobotState = 'idle'; private kiosk: KioskScreen = 'welcome';
  private robotPath: Vec2[] = []; private zone: string | null = null; private zoneEnteredAt = 0; private zoneErrorLogged = false; private unguidedLogged = false;
  private attemptState: AttemptState; private closedAttempts: AttemptState[] = [];

  readonly plan: FloorPlan; readonly scenario: Scenario; readonly params: MissionParams; readonly checkin: ResolvedCheckin | null;
  constructor(plan: FloorPlan, scenario: Scenario, meta: Partial<SessionMeta> = {}, params: MissionParams = DEFAULT_MISSION_PARAMS, clocks: { wall?: () => string; real?: () => number } = {}, checkin?: ResolvedCheckin) {
    this.plan = plan; this.scenario = scenario; this.params = params;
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
    this.meta = {
      sessionId: 'S-LOCAL', appVersion: APP_VERSION, scenarioId: scenario.id, floorplanId: plan.id, floorplanHash: plan.floorplanHash,
      sessionType: 'demo', participantCode: 'P-DEMO', condition: 'screen-only', seed: 0, simSpeed: 1, createdAt: clocks.wall ? clocks.wall() : new Date().toISOString(),
      timeModel: TIME_MODEL, build: BUILD, config: configIdentity(plan, scenario, params, ck), ...meta,
    };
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
    if (!this.interactive() || !['welcome', 'arrived', 'confirm', 'paused'].includes(this.kiosk)) return false;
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
      this.log.push(this.tMs, 'participant', 'participant.error', { kind: 'wrong_destination_requested', counterId, targetCounterId: this.attemptState.targetCounterId });
    }
    if (!path) { this.log.push(this.tMs, 'robot', 'robot.no_route', { counterId }); return false; }
    this.attemptState = { ...this.attemptState, guideRequestedFor: counterId, guideRequestedAt: this.tMs };
    this.unguidedLogged = false;
    this.robotPath = path.points;
    this.robot.setPath(path.points);
    this.setRobotState('guide');
    this.setKiosk('guiding');
    this.log.push(this.tMs, 'robot', 'robot.guide_started', { counterId, pathLength: round(path.length), waypoints: path.points.length });
    return true;
  }
  stopRobot(): boolean {
    if (!this.interactive() || this.robotState !== 'guide') return false;
    this.robot.pause(); this.setRobotState('paused'); this.setKiosk('paused');
    this.log.push(this.tMs, 'participant', 'participant.robot_stop_requested', {});
    return true;
  }
  resumeRobot(): boolean {
    if (!this.interactive() || this.robotState !== 'paused') return false;
    this.robot.resume(); this.setRobotState('guide'); this.setKiosk('guiding');
    this.log.push(this.tMs, 'participant', 'participant.robot_resume_requested', {});
    return true;
  }
  setPassengerInput(input: PassengerInput): void { this.passenger.input = { ...input }; }
  /** Participant switched camera. Observing the robot never moves the passenger (input is ignored meanwhile). */
  logCamera(view: 'firstPerson' | 'observeRobot'): void { this.log.push(this.tMs, 'participant', 'participant.camera_changed', { view }); }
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
    this.robot.position = { ...home.position }; this.robot.heading = home.heading; this.robot.setPath([]); this.robot.state = 'idle'; this.robot.faceTarget = null;
    this.passenger.position = { ...this.plan.start.position }; this.passenger.heading = -Math.PI / 2; this.passenger.input = { forward: 0, strafe: 0, turn: 0 };
    this.robotPath = []; this.zone = null; this.zoneErrorLogged = false; this.unguidedLogged = false;
    this.robotState = 'idle'; this.kiosk = 'welcome';
    this.attemptState = this.freshAttempt(this.attemptState.attempt + 1);
    this.log.push(this.tMs, 'moderator', 'moderator.attempt_reset', { attempt: this.attemptState.attempt });
  }

  // ---------------------------------------------------------------- simulation step
  step(dt: number): void {
    this.tMs += dt * 1000;
    this.passenger.step(dt);
    if (this.robot.step(dt)) {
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
  noteTimeGap(realGapMs: number, simulatedMs: number, capped: boolean): void { this.log.push(this.tMs, 'system', 'system.time_gap', { realGapMs: Math.round(realGapMs), simulatedMs: Math.round(simulatedMs), capped }); }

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
    };
  }
  exportSession(): ExportedSession {
    return {
      schema: SESSION_SCHEMA, meta: this.meta, params: this.params, robotHome: this.robotHome(),
      attempts: [...this.closedAttempts, this.attemptState], events: [...this.log.all()], poses: [...this.poses],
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
  private setKiosk(k: KioskScreen): void { if (k !== this.kiosk) { this.kiosk = k; this.log.push(this.tMs, 'robot', 'robot.screen_changed', { screen: k }); } }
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
export function configIdentity(plan: FloorPlan, scenario: Scenario, params: MissionParams, checkin?: ResolvedCheckin | null): ConfigIdentity {
  const scenarioHash = hashOf(scenario), paramsHash = hashOf(params), checkinHash = checkin ? hashOf(checkin.config) : null;
  return {
    scenarioId: scenario.id, scenarioHash, floorplanId: plan.id, floorplanHash: plan.floorplanHash,
    checkinId: checkin ? checkin.config.id : null, checkinHash, paramsHash,
    effectiveHash: hashOf({ scenarioHash, floorplanHash: plan.floorplanHash, checkinHash, paramsHash }),
  };
}
