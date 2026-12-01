// Participant avatar moved only by participant input. Collides with a dedicated passenger grid (same floorplan).
import type { Grid } from '../nav/grid.ts';
import { isFree, toCell } from '../nav/grid.ts';
import type { Vec2 } from '../world/geometry.ts';
import { wrap } from '../robot/robotController.ts';

export interface PassengerInput { forward: number; strafe: number; turn: number } // each in [-1, 1]
export const NO_INPUT: PassengerInput = { forward: 0, strafe: 0, turn: 0 };
export interface PassengerParams { /** m/s, SIMULATION ASSUMPTION (D-018) */ walkSpeed: number; /** rad/s */ turnRate: number }
export const DEFAULT_PASSENGER: PassengerParams = { walkSpeed: 1.4, turnRate: 1.6 };

export class PassengerController {
  position: Vec2; heading: number; input: PassengerInput = { ...NO_INPUT };
  private readonly grid: Grid; readonly params: PassengerParams;
  constructor(start: Vec2, heading: number, grid: Grid, params: PassengerParams = DEFAULT_PASSENGER) {
    this.position = { ...start }; this.heading = heading; this.grid = grid; this.params = params;
  }
  /** Returns true if the participant moved (position or heading) during this step. */
  step(dt: number): boolean {
    const { forward, strafe, turn } = this.input;
    if (forward === 0 && strafe === 0 && turn === 0) return false;
    this.heading = wrap(this.heading + turn * this.params.turnRate * dt);
    const fx = Math.cos(this.heading), fy = Math.sin(this.heading);
    const rx = -fy, ry = fx; // right-hand side in plan coordinates (y south)
    let vx = forward * fx + strafe * rx, vy = forward * fy + strafe * ry;
    const n = Math.hypot(vx, vy);
    if (n > 1) { vx /= n; vy /= n; }
    const d = this.params.walkSpeed * dt;
    const tryMove = (p: Vec2): boolean => { const c = toCell(this.grid, p); return isFree(this.grid, c.c, c.r); };
    const full = { x: this.position.x + vx * d, y: this.position.y + vy * d };
    if (tryMove(full)) this.position = full;
    else {
      // slide along the obstacle: try each axis separately
      const ox = { x: this.position.x + vx * d, y: this.position.y };
      const oy = { x: this.position.x, y: this.position.y + vy * d };
      if (Math.abs(vx) > 1e-9 && tryMove(ox)) this.position = ox;
      else if (Math.abs(vy) > 1e-9 && tryMove(oy)) this.position = oy;
    }
    return true;
  }
}
