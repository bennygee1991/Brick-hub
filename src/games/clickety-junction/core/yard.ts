/**
 * The Train Yard and the Engine Shed: what each child owns, which engine they
 * drive, which cars are hooked on behind it, its paint and its upgrades.
 * Pure functions of the child's progress, so the tests can check every rule.
 *
 * Pull is shown as hooks: an engine with Pull 4 has 4 hooks, so it can pull
 * 4 coaches or wagons. A bigger boiler adds one more hook.
 */
import { PAL } from '../../../core/palette';
import { CARS, TRAINS, carSpec, trainSpec, type TrainSpec } from '../data/schema';
import type { CjProgress } from './progress';

/** The engines and cars the Train Yard sells on the Meadowmere line (the rest come with new lines). */
export const YARD_TRAINS = ['tank', 'shunter', 'branch', 'tender', 'mainline'] as const;
export const YARD_CARS = ['coach', 'big_coach', 'observation', 'open', 'hopper', 'guard'] as const;

export type UpgradeId = 'boiler' | 'lamps' | 'horn';
export interface Upgrade { id: UpgradeId; name: string; price: number; does: string }
export const UPGRADES: Upgrade[] = [
  { id: 'boiler', name: 'Bigger boiler', price: 30, does: 'One more hook, so it can pull one more car.' },
  { id: 'lamps', name: 'Bright lamps', price: 15, does: 'Big golden lamps that shine at the front.' },
  { id: 'horn', name: 'New whistle', price: 10, does: 'Choose a different whistle or horn sound.' },
];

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

/** Paint: free to change, as often as you like. */
/** The twelve paint tins: red, yellow, blue, green, orange, pink, teal, purple, lilac, sky, mint and navy. */
export const BODY_COLOURS = [PAL.red, PAL.yellow, PAL.blue, PAL.leaf, PAL.orange, PAL.pink, PAL.teal, PAL.purple, PAL.lilac, PAL.sky, PAL.mint, PAL.navy] as string[];
export const STRIPE_COLOURS = [PAL.white, ...BODY_COLOURS];
export const HORNS = ['whistle', 'peep', 'two-tone', 'chime'] as const;
export type Horn = typeof HORNS[number];

export interface Look { colour: string; stripe: string | null; number: number; horn: Horn }

export const defaultLook = (id: string, index = 0): Look => {
  const s = trainSpec(id);
  return { colour: s.colour, stripe: null, number: index + 1, horn: s.kind === 'diesel' || s.kind === 'electric' ? 'two-tone' : 'whistle' };
};

/** What a new driver owns: the Little Tank Engine, a coach and two open wagons. */
export const STARTER = { engine: 'tank', cars: { coach: 1, open: 2 } as Record<string, number>, consist: ['coach', 'open', 'open'] };

export const looksOf = (p: CjProgress, id: string): Look => ({ ...defaultLook(id, Math.max(0, p.owned.indexOf(id))), ...(p.looks[id] ?? {}) });
export const hasUpgrade = (p: CjProgress, id: string, u: UpgradeId) => (p.upgrades[id] ?? []).includes(u);

/** How many hooks an engine has: its Pull, plus one for a bigger boiler. */
export function hooks(p: CjProgress, id: string) {
  return trainSpec(id).pull + (hasUpgrade(p, id, 'boiler') ? 1 : 0);
}

/** The engine as the railway sees it, with its paint. */
export function drivenSpec(p: CjProgress, id = p.engine): TrainSpec {
  return { ...trainSpec(id), colour: looksOf(p, id).colour };
}

/** Extra Coppers on a passenger job from the station's canopy and cafe. */
export function stationFare(p: CjProgress) {
  return STATION.filter((s) => p.station.includes(s.id)).reduce((a, s) => a + s.fare, 0);
}

export type BuyError = 'coppers' | 'owned' | 'unknown';
export type BuyResult = { ok: true; left: number } | { ok: false; error: BuyError; need?: number };

