/**
 * What the arcade remembers (progress.arcade), and the sums behind it: scores, stars, plaques,
 * questions to try again, Penny Tokens and which rounds count. Nothing here draws anything.
 */
import { dayKey, progressFor, touchProgress, type ArcadeSave, type Child, type Ticket } from '../../family/family';
import { countRound } from '../practice';
import { starsFor, type Stars } from '../stars';
import { ROUND, isArcadeQ, pennys, sameQ, withId, type ArcadeQ, type CabinetId, type Mode } from './cabinets';

export type Score = ArcadeSave['scores'][string];
export interface ArcadeState extends Omit<ArcadeSave, 'misses'> { misses: ArcadeQ[] }
export const arcadeOf = (c: Child): ArcadeState => (progressFor(c.key).arcade ??= { scores: {}, misses: [] }) as unknown as ArcadeState;

/** At most this many questions wait in the Second-Go Claw. */
export const MAX_MISSES = 20;

/** Where a score is kept: one per cabinet and way of playing. */
export const scoreKey = (cab: CabinetId, mode: Mode, timed: boolean) => `${cab}:${mode}${timed ? ':timed' : ''}`;

/** The Hub's three stars. On the clock: ten right for two, and a new best or twenty for three. */
export function roundStars(o: { right: number; total: number; young: boolean; timed: boolean; isBest: boolean }): Stars {
  if (!o.timed) return starsFor(o.right, o.total, o.young);
  return o.isBest || o.right >= 20 ? 3 : o.right >= 10 ? 2 : 1;
}

/**
 * Records a round's score. Returns whether it is a new personal best, the
 * change since last time (null the first time), the best so far and the stars (which never go down).
 */
export function scoreRound(scores: Record<string, Score>, key: string, right: number, total: number, young = false): { isBest: boolean; first: boolean; change: number | null; best: number; stars: Stars } {
  const prev = scores[key];
  const acc = total ? Math.round((right / total) * 100) : 0;
  const best = Math.max(prev?.best ?? 0, right), isBest = !!prev && right > prev.best;
  const stars = roundStars({ right, total, young, timed: key.endsWith(':timed'), isBest });
  scores[key] = { best, last: right, plays: (prev?.plays ?? 0) + 1, acc, stars: Math.max(prev?.stars ?? 0, stars) };
  return { isBest, first: !prev, change: prev ? right - prev.last : null, best, stars };
}

const ofCabinet = (scores: Record<string, Score>, cab: CabinetId) => Object.entries(scores).filter(([k]) => k.startsWith(`${cab}:`)).map(([, s]) => s);
/** The most stars won at a cabinet, whichever way it was played. */
export const cabinetStars = (scores: Record<string, Score>, cab: CabinetId): number => Math.max(0, ...ofCabinet(scores, cab).map((s) => s.stars ?? 0));
export const cabinetPlays = (scores: Record<string, Score>, cab: CabinetId): number => ofCabinet(scores, cab).reduce((n, s) => n + s.plays, 0);

/** Plaques are for playing, however it went. */
export type Plaque = 'bronze' | 'silver' | 'gold';
export const PLAQUES: { id: Plaque; plays: number }[] = [{ id: 'gold', plays: 25 }, { id: 'silver', plays: 10 }, { id: 'bronze', plays: 3 }];
export const plaqueFor = (plays: number): Plaque | null => PLAQUES.find((p) => plays >= p.plays)?.id ?? null;

/** Adds a missed question to Try Again (no repeats, newest kept). */
export function addMiss(st: Pick<ArcadeState, 'misses'>, q: ArcadeQ): void {
  st.misses = [...st.misses.filter((m) => !sameQ(m, q)), withId(q)].slice(-MAX_MISSES);
}
export function clearMiss(st: Pick<ArcadeState, 'misses'>, q: ArcadeQ): void {
  st.misses = st.misses.filter((m) => !sameQ(m, q));
}
/** Saved questions as they should be: broken ones go, and older ones are told Penny's way and get an id. */
export const tidyMisses = (saved: unknown): ArcadeQ[] => (Array.isArray(saved) ? saved : []).filter(isArcadeQ).map((q) => withId(pennys(q)));

