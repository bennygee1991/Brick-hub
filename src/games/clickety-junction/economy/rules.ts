/**
 * The Copper tin's rules: what everything costs and what each change does.
 * Pure, with no browser or game code, because the home server runs exactly
 * the same rules (server/server.ts, api/clickety).
 *
 * Only Coppers are ever spent here. Town coins are never touched.
 */
import carsJson from '../data/cars.json' with { type: 'json' };
import trainsJson from '../data/trains.json' with { type: 'json' };

interface Priced { id: string; price: number }
const list = (j: unknown): Priced[] => (Array.isArray(j) ? j : Object.values(j as object).find(Array.isArray)) as Priced[];
const TRAIN_PRICE = new Map(list(trainsJson).map((t) => [t.id, t.price]));
const CAR_PRICE = new Map(list(carsJson).map((c) => [c.id, c.price]));

/** What the Train Yard sells on the Meadowmere line (the rest come with new lines). */
export const YARD_TRAINS = ['tank', 'shunter', 'branch', 'tender', 'mainline'] as const;
export const YARD_CARS = ['coach', 'big_coach', 'observation', 'open', 'hopper', 'guard'] as const;
/** The cars everyone starts with. They came with the railway, so they can't be sold. */
export const STARTER_CARS: Record<string, number> = { coach: 1, open: 2 };

export type PartSlot = 'horn' | 'lamp' | 'cap';
export interface Part { id: string; slot: PartSlot; value: string; name: string; price: number }
/** The first of each kind comes with the engine; the others are bought once for each engine. */
export const PARTS: Part[] = [
  { id: 'horn-whistle', slot: 'horn', value: 'whistle', name: 'Toot whistle', price: 15 },
  { id: 'horn-two-tone', slot: 'horn', value: 'two-tone', name: 'Two-tone horn', price: 15 },
  { id: 'horn-owl', slot: 'horn', value: 'owl', name: 'Owl hoot', price: 25 },
  { id: 'lamp-round', slot: 'lamp', value: 'round', name: 'Round lamp', price: 15 },
  { id: 'lamp-square', slot: 'lamp', value: 'square', name: 'Square lamp', price: 15 },
  { id: 'lamp-star', slot: 'lamp', value: 'star', name: 'Star lamp', price: 30 },
  { id: 'cap-plain', slot: 'cap', value: 'plain', name: 'Plain chimney', price: 15 },
  { id: 'cap-tall', slot: 'cap', value: 'tall', name: 'Tall chimney', price: 20 },
  { id: 'cap-crown', slot: 'cap', value: 'crown', name: 'Crown chimney', price: 40 },
];
/** A fresh coat of paint, after each engine's first free one. */
export const PAINT_PRICE = 5;

export type StationId = 'flowers' | 'benches' | 'clock' | 'canopy' | 'cafe';
export interface StationUp { id: StationId; name: string; price: number; fare: number; does: string }
/** Decorations for Clickety Junction station. The canopy and the cafe bring more people: +1 Copper on passenger jobs. */
export const STATION: StationUp[] = [
  { id: 'flowers', name: 'Flower boxes', price: 15, fare: 0, does: 'Flowers along the platform.' },
  { id: 'benches', name: 'Benches', price: 20, fare: 0, does: 'Benches for people to wait on.' },
  { id: 'clock', name: 'Platform clock', price: 30, fare: 0, does: 'A big clock on a post.' },
  { id: 'canopy', name: 'Canopy', price: 50, fare: 1, does: 'A roof over the platform. More people come: +1 Copper on passenger jobs.' },
  { id: 'cafe', name: 'Cafe', price: 70, fare: 1, does: 'A little cafe. More people come: +1 Copper on passenger jobs.' },
];

/** The part of a child's progress that Coppers can change. */
export interface Wallet {
  coppers: number;
  owned: string[];
  fleet: Record<string, number>;
  /** Parts bought for each engine. */
  parts: Record<string, string[]>;
  /** How many times each engine has been painted (the first is free). */
  painted: Record<string, number>;
  station: string[];
}

export type Op =
  | { op: 'earn'; n: number }
  | { op: 'buy-train' | 'buy-car' | 'sell-car' | 'buy-station'; id: string }
  | { op: 'buy-part'; train: string; id: string }
  | { op: 'paint'; train: string };
export type OpError = 'coppers' | 'owned' | 'unknown' | 'not-yours';
export type OpResult = { ok: true; wallet: Wallet; left: number } | { ok: false; error: OpError; need?: number };

/** More than any one job can pay. */
export const MOST_PER_JOB = 80;

export const newWallet = (): Wallet => ({ coppers: 0, owned: ['tank'], fleet: { ...STARTER_CARS }, parts: {}, painted: {}, station: [] });

