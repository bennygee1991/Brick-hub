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
});
