/** How the child's animal moves: walking, hopping, swimming and climbing. Pure, so it can be tested on its own. */
import { sfx } from '../../core/audio';
import { B, get, H, solidAt, W, type World } from './world';

const GRAV = 28, JUMP = 10.2, SPEED = 5, CLIMB = 3;
export const HALF = 0.35, TALL = 1.6;

export interface Body { x: number; y: number; vx: number; vy: number; ground: boolean; facing: 1 | -1; walkT: number; /** Seconds until a ladder can be caught again, after hopping off. */ off?: number; climbing?: boolean }

export function hits(w: World, x: number, y: number): boolean {
  for (let cy = Math.floor(y); cy < Math.ceil(y + TALL - 1e-6); cy++)
    for (let cx = Math.floor(x - HALF); cx < Math.ceil(x + HALF - 1e-6); cx++)
      if (solidAt(w, cx, cy)) return true;
  return false;
}
const isAt = (w: World, k: B, x: number, y: number) => get(w, Math.floor(x), Math.floor(y)) === k;
const inWater = (w: World, x: number, y: number) => isAt(w, B.Water, x, y + 0.5) || isAt(w, B.Water, x, y + 1.2);
export const onLadder = (w: World, x: number, y: number) => isAt(w, B.Ladder, x, y + 0.05) || isAt(w, B.Ladder, x, y + 0.8);

/** `my`: the stick up (1) or down (-1), for ladders. */
export function stepPlayer(s: { p: Body; world: World }, dt: number, mx: number, jumpHeld: boolean, jumpPressed: boolean, assist: boolean, my = 0): void {
  const { p, world: w } = s;
  const wet = inWater(w, p.x, p.y);
  p.off = Math.max(0, (p.off ?? 0) - dt);
  const ladder = !p.off && onLadder(w, p.x, p.y);
  const pushing = Math.abs(mx) > 0.35 && hits(w, p.x + Math.sign(mx) * 0.1, p.y) && !hits(w, p.x, p.y);
  // On Easy, pushing at a wall from a ladder climbs it
  const up = my > 0.35 || (assist && ladder && pushing) ? 1 : my < -0.35 ? -1 : 0;
  p.climbing = ladder && (up !== 0 || !p.ground);

  const target = mx * SPEED * (wet || p.climbing ? 0.6 : 1);
  p.vx += (target - p.vx) * Math.min(1, dt * (p.ground || p.climbing ? 14 : 6));
  if (Math.abs(mx) > 0.2) p.facing = mx > 0 ? 1 : -1;
  if (jumpPressed && (p.ground || p.climbing)) { p.vy = JUMP; p.ground = false; if (p.climbing) { p.off = 0.35; p.climbing = false; } sfx('jump'); }
  if (p.climbing) p.vy = up * CLIMB;
  else if (wet) { p.vy -= GRAV * 0.3 * dt; if (jumpHeld) p.vy = Math.max(p.vy, 4); p.vy = Math.max(p.vy, -3); }
  else p.vy -= GRAV * dt;
  p.vy = Math.max(p.vy, -22);

  // Across, with a little hop up single steps (and a helper climb when assist is on)
  const nx = Math.max(HALF, Math.min(W - HALF, p.x + p.vx * dt));
  if (!hits(w, nx, p.y)) p.x = nx;
  else if ((p.ground || p.climbing) && Math.abs(mx) > 0.2 && !hits(w, nx, Math.floor(p.y) + 1) && !hits(w, p.x, Math.floor(p.y) + 1)) {
    p.y = Math.floor(p.y) + 1; p.x = nx;
  } else {
    if (assist && jumpHeld && Math.abs(mx) > 0.2) p.vy = Math.max(p.vy, 5);
    p.vx = 0;
  }
  // Up and down
  const ny = p.y + p.vy * dt, top = Math.floor(p.y + 1e-4);
  if (p.vy <= 0 && up >= 0 && ny <= top && isAt(w, B.Ladder, p.x, top - 0.5) && !isAt(w, B.Ladder, p.x, top + 0.5) && !hits(w, p.x, top)) {
    // The top of a ladder is somewhere to stand
    p.y = top; p.vy = 0; p.ground = true;
  } else if (!hits(w, p.x, ny)) { p.y = ny; p.ground = false; }
  else if (p.vy < 0) {
    p.y = Math.floor(ny) + 1;
    if (!p.ground && p.vy < -12) sfx('land');
    p.vy = 0; p.ground = true;
  } else { p.y = Math.floor(ny + TALL) - TALL - 1e-4; p.vy = 0; }
  // Never stuck inside a block (a falling sand block, a build): pop up on top
  let guard = 0;
  while (hits(w, p.x, p.y) && guard++ < H) p.y = Math.floor(p.y) + 1;
  if (p.y < 1) { p.y = 1; p.vy = 0; p.ground = true; }
}

/** How many blocks tall the wall in front of the child is (0: no wall). */
export function wallAhead(w: World, p: { x: number; y: number }, dir: 1 | -1): number {
  const x = Math.floor(p.x + dir * (HALF + 0.3)), y = Math.floor(p.y + 0.1);
  let n = 0;
  while (y + n < H && solidAt(w, x, y + n)) n++;
  return n;
}