export const walletOf = (p: Wallet): Wallet => ({
  coppers: p.coppers, owned: [...p.owned], fleet: { ...p.fleet }, station: [...p.station], painted: { ...p.painted },
  parts: Object.fromEntries(Object.entries(p.parts).map(([k, v]) => [k, [...v]])),
});

export const trainPrice = (id: string) => TRAIN_PRICE.get(id) ?? 0;
export const carPrice = (id: string) => CAR_PRICE.get(id) ?? 0;
export const paintPrice = (w: Wallet, train: string) => (w.painted[train] ? PAINT_PRICE : 0);
export const canSell = (w: Wallet, id: string) => (w.fleet[id] ?? 0) > (STARTER_CARS[id] ?? 0);

/** One change to a wallet. The wallet passed in is never changed. */
export function applyOp(from: Wallet, o: Op): OpResult {
  const w = walletOf(from);
  const no = (error: OpError): OpResult => ({ ok: false, error });
  const pay = (price: number, then: () => void): OpResult => {
    if (w.coppers < price) return { ok: false, error: 'coppers', need: price - w.coppers };
    w.coppers -= price;
    then();
    return { ok: true, wallet: w, left: w.coppers };
  };
  switch (o.op) {
    case 'earn':
      if (!Number.isInteger(o.n) || o.n < 0 || o.n > MOST_PER_JOB) return no('unknown');
      w.coppers += o.n;
      return { ok: true, wallet: w, left: w.coppers };
    case 'buy-train':
      if (!(YARD_TRAINS as readonly string[]).includes(o.id)) return no('unknown');
      if (w.owned.includes(o.id)) return no('owned');
      return pay(trainPrice(o.id), () => w.owned.push(o.id));
    case 'buy-car':
      if (!(YARD_CARS as readonly string[]).includes(o.id)) return no('unknown');
      return pay(carPrice(o.id), () => { w.fleet[o.id] = (w.fleet[o.id] ?? 0) + 1; });
    case 'sell-car':
      if (!CAR_PRICE.has(o.id) || !canSell(w, o.id)) return no('not-yours');
      w.fleet[o.id]--;
      if (!w.fleet[o.id]) delete w.fleet[o.id];
      w.coppers += carPrice(o.id);
      return { ok: true, wallet: w, left: w.coppers };
    case 'buy-station': {
      const s = STATION.find((x) => x.id === o.id);
      if (!s) return no('unknown');
      if (w.station.includes(s.id)) return no('owned');
      return pay(s.price, () => w.station.push(s.id));
    }
    case 'buy-part': {
      const part = PARTS.find((x) => x.id === o.id);
      if (!part) return no('unknown');
      if (!w.owned.includes(o.train)) return no('not-yours');
      if (w.parts[o.train]?.includes(part.id)) return no('owned');
      return pay(part.price, () => { w.parts[o.train] = [...(w.parts[o.train] ?? []), part.id]; });
    }
    case 'paint':
      if (!w.owned.includes(o.train)) return no('not-yours');
      return pay(paintPrice(w, o.train), () => { w.painted[o.train] = (w.painted[o.train] ?? 0) + 1; });
    default: return no('unknown');
  }
}

const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const words = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && /^[a-z0-9_-]{1,24}$/.test(x)))] : []);
const whole = (v: unknown, most: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(most, Math.floor(v))) : 0);

/** A safe wallet out of anything (a save from another tablet, or a damaged copy). Nothing good in it is dropped. */
export function mendWallet(v: unknown): Wallet {
  if (!obj(v)) return newWallet();
  const owned = words(v.owned);
  const counts = (x: unknown, most: number) => Object.fromEntries(Object.entries(obj(x) ? x : {}).filter(([k]) => /^[a-z0-9_-]{1,24}$/.test(k)).map(([k, n]) => [k, whole(n, most)]).filter(([, n]) => n));
  const fleet = counts(v.fleet, 99);
  for (const [k, n] of Object.entries(STARTER_CARS)) fleet[k] = Math.max(n, (fleet[k] as number) ?? 0);
  return {
    coppers: whole(v.coppers, 999_999), owned: owned.includes('tank') ? owned : ['tank', ...owned], fleet: fleet as Record<string, number>,
    parts: Object.fromEntries(Object.entries(obj(v.parts) ? v.parts : {}).map(([k, l]) => [k, words(l)])), painted: counts(v.painted, 9999) as Record<string, number>, station: words(v.station),
  };
}

export interface SentOp { nonce: string; o: Op }
export const isSentOp = (v: unknown): v is SentOp => obj(v) && typeof v.nonce === 'string' && /^[a-z0-9-]{6,40}$/.test(v.nonce) && obj(v.o) && typeof v.o.op === 'string';
/** The most changes sent in one go. */
export const MOST_OPS = 200;
