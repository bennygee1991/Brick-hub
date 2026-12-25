/** Helpers for Block Builder's tests: a flat test world, putting blocks in, and a made-up player. */
import { addPlayer } from '../../src/core/profiles';
import { initState } from '../../src/core/state';
import type { Profile } from '../../src/core/types';
import { type Blueprint, cellsAt } from '../../src/games/blocks/blueprints';
import { B, H, idx, openWorld, W, type World } from '../../src/games/blocks/world';

export const mem = () => { const d: Record<string, string> = {}; return { d, getItem: (k: string) => d[k] ?? null, setItem: (k: string, v: string) => { d[k] = v; }, removeItem: (k: string) => { delete d[k]; } }; };
export function player(): Profile { initState(mem()); return addPlayer('Robin', 'fox'); }
/** Stone up to `top`, and air above. */
export function flat(top = 5): World {
  const c = new Uint8Array(W * H);
  c.fill(B.Base, 0, W); c.fill(B.Stone, W, W * (top + 1));
  return openWorld(1, c, new Uint8Array(W * H));
}
/** Puts a block straight in, as if the child had built it. */
export const put = (w: World, x: number, y: number, k: number): void => { w.cells[idx(x, y)] = k; w.placed[idx(x, y)] = 1; };
export const build = (w: World, b: Blueprint, x: number, y: number): void => { for (const c of cellsAt(b, x, y)) put(w, c.x, c.y, c.k); };
export const cellsOf = (w: World): string => [...w.cells].join() + [...w.placed].join();
export const count = (w: World, k: number): number => w.cells.reduce((n, c) => n + (c === k ? 1 : 0), 0);
