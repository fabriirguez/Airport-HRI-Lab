// F.3.1 · The predicates of the functional rehearsal (validation/f3-rehearsal.ts), pure so that
// validation/tests/f3-tools.regression.ts can test them on altered inputs (Codex review of F.3, F3R-15…F3R-17).
import { isDeepStrictEqual } from 'node:util';

export type Exported = { schema: string; meta: { build?: { commit: string; treeClean: boolean | null }; automatedTest?: boolean }; events: Array<{ type: string; attempt?: number }>; attempts?: Array<{ attempt: number; status?: string; closedAt?: number | null; outcome: string | null; errors: number; helps: number }> };
export const REQUIRED_EVENTS = ['participant.task_accepted', 'participant.guide_requested', 'robot.guide_started', 'participant.entered_wait_zone', 'system.attempt_closed'];
/** the backup session: schema, build of 7976663 with a clean tree, automated-test flag, attempt 1 CLOSED (status and closing
 *  time) as success_independent without errors or helps, and its events, each belonging to attempt 1 (F3R-15, completed after
 *  the focused review) */
export function exportOk(e: Exported): boolean {
  const last = e.attempts?.at(-1), ofAttempt1 = new Set(e.events.filter((x) => x.attempt === 1).map((x) => x.type));
  return e.schema === 'airport-hri-lab/session@0.2' && /^7976663/.test(e.meta.build?.commit ?? '') && e.meta.build?.treeClean === true && e.meta.automatedTest === true
    && last?.attempt === 1 && last.status === 'closed' && typeof last.closedAt === 'number' && last.outcome === 'success_independent' && last.errors === 0 && last.helps === 0
    && REQUIRED_EVENTS.every((t) => ofAttempt1.has(t));
}
export type Moment = { kiosk: string; view: string; title: string; robot: string; attempt: unknown; rx: number; ry: number; px: number; py: number };
/** a replayed instant equals the live one: screen, view, title, robot state, the WHOLE attempt object, poses within 0.3 m */
export function replaySame(live: Moment, replayed: Moment): boolean {
  return live.kiosk === replayed.kiosk && live.view === replayed.view && live.title === replayed.title && live.robot === replayed.robot && isDeepStrictEqual(live.attempt, replayed.attempt)
    && Math.hypot(live.rx - replayed.rx, live.ry - replayed.ry) <= 0.3 && Math.hypot(live.px - replayed.px, live.py - replayed.py) <= 0.3;
}
/** each interface recognized by an element of its own */
export const operatorOk = (heading: string, notWizardNotices: number) => heading === 'Operador · C09 Mago de Oz' && notWizardNotices === 1;
export const inspectionOk = (indexes: number, links: number) => indexes === 1 && links === 32;
export const replayControlsOk = (counts: number[]) => counts.length === 4 && counts.every((n) => n === 1);
/** the check-in destinations are its own (the three flights) and none of A/B; the A/B ones are CK-A and CK-B and no flight */
export const checkinIsolated = (checkin: string[], ab: string[]) => ['ZM2041', 'ZM2043', 'ZK1187'].every((d) => checkin.includes(d)) && !checkin.some((d) => /^CK-/.test(d))
  && ['CK-A', 'CK-B'].every((d) => ab.includes(d)) && !ab.some((d) => /^Z[MK]\d/.test(d));
