/** Bobbin progress, saved per player in profile.games.bobbin. The order of the levels is in worlds.ts. */
import type { Profile } from '../../core/types';
import type { OutfitId } from './outfits';
import { ALL_COINS, COINS_IN, COMING, WORLDS, worldOfLevel } from './worlds';

export { ALL_COINS, COINS_IN };

export interface BLevel {
  done: boolean;
  /** Dragon Coins found, by index. */
  coins: boolean[];
  page: boolean;
  /** Secrets found (ids). */
  secrets: string[];
  bestTime: number | null;
}

export interface BobbinProgress {
  version: 2;
  levels: Record<string, BLevel>;
  /** Buttons to spend at Mrs Thimbleby's shop. */
  buttons: number;
  /** Every Button ever collected. */
  buttonsAll: number;
  outfit: OutfitId;
  owned: OutfitId[];
  seenIntro: boolean;
  /** Where Bobbin stands on the map. */
  at: string;
  /** Each world: has had its welcome, and has been completed. */
  worlds: Record<number, { seenWelcome: boolean; done: boolean }>;
  /** Hidden levels that have been found. */
  found: Record<string, boolean>;
  door: { opened: boolean; flown: boolean };
  /** Lanterns lit in each level of the Rooftops. */
  lanterns: Record<string, number>;
  /** Buttons already collected in each level, by their place in the map: those are ghosts next time. */
  buttonsTaken: Record<string, number[]>;
  /** Seconds spent gliding, ever: after half a minute the reminder stops. */
  glideSeconds?: number;
  /** The pause card's switches. Not chosen yet: on for Easy, off for everyone else. */
  bigButtons?: boolean;
  calmCamera?: boolean;
  /** The first version's flags. Still kept, and still believed: a tablet that has not updated yet may send them. */
  glade?: boolean;
  seenFinale?: boolean;
  seenWood?: boolean;
}

export function progress(p: Profile): BobbinProgress {
  const raw = (p.games.bobbin ?? {}) as Partial<BobbinProgress>;
  const w = (n: number) => ({ seenWelcome: !!raw.worlds?.[n]?.seenWelcome, done: !!raw.worlds?.[n]?.done });
  const prog: BobbinProgress = {
    ...raw, version: 2,
    levels: { ...(raw.levels ?? {}) }, buttons: raw.buttons ?? 0, buttonsAll: raw.buttonsAll ?? 0, outfit: raw.outfit ?? 'classic',
    owned: raw.owned?.length ? [...raw.owned] : ['classic'], seenIntro: !!raw.seenIntro, at: raw.at ?? '1-1',
    worlds: Object.fromEntries([1, 2, 3, 4].map((n) => [n, w(n)])), found: { ...(raw.found ?? {}) },
    door: { opened: !!raw.door?.opened, flown: !!raw.door?.flown }, lanterns: { ...(raw.lanterns ?? {}) }, buttonsTaken: { ...(raw.buttonsTaken ?? {}) },
  };
  if (raw.glade) prog.found['1-g'] = true;
  if (raw.seenFinale) prog.worlds[1].done = true;
  if (raw.seenWood) prog.worlds[2].seenWelcome = true;
  if (raw.version !== 2 && raw.levels?.['2-3']?.done) prog.worlds[2].done = true;
  p.games.bobbin = prog;
  return prog;
}

export function levelProg(prog: BobbinProgress, id: string): BLevel {
  const n = COINS_IN[id] ?? 3;
  const l = (prog.levels[id] ??= { done: false, coins: Array(n).fill(false), page: false, secrets: [], bestTime: null });
  if (!Array.isArray(l.coins) || l.coins.length !== n) l.coins = Array.from({ length: n }, (_, i) => !!l.coins?.[i]);
  if (!Array.isArray(l.secrets)) l.secrets = [];
  return l;
}

const done = (prog: BobbinProgress, id: string) => !!prog.levels[id]?.done;

/** Is the bridge into a world down? It needs that world's number of Dragon Coins. */
export const bridgeOpen = (prog: BobbinProgress, n: number) => totals(prog).coins >= gateOf(n);
/** Dragon Coins the bridge into a world needs. */
export const gateOf = (n: number): number => [...WORLDS, ...COMING].find((w) => w.n === n)?.gate ?? 0;

export function isOpen(prog: BobbinProgress, id: string): boolean {
  const w = worldOfLevel(id);
  if (!w) return false;
  if (w.hidden.includes(id)) return !!prog.found[id];
  const path = w.levels.filter((l) => !w.hidden.includes(l)), i = path.indexOf(id);
  if (i > 0) return done(prog, path[i - 1]);
  const before = WORLDS.find((x) => x.n === w.n - 1);
  return !before || (done(prog, before.finale) && bridgeOpen(prog, w.n));
}

export function totals(prog: BobbinProgress): { coins: number; pages: number; secrets: number } {
  let coins = 0, pages = 0, secrets = 0;
  for (const id of mapPath()) {
    const lp = prog.levels[id];
    if (!lp) continue;
    coins += lp.coins.filter(Boolean).length;
    if (lp.page) pages++;
    secrets += lp.secrets.length;
  }
  return { coins, pages, secrets };
}

/** Every level in the order Bobbin walks past them. */
export const mapPath = (): string[] => WORLDS.flatMap((w) => w.levels);

/** The level after this one on the map path (the glade sits between 1-2 and 1-3). */
export function nextOnPath(id: string): string | null {
  const path = mapPath(), i = path.indexOf(id);
  return i >= 0 && i < path.length - 1 ? path[i + 1] : null;
}
