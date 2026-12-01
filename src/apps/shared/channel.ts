// Local-only link between the passenger tab (owns the simulation) and the researcher tab. No network (R11, R15).
import type { Snapshot, ExportedSession } from '../../sim/mission/mission.ts';
import type { SimEvent } from '../../sim/events/eventLog.ts';
export type ChannelMsg =
  | { kind: 'snapshot'; snap: Snapshot }
  | { kind: 'events'; events: SimEvent[] }
  | { kind: 'hello' }
  | { kind: 'command'; cmd: 'help' | 'abandon' | 'reset' | 'export'; note?: string }
  | { kind: 'export'; session: ExportedSession };
export const CHANNEL_NAME = 'airport-hri-lab/v1';
export function openChannel(onMsg: (m: ChannelMsg) => void): { post: (m: ChannelMsg) => void; close: () => void } {
  const ch = new BroadcastChannel(CHANNEL_NAME);
  ch.onmessage = (e: MessageEvent<ChannelMsg>) => onMsg(e.data);
  return { post: (m) => ch.postMessage(m), close: () => ch.close() };
}
export function downloadJson(name: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
