/**
 * Tumbledown Tower rules with no 3D in them: the seeded tower, the 20 charms,
 * baddie waves, Mrs Teacup's shop and the save. Everything here is tested.
 */
import { commit } from '../../core/state';
import type { Profile } from '../../core/types';

// ---------------------------------------------------------------- seeded random

/** Small, fast seeded random numbers (mulberry32). Same seed, same tower. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Today's date as YYYY-MM-DD, on the family's own clock. */
export function todayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** The Daily Tower: the whole family gets the same tower all day. */
export const dailySeed = (d = new Date()) => hashString(`tumbledown-${todayKey(d)}`);

// ---------------------------------------------------------------- floors

/** Every floor there will be. The last two are not built yet (they are not in FLOORS), but saves have room for them. */
export const FLOOR_IDS = ['cellar', 'library', 'greenhouse', 'loft', 'attic', 'roof'] as const;
export type FloorId = (typeof FLOOR_IDS)[number];
export const FLOORS: { id: FloorId; name: string; colour: string; end: 'stairs' | 'boss'; level: number }[] = [
  { id: 'cellar', name: 'The Cellar', colour: '#D9774B', end: 'stairs', level: 0 },
  { id: 'library', name: 'The Library', colour: '#3BA7E8', end: 'boss', level: 1 },
  // Potted plants and glass walls between the books and the clocks
  { id: 'greenhouse', name: 'The Greenhouse', colour: '#9EE6C9', end: 'stairs', level: 1 },
  { id: 'loft', name: 'The Clock Loft', colour: '#F5A524', end: 'boss', level: 2 },
];

export type BaddieKind = 'bunny' | 'pot' | 'sock' | 'book' | 'ink' | 'gear' | 'cuckoo' | 'windup';
export const BADDIE_NAMES: Record<BaddieKind, string> = {
  bunny: 'Dust Bunny', pot: 'Grumble Pot', sock: 'Sock Snatcher', book: 'Flying Book',
  ink: 'Ink Blot', gear: 'Gear Bug', cuckoo: 'Cuckoo', windup: 'Wind-up Mouse',
};
const POOLS: BaddieKind[][] = [
  ['bunny', 'bunny', 'pot', 'sock'],
  ['book', 'ink', 'sock', 'windup', 'bunny'],
  ['pot', 'pot', 'bunny', 'windup', 'sock'],
  ['gear', 'cuckoo', 'windup', 'book', 'gear'],
];

/** Who lives on a floor, each once. */
export const floorBaddies = (index: number): BaddieKind[] => [...new Set(POOLS[index])];

export type RoomKind = 'start' | 'fight' | 'treasure' | 'tea' | 'stairs' | 'boss';
export type Dir = 'n' | 's' | 'e' | 'w';
export const DIRS: Record<Dir, [number, number]> = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
export const OPPOSITE: Record<Dir, Dir> = { n: 's', s: 'n', e: 'w', w: 'e' };

export interface Room {
  id: number;
  gx: number;
  gy: number;
  kind: RoomKind;
  doors: Partial<Record<Dir, number>>;
  /** Which hand-made furniture layout, and whether it is mirrored. */
  layout: number;
  mirror: boolean;
  wave: BaddieKind[];
  /** Steps from the start along the main path (for difficulty). */
  depth: number;
  /** Which of the floor's three Lantern Stars hides here. */
  star?: number;
}

export interface Floor { index: number; id: FloorId; rooms: Room[]; start: number; end: number; seed: number }

export const LAYOUTS = 8;

/** What makes a floor shorter than usual: rooms on the way up (the first and last ones too), and side rooms. */
export interface FloorSize { rooms: number; sideRooms: number }
/** The Little Climb: the first three floors, four rooms each, and Mrs Teacup or a treasure on the second. */
export const LITTLE_CLIMB = { floors: 3, size: (index: number): FloorSize => ({ rooms: 4, sideRooms: index === 1 ? 1 : 0 }) };

/** Builds one floor: a winding main path up to the stairs or boss, with a side room or two. */
export function genFloor(seed: number, index: number, size?: FloorSize): Floor {
  if (size) {
    for (let attempt = 0; attempt < 30; attempt++) { const f = buildFloor(seed, index, attempt, size); if (f.rooms.length === size.rooms + size.sideRooms) return f; }
    return buildFloor(seed, index, 0, size);
  }
  // Rarely a shuffle boxes itself in; then shuffle again (still the same tower for the same seed)
  for (let attempt = 0; attempt < 30; attempt++) {
    const f = buildFloor(seed, index, attempt);
    const n = f.rooms.length;
    if (n >= 6 && n <= 9 && f.rooms.some((x) => x.kind === 'treasure')) return f;
  }
  return buildFloor(seed, index, 0);
}

