// Event log (D-016): ordered, monotonic elapsed time, actor, type, data. No participant data is ever generated here:
// participant.* events are only recorded in response to participant input.
export type Actor = 'participant' | 'robot' | 'moderator' | 'system';
export interface SimEvent {
  seq: number;
  /** milliseconds of simulation time since the session was created (monotonic, fixed-step clock) */
  t_elapsed: number;
  /** wall-clock ISO timestamp, informative only */
  t_wall: string;
  actor: Actor;
  type: string;
  data: Record<string, unknown>;
}
export class EventLog {
  private items: SimEvent[] = [];
  private listeners = new Set<(e: SimEvent) => void>();
  private readonly wallClock: () => string;
  constructor(wallClock: () => string = () => new Date().toISOString()) { this.wallClock = wallClock; }
  push(t_elapsed: number, actor: Actor, type: string, data: Record<string, unknown> = {}): SimEvent {
    if (!type.startsWith(actor === 'participant' ? 'participant.' : actor === 'moderator' ? 'moderator.' : actor === 'robot' ? 'robot.' : 'system.'))
      throw new Error(`event type ${type} does not match actor ${actor}`);
    const e: SimEvent = { seq: this.items.length + 1, t_elapsed: Math.round(t_elapsed), t_wall: this.wallClock(), actor, type, data };
    this.items.push(e);
    for (const l of this.listeners) l(e);
    return e;
  }
  all(): readonly SimEvent[] { return this.items; }
  ofType(type: string): SimEvent[] { return this.items.filter((e) => e.type === type); }
  subscribe(l: (e: SimEvent) => void): () => void { this.listeners.add(l); return () => this.listeners.delete(l); }
}
