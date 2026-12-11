/**
 * Computer drivers for Turbo Town races. Each one drives a real Kart with the
 * same physics as the player, tuned to match the player's car, so it's a fair
 * race whatever you drive. They pick a lane, slow for corners, pass each
 * other, use their boost on straights, and ease off a little when far ahead
 * of the player (or push a little when far behind) so races stay close.
 * They're always shown as computer drivers.
 */
import { VEHICLES } from '../art/vehicles';
import { MAX_LEVEL, matchTune, powerRating, type Tune } from './handling';
import { Kart, NO_INPUT, type DriveInput } from './kart';
import { LapCounter, type TrackSense } from './trackSense';

/** Original names for the computer drivers, one per car. */
export const RIVAL_NAMES: Record<string, string> = {
  zoomer: 'Flick', pocketgp: 'Pip', pebble: 'Bobbi', dustdevil: 'Fizz', stomper: 'Rory',
  rallyroo: 'Kip', rumblerod: 'Tigs', cometjet: 'Pingo', vroom: 'Luna', brickdigger: 'Cog',
};

export type RivalLevel = 'easy' | 'normal' | 'hard' | 'expert';
/** How close to their best each level of computer driver goes. */
export const RIVAL_PACE: Record<RivalLevel, number> = { easy: 0.8, normal: 0.88, hard: 0.95, expert: 1 };

export interface Racer {
  name: string;
  car: string;
  kart: Kart;
  laps: LapCounter;
  /** Finishing time (race clock), once finished. */
  finish: number | null;
  computer: boolean;
}

export class Rival implements Racer {
  finish: number | null = null;
  readonly computer = true;
  kart: Kart;
  laps!: LapCounter;
  /** Lane across the track, -1 (left edge) to 1 (right edge), and where it's heading. */
  private lane: number;
  private laneTo: number;
  private laneT = 0;
  private pace: number;
  private boostWait: number;

  constructor(public name: string, public car: string, tune: Tune, pace: number, private rnd: () => number) {
    const v = VEHICLES.find((x) => x.id === car)!;
    this.kart = new Kart(v.stats, tune);
    this.pace = pace * (0.97 + rnd() * 0.06);
    this.lane = this.laneTo = (rnd() - 0.5) * 0.6;
    this.boostWait = 3 + rnd() * 4;
  }

  start(sense: TrackSense, x: number, z: number, h: number, laps: number) {
    this.kart.place(x, z, h, sense);
    this.laps = new LapCounter(sense, this.kart.spot!.along, laps);
  }

  /**
   * What to press this step. `others` are every other car (to pass them);
   * `lead` is how far ahead of the player this car is round the race, in metres.
   */
  drive(sense: TrackSense, dt: number, others: Kart[], lead: number): DriveInput {
    const k = this.kart, sm = sense.samples, n = sm.length;
    if (!k.spot) return NO_INPUT;
    const i = k.spot.i, w = sense.def.width;

    // Change lane now and then, and to get past a car just ahead in the same lane
    this.laneT -= dt;
    if (this.laneT <= 0) { this.laneTo = (this.rnd() - 0.5) * 0.9; this.laneT = 2 + this.rnd() * 3; }
    const fx = Math.sin(k.h), fz = Math.cos(k.h);
    for (const o of others) {
      const dx = o.x - k.x, dz = o.z - k.z, ahead = dx * fx + dz * fz, side = dx * fz - dz * fx;
      if (ahead > 0 && ahead < 10 && Math.abs(side) < 2.4) { this.laneTo = side > 0 ? -0.55 : 0.55; this.laneT = 1.5; }
    }
    this.lane += Math.max(-dt * 0.5, Math.min(dt * 0.5, this.laneTo - this.lane));

    // Aim at a point ahead on the chosen lane
    const look = sm[(i + 5 + Math.round(k.speed * 0.35)) % n];
    const half = w / 2 - 2.2;
    const tx = look.x - look.tz * this.lane * half, tz = look.z + look.tx * this.lane * half;
    const want = Math.atan2(tx - k.x, tz - k.z);
    const diff = Math.atan2(Math.sin(want - k.h), Math.cos(want - k.h));
    const steer = Math.max(-1, Math.min(1, -diff * 2.6));

    // Slow for the bend coming up: the sharper it is, the slower
    let bend = 0;
    const reach = Math.round(6 + k.speed * 0.9);
    const a = Math.atan2(sm[i].tx, sm[i].tz);
    for (let j = 4; j <= reach; j += 4) {
      const b = sm[(i + j) % n], d = Math.atan2(b.tx, b.tz) - a;
      bend = Math.max(bend, Math.abs(Math.atan2(Math.sin(d), Math.cos(d))));
    }
    // Keep races close: ease off when well ahead of the player, push when well behind
    const band = lead > 40 ? 0.93 : lead < -60 ? 1.04 : 1;
    const target = k.hd.top * this.pace * band * Math.max(0.42, 1 - bend * 0.55);
    const go = k.vf < target ? 1 : 0;
    const brake = k.vf > target + 4 ? 1 : 0;

    // Boost on a straight when the meter is full enough
    this.boostWait -= dt;
    let boost = false;
    if (this.boostWait <= 0 && bend < 0.2 && k.meter > 0.34) { boost = true; this.boostWait = 6 + this.rnd() * 6; }
    return { ...NO_INPUT, steer, go, brake, boost };
  }
}

/** Five rival cars (not the player's), tuned to match the player's power. */
export function makeRivals(playerCar: string, playerTune: Tune, level: RivalLevel, rnd: () => number, count = 5, cars?: string[]): Rival[] {
  const me = VEHICLES.find((v) => v.id === playerCar)!;
  const target = powerRating(me.stats, playerTune);
  const pool = VEHICLES.filter((v) => v.id !== playerCar).map((v) => v.id);
  // Shuffle so each race has a different line-up
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  // A cup keeps the same line-up from race to race
  const pick = cars && cars.length === count && cars.every((c) => c !== playerCar && VEHICLES.some((v) => v.id === c)) ? cars : pool.slice(0, count);
  return pick.map((id) => {
    const v = VEHICLES.find((x) => x.id === id)!;
    const t = matchTune(v.stats, target);
    // Never better than fully upgraded
    const tune = { engine: Math.min(MAX_LEVEL, t.engine), tyres: Math.min(MAX_LEVEL, t.tyres), steering: Math.min(MAX_LEVEL, t.steering) };
    return new Rival(RIVAL_NAMES[id], id, tune, RIVAL_PACE[level], rnd);
  });
}

/** Race order: finished cars by finishing time, then by distance round the race. */
export function standings<T extends Racer>(racers: T[]): T[] {
  return [...racers].sort((a, b) => {
    if (a.finish !== null || b.finish !== null) {
      if (a.finish === null) return 1;
      if (b.finish === null) return -1;
      return a.finish - b.finish;
    }
    return b.laps.best - a.laps.best;
  });
}

/** Points for each place in a cup race. */
export { CUP_POINTS } from '../economy/rules';

export function mulberry(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