function buildFloor(seed: number, index: number, attempt: number, size?: FloorSize): Floor {
  const r = rng(seed ^ Math.imul(index + 1, 0x9e3779b1) ^ Math.imul(attempt, 0x27d4eb2d));
  const rooms: Room[] = [];
  const at = new Map<string, Room>();
  const key = (x: number, y: number) => `${x},${y}`;
  const add = (gx: number, gy: number, kind: RoomKind, depth: number): Room => {
    const room: Room = { id: rooms.length, gx, gy, kind, doors: {}, layout: Math.floor(r() * LAYOUTS), mirror: r() < 0.5, wave: [], depth };
    rooms.push(room); at.set(key(gx, gy), room);
    return room;
  };
  const link = (a: Room, b: Room) => {
    for (const d of Object.keys(DIRS) as Dir[]) {
      const [dx, dy] = DIRS[d];
      if (a.gx + dx === b.gx && a.gy + dy === b.gy) { a.doors[d] = b.id; b.doors[OPPOSITE[d]] = a.id; }
    }
  };
  // Main path: mostly up, sometimes sideways, never back on itself
  const length = size?.rooms ?? 5 + (r() < 0.5 ? 1 : 0);
  let cur = add(0, 0, 'start', 0);
  const main = [cur];
  while (main.length < length) {
    const options = (['n', 'n', 'e', 'w'] as Dir[]).filter((d) => !at.has(key(cur.gx + DIRS[d][0], cur.gy + DIRS[d][1])));
    // Don't go sideways twice in a row the same way into a dead end
    const d = options.length ? options[Math.floor(r() * options.length)] : 'n';
    const nx = cur.gx + DIRS[d][0], ny = cur.gy + DIRS[d][1];
    if (at.has(key(nx, ny))) break;
    const next = add(nx, ny, 'fight', main.length);
    link(cur, next);
    main.push(next);
    cur = next;
  }
  const end = main[main.length - 1];
  end.kind = FLOORS[index].end;
  // Side rooms: a treasure room, sometimes Mrs Teacup's tea, sometimes a fight on the way
  const branches = size?.sideRooms ?? 1 + (r() < 0.6 ? 1 : 0);
  const prizes: RoomKind[] = r() < 0.5 ? ['treasure', 'tea'] : ['tea', 'treasure'];
  for (let b = 0; b < branches; b++) {
    for (let tries = 0; tries < 20; tries++) {
      const from = main[1 + Math.floor(r() * (main.length - 2))];
      const dirs = (['e', 'w', 's', 'n'] as Dir[]).filter((d) => !at.has(key(from.gx + DIRS[d][0], from.gy + DIRS[d][1])));
      if (!dirs.length) continue;
      const d = dirs[Math.floor(r() * dirs.length)];
      const long = r() < 0.5;
      const x1 = from.gx + DIRS[d][0], y1 = from.gy + DIRS[d][1];
      const x2 = x1 + DIRS[d][0], y2 = y1 + DIRS[d][1];
      // Floors stay between 6 and 9 rooms
      if (long && !size && !at.has(key(x2, y2)) && rooms.length + 2 <= 9) {
        const mid = add(x1, y1, 'fight', from.depth + 1);
        link(from, mid);
        const prize = add(x2, y2, prizes[b], from.depth + 2);
        link(mid, prize);
      } else {
        const prize = add(x1, y1, prizes[b], from.depth + 1);
        link(from, prize);
      }
      break;
    }
  }
  // Waves get a little bigger the further up you go
  const pool = POOLS[index];
  for (const room of rooms) {
    if (room.kind !== 'fight' && room.kind !== 'stairs') continue;
    const n = Math.min(6, 2 + FLOORS[index].level + Math.floor(room.depth / 2) + (room.kind === 'stairs' ? 1 : 0) - (size ? 1 : 0));
    for (let i = 0; i < n; i++) room.wave.push(pool[Math.floor(r() * pool.length)]);
  }
  // Three Lantern Stars: one with the treasure if there is one, the others anywhere but the start and the boss.
  // They have their own dice, so the rooms are the same as they always were.
  const dice = rng(seed ^ Math.imul(index + 11, 0x5bd1e995));
  const hides = rooms.filter((x) => x.kind !== 'start' && x.kind !== 'boss').map((x) => ({ x, k: x.kind === 'treasure' ? -1 : dice() })).sort((a, b) => a.k - b.k).slice(0, 3);
  hides.forEach(({ x }, n) => { x.star = n; });
  return { index, id: FLOORS[index].id, rooms, start: 0, end: end.id, seed };
}

