/** Coins, scores and the play log, shared by every game. */
import { difficultyOf, type Difficulty } from './difficulty';
import { fam } from '../family/family';
import { balance, pay, purseOf, take, ukDay, type Payment, type Purse } from '../family/purse';
import { commit, requirePlayer } from './state';
import type { GameId, PlayLogEntry, Profile, ScoreEntry } from './types';

/** Opens the player's purse, changes it, and puts the total back on the player. */
function withPurse<T>(player: Profile, change: (u: Purse, device: string) => T): T {
  const device = fam().device;
  const u = purseOf(player, device);
  const r = change(u, device);
  player.purse = u;
  player.coins = balance(u);
  commit();
  return r;
}

/**
 * Pays town coins for something done, and returns what was really paid. With an `id`, a reward
 * is given once only, on any tablet. With a `dayCap`, one source gives no more than that in a
 * day (UK midnight to midnight). A reward that finds the day's limit reached can still be paid
 * another day.
 */
export function earn(player: Profile, o: Payment, now = new Date()): number {
  return withPurse(player, (u, device) => pay(u, device, ukDay(now), o));
}
/** Has this once-only reward been paid? */
export const hasEarned = (player: Profile, id: string): boolean => player.purse?.paid?.[id] !== undefined;

/** Coins from the runner's results card (or taken away, if negative, but never below nothing). */
export function addCoins(amount: number, player: Profile = requirePlayer()): number {
  const n = Math.round(amount);
  withPurse(player, (u, device) => { if (n >= 0) pay(u, device, '', { source: 'play', amount: n }); else take(u, device, Math.min(-n, balance(u))); });
  return player.coins;
}

export function spendCoins(amount: number, player: Profile = requirePlayer()): boolean {
  if (amount < 0 || player.coins < amount) return false;
  return withPurse(player, (u, device) => take(u, device, amount));
}

export interface ScoreInput {
  game: GameId;
  board: string;
  value: number;
  lowerIsBetter?: boolean;
  assist?: boolean;
  /** Defaults to the player's current difficulty. */
  difficulty?: Difficulty;
  date?: Date;
}

export interface ScoreResult {
  entry: ScoreEntry;
  /** True when this beats the player's own best on this board. */
  personalBest: boolean;
  previousBest: number | null;
}

const better = (a: number, b: number, lower: boolean) => (lower ? a < b : a > b);

export function bestScore(player: Profile, game: GameId, board: string): ScoreEntry | null {
  let best: ScoreEntry | null = null;
  for (const s of player.scores) {
    if (s.game !== game || s.board !== board) continue;
    if (!best || better(s.value, best.value, s.lowerIsBetter)) best = s;
  }
  return best;
}

/** Most entries a player keeps per board; the best is always kept. */
const KEEP_PER_BOARD = 20;

export function addScore(input: ScoreInput, player: Profile = requirePlayer()): ScoreResult {
  const entry: ScoreEntry = {
    game: input.game,
    board: input.board,
    value: input.value,
    lowerIsBetter: !!input.lowerIsBetter,
    assist: !!input.assist,
    difficulty: input.difficulty ?? difficultyOf(player),
    date: (input.date ?? new Date()).toISOString(),
  };
  const prev = bestScore(player, entry.game, entry.board);
  player.scores.push(entry);

  const same = player.scores.filter((s) => s.game === entry.game && s.board === entry.board);
  if (same.length > KEEP_PER_BOARD) {
    const best = bestScore(player, entry.game, entry.board)!;
    const drop = same.filter((s) => s !== best).sort((a, b) => a.date.localeCompare(b.date))[0];
    player.scores = player.scores.filter((s) => s !== drop);
  }
  commit();
  return {
    entry,
    personalBest: !prev || better(entry.value, prev.value, entry.lowerIsBetter),
    previousBest: prev?.value ?? null,
  };
}

export function logPlay(entry: PlayLogEntry, player: Profile = requirePlayer()): void {
  player.log.push(entry);
  if (player.log.length > 500) player.log.splice(0, player.log.length - 500);
  commit();
}

export function secondsPlayedOn(day: Date, player: Profile): number {
  const key = localDay(day);
  return player.log.filter((e) => localDay(new Date(e.start)) === key).reduce((n, e) => n + e.seconds, 0);
}

/** yyyy-mm-dd in the device's own time zone (the family's clock, not UTC). */
export function localDay(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}
