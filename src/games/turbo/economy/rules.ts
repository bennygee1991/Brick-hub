/**
 * Turbo Town's money rules, shared by the game and the home server.
 *
 * The home server keeps every player's wallet and is the only thing that
 * changes it: it checks each race result is possible and works out the
 * winnings itself, so a tablet can never give itself coins. The game uses the
 * same rules to show prices and what a race could pay.
 *
 * This file imports nothing (the server loads it directly). The car prices and
 * track facts are copies of the game's data; tests check they match.
 */

export const PARTS = ['engine', 'tyres', 'steering'] as const;
export type Part = (typeof PARTS)[number];
export type Tune = Record<Part, number>;
export const MAX_LEVEL = 6;
export const STOCK_LEVEL = 2;

/** Price of each car in the Showroom. Any one car is free as your starter. */
export const CAR_PRICES: Record<string, number> = {
  zoomer: 500, pocketgp: 900, pebble: 300, dustdevil: 600, stomper: 1500,
  rallyroo: 800, rumblerod: 1800, cometjet: 2000, vroom: 1200, brickdigger: 1000,
};
export const CAR_IDS = Object.keys(CAR_PRICES);

export interface CarStats { speed: number; accel: number; handling: number; grip: number; offroad: number; weight: number }
/** Each car's 1 to 5 stats (the medals depend on how fast your own car is). */
export const CAR_STATS: Record<string, CarStats> = {
  zoomer: { speed: 3, accel: 5, handling: 5, grip: 4, offroad: 2, weight: 1 },
  pocketgp: { speed: 5, accel: 3, handling: 4, grip: 5, offroad: 1, weight: 2 },
  pebble: { speed: 2, accel: 4, handling: 4, grip: 3, offroad: 3, weight: 1 },
  dustdevil: { speed: 3, accel: 4, handling: 3, grip: 3, offroad: 5, weight: 2 },
  stomper: { speed: 3, accel: 2, handling: 2, grip: 3, offroad: 5, weight: 5 },
  rallyroo: { speed: 3, accel: 3, handling: 4, grip: 4, offroad: 4, weight: 3 },
  rumblerod: { speed: 5, accel: 2, handling: 2, grip: 3, offroad: 2, weight: 4 },
  cometjet: { speed: 5, accel: 3, handling: 3, grip: 2, offroad: 1, weight: 2 },
  vroom: { speed: 4, accel: 4, handling: 4, grip: 4, offroad: 2, weight: 3 },
  brickdigger: { speed: 2, accel: 3, handling: 3, grip: 4, offroad: 4, weight: 5 },
};

/** Cost to go from level n to n + 1 (a starter car is level 0 everywhere). */
export const UPGRADE_COST = [60, 90, 140, 200, 280, 380];
export const upgradeCost = (level: number): number | null => (level >= 0 && level < MAX_LEVEL ? UPGRADE_COST[level] : null);

export type LayoutId = 'short' | 'standard' | 'long';
export interface TrackFacts { difficulty: 1 | 2 | 3; laps: number; length: Record<LayoutId, number> }
/** Laps, difficulty and lap length in metres for each circuit and layout. */
export const TRACK_FACTS: Record<string, TrackFacts> = {
  sunny: { difficulty: 1, laps: 3, length: { short: 452, standard: 597, long: 691 } },
  harbour: { difficulty: 1, laps: 3, length: { short: 562, standard: 703, long: 822 } },
  pinewood: { difficulty: 2, laps: 3, length: { short: 516, standard: 781, long: 914 } },
  dunes: { difficulty: 2, laps: 3, length: { short: 614, standard: 718, long: 828 } },
  frosty: { difficulty: 3, laps: 3, length: { short: 357, standard: 811, long: 923 } },
  volcano: { difficulty: 3, laps: 3, length: { short: 571, standard: 754, long: 881 } },
  brickcity: { difficulty: 2, laps: 3, length: { short: 536, standard: 646, long: 804 } },
  jungle: { difficulty: 2, laps: 3, length: { short: 559, standard: 762, long: 883 } },
  meadows: { difficulty: 1, laps: 2, length: { short: 484, standard: 619, long: 699 } },
  starlight: { difficulty: 3, laps: 3, length: { short: 652, standard: 879, long: 1025 } },
};

