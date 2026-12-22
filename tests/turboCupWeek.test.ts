// @vitest-environment jsdom
/** Cup Week: the story told in order, the champions in their cups, and the Sticky Paws chase driven to the end. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BOARDS, personalBest } from '../src/core/leaderboards';
import { addPlayer, choosePlayer } from '../src/core/profiles';
import { activePlayer } from '../src/core/state';
import { town } from '../src/core/town';
import { CAR_PRICES, CHASES, CUPS, STORY_BEATS, applyOp, isWallet, newWallet, upToDate, type Op, type Wallet } from '../src/games/turbo/economy/rules';
import { deviceTurbo } from '../src/games/turbo/economy/deviceBank';
import { VEHICLES } from '../src/games/turbo/art/vehicles';
import { CHAMPIONS } from '../src/games/turbo/race/champions';
import { Kart, NO_INPUT } from '../src/games/turbo/race/kart';
import { RIVAL_NAMES, makeRivals, mulberry } from '../src/games/turbo/race/rivals';
import { hubLink } from '../src/games/turbo/hubLink';
import { BEATS, crewed, gridBeat, inOrder, townBeat } from '../src/games/turbo/story/beats';
import { tell } from '../src/games/turbo/story/card';
import { CAST } from '../src/games/turbo/story/cast';
import { CHASE, CHASE_START, Chase, LANE, Van, loopRoad } from '../src/games/turbo/town/chase';
import { nextGoal } from '../src/games/turbo/town/nextGoal';
import { WorldSense } from '../src/games/turbo/world/worldMap';

const does = (w: Wallet, o: Op): Wallet => { const r = applyOp(w, o); if ('error' in r) throw new Error(r.error); return r.wallet; };
const refused = (w: Wallet, o: Op) => { const r = applyOp(w, o); return 'error' in r ? r.error : null; };
const DT = 1 / 60;
const pocket = VEHICLES[0].id;
const owner = () => does(newWallet(), { op: 'starter', car: 'zoomer' });

describe('the story of Cup Week', () => {
  it('is told in order, one beat at a time, from the first hello to the party', () => {
    expect(inOrder).toBe(true);
    let w = newWallet();
    const told: string[] = [];
    const town1 = () => { for (let b = townBeat(w); b; b = townBeat(w)) { told.push(b.id); w = does(w, { op: 'story', car: 'zoomer', beat: b.id }); } };
    const grid = (cup: string) => { const b = gridBeat(w, cup)!; told.push(b.id); w = does(w, { op: 'story', car: 'zoomer', beat: b.id }); expect(gridBeat(w, cup)).toBeNull(); };
    expect(townBeat(w)).toBeNull();
    w = owner(); town1(); expect(told).toEqual(['welcome']);
    w.races = 1; town1(); expect(told.at(-1)).toBe('doughnuts');
    w = does(w, { op: 'chase', car: 'zoomer', chase: 1 }); town1(); expect(told).toHaveLength(2);
    for (const [cup, n] of [['sunshine', 0], ['wild', 2], ['bigcity', 3]] as const) {
      grid(cup); w.cups = { ...w.cups, [cup]: 'gold' }; town1();
      if (n) { expect(crewed(w)).toBe(false); w = does(w, { op: 'chase', car: 'zoomer', chase: n }); town1(); }
    }
    expect(crewed(w)).toBe(true);
    grid('star'); w.cups = { ...w.cups, star: 'bronze' }; town1();
    expect(told).toEqual([...STORY_BEATS]);
    expect(BEATS.at(-1)!.then).toBe('party');
  });
  it('chases and cards follow each other: each chase card offers a chase that is open', () => {
    const w = { ...owner(), races: 3, cups: { wild: 'gold', bigcity: 'gold' } as Wallet['cups'] };
    for (const b of BEATS) if (typeof b.then === 'object') expect(refused(w, { op: 'chase', car: 'zoomer', chase: b.then.chase })).toBeNull();
  });
  it('an older wallet gets an empty story and keeps everything it had', () => {
    const old = { ...owner(), coins: 77, races: 5 } as Partial<Wallet>; delete old.story; delete old.chases;
    const now = upToDate(old as Wallet);
    expect(now).toMatchObject({ coins: 77, races: 5, starter: 'zoomer', story: [], chases: {} });
    expect(isWallet(now)).toBe(true);
  });
  it('a card says who is talking, one tap goes on, and the last one ends it', () => {
    const done = vi.fn(), chase = vi.fn(), root = document.createElement('div');
    tell({ root, lines: BEATS[1].lines, portrait: () => '', little: false, extra: { label: 'Chase them!', icon: 'play', onClick: chase }, onDone: done });
    const press = (label: string) => [...root.querySelectorAll('button')].find((b) => b.textContent === label && !b.hidden)?.click();
    expect(root.textContent).toContain(CAST.dot.name);
    press('Chase them!'); expect(chase).not.toHaveBeenCalled();
    press('OK'); expect(root.textContent).toContain('Can you help?'); expect(done).not.toHaveBeenCalled();
    press('OK'); expect(done).toHaveBeenCalledOnce(); expect(root.children).toHaveLength(0);
  });
});

describe('the champions', () => {
  it('race in their own cups, in their own cars, as computer drivers', () => {
    const tune = { engine: 2, tyres: 2, steering: 2 };
    for (const c of CUPS) for (const mine of ['pebble', ...c.champions.map((x) => CHAMPIONS[x].car)]) {
      const r = makeRivals(mine, tune, 'normal', mulberry(5), 5, undefined, false, c.champions);
      expect(r).toHaveLength(5);
      expect(r.filter((x) => x.champion).map((x) => x.name)).toEqual(c.champions.map((x) => CHAMPIONS[x].name));
      expect(new Set(r.map((x) => x.car)).size).toBe(5);
      expect(r.every((x) => x.computer)).toBe(true);
      // The same line-up for the next race of the cup
      expect(makeRivals(mine, tune, 'normal', mulberry(9), 5, r.map((x) => x.car), false, c.champions).map((x) => x.car)).toEqual(r.map((x) => x.car));
    }
    for (const x of Object.values(CHAMPIONS)) expect(Object.values(RIVAL_NAMES)).not.toContain(x.name);
    expect(makeRivals('pebble', tune, 'normal', mulberry(5), 5).some((x) => x.champion)).toBe(false);
  });
});

describe('the Sticky Paws chase', () => {
  const sense = new WorldSense();
  it('the vans never leave the road, wiggles, dodges and all', () => {
    for (const c of CHASE) for (const v of c.vans) {
      const van = new Van(loopRoad(v.back ? [...v.road].reverse() : v.road), v.from, 3), k = new Kart(VEHICLES[0].stats);
      k.place(v.from[0], v.from[1] - 30, 0);
      for (let t = 0; t < 60; t += DT) {
        van.drive(k, 34, false, DT);
        if (Math.round(t / DT) % 600 === 0) { k.x = van.x + Math.sin(van.h) * 18; k.z = van.z + Math.cos(van.h) * 18; }
        expect(sense.locate(van.x, van.z).surface, `chase ${c.n} at ${van.x.toFixed(1)}, ${van.z.toFixed(1)}`).toBe('road');
        expect(sense.contact(van.x, van.z, 1.2)).toBeNull();
      }
    }
    expect(LANE).toBeLessThan(6 - 1.2);
  });
  const play = (n: number, little: boolean, car = pocket, child = 0, DT = 1 / 60) => {
    const def = VEHICLES.find((v) => v.id === car)!, k = new Kart(def.stats), chase = new Chase(n, k.hd.top, little);
    k.bumpers = little; k.place(CHASE_START.x, CHASE_START.z, CHASE_START.h, sense);
    let t = 0; const seen: string[] = [];
    for (; t < 180 && !chase.won; t += DT) {
      const steer = little ? chase.help(k, child, DT) : chase.steerTo(k);
      k.step({ ...NO_INPUT, go: 1, steer }, DT, sense);
      seen.push(...chase.update(k, DT).map((e) => e.kind));
    }
    return { chase, t, seen };
  };
  it('a robot driver wins all three, in every car', () => {
    for (const v of VEHICLES) for (const n of [1, 2, 3]) {
      const r = play(n, false, v.id);
      expect(r.chase.won, `${v.id} chase ${n}`).toBe(true);
      expect(r.t).toBeLessThan(150);
      expect(r.seen.filter((x) => x === 'bump')).toHaveLength(r.chase.total);
      expect(r.seen.at(-1)).toBe('won');
      expect(r.chase.vans).toHaveLength(n === 3 ? 2 : 1);
    }
  });
  it('and at 15 pictures a second, on a slow tablet', () => {
    for (const n of [1, 2, 3]) for (const v of VEHICLES) expect(play(n, false, v.id, 0, 1 / 15).chase.won, `${v.id} chase ${n}`).toBe(true);
  });
  it('a Little Driver who only watches still catches them, and never has two vans', () => {
    for (const n of [1, 2, 3]) { const r = play(n, true); expect(r.chase.won).toBe(true); expect(r.chase.vans).toHaveLength(1); }
  });
  it('the van waits for a Little Driver who has stopped', () => {
    const k = new Kart(VEHICLES[0].stats), chase = new Chase(1, k.hd.top, true);
    k.place(CHASE_START.x, CHASE_START.z, CHASE_START.h, sense);
    for (let t = 0; t < 60; t += DT) chase.update(k, DT);
    expect(Math.hypot(chase.vans[0].x - k.x, chase.vans[0].z - k.z)).toBeLessThan(90);
  });
  it('pays once each, only once it is open, and keeps the best time', () => {
    let w = owner();
    expect(refused(w, { op: 'chase', car: 'zoomer', chase: 1 })).toContain('not open');
    w.races = 1; const start = w.coins;
    w = does(w, { op: 'chase', car: 'zoomer', chase: 1, time: 40 }); expect(w.coins).toBe(start + 60);
    w = does(w, { op: 'chase', car: 'zoomer', chase: 1, time: 31.5 }); w = does(w, { op: 'chase', car: 'zoomer', chase: 1, time: 50 }); w = does(w, { op: 'chase', car: 'zoomer', chase: 1 });
    expect(w.coins).toBe(start + 60); expect(w.chases).toEqual({ 1: 31.5 });
    for (const [chase, cup, prize] of [[2, 'wild', 80], [3, 'bigcity', 100]] as const) {
      expect(refused(w, { op: 'chase', car: 'zoomer', chase })).toContain('not open');
      const c = w.coins; w = does({ ...w, cups: { ...w.cups, [cup]: 'bronze' } }, { op: 'chase', car: 'zoomer', chase }); expect(w.coins).toBe(c + prize);
    }
    for (const bad of [0, 4, 'x']) expect(refused(w, { op: 'chase', car: 'zoomer', chase: bad as number })).toBeTruthy();
    expect(refused(w, { op: 'chase', car: 'zoomer', chase: 1, time: -1 })).toBeTruthy();
    expect(refused(w, { op: 'story', car: 'zoomer', beat: 'nonsense' })).toBeTruthy();
    expect(CHASES.map((c) => c.prize)).toEqual([60, 80, 100]);
    expect(CAR_PRICES.zoomer).toBeGreaterThan(0);
  });
  it('is the next thing to do while the doughnuts are missing', () => {
    const w = { ...owner(), races: 1, best: { 'sunny:standard': 30 }, coins: 0 };
    expect(nextGoal(w)).toMatchObject({ kind: 'chase', pad: 'police' });
    expect(nextGoal({ ...w, chases: { 1: 0 } }).kind).not.toBe('chase');
  });
  it('works on this tablet when there is no home server', () => {
    localStorage.clear();
    deviceTurbo('p1', { op: 'starter', car: 'zoomer' });
    expect(deviceTurbo('p1', { op: 'story', car: 'zoomer', beat: 'welcome' }).body).toMatchObject({ wallet: { story: ['welcome'] } });
    expect(deviceTurbo('p1', { op: 'chase', car: 'zoomer', chase: 1 }).status).toBe(400);
  });
});

describe('Brick Town hears about it', () => {
  beforeEach(() => { localStorage.clear(); choosePlayer(addPlayer('Test', 'robot').id); });
  afterEach(() => { vi.restoreAllMocks(); });
  it('the doughnut stall opens after three chases, and the best time goes on the board', () => {
    const p = activePlayer()!, hub = hubLink(p), ids = () => town.checkUnlocks(p).map((u) => u.id);
    hub.chaseWon(40); hub.chaseWon(); expect(ids()).not.toContain('turbo_doughnut_stall');
    hub.chaseTime(33.3); expect(ids()).not.toContain('turbo_doughnut_stall');
    hub.chaseWon(50); expect(ids()).toContain('turbo_doughnut_stall');
    expect(personalBest(p, BOARDS.find((b) => b.board === 'turbo-chase')!)!.value).toBe(33.3);
  });
});
