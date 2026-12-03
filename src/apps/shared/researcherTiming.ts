// Read-only timing record of the researcher view (D-027 follow-up): WHEN each snapshot and each wait-zone event is
// received over the channel, and WHEN the arrival notice changes in the DOM. Lets a rehearsal locate a lag between the
// passenger entering the wait zone, the panel receiving that update and the panel showing it, without guessing.
// All stamps are Date.now() of the researcher window (same system clock as the passenger window's t_wall).
import type { Snapshot } from '../../sim/mission/mission.ts';
import type { SimEvent } from '../../sim/events/eventLog.ts';

export interface ReceivedSnapshot { at: number; sentAt: number | null; simT: number; attempt: number; attemptStatus: string; robotState: string; inZoneOf: string | null }
export interface ReceivedEvent { at: number; type: string; attempt: number; t_elapsed: number; t_wall: string }
export interface NoticeShown { at: number; kind: string | null; attempt: number | null; simT: number | null }
export interface ResearcherTiming { received: ReceivedSnapshot[]; events: ReceivedEvent[]; displayed: NoticeShown[] }

const LIMIT = 2000;
const TRACKED = new Set(['participant.entered_wait_zone', 'participant.left_wait_zone', 'robot.arrived', 'system.attempt_closed', 'moderator.attempt_reset']);
const timing: ResearcherTiming = { received: [], events: [], displayed: [] };
function push<T>(arr: T[], x: T) { arr.push(x); if (arr.length > LIMIT) arr.splice(0, arr.length - LIMIT); }

export function noteSnapshotReceived(snap: Snapshot, sentAt: number | null, at = Date.now()): void {
  push(timing.received, { at, sentAt, simT: snap.t, attempt: snap.attempt.attempt, attemptStatus: snap.attempt.status, robotState: snap.robot.state, inZoneOf: snap.passenger.inZoneOf });
}
export function noteEventsReceived(events: SimEvent[], at = Date.now()): void {
  for (const e of events) if (TRACKED.has(e.type)) push(timing.events, { at, type: e.type, attempt: e.attempt, t_elapsed: e.t_elapsed, t_wall: e.t_wall });
}
/** Called from a layout effect when the notice's kind (or the attempt) changes: the DOM already holds the new notice. */
export function noteNoticeShown(kind: string | null, attempt: number | null, simT: number | null, at = Date.now()): void {
  push(timing.displayed, { at, kind, attempt, simT });
}
export const researcherTiming = (): ResearcherTiming => ({ received: [...timing.received], events: [...timing.events], displayed: [...timing.displayed] });
export function resetResearcherTiming(): void { timing.received.length = 0; timing.events.length = 0; timing.displayed.length = 0; }
if (typeof window !== 'undefined') (window as unknown as { __hriResearcherTiming?: () => ResearcherTiming }).__hriResearcherTiming = researcherTiming;