/** Faster than any car can go, even fully upgraded and boosting the whole lap (m/s). */
export const MAX_SPEED = 48;
/** A race token lasts this long (ms). */
export const RACE_TOKEN_MS = 30 * 60 * 1000;
/** Most a player can win in one day, so the bank can't be emptied by racing all night. */
export const DAILY_LIMIT = 2500;

export type Medal = 'gold' | 'silver' | 'bronze';
/** The share of your car's own top speed to average for a gold or silver medal, and how that eases on harder tracks. */
const GOLD_SHARE = 0.78, SILVER_SHARE = 0.66;
const HARDER: Record<1 | 2 | 3, number> = { 1: 1, 2: 0.96, 3: 0.92 };

/** A car's top speed on the road in m/s: the same sum as race/handling.ts (a test checks they match). */
export function topSpeed(stats: CarStats, tune: Tune): number {
  const l = Math.max(0, Math.min(MAX_LEVEL, Math.round(tune.engine)));
  return (18 + stats.speed * 2.6) * (l <= STOCK_LEVEL ? 0.88 + 0.06 * l : 1 + 0.03 * (l - STOCK_LEVEL));
}

/** The whole-race times to beat for gold and silver in this car, in seconds. Finishing is always bronze. */
export function medalTargets(track: string, layout: LayoutId, stats: CarStats, tune: Tune): { gold: number; silver: number } {
  const f = TRACK_FACTS[track];
  const metres = f.length[layout] * f.laps, fair = topSpeed(stats, tune) * HARDER[f.difficulty];
  return { gold: metres / (fair * GOLD_SHARE), silver: metres / (fair * SILVER_SHARE) };
}

export function medalFor(track: string, layout: LayoutId, time: number, car = 'zoomer', tune: Tune = STARTER_TUNE): Medal {
  const t = medalTargets(track, layout, CAR_STATS[car] ?? CAR_STATS.zoomer, tune);
  return time <= t.gold ? 'gold' : time <= t.silver ? 'silver' : 'bronze';
}

export interface RaceResult {
  track: string; layout: LayoutId;
  /** Total race time, seconds. */
  time: number;
  lapTimes: number[];
  /** Finishing place and field size, once there are other cars (Stage 5). */
  place?: number; of?: number;
  /** A new best lap on this circuit and layout. */
  newBest?: boolean;
  /** The car driven and its upgrades, from the wallet: medals are fair for the car you have. */
  car?: string; tune?: Tune;
  /** The race saw this circuit's challenge done, and whether a Little Driver was driving. */
  challenge?: boolean; little?: boolean;
}

const PLACE_SHARE = [1, 0.8, 0.65, 0.55, 0.5, 0.45, 0.4, 0.4];
const MEDAL_SHARE: Record<Medal, number> = { gold: 1, silver: 0.8, bronze: 0.6 };

/** The most a race on this circuit and layout pays (a win, or gold on your own). */
export function topPrize(track: string, layout: LayoutId): number {
  const f = TRACK_FACTS[track];
  const metres = f.length[layout] * f.laps;
  return Math.round((30 + metres / 35) * (1 + (f.difficulty - 1) * 0.25) / 5) * 5;
}

/** Coins for a finished race: by place when racing others, by medal on your own. */
export function payout(r: RaceResult): { coins: number; medal: Medal; bonus: number } {
  const medal = medalFor(r.track, r.layout, r.time, r.car, r.tune);
  const share = r.place && r.of && r.of > 1 ? PLACE_SHARE[Math.min(r.place, PLACE_SHARE.length) - 1] : MEDAL_SHARE[medal];
  const bonus = r.newBest ? 10 : 0;
  return { coins: Math.round(topPrize(r.track, r.layout) * share / 5) * 5 + bonus, medal, bonus };
}

