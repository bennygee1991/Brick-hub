// @vitest-environment node
import { createRequire } from 'node:module';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startServer } from '../server/server';
import { VEHICLES } from '../src/games/turbo/art/vehicles';
import { MAX_LEVEL as H_MAX, STOCK_LEVEL as H_STOCK, handlingFor } from '../src/games/turbo/race/handling';
import { TRACKS, lengths } from '../src/games/turbo/world/tracks';
import {
  CUPS, CUP_POINTS, FIELD, cupBonus, payCup, trophyFor, checkPlace,
  CAR_PRICES, CAR_STATS, medalTargets, topSpeed, DAILY_LIMIT, MAX_LEVEL, MAX_SPEED, STOCK_LEVEL, TRACK_FACTS, UPGRADE_COST, applyOp, checkRace, medalFor, newWallet, payRace, payout, topPrize,
  type Wallet,
} from '../src/games/turbo/economy/rules';

const lapsOf = (track: string, lap: number) => Array(TRACK_FACTS[track].laps).fill(lap) as number[];
const ok = (r: ReturnType<typeof applyOp>): Wallet => { if ('error' in r) throw new Error(r.error); return r.wallet; };

describe('Turbo economy rules', () => {
  it('match the game data: car prices, track laps and lengths, upgrade levels', () => {
    expect(Object.keys(CAR_PRICES).sort()).toEqual(VEHICLES.map((v) => v.id).sort());
    for (const v of VEHICLES) expect(CAR_PRICES[v.id], v.id).toBe(v.price);
    expect(Object.keys(TRACK_FACTS).sort()).toEqual(TRACKS.map((t) => t.id).sort());
    for (const t of TRACKS) {
      const f = TRACK_FACTS[t.id];
      expect(f.laps, t.id).toBe(t.laps);
      expect(f.difficulty, t.id).toBe(t.difficulty);
      expect(f.length, t.id).toEqual(lengths(t));
    }
    expect(MAX_LEVEL).toBe(H_MAX);
    expect(STOCK_LEVEL).toBe(H_STOCK);
    expect(UPGRADE_COST.length).toBe(MAX_LEVEL);
  });

  it('no car can beat the speed limit used to catch made-up lap times', () => {
    const max = { engine: MAX_LEVEL, tyres: MAX_LEVEL, steering: MAX_LEVEL };
    for (const v of VEHICLES) expect(handlingFor(v.stats, max).top * 1.3, v.id).toBeLessThan(MAX_SPEED);
  });

  it('choose one free starter, then buy, upgrade, paint and switch cars with coins', () => {
    let w = newWallet();
    expect(applyOp(w, { op: 'buy', car: 'pebble' })).toEqual({ error: 'Choose a starter car first' });
    w = ok(applyOp(w, { op: 'starter', car: 'cometjet' }));
    expect(w.cars.cometjet.tune).toEqual({ engine: 0, tyres: 0, steering: 0 });
    expect(w.current).toBe('cometjet');
    expect(applyOp(w, { op: 'starter', car: 'pebble' })).toEqual({ error: 'You already have a starter car' });
    expect(applyOp(w, { op: 'buy', car: 'pebble' })).toEqual({ error: 'Not enough coins' });
    expect(applyOp(w, { op: 'upgrade', car: 'cometjet', part: 'engine' })).toEqual({ error: 'Not enough coins' });
    w.coins = 1000;
    w = ok(applyOp(w, { op: 'upgrade', car: 'cometjet', part: 'engine' }));
    expect(w.cars.cometjet.tune.engine).toBe(1);
    expect(w.coins).toBe(1000 - UPGRADE_COST[0]);
    w = ok(applyOp(w, { op: 'buy', car: 'pebble' }));
    expect(w.coins).toBe(1000 - UPGRADE_COST[0] - CAR_PRICES.pebble);
    expect(w.cars.pebble.tune).toEqual({ engine: STOCK_LEVEL, tyres: STOCK_LEVEL, steering: STOCK_LEVEL });
    expect(w.current).toBe('pebble');
    expect(applyOp(w, { op: 'buy', car: 'pebble' })).toEqual({ error: 'You already own this car' });
    w = ok(applyOp(w, { op: 'paint', car: 'pebble', c1: '#3B8BFF' }));
    expect(w.cars.pebble.c1).toBe('#3B8BFF');
    expect(applyOp(w, { op: 'paint', car: 'pebble', c1: 'url(x)' })).toEqual({ error: 'Bad colour' });
    expect(applyOp(w, { op: 'drive', car: 'vroom' })).toEqual({ error: 'You do not own this car' });
    w = ok(applyOp(w, { op: 'drive', car: 'cometjet' }));
    expect(w.current).toBe('cometjet');
    expect(applyOp(w, { op: 'buy', car: 'golden' })).toEqual({ error: 'Unknown car' });
  });

  it("medals are measured against your own car's top speed, on every circuit", () => {
    expect(CAR_STATS).toEqual(Object.fromEntries(VEHICLES.map((v) => [v.id, v.stats])));
    for (const v of VEHICLES) for (let engine = 0; engine <= MAX_LEVEL; engine++) {
      const tune = { engine, tyres: 1, steering: 3 };
      expect(topSpeed(v.stats, tune), `${v.id} ${engine}`).toBeCloseTo(handlingFor(v.stats, tune).top, 9);
    }
    const starter = { engine: 0, tyres: 0, steering: 0 }, max = { engine: MAX_LEVEL, tyres: MAX_LEVEL, steering: MAX_LEVEL };
    for (const t of TRACKS) for (const l of ['short', 'standard', 'long'] as const) for (const [id, st] of Object.entries(CAR_STATS)) {
      const f = TRACK_FACTS[t.id], metres = f.length[l] * f.laps, now = medalTargets(t.id, l, st, starter);
      // Gold never asks for more than the car can do, and a faster car has a faster time to beat
      expect(metres / now.gold, `${t.id} ${id}`).toBeLessThan(topSpeed(st, starter) * 0.79);
      expect(now.silver).toBeGreaterThan(now.gold);
      expect(medalTargets(t.id, l, st, max).gold).toBeLessThan(now.gold);
      expect([now.gold - 0.01, now.silver - 0.01, now.silver + 0.01, 9999].map((s) => medalFor(t.id, l, s, id, starter))).toEqual(['gold', 'silver', 'bronze', 'bronze']);
    }
  });

  it('upgrades stop at the top level', () => {
    let w = newWallet(); w = ok(applyOp(w, { op: 'starter', car: 'zoomer' })); w.coins = 99999;
    for (let i = 0; i < MAX_LEVEL; i++) w = ok(applyOp(w, { op: 'upgrade', car: 'zoomer', part: 'tyres' }));
    expect(applyOp(w, { op: 'upgrade', car: 'zoomer', part: 'tyres' })).toEqual({ error: 'Already the best' });
    expect(w.coins).toBe(99999 - UPGRADE_COST.reduce((a, b) => a + b, 0));
  });

  it('faster races earn better medals; longer and harder tracks pay more; a win pays most', () => {
    const f = TRACK_FACTS.sunny, metres = f.length.standard * f.laps;
    expect(medalFor('sunny', 'standard', metres / 30)).toBe('gold');
    expect(medalFor('sunny', 'standard', metres / 16)).toBe('silver');
    expect(medalFor('sunny', 'standard', metres / 10)).toBe('bronze');
    expect(topPrize('sunny', 'long')).toBeGreaterThan(topPrize('sunny', 'short'));
    expect(topPrize('frosty', 'standard')).toBeGreaterThan(topPrize('sunny', 'standard'));
    const slow = payout({ track: 'sunny', layout: 'standard', time: metres / 10, lapTimes: lapsOf('sunny', metres / 30) });
    const fast = payout({ track: 'sunny', layout: 'standard', time: metres / 30, lapTimes: lapsOf('sunny', metres / 90) });
    expect(fast.coins).toBeGreaterThan(slow.coins);
    expect(slow.coins).toBeGreaterThan(0);
    const win = payout({ track: 'sunny', layout: 'standard', time: 100, lapTimes: [], place: 1, of: 6 });
    const fourth = payout({ track: 'sunny', layout: 'standard', time: 100, lapTimes: [], place: 4, of: 6 });
    expect(win.coins).toBe(topPrize('sunny', 'standard'));
    expect(fourth.coins).toBeLessThan(win.coins);
    // Every prize is a round number, and a race never pays more than a cheap car
    for (const t of TRACKS) for (const l of ['short', 'standard', 'long'] as const) {
      expect(topPrize(t.id, l) % 5).toBe(0);
      expect(topPrize(t.id, l)).toBeLessThan(CAR_PRICES.pebble);
    }
  });

  it('catches impossible race results', () => {
    const lap = 40, r = { track: 'sunny', layout: 'standard' as const, time: lap * 3, lapTimes: lapsOf('sunny', lap) };
    expect(checkRace(r, 125_000)).toBeNull();
    expect(checkRace({ ...r, lapTimes: [lap, lap] }, 125_000)).toBe('Wrong number of laps');
    expect(checkRace({ ...r, lapTimes: lapsOf('sunny', 5), time: 15 }, 125_000)).toBe('Lap too fast');
    expect(checkRace({ ...r, time: 50 }, 125_000)).toBe('Times do not add up');
    expect(checkRace(r, 20_000)).toBe('Finished too soon');
    expect(checkRace(r, 60 * 60 * 1000)).toBe('Race too old');
    expect(checkRace({ ...r, track: 'moon' }, 125_000)).toBe('Unknown track');
    expect(checkRace({ ...r, lapTimes: [NaN, lap, lap] }, 125_000)).toBe('Bad lap time');
  });

  it('pays races into the wallet, records best laps and stops at the daily limit', () => {
    let w = newWallet();
    const r = { track: 'starlight', layout: 'long' as const, time: 150, lapTimes: lapsOf('starlight', 50) };
    const a = payRace(w, r, '2026-12-11');
    expect(a.coins).toBeGreaterThan(0);
    expect(a.newBest).toBe(true);
    expect(a.wallet.best['starlight:long']).toBe(50);
    w = a.wallet;
    const b = payRace(w, r, '2026-12-11');
    expect(b.newBest).toBe(false);
    expect(b.coins).toBe(a.coins - 10);
    w = b.wallet;
    for (let i = 0; i < 60; i++) w = payRace(w, r, '2026-12-11').wallet;
    expect(w.today).toBe(DAILY_LIMIT);
    expect(w.coins).toBe(DAILY_LIMIT);
    const c = payRace(w, r, '2026-12-11');
    expect(c.coins).toBe(0);
    expect(c.limited).toBe(true);
    // A new day, a fresh limit
    expect(payRace(w, r, '2026-12-12').coins).toBeGreaterThan(0);
  });
});

