// @vitest-environment node
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startServer } from '../server/server';
import { ESCORT_SHARE, contractsFor, dayKey, routeOf } from '../src/games/comet/economy/rules';

describe('Comet wallet on the home server', () => {
  let base = '';
  let close: () => Promise<void>;
  let clock = Date.parse('2026-12-11T10:00:00');
  beforeAll(async () => {
    const dir = mkdtempSync(join(tmpdir(), 'comet-'));
    mkdirSync(join(dir, 'dist'));
    writeFileSync(join(dir, 'dist', 'index.html'), '<!doctype html>');
    const s = startServer({ port: 0, host: '127.0.0.1', dataDir: join(dir, 'data'), staticDir: join(dir, 'dist'), quiet: true, clock: () => clock });
    base = `http://127.0.0.1:${await s.ready}/api/comet`;
    close = s.close;
  });
  afterAll(() => close());
  const call = (body: unknown) => fetch(base, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, body: await r.json() as any }));

  it('works out the pay itself and pays each contract once', async () => {
    expect((await call({ player: 'p-ezra', op: 'get' })).body.wallet.credits).toBe(0);
    expect((await call({ player: 'bad id!', op: 'get' })).status).toBe(400);
    const c = contractsFor(dayKey(new Date(clock)))[0];
    const hops = routeOf(c.from, c.to).hops;
    const s = await call({ player: 'p-ezra', op: 'start', contract: c.id });
    expect(s.status).toBe(200);
    // Too soon after loading: refused, and the token is used up
    const early = await call({ player: 'p-ezra', op: 'end', token: s.body.token, secs: c.par[0], condition: 1, hops });
    expect(early.status).toBe(400);
    const s2 = await call({ player: 'p-ezra', op: 'start', contract: c.id });
    clock += c.par[0] * 1000;
    // Another player can't cash it in
    expect((await call({ player: 'p-ebony', op: 'end', token: s2.body.token, secs: c.par[0], condition: 1, hops })).status).toBe(400);
    const e = await call({ player: 'p-ezra', op: 'end', token: s2.body.token, secs: c.par[0], condition: 1, hops, credits: 999999 });
    expect(e.status).toBe(200);
    expect(e.body.credits).toBe(c.pay);
    expect(e.body.grade).toBe('super');
    expect(e.body.wallet).toMatchObject({ credits: c.pay, rep: c.rep, delivered: 1 });
    expect((await call({ player: 'p-ezra', op: 'end', token: s2.body.token, secs: c.par[0], condition: 1, hops })).status).toBe(400);
    expect((await call({ player: 'p-ezra', op: 'start', contract: c.id })).status).toBe(400);
    expect((await call({ player: 'p-ebony', op: 'get' })).body.wallet.credits).toBe(0);
  });

  it('pays a family member who flew alongside: once, and only for a real, finished delivery', async () => {
    const c = contractsFor(dayKey(new Date(clock)))[1];
    const hops = routeOf(c.from, c.to).hops;
    const s = await call({ player: 'p-lead', op: 'start', contract: c.id });
    // Not delivered yet
    expect((await call({ player: 'p-wing', op: 'escort', token: s.body.token })).body.error).toBe('Not delivered yet');
    clock += c.par[0] * 1000;
    expect((await call({ player: 'p-lead', op: 'end', token: s.body.token, secs: c.par[0], condition: 1, hops })).status).toBe(200);
    // The leader can't also be their own helper; a made-up token is refused
    expect((await call({ player: 'p-lead', op: 'escort', token: s.body.token })).body.error).toBe('That was your own delivery');
    expect((await call({ player: 'p-wing', op: 'escort', token: 'run-made-up' })).body.error).toBe('No such delivery');
    const e = await call({ player: 'p-wing', op: 'escort', token: s.body.token, credits: 999999 });
    expect(e.status).toBe(200);
    expect(e.body.credits).toBe(Math.round((c.pay * ESCORT_SHARE) / 5) * 5);
    expect(e.body.wallet).toMatchObject({ credits: e.body.credits, rep: 1, delivered: 0, done: [] });
    expect((await call({ player: 'p-wing', op: 'escort', token: s.body.token })).body.error).toBe('Already paid');
    // A second helper is paid too; the leader starting the next contract doesn't spoil it
    const n = contractsFor(dayKey(new Date(clock)))[2];
    expect((await call({ player: 'p-lead', op: 'start', contract: n.id })).status).toBe(200);
    expect((await call({ player: 'p-wing2', op: 'escort', token: s.body.token })).status).toBe(200);
    // Much later: too long ago
    clock += 3 * 60 * 60 * 1000;
    expect((await call({ player: 'p-wing3', op: 'escort', token: s.body.token })).body.error).toBe('Too long ago');
  });

  it('thanks a courier once for each story job, and opens the far worlds that way', async () => {
    const say = (body: object) => call({ player: 'p-story', op: 'story', ...body });
    expect((await say({ job: 'cake', rep: 99, credits: 99 })).body.wallet).toMatchObject({ rep: 1, credits: 0, story: ['cake'] });
    expect((await say({ job: 'cake' })).status).toBe(400);
    expect((await say({ job: 'made_up' })).status).toBe(400);
    expect((await say({})).status).toBe(400);
    expect((await say({ job: 'nest' })).body.wallet.rep).toBe(3);
    expect((await call({ player: 'p-story', op: 'get' })).body.wallet).toMatchObject({ rep: 3, credits: 0, story: ['cake', 'nest'] });
  });

  it('still pays a finished delivery that only reaches it the next day, even after others have flown', async () => {
    const c = contractsFor(dayKey(new Date(clock)))[0], hops = routeOf(c.from, c.to).hops;
    const { token } = (await call({ player: 'p-late', op: 'start', contract: c.id })).body;
    clock += 20 * 60 * 60 * 1000;
    const other = contractsFor(dayKey(new Date(clock)))[0];
    expect((await call({ player: 'p-other', op: 'start', contract: other.id })).status).toBe(200);
    const end = { player: 'p-late', op: 'end', token, secs: c.par[0], condition: 1, hops };
    expect((await call(end)).body.credits).toBe(c.pay);
    expect((await call(end)).body.error).toBe('Already paid');
  });

  it('sells ships and upgrades, checking every one itself', async () => {
    const p = 'p-ships';
    const seed = await call({ player: p, op: 'seed', stars: 150, levels: { engine: 2, cargo: 1, beam: 1 } });
    expect(seed.status).toBe(200);
    expect(seed.body.wallet).toMatchObject({ credits: 1500, seeded: true, active: 'dipper' });
    expect(seed.body.wallet.ships.dipper.engine).toBe(2);
    expect((await call({ player: p, op: 'seed', stars: 150, levels: { engine: 1, cargo: 1, beam: 1 } })).status).toBe(400);
    // The price comes from the server, not the game
    const buy = await call({ player: p, op: 'buy', ship: 'mule', price: 1 });
    expect(buy.status).toBe(200);
    expect(buy.body.wallet).toMatchObject({ credits: 700, active: 'mule' });
    expect((await call({ player: p, op: 'buy', ship: 'pathfinder' })).body.error).toMatch(/reputation/);
    expect((await call({ player: p, op: 'buy', ship: 'sparrow' })).body.wallet.credits).toBe(100);
    expect((await call({ player: p, op: 'upgrade', ship: 'sparrow', slot: 'engine' })).body.error).toMatch(/credits/);
    expect((await call({ player: p, op: 'select', ship: 'dipper' })).body.wallet.active).toBe('dipper');
    expect((await call({ player: p, op: 'select', ship: 'glider' })).status).toBe(400);
    // It is all still there next time
    const got = (await call({ player: p, op: 'get' })).body.wallet;
    expect(Object.keys(got.ships).sort()).toEqual(['dipper', 'mule', 'sparrow']);
    expect(got.active).toBe('dipper');
  });

  it('will not load cargo for a far world until the courier has the reputation', async () => {
    const far = contractsFor(dayKey(new Date(clock))).find((c) => c.need > 0)!;
    const r = await call({ player: 'p-new', op: 'start', contract: far.id });
    expect(r.status).toBe(400);
  });
});
