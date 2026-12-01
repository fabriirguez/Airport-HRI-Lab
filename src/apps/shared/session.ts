// Pure session-control logic (unit-tested): which passenger session a researcher view controls, and how a passenger
// tab applies moderator commands. Rules (Work audit on 0bf6268):
//  - the researcher binds to ONE session; other emitting sessions are ignored while the bound one is alive;
//  - when the bound session ends (tab closed or reloaded → 'bye', or silent > STALE_MS) the next session is bound and
//    the previous one is archived with whatever was received from it;
//  - a command applies only to its session AND to the attempt that was visible when the moderator clicked.
import type { MissionSim } from '../../sim/mission/mission.ts';
import type { ChannelMsg } from './channel.ts';

export const STALE_MS = 3000;
export interface Binding { boundId: string | null; lastSeen: number; ended: boolean; ignored: Record<string, number>; switches: Array<{ from: string; to: string; reason: 'closed' | 'silent'; at: number }> }
export const initialBinding: Binding = { boundId: null, lastSeen: 0, ended: false, ignored: {}, switches: [] };
export type BindingInput = { kind: 'snapshot'; sessionId: string; now: number } | { kind: 'bye'; sessionId: string; now: number };

export function bindingReducer(b: Binding, i: BindingInput): Binding {
  if (i.kind === 'bye') return i.sessionId === b.boundId ? { ...b, ended: true } : b;
  if (b.boundId === null) return { ...b, boundId: i.sessionId, lastSeen: i.now, ended: false };
  // a session that said bye never comes back (a late snapshot must not revive it); a reloaded tab is a NEW session
  if (i.sessionId === b.boundId) return b.ended ? b : { ...b, lastSeen: i.now };
  if (b.ended || i.now - b.lastSeen > STALE_MS) {
    const { [i.sessionId]: _dropped, ...ignored } = b.ignored;
    return { boundId: i.sessionId, lastSeen: i.now, ended: false, ignored, switches: [...b.switches, { from: b.boundId, to: i.sessionId, reason: b.ended ? 'closed' : 'silent', at: i.now }] };
  }
  return { ...b, ignored: { ...b.ignored, [i.sessionId]: i.now } };
}
/** Sessions other than the bound one that emitted recently (shown as a warning). */
export const activeIgnored = (b: Binding, now: number): string[] => Object.entries(b.ignored).filter(([, t]) => now - t <= STALE_MS).map(([id]) => id);

export type CommandMsg = Extract<ChannelMsg, { kind: 'command' }>;
export type CommandOutcome = { status: 'ignored' } | { status: 'applied' } | { status: 'rejected'; reason: string };
/** Applies a moderator command to the passenger's simulation. Rejections are recorded in the session log. */
export function applyCommand(sim: MissionSim, m: CommandMsg): CommandOutcome {
  if (m.sessionId !== sim.meta.sessionId) return { status: 'ignored' };
  const current = sim.attempt();
  const reject = (reason: string): CommandOutcome => { sim.log.push(sim.now, 'moderator', 'moderator.command_rejected', { cmd: m.cmd, reason, commandAttempt: m.attempt, currentAttempt: current.attempt }); return { status: 'rejected', reason }; };
  if (m.cmd === 'export') return { status: 'applied' };
  if (m.attempt !== current.attempt) return reject('attempt_mismatch');
  switch (m.cmd) {
    case 'help': return sim.markHelp(m.note ?? '') ? { status: 'applied' } : reject('attempt_not_open');
    case 'abandon': return sim.abandon(m.note ?? 'marked by moderator') ? { status: 'applied' } : reject('attempt_not_open');
    case 'reset': sim.resetAttempt(); return { status: 'applied' };
  }
}
