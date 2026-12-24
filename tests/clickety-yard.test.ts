import { describe, expect, it } from 'vitest';
import { Sim } from '../src/games/clickety-junction/core/sim';
import { Cab, GLIDE_SWEET } from '../src/games/clickety-junction/core/cab';
import { JobRunner, type JobResult } from '../src/games/clickety-junction/core/jobs';
import { capacity, nextJob, pay, settle } from '../src/games/clickety-junction/core/economy';
import { freshProgress, loadProgress, memoryStore, type CjProgress } from '../src/games/clickety-junction/core/progress';
import { reachability } from '../src/games/clickety-junction/core/reach';
import { BotDriver } from '../src/games/clickety-junction/bot/driver';
import { MEADOWMERE, PROFILES, carSpec, trainSpec } from '../src/games/clickety-junction/data/schema';
import {
  STATION, UPGRADES, YARD_CARS, YARD_TRAINS, buyCar, buyStation, buyTrain, buyUpgrade, checkConsist, chooseEngine, drivenSpec, hooks, looksOf, setConsist, setLook, stationFare,
} from '../src/games/clickety-junction/core/yard';

const fresh = () => freshProgress(PROFILES.junior);

/** Drive jobs with a train, pressing Go and Stop like Ezra; the goods bot runs too. */
function drive(p: CjProgress, count: number) {
  const sim = new Sim(MEADOWMERE, { seed: 3, trains: [
    { spec: drivenSpec(p), cars: p.consist, at: { stop: 'junction', platform: 1, dir: 1 }, priority: true },
    { spec: 'shunter', cars: ['open', 'open', 'guard'], at: { stop: 'village', platform: 1, dir: 1 } },
  ] });
  const canGo = reachability(MEADOWMERE, p.engine, p.consist);
  const bot = new BotDriver(sim, 1, PROFILES.junior, 32, { platforms: sim.world.platforms.filter((q) => q.stop !== 'junction') });
  const cab = new Cab(sim, 0, PROFILES.junior, 1);
  const cap = capacity(sim.trains[0].cars);
  let here = { stop: 'junction', platform: 1 };
  const counts: number[] = [];
  for (let n = 0; n < count; n++) {
    const job = nextJob(MEADOWMERE, p, here, cap, p.jobsDone + n, 1, canGo);
    let res: JobResult | null = null;
    const runner = new JobRunner(sim, cab, job, { onDone: (r) => { res = r; } });
    let pressed = false;
    for (let t = 0; t < 20 * 600 && !res; t++) {
      if (cab.mode === 'idle' && cab.stopped && !cab.doorsOpen && runner.phase === 'drive' && cab.hint === 'go') { cab.go(); pressed = false; }
      if (!pressed && cab.mode === 'run' && cab.toStar() <= GLIDE_SWEET) { cab.stop(); pressed = true; }
      if (cab.hint === 'back' && cab.stopped) cab.back();
      cab.update(); runner.update(); bot.update(); sim.step();
      expect(sim.checkSafety()).toBeNull();
    }
    if (!res) throw new Error(`${p.engine}: job ${n} never finished`);
    settle(p, res);
    counts.push(job.count ?? 0);
    here = job.stops[job.stops.length - 1];
  }
  return counts;
}

