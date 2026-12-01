// Metrics derived ONLY from an exported session (R4): the same function must give the same numbers as the live sim.
// Both clocks are reported: simulation time (t_elapsed) and real time (t_real). See TIME_MODEL in mission.ts.
import type { ExportedSession, Outcome } from './mission.ts';
export interface AttemptSummary {
  attempt: number; taskId: string | null; outcome: Outcome | 'open';
  timeOnTaskMs: number | null; timeOnTaskRealMs: number | null;
  errors: number; helps: number; robotArrivedBeforeClose: boolean; reachedTargetUnguided: number; lastGuideRequestedFor: string | null;
}
export function summarize(session: ExportedSession): AttemptSummary[] {
  const out: AttemptSummary[] = [];
  let cur: AttemptSummary | null = null; let acceptedAt = 0, acceptedAtReal = 0;
  for (const e of session.events) {
    if (e.type === 'participant.task_accepted') {
      cur = { attempt: e.data['attempt'] as number, taskId: e.data['taskId'] as string, outcome: 'open', timeOnTaskMs: null, timeOnTaskRealMs: null, errors: 0, helps: 0, robotArrivedBeforeClose: false, reachedTargetUnguided: 0, lastGuideRequestedFor: null };
      acceptedAt = e.t_elapsed; acceptedAtReal = e.t_real; out.push(cur);
    }
    if (!cur || cur.outcome !== 'open' || e.attempt !== cur.attempt) continue;
    if (e.type === 'participant.error') cur.errors++;
    if (e.type === 'moderator.help_given') cur.helps++;
    if (e.type === 'robot.guide_started') cur.lastGuideRequestedFor = e.data['counterId'] as string;
    if (e.type === 'robot.arrived') cur.robotArrivedBeforeClose = true;
    if (e.type === 'participant.reached_target_unguided') cur.reachedTargetUnguided++;
    if (e.type === 'system.attempt_closed') { cur.outcome = e.data['outcome'] as Outcome; cur.timeOnTaskMs = e.t_elapsed - acceptedAt; cur.timeOnTaskRealMs = e.t_real - acceptedAtReal; }
  }
  return out;
}
