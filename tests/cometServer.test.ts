// @vitest-environment node
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startServer } from '../server/server';
import { contractsFor, dayKey, routeOf } from '../src/games/comet/economy/rules';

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