describe('Turbo cups and places', () => {
  it('cups use real circuits, trophies follow points, the best trophy is kept', () => {
    for (const c of CUPS) for (const t of c.tracks) expect(TRACK_FACTS[t], `${c.id}/${t}`).toBeTruthy();
    expect(CUP_POINTS.length).toBe(FIELD);
    expect(trophyFor(30)).toBe('gold');
    expect(trophyFor(26)).toBe('gold');
    expect(trophyFor(20)).toBe('silver');
    expect(trophyFor(9)).toBe('bronze');
    const cup = CUPS[0];
    let w = newWallet();
    const a = payCup(w, cup, 28, '2026-12-11');
    expect(a.trophy).toBe('gold'); expect(a.bonus).toBe(cupBonus(cup, 'gold'));
    w = payCup(a.wallet, cup, 10, '2026-12-11').wallet;
    expect(w.cups![cup.id]).toBe('gold');
    expect(w.coins).toBe(cupBonus(cup, 'gold') + cupBonus(cup, 'bronze'));
  });
  it('places must be 1 to 6 in a race; a time trial has none', () => {
    expect(checkPlace('race', 1)).toBeNull();
    expect(checkPlace('race', 7)).toBe('Bad place');
    expect(checkPlace('cup', 0)).toBe('Bad place');
    expect(checkPlace('race', 1.5)).toBe('Bad place');
    expect(checkPlace('race', undefined)).toBe('Bad place');
    expect(checkPlace('trial', undefined)).toBeNull();
  });
});

