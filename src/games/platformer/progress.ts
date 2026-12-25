/** Bolt's Big Rescue progress, saved per player in profile.games.bolt. */
import { boltV2, latestVersion } from '../../core/migrate';
import { commit } from '../../core/state';
import type { Ghost } from '../../core/timing';
import type { Profile } from '../../core/types';
import { ALL_LEVELS, levelBefore, levelById, worldLevels, worldOf, WORLDS, type LevelDef } from './levels';

export interface LevelProgress {
  done: boolean;
  /** Tinkerbot ids ever rescued in this level. */
  rescued: string[];
  gear: boolean;
  bestTime: number | null;
  bestStars: number;
  /** Replay of this player's fastest run (see core/timing.ts). */
  ghost?: Ghost;
  /** Extra things to go for: every bolt, a quick run, no bumps. */
  badges?: { bolts?: boolean; speedy?: boolean; nobump?: boolean };
  bestBolts?: number;
  /** Its Silly Switch has been found. */
  silly?: boolean;
}

export interface BoltProgress {
  levels: Record<string, LevelProgress>;
  /** Made at Granny Sprocket's bench, and the ones switched on. */
  gadgets: { built: string[]; on: string[] };
  looks: { paint: string; hat: string | null; owned: string[] };
  /** Tinkerbots looked at in the Bot Book. */
  stickers: string[];
  seen: { worldIntro: string[]; bonkPractice: boolean; /** How many of Pip's jokes have been told. */ jokes?: number };
}

export function progress(p: Profile): BoltProgress {
  const raw = p.games.bolt as Partial<BoltProgress> | undefined;
  if (raw?.levels && raw.gadgets && raw.looks && raw.stickers && raw.seen) return raw as BoltProgress;
  if (!raw) p.saveV = { ...p.saveV, bolt: latestVersion('bolt') };
  return (p.games.bolt = boltV2(raw ?? {})) as BoltProgress;
}

export function levelProgress(p: Profile, id: string): LevelProgress {
  const prog = progress(p);
  return (prog.levels[id] ??= { done: false, rescued: [], gear: false, bestTime: null, bestStars: 0 });
}

/** Golden Gears found in one world's own three levels: they open its Gear Door. */
export const gearsIn = (p: Profile, world: string): number => WORLDS.find((x) => x.id === world)?.levels.filter((l) => levelProgress(p, l.id).gear).length ?? 0;

/**
 * A level is open when the one before it is done; a world, when the world before is finished; a
 * bonus level, when its world's three gears are found. Once played, never locked again.
 */
export function isUnlocked(p: Profile, id: string): boolean {
  const w = worldOf(id);
  if (w?.bonus?.id === id) return gearsIn(p, w.id) >= 3 || levelProgress(p, id).done;
  const before = levelBefore(id);
  return !before || levelProgress(p, before.id).done || levelProgress(p, id).done;
}

/** A world is finished when its boss is beaten (or every level, while it has no boss yet). */
export function worldDone(p: Profile, world: string): boolean {
  const w = WORLDS.find((x) => x.id === world);
  return !!w && (w.boss ? [w.boss] : worldLevels(w)).every((l) => levelProgress(p, l.id).done);
}

/** Golden Gears found, ever. They are never spent. */
export const gearsTotal = (p: Profile): number => Object.values(progress(p).levels).filter((l) => l.gear).length;

export function totals(p: Profile): { stars: number; maxStars: number; gears: number; maxGears: number; rescued: string[] } {
  let stars = 0, gears = 0, maxStars = 0, maxGears = 0;
  const rescued: string[] = [];
  for (const l of ALL_LEVELS) {
    const lp = levelProgress(p, l.id);
    maxStars += l.tinkerbots.length;
    stars += lp.rescued.length;
    rescued.push(...lp.rescued);
    if (l.gear) { maxGears++; if (lp.gear) gears++; }
  }
  return { stars, maxStars, gears, maxGears, rescued };
}

export function save(): void { commit(); }

export type Badge = 'bolts' | 'speedy' | 'nobump';
/** Which badges a run wins. On Easy nothing can hurt, so No Bumps is for Normal and up. */
export function badgesFor(l: LevelDef, run: { placed: number; time: number; heartsLost: number; /** Had a ride in Pip's Bubble Lift. */ lifted?: boolean }, easy: boolean): Badge[] {
  if (l.boss) return [];
  return [
    ...(l.bolts.length && run.placed >= l.bolts.length ? ['bolts' as const] : []),
    ...(l.pipTime && run.time < l.pipTime && !run.lifted ? ['speedy' as const] : []),
    ...(!easy && !run.heartsLost ? ['nobump' as const] : []),
  ];
}
/** Keeps them, and gives the ones that are new. A badge is never lost. */
export function winBadges(p: Profile, id: string, won: Badge[]): Badge[] {
  const lp = levelProgress(p, id), fresh = won.filter((b) => !lp.badges?.[b]);
  if (fresh.length) { lp.badges = { ...lp.badges, ...Object.fromEntries(fresh.map((b) => [b, true])) }; commit(); }
  return fresh;
}
export const allBadges = (p: Profile, id: string): boolean => { const b = levelProgress(p, id).badges; return !!(levelById(id) && b?.bolts && b.speedy && b.nobump); };

/** Whoever in the family is quickest at a level, and their time. */
export function familyBest(players: Profile[], id: string): { who: Profile; t: number } | null {
  let best: { who: Profile; t: number } | null = null;
  for (const who of players) {
    const t = (who.games.bolt as BoltProgress | undefined)?.levels?.[id]?.bestTime;
    if (typeof t === 'number' && (!best || t < best.t)) best = { who, t };
  }
  return best;
}

/**
 * The run to race in a level: the fastest ghost by anyone in the family.
 * `who` is the player's name when it isn't this player's own.
 */
export function ghostFor(me: Profile, players: Profile[], id: string): (Ghost & { paint?: string }) | null {
  let best: (Ghost & { paint?: string }) | null = null;
  for (const p of players) {
    const g = (p.games.bolt as BoltProgress | undefined)?.levels?.[id]?.ghost;
    if (!g || !Array.isArray(g.d) || !g.d.length) continue;
    if (!best || g.t < best.t) {
      const paint = (p.games.bolt as Partial<BoltProgress>).looks?.paint;
      best = { ...g, who: p.id === me.id ? undefined : p.name, ...(paint && paint !== 'blue' && { paint }) };
    }
  }
  return best;
}
