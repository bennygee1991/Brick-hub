/** Bolt's Big Rescue progress, saved per player in profile.games.bolt. */
import { commit } from '../../core/state';
import type { Profile } from '../../core/types';
import { LEVELS } from './levels';

export interface LevelProgress {
  done: boolean;
  /** Tinkerbot ids ever rescued in this level. */
  rescued: string[];
  gear: boolean;
  bestTime: number | null;
  bestStars: number;
}

export interface BoltProgress {
  levels: Record<string, LevelProgress>;
}

export function progress(p: Profile): BoltProgress {
  const raw = p.games.bolt as Partial<BoltProgress> | undefined;
  const prog: BoltProgress = { levels: { ...(raw?.levels ?? {}) } };
  p.games.bolt = prog;
  return prog;
}

export function levelProgress(p: Profile, id: string): LevelProgress {
  const prog = progress(p);
  return (prog.levels[id] ??= { done: false, rescued: [], gear: false, bestTime: null, bestStars: 0 });
}

/** A level is open when the one before it is done. */
export function isUnlocked(p: Profile, id: string): boolean {
  const i = LEVELS.findIndex((l) => l.id === id);
  if (i <= 0) return true;
  return levelProgress(p, LEVELS[i - 1].id).done;
}

export function totals(p: Profile): { stars: number; maxStars: number; gears: number; maxGears: number; rescued: string[] } {
  let stars = 0, gears = 0, maxStars = 0, maxGears = 0;
  const rescued: string[] = [];
  for (const l of LEVELS) {
    const lp = levelProgress(p, l.id);
    maxStars += l.boss ? 0 : 3;
    stars += lp.rescued.length;
    rescued.push(...lp.rescued);
    if (l.gear) { maxGears++; if (lp.gear) gears++; }
  }
  return { stars, maxStars, gears, maxGears, rescued };
}

export function save(): void { commit(); }