function spend(p: CjProgress, price: number): BuyResult {
  if (p.coppers < price) return { ok: false, error: 'coppers', need: price - p.coppers };
  p.coppers -= price;
  return { ok: true, left: p.coppers };
}

export function buyTrain(p: CjProgress, id: string): BuyResult {
  if (!(YARD_TRAINS as readonly string[]).includes(id) || !TRAINS.some((t) => t.id === id)) return { ok: false, error: 'unknown' };
  if (p.owned.includes(id)) return { ok: false, error: 'owned' };
  const r = spend(p, trainSpec(id).price);
  if (r.ok) p.owned.push(id);
  return r;
}

/** Cars can be bought more than once: three open wagons are three open wagons. */
export function buyCar(p: CjProgress, id: string): BuyResult {
  if (!(YARD_CARS as readonly string[]).includes(id) || !CARS.some((c) => c.id === id)) return { ok: false, error: 'unknown' };
  const r = spend(p, carSpec(id).price);
  if (r.ok) p.fleet[id] = (p.fleet[id] ?? 0) + 1;
  return r;
}

export function buyUpgrade(p: CjProgress, train: string, u: UpgradeId): BuyResult {
  const up = UPGRADES.find((x) => x.id === u);
  if (!up || !p.owned.includes(train)) return { ok: false, error: 'unknown' };
  if (hasUpgrade(p, train, u)) return { ok: false, error: 'owned' };
  const r = spend(p, up.price);
  if (r.ok) p.upgrades[train] = [...(p.upgrades[train] ?? []), u];
  return r;
}

export function buyStation(p: CjProgress, id: StationId): BuyResult {
  const s = STATION.find((x) => x.id === id);
  if (!s) return { ok: false, error: 'unknown' };
  if (p.station.includes(id)) return { ok: false, error: 'owned' };
  const r = spend(p, s.price);
  if (r.ok) p.station.push(id);
  return r;
}

export type ConsistError = 'too-many' | 'not-owned' | 'no-coach' | 'empty';

/** Is this a train that can do jobs? Within the hooks, cars it owns, and at least one coach for passengers. */
export function checkConsist(p: CjProgress, engine: string, cars: string[]): ConsistError | null {
  if (!cars.length) return 'empty';
  if (cars.length > hooks(p, engine)) return 'too-many';
  const used: Record<string, number> = {};
  for (const c of cars) used[c] = (used[c] ?? 0) + 1;
  if (Object.entries(used).some(([c, n]) => n > (p.fleet[c] ?? 0))) return 'not-owned';
  if (!cars.some((c) => carSpec(c).load === 'people')) return 'no-coach';
  return null;
}

export function setConsist(p: CjProgress, cars: string[]): ConsistError | null {
  const err = checkConsist(p, p.engine, cars);
  if (!err) p.consist = [...cars];
  return err;
}

/** Drive another engine: the cars stay hooked on, as many as its hooks hold (coaches first). */
export function chooseEngine(p: CjProgress, id: string): boolean {
  if (!p.owned.includes(id)) return false;
  p.engine = id;
  const n = hooks(p, id);
  if (p.consist.length > n) {
    const coach = p.consist.find((c) => carSpec(c).load === 'people');
    const rest = p.consist.filter((_, i) => i !== p.consist.indexOf(coach!));
    p.consist = (coach ? [coach, ...rest] : rest).slice(0, n);
  }
  return true;
}

export function setLook(p: CjProgress, id: string, look: Partial<Look>): boolean {
  if (!p.owned.includes(id)) return false;
  if (look.horn && look.horn !== looksOf(p, id).horn && !hasUpgrade(p, id, 'horn')) return false;
  if (look.number !== undefined && !(Number.isInteger(look.number) && look.number >= 1 && look.number <= 20)) return false;
  p.looks[id] = { ...looksOf(p, id), ...look };
  return true;
}

/** Weight behind the engine (for Ebony-Rose: Pull vs weight). */
export const weightOf = (cars: string[]) => cars.reduce((a, c) => a + carSpec(c).weight, 0);