/** A round this long counts as one. Answers in shorter ones (a question or two from Try Again) add up to one. */
export const MIN_ROUND_FOR_CREDIT = 4;
export function creditRound(c: Child, answers: number): Ticket | null {
  if (answers >= MIN_ROUND_FOR_CREDIT) return countRound(c);
  const st = arcadeOf(c), n = (st.shortAnswers ?? 0) + answers;
  st.shortAnswers = n % MIN_ROUND_FOR_CREDIT;
  touchProgress(c.key);
  return n >= MIN_ROUND_FOR_CREDIT ? countRound(c) : null;
}

/** The best to show on a cabinet: from the longest untimed way it has been played, and out of how many. */
export function floorBest(scores: Record<string, Score>, cab: CabinetId): { key: string; best: number; out: number } | null {
  for (const mode of ['challenge', 'practice', 'warm'] as Mode[]) {
    const key = scoreKey(cab, mode, false);
    if (scores[key]) return { key, best: scores[key].best, out: ROUND[mode] };
  }
  return null;
}

// ---------------------------------------------------------------- Penny Tokens

/** After this many in a day the jar is full until tomorrow. */
export const DAY_TOKENS = 150;
/** Tokens for a child who already played before there were any. */
export const FOUND_TOKENS = 10;
/** One more token each time this many are right first time in a row. */
export const streakLength = (young: boolean): number => (young ? 3 : 5);

export const tokensOf = (c: Child): number => { const a = arcadeOf(c); return Math.max(0, (a.tokens ?? 0) - (a.spent ?? 0)); };
/** Adds tokens, up to the day's jar. Returns how many went in. */
export function earnTokens(c: Child, n: number, now = new Date()): number {
  const a = arcadeOf(c), day = dayKey(now);
  if (a.tokenDay?.day !== day) a.tokenDay = { day, n: 0 };
  const got = Math.max(0, Math.min(n, DAY_TOKENS - a.tokenDay.n));
  a.tokens = (a.tokens ?? 0) + got;
  a.tokenDay.n += got;
  if (got) touchProgress(c.key);
  return got;
}
export const jarFull = (c: Child, now = new Date()): boolean => { const d = arcadeOf(c).tokenDay; return d?.day === dayKey(now) && d.n >= DAY_TOKENS; };
/** The first time the arcade opens with tokens: a present for a child who has played already. Returns how many. */
export function findTokens(c: Child): number {
  const a = arcadeOf(c);
  if (a.tokens !== undefined) return 0;
  a.tokens = Object.keys(a.scores).length ? FOUND_TOKENS : 0;
  touchProgress(c.key);
  return a.tokens;
}
/** What one question pays: one for a right answer on the first or second try, and one more for a run of them. */
export const tokensFor = (o: { ok: boolean; tries: number; streak: number; young: boolean }): number =>
  (!o.ok || o.tries > 1 ? 0 : 1 + (o.tries === 0 && o.streak > 0 && o.streak % streakLength(o.young) === 0 ? 1 : 0));

/** The Token Pusher (Mixed Bag): what goes over the edge for the nth right answer of a round. Never chance. */
export const pushedOff = (nth: number): number => (nth % 4 === 0 ? 2 : 1);

/** Emptying the Second-Go Claw pays a bonus, once a day. */
export const EMPTIED_TOKENS = 5;
export function emptiedBonus(c: Child, now = new Date()): number {
  const st = arcadeOf(c), day = dayKey(now);
  if (st.emptied === day) return 0;
  st.emptied = day;
  return earnTokens(c, EMPTIED_TOKENS, now);
}

/** Kind words for the end of a round: about the child's own progress, never speed or anyone else. */
export function endLine(o: { right: number; total: number; isBest: boolean; first: boolean; change: number | null; young: boolean }): string {
  if (o.isBest) return o.young ? 'A new best! Brilliant!' : 'A new personal best! Brilliant!';
  if (o.total && o.right === o.total) return 'Every one right first time!';
  if (o.first) return o.young ? 'Well played! Can you beat it next time?' : 'Your first score here. Next time, try to beat it!';
  if (o.change !== null && o.change > 0) return `That's ${o.change} more than last time!`;
  if (o.change === 0) return 'The same as last time. Nice and steady!';
  return o.young ? 'Well played! Every go makes your brain stronger.' : 'Every go makes your brain stronger. Have a look at the ones to practise.';
}