/** Is this a race result a real car could have driven? Returns why not, or null. */
export function checkRace(r: RaceResult, elapsedMs: number): string | null {
  const f = TRACK_FACTS[r.track];
  if (!f || !(r.layout in f.length)) return 'Unknown track';
  if (!Array.isArray(r.lapTimes) || r.lapTimes.length !== f.laps) return 'Wrong number of laps';
  if (!r.lapTimes.every((t) => typeof t === 'number' && isFinite(t))) return 'Bad lap time';
  const minLap = f.length[r.layout] / MAX_SPEED;
  if (r.lapTimes.some((t) => t < minLap)) return 'Lap too fast';
  const sum = r.lapTimes.reduce((a, b) => a + b, 0);
  if (typeof r.time !== 'number' || Math.abs(sum - r.time) > 1) return 'Times do not add up';
  // The race can't have taken longer than the time since it started (plus a little slack)
  if (r.time * 1000 > elapsedMs + 3000) return 'Finished too soon';
  if (elapsedMs > RACE_TOKEN_MS) return 'Race too old';
  return null;
}

// ---------------------------------------------------------------- races and cups

/** How a race is run: on your own against the clock, against five computer cars, or as a round of a cup. */
export type RaceMode = 'trial' | 'race' | 'cup';
/** Cars on the grid in a race or cup round (you and five computer drivers). */
export const FIELD = 6;
/** Points for each place in a cup round. */
export const CUP_POINTS = [10, 8, 6, 5, 4, 3];
export type Trophy = 'gold' | 'silver' | 'bronze';

export interface CupDef { id: string; name: string; tracks: [string, string, string]; prize: number; /** The show-offs who race in this cup (race/champions.ts). */ champions: string[] }
/** Three circuits each, on the normal layout. Bigger cups pay more. */
export const CUPS: CupDef[] = [
  { id: 'sunshine', name: 'Sunshine Cup', tracks: ['sunny', 'meadows', 'harbour'], prize: 200, champions: ['zebra'] },
  { id: 'wild', name: 'Wild Cup', tracks: ['pinewood', 'dunes', 'jungle'], prize: 280, champions: ['rhino'] },
  { id: 'bigcity', name: 'Big City Cup', tracks: ['brickcity', 'frosty', 'volcano'], prize: 340, champions: ['toad'] },
  { id: 'star', name: 'Star Cup', tracks: ['jungle', 'volcano', 'starlight'], prize: 400, champions: ['zebra', 'rhino', 'toad'] },
];
export const cupById = (id: string) => CUPS.find((c) => c.id === id);

/** Trophy for a cup's points (30 is three wins). */
export function trophyFor(points: number): Trophy {
  return points >= 26 ? 'gold' : points >= 18 ? 'silver' : 'bronze';
}
const TROPHY_SHARE: Record<Trophy, number> = { gold: 1, silver: 0.6, bronze: 0.35 };
export const cupBonus = (cup: CupDef, t: Trophy) => Math.round(cup.prize * TROPHY_SHARE[t] / 5) * 5;
const TROPHY_RANK: Record<Trophy, number> = { gold: 3, silver: 2, bronze: 1 };

/** Is this place possible in this mode? */
export function checkPlace(mode: RaceMode, place: unknown): string | null {
  if (mode === 'trial') return null;
  if (typeof place !== 'number' || !Number.isInteger(place) || place < 1 || place > FIELD) return 'Bad place';
  return null;
}

// ---------------------------------------------------------------- the wallet

