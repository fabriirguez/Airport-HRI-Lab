// Metrics derived ONLY from an exported session (R4): the same function must give the same numbers as the live sim.
// Both clocks are reported: simulation time (t_elapsed) and real time (t_real). See TIME_MODEL in mission.ts.
import type { ExportedSession, Outcome } from './mission.ts';
export interface AttemptSummary {
  attempt: number; taskId: string | null; outcome: Outcome | 'open';
  timeOnTaskMs: number | null; timeOnTaskRealMs: number | null;
  errors: number; helps: number; robotArrivedBeforeClose: boolean; reachedTargetUnguided: number; lastGuideRequestedFor: string | null;
  /** block 7: waits for the passenger (adaptive following) and proximity blocks, with their total simulation time. Waiting
   *  time is NOT subtracted from the time on task. A wait or block still open at the end is measured up to the export cut
   *  (`exportedAt`); in a file without a cut its duration is unknown (null). */
  followWaits: number; followWaitMs: number | null; blocks: number; blockedMs: number | null;
}
export function summarize(session: ExportedSession): AttemptSummary[] {
  const out: AttemptSummary[] = [];
  let cur: AttemptSummary | null = null; let acceptedAt = 0, acceptedAtReal = 0;
  let waitFrom: number | null = null, blockFrom: number | null = null;
  for (const e of session.events) {
    if (e.type === 'participant.task_accepted') {
      cur = { attempt: e.data['attempt'] as number, taskId: e.data['taskId'] as string, outcome: 'open', timeOnTaskMs: null, timeOnTaskRealMs: null, errors: 0, helps: 0, robotArrivedBeforeClose: false, reachedTargetUnguided: 0, lastGuideRequestedFor: null, followWaits: 0, followWaitMs: 0, blocks: 0, blockedMs: 0 };
      acceptedAt = e.t_elapsed; acceptedAtReal = e.t_real; out.push(cur); waitFrom = null; blockFrom = null;
    }
    if (!cur || cur.outcome !== 'open' || e.attempt !== cur.attempt) continue;
    if (e.type === 'robot.state_changed') {
      const from = e.data['from'], to = e.data['to'];
      if (from === 'waiting_passenger' && waitFrom !== null) { cur.followWaitMs = (cur.followWaitMs ?? 0) + e.t_elapsed - waitFrom; waitFrom = null; }
      if (from === 'blocked' && blockFrom !== null) { cur.blockedMs = (cur.blockedMs ?? 0) + e.t_elapsed - blockFrom; blockFrom = null; }
      if (to === 'waiting_passenger') { cur.followWaits++; waitFrom = e.t_elapsed; }
      if (to === 'blocked') { cur.blocks++; blockFrom = e.t_elapsed; }
    }
    if (e.type === 'participant.error') cur.errors++;
    if (e.type === 'moderator.help_given') cur.helps++;
    if (e.type === 'robot.guide_started') cur.lastGuideRequestedFor = e.data['counterId'] as string;
    if (e.type === 'robot.arrived') cur.robotArrivedBeforeClose = true;
    if (e.type === 'participant.reached_target_unguided') cur.reachedTargetUnguided++;
    if (e.type === 'system.attempt_closed') {
      cur.outcome = e.data['outcome'] as Outcome; cur.timeOnTaskMs = e.t_elapsed - acceptedAt; cur.timeOnTaskRealMs = e.t_real - acceptedAtReal;
      if (waitFrom !== null) cur.followWaitMs = (cur.followWaitMs ?? 0) + e.t_elapsed - waitFrom; // a wait still open at the close ends with it
      if (blockFrom !== null) cur.blockedMs = (cur.blockedMs ?? 0) + e.t_elapsed - blockFrom;
      waitFrom = null; blockFrom = null;
    }
  }
  // intervals still open when the events end: up to the export cut if the file has one, otherwise unknown
  if (cur && cur.outcome === 'open') {
    const cut = (session as Partial<ExportedSession>).exportedAt?.t_elapsed;
    if (waitFrom !== null) cur.followWaitMs = cut === undefined ? null : (cur.followWaitMs ?? 0) + Math.max(0, cut - waitFrom);
    if (blockFrom !== null) cur.blockedMs = cut === undefined ? null : (cur.blockedMs ?? 0) + Math.max(0, cut - blockFrom);
  }
  return out;
}
