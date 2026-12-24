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
  MOST_CARS, PAINTS, PARTS, STATION, YARD_CARS, YARD_TRAINS, canPull, checkConsist, chooseEngine, dressOf, drivenSpec, dustLevel, looksOf, puffs, readyTrain, setConsist, setLook, spareCars, stationFare, weightOf,
} from '../src/games/clickety-junction/core/yard';
import { PAINT_PRICE, applyOp, paintPrice, type Op } from '../src/games/clickety-junction/economy/rules';
import { PLATE_NAMES, plateName } from '../src/games/clickety-junction/core/names';
import { visitResult } from '../src/games/clickety-junction/core/results';
import { nextStage, prevStage, recordJob } from '../src/games/clickety-junction/core/progress';

/** Buy or sell something the way the bank does. */
const act = (p: CjProgress, op: Op) => { const r = applyOp(p, op); if (r.ok) Object.assign(p, r.wallet); return r; };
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

describe('Clickety: the Train Yard', () => {
  it('everyone starts with the Little Tank Engine, a coach and two open wagons; old saves get them too', () => {
    const p = fresh();
    expect(p.owned).toEqual(['tank']);
    expect(p.consist).toEqual(['coach', 'open', 'open']);
    // A save from before the Yard loads with the starter train and keeps its Coppers
    const old = memoryStore({ ...fresh(), coppers: 55 } as CjProgress);
    const raw = old.load() as Record<string, unknown>;
    for (const k of ['owned', 'fleet', 'engine', 'consist', 'looks', 'parts', 'painted', 'station', 'capSeen', 'tootJobs']) delete raw[k];
    const back = loadProgress({ load: () => raw, save: () => {} }, PROFILES.junior);
    expect(back.coppers).toBe(55);
    expect(back.engine).toBe('tank');
    expect(back.capSeen).toBe(back.stage);
    expect(checkConsist(back, back.engine, back.consist)).toBeNull();
  });

  it('Ezra buys the Yard Shunter himself, and it pulls one more wagon than the starter', () => {
    const p = fresh();
    // He earns his Coppers by driving: with the starter train, about four jobs
    while (p.coppers < trainSpec('shunter').price) drive(p, 1), p.jobsDone++;
    expect(p.jobsDone).toBeLessThanOrEqual(6);
    const before = p.coppers;
    expect(act(p, { op: 'buy-train', id: 'shunter' }).ok).toBe(true);
    expect(p.coppers).toBe(before - 40);
    expect(act(p, { op: 'buy-train', id: 'shunter' })).toMatchObject({ ok: false, error: 'owned' });
    p.coppers += 15 * 6;
    for (let i = 0; i < 6; i++) expect(act(p, { op: 'buy-car', id: 'open' }).ok).toBe(true);
    const most = (engine: string) => { let n = 0; while (!checkConsist(p, engine, ['coach', ...Array<string>(n + 1).fill('open')])) n++; return n; };
    expect(most('shunter')).toBeGreaterThan(most('tank'));
    expect(chooseEngine(p, 'shunter')).toBe(true);
    const full = ['coach', ...Array<string>(most('shunter')).fill('open')];
    expect(setConsist(p, full)).toBeNull();
    // The starter can't move that one
    expect(checkConsist(p, 'tank', full)).toBe('too-heavy');
    drive(p, 3);
  });

  it('not enough Coppers says how many more to go, and spends nothing', () => {
    const p = fresh();
    p.coppers = 25;
    expect(act(p, { op: 'buy-train', id: 'shunter' })).toMatchObject({ ok: false, need: 15 });
    expect(p.coppers).toBe(25);
    expect(p.owned).toEqual(['tank']);
    expect(act(p, { op: 'buy-train', id: 'glider' })).toMatchObject({ ok: false, error: 'unknown' });
  });

  it('a car sells back for all it cost, but never the starters', () => {
    const p = fresh();
    p.coppers = 30;
    act(p, { op: 'buy-car', id: 'hopper' });
    expect(p.coppers).toBe(0);
    expect(act(p, { op: 'sell-car', id: 'hopper' }).ok).toBe(true);
    expect(p.coppers).toBe(30);
    expect(act(p, { op: 'sell-car', id: 'coach' }).ok).toBe(false);
    expect(act(p, { op: 'sell-car', id: 'open' }).ok).toBe(false);
  });

  it('coupling up: only cars you own, light enough, short enough, and always a coach', () => {
    const p = fresh();
    expect(checkConsist(p, 'tank', ['open', 'open'])).toBe('no-coach');
    expect(checkConsist(p, 'tank', ['coach', 'coach'])).toBe('not-owned');
    expect(checkConsist(p, 'tank', [])).toBe('empty');
    p.fleet = { coach: 1, open: 9 };
    p.owned.push('mainline');
    expect(checkConsist(p, 'mainline', ['coach', ...Array<string>(MOST_CARS).fill('open')])).toBe('too-long');
    // A car that makes it too heavy goes on (and glows), so the child sees why; it just can't set off
    const heavy = ['coach', 'open', 'open', 'open', 'open', 'open', 'open'];
    expect(setConsist(p, heavy)).toBe('too-heavy');
    expect(p.consist).toEqual(heavy);
    expect(puffs('tank', heavy)).toBe(6);
    expect(puffs('tank', ['coach'])).toBeGreaterThan(0);
    // Whatever is coupled up, a train that can go is what goes out
    const ready = readyTrain(p);
    expect(checkConsist(p, ready.engine, ready.cars)).toBeNull();
    expect(weightOf(ready.cars)).toBeLessThanOrEqual(canPull(ready.engine));
    expect(spareCars(p)).toEqual(['open', 'open', 'open']);
    expect(chooseEngine(p, 'tender')).toBe(false);
  });

  it('the canopy and the cafe add a Copper to passenger jobs, not to freight', () => {
    const p = fresh();
    p.coppers = 200;
    for (const s of STATION) expect(act(p, { op: 'buy-station', id: s.id }).ok).toBe(true);
    expect(stationFare(p)).toBe(2);
    const people = { id: 'x', kind: 'passengers' as const, count: 5, cargo: 'people', stops: [] };
    const goods = { id: 'y', kind: 'freight' as const, count: 5, cargo: 'bricks', stops: [] };
    expect(pay(people, 1, undefined, stationFare(p)).total).toBe(pay(people, 1).total + 2);
    expect(pay(goods, 1, undefined, stationFare(p)).total).toBe(pay(goods, 1).total);
  });

  it('bigger trains carry more: a Big Coach brings twenty passengers', () => {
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

  it('every engine the Yard sells finishes jobs safely with the heaviest train it can pull', () => {
    for (const id of YARD_TRAINS) {
      const p = fresh();
      p.owned = [...YARD_TRAINS]; p.fleet = { coach: 2, big_coach: 1, open: 9, hopper: 2, guard: 1 };
      chooseEngine(p, id);
      const cars = ['coach'];
      for (const c of ['big_coach', 'hopper', 'open', 'open', 'open', 'open', 'open', 'open', 'guard']) if (!checkConsist(p, id, [...cars, c])) cars.push(c);
      expect(setConsist(p, cars)).toBeNull();
      drive(p, 3);
    }
  }, 120_000);

  it('every price is a whole number of Coppers, and everything sold has data', () => {
    for (const id of YARD_TRAINS) expect(trainSpec(id).price).toBeGreaterThanOrEqual(0);
    for (const id of YARD_CARS) expect(carSpec(id).price).toBeGreaterThan(0);
    for (const x of PARTS) { expect(Number.isInteger(x.price)).toBe(true); if (x.price) { expect(x.price).toBeGreaterThanOrEqual(15); expect(x.price).toBeLessThanOrEqual(40); } }
  });
});

describe('Clickety: Paint and Fix', () => {
  it('the first coat on each engine is free, then five Coppers', () => {
    const p = fresh();
    expect(paintPrice(p, 'tank')).toBe(0);
    expect(act(p, { op: 'paint', train: 'tank' }).ok).toBe(true);
    expect(paintPrice(p, 'tank')).toBe(PAINT_PRICE);
    expect(act(p, { op: 'paint', train: 'tank' })).toMatchObject({ ok: false, need: 5 });
    p.coppers = 5;
    expect(act(p, { op: 'paint', train: 'tank' }).ok).toBe(true);
    expect(p.coppers).toBe(0);
    expect(PAINTS).toHaveLength(12);
  });

  it('paint, parts and names are kept for each engine, and shown on the model', () => {
    const p = fresh();
    p.coppers = 60; p.owned.push('shunter');
    const [blue, yellow] = ['blue', 'yellow'].map((n) => PAINTS.find((x) => x.id === n)!.colour);
    expect(setLook(p, 'tank', { colour: blue, stripe: yellow, name: 'Puffin' })).toBe(true);
    expect(setLook(p, 'tank', { lamp: 'star' })).toBe(false);
    expect(act(p, { op: 'buy-part', train: 'tank', id: 'lamp-star' }).ok).toBe(true);
    expect(setLook(p, 'tank', { lamp: 'star' })).toBe(true);
    expect(dressOf(p, 'tank')).toMatchObject({ stripe: yellow, lamp: 'star', name: 'Puffin' });
    expect(drivenSpec(p).colour).toBe(blue);
    // The other engine keeps its own look, and needs its own part
    expect(looksOf(p, 'shunter').name).toBeNull();
    expect(setLook(p, 'shunter', { lamp: 'star' })).toBe(false);
    expect(setLook(p, 'mainline', { colour: blue })).toBe(false);
  });

  it('an engine gets dusty after every three jobs, and washing is free', () => {
    const p = fresh();
    const job = { careful: true, inZone: true, stars: 3 };
    recordJob(p, job); recordJob(p, job);
    expect(dustLevel(looksOf(p, 'tank'))).toBe(0);
    recordJob(p, job);
    expect(dustLevel(looksOf(p, 'tank'))).toBe(1);
    for (let i = 0; i < 20; i++) recordJob(p, job);
    expect(dustLevel(looksOf(p, 'tank'))).toBe(3);
    setLook(p, 'tank', { dust: 0 });
    expect(dustLevel(looksOf(p, 'tank'))).toBe(0);
  });

  it('a typed name is letters and spaces, up to twelve, and kind', () => {
    for (const n of PLATE_NAMES) expect(plateName(n)).toBe(n);
    expect(plateName('  sparkle   star ')).toBe('Sparkle Star');
    expect(plateName('Grassy')).toBe('Grassy');
    for (const n of ['', '   ', 'abcdefghijklm', 'R2D2', 'a-b', '<b>', 'bum', 'S t u p i d', 'poo']) expect(plateName(n), n).toBeNull();
  });
});

describe('Clickety: the results card and moving up a stage', () => {
  it('a visit gives its average stars, its Star stops, and the right headline', () => {
    expect(visitResult({ jobs: 3, stars: 7, starStops: 2, perfect: 1 }, 21)).toEqual({ coins: 21, stars: 2, headline: 'Great driving!', score: { board: 'clickety-star-stops', value: 2, label: 'Star stops' } });
    expect(visitResult({ jobs: 2, stars: 6, starStops: 2, perfect: 2 }, 9)).toMatchObject({ stars: 3, headline: 'Star driver!' });
    expect(visitResult({ jobs: 5, stars: 9, starStops: 1, perfect: 1 }, 30)).toMatchObject({ stars: 1, headline: 'What a busy day!' });
  });

  it('only when ready, by a grown-up; Toot points again for three jobs; and it can always go back', () => {
    const p = fresh();
    expect(nextStage(p)).toBe(false);
    const good = { careful: true, inZone: true, stars: 3 };
    for (let i = 0; i < 5; i++) recordJob(p, good);
    expect(p.stageReady).toBe(true);
    expect(p.toot).toBe('on-request');
    expect(p.stage).toBe(1);
    expect(nextStage(p)).toBe(true);
    expect(p).toMatchObject({ stage: 2, capSeen: 1, toot: 'points', stageReady: false });
    for (let i = 0; i < 3; i++) { expect(p.toot).toBe('points'); recordJob(p, good); }
    recordJob(p, good);
    expect(p.toot).toBe('on-request');
    p.capSeen = 2;
    expect(prevStage(p)).toBe(true);
    expect(p).toMatchObject({ stage: 1, capSeen: 1 });
    expect(prevStage(p)).toBe(false);
  });
});