export interface OwnedCar { tune: Tune; c1?: string; c2?: string; /** Helmet colour; the car's own until one is chosen. */ helmet?: string }
export interface Wallet {
  coins: number;
  /** The car chosen as a free starter; null until chosen. */
  starter: string | null;
  /** The car being driven. */
  current: string | null;
  cars: Record<string, OwnedCar>;
  /** Best lap per "track:layout", seconds. */
  best: Record<string, number>;
  /** Coins won today, and which day (YYYY-MM-DD). */
  today: number;
  day: string;
  races: number;
  /** Best trophy won in each cup. */
  cups?: Record<string, Trophy>;
  /** Races won against the computer drivers. */
  wins?: number;
  /** Stars won per "track:layout", as bits (see STAR). Missing in wallets from before the stars: upToDate() fills it in. */
  stars?: Record<string, number>;
  /** Times each circuit has been finished, any layout. */
  finishes?: Record<string, number>;
  /** Cup Week story cards already seen (story/beats.ts). */
  story?: string[];
  /** Sticky Paws chases won: the best time in seconds, or 0 when it wasn't timed. */
  chases?: Record<string, number>;
}

export const newWallet = (): Wallet => ({ coins: 0, starter: null, current: null, cars: {}, best: {}, today: 0, day: '', races: 0, cups: {}, wins: 0, stars: {}, finishes: {}, story: [], chases: {} });
export const STARTER_TUNE: Tune = { engine: 0, tyres: 0, steering: 0 };

const COLOUR = /^#[0-9a-fA-F]{6}$/;

/** Shop, garage, paint and practice actions the wallet takes (races and cups have their own checks). */
export const OPS: readonly string[] = ['starter', 'buy', 'upgrade', 'paint', 'drive', 'practice', 'story', 'chase'];

export type Op =
  | { op: 'starter'; car: string }
  | { op: 'buy'; car: string }
  | { op: 'upgrade'; car: string; part: Part }
  | { op: 'paint'; car: string; c1?: string; c2?: string; helmet?: string }
  | { op: 'drive'; car: string }
  | { op: 'story'; car: string; beat: string }
  | { op: 'chase'; car: string; chase: number; time?: number }
  | { op: 'practice'; car: string; time?: number };

// ---------------------------------------------------------------- Cup Week

/** Every story card there is, in order (what they say is in story/beats.ts). */
export const STORY_BEATS: readonly string[] = ['welcome', 'doughnuts', 'meet_zebra', 'zebra_beaten', 'meet_rhino', 'rhino_beaten', 'meet_toad', 'toad_beaten', 'crew', 'champions', 'finale'];
/** The three Sticky Paws chases: what each pays the first time, and the cup that opens it (the first opens after any race). */
export const CHASES: { n: number; prize: number; after: string | null }[] = [{ n: 1, prize: 60, after: null }, { n: 2, prize: 80, after: 'wild' }, { n: 3, prize: 100, after: 'bigcity' }];
export function chaseOpen(w: Pick<Wallet, 'races' | 'cups'>, n: number): boolean {
  const c = CHASES.find((x) => x.n === n);
  return !!c && (c.after ? !!w.cups?.[c.after] : w.races > 0);
}
export const chaseDone = (w: Pick<Wallet, 'chases'>, n: number) => w.chases?.[String(n)] !== undefined;
export const allChases = (w: Pick<Wallet, 'chases'>) => CHASES.every((c) => chaseDone(w, c.n));

