/**
 * Comet Couriers' cargo contracts and credits, shared by the game, the wallet
 * kept on a device, and the home server.
 *
 * The home server keeps each player's Comet wallet and is the only thing that
 * changes it there: it hands out a token when a contract is loaded, checks the
 * delivery was possible when it ends, and works out the pay itself.
 *
 * This file imports nothing (the server loads it directly). The places and
 * Star Lane gates are copies of the game's data; tests check they match.
 */

export type RegionKey = 'sparkle' | 'central' | 'bloom';
export type StopId = 'central' | 'jellybean' | 'hootle' | 'fizz' | 'bloom';
export type CargoKind = 'parcel' | 'fragile' | 'heavy' | 'medical' | 'food' | 'rare' | 'science';

/** Where cargo is picked up and dropped off (the landing ring or dock). */
export const STOPS: Record<StopId, { region: RegionKey; x: number; z: number; name: string }> = {
  central: { region: 'central', x: 0, z: 13.5, name: 'Comet Central' },
  jellybean: { region: 'sparkle', x: 0, z: 0, name: 'Jellybean' },
  hootle: { region: 'sparkle', x: 170, z: -150, name: 'Hootle Moon' },
  fizz: { region: 'sparkle', x: -190, z: -135, name: 'Fizz' },
  bloom: { region: 'bloom', x: 0, z: 14, name: 'Bloom Market' },
};
/** Star Lane gates: in `region`, leading to `to`. */
export const GATES: { region: RegionKey; to: RegionKey; x: number; z: number }[] = [
  { region: 'sparkle', to: 'central', x: -150, z: 290 },
  { region: 'central', to: 'sparkle', x: -240, z: 250 },
  { region: 'central', to: 'bloom', x: 260, z: 230 },
  { region: 'bloom', to: 'central', x: 0, z: 300 },
];
/** How long a Star Lane trip takes (s). */
export const LANE_SECS = 2.6;
/** Faster than any ship can fly, even fully upgraded and boosting all the way (units/s). */
export const MAX_SHIP_SPEED = 70;
/** Most credits a player can earn in one day. */
export const DAILY_LIMIT = 1500;
/** Contracts on the board each day. */
export const CONTRACTS_PER_DAY = 6;

export const CARGO: Record<CargoKind, { name: string; pay: number; fragile: boolean; heavy: boolean }> = {
  parcel: { name: 'Parcels', pay: 1, fragile: false, heavy: false },
  fragile: { name: 'Glass lanterns', pay: 1.3, fragile: true, heavy: false },
  heavy: { name: 'Moon rocks', pay: 1.4, fragile: false, heavy: true },
  medical: { name: 'Medicine', pay: 1.3, fragile: false, heavy: false },
  food: { name: 'Star-fruit', pay: 1.1, fragile: false, heavy: false },
  rare: { name: 'Rare crystals', pay: 1.6, fragile: true, heavy: false },
  science: { name: 'Science kit', pay: 1.5, fragile: true, heavy: true },
};
export const CARGO_KINDS = Object.keys(CARGO) as CargoKind[];

export interface Contract {
  id: string;
  from: StopId;
  to: StopId;
  kind: CargoKind;
  /** How many crates: needs that much cargo bay. */
  crates: 1 | 2 | 3;
  /** Time-sensitive: a bonus for arriving on time. */
  rush: boolean;
  /** Seconds for the best grade, and for a good one. */
  par: [number, number];
  /** Credits for a perfect delivery. */
  pay: number;
  /** Reputation for a perfect delivery. */
  rep: number;
}

const ADJ: Record<RegionKey, RegionKey[]> = { sparkle: ['central'], central: ['sparkle', 'bloom'], bloom: ['central'] };

