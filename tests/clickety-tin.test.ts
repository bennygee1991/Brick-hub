// @vitest-environment node
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { startServer } from '../server/server';
import { makeBank, type Send } from '../src/games/clickety-junction/economy/bank';
import { waitingKey } from '../src/games/clickety-junction/economy/deviceBank';
import { MOST_PER_JOB, PARTS, applyOp, carPrice, mendWallet, newWallet, walletOf, type Wallet } from '../src/games/clickety-junction/economy/rules';

// A tablet's own storage, which Node has not got
const shelf = new Map<string, string>();
globalThis.localStorage = {
  getItem: (k: string) => shelf.get(k) ?? null, setItem: (k: string, v: string) => { shelf.set(k, v); }, removeItem: (k: string) => { shelf.delete(k); },
  clear: () => shelf.clear(), key: () => null, get length() { return shelf.size; },
} as Storage;

describe('the Copper tin on the home server', () => {
  let base = '';
  let close: () => Promise<void>;
  beforeAll(async () => {
    const dir = mkdtempSync(join(tmpdir(), 'clickety-'));
    mkdirSync(join(dir, 'dist'));
    writeFileSync(join(dir, 'dist', 'index.html'), '<!doctype html>');
    const s = startServer({ port: 0, host: '127.0.0.1', dataDir: join(dir, 'data'), staticDir: join(dir, 'dist'), quiet: true });
    base = `http://127.0.0.1:${await s.ready}/api/clickety`;
    close = s.close;
  });
  afterAll(() => close());
  beforeEach(() => localStorage.clear());
  const call = (body: unknown) => fetch(base, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, body: await r.json() as any }));
  const send: Send = async (b) => { const r = await call(b); if (r.status !== 200) throw new Error('no'); return r.body; };
  const offline: Send = async () => { throw new Error('no server'); };
  const op = (nonce: string, o: object) => ({ nonce: `ticket-${nonce}`, o });

  it('starts from the save once, and refuses what the tin cannot pay for', async () => {
    const start = { ...newWallet(), coppers: 45 };
    expect((await call({ player: 'robin', base: start, ops: [] })).body.wallet.coppers).toBe(45);
    // A second tablet can't start it again with more
    expect((await call({ player: 'robin', base: { ...start, coppers: 9000 }, ops: [] })).body.wallet.coppers).toBe(45);
    const r = await call({ player: 'robin', ops: [op('a', { op: 'buy-train', id: 'shunter' }), op('b', { op: 'buy-car', id: 'open' })] });
    expect(r.body.wallet).toMatchObject({ coppers: 5, owned: ['tank', 'shunter'], fleet: { open: 2 } });
    expect(r.body.refused).toEqual([{ nonce: 'ticket-b', error: 'coppers' }]);
    expect((await call({ player: 'no such name!', ops: [] })).status).toBe(400);
  });

  it('counts a double tap, or a message sent twice, once', async () => {
    const buy = op('same', { op: 'buy-car', id: 'guard' });
    await call({ player: 'sam', base: { ...newWallet(), coppers: 50 }, ops: [buy, buy] });
    const r = await call({ player: 'sam', ops: [buy] });
    expect(r.body.wallet).toMatchObject({ coppers: 40, fleet: { guard: 1 } });
  });

  it('will not take a made-up job', async () => {
    const r = await call({ player: 'greedy', ops: [op('x', { op: 'earn', n: MOST_PER_JOB + 1 }), op('y', { op: 'earn', n: -5 }), op('z', { op: 'magic' })] });
    expect(r.body.wallet.coppers).toBe(0);
    expect(r.body.refused).toHaveLength(3);
  });

  it('keeps what was earned and bought away from home, and sends it when home again', async () => {
    const p: Wallet = newWallet();
    let saves = 0;
    const away = makeBank('kit', offline);
    away.attach(p, () => { saves++; });
    for (let i = 0; i < 4; i++) { p.coppers += 12; away.earned(12); }
    expect(away.act({ op: 'buy-train', id: 'shunter' })).toMatchObject({ ok: true, left: 8 });
    expect(await away.sync()).toBe(false);
    expect(p).toMatchObject({ coppers: 8, owned: ['tank', 'shunter'] });
    expect(saves).toBeGreaterThan(0);
    // The app closes and opens again, this time with the home server there
    const home = makeBank('kit', send);
    home.attach(p, () => {});
    expect(await home.sync()).toBe(true);
    expect(p).toMatchObject({ coppers: 8, owned: ['tank', 'shunter'] });
    expect(JSON.parse(localStorage.getItem(waitingKey('kit'))!).ops).toEqual([]);
    expect((await call({ player: 'kit', ops: [] })).body.wallet).toMatchObject({ coppers: 8, owned: ['tank', 'shunter'] });
  });

  it('the home tin wins, with anything done meanwhile put on top', async () => {
    await call({ player: 'two', base: { ...newWallet(), coppers: 100 }, ops: [] });
    const p: Wallet = { ...newWallet(), coppers: 30 };
    let changed = 0;
    const b = makeBank('two', send);
    b.attach(p, () => {}, () => { changed++; });
    const going = b.sync();
    b.act({ op: 'buy-car', id: 'open' });
    await going; await b.sync(); await b.sync();
    expect(p.coppers).toBe(85);
    expect(p.fleet.open).toBe(3);
    expect(changed).toBeGreaterThan(0);
  });

  it('looking round someone else\'s railway sends and keeps nothing', async () => {
    let calls = 0;
    const p: Wallet = { ...newWallet(), coppers: 30 };
    const b = makeBank(null, async () => { calls++; return {}; });
    b.attach(p, () => {});
    expect(b.act({ op: 'buy-car', id: 'open' }).ok).toBe(true);
    await b.sync();
    expect(calls).toBe(0);
    expect(localStorage.length).toBe(0);
  });
});

