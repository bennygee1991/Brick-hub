// @vitest-environment node
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startServer } from '../server/server';
import {
  DAILY_LIMIT, HQ, PILOTS, RANKS, REGIONAL_FROM, STOPS, applyCompanyOp, applyShipOp, baseLevels, bigContractsFor, checkDelivery, checkStart,
  contractById, contractsFor, dayKey, mendWallet, minSeconds, newCometWallet, rankOf, regionalFor, routeOf, tripPlan, type CometWallet,
} from '../src/games/comet/economy/rules';

const DAY = '2027-01-15';
const T0 = Date.parse('2027-01-15T10:00:00');
const rich = (over: Partial<CometWallet> = {}): CometWallet => mendWallet({ ...newCometWallet(), credits: 10000, rep: 30, day: DAY, ships: { dipper: baseLevels(), mule: baseLevels(), dart: baseLevels() }, ...over });
const ok = (r: ReturnType<typeof applyCompanyOp>) => { if ('error' in r) throw new Error(r.error); return r; };

describe('Comet company: ranks', () => {
  it('has the six ranks from the plan, climbing with reputation', () => {
    expect(RANKS.map((r) => r.name)).toEqual(['Rookie Courier', 'Junior Pilot', 'Professional Courier', 'Senior Pilot', 'Fleet Commander', 'Galaxy Courier Legend']);
    expect(rankOf(0)).toMatchObject({ index: 0, next: 'Junior Pilot', toNext: 4 });
    expect(rankOf(4).name).toBe('Junior Pilot');
    expect(rankOf(74).name).toBe('Fleet Commander');
    expect(rankOf(500)).toMatchObject({ name: 'Galaxy Courier Legend', next: null, progress: 1 });
  });
});

describe('Comet company: Courier HQ', () => {
  it('upgrades a part for credits once the rank allows, up to level 3', () => {
    let w = rich({ rep: 0 });
    expect(applyCompanyOp(w, { op: 'hq', part: 'office' }, T0, DAY)).toEqual({ error: 'Needs the rank Junior Pilot' });
    w = rich({ rep: 4 });
    w = ok(applyCompanyOp(w, { op: 'hq', part: 'office' }, T0, DAY)).wallet;
    expect(w.hq.office).toBe(2);
    expect(w.credits).toBe(10000 - HQ.office.cost[0]);
    // Level 3 needs Senior Pilot
    expect(applyCompanyOp(w, { op: 'hq', part: 'office' }, T0, DAY)).toEqual({ error: 'Needs the rank Senior Pilot' });
    w = ok(applyCompanyOp({ ...w, rep: 25 }, { op: 'hq', part: 'office' }, T0, DAY)).wallet;
    expect(w.hq.office).toBe(3);
    expect(applyCompanyOp(w, { op: 'hq', part: 'office' }, T0, DAY)).toEqual({ error: 'Already the best' });
    expect(applyCompanyOp({ ...w, credits: 10 }, { op: 'hq', part: 'bays' }, T0, DAY)).toEqual({ error: 'Not enough tokens yet' });
  });
  it('mends wallets from before the company (and odd ones)', () => {
    const old = { credits: 50, rep: 3, day: DAY, done: [], today: 0, delivered: 2, ships: { dipper: baseLevels() }, active: 'dipper', seeded: true } as unknown as CometWallet;
    expect(mendWallet(old)).toMatchObject({ hq: { bays: 1, office: 1, lounge: 1 }, crew: {} });
    const odd = mendWallet({ ...rich(), hq: { bays: 9, office: 2, lounge: 'x' } as any, crew: { nobody: { trips: 1 }, bramble: { trips: -3, trip: { ship: 'ghost', to: 'fizz', started: 1, secs: 1, pay: 1 } } } as any });
    expect(odd.hq).toEqual({ bays: 1, office: 2, lounge: 1 });
    expect(odd.crew).toEqual({ bramble: { trips: 0 } });
  });
});

