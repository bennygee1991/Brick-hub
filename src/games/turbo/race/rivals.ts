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
import { CHAMPIONS, CHAMPION_PACE, type Champion } from './champions';

/** Original names for the computer drivers, one per car. */
export const RIVAL_NAMES: Record<string, string> = {
  zoomer: 'Flick', pocketgp: 'Pip', pebble: 'Bobbi', dustdevil: 'Fizz', stomper: 'Rory',
  rallyroo: 'Kip', rumblerod: 'Tigs', cometjet: 'Pingo', vroom: 'Luna', brickdigger: 'Cog',
};

export type RivalLevel = 'easy' | 'normal' | 'hard' | 'expert';
/** How close to their best each level of computer driver goes. */
export const RIVAL_PACE: Record<RivalLevel, number> = { easy: 0.8, normal: 0.88, hard: 0.95, expert: 1 };
/** Against a Little Driver: gentler still, waiting sooner when they get ahead, and a few of them drive a silly wide line in one corner a lap. */
export const KIND_PACE = 0.72;
const WAIT_AHEAD = 40, KIND_WAIT = 15, SILLY = 3;
/** One of them is quicker, a different amount each race, so first place is something to win. */
const LEADER = [0.84, 1.02];

/** The bends of a circuit: where each is, and which side is its outside (1 or -1 across the track). */
export function bends(sense: TrackSense): { i: number; out: number }[] {
  const sm = sense.samples, n = sm.length, found: { i: number; out: number; turn: number }[] = [];
  for (let i = 0; i < n; i++) {
    const a = sm[i], b = sm[(i + 12) % n], turn = Math.atan2(a.tx * b.tz - a.tz * b.tx, a.tx * b.tx + a.tz * b.tz);
    if (Math.abs(turn) < 0.35) continue;
    const last = found[found.length - 1], spot = { i: (i + 6) % n, out: -Math.sign(turn), turn: Math.abs(turn) };
    if (last && i + 6 - last.i < 25) { if (spot.turn > last.turn) found[found.length - 1] = spot; } else found.push(spot);
  }
  return found;
}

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
  /** Driving kindly against a Little Driver. */
  kind = false;
  /** The quick one among kind rivals: braver in the bends, so first place has to be won. */
  leader = false;
  /** Takes one corner a lap far too wide, for fun. */
  silly = false;
  /** One of Cup Week's champions, in their own car. */
  champion?: Champion;
  /** Is it out wide being silly right now? */
  whoopsie = false;
  private wide: { lap: number; i: number; out: number } | null = null;
  private corners: { i: number; out: number }[] = [];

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
    this.corners = this.silly ? bends(sense) : [];
    this.wide = null; this.whoopsie = false;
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

    // One corner a lap, chosen afresh each time, goes hilariously wide
    this.whoopsie = false;
    if (this.corners.length) {
      const lap = this.laps.done;
      if (this.wide?.lap !== lap) this.wide = { lap, ...this.corners[Math.floor(this.rnd() * this.corners.length)] };
      const ahead = (this.wide.i - i + n) % n;
      this.whoopsie = ahead < 14 || ahead > n - 10;
      if (this.whoopsie) { this.laneTo = this.wide.out * 1.9; this.laneT = 0.2; this.lane += Math.max(-dt * 2, Math.min(dt * 2, this.laneTo - this.lane)); }
    }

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
    const band = this.kind ? (lead > KIND_WAIT ? (this.leader ? 0.9 : 0.93) : 1) : lead > WAIT_AHEAD ? 0.93 : lead < -60 ? 1.04 : 1;
    const target = k.hd.top * this.pace * band * Math.max(0.42, 1 - bend * (this.leader ? 0.2 : 0.55));
    const go = k.vf < target ? 1 : 0;
    const brake = k.vf > target + 4 ? 1 : 0;

    // Boost on a straight when the meter is full enough
    this.boostWait -= dt;
    let boost = false;
    if (this.boostWait <= 0 && bend < 0.2 && k.meter > 0.34) { boost = true; this.boostWait = 6 + this.rnd() * 6; }
    return { ...NO_INPUT, steer, go, brake, boost };
  }
}

/** Five rival cars (not the player's), tuned to match the player's power. A cup's champions take the last places in the list. */
export function makeRivals(playerCar: string, playerTune: Tune, level: RivalLevel, rnd: () => number, count = 5, cars?: string[], kind = false, champions: string[] = []): Rival[] {
  const me = VEHICLES.find((v) => v.id === playerCar)!;
  const target = powerRating(me.stats, playerTune);
  // (A champion always brings their own car, even if it is the same model as yours)
  const stars = champions.map((c) => CHAMPIONS[c]).filter(Boolean).slice(0, count), plain = count - stars.length;
  const free = (c: string) => c !== playerCar && !stars.some((s) => s.car === c);
  const pool = VEHICLES.filter((v) => free(v.id)).map((v) => v.id);
  // Shuffle so each race has a different line-up
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  // A cup keeps the same line-up from race to race
  const same = cars?.slice(0, plain);
  const pick = [...(same && cars!.length === count && same.every((c) => free(c) && VEHICLES.some((v) => v.id === c)) ? same : pool.slice(0, plain)), ...stars.map((s) => s.car)];
  return pick.map((id, n) => {
    const v = VEHICLES.find((x) => x.id === id)!;
    const t = matchTune(v.stats, target);
    // Never better than fully upgraded
    const tune = { engine: Math.min(MAX_LEVEL, t.engine), tyres: Math.min(MAX_LEVEL, t.tyres), steering: Math.min(MAX_LEVEL, t.steering) };
    const champion = stars[n - plain];
    const r = new Rival(champion?.name ?? RIVAL_NAMES[id], id, tune, (champion ? CHAMPION_PACE : 1) * (kind ? (n === count - 1 ? LEADER[0] + rnd() * (LEADER[1] - LEADER[0]) : KIND_PACE) : RIVAL_PACE[level]), rnd);
    r.champion = champion;
    r.kind = kind; r.silly = kind && !champion && n < SILLY; r.leader = kind && n === count - 1;
    return r;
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
