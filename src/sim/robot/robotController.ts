// Kinematic guide-robot controller: follows a polyline with bounded speed and acceleration. Pure TS, fixed time step.
import type { Vec2 } from '../world/geometry.ts';

export interface RobotMotionParams {
  /** m/s, SIMULATION ASSUMPTION (D-005) */ cruiseSpeed: number;
  /** m/s², SIMULATION ASSUMPTION (D-005) */ accel: number;
  /** rad/s */ turnRate: number;
  /** arrival tolerance in metres */ arriveTolerance: number;
}
export const DEFAULT_ROBOT_MOTION: RobotMotionParams = { cruiseSpeed: 1.0, accel: 0.5, turnRate: Math.PI / 2, arriveTolerance: 0.2 };

export type RobotMotionState = 'idle' | 'moving' | 'paused' | 'arrived';

export class RobotController {
  position: Vec2; heading: number; speed = 0; state: RobotMotionState = 'idle';
  private path: Vec2[] = []; private next = 0;
  /** after arriving, turn in place to face this point (e.g. the passenger wait zone) */
  faceTarget: Vec2 | null = null;
  /** block 7: while true the robot does not advance nor turn along its path; its path is kept */
  hold = false;
  /** block 7 (collisions): checked BEFORE every displacement along the path, with the current and the proposed position.
   *  If it returns false the move is not applied (speed drops to 0) and `moveRefused` is set for this step. */
  canMove: ((from: Vec2, to: Vec2) => boolean) | null = null;
  /** true when the last step wanted to move and `canMove` refused it */
  moveRefused = false;
  readonly params: RobotMotionParams;
  constructor(start: Vec2, heading: number, params: RobotMotionParams = DEFAULT_ROBOT_MOTION) { this.position = { ...start }; this.heading = heading; this.params = params; }

  setPath(points: Vec2[]): void {
    this.path = points.map((p) => ({ ...p })); this.next = 1; this.speed = 0; this.faceTarget = null; this.hold = false;
    this.state = points.length >= 2 ? 'moving' : 'arrived';
  }
  pause(): void { if (this.state === 'moving') this.state = 'paused'; }
  resume(): void { if (this.state === 'paused') this.state = 'moving'; }
  remainingDistance(): number {
    if (this.state === 'arrived' || this.state === 'idle') return 0;
    let d = 0, prev = this.position;
    for (let i = this.next; i < this.path.length; i++) { d += Math.hypot(this.path[i]!.x - prev.x, this.path[i]!.y - prev.y); prev = this.path[i]!; }
    return d;
  }

  /** Advances dt seconds. Returns true on the step the robot arrives. */
  step(dt: number): boolean {
    this.moveRefused = false;
    if (this.state === 'paused' || (this.hold && this.state === 'moving')) { this.speed = Math.max(0, this.speed - this.params.accel * 2 * dt); return false; }
    if (this.state === 'arrived' && this.faceTarget) {
      const want = Math.atan2(this.faceTarget.y - this.position.y, this.faceTarget.x - this.position.x);
      const e = wrap(want - this.heading), max = this.params.turnRate * dt;
      this.heading = wrap(this.heading + Math.max(-max, Math.min(max, e)));
      return false;
    }
    if (this.state !== 'moving') return false;
    const target = this.path[this.next]!;
    const dx = target.x - this.position.x, dy = target.y - this.position.y;
    const dist = Math.hypot(dx, dy);
    // turn towards the target; slow down for sharp turns
    const desired = Math.atan2(dy, dx);
    const err = wrap(desired - this.heading);
    const maxTurn = this.params.turnRate * dt;
    this.heading = wrap(this.heading + Math.max(-maxTurn, Math.min(maxTurn, err)));
    const remaining = this.remainingDistance();
    const brake = Math.sqrt(2 * this.params.accel * Math.max(0, remaining - this.params.arriveTolerance * 0.5));
    const turnFactor = Math.max(0.2, Math.cos(Math.min(Math.abs(err), Math.PI / 2)));
    const vMax = Math.min(this.params.cruiseSpeed * turnFactor, brake);
    this.speed = this.speed < vMax ? Math.min(vMax, this.speed + this.params.accel * dt) : Math.max(vMax, this.speed - this.params.accel * 2 * dt);
    // the robot travels straight to the waypoint while its heading turns: the REAL displacement is checked, not the heading
    const probeLen = Math.min(Math.max(this.speed, this.params.accel * dt) * dt, dist); // also probe from standstill
    if (this.canMove && dist > 1e-9 && probeLen > 0) {
      const probe = { x: this.position.x + (dx / dist) * probeLen, y: this.position.y + (dy / dist) * probeLen };
      if (!this.canMove(this.position, probe)) { this.moveRefused = true; this.speed = 0; return false; }
    }
    const stepLen = Math.min(this.speed * dt, dist);
    if (dist > 1e-9) { this.position = { x: this.position.x + (dx / dist) * stepLen, y: this.position.y + (dy / dist) * stepLen }; }
    if (dist - stepLen < 1e-6) {
      this.next++;
      if (this.next >= this.path.length) { this.state = 'arrived'; this.speed = 0; return true; }
    }
    // final tolerance check
    const last = this.path[this.path.length - 1]!;
    if (this.next === this.path.length - 1 && Math.hypot(last.x - this.position.x, last.y - this.position.y) <= this.params.arriveTolerance && this.speed < 0.05) {
      this.state = 'arrived'; this.speed = 0; return true;
    }
    return false;
  }
}
export const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
