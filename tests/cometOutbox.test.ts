import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CometBank, outboxKey } from '../src/games/comet/economy/bank';
import { deviceComet } from '../src/games/comet/economy/deviceBank';
import { applyStoryOp, mendWallet, newCometWallet, REGION_REP, STORY_JOBS, type CometWallet } from '../src/games/comet/economy/rules';
import { JOBS } from '../src/games/comet/jobs';

/** A home server that can be switched off, and that pays each token once. */
let up = true;
let paid: string[] = [];
let asked = 0;
const wallet = () => ({ ...newCometWallet(), credits: paid.length * 50, rep: paid.length });
const answer = (status: number, body: object) => Promise.resolve(new Response(JSON.stringify({ wallet: wallet(), now: Date.now(), ...body }), { status, headers: { 'content-type': 'application/json' } }));

beforeEach(() => {
  localStorage.clear(); up = true; paid = []; asked = 0;
  vi.stubGlobal('fetch', vi.fn((_url: string, init: RequestInit) => {
    asked++;
    if (!up) return Promise.reject(new Error('no answer'));
    const b = JSON.parse(String(init.body)) as { op: string; token: string };
    if (b.op !== 'end') return answer(200, b.op === 'start' ? { token: 'run-new' } : {});
    if (paid.includes(b.token)) return answer(400, { error: 'Already paid' });
    paid.push(b.token);
    return answer(200, { credits: 50, rep: 1, grade: 'super', stars: 3, onTime: true, limited: false });
  }));
});
afterEach(() => vi.unstubAllGlobals());

const flown = async () => {
  const bank = new CometBank('p1'), pay: number[] = [];
  bank.onPaid = (r) => pay.push(r.credits);
  await bank.load();
  up = false;
  expect(await bank.end('run-1', 60, 1, 2)).toEqual({ error: 'offline' });
  return { bank, pay };
};

describe('a delivery that finishes while the home server is away', () => {
  it('is kept, and paid once when it wakes up', async () => {
    const { bank, pay } = await flown();
    await bank.sendWaiting();
    expect([bank.waiting, pay]).toEqual([1, []]);
    up = true;
    await Promise.all([bank.sendWaiting(), bank.sendWaiting()]);
    expect([bank.waiting, pay, bank.wallet.credits]).toEqual([0, [50], 50]);
    const before = asked;
    await bank.sendWaiting();
    expect(asked).toBe(before);
  });

  it('is still there the next time the game opens, even if the tablet was shut', async () => {
    await flown();
    up = true;
    const next = new CometBank('p1'), pay: number[] = [];
    next.onPaid = (r) => pay.push(r.credits);
    await next.load();
    expect([pay, next.waiting]).toEqual([[50], 0]);
  });

  it('is not lost when the game opens with the home server still away', async () => {
    await flown();
    const next = new CometBank('p1');
    await next.load();
    await next.sendWaiting();
    expect(next.where).toBe('device');
    expect(next.waiting).toBe(1);
  });

  it('goes in before a new run starts, and is dropped quietly if it was paid after all', async () => {
    const { bank, pay } = await flown();
    paid = ['run-1'];
    up = true;
    expect(await bank.start('any')).toEqual({ token: 'run-new' });
    expect([bank.waiting, pay]).toEqual([0, []]);
  });

  it('each child has their own, and a broken copy is ignored', async () => {
    await flown();
    expect(new CometBank('p2').waiting).toBe(0);
    localStorage.setItem(outboxKey('p2'), '{oops');
    expect(new CometBank('p2').waiting).toBe(0);
  });
});

describe('story jobs earn reputation', () => {
  it('knows the same jobs as the game', () => { expect(STORY_JOBS).toEqual(JOBS.map((j) => j.id)); });

  it('pays once each, never credits, and all of them open every world', () => {
    let w = newCometWallet();
    for (const job of STORY_JOBS) { const r = applyStoryOp(w, { op: 'story', job }); if ('error' in r) throw new Error(r.error); w = r.wallet; }
    expect([w.rep, w.credits]).toEqual([19, 0]);
    for (const need of Object.values(REGION_REP)) expect(w.rep).toBeGreaterThanOrEqual(need);
    expect(applyStoryOp(w, { op: 'story', job: 'cake' })).toEqual({ error: 'Already thanked' });
    expect(applyStoryOp(w, { op: 'story', job: 'nope' })).toEqual({ error: 'No such job' });
  });

  it('mends older wallets without touching what they hold', () => {
    const { story: _, ...old } = { ...newCometWallet(), rep: 7, credits: 30 };
    expect(mendWallet(old as CometWallet)).toMatchObject({ rep: 7, credits: 30, story: [] });
    expect(mendWallet({ ...newCometWallet(), story: ['cake', 'cake', 'odd', 3] as never }).story).toEqual(['cake']);
  });

  it('works on the device wallet too', () => {
    expect(deviceComet('p9', { op: 'story', job: 'nest' }).body.wallet).toMatchObject({ rep: 2, story: ['nest'] });
    expect(deviceComet('p9', { op: 'story', job: 'nest' }).status).toBe(400);
  });
});
