/**
 * Helper steering for a Little Driver: it leans the car towards the middle of
 * the road, quietly. A firm turn is always the child's: when they press an
 * arrow the help steps back for half a second, then leans in again.
 */
import type { Kart } from './kart';
import type { TrackSense } from './trackSense';

/** How much of the steering is help. Everyone else gets none. */
export const HELP = 0.45;
/** Seconds a firm turn has all to itself. */
export const YIELD_S = 0.5;
const FIRM = 0.7;

const clamp1 = (v: number) => Math.max(-1, Math.min(1, v));

/** The steering that would follow the road from here, -1 (left) to 1 (right). */
export function lineSteer(k: Kart, sense: TrackSense): number {
  const sm = sense.samples, i = k.spot ? k.spot.i : sense.nearest(k.x, k.z);
  const look = sm[(i + 6 + Math.round(k.speed * 0.4)) % sm.length];
  const want = Math.atan2(look.x - k.x, look.z - k.z) - k.h;
  return clamp1(-Math.atan2(Math.sin(want), Math.cos(want)) * 3);
}

export class Assist {
  /** How much help there is just now, 0 to HELP. */
  help = HELP;
  private was = 0;
  private free = 0;

  steer(child: number, k: Kart, sense: TrackSense, dt: number): number {
    const firm = Math.abs(child) > FIRM ? Math.sign(child) : 0;
    if (firm && firm !== this.was) this.free = YIELD_S;
    this.was = firm;
    this.free = Math.max(0, this.free - dt);
    this.help += ((this.free > 0 ? 0 : HELP) - this.help) * Math.min(1, dt * 10);
    return clamp1(child * (1 - this.help) + lineSteer(k, sense) * this.help);
  }
}