describe('Clickety C5: the Train Yard and the Engine Shed', () => {
  it('everyone starts with the Little Tank Engine, a coach and two open wagons; old saves get them too', () => {
    const p = fresh();
    expect(p.owned).toEqual(['tank']);
    expect(p.consist).toEqual(['coach', 'open', 'open']);
    expect(hooks(p, 'tank')).toBe(3);
    // A save from before C5 (no yard fields) loads with the starter train and keeps its Coppers
    const old = memoryStore({ ...fresh(), coppers: 55 } as CjProgress);
    const raw = old.load() as Record<string, unknown>;
    for (const k of ['owned', 'fleet', 'engine', 'consist', 'looks', 'upgrades', 'station']) delete raw[k];
    const back = loadProgress({ load: () => raw, save: () => {} }, PROFILES.junior);
    expect(back.coppers).toBe(55);
    expect(back.engine).toBe('tank');
    expect(checkConsist(back, back.engine, back.consist)).toBeNull();
  });

  it('Ezra buys the Yard Shunter himself, and it pulls one more wagon than the starter', () => {
    const p = fresh();
    // He earns his Coppers by driving: with the starter train, about four jobs
    while (p.coppers < trainSpec('shunter').price) drive(p, 1), p.jobsDone++;
    expect(p.jobsDone).toBeLessThanOrEqual(6);
    const before = p.coppers;
    expect(buyTrain(p, 'shunter')).toEqual({ ok: true, left: before - 40 });
    expect(buyTrain(p, 'shunter')).toMatchObject({ ok: false, error: 'owned' });
    expect(chooseEngine(p, 'shunter')).toBe(true);
    expect(hooks(p, 'shunter')).toBe(hooks(p, 'tank') + 1);
    // One more open wagon, and all four hooks are used
    p.coppers += 15;
    expect(buyCar(p, 'open').ok).toBe(true);
    expect(setConsist(p, ['coach', 'open', 'open', 'open'])).toBeNull();
    expect(setConsist(p, ['coach', 'open', 'open', 'open', 'open'])).toBe('too-many');
    // The starter can't take four
    expect(checkConsist(p, 'tank', ['coach', 'open', 'open', 'open'])).toBe('too-many');
    // And it drives jobs with all four
    drive(p, 3);
  });

  it('not enough Coppers says how many more to go, and spends nothing', () => {
    const p = fresh();
    p.coppers = 25;
    expect(buyTrain(p, 'shunter')).toEqual({ ok: false, error: 'coppers', need: 15 });
    expect(p.coppers).toBe(25);
    expect(p.owned).toEqual(['tank']);
    expect(buyTrain(p, 'glider')).toMatchObject({ ok: false, error: 'unknown' });
  });

  it('hooking on: within the hooks, only cars you own, and always a coach', () => {
    const p = fresh();
    expect(checkConsist(p, 'tank', ['open', 'open'])).toBe('no-coach');
    expect(checkConsist(p, 'tank', ['coach', 'coach'])).toBe('not-owned');
    expect(checkConsist(p, 'tank', [])).toBe('empty');
    expect(setConsist(p, ['open', 'coach'])).toBeNull();
    // A bigger boiler adds a hook
    p.coppers = 30;
    expect(buyUpgrade(p, 'tank', 'boiler').ok).toBe(true);
    expect(hooks(p, 'tank')).toBe(4);
    expect(buyUpgrade(p, 'tank', 'boiler')).toMatchObject({ ok: false, error: 'owned' });
    expect(buyUpgrade(p, 'shunter', 'boiler')).toMatchObject({ ok: false, error: 'unknown' });
  });

  it('a smaller engine keeps the coach when the cars are too many for its hooks', () => {
    const p = fresh();
    p.owned.push('tender');
    p.fleet = { coach: 1, open: 6 };
    chooseEngine(p, 'tender');
    expect(setConsist(p, ['open', 'open', 'open', 'open', 'open', 'coach'])).toBeNull();
    chooseEngine(p, 'tank');
    expect(p.consist).toHaveLength(3);
    expect(p.consist[0]).toBe('coach');
    expect(checkConsist(p, 'tank', p.consist)).toBeNull();
    expect(chooseEngine(p, 'mainline')).toBe(false);
  });

  it('paint is free; numbers are 1 to 20; other whistles need the New whistle upgrade', () => {
    const p = fresh();
    expect(setLook(p, 'tank', { colour: '#8B5CC7', stripe: '#FFFFFF', number: 7 })).toBe(true);
    expect(looksOf(p, 'tank')).toMatchObject({ colour: '#8B5CC7', stripe: '#FFFFFF', number: 7, horn: 'whistle' });
    expect(drivenSpec(p).colour).toBe('#8B5CC7');
    expect(setLook(p, 'tank', { number: 21 })).toBe(false);
    expect(setLook(p, 'tank', { horn: 'chime' })).toBe(false);
    p.coppers = 10;
    buyUpgrade(p, 'tank', 'horn');
    expect(setLook(p, 'tank', { horn: 'chime' })).toBe(true);
    expect(setLook(p, 'shunter', { colour: '#FFFFFF' })).toBe(false);
  });

  it('the canopy and the cafe add a Copper to passenger jobs, not to freight', () => {
    const p = fresh();
    p.coppers = 200;
    for (const s of STATION) expect(buyStation(p, s.id).ok).toBe(true);
    expect(stationFare(p)).toBe(2);
    const people = { id: 'x', kind: 'passengers' as const, count: 5, cargo: 'people', stops: [] };
    const goods = { id: 'y', kind: 'freight' as const, count: 5, cargo: 'bricks', stops: [] };
    expect(pay(people, 1, undefined, stationFare(p)).total).toBe(pay(people, 1).total + 2);
    expect(pay(goods, 1, undefined, stationFare(p)).total).toBe(pay(goods, 1).total);
    expect(buyStation(p, 'cafe')).toMatchObject({ ok: false, error: 'owned' });
  });

  it('bigger trains carry more: big coaches and more wagons mean bigger jobs', () => {
    const big = capacity(['big_coach', 'coach', 'open', 'hopper', 'open'].map(carSpec));
    expect(big).toMatchObject({ seats: 30, loads: 15 });
    const p = fresh();
    p.owned.push('mainline'); p.fleet = { big_coach: 1, coach: 1, open: 6 };
    chooseEngine(p, 'mainline');
    setConsist(p, ['big_coach', 'coach', 'open', 'open', 'open', 'open', 'open', 'open']);
    const counts = drive(p, 6);
    expect(Math.max(...counts)).toBeGreaterThan(10);
    expect(Math.max(...counts)).toBeLessThanOrEqual(20);
  });

  it('every engine the Yard sells finishes jobs safely with all its hooks used (and a bigger boiler)', () => {
    for (const id of YARD_TRAINS) {
      const p = fresh();
      p.owned = [...YARD_TRAINS]; p.fleet = { coach: 2, big_coach: 1, open: 9, hopper: 2, guard: 1 };
      p.upgrades[id] = ['boiler'];
      chooseEngine(p, id);
      const n = hooks(p, id);
      const cars = ['big_coach', 'coach', ...Array(Math.max(0, n - 3)).fill('open'), 'guard'].slice(0, n);
      expect(setConsist(p, cars)).toBeNull();
      drive(p, 3);
    }
  }, 120_000);

  it('every price is a whole number of Coppers, and everything sold has data', () => {
    for (const id of YARD_TRAINS) expect(trainSpec(id).price).toBeGreaterThanOrEqual(0);
    for (const id of YARD_CARS) expect(carSpec(id).price).toBeGreaterThan(0);
    for (const u of UPGRADES) expect(Number.isInteger(u.price)).toBe(true);
  });
});
