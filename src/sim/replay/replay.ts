// Session replay (block 10, F3-4 / F3-5, C10, R8): rebuilds, for ANY instant of the simulation clock, the state a session
// file records — attempt, robot state, screen of the passenger panel and what it says, poses — from the exported events
// and the 5 Hz pose samples. Pure TypeScript, deterministic, no simulation re-run: what the file does not carry is not
// invented. Each datum of a frame declares its FIDELITY:
//   exact        — read from an event or a pose sample at or before the instant (true until the next event / sample);
//   interpolated — position/heading between two pose samples of the same attempt (linear; the real path between
//                  samples is not recorded);
//   held         — last pose sample held (after the last sample of an attempt);
//   estimated    — derived with an assumption (the remaining distance = straight line to the robot stop);
//   missing      — not recorded in the file (the planned route, the dwell timers, the participant's camera).
import type { ExportedSession, Snapshot, AttemptState, KioskScreen, RobotState, WizardSnapshot, Outcome } from '../mission/mission.ts';
import { DEFAULT_MISSION_PARAMS } from '../mission/mission.ts';
import type { SimEvent } from '../events/eventLog.ts';
import type { FloorPlan } from '../world/floorplan.ts';
import { type Scenario, type Destination, resolveDestinations } from '../world/scenario.ts';
import type { ResolvedCheckin } from '../world/checkin.ts';
import { pointInShape } from '../world/geometry.ts';

export type Fidelity = 'exact' | 'interpolated' | 'held' | 'estimated' | 'missing';
export interface ReplayFrame {
  t: number;
  snapshot: Snapshot;
  fidelity: { pose: Fidelity; attempt: Fidelity; robotState: Fidelity; screen: Fidelity; remaining: Fidelity; route: Fidelity; arrival: Fidelity };
  /** events up to and including t (the last one is what the panel reflects) */
  eventIndex: number;
}
export interface ReplayMark { t: number; label: string; seq: number; type: string }

const WRAP = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const lerpAngle = (a: number, b: number, k: number) => a + WRAP(b - a) * k;
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

/** Event types worth jumping to in the timeline (with a Spanish label). */
const MARKS: Record<string, string> = {
  'participant.task_accepted': 'Empezar', 'participant.kiosk_destinations_opened': 'Pedir ayuda', 'participant.destination_selected': 'Destino elegido',
  'participant.guide_requested': 'Guíame', 'participant.robot_stop_requested': 'Detener', 'participant.robot_resume_requested': 'Reanudar',
  'robot.arrived': 'Robot en destino', 'robot.follow_lost': 'Robot espera', 'robot.follow_recovered': 'Distancia recuperada', 'robot.follow_recovery_revoked': 'Recuperación retirada',
  'robot.blocked': 'Bloqueo', 'robot.unblocked': 'Fin del bloqueo', 'participant.error': 'Error del participante', 'participant.entered_wait_zone': 'Entra en zona',
  'participant.left_wait_zone': 'Sale de zona', 'system.attempt_closed': 'Cierre del intento', 'moderator.attempt_reset': 'Reinicio', 'moderator.help_given': 'Ayuda',
  'operator.turn_started': 'Turno (inicio)', 'operator.turn_ended': 'Turno (fin)', 'operator.response_selected': 'Respuesta del operador', 'robot.response_presented': 'Respuesta en pantalla',
  'operator.debrief_shown': 'Explicación final',
};

export class SessionReplay {
  readonly events: readonly SimEvent[];
  readonly duration: number;
  readonly marks: ReplayMark[];
  readonly destinations: Destination[];
  private readonly poses: ExportedSession['poses'];
  private readonly kioskRange: number;
  readonly session: ExportedSession; readonly plan: FloorPlan; readonly scenario: Scenario;
  constructor(session: ExportedSession, plan: FloorPlan, scenario: Scenario, checkin?: ResolvedCheckin) {
    this.session = session; this.plan = plan; this.scenario = scenario;
    this.events = [...session.events].sort((a, b) => a.seq - b.seq);
    this.poses = [...session.poses].sort((a, b) => a.t - b.t);
    const lastEvent = this.events.at(-1)?.t_elapsed ?? 0, lastPose = this.poses.at(-1)?.t ?? 0;
    this.duration = Math.max(lastEvent, lastPose, (session as Partial<ExportedSession>).exportedAt?.t_elapsed ?? 0);
    this.destinations = resolveDestinations(plan, scenario, scenario.checkinId ? checkin : undefined);
    this.kioskRange = (session.params as Partial<typeof DEFAULT_MISSION_PARAMS> | undefined)?.kioskRange ?? DEFAULT_MISSION_PARAMS.kioskRange;
    this.marks = this.events.filter((e) => MARKS[e.type]).map((e) => ({ t: e.t_elapsed, label: MARKS[e.type]!, seq: e.seq, type: e.type }));
  }