/** The next door to take towards the stairs or boss (for the assist glow). */
export function pathToEnd(f: Floor, from: number): Dir | null {
  const prev = new Map<number, number>();
  const q = [f.end];
  prev.set(f.end, -1);
  while (q.length) {
    const id = q.shift()!;
    for (const to of Object.values(f.rooms[id].doors)) if (to !== undefined && !prev.has(to)) { prev.set(to, id); q.push(to); }
  }
  const step = prev.get(from);
  if (step === undefined || step < 0) return null;
  const room = f.rooms[from];
  return (Object.keys(room.doors) as Dir[]).find((d) => room.doors[d] === step) ?? null;
}

// ---------------------------------------------------------------- bosses

/** How many puffs it takes to calm a boss that has been tried this often: a tenth fewer each time, down to six tenths. */
export const calmAfter = (puffs: number, tries = 0) => Math.max(1, Math.round(puffs * (1 - Math.min(4, tries) / 10)));
/** How many of the five pips are still wide awake. */
export const pipsLeft = (hp: number, max: number) => Math.max(0, Math.min(5, Math.ceil((hp / max) * 5 - 1e-6)));
/** Three phases: at five pips, three and two. */
export const phaseAt = (pips: number): 1 | 2 | 3 => (pips >= 4 ? 1 : pips === 3 ? 2 : 3);
/** The angles for a ring of `n` things, evenly spread, all but a gap of `gap` radians in the middle of which is `gapAt`. */
export function ringWithGap(n: number, gapAt: number, gap: number): number[] {
  const from = gapAt + gap / 2, all = Math.PI * 2 - gap;
  return Array.from({ length: n }, (_, i) => from + (all * i) / (n - 1));
}

// ---------------------------------------------------------------- charms

export type CharmId =
  | 'socks' | 'jam' | 'firefly' | 'bigpuff' | 'quickpuff' | 'triple' | 'blue' | 'tea' | 'toasty' | 'magnet'
  | 'penny' | 'scarf' | 'boots' | 'bouncy' | 'sleepy' | 'burst' | 'longpuff' | 'jelly' | 'secondwind' | 'moths';

export interface CharmDef { id: CharmId; name: string; says: string; colour: string; power?: boolean }

export const CHARMS: CharmDef[] = [
  { id: 'socks', name: 'Bouncy Socks', says: 'Dash twice!', colour: '#F2729B' },
  { id: 'jam', name: 'Jam Shield', says: 'Blocks one bump in every room', colour: '#E5484D' },
  { id: 'firefly', name: 'Firefly Friend', says: 'A friend who puffs too', colour: '#7BC74D' },
  { id: 'bigpuff', name: 'Big Puff', says: 'Bigger, stronger puffs', colour: '#F5A524' },
  { id: 'quickpuff', name: 'Quick Puff', says: 'Puff faster', colour: '#FFC2A1' },
  { id: 'triple', name: 'Triple Puff', says: 'Three puffs at once', colour: '#FFF1A8' },
  { id: 'blue', name: 'Blue Flame', says: 'Puffs go right through', colour: '#3BA7E8' },
  { id: 'tea', name: 'Warm Tea', says: 'One more heart', colour: '#BFE6FF' },
  { id: 'toasty', name: 'Toasty Toes', says: 'Dashing leaves warm sparks', colour: '#C2410C' },
  { id: 'magnet', name: 'Ember Magnet', says: 'Embers zoom to you', colour: '#B5523B' },
  { id: 'penny', name: 'Lucky Penny', says: 'More embers', colour: '#FFD84D' },
  { id: 'scarf', name: 'Cosy Scarf', says: 'Heal a little after each room', colour: '#C9A7FF' },
  { id: 'boots', name: 'Spark Boots', says: 'Walk faster', colour: '#2EC4B6' },
  { id: 'bouncy', name: 'Bouncy Puff', says: 'Puffs bounce off walls', colour: '#86CC63' },
  { id: 'sleepy', name: 'Sleepy Song', says: 'Button: everyone naps', colour: '#7DD3FC', power: true },
  { id: 'burst', name: 'Lantern Burst', says: 'Button: a ring of flame', colour: '#D9774B', power: true },
  { id: 'longpuff', name: 'Long Puff', says: 'Puffs fly further', colour: '#D9C9A8' },
  { id: 'jelly', name: 'Wobble Jelly', says: 'Bumps push baddies away', colour: '#F2729B' },
  { id: 'secondwind', name: 'Second Wind', says: 'Relight once when tired', colour: '#FFF8EC' },
  { id: 'moths', name: 'Moth Friends', says: 'Moths circle and bonk', colour: '#C9A7FF' },
];
export const charm = (id: CharmId) => CHARMS.find((c) => c.id === id)!;

