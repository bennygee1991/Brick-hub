/**
 * What the game remembers for each child: their control stage, Toot's
 * helping mode, streaks, Coppers and the village goals. Kept behind a small
 * store so tests can use memory and the game can use the tablet's storage
 * (moving into the family profile with the grown-ups' screens in C6).
 */
import type { Profile } from '../data/schema';
import type { CameraMode } from '../scenes/view';
import type { Look, StationId, UpgradeId } from './yard';

export type TootMode = 'points' | 'on-request' | 'off';

export interface CjProgress {
  version: 1;
  stage: 1 | 2 | 3;
  toot: TootMode;
  /** Careful-driver stars in a row, and jobs in a row without one. */
  carefulStreak: number;
  missStreak: number;
  /** Good jobs at this stage (stage moves on with these plus a grown-up's OK). */
  goodAtStage: number;
  stageReady: boolean;
  coppers: number;
  jobsDone: number;
  stars: number;
  /** Village goals: how much has been delivered, and which are built. */
  goals: Record<string, number>;
  built: string[];
  /** The Train Yard and Engine Shed (C5): engines owned, cars owned (how many of each), what is driven and hooked on. */
  owned: string[];
  fleet: Record<string, number>;
  engine: string;
  consist: string[];
  looks: Record<string, Partial<Look>>;
  upgrades: Record<string, UpgradeId[]>;
  station: StationId[];
  /** The camera view last used (save version 2). */
  camera: CameraMode;
}

export interface Store { load(): unknown; save(p: CjProgress): void }

export const memoryStore = (start?: CjProgress): Store => {
  let v: unknown = start ? JSON.parse(JSON.stringify(start)) : null;
  return { load: () => v, save: (p) => { v = JSON.parse(JSON.stringify(p)); } };
};

export const localStore = (key: string): Store => ({
  load: () => { try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return null; } },
  save: (p) => { try { localStorage.setItem(key, JSON.stringify(p)); } catch { /* full or private */ } },
});

/** Toot steps back after this many careful-driver stars in a row... */
export const TOOT_FADE_AFTER = 5;
/** ...and comes back by himself after this many jobs in a row without one. */
export const TOOT_RETURN_AFTER = 3;
/** Good jobs before a stage can move on (a grown-up still has to say OK). */
export const STAGE_READY_AFTER = 5;

export function freshProgress(profile: Profile): CjProgress {
  return {
    version: 1, stage: profile.controlStage as 1 | 2 | 3, toot: profile.toot, carefulStreak: 0, missStreak: 0,
    goodAtStage: 0, stageReady: false, coppers: 0, jobsDone: 0, stars: 0, goals: {}, built: [],
    owned: ['tank'], fleet: { coach: 1, open: 2 }, engine: 'tank', consist: ['coach', 'open', 'open'], looks: {}, upgrades: {}, station: [], camera: 'chase',
  };
}

export function loadProgress(store: Store, profile: Profile): CjProgress {
  const raw = store.load() as Partial<CjProgress> | null;
  if (!raw || raw.version !== 1) return freshProgress(profile);
  const fresh = freshProgress(profile);
  const owned = Array.isArray(raw.owned) && raw.owned.length ? raw.owned.filter((t) => typeof t === 'string') : fresh.owned;
  return {
    ...fresh, ...raw, goals: { ...(raw.goals ?? {}) }, built: [...(raw.built ?? [])],
    owned: [...owned], fleet: { ...(raw.fleet ?? fresh.fleet) }, engine: owned.includes(raw.engine ?? '') ? raw.engine! : owned[0],
    consist: Array.isArray(raw.consist) && raw.consist.length ? [...raw.consist] : fresh.consist,
    looks: { ...(raw.looks ?? {}) }, upgrades: { ...(raw.upgrades ?? {}) }, station: [...(raw.station ?? [])],
    camera: raw.camera && ['chase', 'cab', 'window', 'bird'].includes(raw.camera) ? raw.camera : 'chase',
  };
}

export type TootChange = 'faded' | 'returned' | null;

/**
 * After a job: update the streaks and Toot. A job is "good" when it ended
 * in the stopping zone and carefully.
 */
export function recordJob(p: CjProgress, r: { careful: boolean; inZone: boolean; stars: number }): TootChange {
  p.jobsDone++;
  p.stars += r.stars;
  let change: TootChange = null;
  if (r.careful) { p.carefulStreak++; p.missStreak = 0; } else { p.missStreak++; p.carefulStreak = 0; }
  if (p.toot === 'points' && p.carefulStreak >= TOOT_FADE_AFTER) { p.toot = 'on-request'; change = 'faded'; }
  else if (p.toot === 'on-request' && p.missStreak >= TOOT_RETURN_AFTER) { p.toot = 'points'; p.missStreak = 0; change = 'returned'; }
  if (r.careful && r.inZone) p.goodAtStage++;
  if (p.stage < 3 && p.goodAtStage >= STAGE_READY_AFTER) p.stageReady = true;
  return change;
}

/** A grown-up said OK: move to the next control stage. */
export function nextStage(p: CjProgress) {
  if (!p.stageReady || p.stage >= 3) return false;
  p.stage = (p.stage + 1) as 2 | 3;
  p.stageReady = false;
  p.goodAtStage = 0;
  return true;
}