  /** State at simulation instant t (ms). Events with t_elapsed ≤ t have happened. */
  at(tIn: number): ReplayFrame {
    const t = Math.max(0, Math.min(this.duration, tIn));
    // ---- attempt, robot state, screen, wizard: folded from the events
    let attempt = fresh(1), robotState: RobotState = 'idle', kiosk: KioskScreen = 'welcome', recovered = false;
    let wizard: WizardSnapshot | null = this.wizardMode() ? freshWizard() : null;
    let replyScreen: KioskScreen | null = null; // screen the current reply belongs to (the sim clears a reply on any change of screen)
    let eventIndex = -1, resetAt: number | null = null;
    for (let i = 0; i < this.events.length; i++) {
      const e = this.events[i]!; if (e.t_elapsed > t) break;
      eventIndex = i; const d = e.data;
      switch (e.type) {
        case 'participant.task_accepted': attempt = { ...attempt, status: 'open', taskId: d['taskId'] as string, targetCounterId: d['targetCounterId'] as string, acceptedAt: e.t_elapsed, acceptedAtReal: e.t_real }; break;
        case 'participant.destination_selected': attempt = { ...attempt, selectedCounterId: d['counterId'] as string }; break;
        case 'participant.guide_requested': attempt = { ...attempt, guideRequestedFor: d['counterId'] as string, guideRequestedAt: e.t_elapsed }; break;
        case 'participant.error': attempt = { ...attempt, errors: attempt.errors + 1 }; break;
        case 'moderator.help_given': attempt = { ...attempt, helps: attempt.helps + 1 }; break;
        case 'system.attempt_closed': attempt = { ...attempt, status: 'closed', outcome: d['outcome'] as Outcome, closedAt: e.t_elapsed, closedAtReal: e.t_real }; break;
        case 'moderator.attempt_reset': attempt = fresh(d['attempt'] as number); robotState = 'idle'; kiosk = 'welcome'; recovered = false; replyScreen = null; resetAt = e.t_elapsed; if (wizard) wizard = freshWizard(); break;
        case 'robot.screen_changed': { const next = d['screen'] as KioskScreen; if (wizard && next !== replyScreen) { wizard = { ...wizard, reply: null }; replyScreen = null; } kiosk = next; break; }
        case 'robot.state_changed': robotState = d['to'] as RobotState; if (robotState !== 'waiting_passenger') recovered = false; break;
        case 'robot.follow_recovered': recovered = true; break;
        case 'robot.follow_recovery_revoked': case 'robot.follow_resumed': recovered = false; break;
        case 'operator.turn_started': if (wizard) wizard = { ...wizard, turn: d['turn'] as number, turnOpen: true, transcript: null, category: null, responded: false }; break;
        case 'operator.turn_ended': if (wizard) wizard = { ...wizard, turnOpen: false }; break;
        case 'operator.request_transcribed': if (wizard) wizard = { ...wizard, transcript: d['text'] as string }; break;
        case 'operator.request_classified': if (wizard) wizard = { ...wizard, category: d['category'] as WizardSnapshot['category'], expectedResponseId: d['expectedResponseId'] as string }; break;
        case 'operator.response_selected': if (wizard) {
          const kind = d['kind'] as string;
          if (kind === 'route') attempt = { ...attempt, selectedCounterId: d['destination'] as string };
          replyScreen = kind === 'route' ? null : (d['screen'] as KioskScreen);
          wizard = { ...wizard, responded: true, reply: kind === 'route' ? null : { responseId: d['responseId'] as string, text: (d['text'] as string) ?? '', screen: d['screen'] === 'choose' ? 'choose' : null }, awaitingPresentation: { attempt: e.attempt, turn: d['turn'] as number, responseId: d['responseId'] as string, screen: d['screen'] as KioskScreen } };
        } break;
        case 'robot.response_presented': if (wizard) wizard = { ...wizard, awaitingPresentation: null }; break;
        case 'operator.debrief_shown': if (wizard) wizard = { ...wizard, debrief: true }; break;
      }
    }
    // ---- poses: exact at a sample, interpolated between two samples of the same attempt, held after the last one
    const { robot, passenger, fidelity: poseFidelity } = this.poseAt(t, attempt.attempt, resetAt);
    const zone = this.destinations.find((dd) => pointInShape(passenger, dd.waitZone.shape));
    const zoneId = zone ? (zone.counterId === attempt.targetCounterId ? zone.counterId : (this.destinations.find((dd) => dd.counterId === attempt.guideRequestedFor && pointInShape(passenger, dd.waitZone.shape))?.counterId ?? zone.counterId)) : null;
    const target = this.destinations.find((dd) => dd.counterId === attempt.targetCounterId), requested = this.destinations.find((dd) => dd.counterId === attempt.guideRequestedFor);
    // remaining distance: NOT recorded; estimated as the straight line to the stop of the requested destination
    const remaining = requested && (robotState === 'guide' || robotState === 'paused' || robotState === 'waiting_passenger' || robotState === 'blocked') ? dist(robot, requested.waitZone.robotStop) : 0;
    const task = this.scenario.tasks.find((x) => x.id === attempt.taskId) ?? null;
    const conditions = (this.session.meta as Partial<Snapshot['meta']>).conditions;
    const snapshot: Snapshot = {
      t, attempt, kiosk, canUseKiosk: dist(robot, passenger) <= this.kioskRange,
      robot: { position: { x: robot.x, y: robot.y }, heading: robot.h, speed: 0, state: robotState, remaining, path: [] },
      passenger: { position: { x: passenger.x, y: passenger.y }, heading: passenger.h, inZoneOf: zoneId },
      distances: { robotToPassenger: dist(robot, passenger), passengerToTargetZone: target && target.waitZone.shape.kind === 'circle' ? Math.max(0, dist(passenger, { x: target.waitZone.shape.cx, y: target.waitZone.shape.cy }) - target.waitZone.shape.r) : null },
      arrival: { robotArrived: robotState === 'arrived', requestedCounterId: attempt.guideRequestedFor, targetCounterId: attempt.targetCounterId, zoneCounterId: zoneId, distanceToRequestedZone: null, countsForSuccess: zoneId !== null && zoneId === attempt.targetCounterId && attempt.guideRequestedFor === attempt.targetCounterId, dwellElapsedMs: 0, dwellRequiredMs: 3000 },
      destinations: this.destinations.map((dd) => ({ counterId: dd.counterId, kind: dd.kind, label: dd.label, place: dd.place, short: dd.short, waitZone: { id: dd.waitZone.id, shape: dd.waitZone.shape, robotStop: dd.waitZone.robotStop } })),
      task: task ? { id: task.id, instruction: task.instruction, targetCounterId: task.targetCounterId } : null,
      meta: this.session.meta,
      follow: { mode: conditions?.following ?? 'fixed', separationMs: 0, recoveryMs: 0, recovered },
      collision: { mode: conditions?.collisions ?? 'off', blocked: robotState === 'blocked' },
      input: { singleKeyShortcuts: (this.session.meta as Partial<Snapshot['meta']>).input?.singleKeyShortcuts ?? 'on' },
      control: { mode: conditions?.control ?? 'scripted', channel: conditions?.channel ?? 'screen' },
      wizard,
    };
    return {
      t, snapshot, eventIndex,
      fidelity: { pose: poseFidelity, attempt: 'exact', robotState: 'exact', screen: 'exact', remaining: requested ? 'estimated' : 'exact', route: 'missing', arrival: 'missing' },
    };
  }