/** Apply a shop or garage action. Returns the changed wallet, or why it can't be done. */
export function applyOp(w0: Wallet, o: Op): { wallet: Wallet } | { error: string } {
  const w: Wallet = structuredClone(w0);
  const car = (o as { car?: unknown }).car;
  if (typeof car !== 'string' || !(car in CAR_PRICES)) return { error: 'Unknown car' };
  switch (o.op) {
    case 'starter':
      if (w.starter) return { error: 'You already have a starter car' };
      w.starter = car; w.current = car; w.cars[car] = { tune: { ...STARTER_TUNE } };
      return { wallet: w };
    case 'buy': {
      if (!w.starter) return { error: 'Choose a starter car first' };
      if (w.cars[car]) return { error: 'You already own this car' };
      const price = CAR_PRICES[car];
      if (w.coins < price) return { error: 'Not enough coins' };
      // Bought cars come from the Showroom at stock level
      w.coins -= price; w.cars[car] = { tune: { engine: STOCK_LEVEL, tyres: STOCK_LEVEL, steering: STOCK_LEVEL } }; w.current = car;
      return { wallet: w };
    }
    case 'upgrade': {
      const own = w.cars[car];
      if (!own) return { error: 'You do not own this car' };
      if (!(PARTS as readonly string[]).includes(o.part)) return { error: 'Unknown part' };
      const cost = upgradeCost(own.tune[o.part]);
      if (cost === null) return { error: 'Already the best' };
      if (w.coins < cost) return { error: 'Not enough coins' };
      w.coins -= cost; own.tune[o.part] += 1;
      return { wallet: w };
    }
    case 'paint': {
      const own = w.cars[car];
      if (!own) return { error: 'You do not own this car' };
      for (const k of ['c1', 'c2', 'helmet'] as const) {
        const c = o[k];
        if (c === undefined) continue;
        if (typeof c !== 'string' || !COLOUR.test(c)) return { error: 'Bad colour' };
        own[k] = c;
      }
      return { wallet: w };
    }
    case 'drive':
      if (!w.cars[car]) return { error: 'You do not own this car' };
      w.current = car;
      return { wallet: w };
    case 'practice': {
      // The slalom on the Practice Lot: only the best time is kept, and it pays nothing
      if (!w.cars[car]) return { error: 'You do not own this car' };
      const t = o.time;
      if (typeof t !== 'number' || !(t >= 1 && t <= 600)) return { error: 'Bad time' };
      if (!w.best.practice || t < w.best.practice) w.best.practice = Math.round(t * 1000) / 1000;
      return { wallet: w };
    }
    case 'story': {
      if (!w.cars[car]) return { error: 'You do not own this car' };
      if (!STORY_BEATS.includes(o.beat)) return { error: 'Unknown story' };
      w.story = [...new Set([...(w.story ?? []), o.beat])];
      return { wallet: w };
    }
    case 'chase': {
      // Each chase pays once, whatever today's limit is: it can't be won again to make up for it
      if (!w.cars[car]) return { error: 'You do not own this car' };
      const c = CHASES.find((x) => x.n === o.chase);
      if (!c || !chaseOpen(w, c.n)) return { error: 'That chase is not open yet' };
      const t = o.time;
      if (t !== undefined && !(typeof t === 'number' && t >= 3 && t <= 3600)) return { error: 'Bad time' };
      const key = String(c.n), had = w.chases?.[key];
      if (had === undefined) w.coins += c.prize;
      w.chases = { ...w.chases, [key]: t && had ? Math.min(had, Math.round(t * 1000) / 1000) : t ? Math.round(t * 1000) / 1000 : had ?? 0 };
      return { wallet: w };
    }
    default:
      return { error: 'Unknown action' };
  }
}

// ---------------------------------------------------------------- stars

/** The three stars on each circuit and layout, as bits. They are never worth money. */
export const STAR = { finish: 1, podium: 2, challenge: 4 } as const;
export const ALL_STARS = 7;
/** Circuits whose challenge is a kind of win: checked against the place. The rest go by what the race saw. */
export const WIN_CHALLENGES = ['dunes', 'brickcity', 'meadows', 'starlight'];
/** Winning this circuit's long layout is its challenge, so doing it lights the third star on every layout there. */
export const LONG_CHALLENGE = 'starlight';
/** A Little Driver gets the third star for finishing on a circuit this many times. */
export const LITTLE_FINISHES = 3;
export const starsOn = (w: Pick<Wallet, 'stars'>, track: string, layout: string) => w.stars?.[`${track}:${layout}`] ?? 0;
export const countStars = (bits: number) => [1, 2, 4].filter((b) => bits & b).length;
export const starTotal = (w: Pick<Wallet, 'stars'>) => Object.values(w.stars ?? {}).reduce((n, b) => n + countStars(b), 0);

