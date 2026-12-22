/** Dragon's Secret progress, saved per player in profile.games.dragon. */
import type { Tune } from '../../core/difficulty';
import { dragonV2, latestVersion } from '../../core/migrate';
import type { Ghost } from '../../core/timing';
import type { Profile } from '../../core/types';
import { levelById, LEVELS, ORDER, PEAK, WORLDS, type BossId, type LevelDef } from './levels';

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
  /** From before version 2, when each world had lives. Never read. */
  lives?: Record<string, number>;
  /** Worlds whose Dragon Coin is home. */
  coins: number[];
  endings: EndingId[];
  /** All gems ever. */
  gems: number;
  seenIntro: boolean;
  /** Where the explorer stands on the map. */
  at: string;
  /** Play levels as Ember (after any ending). */
  asDragon: boolean;
  /** The stopwatch and the family ghost. Until it is chosen, on for Hard and Expert. */
  race?: boolean;
  /** Flicker the firefly shows where things are. */
  hints: boolean;
  lair: { owned: string[]; placed: Record<string, string>; seenKeepers: BossId[] };
  /** By level id. */
  stamps: Record<string, string[]>;
  lanterns: Record<string, { done: boolean; stars: number; best: number | null }>;
  stickers: string[];
  wardrobe: { hat: string; scarf: string; coat: string };
}

const table = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const LISTS = ['coins', 'endings', 'stickers'] as const, TABLES = ['levels', 'lair', 'stamps', 'lanterns', 'wardrobe'] as const;

/** Any save, however old or odd, as one that can be played. Never changes the one passed in. */
export function migrate(raw: unknown): DragonProgress {
  const old: Record<string, unknown> = table(raw) ? { ...raw } : {};
  for (const k of LISTS) if (!Array.isArray(old[k])) old[k] = [];
  for (const k of TABLES) if (!table(old[k])) old[k] = {};
  old.levels = Object.fromEntries(Object.entries(old.levels as object).filter(([, l]) => table(l)));
  const p = dragonV2(old) as DragonProgress & Record<string, unknown>;
  for (const k of ['owned', 'seenKeepers'] as const) if (!Array.isArray(p.lair[k])) p.lair[k] = [];
  if (!table(p.lair.placed)) p.lair.placed = {};
  return { ...p, gems: Number.isFinite(p.gems) ? p.gems : 0, seenIntro: !!p.seenIntro, at: typeof p.at === 'string' ? p.at : ORDER[0], asDragon: !!p.asDragon };
}

export function progress(p: Profile): DragonProgress {
  if (!p.games.dragon) p.saveV = { ...p.saveV, dragon: latestVersion('dragon') };
  return (p.games.dragon = migrate(p.games.dragon)) as DragonProgress;
}

const blank = (): DLevel => ({ done: false, scales: [false, false, false], shard: false, bestTime: null });
const okScales = (l: DLevel) => Array.isArray(l.scales) && l.scales.length === 3;

/** What has been won in a level, to look at only: a level never played is not written into the save. */
export function peekLevel(prog: DragonProgress, id: string): Readonly<DLevel> {
  const l = prog.levels[id];
  return !l ? blank() : okScales(l) ? l : { ...l, scales: [false, false, false] };
}

/** A level's record, to write in. */
export function levelProg(prog: DragonProgress, id: string): DLevel {
  const l = (prog.levels[id] ??= blank());
  if (!okScales(l)) l.scales = [false, false, false];
  return l;
}

/**
 * Puffs: how many times Wren may go "poof" in one go at a level. Only on Hard and Expert, and
 * running out only starts that level again. Easy and Normal have no limit (null).
 */
export const levelPuffs = (t: Tune): number | null => ({ hard: 5, expert: 3 } as Partial<Record<string, number>>)[t.id] ?? null;

/** The stopwatch and ghosts: what was chosen on the map, else on for Hard and Expert. */
export const racing = (prog: DragonProgress, t: Tune): boolean => prog.race ?? (t.id === 'hard' || t.id === 'expert');

/** One poof. It never touches anything saved. */
export function spendPuff(left: number | null): { left: number | null; out: boolean } {
  if (left === null) return { left, out: false };
  return { left: Math.max(0, left - 1), out: left <= 1 };
}

export const hasCoin = (prog: DragonProgress, world: number) => prog.coins.includes(world);

/** A level is open when the one before it is done; the mountain needs all six coins. */
export function isOpen(prog: DragonProgress, id: string): boolean {
  if (id === PEAK) return WORLDS.every((w) => hasCoin(prog, w.n));
  const def = levelById(id);
  // A bonus level opens once its world's castle is beaten
  if (def?.bonus) return peekLevel(prog, `${def.world}-3`).done;
  // Bonus levels are never in the way: the next world follows the castle
  const main = ORDER.filter((x) => !levelById(x)?.bonus);
  const i = main.indexOf(id);
  if (i <= 0) return true;
  return peekLevel(prog, main[i - 1]).done;
}

/** The next level along the main path, if it is open. Bonus levels are never next. Otherwise, stay. */
export function nextMainLevel(prog: DragonProgress, id: string): string {
  const next = ORDER.slice(ORDER.indexOf(id) + 1).find((x) => !levelById(x)?.bonus);
  return next && isOpen(prog, next) ? next : id;
}

/** What a level that isn't open yet is waiting for. Read aloud. */
export const lockedText = (def: LevelDef): string => (def.id === PEAK ? 'Ember Mountain needs all 6 Dragon Coins' : def.bonus ? 'Beat the castle Keeper to open this bonus level!' : 'Finish the level before this one first!');

export const SCALE_LEVELS = LEVELS.filter((l) => !l.castle);
export const MAX_SCALES = SCALE_LEVELS.length * 3;

export function totals(prog: DragonProgress): { scales: number; shards: number; coins: number } {
  let scales = 0, shards = 0;
  for (const l of SCALE_LEVELS) scales += peekLevel(prog, l.id).scales.filter(Boolean).length;
  for (const l of LEVELS) if (peekLevel(prog, l.id).shard) shards++;
  return { scales, shards, coins: prog.coins.length };
}

/** Which ending the mountain gives: all Star Shards reveal the secret; every scale too is golden. */
export function endingFor(prog: DragonProgress): EndingId {
  const t = totals(prog);
  if (t.shards >= 6 && t.scales >= MAX_SCALES) return 'golden';
  if (t.shards >= 6) return 'secret';
  return 'wake';
}
