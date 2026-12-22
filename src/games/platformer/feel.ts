/** Little kindnesses in how Bolt moves. Plain sums, so they can be tested without the game. */

/** Does B do a Bolt Bonk (in the air) or a spin (on the ground)? Works at any height, so levels can go below zero. */
export function canBonk(o: { grounded: boolean; bonking: boolean; airTime: number; above: number; rising: number }): boolean {
  return !o.grounded && !o.bonking && (o.airTime > 0.08 || o.above > 0.6) && o.rising < 8;
}

/**
 * Each press counts once, however many steps the game takes in a frame. A slow phone takes two
 * or more, and one press of Jump would use up both jumps; a fast screen takes none in some
 * frames, and the press would be lost.
 */
export function pressOnce<B extends string>() {
  const waiting = new Set<B>();
  return {
    /** Once a frame: what was pressed in it. */
    frame(pressed: Record<B, boolean>) { for (const b in pressed) if (pressed[b]) waiting.add(b); },
    take: (b: B): boolean => waiting.delete(b),
    /** After each step: a press nobody could use then isn't kept for later. */
    done() { waiting.clear(); },
  };
}

/**
 * Standing on something that is going up: where Bolt's feet should be, or null if he isn't
 * quite on it. Gravity takes a sliver off every step of the way, and without this he sinks in
 * on a long ride until he drops through.
 */
export function rideUp(feet: number, top: number): number | null {
  return feet > top + 0.05 || feet < top - 0.4 ? null : Math.max(feet, top);
}

/** A platform as it is now: its top's height and middle, its size, and how thick it is. */
export interface Block { x: number; y: number; z: number; w: number; d: number; h: number; round: boolean }

/** How far outside the platform's edge a point is (less than 0: inside), and which way is out. */
export function edge(b: Block, x: number, z: number): { out: number; nx: number; nz: number } {
  const dx = x - b.x, dz = z - b.z;
  if (b.round) {
    const r = Math.hypot(dx, dz) || 1e-6;
    return { out: r - b.w / 2, nx: dx / r, nz: dz / r };
  }
  const ox = Math.abs(dx) - b.w / 2, oz = Math.abs(dz) - b.d / 2, sx = Math.sign(dx) || 1, sz = Math.sign(dz) || 1;
  if (ox > 0 && oz > 0) { const l = Math.hypot(ox, oz); return { out: l, nx: (sx * ox) / l, nz: (sz * oz) / l }; }
  return ox > oz ? { out: ox, nx: sx, nz: 0 } : { out: oz, nx: 0, nz: sz };
}

/** Bolt's half width. */
const HALF = 0.36;

/**
 * A jump that only just misses: falling, heading for a platform, within a whisker of its edge and
 * hardly below its top. Gives the spot to put Bolt down on, a little way in.
 */
export function ledgeNudge(b: Block, feet: { x: number; y: number; z: number }, vel: { x: number; y: number; z: number }): { x: number; y: number; z: number } | null {
  const below = b.y - feet.y;
  if (vel.y >= 0 || below <= 0 || below >= 0.25) return null;
  const e = edge(b, feet.x, feet.z);
  // Only when going towards it, so stepping off a ledge still works
  if (e.out < 0 || e.out > HALF + 0.35 || vel.x * e.nx + vel.z * e.nz > -0.5) return null;
  const by = e.out + 0.3;
  return { x: feet.x - e.nx * by, y: b.y, z: feet.z - e.nz * by };
}

/** A head that only clips a platform's edge: how far to slide sideways so the jump carries on. */
export function headSlide(b: Block, head: { x: number; y: number; z: number }): { x: number; z: number } | null {
  const under = b.y - b.h;
  if (head.y < under - 0.25 || head.y > b.y) return null;
  const e = edge(b, head.x, head.z), over = HALF - e.out;
  if (over <= 0 || over > 0.3) return null;
  return { x: e.nx * (over + 0.03), z: e.nz * (over + 0.03) };
}

interface Walker { computeColliderMovement(c: never, v: Spot): void; computedMovement(): Spot; computedGrounded(): boolean; numComputedCollisions(): number; computedCollision(i: number): { normal1: Spot } | null }
interface Spot { x: number; y: number; z: number }

/**
 * One step through the world. Rounding in the physics engine can leave Bolt a hair too close
 * to a long flat floor, and then the floor itself holds him still. When only floor is in the
 * way of a sideways step, he takes it a hair higher instead.
 */
export function glide(cc: object, body: unknown, want: Spot): { moved: Spot; floor: boolean } {
  const w = cc as Walker;
  w.computeColliderMovement(body as never, want);
  const moved = w.computedMovement(), floor = w.computedGrounded(), n = w.numComputedCollisions();
  const far = Math.hypot(want.x, want.z);
  if (want.y > 0 || far < 1e-3 || !n || Math.hypot(moved.x, moved.z) > far * 0.1) return { moved, floor };
  for (let i = 0; i < n; i++) if ((w.computedCollision(i)?.normal1.y ?? 0) < 0.99) return { moved, floor };
  w.computeColliderMovement(body as never, { x: want.x, y: 0.002, z: want.z });
  return { moved: w.computedMovement(), floor: true };
}