/** Which stars a finished race deserves (`finishes`: times finished on this circuit, this one included). */
export function starsFrom(r: RaceResult, medal: Medal, finishes: number): number {
  let got: number = STAR.finish;
  const raced = !!r.place && (r.of ?? 1) > 1;
  if (raced ? r.place! <= 3 : medal !== 'bronze') got |= STAR.podium;
  const won = raced && r.place === 1;
  if (r.little ? finishes >= LITTLE_FINISHES : r.challenge === true && (won || !WIN_CHALLENGES.includes(r.track)) && (r.track !== LONG_CHALLENGE || r.layout === 'long')) got |= STAR.challenge;
  return got;
}

/** Pay out a checked race into the wallet (today's limit applies). */
export function payRace(w0: Wallet, r: RaceResult, day: string): { wallet: Wallet; coins: number; medal: Medal; newBest: boolean; limited: boolean; stars: number; newStars: number } {
  const w: Wallet = structuredClone(upToDate(w0));
  if (w.day !== day) { w.day = day; w.today = 0; }
  const key = `${r.track}:${r.layout}`;
  const lap = Math.min(...r.lapTimes);
  const newBest = !w.best[key] || lap < w.best[key];
  if (newBest) w.best[key] = Math.round(lap * 1000) / 1000;
  const p = payout({ ...r, newBest });
  const coins = Math.max(0, Math.min(p.coins, DAILY_LIMIT - w.today));
  w.coins += coins; w.today += coins; w.races += 1;
  if (r.place === 1 && (r.of ?? 1) > 1) w.wins = (w.wins ?? 0) + 1;
  w.finishes![r.track] = (w.finishes![r.track] ?? 0) + 1;
  const had = w.stars![key] ?? 0, stars = had | starsFrom(r, p.medal, w.finishes![r.track]);
  w.stars![key] = stars;
  if (r.track === LONG_CHALLENGE && !r.little && stars & ~had & STAR.challenge) for (const l of ['short', 'standard', 'long']) w.stars![`${r.track}:${l}`] = (w.stars![`${r.track}:${l}`] ?? 0) | STAR.challenge;
  return { wallet: w, coins, medal: p.medal, newBest, limited: coins < p.coins, stars, newStars: stars & ~had };
}

/** Pay a finished cup: the trophy (best kept) and its bonus (today's limit applies). */
export function payCup(w0: Wallet, cup: CupDef, points: number, day: string): { wallet: Wallet; trophy: Trophy; bonus: number; limited: boolean } {
  const w: Wallet = structuredClone(w0);
  if (w.day !== day) { w.day = day; w.today = 0; }
  const trophy = trophyFor(points);
  const want = cupBonus(cup, trophy);
  const bonus = Math.max(0, Math.min(want, DAILY_LIMIT - w.today));
  w.coins += bonus; w.today += bonus;
  w.cups ??= {};
  const had = w.cups[cup.id];
  if (!had || TROPHY_RANK[trophy] > TROPHY_RANK[had]) w.cups[cup.id] = trophy;
  return { wallet: w, trophy, bonus, limited: bonus < want };
}

/** Is this a wallet the server wrote? (Used when reading it back.) */
/** Bring a wallet from before the stars up to date. A lap time on a circuit proves it was finished, so that star is already theirs. */
export function upToDate(w: Wallet): Wallet {
  if (w.stars && w.finishes && w.story && w.chases) return w;
  const stars: Record<string, number> = { ...w.stars }, finishes: Record<string, number> = { ...w.finishes };
  for (const [key, lap] of Object.entries(w.best)) {
    const track = key.split(':')[0];
    if (!(lap > 0) || !TRACK_FACTS[track] || !key.includes(':')) continue;
    stars[key] = (stars[key] ?? 0) | STAR.finish;
    finishes[track] ??= 1;
  }
  return { ...w, stars, finishes, story: w.story ?? [], chases: w.chases ?? {} };
}

export function isWallet(w: unknown): w is Wallet {
  const x = w as Wallet;
  return !!x && typeof x.coins === 'number' && typeof x.cars === 'object' && typeof x.best === 'object';
}
