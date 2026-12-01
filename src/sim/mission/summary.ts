// Metrics derived ONLY from an exported session (R4): the same function must give the same numbers as the live sim.
import type { ExportedSession, Outcome } from './mission.ts';
export interface AttemptSummary { attempt: number; taskId: string | null; outcome: Outcome | 'open'; timeOnTaskMs: number | null; errors: number; helps: number; robotArrivedBeforeClose: boolean }
export function summarize(session: ExportedSession): AttemptSummary[] {
  const out: AttemptSummary[] = [];
  let cur: AttemptSummary | null = null; let acceptedAt = 0;
  for (const e of session.events) {
    if (e.type === 'participant.task_accepted') { cur = { attempt: e.data['attempt'] as number, taskId: e.data['taskId'] as string, outcome: 'open', timeOnTaskMs: null, errors: 0, helps: 0, robotArrivedBeforeClose: false }; acceptedAt = e.t_elapsed; out.push(cur); }
    if (!cur || cur.outcome !== 'open') continue;
    if (e.type === 'participant.error') cur.errors++;
    if (e.type === 'moderator.help_given') cur.helps++;
    if (e.type === 'robot.arrived') cur.robotArrivedBeforeClose = true;
    if (e.type === 'system.attempt_closed') { cur.outcome = e.data['outcome'] as Outcome; cur.timeOnTaskMs = e.t_elapsed - acceptedAt; }
  }
  return out;
}
