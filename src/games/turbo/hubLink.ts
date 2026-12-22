/**
 * Turbo Town's line back to Brick Town: town events (new things in the village),
 * the Town Hall boards, and Brick Town coins for the stars won this visit.
 * Turbo coins are separate and stay in the wallet (economy/bank.ts).
 */
import type { GameResult } from '../../core/game';
import { addScore } from '../../core/rewards';
import { town } from '../../core/town';
import type { Profile } from '../../core/types';
import type { Medal, Trophy } from './economy/rules';

/** The most Brick Town coins one visit can pay. */
export const VISIT_COINS = 15;

export interface RaceDone {
  track: string;
  layout: string;
  /** The fastest lap, in seconds. */
  lap: number;
  /** Where you came; left out for a time trial. */
  place?: number;
  medal?: Medal;
}
/** Finishing is always worth a star: three for a win or a gold, two for the podium or a silver. */
export function starsFor(r: Pick<RaceDone, 'place' | 'medal'>): 1 | 2 | 3 {
  if (r.place !== undefined) return r.place === 1 ? 3 : r.place <= 3 ? 2 : 1;
  return r.medal === 'gold' ? 3 : r.medal === 'silver' ? 2 : 1;
}

export interface HubLink {
  /** A car chosen or bought. */
  carChosen(): void;
  /** Someone who had a car before Brick Town was told about it. */
  alreadyHasCar(): void;
  raceFinished(r: RaceDone): void;
  cupWon(cupId: string, trophy: Trophy): void;
  /** A chase won; `time` only when it was timed. */
  chaseWon(time?: number): void;
  /** A chase played again, for the best-time board. */
  chaseTime(time: number): void;
  starsEarned(n: number): void;
  /** What this visit was worth, once. Null when nothing was finished, or it has been given out. */
  trip(): GameResult | null;
}

export function hubLink(profile: Profile, assist = false): HubLink {
  let stars = 0;
  const report = (event: string, data?: Record<string, unknown>) => town.report({ game: 'turbo', event, ...(data ? { data } : {}) }, profile);
  const link: HubLink = {
    carChosen: () => report('car_built'),
    alreadyHasCar() { if (!town.count('turbo', 'car_built', profile)) report('car_built'); },
    raceFinished(r) {
      report('race_finished', { track: r.track });
      if (r.place === 1) report('race_won', { track: r.track });
      if (r.layout === 'standard' && Number.isFinite(r.lap) && r.lap > 0) addScore({ game: 'turbo', board: `turbo-${r.track}-lap`, value: Math.round(r.lap * 1000) / 1000, lowerIsBetter: true, assist }, profile);
      link.starsEarned(starsFor(r));
    },
    cupWon(cupId, trophy) {
      report('cup_won', { cup: cupId, trophy });
      addScore({ game: 'turbo', board: 'turbo-cup-wins', value: town.count('turbo', 'cup_won', profile), lowerIsBetter: false, assist }, profile);
    },
    chaseWon(time) {
      report('chase_won');
      if (time) link.chaseTime(time);
    },
    chaseTime(time) { addScore({ game: 'turbo', board: 'turbo-chase', value: Math.round(time * 1000) / 1000, lowerIsBetter: true, assist }, profile); },
    starsEarned(n) { stars += Math.max(0, n); },
    trip() {
      if (!stars) return null;
      const got = stars;
      stars = 0;
      return { stars: Math.min(3, got), coins: Math.min(VISIT_COINS, got), headline: got >= 3 ? 'Brilliant driving!' : 'Good driving!' };
    },
  };
  return link;
}
