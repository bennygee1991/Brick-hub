import { describe, expect, it } from 'vitest';
import { checkStart, contractsFor, newCometWallet, REGION_REP, routeOf } from '../src/games/comet/economy/rules';
import { FIND_COUNT, LANES } from '../src/games/comet/regions';
import { buildWorld } from '../src/games/comet/worlds';
import { makeWeather, MAX_PUSH } from '../src/games/comet/weather';

const noop = (): unknown => new Proxy(() => {}, { get: (_t, k) => (k === 'then' ? undefined : noop()), apply: () => noop() });
HTMLCanvasElement.prototype.getContext = (() => noop()) as never;

const FAR = ['crystal', 'redrock', 'mining', 'neon', 'edge'] as const;
const DAY = '2026-12-11';

describe('Comet far worlds', () => {
  it('each world builds, with a landing spot, its finds, a gate home and weather', () => {
    for (const id of FAR) {
      const w = buildWorld(id);
      expect(w.id).toBe(id);
      expect(w.spots.length).toBeGreaterThan(0);
      expect(w.finds).toHaveLength(FIND_COUNT[id]);
      expect(w.gates.map((g) => g.to)).toEqual(LANES.filter(([a, b]) => a === id || b === id).map(([a, b]) => (a === id ? b : a)));
      expect(w.weather).toBeTruthy();
      // A minute of flying round does not throw
      const at = { x: 0, z: 0 };
      for (let t = 0; t < 60; t += 0.1) w.update(0.1, t, at);
    }
  });

  it('every far world can be reached through the Star Lanes', () => {
    for (const id of FAR) expect(routeOf('central', id).hops).toBeGreaterThan(0);
    expect(routeOf('central', 'edge').hops).toBe(2);
  });

  it('far worlds open with reputation, and the rules say no until then', () => {
    expect(REGION_REP.crystal).toBe(0);
    expect(REGION_REP.redrock).toBeLessThan(REGION_REP.mining);
    expect(REGION_REP.neon).toBeLessThan(REGION_REP.edge);
    const w = newCometWallet();
    for (const c of contractsFor(DAY)) {
      expect(checkStart({ ...w, rep: 0 }, c.id, DAY)).toBe(c.need > 0 ? 'Needs more thank-you stamps' : null);
      expect(checkStart({ ...w, rep: 99 }, c.id, DAY)).toBeNull();
    }
  });
});

describe('Comet weather', () => {
  const run = (o: Parameters<typeof makeWeather>[0], secs: number, at = { x: 0, z: 0 }) => {
    const w = makeWeather(o);
    const events: string[] = [];
    let maxPush = 0, maxStorm = 0;
    for (let t = 0; t < secs; t += 0.1) {
      const e = w.update(0.1, t, at);
      if (e) events.push(e);
      const f = w.fx;
      maxPush = Math.max(maxPush, Math.hypot(f.wind.x + f.pull.x, f.wind.z + f.pull.z));
      maxStorm = Math.max(maxStorm, f.storm);
    }
    return { w, events, maxPush, maxStorm };
  };

  it('storms come and go, and start calm', () => {
    const { events, maxStorm, w } = run({ kind: 'ice', seed: 3, firstCalm: 10, windMax: 7, fogMax: 0.01, particles: { colour: '#fff', count: 50, size: 1, fall: 4 } }, 240);
    expect(events[0]).toBe('start');
    expect(events).toContain('end');
    expect(events.filter((e) => e === 'start').length).toBeGreaterThanOrEqual(2);
    expect(maxStorm).toBeGreaterThan(0.95);
    w.calm();
    expect(w.fx.storm).toBe(0);
    w.storm();
    w.update(5, 0, { x: 0, z: 0 });
    expect(w.fx.storm).toBeGreaterThan(0);
    w.dispose();
  });

  it('never pushes harder than the ship can fly', () => {
    const { maxPush } = run({ kind: 'solar', seed: 7, firstCalm: 1, windMax: 30, fuzzMax: 1, wells: [{ x: 5, z: 0, range: 100, strength: 30 }] }, 120);
    expect(maxPush).toBeGreaterThan(0);
    expect(maxPush).toBeLessThanOrEqual(MAX_PUSH + 1e-6);
  });

  it('gravity pulls towards the well, more when closer, and not at all outside it', () => {
    const pullAt = (x: number) => { const w = makeWeather({ kind: 'gravity', seed: 1, storms: false, wells: [{ x: 0, z: 0, range: 100, strength: 8 }] }); w.update(0.1, 0, { x, z: 0 }); return w.fx.pull.x; };
    expect(pullAt(30)).toBeLessThan(0);
    expect(Math.abs(pullAt(30))).toBeGreaterThan(Math.abs(pullAt(80)));
    expect(pullAt(150)).toBe(0);
    const { events } = run({ kind: 'gravity', seed: 1, storms: false }, 200);
    expect(events).toEqual([]);
  });
});