/** Three charms to choose from, never ones already held this run. The same seed always offers the same three. */
export function offerCharms(seed: number, roomKey: number, held: CharmId[]): CharmId[] {
  const r = rng(seed ^ Math.imul(roomKey + 7, 0x85ebca6b));
  const pool = CHARMS.map((c) => c.id).filter((id) => !held.includes(id));
  const out: CharmId[] = [];
  while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  return out;
}

// ---------------------------------------------------------------- Mrs Teacup's shop

export type HatId = 'party' | 'bow' | 'flower' | 'wizard' | 'crown';
export const HATS: { id: HatId; name: string; cost: number }[] = [
  { id: 'party', name: 'Party hat', cost: 10 },
  { id: 'bow', name: 'Big bow', cost: 10 },
  { id: 'flower', name: 'Flower', cost: 15 },
  { id: 'wizard', name: 'Wizard hat', cost: 25 },
  { id: 'crown', name: 'Crown', cost: 40 },
];

export type UpgradeId = 'hearts' | 'puff' | 'dash' | 'anvil';
export const UPGRADES: { id: UpgradeId; name: string; costs: number[] }[] = [
  { id: 'hearts', name: 'Extra heart', costs: [20, 45] },
  { id: 'puff', name: 'Stronger puff', costs: [25, 50] },
  { id: 'dash', name: 'Longer whoosh', costs: [30] },
  { id: 'anvil', name: "Bramble's starter charm", costs: [35] },
];

// ---------------------------------------------------------------- the save

export interface TowerSave {
  embers: number;
  upgrades: Record<UpgradeId, number>;
  hats: HatId[];
  hat: HatId | null;
  /** Every charm ever picked up, for the Charm Book and Bramble's anvil. */
  found: CharmId[];
  /** Highest floor reached (1 is the Cellar, FLOORS.length the last), and whether the Great Lantern was relit. */
  bestFloor: number;
  lanternLit: boolean;
  bosses: string[];
  runs: number;
  starter: CharmId | null;
  daily: { date: string; best: number };
  introSeen?: boolean;
  /** Each floor's three stars: reached its end, found its Lost Friend, lit all its Lantern Stars. */
  stars: Partial<Record<FloorId, FloorStars>>;
  /** Which of a floor's three Lantern Stars (0, 1, 2) are lit. */
  lanternStars: Partial<Record<FloorId, number[]>>;
  /** Candle Kin rescued. */
  friends: string[];
  /** Lantern Book stickers: baddies met and bosses calmed. */
  stickers: string[];
  /** Floors the camp's lift goes to. */
  lifts: FloorId[];
  flame: { colour: FlameColour; size: number };
  /** The set of wax stripes Wick wears. */
  stripes: string;
  campRooms: string[];
  campDecor: string[];
  /** Little Climbs finished. */
  littleClimbs: number;
  /** Climbs that ended at each boss since it was last calmed: it gets a little sleepier each time. */
  bossTries: Record<string, number>;
  /** Little Flame rules, if someone chose. Not set: on for Ezra and for Easy. */
  littleFlame?: boolean;
}
export type FloorStars = [boolean, boolean, boolean];
export const floorStars = (s: Pick<TowerSave, 'stars'>, id: FloorId): FloorStars => [...(s.stars[id] ?? [false, false, false])] as FloorStars;
export const FLAME_COLOURS = ['orange', 'blue', 'pink', 'green', 'rainbow'] as const;
export type FlameColour = (typeof FLAME_COLOURS)[number];

const texts = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))] : []);
const isFloor = (v: unknown): v is FloorId => (FLOOR_IDS as readonly unknown[]).includes(v);
const byFloor = <T>(v: unknown, read: (x: unknown) => T): Partial<Record<FloorId, T>> =>
  (v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([k]) => isFloor(k)).map(([k, x]) => [k, read(x)])) : {});