describe('Turbo wallet on the home server', () => {
  let base = '';
  let close: () => Promise<void>;
  let clock = Date.parse('2026-12-11T10:00:00Z');
  beforeAll(async () => {
    const dir = mkdtempSync(join(tmpdir(), 'turbo-'));
    mkdirSync(join(dir, 'dist'));
    writeFileSync(join(dir, 'dist', 'index.html'), '<!doctype html>');
    const s = startServer({ port: 0, host: '127.0.0.1', dataDir: join(dir, 'data'), staticDir: join(dir, 'dist'), quiet: true, clock: () => clock });
    base = `http://127.0.0.1:${await s.ready}/api/turbo`;
    close = s.close;
  });
  afterAll(() => close());
  const call = (body: unknown) => fetch(base, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, body: await r.json() as any }));

  it('starts every player with an empty wallet and keeps players apart', async () => {
    const a = await call({ player: 'p-ezra', op: 'get' });
    expect(a.status).toBe(200);
    expect(a.body.wallet.coins).toBe(0);
    expect(a.body.wallet.starter).toBeNull();
    await call({ player: 'p-ezra', op: 'starter', car: 'zoomer' });
    expect((await call({ player: 'p-ebony', op: 'get' })).body.wallet.starter).toBeNull();
    expect((await call({ player: 'bad id!', op: 'get' })).status).toBe(400);
  });

  it('pays a checked race once, and refuses made-up results', async () => {
    const lap = 30, laps = lapsOf('sunny', lap);
    // Can't race a car you don't own
    expect((await call({ player: 'p-ezra', op: 'raceStart', track: 'sunny', layout: 'standard', car: 'vroom' })).status).toBe(400);
    const s = await call({ player: 'p-ezra', op: 'raceStart', track: 'sunny', layout: 'standard', car: 'zoomer' });
    expect(s.status).toBe(200);
    // Finishing straight away is impossible
    const early = await call({ player: 'p-ezra', op: 'raceEnd', token: s.body.token, time: lap * 3, lapTimes: laps });
    expect(early.status).toBe(400);
    expect(early.body.error).toBe('Finished too soon');
    // ...and the token is now used up
    clock += 100_000;
    expect((await call({ player: 'p-ezra', op: 'raceEnd', token: s.body.token, time: lap * 3, lapTimes: laps })).body.error).toBe('Already paid');

    const s2 = await call({ player: 'p-ezra', op: 'raceStart', track: 'sunny', layout: 'standard', car: 'zoomer' });
    clock += 95_000;
    // Another player can't cash someone else's race
    expect((await call({ player: 'p-ebony', op: 'raceEnd', token: s2.body.token, time: lap * 3, lapTimes: laps })).body.error).toBe('No such race');
    const end = await call({ player: 'p-ezra', op: 'raceEnd', token: s2.body.token, time: lap * 3, lapTimes: laps });
    expect(end.status).toBe(200);
    expect(end.body.coins).toBeGreaterThan(0);
    expect(end.body.wallet.coins).toBe(end.body.coins);
    expect(end.body.wallet.best['sunny:standard']).toBe(lap);
    expect((await call({ player: 'p-ezra', op: 'raceEnd', token: s2.body.token, time: lap * 3, lapTimes: laps })).body.error).toBe('Already paid');
  });

  it('ignores coins a tablet tries to send, and checks prices itself', async () => {
    const before = (await call({ player: 'p-ezra', op: 'get' })).body.wallet;
    const hack = await call({ player: 'p-ezra', op: 'get', wallet: { ...before, coins: 999999 }, coins: 999999 });
    expect(hack.body.wallet.coins).toBe(before.coins);
    const buy = await call({ player: 'p-ezra', op: 'buy', car: 'cometjet', price: 1 });
    expect(buy.status).toBe(400);
    expect(buy.body.error).toBe('Not enough coins');
    const up = await call({ player: 'p-ezra', op: 'upgrade', car: 'zoomer', part: 'engine' });
    expect(up.status).toBe(200);
    expect(up.body.wallet.cars.zoomer.tune.engine).toBe(1);
    expect(up.body.wallet.coins).toBe(before.coins - UPGRADE_COST[0]);
    expect((await call({ player: 'p-ezra', op: 'upgrade', car: 'zoomer', part: 'wings' })).body.error).toBe('Unknown part');
  });

  const raceOnce = async (player: string, extra: Record<string, unknown>, finish: Record<string, unknown>, track = 'sunny') => {
    const lap = 30;
    const s = await call({ player, op: 'raceStart', track, layout: 'standard', car: 'zoomer', ...extra });
    if (s.status !== 200) return s;
    clock += 100_000;
    return call({ player, op: 'raceEnd', token: s.body.token, time: lap * TRACK_FACTS[track].laps, lapTimes: lapsOf(track, lap), ...finish });
  };

  it('pays a race against the computer by finishing place', async () => {
    const first = await raceOnce('p-ezra', { mode: 'race' }, { place: 1 });
    const fifth = await raceOnce('p-ezra', { mode: 'race' }, { place: 5 });
    expect(first.status).toBe(200);
    expect(first.body.coins).toBeGreaterThan(fifth.body.coins);
    expect(first.body.wallet.wins).toBe(1);
    expect((await raceOnce('p-ezra', { mode: 'race' }, { place: 9 })).body.error).toBe('Bad place');
    expect((await raceOnce('p-ezra', { mode: 'race' }, {})).body.error).toBe('Bad place');
  });

  it('runs a cup: three rounds in order, points add up, then a trophy and its bonus', async () => {
    const cup = CUPS[0];
    const st = await call({ player: 'p-ezra', op: 'cupStart', cup: cup.id });
    expect(st.status).toBe(200);
    const tok = st.body.cupToken;
    // The wrong circuit for this round is refused
    expect((await raceOnce('p-ezra', { mode: 'cup', cupToken: tok }, { place: 1 }, cup.tracks[1])).body.error).toMatch(/next race/);
    // Someone else's cup is refused
    expect((await raceOnce('p-ebony', { mode: 'cup', cupToken: tok }, { place: 1 }, cup.tracks[0])).status).toBe(400);
    const before = (await call({ player: 'p-ezra', op: 'get' })).body.wallet.coins;
    const r1 = await raceOnce('p-ezra', { mode: 'cup', cupToken: tok }, { place: 1 }, cup.tracks[0]);
    expect(r1.body.cup).toEqual({ id: cup.id, round: 1, points: 10, done: false });
    const r2 = await raceOnce('p-ezra', { mode: 'cup', cupToken: tok }, { place: 2 }, cup.tracks[1]);
    expect(r2.body.cup.points).toBe(18);
    const r3 = await raceOnce('p-ezra', { mode: 'cup', cupToken: tok }, { place: 1 }, cup.tracks[2]);
    expect(r3.body.cup).toEqual({ id: cup.id, round: 3, points: 28, done: true, trophy: 'gold', bonus: cupBonus(cup, 'gold') });
    expect(r3.body.wallet.cups[cup.id]).toBe('gold');
    expect(r3.body.wallet.coins).toBe(before + r1.body.coins + r2.body.coins + r3.body.coins + cupBonus(cup, 'gold'));
    // The cup is over: its token can't be used again
    expect((await raceOnce('p-ezra', { mode: 'cup', cupToken: tok }, { place: 1 }, cup.tracks[0])).body.error).toBe('No such cup');
  });
});

