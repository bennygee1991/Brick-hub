/**
 * Pay, village goals and the next job. Everything here is a pure function of
 * the data, the child's progress and a seed, so the simulator and the tests
 * can run thousands of jobs.
 */
import { z } from 'zod';
import economyJson from '../data/economy.json';
import type { Region } from '../data/schema';
import type { Job, JobResult } from './jobs';
import type { CjProgress } from './progress';
import type { CanGo } from './reach';
import { rng } from './rng';
import { stationFare } from './yard';

const Range = z.object({ base: z.number().int(), each: z.number().int(), min: z.number().int().min(1), max: z.number().int() });
export const EconomySchema = z.object({
  version: z.literal(1),
  note: z.string().optional(),
  passengers: Range,
  freight: Range,
  starBonus: z.number().int().min(0),
  goals: z.array(z.object({ id: z.string(), load: z.string(), from: z.string(), to: z.string(), need: z.number().int().positive(), builds: z.string() })),
  riders: z.array(z.string()).min(1),
}).strict();
export type Economy = z.infer<typeof EconomySchema>;
export const ECONOMY: Economy = EconomySchema.parse(economyJson);

/** What a train can carry: seats in coaches (ten frames), loads in open wagons (five frames). */
export interface Capacity { seats: number; loads: number; coaches: number; wagons: number }

export function capacity(cars: { holds: number; load: string }[]): Capacity {
  const coaches = cars.filter((c) => c.load === 'people');
  // Open wagons and hoppers both carry the village's loads (bricks, flour, stone)
  const wagons = cars.filter((c) => c.load === 'goods' || c.load === 'stone');
  return { seats: coaches.reduce((a, c) => a + c.holds, 0), loads: wagons.reduce((a, c) => a + c.holds, 0), coaches: coaches.length, wagons: wagons.length };
}

/** The fare or delivery fee, before the star bonus. `station` is the extra from the Junction's canopy and cafe (passengers only). */
export function fare(job: Job, e: Economy = ECONOMY, station = 0) {
  const r = job.kind === 'passengers' ? e.passengers : e.freight;
  return r.base + r.each * (job.count ?? 0) + (job.kind === 'passengers' ? station : 0);
}

/** The pay for a finished job, as the sum Ezra reads: fare + bonus = total. */
export function pay(job: Job, stars: number, e: Economy = ECONOMY, station = 0) {
  const f = fare(job, e, station);
  const bonus = e.starBonus * Math.max(0, stars - 1);
  return { fare: f, bonus, total: f + bonus };
}

/** How many wagons a freight load needs (5 to a wagon). */
export const wagonsFor = (loads: number) => Math.ceil(loads / 5);

/** Split a count into frames: [5, 3] for 8 in five frames; [10, 2] for 12 in ten frames. */
export function frames(count: number, size: number) {
  const out: number[] = [];
  for (let left = count; left > 0; left -= size) out.push(Math.min(size, left));
  return out;
}

export interface GoalState { id: string; got: number; need: number; built: boolean; builds: string; load: string; to: string; from: string }

export function goals(p: CjProgress, e: Economy = ECONOMY): GoalState[] {
  return e.goals.map((g) => ({ ...g, got: Math.min(g.need, p.goals[g.id] ?? 0), built: p.built.includes(g.id) }));
}

/**
 * Pay a finished job into the tin and count it toward the goals.
 * Returns the pay and any goal that has just been built.
 */
export function settle(p: CjProgress, r: JobResult, e: Economy = ECONOMY) {
  const money = pay(r.job, r.stars, e, stationFare(p));
  p.coppers += money.total;
  const built: string[] = [];
  for (const g of e.goals) {
    if (p.built.includes(g.id) || !r.job.goal || r.job.goal !== g.id) continue;
    p.goals[g.id] = (p.goals[g.id] ?? 0) + (r.job.count ?? 0);
    if (p.goals[g.id] >= g.need) { p.built.push(g.id); built.push(g.id); }
  }
  return { ...money, built };
}

/**
 * The next job. Every other job works toward the first village goal not
 * yet built, so the world fills up; the rest are passenger runs between
 * stops. `at` is where the train is now.
 */
export function nextJob(region: Region, p: CjProgress, here: { stop: string; platform: number }, cap: Capacity, n: number, seed: number, canGo: CanGo = () => true, e: Economy = ECONOMY): Job {
  const at = here.stop;
  const r = rng((seed * 7919 + n * 104729) >>> 0);
  const stops = region.stops.stops.filter((s) => s.platforms.length);
  const plat = (id: string) => (id === at ? here.platform : stops.find((s) => s.id === id)!.platforms[0].number);
  const open = e.goals.filter((g) => !p.built.includes(g.id));
  const at1 = (id: string) => ({ stop: id, platform: plat(id) });
  const goal = open.find((g) => (g.load !== 'people' ? cap.loads > 0 : cap.seats > 0)
    && canGo(here, at1(g.from)) && canGo(at1(g.from), at1(g.to)));
  if (goal && n % 2 === 1) {
    const kind = goal.load === 'people' ? 'passengers' : 'freight';
    const most = kind === 'passengers' ? Math.min(cap.seats, e.passengers.max) : Math.min(cap.loads, e.freight.max);
    const least = Math.min(most, kind === 'passengers' ? e.passengers.min : e.freight.min);
    const count = least + r.int(most - least + 1);
    const legs = goal.from === at ? [goal.to] : [goal.from, goal.to];
    return {
      id: `${goal.id}-${n}`, kind, count, cargo: goal.load, goal: goal.id, rider: kind === 'passengers' ? r.pick(e.riders) : undefined,
      stops: legs.map((s) => ({ stop: s, platform: plat(s) })),
    };
  }
  // A passenger run from here to somewhere else.
  const to = r.pick(stops.filter((s) => s.id !== at && canGo(here, at1(s.id))));
  const lo = Math.min(cap.seats, e.passengers.min), hi = Math.min(cap.seats, e.passengers.max);
  const count = lo + r.int(hi - lo + 1);
  return { id: `run-${n}`, kind: 'passengers', count, cargo: 'people', rider: r.pick(e.riders), stops: [{ stop: at, platform: plat(at) }, { stop: to.id, platform: plat(to.id) }] };
}