export function towerSave(p: Profile): TowerSave {
  const raw = (p.games.tower ?? {}) as Partial<TowerSave>;
  const ids = new Set(CHARMS.map((c) => c.id));
  const s: TowerSave = {
    embers: Math.max(0, Math.floor(raw.embers ?? 0)),
    upgrades: { hearts: 0, puff: 0, dash: 0, anvil: 0, ...(raw.upgrades ?? {}) },
    hats: (raw.hats ?? []).filter((h) => HATS.some((x) => x.id === h)),
    hat: raw.hat ?? null,
    found: (raw.found ?? []).filter((c) => ids.has(c)),
    bestFloor: Math.min(FLOORS.length, Math.max(0, raw.bestFloor ?? 0)),
    lanternLit: !!raw.lanternLit,
    bosses: raw.bosses ?? [],
    runs: raw.runs ?? 0,
    starter: raw.starter && ids.has(raw.starter) ? raw.starter : null,
    daily: raw.daily && typeof raw.daily.date === 'string' ? raw.daily : { date: '', best: 0 },
    introSeen: raw.introSeen,
    stars: byFloor(raw.stars, (x) => [0, 1, 2].map((i) => Array.isArray(x) && x[i] === true) as FloorStars),
    lanternStars: byFloor(raw.lanternStars, (x) => (Array.isArray(x) ? [...new Set(x.filter((n) => n === 0 || n === 1 || n === 2))].sort() : [])),
    friends: texts(raw.friends),
    stickers: texts(raw.stickers),
    lifts: texts(raw.lifts).filter(isFloor),
    flame: {
      colour: FLAME_COLOURS.find((c) => c === raw.flame?.colour) ?? 'orange',
      size: Math.min(4, Math.max(0, Math.floor(Number(raw.flame?.size) || 0))),
    },
    stripes: typeof raw.stripes === 'string' ? raw.stripes : 'plain',
    campRooms: texts(raw.campRooms),
    campDecor: texts(raw.campDecor),
    littleClimbs: Math.max(0, Math.floor(Number(raw.littleClimbs) || 0)),
    bossTries: Object.fromEntries(Object.entries(raw.bossTries ?? {}).filter(([, n]) => Number.isFinite(n)).map(([k, n]) => [k, Math.min(9, Math.max(0, Math.floor(n)))])),
    ...(typeof raw.littleFlame === 'boolean' ? { littleFlame: raw.littleFlame } : {}),
  };
  for (const u of UPGRADES) s.upgrades[u.id] = Math.min(u.costs.length, Math.max(0, Math.floor(s.upgrades[u.id] || 0)));
  if (s.hat && !s.hats.includes(s.hat)) s.hat = null;
  p.games.tower = s;
  return s;
}

export function upgradeCost(s: TowerSave, id: UpgradeId): number | null {
  const u = UPGRADES.find((x) => x.id === id)!;
  return u.costs[s.upgrades[id]] ?? null;
}

export function buyUpgrade(s: TowerSave, id: UpgradeId): boolean {
  const cost = upgradeCost(s, id);
  if (cost === null || s.embers < cost) return false;
  s.embers -= cost;
  s.upgrades[id] += 1;
  commit();
  return true;
}

export function buyHat(s: TowerSave, id: HatId): boolean {
  const hat = HATS.find((h) => h.id === id)!;
  if (s.hats.includes(id)) { s.hat = s.hat === id ? null : id; commit(); return true; }
  if (s.embers < hat.cost) return false;
  s.embers -= hat.cost;
  s.hats.push(id);
  s.hat = id;
  commit();
  return true;
}

/** Hearts at the start of a run: 3, +1 per upgrade, +2 with assist, +1 with Little Flame. */
export function startHearts(s: TowerSave, assist: boolean, littleFlame = false): number {
  return 3 + s.upgrades.hearts + (assist ? 2 : 0) + (littleFlame ? 1 : 0);
}

/**
 * How far a climb got, for the boards (one more than the last floor when the
 * Lantern was relit), and its stars: one for any climb, two for getting half way
 * up, three for the Lantern. `floor` counts from 1.
 */
export function climbResult(floor: number, won: boolean, floors = FLOORS.length): { reached: number; stars: number } {
  return {
    reached: won ? floors + 1 : Math.min(floors, floor),
    stars: won ? 3 : floor >= Math.ceil(floors / 2) ? 2 : 1,
  };
}

/** Daily Tower score: floors count most, then rooms, then embers. */
export function dailyScore(floor: number, rooms: number, embers: number, lantern: boolean): number {
  return floor * 1000 + rooms * 100 + embers + (lantern ? 2000 : 0);
}
