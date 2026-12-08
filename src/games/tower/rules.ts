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

export type FloorId = 'cellar' | 'library' | 'greenhouse' | 'loft';
export const FLOORS: { id: FloorId; name: string; colour: string; end: 'stairs' | 'boss'; level: number }[] = [
  { id: 'cellar', name: 'The Cellar', colour: '#8C5A3C', end: 'stairs', level: 0 },
  { id: 'library', name: 'The Library', colour: '#6C9BD2', end: 'boss', level: 1 },
  // Potted plants and glass walls between the books and the clocks
  { id: 'greenhouse', name: 'The Greenhouse', colour: '#5FBF66', end: 'stairs', level: 1 },
  { id: 'loft', name: 'The Clock Loft', colour: '#F2C14E', end: 'boss', level: 2 },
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
}

export interface Floor { index: number; id: FloorId; rooms: Room[]; start: number; end: number; seed: number }

export const LAYOUTS = 8;

/** Builds one floor: a winding main path up to the stairs or boss, with a side room or two. */
export function genFloor(seed: number, index: number): Floor {
  // Rarely a shuffle boxes itself in; then shuffle again (still the same tower for the same seed)
  for (let attempt = 0; attempt < 30; attempt++) {
    const f = buildFloor(seed, index, attempt);
    const n = f.rooms.length;
    if (n >= 6 && n <= 9 && f.rooms.some((x) => x.kind === 'treasure')) return f;
  }
  return buildFloor(seed, index, 0);
}

function buildFloor(seed: number, index: number, attempt: number): Floor {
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
  const length = 5 + (r() < 0.5 ? 1 : 0);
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
  const branches = 1 + (r() < 0.6 ? 1 : 0);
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
      if (long && !at.has(key(x2, y2)) && rooms.length + 2 <= 9) {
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
    const n = Math.min(6, 2 + FLOORS[index].level + Math.floor(room.depth / 2) + (room.kind === 'stairs' ? 1 : 0));
    for (let i = 0; i < n; i++) room.wave.push(pool[Math.floor(r() * pool.length)]);
  }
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

// ---------------------------------------------------------------- charms

export type CharmId =
  | 'socks' | 'jam' | 'firefly' | 'bigpuff' | 'quickpuff' | 'triple' | 'blue' | 'tea' | 'toasty' | 'magnet'
  | 'penny' | 'scarf' | 'boots' | 'bouncy' | 'sleepy' | 'burst' | 'longpuff' | 'jelly' | 'secondwind' | 'moths';

export interface CharmDef { id: CharmId; name: string; says: string; colour: string; power?: boolean }

export const CHARMS: CharmDef[] = [
  { id: 'socks', name: 'Bouncy Socks', says: 'Dash twice!', colour: '#F2729B' },
  { id: 'jam', name: 'Jam Shield', says: 'Blocks one bump in every room', colour: '#E5484D' },
  { id: 'firefly', name: 'Firefly Friend', says: 'A friend who puffs too', colour: '#C7E86A' },
  { id: 'bigpuff', name: 'Big Puff', says: 'Bigger, stronger puffs', colour: '#F28C28' },
  { id: 'quickpuff', name: 'Quick Puff', says: 'Puff faster', colour: '#FFB84D' },
  { id: 'triple', name: 'Triple Puff', says: 'Three puffs at once', colour: '#F2C14E' },
  { id: 'blue', name: 'Blue Flame', says: 'Puffs go right through', colour: '#6C9BD2' },
  { id: 'tea', name: 'Warm Tea', says: 'One more heart', colour: '#9ED0F0' },
  { id: 'toasty', name: 'Toasty Toes', says: 'Dashing leaves warm sparks', colour: '#FF8A5B' },
  { id: 'magnet', name: 'Ember Magnet', says: 'Embers zoom to you', colour: '#E8443A' },
  { id: 'penny', name: 'Lucky Penny', says: 'More embers', colour: '#FFC93C' },
  { id: 'scarf', name: 'Cosy Scarf', says: 'Heal a little after each room', colour: '#B48CF2' },
  { id: 'boots', name: 'Spark Boots', says: 'Walk faster', colour: '#5EE0C8' },
  { id: 'bouncy', name: 'Bouncy Puff', says: 'Puffs bounce off walls', colour: '#7BC74D' },
  { id: 'sleepy', name: 'Sleepy Song', says: 'Button: everyone naps', colour: '#8EA7E9', power: true },
  { id: 'burst', name: 'Lantern Burst', says: 'Button: a ring of flame', colour: '#F28C28', power: true },
  { id: 'longpuff', name: 'Long Puff', says: 'Puffs fly further', colour: '#FDE68A' },
  { id: 'jelly', name: 'Wobble Jelly', says: 'Bumps push baddies away', colour: '#F9A8D4' },
  { id: 'secondwind', name: 'Second Wind', says: 'Relight once when tired', colour: '#FDF3E1' },
  { id: 'moths', name: 'Moth Friends', says: 'Moths circle and bonk', colour: '#D6C8F5' },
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
  /** Highest floor reached (1 to 3), and whether the Great Lantern was relit. */
  bestFloor: number;
  lanternLit: boolean;
  bosses: string[];
  runs: number;
  starter: CharmId | null;
  daily: { date: string; best: number };
  introSeen?: boolean;
}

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

/** Hearts at the start of a run: 3, +1 per upgrade, +2 with assist. */
export function startHearts(s: TowerSave, assist: boolean): number {
  return 3 + s.upgrades.hearts + (assist ? 2 : 0);
}

/** Daily Tower score: floors count most, then rooms, then embers. */
export function dailyScore(floor: number, rooms: number, embers: number, lantern: boolean): number {
  return floor * 1000 + rooms * 100 + embers + (lantern ? 2000 : 0);
}
