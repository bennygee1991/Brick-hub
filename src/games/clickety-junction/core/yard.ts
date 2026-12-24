/**
 * The Train Yard and Paint and Fix: which engine a child drives, which cars
 * are coupled behind it, and how each engine looks. Pure functions of the
 * child's progress, so the tests can check every rule. Prices and spending
 * are in economy/rules.ts.
 *
 * Pull: an engine moves twice its Pull in weight at full strength (the same
 * sum the railway itself uses), so a stronger engine takes a longer train.
 */
import { PAL } from '../../../core/palette';
import { carSpec, trainSpec, type TrainSpec } from '../data/schema';
import { PARTS, STATION, type Part, type PartSlot } from '../economy/rules';
import type { CjProgress } from './progress';

export { PARTS, STATION, YARD_CARS, YARD_TRAINS, type Part, type PartSlot, type StationId } from '../economy/rules';

/** The twelve paint tins: red, yellow, blue, green, orange, pink, teal, purple, lilac, sky, mint and navy. */
export const PAINTS: { id: string; name: string; colour: string }[] = [
  ['red', 'Red', PAL.red], ['yellow', 'Yellow', PAL.yellow], ['blue', 'Blue', PAL.blue], ['green', 'Green', PAL.leaf], ['orange', 'Orange', PAL.orange], ['pink', 'Pink', PAL.pink],
  ['teal', 'Teal', PAL.teal], ['purple', 'Purple', PAL.purple], ['lilac', 'Lilac', PAL.lilac], ['sky', 'Sky blue', PAL.sky], ['mint', 'Mint', PAL.mint], ['navy', 'Navy', PAL.navy],
].map(([id, name, colour]) => ({ id, name, colour }));
export const BODY_COLOURS = PAINTS.map((p) => p.colour);

export type Horn = 'whistle' | 'two-tone' | 'owl';
export type Lamp = 'round' | 'square' | 'star';
export type Cap = 'plain' | 'tall' | 'crown';
export interface Look {
  /** Body and trim paint. */
  colour: string; stripe: string | null;
  horn: Horn; lamp: Lamp; cap: Cap;
  /** The brass plate: a name, or none yet (then it shows the engine's number). */
  name: string | null; number: number;
  /** Jobs since its last wash. It gets a little dustier after every three. */
  dust: number;
}

export const defaultLook = (id: string, index = 0): Look => {
  const s = trainSpec(id);
  return { colour: s.colour, stripe: null, horn: s.kind === 'diesel' || s.kind === 'electric' ? 'two-tone' : 'whistle', lamp: 'round', cap: 'plain', name: null, number: index + 1, dust: 0 };
};

/** What a new driver has coupled up: the Little Tank Engine, a coach and two open wagons. */
export const STARTER = { engine: 'tank', consist: ['coach', 'open', 'open'] };
/** The longest train that fits the platforms, however strong the engine. */
export const MOST_CARS = 8;

export const looksOf = (p: CjProgress, id: string): Look => ({ ...defaultLook(id, Math.max(0, p.owned.indexOf(id))), ...(p.looks[id] ?? {}) });
/** How dusty it looks: 0 is clean, 3 is very dusty. */
export const dustLevel = (l: Look) => Math.min(3, Math.floor(l.dust / 3));

/** The part comes with the engine, or has been bought for it. */
export const hasPart = (p: CjProgress, train: string, part: Part) => (defaultLook(train) as unknown as Record<PartSlot, string>)[part.slot] === part.value || !!p.parts[train]?.includes(part.id);

/** The engine as the railway sees it, with its paint. */
export function drivenSpec(p: CjProgress, id = p.engine): TrainSpec {
  return { ...trainSpec(id), colour: looksOf(p, id).colour };
}

/** Extra Coppers on a passenger job from the station's canopy and cafe. */
export function stationFare(p: CjProgress) {
  return STATION.filter((s) => p.station.includes(s.id)).reduce((a, s) => a + s.fare, 0);
}