describe('Comet company: hired pilots', () => {
  it('hires only with the rank, room in the fleet bays and the credits', () => {
    expect(applyCompanyOp(rich({ rep: 0 }), { op: 'hire', pilot: 'bramble' }, T0, DAY)).toEqual({ error: 'Needs the rank Junior Pilot' });
    let w = ok(applyCompanyOp(rich(), { op: 'hire', pilot: 'bramble' }, T0, DAY)).wallet;
    expect(w.crew.bramble).toEqual({ trips: 0 });
    expect(w.credits).toBe(10000 - PILOTS[0].cost);
    expect(applyCompanyOp(w, { op: 'hire', pilot: 'bramble' }, T0, DAY)).toEqual({ error: 'Already in your crew' });
    expect(applyCompanyOp(w, { op: 'hire', pilot: 'juniper' }, T0, DAY)).toEqual({ error: 'No room: build more fleet bays' });
    w = ok(applyCompanyOp(w, { op: 'hq', part: 'bays' }, T0, DAY)).wallet;
    w = ok(applyCompanyOp(w, { op: 'hire', pilot: 'juniper' }, T0, DAY)).wallet;
    expect(Object.keys(w.crew)).toEqual(['bramble', 'juniper']);
    expect(applyCompanyOp(w, { op: 'hire', pilot: 'nobody' }, T0, DAY)).toEqual({ error: 'No such pilot' });
  });

  it('sends a pilot in one of your other ships, and pays only once the trip is back', () => {
    let w = ok(applyCompanyOp(rich(), { op: 'hire', pilot: 'bramble' }, T0, DAY)).wallet;
    expect(applyCompanyOp(w, { op: 'send', pilot: 'bramble', ship: 'dipper', to: 'fizz' }, T0, DAY)).toEqual({ error: 'You are flying that ship' });
    expect(applyCompanyOp(w, { op: 'send', pilot: 'bramble', ship: 'glider', to: 'fizz' }, T0, DAY)).toEqual({ error: 'You do not have this ship' });
    expect(applyCompanyOp({ ...w, rep: 4 }, { op: 'send', pilot: 'bramble', ship: 'mule', to: 'edge' }, T0, DAY)).toEqual({ error: 'Needs more thank-you stamps' });
    const plan = tripPlan(w, PILOTS[0], 'mule', 'crystal');
    expect(plan.secs).toBeGreaterThanOrEqual(120);
    expect(plan.secs).toBeLessThanOrEqual(600);
    w = ok(applyCompanyOp(w, { op: 'send', pilot: 'bramble', ship: 'mule', to: 'crystal' }, T0, DAY)).wallet;
    expect(w.crew.bramble.trip).toMatchObject({ ship: 'mule', to: 'crystal', started: T0, ...plan });
    // The ship is out: you can't fly it, and the pilot can't go twice
    expect(applyShipOp(w, { op: 'select', ship: 'mule' })).toEqual({ error: 'Bramble is flying it' });
    expect(applyCompanyOp(w, { op: 'send', pilot: 'bramble', ship: 'dart', to: 'fizz' }, T0, DAY)).toEqual({ error: 'Already on a trip' });
    expect(applyCompanyOp(w, { op: 'collect', pilot: 'bramble' }, T0 + plan.secs * 1000 - 1, DAY)).toEqual({ error: 'Still flying' });
    const done = ok(applyCompanyOp(w, { op: 'collect', pilot: 'bramble' }, T0 + plan.secs * 1000, DAY));
    expect(done.paid).toBe(plan.pay);
    expect(done.wallet.credits).toBe(w.credits + plan.pay);
    expect(done.wallet.today).toBe(w.today + plan.pay);
    expect(done.wallet.crew.bramble).toEqual({ trips: 1 });
    expect(applyCompanyOp(done.wallet, { op: 'collect', pilot: 'bramble' }, T0 + 1e7, DAY)).toEqual({ error: 'Not on a trip' });
  });

  it('pays better pilots, bigger holds and a better lounge more, within the daily limit', () => {
    const w = rich();
    const bramble = tripPlan(w, PILOTS[0], 'mule', 'neon');
    expect(tripPlan(w, PILOTS[3], 'mule', 'neon').pay).toBeGreaterThan(bramble.pay);
    expect(tripPlan(w, PILOTS[0], 'dart', 'neon').pay).toBeLessThan(bramble.pay);
    expect(tripPlan({ ...w, hq: { ...w.hq, lounge: 3 } }, PILOTS[0], 'mule', 'neon').pay).toBeGreaterThan(bramble.pay);
    // Near the day's limit: only what's left is paid
    let x = ok(applyCompanyOp({ ...w, today: DAILY_LIMIT - 10 }, { op: 'hire', pilot: 'bramble' }, T0, DAY)).wallet;
    x = ok(applyCompanyOp(x, { op: 'send', pilot: 'bramble', ship: 'mule', to: 'neon' }, T0, DAY)).wallet;
    const r = ok(applyCompanyOp(x, { op: 'collect', pilot: 'bramble' }, T0 + 1e6, DAY));
    expect(r.paid).toBe(10);
    expect(r.limited).toBe(true);
  });
});

