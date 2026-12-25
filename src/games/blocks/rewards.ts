/**
 * What Block Builder pays. Every town coin goes through the family's one purse (src/family/purse.ts), with a limit of
 * 40 a day (UK midnight to midnight) and a name on each once-only reward, so nothing can be paid twice.
 * Gems are the game's own money and never turn into coins, or coins into gems. Finding them earns coins as well.
 */
import { earn as payCoins, hasEarned } from '../../core/rewards';
import { ukDay } from '../../family/purse';
import type { Profile } from '../../core/types';
import type { BlocksSave } from './save';
import { B, H, idx, placedCount, W, type World } from './world';

export const DAY_CAP = 40;
export const RATE = { challenge: 5, star: 1, bug: 2, treasure: 3, rank: 10, snapPer: 6, snapMax: 8, gemsPer: 2 } as const;

/** Pays, and returns what was really paid. A once-only reward that finds the day's limit reached waits for another day. */
export function earn(p: Profile, save: BlocksSave, amount: number, id?: string, now = new Date()): number {
  const full = id ? `blocks:${id}` : undefined;
  if (full && hasEarned(p, full)) return 0;
  const n = payCoins(p, { source: 'blocks', amount, id: full, dayCap: DAY_CAP }, now);
  if (id && amount > 0 && !n) (save.owed ??= {})[id] = amount;
  else if (id && save.owed) delete save.owed[id];
  return n;
}
/** Has today's limit been reached? */
export function capped(p: Profile, now = new Date()): boolean {
  const d = p.purse?.days?.blocks;
  return !!d && d.day === ukDay(now) && Object.values(d.by).reduce((a, b) => a + b, 0) >= DAY_CAP;
}
/** True once a day, when the limit has just been reached, so that Digby says so one time. */
export function capNews(p: Profile, save: BlocksSave, now = new Date()): boolean {
  const id = `cap:${ukDay(now)}`;
  if (!capped(p, now) || save.tips.includes(id)) return false;
  save.tips = [...save.tips.filter((t) => !t.startsWith('cap:')), id];
  return true;
}
/** Once-only rewards left over from a day that had reached its limit. */
export function payOwed(p: Profile, save: BlocksSave, now = new Date()): number {
  let n = 0;
  for (const [id, amount] of Object.entries(save.owed ?? {})) {
    if (hasEarned(p, `blocks:${id}`)) delete save.owed![id];
    else n += earn(p, save, amount, id, now);
  }
  return n;
}
/** One coin for every two gems ever found, not paid before. What the day's limit holds back is paid another day. */
export function payGems(p: Profile, save: BlocksSave, now = new Date()): number {
  const due = Math.floor(save.gemsFound / RATE.gemsPer) - Math.floor(save.gemsPaid / RATE.gemsPer);
  if (due <= 0) return 0;
  const n = earn(p, save, due, undefined, now);
  save.gemsPaid += n * RATE.gemsPer;
  return n;
}

/** Coins for blocks that are new since this world's last snap. Nothing new, nothing paid. */
export const snapCoins = (placed: number, paid: number): number => Math.min(RATE.snapMax, Math.floor(Math.max(0, placed - paid) / RATE.snapPer));
/** Pays for a snap. The blocks count as paid for even if the day's limit is reached. */
export function paySnap(p: Profile, save: BlocksSave, world: World, now = new Date()): number {
  const w = save.worlds[save.slot]!, placed = placedCount(world), amount = snapCoins(placed, w.paid);
  w.paid = Math.max(w.paid, placed);
  return (amount ? earn(p, save, amount, undefined, now) : 0) + payGems(p, save, now);
}

/** Pays for the stars that are new on a blueprint, and gives two gems the first time it is built. */
export function payBlueprint(p: Profile, save: BlocksSave, id: string, stars: 1 | 2 | 3, now = new Date()): { coins: number; gems: number } {
  const had = save.blueprints[id] ?? 0;
  let coins = 0;
  for (let n = had + 1; n <= stars; n++) coins += earn(p, save, RATE.star, `blueprint:${id}:star${n}`, now);
  if (stars > had) save.blueprints[id] = stars;
  const gems = had ? 0 : 2;
  save.gems += gems; // a present, not found in the stone, so it isn't paid for in coins as well
  return { coins, gems };
}

/** The tallest stack of the child's own blocks. */
export function tallest(w: World): number {
  let best = 0;
  for (let x = 0; x < W; x++) for (let y = 1, run = 0; y < H; y++) { run = w.placed[idx(x, y)] && w.cells[idx(x, y)] !== B.Air ? run + 1 : 0; best = Math.max(best, run); }
  return best;
}
/** Stars for a snap: this visit's building, not everything that was ever there. */
export function snapStars(placed: number, colours: number, tall: number): 1 | 2 | 3 {
  if (placed >= 30 || (placed > 0 && tall >= 6)) return 3;
  return placed >= 12 || colours >= 3 ? 2 : 1;
}
