// Event log (D-016, D-019). Every event carries three clocks:
//  - t_elapsed: simulation clock in ms (fixed 50 ms steps; runs at simSpeed × real time; catches up after the browser
//               throttles a hidden tab, so it normally matches real time at ×1),
//  - t_real:    real monotonic ms since the session was created (performance.now based),
//  - t_wall:    ISO wall-clock timestamp, informative only.
// No participant data is ever generated here: participant.* events are only recorded in response to participant input.
/** 'operator' = the C09 «Mago de Oz» operator (block 9): its turns, decisions and errors are kept apart from the participant's */
export type Actor = 'participant' | 'robot' | 'moderator' | 'operator' | 'system';
export interface SimEvent {
  seq: number;
  /** attempt number the event belongs to (the visible attempt when it was recorded) */
  attempt: number;
  t_elapsed: number;
  t_real: number;
  t_wall: string;
  actor: Actor;
  type: string;
  data: Record<string, unknown>;
}
export interface Clocks { wall: () => string; real: () => number; attempt: () => number }
const defaultReal = (() => { const t0 = performance.now(); return () => performance.now() - t0; })();
export class EventLog {
  private items: SimEvent[] = [];
  private listeners = new Set<(e: SimEvent) => void>();
  private readonly clocks: Clocks;
  constructor(clocks: Partial<Clocks> = {}) {
    this.clocks = { wall: clocks.wall ?? (() => new Date().toISOString()), real: clocks.real ?? defaultReal, attempt: clocks.attempt ?? (() => 1) };
  }
  /** `t_real` may be passed when the caller already read the real clock (so data and stamp use the same reading). */
  push(t_elapsed: number, actor: Actor, type: string, data: Record<string, unknown> = {}, t_real?: number): SimEvent {
    if (!type.startsWith(`${actor}.`)) throw new Error(`event type ${type} does not match actor ${actor}`);
    const e: SimEvent = { seq: this.items.length + 1, attempt: this.clocks.attempt(), t_elapsed: Math.round(t_elapsed), t_real: Math.round(t_real ?? this.clocks.real()), t_wall: this.clocks.wall(), actor, type, data };
    this.items.push(e);
    for (const l of this.listeners) l(e);
    return e;
  }
  realNow(): number { return this.clocks.real(); }
  all(): readonly SimEvent[] { return this.items; }
  ofType(type: string): SimEvent[] { return this.items.filter((e) => e.type === type); }
  subscribe(l: (e: SimEvent) => void): () => void { this.listeners.add(l); return () => this.listeners.delete(l); }
}
