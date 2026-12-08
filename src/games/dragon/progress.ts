/** Dragon's Secret progress, saved per player in profile.games.dragon. */
import type { Tune } from '../../core/difficulty';
import type { Ghost } from '../../core/timing';
import type { Profile } from '../../core/types';
import { levelById, LEVELS, ORDER, PEAK, WORLDS } from './levels';

export type EndingId = 'wake' | 'secret' | 'golden';

export interface DLevel {
  done: boolean;
  scales: boolean[];
  shard: boolean;
  bestTime: number | null;
  ghost?: Ghost;
  /** Best time flying as Ember. */
  dragonTime?: number | null;
}

export interface DragonProgress {
  levels: Record<string, DLevel>;
  /** Lives left in each world ('1'..'6', and '7' for the mountain). */
  lives: Record<string, number>;
  /** Worlds whose Dragon Coin is home. */
  coins: number[];
  endings: EndingId[];
  /** All gems ever; every 100 is an extra life. */
  gems: number;
  seenIntro: boolean;
  /** Where the explorer stands on the map. */
  at: string;
  /** Play levels as Ember (after any ending). */
  asDragon: boolean;
}

export function progress(p: Profile): DragonProgress {
  const raw = (p.games.dragon ?? {}) as Partial<DragonProgress>;
  const prog: DragonProgress = {
    levels: { ...(raw.levels ?? {}) }, lives: { ...(raw.lives ?? {}) }, coins: [...(raw.coins ?? [])], endings: [...(raw.endings ?? [])],
    gems: raw.gems ?? 0, seenIntro: !!raw.seenIntro, at: raw.at ?? ORDER[0], asDragon: !!raw.asDragon,
  };
  p.games.dragon = prog;
  return prog;
}

export function levelProg(prog: DragonProgress, id: string): DLevel {
  const l = (prog.levels[id] ??= { done: false, scales: [false, false, false], shard: false, bestTime: null });
  if (!Array.isArray(l.scales) || l.scales.length !== 3) l.scales = [false, false, false];
  return l;
}

/** Lives a world starts with, by difficulty. */
export const startLives = (t: Tune): number => ({ easy: 8, normal: 5, hard: 4, expert: 3 }[t.id] ?? 5);

export function livesIn(prog: DragonProgress, world: number, t: Tune): number {
  const k = String(world);
  if (prog.lives[k] === undefined || prog.lives[k] <= 0) prog.lives[k] = startLives(t);
  return prog.lives[k];
}

export const hasCoin = (prog: DragonProgress, world: number) => prog.coins.includes(world);

/** A level is open when the one before it is done; the mountain needs all six coins. */
export function isOpen(prog: DragonProgress, id: string): boolean {
  if (id === PEAK) return WORLDS.every((w) => hasCoin(prog, w.n));
  const def = levelById(id);
  // A bonus level opens once its world's castle is beaten
  if (def?.bonus) return levelProg(prog, `${def.world}-3`).done;
  // Bonus levels are never in the way: the next world follows the castle
  const main = ORDER.filter((x) => !levelById(x)?.bonus);
  const i = main.indexOf(id);
  if (i <= 0) return true;
  return levelProg(prog, main[i - 1]).done;
}

export interface LoseResult { lives: number; gameOver: boolean; worldReset: boolean }

/**
 * One life gone. With none left: back to the start of the world's three
 * levels (unless its coin is already home), and the lives fill up again.
 */
export function loseLife(prog: DragonProgress, world: number, t: Tune): LoseResult {
  const k = String(world);
  const left = livesIn(prog, world, t) - 1;
  if (left > 0) { prog.lives[k] = left; return { lives: left, gameOver: false, worldReset: false }; }
  let worldReset = false;
  if (world <= 6 && !hasCoin(prog, world)) {
    for (const l of LEVELS.filter((l) => l.world === world)) levelProg(prog, l.id).done = false;
    prog.at = `${world}-1`;
    worldReset = true;
  }
  prog.lives[k] = startLives(t);
  return { lives: prog.lives[k], gameOver: true, worldReset };
}

/** Gems add up; every 100 gives an extra life in this world. Returns lives gained. */
export function addGems(prog: DragonProgress, world: number, n: number, t: Tune): number {
  const before = Math.floor(prog.gems / 100);
  prog.gems += n;
  const gained = Math.floor(prog.gems / 100) - before;
  if (gained > 0) prog.lives[String(world)] = Math.min(99, livesIn(prog, world, t) + gained);
  return gained;
}

export const SCALE_LEVELS = LEVELS.filter((l) => !l.castle);
export const MAX_SCALES = SCALE_LEVELS.length * 3;

export function totals(prog: DragonProgress): { scales: number; shards: number; coins: number } {
  let scales = 0, shards = 0;
  for (const l of SCALE_LEVELS) { const lp = levelProg(prog, l.id); scales += lp.scales.filter(Boolean).length; }
  for (const l of LEVELS) if (levelProg(prog, l.id).shard) shards++;
  return { scales, shards, coins: prog.coins.length };
}

/** Which ending the mountain gives: all Star Shards reveal the secret; every scale too is golden. */
export function endingFor(prog: DragonProgress): EndingId {
  const t = totals(prog);
  if (t.shards >= 6 && t.scales >= MAX_SCALES) return 'golden';
  if (t.shards >= 6) return 'secret';
  return 'wake';
}
