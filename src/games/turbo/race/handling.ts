/**
 * Turbo Town handling: turns a vehicle's 1-5 stats (speed, acceleration,
 * handling, grip, off-road, weight) and its garage upgrades into the numbers
 * the physics uses. Pure maths, no Three.js, so it is easy to test.
 *
 * Every car can be a starter car: a starter runs at engine level 0 (a bit
 * down on power, as Ben asked). A car bought from the showroom arrives at
 * level 2 (stock). Garage upgrades go up to level 6.
 */
import type { Stats } from '../art/vehicles';

export const MAX_LEVEL = 6;
/** The level a car arrives at from the showroom. */
export const STOCK_LEVEL = 2;

/** Garage upgrade levels, each 0..6. */
export interface Tune { engine: number; tyres: number; steering: number }
export const STARTER_TUNE: Tune = { engine: 0, tyres: 0, steering: 0 };
export const STOCK_TUNE: Tune = { engine: STOCK_LEVEL, tyres: STOCK_LEVEL, steering: STOCK_LEVEL };

export interface Handling {
  /** Top speed on the road, m/s. */
  top: number;
  /** Pull away, m/s². */
  accel: number;
  /** Braking, m/s². */
  brake: number;
  /** Fastest reverse, m/s. */
  reverse: number;
  /** Turn rate at full lock, radians per second. */
  turn: number;
  /** How quickly sideways sliding dies away (higher = grippier). */
  grip: number;
  /** Sideways grip while drifting (low, so the car slides). */
  driftGrip: number;
  /** Off the road (grass, sand, snow): share of top speed kept, 0..1. */
  offroadTop: number;
  /** Off the road: share of grip kept, 0..1. */
  offroadGrip: number;
  /** For bumps between cars and against fences. */
  mass: number;
}

const clampLevel = (n: number) => Math.max(0, Math.min(MAX_LEVEL, Math.round(n)));
/** Level 0 is 88% of stock, level 2 is stock, level 6 is 112%. */
export const levelFactor = (level: number) => {
  const l = clampLevel(level);
  return l <= STOCK_LEVEL ? 0.88 + 0.06 * l : 1 + 0.03 * (l - STOCK_LEVEL);
};

export function handlingFor(s: Stats, tune: Tune = STOCK_TUNE): Handling {
  const eng = levelFactor(tune.engine), tyr = levelFactor(tune.tyres), str = levelFactor(tune.steering);
  return {
    top: (18 + s.speed * 2.6) * eng,
    accel: (6 + s.accel * 2.2) * eng,
    brake: 26 + s.grip * 2 - s.weight * 0.8,
    reverse: 8,
    turn: (1.55 + s.handling * 0.24) * str,
    grip: (5 + s.grip * 1.8) * tyr,
    driftGrip: 1.4 + s.handling * 0.22,
    offroadTop: Math.min(0.97, (0.5 + s.offroad * 0.09) * (0.97 + 0.03 * (tyr - 0.88) / 0.24)),
    offroadGrip: 0.55 + s.offroad * 0.08,
    mass: 1 + s.weight * 0.5,
  };
}

/**
 * One number for how strong a car is, used to match the rivals to the
 * player's car so races stay a challenge as the car gets better.
 */
export function powerRating(s: Stats, tune: Tune = STOCK_TUNE): number {
  const h = handlingFor(s, tune);
  // Mostly top speed, then acceleration and cornering
  return Math.round(h.top * 2 + h.accel * 1.2 + h.turn * 6 + h.grip * 0.8);
}

/**
 * Rivals: pick a tune for a rival car so its rating lands near the player's
 * (a touch either side, so some are faster and some slower).
 */
export function matchTune(rival: Stats, target: number): Tune {
  let best: Tune = STARTER_TUNE, bd = Infinity;
  for (let e = 0; e <= MAX_LEVEL; e++) for (let t = 0; t <= MAX_LEVEL; t++) {
    const tune = { engine: e, tyres: t, steering: t };
    const d = Math.abs(powerRating(rival, tune) - target);
    if (d < bd) { bd = d; best = tune; }
  }
  return best;
}

/** Weather on the track: how much grip is left, 0..1. */
export function weatherGrip(w: string): number {
  return ({ rain: 0.85, heavyrain: 0.76, snow: 0.74, wind: 0.95, fog: 0.97 } as Record<string, number>)[w] ?? 1;
}

/** Weather on the track: how well the brakes bite, 0..1 (wet roads take longer to stop). */
export function weatherBrake(w: string): number {
  return ({ rain: 0.82, heavyrain: 0.7, snow: 0.7 } as Record<string, number>)[w] ?? 1;
}

/** Drift charge levels for the mini-boost when a drift ends: seconds of boost. */
export function driftBoost(charge: number): { level: 0 | 1 | 2 | 3; time: number } {
  if (charge >= 2.4) return { level: 3, time: 1.5 };
  if (charge >= 1.5) return { level: 2, time: 1.0 };
  if (charge >= 0.7) return { level: 1, time: 0.55 };
  return { level: 0, time: 0 };
}