export const weightOf = (cars: string[]) => cars.reduce((a, c) => a + carSpec(c).weight, 0);
export const canPull = (engine: string) => trainSpec(engine).pull * 2;
export const pullOk = (engine: string, cars: string[]) => weightOf(cars) <= canPull(engine);
/** The Pull meter: how hard the engine works, 0 to 5 puffs (5 is as much as it can, 6 is too heavy). */
export const puffs = (engine: string, cars: string[]) => (pullOk(engine, cars) ? Math.ceil(weightOf(cars) / canPull(engine) * 5) : 6);

export type ConsistError = 'too-heavy' | 'too-long' | 'not-owned' | 'no-coach' | 'empty';

/** Is this a train that can do jobs? Not too heavy, only cars the child owns, and at least one coach for passengers. */
export function checkConsist(p: CjProgress, engine: string, cars: string[]): ConsistError | null {
  if (!cars.length) return 'empty';
  const used: Record<string, number> = {};
  for (const c of cars) used[c] = (used[c] ?? 0) + 1;
  if (!p.owned.includes(engine) || Object.entries(used).some(([c, n]) => n > (p.fleet[c] ?? 0))) return 'not-owned';
  if (cars.length > MOST_CARS) return 'too-long';
  if (!pullOk(engine, cars)) return 'too-heavy';
  if (!cars.some((c) => carSpec(c).load === 'people')) return 'no-coach';
  return null;
}

/** Couple the train up like this. A train that can't go yet is still kept, so a child can come back to it. */
export function setConsist(p: CjProgress, cars: string[]): ConsistError | null {
  const err = checkConsist(p, p.engine, cars);
  if (err !== 'not-owned' && err !== 'too-long') p.consist = [...cars];
  return err;
}

/** Cars not coupled to the train, waiting on the sidings. */
export function spareCars(p: CjProgress): string[] {
  const left = { ...p.fleet };
  for (const c of p.consist) left[c] = (left[c] ?? 0) - 1;
  return Object.entries(left).flatMap(([c, n]) => Array<string>(Math.max(0, n)).fill(c));
}

/** The train that goes out: the child's own, or as much of it as can go. */
export function readyTrain(p: CjProgress): { engine: string; cars: string[] } {
  if (!checkConsist(p, p.engine, p.consist)) return { engine: p.engine, cars: p.consist };
  const engine = p.owned.includes(p.engine) ? p.engine : STARTER.engine;
  const coach = p.consist.find((c) => carSpec(c).load === 'people' && p.fleet[c]) ?? 'coach';
  const cars = [coach];
  let used = false;
  for (const c of p.consist) {
    if (c === coach && !used) { used = true; continue; }
    if (!checkConsist(p, engine, [...cars, c])) cars.push(c);
  }
  return checkConsist(p, engine, cars) ? { ...STARTER, cars: STARTER.consist } : { engine, cars };
}

/** How the model is dressed (scenes/trainModels.ts). */
export function dressOf(p: CjProgress, id = p.engine) {
  const l = looksOf(p, id);
  return { stripe: l.stripe, name: l.name, number: l.number, lamp: l.lamp, cap: l.cap, dust: dustLevel(l) };
}
/** The big diesel has fans on its roof and no chimney, so no chimney tops for it. */
export const hasChimney = (id: string) => trainSpec(id).kind === 'tank' || trainSpec(id).kind === 'tender' || id === 'shunter';

export function chooseEngine(p: CjProgress, id: string): boolean {
  if (!p.owned.includes(id)) return false;
  p.engine = id;
  return true;
}

export function setLook(p: CjProgress, id: string, look: Partial<Look>): boolean {
  if (!p.owned.includes(id)) return false;
  for (const slot of ['horn', 'lamp', 'cap'] as const) {
    if (look[slot] === undefined) continue;
    const part = PARTS.find((x) => x.slot === slot && x.value === look[slot]);
    if (!part || !hasPart(p, id, part)) return false;
  }
  p.looks[id] = { ...looksOf(p, id), ...look };
  return true;
}