/** The regions in order from one to another, both ends included. */
export function regionPath(a: RegionKey, b: RegionKey): RegionKey[] {
  const prev = new Map<RegionKey, RegionKey | null>([[a, null]]);
  const q: RegionKey[] = [a];
  while (q.length) { const r = q.shift()!; for (const n of ADJ[r]) if (!prev.has(n)) { prev.set(n, r); q.push(n); } }
  const path: RegionKey[] = [];
  for (let r: RegionKey | null = b; r; r = prev.get(r) ?? null) path.unshift(r);
  return path;
}

/** The shortest flying distance between two stops (through Star Lanes) and how many lanes. */
export function routeOf(from: StopId, to: StopId): { dist: number; hops: number } {
  const a = STOPS[from], b = STOPS[to];
  const path = regionPath(a.region, b.region);
  let dist = 0, x = a.x, z = a.z;
  for (let i = 0; i + 1 < path.length; i++) {
    const out = GATES.find((g) => g.region === path[i] && g.to === path[i + 1])!;
    dist += Math.hypot(out.x - x, out.z - z);
    const inn = GATES.find((g) => g.region === path[i + 1] && g.to === path[i])!;
    x = inn.x; z = inn.z;
  }
  dist += Math.hypot(b.x - x, b.z - z);
  return { dist, hops: path.length - 1 };
}