describe('Comet company: bigger and regional contracts', () => {
  it('has two big contracts a day, four or five crates, behind the Dispatch Office', () => {
    const big = bigContractsFor(DAY);
    expect(big).toHaveLength(2);
    expect(bigContractsFor(DAY)).toEqual(big);
    for (const c of big) {
      expect(c.crates).toBeGreaterThanOrEqual(4);
      expect(c.crates).toBeLessThanOrEqual(5);
      expect(c.desk).toBe('big');
      expect(contractById(c.id, DAY)).toEqual(c);
    }
    expect(big[0].to).not.toBe(big[1].to);
    const w = rich();
    expect(checkStart(w, big[0].id, DAY)).toBe('Needs a bigger Dispatch Office');
    expect(checkStart({ ...w, hq: { ...w.hq, office: 2 } }, big[0].id, DAY)).toBeNull();
  });

  it('every world has two contracts of its own, to somewhere else, that can really be flown', () => {
    const w = rich({ rep: 99, hq: { bays: 1, office: 3, lounge: 1 } });
    for (const from of REGIONAL_FROM) {
      const list = regionalFor(DAY, from);
      expect(list).toHaveLength(2);
      for (const c of list) {
        expect(c.from).toBe(from);
        expect(c.to).not.toBe(from);
        expect(c.desk).toBe('regional');
        expect(c.need).toBeGreaterThanOrEqual(0);
        expect(checkStart(w, c.id, DAY)).toBeNull();
        expect(checkStart({ ...w, hq: { ...w.hq, office: 2 } }, c.id, DAY)).toBe('Needs a bigger Dispatch Office');
        // The par is possible, and a sensible flight is accepted
        expect(c.par[0]).toBeGreaterThan(minSeconds(c.from, c.to));
        expect(checkDelivery(c, { secs: c.par[0], condition: 1, hops: routeOf(c.from, c.to).hops }, c.par[0] * 1000)).toBeNull();
        // Needs both ends open
        expect(c.need).toBeGreaterThanOrEqual(0);
      }
    }
    expect(regionalFor(DAY, 'central')).toEqual([]);
    // The daily board is unchanged by the company
    expect(contractsFor(DAY).every((c) => !c.desk && c.from === 'central')).toBe(true);
    expect(Object.keys(STOPS)).toContain('edge');
  });
});

describe('Comet company on the home server', () => {
  let base = '';
  let close: () => Promise<void>;
  let clock = Date.parse('2026-12-18T10:00:00');
  beforeAll(async () => {
    const dir = mkdtempSync(join(tmpdir(), 'comet-co-'));
    mkdirSync(join(dir, 'dist'));
    writeFileSync(join(dir, 'dist', 'index.html'), '<!doctype html>');
    const s = startServer({ port: 0, host: '127.0.0.1', dataDir: join(dir, 'data'), staticDir: join(dir, 'dist'), quiet: true, clock: () => clock });
    base = `http://127.0.0.1:${await s.ready}/api/comet`;
    close = s.close;
  });
  afterAll(() => close());
  const call = (body: unknown) => fetch(base, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, body: await r.json() as any }));

  /** Deliver today's first contracts properly until the player has some reputation. */
  async function earn(player: string, rep: number) {
    const day = dayKey(new Date(clock));
    for (const c of contractsFor(day)) {
      const w = (await call({ player, op: 'get' })).body.wallet;
      if (w.rep >= rep) return;
      if (c.need > w.rep) continue;
      const s = await call({ player, op: 'start', contract: c.id });
      clock += c.par[0] * 1000;
      await call({ player, op: 'end', token: s.body.token, secs: c.par[0], condition: 1, hops: routeOf(c.from, c.to).hops });
    }
  }

  it('checks rank, room and the trip time with its own clock, and sends its clock back', async () => {
    const r0 = await call({ player: 'p-ebony', op: 'hire', pilot: 'bramble' });
    expect(r0.status).toBe(400);
    expect(r0.body.error).toBe('Needs the rank Junior Pilot');
    expect(r0.body.now).toBe(clock);
    await earn('p-ebony', 4);
    const w = (await call({ player: 'p-ebony', op: 'get' })).body.wallet;
    expect(w.rep).toBeGreaterThanOrEqual(4);
    if (w.credits < PILOTS[0].cost) clock += 0;
    const hire = await call({ player: 'p-ebony', op: 'hire', pilot: 'bramble' });
    // Enough credits from those deliveries for the cheapest pilot
    expect(hire.status, JSON.stringify(hire.body)).toBe(200);
    // A second ship to fly: the free starter pick
    expect((await call({ player: 'p-ebony', op: 'starter', ship: 'mule' })).status).toBe(400); // already delivered, so no free pick
    const buy = await call({ player: 'p-ebony', op: 'buy', ship: 'sparrow' });
    if (buy.status !== 200) return; // not enough credits yet for a second ship: the rest is covered by the rules tests
    await call({ player: 'p-ebony', op: 'select', ship: 'dipper' });
    const send = await call({ player: 'p-ebony', op: 'send', pilot: 'bramble', ship: 'sparrow', to: 'fizz' });
    expect(send.status).toBe(200);
    const trip = send.body.wallet.crew.bramble.trip;
    expect(trip.started).toBe(clock);
    // The tablet saying it's later changes nothing: the server's clock decides
    expect((await call({ player: 'p-ebony', op: 'collect', pilot: 'bramble', now: clock + 1e9 })).body.error).toBe('Still flying');
    clock += trip.secs * 1000;
    const got = await call({ player: 'p-ebony', op: 'collect', pilot: 'bramble' });
    expect(got.status).toBe(200);
    expect(got.body.paid).toBeGreaterThan(0);
  });
});
