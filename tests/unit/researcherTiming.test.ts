// Timing record of the researcher view: receive and display stamps, bounded buffers.
import { describe, it, expect, beforeEach } from 'vitest';
import { noteSnapshotReceived, noteEventsReceived, noteNoticeShown, researcherTiming, resetResearcherTiming } from '../../src/apps/shared/researcherTiming.ts';
import type { Snapshot } from '../../src/sim/mission/mission.ts';
import type { SimEvent } from '../../src/sim/events/eventLog.ts';
const snap = (t: number, inZoneOf: string | null) => ({ t, attempt: { attempt: 1, status: 'open' }, robot: { state: 'arrived' }, passenger: { inZoneOf } }) as unknown as Snapshot;
const ev = (type: string, t_elapsed: number) => ({ seq: 1, attempt: 1, t_elapsed, t_real: t_elapsed, t_wall: '2026-12-03T10:00:00.000Z', actor: 'participant', type, data: {} }) as unknown as SimEvent;
describe('researcher timing record', () => {
  beforeEach(resetResearcherTiming);
  it('records when a zone snapshot and the zone event arrive, and when the notice is shown', () => {
    noteSnapshotReceived(snap(40_000, null), 1000, 1005);
    noteSnapshotReceived(snap(40_100, 'CK-A'), 1100, 1108);
    noteEventsReceived([ev('participant.entered_wait_zone', 40_100), ev('participant.camera_changed', 40_100)], 1110);
    noteNoticeShown('dwelling', 1, 40_100, 1112);
    const t = researcherTiming();
    expect(t.received.map((r) => r.inZoneOf)).toEqual([null, 'CK-A']);
    expect(t.received[1]).toMatchObject({ at: 1108, sentAt: 1100, simT: 40_100, attempt: 1, robotState: 'arrived' });
    expect(t.events).toEqual([{ at: 1110, type: 'participant.entered_wait_zone', attempt: 1, t_elapsed: 40_100, t_wall: '2026-12-03T10:00:00.000Z' }]); // untracked types are dropped
    expect(t.displayed).toEqual([{ at: 1112, kind: 'dwelling', attempt: 1, simT: 40_100 }]);
  });
  it('keeps the buffers bounded', () => {
    for (let i = 0; i < 2500; i++) noteSnapshotReceived(snap(i, null), null, i);
    const t = researcherTiming();
    expect(t.received.length).toBe(2000);
    expect(t.received[0]!.at).toBe(500);
  });
});
