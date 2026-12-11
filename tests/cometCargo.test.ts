import { describe, expect, it } from 'vitest';
import {
  CONTRACTS_PER_DAY, DAILY_LIMIT, GATES, STOPS, checkDelivery, contractsFor, dayKey, gradeDelivery, minSeconds, newCometWallet, payDelivery, routeOf,
} from '../src/games/comet/economy/rules';
import { deviceComet } from '../src/games/comet/economy/deviceBank';
import { PLANET_DEFS } from '../src/games/comet/system';
import { SPARKLE_GATE, buildBloom, buildCentral } from '../src/games/comet/regions';
import { buildWorld } from '../src/games/comet/worlds';

// jsdom has no 2D canvas: a do-nothing one is enough to build the regions
const noop = (): unknown => new Proxy(() => {}, { get: (_t, k) => (k === 'then' ? undefined : noop()), apply: () => noop() });
HTMLCanvasElement.prototype.getContext = (() => noop()) as never;

const DAY = '2026-12-11';

describe('Comet cargo rules', () => {
  it('the places and Star Lanes match the game', () => {
    for (const p of PLANET_DEFS) expect(STOPS[p.id]).toMatchObject({ region: 'sparkle', x: p.x, z: p.z });
    const central = buildCentral(), bloom = buildBloom();
    expect(STOPS.central).toMatchObject({ x: central.spots[0].x, z: central.spots[0].z });
    expect(STOPS.bloom).toMatchObject({ x: bloom.spots[0].x, z: bloom.spots[0].z });
    const game = [
      { region: 'sparkle', to: 'central', x: SPARKLE_GATE.x, z: SPARKLE_GATE.z },
      ...central.gates.map((g) => ({ region: 'central', to: g.to, x: g.x, z: g.z })),
      ...bloom.gates.map((g) => ({ region: 'bloom', to: g.to, x: g.x, z: g.z })),
    ];
    for (const id of ['crystal', 'redrock', 'mining', 'neon', 'edge'] as const) {
      const w = buildWorld(id);
      expect(STOPS[id]).toMatchObject({ region: id, x: w.spots[0].x, z: w.spots[0].z });
      game.push(...w.gates.map((g) => ({ region: id, to: g.to, x: g.x, z: g.z })));
    }
    expect(GATES).toEqual(expect.arrayContaining(game));
    expect(GATES).toHaveLength(game.length);
  });

  it('routes go through the Star Lanes', () => {
    expect(routeOf('central', 'bloom').hops).toBe(1);
    expect(routeOf('central', 'fizz').hops).toBe(1);
    expect(routeOf('bloom', 'hootle').hops).toBe(2);
    expect(routeOf('jellybean', 'fizz').hops).toBe(0);
    expect(minSeconds('central', 'bloom')).toBeGreaterThan(2);
  });

  it('a day of contracts is the same everywhere and fair', () => {
    const a = contractsFor(DAY);
    expect(contractsFor(DAY)).toEqual(a);
    expect(a).toHaveLength(CONTRACTS_PER_DAY);
    // The first four are the near places; the rest go to the far worlds, easiest first
    expect(new Set(a.slice(0, 4).map((c) => c.to))).toEqual(new Set(['jellybean', 'hootle', 'fizz', 'bloom']));
    const far = a.slice(4).map((c) => c.to);
    expect(far.every((t) => ['crystal', 'redrock', 'mining', 'neon', 'edge'].includes(t))).toBe(true);
    expect(a.slice(4).map((c) => c.need)).toEqual([...a.slice(4).map((c) => c.need)].sort((x, y) => x - y));
    expect(a.slice(0, 4).every((c) => c.need === 0)).toBe(true);
    expect(a.slice(0, 2).every((c) => c.crates === 1)).toBe(true);
    for (let d = 1; d <= 28; d++) {
      const list = contractsFor(`2027-02-${String(d).padStart(2, '0')}`);
      expect(list.filter((c) => c.crates === 3).length).toBeLessThanOrEqual(1);
      expect(new Set(list.map((c) => c.to + c.kind)).size).toBe(list.length);
      for (const c of list) {
        expect(c.pay).toBeGreaterThan(0);
        expect(c.par[0]).toBeLessThan(c.par[1]);
        // The best grade is always reachable without boosting all the way
        expect(c.par[0]).toBeGreaterThan(minSeconds(c.from, c.to) * 2);
      }
    }
    expect(contractsFor('2026-12-12')).not.toEqual(a);
  });

  it('grades on time, cargo condition and route, and never fails a delivery', () => {
    const c = contractsFor(DAY)[0];
    const hops = routeOf(c.from, c.to).hops;
    expect(gradeDelivery(c, { secs: c.par[0], condition: 1, hops })).toMatchObject({ grade: 'super', stars: 3, onTime: true });
    expect(gradeDelivery(c, { secs: c.par[1], condition: 0.8, hops }).grade).toBe('great');
    expect(gradeDelivery(c, { secs: c.par[1] * 3, condition: 0.1, hops: hops + 2 })).toMatchObject({ grade: 'good', stars: 1 });
  });

  it('refuses deliveries that could not have happened', () => {
    const c = contractsFor(DAY)[0];
    const hops = routeOf(c.from, c.to).hops;
    const ok = { secs: c.par[0], condition: 1, hops };
    expect(checkDelivery(c, ok, c.par[0] * 1000)).toBeNull();
    expect(checkDelivery(c, { ...ok, secs: 0.5 }, 60_000)).toMatch(/time/);
    expect(checkDelivery(c, ok, 100)).toMatch(/quick/i);
    expect(checkDelivery(c, { ...ok, condition: 2 }, 60_000)).toMatch(/condition/);
    expect(checkDelivery(c, { ...ok, hops: hops - 1 }, 60_000)).toMatch(/route/);
    expect(checkDelivery(c, { ...ok, secs: NaN }, 60_000)).toBeTruthy();
  });

  it('pays credits and reputation once a day, up to the daily limit', () => {
    const c = contractsFor(DAY)[0];
    const r = { secs: c.par[0], condition: 1, hops: routeOf(c.from, c.to).hops };
    const p = payDelivery(newCometWallet(), c, r, DAY);
    expect(p.credits).toBe(c.pay);
    expect(p.rep).toBe(c.rep);
    expect(p.wallet).toMatchObject({ credits: c.pay, rep: c.rep, done: [c.id], delivered: 1, day: DAY });
    const nearly = { ...newCometWallet(), day: DAY, today: DAILY_LIMIT - 10 };
    const q = payDelivery(nearly, c, r, DAY);
    expect(q.credits).toBe(10);
    expect(q.limited).toBe(true);
    // A new day starts the count again
    expect(payDelivery(q.wallet, c, r, '2026-12-12').credits).toBe(c.pay);
  });
});

describe('Comet wallet kept on a device', () => {
  it('loads, delivers and pays once', () => {
    localStorage.clear();
    let clock = Date.parse('2026-12-11T10:00:00');
    const day = dayKey(new Date(clock));
    const c = contractsFor(day)[1];
    const start = deviceComet('p1', { op: 'start', contract: c.id }, undefined, clock);
    expect(start.status).toBe(200);
    const token = start.body.token as string;
    clock += c.par[0] * 1000;
    const end = deviceComet('p1', { op: 'end', token, secs: c.par[0], condition: 0.9, hops: routeOf(c.from, c.to).hops }, undefined, clock);
    expect(end.status).toBe(200);
    expect(end.body.credits).toBeGreaterThan(0);
    expect((end.body.wallet as { credits: number }).credits).toBe(end.body.credits);
    // Not twice
    expect(deviceComet('p1', { op: 'end', token, secs: 30, condition: 1, hops: 1 }, undefined, clock).status).toBe(400);
    expect(deviceComet('p1', { op: 'start', contract: c.id }, undefined, clock).body.error).toMatch(/today/);
    expect(deviceComet('p1', { op: 'start', contract: 'cargo-1999-01-01-1' }, undefined, clock).status).toBe(400);
  });
});

