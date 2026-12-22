/**
 * The slalom on the Practice Lot: weave past the cones, each on the other side
 * from the last. No picture here, only the rules, so tests can drive it.
 */
import { SLALOM } from '../world/worldMap';

/** Seconds added for a cone passed on the wrong side. */
export const MISS_SECONDS = 2;
/** How far from the cone the spot to aim for is. */
export const AIM = 2.4;

/** Which side to pass cone `i`: 1 is the south side, -1 the north. */
export const sideOf = (i: number): 1 | -1 => (i % 2 ? -1 : 1);

export type SlalomEvent = { kind: 'go' } | { kind: 'cone'; i: number; ok: boolean } | { kind: 'done' } | { kind: 'left' };

export class Slalom {
  phase: 'ready' | 'going' | 'done' = 'ready';
  /** Seconds since the start line, with any added for missed cones. */
  time = 0;
  misses = 0;
  /** The next cone to pass. */
  next = 0;

  /** Move on to where the car is now. Returns what just happened, if anything. */
  update(x: number, z: number, dt: number): SlalomEvent | null {
    if (this.phase === 'done') return null;
    if (Math.abs(x - (SLALOM.start + SLALOM.finish) / 2) > 46 || Math.abs(z - SLALOM.z) > 34) { this.phase = 'done'; return { kind: 'left' }; }
    if (this.phase === 'ready') {
      if (x > SLALOM.start) return null;
      this.phase = 'going';
      return { kind: 'go' };
    }
    this.time += dt;
    if (this.next < SLALOM.cones.length) {
      const i = this.next, c = SLALOM.cones[i];
      if (x > c.x) return null;
      const ok = Math.sign(z - c.z) === sideOf(i);
      if (!ok) { this.misses++; this.time += MISS_SECONDS; }
      this.next++;
      return { kind: 'cone', i, ok };
    }
    if (x > SLALOM.finish) return null;
    this.phase = 'done';
    return { kind: 'done' };
  }
}