  private wizardMode(): boolean { return (this.session.meta as Partial<Snapshot['meta']>).conditions?.control === 'wizard'; }

  private poseAt(t: number, attempt: number, resetAt: number | null): { robot: { x: number; y: number; h: number }; passenger: { x: number; y: number; h: number }; fidelity: Fidelity } {
    const P = this.poses;
    // a reset puts robot and passenger back home (session.robotHome, plan.start, heading south as the simulation does);
    // until the first pose sample after it, that is the exact pose (the file samples poses every 200 ms, not at the reset)
    if (resetAt !== null && resetAt <= t && !P.some((p) => p.t >= resetAt && p.t <= t && (p as { attempt?: number }).attempt === attempt)) {
      const home = this.session.robotHome;
      return { robot: { x: home.position.x, y: home.position.y, h: home.heading }, passenger: { x: this.plan.start.position.x, y: this.plan.start.position.y, h: -Math.PI / 2 }, fidelity: 'exact' };
    }
    if (P.length === 0) return { robot: { x: 0, y: 0, h: 0 }, passenger: { x: 0, y: 0, h: 0 }, fidelity: 'missing' };
    // last sample at or before t, first sample after t
    let lo = -1; for (let i = 0; i < P.length; i++) { if (P[i]!.t <= t) lo = i; else break; }
    if (lo < 0) return { robot: P[0]!.robot, passenger: P[0]!.passenger, fidelity: 'held' };
    const a = P[lo]!, b = P[lo + 1];
    if (a.t === t || !b) return { robot: a.robot, passenger: a.passenger, fidelity: a.t === t ? 'exact' : 'held' };
    const sameAttempt = ((a as { attempt?: number }).attempt ?? attempt) === ((b as { attempt?: number }).attempt ?? attempt);
    if (!sameAttempt) return { robot: a.robot, passenger: a.passenger, fidelity: 'held' }; // a reset in between: no interpolation across it
    const k = (t - a.t) / (b.t - a.t);
    const mix = (p: typeof a.robot, q: typeof b.robot) => ({ x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k, h: lerpAngle(p.h, q.h, k) });
    return { robot: mix(a.robot, b.robot), passenger: mix(a.passenger, b.passenger), fidelity: 'interpolated' };
  }
}

const fresh = (n: number): AttemptState => ({ attempt: n, status: 'not_started', taskId: null, targetCounterId: null, acceptedAt: null, closedAt: null, acceptedAtReal: null, closedAtReal: null, outcome: null, selectedCounterId: null, guideRequestedFor: null, guideRequestedAt: null, helps: 0, errors: 0 });
const freshWizard = (): WizardSnapshot => ({ scriptId: '', turn: 0, turnOpen: false, transcript: null, category: null, expectedResponseId: null, responded: false, ambiguousSoFar: 0, reply: null, debrief: false, awaitingPresentation: null });
