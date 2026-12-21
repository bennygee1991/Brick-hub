import { beforeEach, describe, expect, it, vi } from 'vitest';
import { newProfile, type Store } from '../src/core/save';
import { addCoins, earn, hasEarned, spendCoins } from '../src/core/rewards';
import { getSave, initState, session } from '../src/core/state';
import type { Profile } from '../src/core/types';
import { fam, useFamilyStorage } from '../src/family/family';
import { mergePlayer } from '../src/family/merge';
import { ukDay } from '../src/family/purse';
import { patch, same } from '../src/family/btSync';

const mem = (): Store => { const d: Record<string, string> = {}; return { getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; } }; };
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
/** Do something on one tablet. */
const on = (device: string, p: Profile, at: string, f: (p: Profile) => void) => { fam().device = device; f(p); p.updatedAt = at; };

let start: Profile;
beforeEach(() => {
  useFamilyStorage(mem());
  initState(mem());
  start = { ...newProfile('Sam', 'fox'), id: 'p1', coins: 100, updatedAt: '2026-12-20T10:00:00Z' };
  getSave().players = [start];
  getSave().activePlayerId = 'p1';
});

describe('the coin purse', () => {
  it('starts with the coins that were there', () => {
    expect(earn(start, { source: 'bolt', amount: 5 })).toBe(5);
    expect(start.coins).toBe(105);
    expect(spendCoins(30, start)).toBe(true);
    expect(spendCoins(500, start)).toBe(false);
    expect(start.coins).toBe(75);
    addCoins(-1000, start);
    expect(start.coins).toBe(0);
  });

  it('adds up what two tablets earned and spent apart', () => {
    const a = clone(start), b = clone(start);
    on('A', a, '2026-12-21T10:00:00Z', (p) => { earn(p, { source: 'bolt', amount: 20 }); spendCoins(50, p); });
    on('B', b, '2026-12-21T09:00:00Z', (p) => { earn(p, { source: 'turbo', amount: 7 }); spendCoins(10, p); });
    const m = mergePlayer(clone(a), clone(b));
    expect(m.coins).toBe(100 + 20 - 50 + 7 - 10);
    expect(mergePlayer(clone(b), clone(a)).coins).toBe(m.coins);
    // Joining again and again changes nothing: spent coins never come back
    expect(mergePlayer(clone(m), clone(b)).coins).toBe(m.coins);
    expect(mergePlayer(clone(a), clone(m)).coins).toBe(m.coins);
  });

  it('pays the same reward once, on this tablet and on another', () => {
    const a = clone(start), b = clone(start);
    on('A', a, '2026-12-21T10:00:00Z', (p) => {
      expect(earn(p, { source: 'bolt', amount: 25, id: 'bolt:world-1' })).toBe(25);
      expect(earn(p, { source: 'bolt', amount: 25, id: 'bolt:world-1' })).toBe(0);
      expect(hasEarned(p, 'bolt:world-1')).toBe(true);
    });
    on('B', b, '2026-12-21T10:05:00Z', (p) => { expect(earn(p, { source: 'bolt', amount: 25, id: 'bolt:world-1' })).toBe(25); });
    const m = mergePlayer(clone(a), clone(b));
    expect(m.coins).toBe(125);
    on('B', m, '2026-12-21T10:10:00Z', (p) => { expect(earn(p, { source: 'bolt', amount: 25, id: 'bolt:world-1' })).toBe(0); });
    expect(m.coins).toBe(125);
  });

  it('lets it go if both tablets spent the same coins, and new coins count', () => {
    const a = clone(start), b = clone(start);
    on('A', a, '2026-12-21T10:00:00Z', (p) => { spendCoins(90, p); });
    on('B', b, '2026-12-21T10:05:00Z', (p) => { spendCoins(80, p); });
    const m = mergePlayer(clone(a), clone(b));
    expect(m.coins).toBe(0);
    on('A', m, '2026-12-21T11:00:00Z', (p) => { earn(p, { source: 'bolt', amount: 6 }); });
    expect(m.coins).toBe(6);
    on('A', m, '2026-12-21T11:01:00Z', (p) => { earn(p, { source: 'bolt', amount: 4, id: 'x' }); });
    expect(m.coins).toBe(10);
  });

  it('works beside a tablet still on the older app, which only changes the number', () => {
    const a = clone(start);
    on('A', a, '2026-12-21T10:00:00Z', (p) => { earn(p, { source: 'bolt', amount: 10 }); });
    const old = clone(a);
    old.coins += 15; old.updatedAt = '2026-12-21T11:00:00Z';
    let m = mergePlayer(clone(a), clone(old));
    expect(m.coins).toBe(125);
    old.coins -= 40; old.updatedAt = '2026-12-21T12:00:00Z';
    m = mergePlayer(clone(a), clone(old));
    expect(m.coins).toBe(85);
  });

  it('takes the newer number when neither has a purse yet, as before', () => {
    const a = { ...clone(start), coins: 80, updatedAt: '2026-12-21T10:00:00Z' }, b = { ...clone(start), coins: 95, updatedAt: '2026-12-21T12:00:00Z' };
    expect(mergePlayer(a, b)).toMatchObject({ coins: 95 });
    expect(mergePlayer(a, b).purse).toBeUndefined();
  });
});