/** The fastest a delivery could possibly be flown (s). */
export function minSeconds(from: StopId, to: StopId): number {
  const r = routeOf(from, to);
  // You come out of a Star Lane 20 units past its gate
  return Math.max(0, r.dist - r.hops * 40) / MAX_SHIP_SPEED + r.hops * LANE_SECS * 0.9;
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rand(seed: number): () => number {
  let a = seed || 1;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Today's key, like 2026-12-11. */
export function dayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** The Cargo Terminal's contracts for a day: the same on every device and on the server. */
export function contractsFor(day: string): Contract[] {
  const r = rand(hash('comet-cargo-' + day));
  const dests: StopId[] = ['jellybean', 'hootle', 'fizz', 'bloom'];
  const out: Contract[] = [];
  let big = 0;
  const first = Math.floor(r() * 4);
  for (let i = 0; i < CONTRACTS_PER_DAY; i++) {
    // Every place gets at least one contract, then any
    const to = i < dests.length ? dests[(first + i) % 4] : dests[Math.floor(r() * 4)];
    let kind = CARGO_KINDS[Math.floor(r() * CARGO_KINDS.length)];
    // No two contracts carry the same cargo to the same place
    while (out.some((o) => o.to === to && o.kind === kind)) kind = CARGO_KINDS[(CARGO_KINDS.indexOf(kind) + 1) % CARGO_KINDS.length];
    // The first two always fit the starter ship's cargo bay
    let crates = (i < 2 ? 1 : 1 + Math.floor(r() * 3)) as 1 | 2 | 3;
    if (crates === 3 && big >= 1) crates = 2;
    if (crates === 3) big++;
    const rush = kind === 'medical' ? r() < 0.6 : r() > 0.8;
    const { dist, hops } = routeOf('central', to);
    // Cruising speed is 26; heavy cargo flies slower
    const est = dist / (26 * (CARGO[kind].heavy ? 0.78 : 1)) + hops * LANE_SECS + 8;
    const par: [number, number] = [Math.round(est * (rush ? 1.15 : 1.35)), Math.round(est * 2.2)];
    const pay = Math.round(((40 + dist * 0.12) * CARGO[kind].pay * (1 + 0.35 * (crates - 1)) * (rush ? 1.25 : 1)) / 5) * 5;
    const rep = 1 + (crates >= 2 ? 1 : 0) + (rush ? 1 : 0);
    out.push({ id: `cargo-${day}-${i + 1}`, from: 'central', to, kind, crates, rush, par, pay, rep });
  }
  return out;
}

export const contractById = (id: string, day: string): Contract | null => contractsFor(day).find((c) => c.id === id) ?? null;

export type Grade = 'super' | 'great' | 'good';
export interface DeliveryResult { secs: number; condition: number; hops: number }

/** How the delivery went: time, cargo condition and route all count. Never fails a finished delivery. */
export function gradeDelivery(c: Contract, r: DeliveryResult): { score: number; grade: Grade; stars: 1 | 2 | 3; onTime: boolean } {
  const onTime = r.secs <= c.par[0];
  const time = onTime ? 1 : r.secs <= c.par[1] ? 0.6 : c.rush ? 0.2 : 0.35;
  const cond = Math.max(0, Math.min(1, r.condition));
  const route = r.hops <= routeOf(c.from, c.to).hops ? 1 : 0.7;
  const score = Math.round((0.45 * time + 0.35 * cond + 0.2 * route) * 100) / 100;
  const grade: Grade = score >= 0.85 ? 'super' : score >= 0.6 ? 'great' : 'good';
  return { score, grade, stars: grade === 'super' ? 3 : grade === 'great' ? 2 : 1, onTime };
}

// ---------------------------------------------------------------- the wallet

export interface CometWallet {
  credits: number;
  rep: number;
  /** Contracts delivered today (each pays once a day) and credits earned today. */
  day: string;
  done: string[];
  today: number;
  /** Lifetime totals for the Courier Office. */
  delivered: number;
}

export const newCometWallet = (): CometWallet => ({ credits: 0, rep: 0, day: '', done: [], today: 0, delivered: 0 });

export function isCometWallet(v: unknown): v is CometWallet {
  const w = v as CometWallet;
  return !!w && typeof w === 'object' && Number.isFinite(w.credits) && w.credits >= 0 && Number.isFinite(w.rep) && w.rep >= 0
    && typeof w.day === 'string' && Array.isArray(w.done) && w.done.every((x) => typeof x === 'string') && Number.isFinite(w.today) && Number.isFinite(w.delivered);
}

/** A new day clears the list of contracts done and the day's earnings. */
export function rollDay(w: CometWallet, day: string): CometWallet {
  return w.day === day ? w : { ...w, day, done: [], today: 0 };
}

/** Can this contract be started today? An error message, or null. */
export function checkStart(w: CometWallet, id: string, day: string): string | null {
  const c = contractById(id, day);
  if (!c) return 'No such contract today';
  if (rollDay(w, day).done.includes(id)) return 'Already delivered today';
  return null;
}

/** Is this delivery possible? An error message, or null. `elapsedMs` is real time since the token was given. */
export function checkDelivery(c: Contract, r: DeliveryResult, elapsedMs: number): string | null {
  if (![r.secs, r.condition, r.hops].every(Number.isFinite)) return 'Bad result';
  if (r.condition < 0 || r.condition > 1) return 'Bad condition';
  const min = minSeconds(c.from, c.to);
  if (r.hops < routeOf(c.from, c.to).hops || r.hops > 40) return 'Not a real route';
  if (r.secs < min || r.secs > 3 * 60 * 60) return 'Not a possible time';
  if (elapsedMs < min * 1000) return 'Too quick';
  return null;
}

/** Pays a delivery: credits and reputation, worked out here, never sent by the game. */
export function payDelivery(w0: CometWallet, c: Contract, r: DeliveryResult, day: string): { wallet: CometWallet; credits: number; rep: number; grade: Grade; stars: 1 | 2 | 3; onTime: boolean; limited: boolean } {
  const w = rollDay(w0, day);
  const g = gradeDelivery(c, r);
  let credits = Math.round((c.pay * (0.5 + 0.5 * g.score)) / 5) * 5;
  const room = Math.max(0, DAILY_LIMIT - w.today);
  const limited = credits > room;
  credits = Math.min(credits, room);
  const rep = g.grade === 'super' ? c.rep : g.grade === 'great' ? Math.max(1, c.rep - 1) : 1;
  return {
    wallet: { ...w, credits: w.credits + credits, rep: w.rep + rep, done: [...w.done, c.id], today: w.today + credits, delivered: w.delivered + 1 },
    credits, rep, grade: g.grade, stars: g.stars, onTime: g.onTime, limited,
  };
}
