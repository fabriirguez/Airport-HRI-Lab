// Local-only link between ONE passenger tab (owns the simulation) and the researcher tab(s). No network (R11, R15).
// Every message from a passenger carries its sessionId; every command names the session and the attempt it targets.
import type { Snapshot, ExportedSession } from '../../sim/mission/mission.ts';
import type { SimEvent } from '../../sim/events/eventLog.ts';
export type ModeratorCmd = 'help' | 'abandon' | 'reset' | 'export';
export type ChannelMsg =
  | { kind: 'snapshot'; sessionId: string; snap: Snapshot; sentAt?: number } // sentAt: Date.now() of the passenger window (timing record)
  | { kind: 'events'; sessionId: string; events: SimEvent[] }
  | { kind: 'hello' }
  | { kind: 'bye'; sessionId: string; session: ExportedSession }
  | { kind: 'command'; commandId: string; sessionId: string; attempt: number; cmd: ModeratorCmd; note?: string }
  | { kind: 'command_result'; commandId: string; sessionId: string; status: 'applied' | 'rejected'; reason?: string }
  | { kind: 'export'; commandId: string; sessionId: string; session: ExportedSession }
  // block 9 (C09): operator commands, each naming the session, the attempt and the turn it targets; and their result
  | { kind: 'wizard'; commandId: string; sessionId: string; attempt: number; turn: number | null; op: WizardOp; text?: string; category?: string; responseId?: string }
  | { kind: 'wizard_result'; commandId: string; sessionId: string; status: 'applied' | 'rejected'; reason?: string };
export type WizardOp = 'turn_start' | 'turn_end' | 'transcribe' | 'classify' | 'respond' | 'note' | 'debrief';
export const CHANNEL_NAME = 'airport-hri-lab/v2';
export const PASSENGER_LOCK = 'airport-hri-lab/passenger-session';
export function openChannel(onMsg: (m: ChannelMsg) => void): { post: (m: ChannelMsg) => void; close: () => void } {
  const ch = new BroadcastChannel(CHANNEL_NAME);
  ch.onmessage = (e: MessageEvent<ChannelMsg>) => onMsg(e.data);
  return { post: (m) => ch.postMessage(m), close: () => ch.close() };
}
export function downloadJson(name: string, data: unknown): void { downloadText(name, JSON.stringify(data, null, 2), 'application/json'); }
export function downloadText(name: string, text: string, type: string): void {
  const blob = new Blob([text], { type });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