describe('daily limits', () => {
  const cap = (p: Profile, at: string, amount = 25) => earn(p, { source: 'blocks', amount, dayCap: 40 }, new Date(at));

  it('stop one source at its limit, and start again at midnight in the UK', () => {
    expect([cap(start, '2026-12-21T09:00:00Z'), cap(start, '2026-12-21T12:00:00Z'), cap(start, '2026-12-21T23:59:00Z')]).toEqual([25, 15, 0]);
    expect(earn(start, { source: 'bolt', amount: 9, dayCap: 10 }, new Date('2026-12-21T23:59:00Z'))).toBe(9);
    expect(cap(start, '2026-12-22T00:00:00Z')).toBe(25);
  });

  it('use UK summer time in summer', () => {
    expect(cap(start, '2026-07-01T22:59:00Z', 40)).toBe(40);
    expect(cap(start, '2026-07-01T22:59:30Z')).toBe(0);
    expect(cap(start, '2026-07-01T23:00:00Z')).toBe(25); // midnight in the UK
  });

  it('turn over properly on the two days the clocks change', () => {
    // Forward on 29 March 2026: a 23-hour day. Back on 25 October 2026: a 25-hour day.
    expect(['2026-03-28T23:59:59Z', '2026-03-29T00:00:00Z', '2026-03-29T22:59:59Z', '2026-03-29T23:00:00Z'].map((t) => ukDay(new Date(t)))).toEqual(['2026-03-28', '2026-03-29', '2026-03-29', '2026-03-30']);
    expect(['2026-10-24T22:59:59Z', '2026-10-24T23:00:00Z', '2026-10-25T23:59:59Z', '2026-10-26T00:00:00Z'].map((t) => ukDay(new Date(t)))).toEqual(['2026-10-24', '2026-10-25', '2026-10-25', '2026-10-26']);
    expect([cap(start, '2026-10-24T23:00:00Z', 40), cap(start, '2026-10-25T23:30:00Z'), cap(start, '2026-10-26T00:00:00Z')]).toEqual([40, 0, 25]);
  });

  it('count both tablets once they have met', () => {
    const a = clone(start), b = clone(start);
    on('A', a, '2026-12-21T10:00:00Z', (p) => { cap(p, '2026-12-21T10:00:00Z', 20); });
    on('B', b, '2026-12-21T10:05:00Z', (p) => { cap(p, '2026-12-21T10:05:00Z', 15); });
    const m = mergePlayer(clone(a), clone(b));
    on('A', m, '2026-12-21T11:00:00Z', (p) => { expect(cap(p, '2026-12-21T11:00:00Z')).toBe(5); });
    expect(m.coins).toBe(140);
  });

  it('a once-only reward that met the limit can still be paid another day', () => {
    cap(start, '2026-12-21T09:00:00Z', 40);
    const o = { source: 'blocks', amount: 10, id: 'blocks:tower', dayCap: 40 };
    expect(earn(start, o, new Date('2026-12-21T10:00:00Z'))).toBe(0);
    expect(earn(start, o, new Date('2026-12-22T10:00:00Z'))).toBe(10);
  });
});

describe('news from another tablet', () => {
  it('changes the player where it is, so a screen showing it stays up to date', () => {
    const shop = start.shop;
    const next = clone(start) as Profile;
    next.shop.push({ id: 'bench', spot: 'd1' });
    next.coins = 3;
    delete (next as any).updatedAt;
    expect(patch(start, next)).toBe(start);
    expect(start.shop).toBe(shop);
    expect(same(start, next)).toBe(true);
    expect('updatedAt' in start).toBe(false);
  });

  it('is the same whatever order it was written in', () => {
    expect(same({ a: 1, b: { c: [1, 2] } }, { b: { c: [1, 2] }, a: 1, d: undefined })).toBe(true);
    expect(same({ a: [1, 2] }, { a: [2, 1] })).toBe(false);
  });

  it('waits while a game is open, so nothing the game is writing is lost', async () => {
    const reply = { ...clone(start), name: 'Sam', coins: 100, helpSeen: ['turbo'], updatedAt: '2026-12-22T00:00:00Z' };
    vi.stubGlobal('fetch', async (u: string) => new Response(JSON.stringify(String(u).includes('bt/sync') ? { players: [reply], deleted: [] } : {}), { headers: { 'content-type': 'application/json' } }));
    const { startPlayerSync } = await import('../src/family/btSync');
    const { syncNow } = await import('../src/family/sync');
    startPlayerSync();
    session.playing = true;
    await syncNow();
    expect(start.helpSeen).toBeUndefined();
    session.playing = false;
    await syncNow();
    expect(getSave().players[0]).toBe(start);
    expect(start.helpSeen).toEqual(['turbo']);
    vi.unstubAllGlobals();
  });
});