describe('a home server wallet from before the stars', () => {
  it('keeps everything, gets a star for each circuit already driven, then saves new ones', async () => {
    const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite') as typeof import('node:sqlite');
    const dir = mkdtempSync(join(tmpdir(), 'turbo-old-'));
    mkdirSync(join(dir, 'dist')); mkdirSync(join(dir, 'data'));
    writeFileSync(join(dir, 'dist', 'index.html'), '<!doctype html>');
    const { stars: _s, finishes: _f, ...plain } = newWallet();
    const old = { ...plain, coins: 77, starter: 'zoomer', current: 'zoomer', cars: { zoomer: { tune: { engine: 1, tyres: 0, steering: 0 } } }, best: { 'sunny:standard': 41 }, cups: { sunshine: 'gold' } };
    const db = new DatabaseSync(join(dir, 'data', 'bt.db'));
    db.exec('CREATE TABLE turbo (player TEXT PRIMARY KEY, json TEXT NOT NULL, updated TEXT NOT NULL)');
    db.prepare('INSERT INTO turbo (player, json, updated) VALUES (?, ?, ?)').run('p1', JSON.stringify(old), 'x');
    db.close();
    let clock = Date.parse('2026-12-11T10:00:00Z');
    const s = startServer({ port: 0, host: '127.0.0.1', dataDir: join(dir, 'data'), staticDir: join(dir, 'dist'), quiet: true, clock: () => clock });
    try {
      const url = `http://127.0.0.1:${await s.ready}/api/turbo`;
      const call = (b: object) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ player: 'p1', ...b }) }).then((r) => r.json() as any);
      expect((await call({ op: 'get' })).wallet).toMatchObject({ ...old, stars: { 'sunny:standard': 1 } });
      const token = (await call({ op: 'raceStart', track: 'pinewood', layout: 'short', car: 'zoomer', mode: 'race' })).token;
      clock += 181_000;
      const end = await call({ op: 'raceEnd', token, time: 180, lapTimes: lapsOf('pinewood', 60), place: 3, challenge: true });
      expect([end.error, end.stars, end.newStars]).toEqual([undefined, 7, 7]);
      expect((await call({ op: 'get' })).wallet.stars).toEqual({ 'sunny:standard': 1, 'pinewood:short': 7 });
    } finally { await s.close(); }
  });
});
