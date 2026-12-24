/**
 * What the game remembers for each child: their control stage, Toot's
 * helping mode, streaks, Coppers and the village goals. Kept behind a small
 * store so tests can use memory and the game can use the tablet's storage
 * (moving into the family profile with the grown-ups' screens in C6).
 */
import type { Profile } from '../data/schema';
import type { CameraMode } from '../scenes/view';
import { STARTER_CARS } from '../economy/rules';
import type { Look } from './yard';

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
  /** Parts bought for each engine, and how often each has been painted (the first is free). */
  parts: Record<string, string[]>;
  painted: Record<string, number>;
  station: string[];
  /** The camera view last used (save version 2). */
  camera: CameraMode;
  /** The control stage whose Driver's Cap has been given. */
  capSeen: number;
  /** Jobs left with Toot pointing, after moving up a stage. */
  tootJobs: number;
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
    owned: ['tank'], fleet: { ...STARTER_CARS }, engine: 'tank', consist: ['coach', 'open', 'open'], looks: {}, parts: {}, painted: {}, station: [], camera: 'chase',
    capSeen: profile.controlStage, tootJobs: 0,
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
    looks: { ...(raw.looks ?? {}) }, parts: { ...(raw.parts ?? {}) }, painted: { ...(raw.painted ?? {}) }, station: [...(raw.station ?? [])],
    camera: raw.camera && ['chase', 'cab', 'window', 'bird'].includes(raw.camera) ? raw.camera : 'chase',
    capSeen: typeof raw.capSeen === 'number' ? raw.capSeen : (raw.stage ?? fresh.stage), tootJobs: raw.tootJobs ?? 0,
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
  // The engine gets a little dustier with every job (it never slows it down)
  p.looks[p.engine] = { ...p.looks[p.engine], dust: Math.min(12, (p.looks[p.engine]?.dust ?? 0) + 1) };
  const guided = p.tootJobs > 0;
  if (guided) p.tootJobs--;
  let change: TootChange = null;
  if (r.careful) { p.carefulStreak++; p.missStreak = 0; } else { p.missStreak++; p.carefulStreak = 0; }
  if (!guided && p.toot === 'points' && p.carefulStreak >= TOOT_FADE_AFTER) { p.toot = 'on-request'; change = 'faded'; }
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
  // New buttons: Toot points again for the first three jobs
  p.toot = 'points';
  p.tootJobs = 3;
  return true;
}

/** A grown-up can always take a stage back. */
export function prevStage(p: CjProgress) {
  if (p.stage <= 1) return false;
  p.stage = (p.stage - 1) as 1 | 2;
  p.stageReady = false;
  p.goodAtStage = 0;
  // Moving up again later earns the cap again
  p.capSeen = Math.min(p.capSeen, p.stage);
  return true;
}
