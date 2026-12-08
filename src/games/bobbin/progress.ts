/** Bobbin progress, saved per player in profile.games.bobbin. */
import type { Profile } from '../../core/types';
import { WORLD1 } from './levels';
import type { OutfitId } from './outfits';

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
  levels: Record<string, BLevel>;
  /** Buttons to spend at Mrs Thimbleby's shop. */
  buttons: number;
  /** Every Button ever collected. */
  buttonsAll: number;
  outfit: OutfitId;
  owned: OutfitId[];
  seenIntro: boolean;
  seenFinale: boolean;
  /** Where Bobbin stands on the map. */
  at: string;
  /** The Hidden Glade has been found. */
  glade: boolean;
}

/** How many Dragon Coins each level holds. */
export const COINS_IN: Record<string, number> = { '1-1': 3, '1-2': 3, '1-3': 3, '1-4': 3, '1-g': 1, '1-f': 2 };
export const WORLD1_COINS = Object.values(COINS_IN).reduce((a, b) => a + b, 0);
/** Dragon Coins needed to cross the bridge out of World 1. */
export const WORLD1_GATE = 6;

export function progress(p: Profile): BobbinProgress {
  const raw = (p.games.bobbin ?? {}) as Partial<BobbinProgress>;
  const prog: BobbinProgress = {
    levels: { ...(raw.levels ?? {}) }, buttons: raw.buttons ?? 0, buttonsAll: raw.buttonsAll ?? 0, outfit: raw.outfit ?? 'classic',
    owned: raw.owned?.length ? [...raw.owned] : ['classic'], seenIntro: !!raw.seenIntro, seenFinale: !!raw.seenFinale, at: raw.at ?? '1-1', glade: !!raw.glade,
  };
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

const ORDER = ['1-1', '1-2', '1-3', '1-4', '1-f'];

export function isOpen(prog: BobbinProgress, id: string): boolean {
  if (id === '1-g') return prog.glade;
  const i = ORDER.indexOf(id);
  if (i <= 0) return i === 0;
  return levelProg(prog, ORDER[i - 1]).done;
}

export function totals(prog: BobbinProgress): { coins: number; pages: number; secrets: number } {
  let coins = 0, pages = 0, secrets = 0;
  for (const l of WORLD1) {
    const lp = prog.levels[l.id];
    if (!lp) continue;
    coins += lp.coins.filter(Boolean).length;
    if (lp.page) pages++;
    secrets += lp.secrets.length;
  }
  return { coins, pages, secrets };
}

/** The level after this one on the map path (the glade sits between 1-2 and 1-3). */
export function nextOnPath(id: string): string | null {
  const path = mapPath();
  const i = path.indexOf(id);
  return i >= 0 && i < path.length - 1 ? path[i + 1] : null;
}
export const mapPath = () => ['1-1', '1-2', '1-g', '1-3', '1-4', '1-f'];
