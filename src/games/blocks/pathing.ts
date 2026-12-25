/** Walking to somewhere tapped that is too far away to touch. Pure. */
import { onLadder, wallAhead } from './player';
import { type World } from './world';

export interface Walk { dir: -1 | 0 | 1; up: -1 | 0 | 1; done: boolean; stuck: boolean }
export const REACH = 6.5, REACH_EASY = 9;

export const inReach = (from: { x: number; y: number }, x: number, y: number, r: number): boolean => Math.hypot(x + 0.5 - from.x, y + 0.5 - (from.y + 0.9)) <= r;

/** Which way to go for the block at (x, y). Single steps are hopped; a taller wall needs a ladder. */
export function planWalk(w: World, from: { x: number; y: number }, to: { x: number; y: number }, r = REACH): Walk {
  if (inReach(from, to.x, to.y, r)) return { dir: 0, up: 0, done: true, stuck: false };
  const dx = to.x + 0.5 - from.x, dir = Math.abs(dx) < 0.3 ? 0 : dx > 0 ? 1 : -1;
  const higher = to.y > from.y + 1, ladder = onLadder(w, from.x, from.y);
  const wall = dir ? wallAhead(w, from, dir) : 0;
  if (ladder && (higher || wall > 1)) return { dir: wall > 1 ? 0 : dir, up: 1, done: false, stuck: false };
  if (!dir || wall > 1) return { dir: 0, up: 0, done: false, stuck: true };
  return { dir, up: 0, done: false, stuck: false };
}