describe('Copper rules', () => {
  it('selling gives back the full price; the cars that came with the railway stay', () => {
    const w = { ...newWallet(), coppers: 60 };
    const bought = applyOp(w, { op: 'buy-car', id: 'big_coach' });
    if (!bought.ok) throw new Error('should buy');
    expect(bought.left).toBe(0);
    const sold = applyOp(bought.wallet, { op: 'sell-car', id: 'big_coach' });
    expect(sold).toMatchObject({ ok: true, left: carPrice('big_coach') });
    if (sold.ok) expect(sold.wallet.fleet).toEqual(newWallet().fleet);
    expect(applyOp(w, { op: 'sell-car', id: 'coach' })).toMatchObject({ ok: false, error: 'not-yours' });
    expect(w).toEqual({ ...newWallet(), coppers: 60 });
  });

  it('the first coat of paint is free, then five; parts are 15 to 40 and bought once an engine', () => {
    const a = applyOp({ ...newWallet(), coppers: 60 }, { op: 'paint', train: 'tank' });
    expect(a).toMatchObject({ ok: true, left: 60 });
    if (!a.ok) return;
    expect(applyOp(a.wallet, { op: 'paint', train: 'tank' })).toMatchObject({ ok: true, left: 55 });
    expect(applyOp(a.wallet, { op: 'paint', train: 'tender' })).toMatchObject({ ok: false, error: 'not-yours' });
    for (const p of PARTS) { expect(p.price).toBeGreaterThanOrEqual(15); expect(p.price).toBeLessThanOrEqual(40); }
    const star = applyOp(a.wallet, { op: 'buy-part', train: 'tank', id: 'lamp-star' });
    expect(star).toMatchObject({ ok: true, left: 30 });
    if (star.ok) expect(applyOp(star.wallet, { op: 'buy-part', train: 'tank', id: 'lamp-star' })).toMatchObject({ ok: false, error: 'owned' });
  });

  it('mends a damaged tin without dropping what is good in it', () => {
    expect(mendWallet(null)).toEqual(newWallet());
    expect(mendWallet({ coppers: '9', owned: ['tender', 4], fleet: { open: 5, coach: -1, '<b>': 2 }, station: ['cafe'] })).toMatchObject({ coppers: 0, owned: ['tank', 'tender'], fleet: { open: 5, coach: 1 }, station: ['cafe'] });
    const w = { ...newWallet(), coppers: 7 };
    expect(mendWallet(walletOf(w))).toEqual(w);
  });
});
