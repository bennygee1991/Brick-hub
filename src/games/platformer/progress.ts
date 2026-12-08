/** Bolt's Big Rescue progress, saved per player in profile.games.bolt. */
import { commit } from '../../core/state';
import type { Ghost } from '../../core/timing';
import type { Profile } from '../../core/types';
import { LEVELS } from './levels';

export interface LevelProgress {
  done: boolean;
  /** Tinkerbot ids ever rescued in this level. */
  rescued: string[];
  gear: boolean;
  bestTime: number | null;
  bestStars: number;
  /** Replay of this player's fastest run (see core/timing.ts). */
  ghost?: Ghost;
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

/**
 * The run to race in a level: the fastest ghost by anyone in the family.
 * `who` is the player's name when it isn't this player's own.
 */
export function ghostFor(me: Profile, players: Profile[], id: string): Ghost | null {
  let best: Ghost | null = null;
  for (const p of players) {
    const g = (p.games.bolt as BoltProgress | undefined)?.levels?.[id]?.ghost;
    if (!g || !Array.isArray(g.d) || !g.d.length) continue;
    if (!best || g.t < best.t) best = { ...g, who: p.id === me.id ? undefined : p.name };
  }
  return best;
}
