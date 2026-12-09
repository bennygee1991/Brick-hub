import { describe, expect, it } from 'vitest';
import { buildTrack, nextStep, pointOn, type Placement } from '../src/games/clickety-junction/core/track';
import { MEADOWMERE, PROFILES, TRAINS, type Region } from '../src/games/clickety-junction/data/schema';
import { Sim, replay, type TrainSetup } from '../src/games/clickety-junction/core/sim';
import { BotDriver } from '../src/games/clickety-junction/bot/driver';
import { checkRegion } from '../src/games/clickety-junction/validate/layout';
import { Layout } from '../src/games/clickety-junction/validate/turtle';
import { vehicles } from '../src/games/clickety-junction/core/train';

const TWO: TrainSetup[] = [
  { spec: 'tank', cars: ['coach', 'coach'], at: { stop: 'junction', platform: 1, dir: 1 } },
  { spec: 'shunter', cars: ['open', 'open', 'guard'], at: { stop: 'village', platform: 1, dir: 1 } },
];

function run(seed: number, seconds: number, opts: { check?: boolean; trains?: TrainSetup[] } = {}) {
  const setup = { seed, trains: opts.trains ?? TWO };
  const sim = new Sim(MEADOWMERE, setup);
  const bots = sim.trains.map((tr, i) => new BotDriver(sim, tr.id, PROFILES.junior, seed * 31 + i));
  const ticks = seconds * sim.physics.tickHz;
  let worst: string | null = null;
  while (sim.tick < ticks) {
    for (const b of bots) b.update();
    sim.step();
    if (opts.check !== false && !worst) worst = sim.checkSafety();
  }
  return { sim, bots, setup, worst };
}

describe('Clickety Junction: track pieces', () => {
  it('a square of curves and straights joins up with no problems', () => {
    const L = new Layout();
    const pen = { x: 0, y: 0, turn: 0, z: 0 };
    for (let i = 0; i < 4; i++) { L.straights(pen, 2); L.put(pen, 'curve_l'); }
    expect(pen).toMatchObject({ x: 0, y: 0, turn: 0 });
    const t = buildTrack(L.pieces);
    expect(t.problems).toEqual([]);
    expect(t.edges).toHaveLength(12);
    // A quarter circle of radius 1 is about pi/2 long.
    const curve = t.edges.find((e) => L.pieces[e.piece].piece === 'curve_l')!;
    expect(curve.len).toBeCloseTo(Math.PI / 2, 2);
    // Going round, you come back where you started.
    let s = { edge: 0, dir: 1 as const } as { edge: number; dir: 1 | -1 };
    for (let i = 0; i < 12; i++) s = nextStep(t, s)!;
    expect(s).toEqual({ edge: 0, dir: 1 });
  });

  it('spots pieces that do not join', () => {
    const bad: Placement[] = [
      { piece: 'straight', at: [0, 0], turn: 0 },
      { piece: 'straight', at: [1, 0], turn: 90 },
    ];
    const t = buildTrack(bad);
    expect(t.problems.some((p) => p.includes('without a buffer'))).toBe(true);
    expect(t.problems.some((p) => p.includes('angle'))).toBe(true);
  });

  it('points have a toe and two legs, and route either way', () => {
    const t = buildTrack(MEADOWMERE.layout.pieces, MEADOWMERE.layout.signals);
    const pts = t.nodes.filter((n) => n.points);
    expect(pts).toHaveLength(8);
    const n = pts[0];
    const into = { edge: n.points!.toe.edge, dir: (n.points!.toe.end === 1 ? 1 : -1) as 1 | -1 };
    n.points!.set = 0;
    const a = nextStep(t, into)!;
    n.points!.set = 1;
    const b = nextStep(t, into)!;
    expect(a.edge).not.toBe(b.edge);
  });

  it('positions along an edge are smooth', () => {
    const t = buildTrack(MEADOWMERE.layout.pieces);
    for (const e of t.edges) {
      const a = pointOn(t, e.id, 0), b = pointOn(t, e.id, e.len);
      expect(Math.hypot(a.x - e.p[0].x, a.y - e.p[0].y)).toBeLessThan(1e-6);
      expect(Math.hypot(b.x - e.p[3].x, b.y - e.p[3].y)).toBeLessThan(1e-3);
    }
  });
});

describe('Clickety Junction: data and validators', () => {
  it('Meadowmere Valley passes every check', () => {
    expect(checkRegion(MEADOWMERE)).toEqual([]);
  });

  it('has the seven stops from the brief, and a passing loop at the Junction', () => {
    expect(MEADOWMERE.stops.stops.map((s) => s.name)).toEqual([
      'Clickety Junction', 'Appleby Farm', 'Hollyhock Village', 'Millpond Mill', 'Pebbleford Quarry', 'Bluebell Halt', 'Brick Town',
    ]);
    expect(MEADOWMERE.stops.stops[0].platforms).toHaveLength(3);
    // Colours always come with shapes.
    expect(new Set(MEADOWMERE.stops.stops.map((s) => s.shape)).size).toBe(7);
  });

  it('the validator catches a stop that cannot be reached and a missing piece', () => {
    const broken: Region = structuredClone(MEADOWMERE);
    broken.stops.stops[1].platforms[0].piece = 999;
    expect(checkRegion(broken).some((p) => p.includes('no piece 999'))).toBe(true);
    const island: Region = structuredClone(MEADOWMERE);
    island.layout.pieces.push({ piece: 'buffer', at: [40, 40], turn: 180 }, { piece: 'straight', at: [40, 40], turn: 0 }, { piece: 'buffer', at: [41, 40], turn: 0 });
    island.stops.stops.push({ id: 'island', name: 'Island', shape: 'circle', colour: '#000000', pic: 'x', platforms: [{ number: 1, piece: island.layout.pieces.length - 2 }] });
    expect(checkRegion(island).some((p) => p.includes("Island platform 1 can't be reached"))).toBe(true);
  });

  it('signals on points are refused', () => {
    const r: Region = structuredClone(MEADOWMERE);
    r.layout.signals.push([0, 0]);
    expect(checkRegion(r).some((p) => p.includes('signals go on plain track'))).toBe(true);
  });

  it('trains are original and have no faces in their data, with prices going up', () => {
    expect(TRAINS[0]).toMatchObject({ name: 'Little Tank Engine', price: 0, colour: '#3E9B4F' });
    expect(TRAINS.find((t) => t.id === 'shunter')!.pull).toBe(TRAINS[0].pull + 1);
    expect(TRAINS.map((t) => t.price).slice(0, 5)).toEqual([0, 40, 120, 300, 500]);
  });
});

describe('Clickety Junction: trains and signals', () => {
  it('a train lays out behind its front and its cars follow the track', () => {
    const sim = new Sim(MEADOWMERE, { seed: 1, trains: TWO });
    const tr = sim.trains[0];
    const vs = vehicles(sim.t, tr, sim.physics.carGap);
    expect(vs.map((v) => v.kind)).toEqual(['engine', 'car', 'car']);
    // Each car is behind the one in front (heading east at the Junction).
    expect(vs[0].x).toBeGreaterThan(vs[1].x);
    expect(vs[1].x).toBeGreaterThan(vs[2].x);
  });

  it('a driven train stops itself at a red signal, then goes when it turns green', () => {
    const sim = new Sim(MEADOWMERE, { seed: 2, trains: [
      { spec: 'tank', cars: ['coach'], at: { stop: 'junction', platform: 1, dir: 1 } },
      { spec: 'tank', cars: ['coach'], at: { stop: 'farm', platform: 1, dir: 1 } },
    ] });
    const [a] = sim.trains;
    // Train 0 is driven by hand but nobody gives it the signal (no route, no autoSignal).
    sim.input({ train: 0, kind: 'notch', value: 3 });
    for (let i = 0; i < 20 * 30; i++) { sim.step(); expect(sim.checkSafety()).toBeNull(); }
    expect(a.v).toBe(0);
    expect(sim.events.some((e) => e.kind === 'red_signal')).toBe(true);
    // Now it asks for blocks itself, as a child driver would.
    a.autoSignal = true;
    const before = a.odometer;
    for (let i = 0; i < 20 * 10; i++) sim.step();
    expect(a.odometer).toBeGreaterThan(before + 2);
  });

  it('a hand-driven train never runs into the train ahead', () => {
    const sim = new Sim(MEADOWMERE, { seed: 3, trains: [
      { spec: 'mainline', cars: ['coach', 'coach'], at: { stop: 'junction', platform: 1, dir: 1 }, autoSignal: true },
      { spec: 'tank', cars: ['coach'], at: { stop: 'farm', platform: 1, dir: 1 } },
    ] });
    sim.input({ train: 0, kind: 'notch', value: 5 });
    for (let i = 0; i < 20 * 120; i++) { sim.step(); expect(sim.checkSafety()).toBeNull(); }
    // It is waiting behind the farm train, in the block before it.
    expect(sim.trains[0].v).toBe(0);
    const farmBlock = sim.t.edges[sim.trains[1].trail[0].edge].block;
    expect(sim.trains[0].held).not.toContain(farmBlock);
  });

  it('points under a held block are locked', () => {
    const sim = new Sim(MEADOWMERE, { seed: 4, trains: TWO });
    const west = sim.t.nodes.find((n) => n.points && n.x === 0 && n.y === 0)!;
    // Train 0 at platform 1 has its tail over the west points.
    const held = sim.blocks.holder[sim.t.edges[west.points!.toe.edge].block];
    sim.input({ train: 1, kind: 'points', node: west.id, set: 1 });
    sim.step();
    const ev = sim.events.find((e) => e.kind === 'points')!;
    expect(ev).toMatchObject({ ok: held === -1 });
  });

  it('a speeding train gets a warning but nothing bad happens', () => {
    const sim = new Sim(MEADOWMERE, { seed: 5, trains: [{ spec: 'mainline', cars: [], at: { stop: 'junction', platform: 1, dir: 1 }, autoSignal: true }] });
    sim.input({ train: 0, kind: 'notch', value: 5 });
    for (let i = 0; i < 20 * 60; i++) sim.step();
    expect(sim.events.some((e) => e.kind === 'overspeed')).toBe(true);
    expect(sim.checkSafety()).toBeNull();
  });

  it('reversing swaps the front and back', () => {
    const sim = new Sim(MEADOWMERE, { seed: 6, trains: TWO });
    const tr = sim.trains[0];
    const before = vehicles(sim.t, tr, sim.physics.carGap);
    sim.input({ train: 0, kind: 'reverse' });
    sim.step();
    const after = vehicles(sim.t, tr, sim.physics.carGap);
    expect(tr.engineFront).toBe(false);
    expect(after[after.length - 1].kind).toBe('engine');
    expect(after[after.length - 1].x).toBeCloseTo(before[0].x, 5);
  });
});

describe('Clickety Junction: bots, soak and replay', () => {
  it('a bot can reach every platform from the Junction', () => {
    const sim = new Sim(MEADOWMERE, { seed: 7, trains: [{ spec: 'tank', cars: ['coach', 'coach'], at: { stop: 'junction', platform: 1, dir: 1 } }] });
    for (const p of sim.world.platforms) {
      const bot = new BotDriver(sim, 0, PROFILES.junior, 7, { dwell: [0.1, 0.2], platforms: [p] });
      let ticks = 0;
      while (bot.stats.trips === 0 && ticks++ < 20 * 600) { bot.update(); sim.step(); }
      expect(bot.stats.trips, `${p.stop} ${p.number}`).toBe(1);
      expect(bot.stats.zoneStops, `${p.stop} ${p.number} in the zone`).toBe(1);
    }
  });

  it('two bot trains run round the valley for 10 simulated hours, never in one block', () => {
    const { bots, worst, sim } = run(42, 10 * 3600);
    expect(worst).toBeNull();
    for (const b of bots) {
      expect(b.stats.trips).toBeGreaterThan(300);
      expect(b.stats.zoneStops).toBe(b.stats.trips);
    }
    // The bots drive carefully: no red signals run into, no speeding.
    expect(sim.events.filter((e) => e.kind === 'red_signal' || e.kind === 'overspeed')).toEqual([]);
  }, 120_000);

  it('a seeded run replays exactly, from the seed or from its log', () => {
    const a = run(9, 1800, { check: false });
    const b = run(9, 1800, { check: false });
    expect(b.sim.hash()).toBe(a.sim.hash());
    const c = run(10, 1800, { check: false });
    expect(c.sim.hash()).not.toBe(a.sim.hash());
    const again = replay(MEADOWMERE, a.setup, a.sim.log, a.sim.tick);
    expect(again[again.length - 1]).toBe(a.sim.hash());
  });
});

describe('Clickety Junction: the diorama data', () => {
  it('scenery stays off the line', async () => {
    const { checkScenery } = await import('../src/games/clickety-junction/validate/layout');
    expect(checkScenery(MEADOWMERE)).toEqual([]);
    const bad: Region = structuredClone(MEADOWMERE);
    bad.scenery!.props.push({ kind: 'barn', at: [4, 0], turn: 0 });
    expect(checkScenery(bad).some((p) => p.includes('barn'))).toBe(true);
  });

  it('every stop has scenery near it, and the valley has its river and ponds', () => {
    const sc = MEADOWMERE.scenery!;
    expect(sc.river).toBeDefined();
    expect(sc.ponds.length).toBeGreaterThan(0);
    const kinds = new Set(sc.props.map((p) => p.kind));
    for (const k of ['station', 'signal_box', 'footbridge', 'turntable', 'barn', 'cottage', 'windmill', 'rocks', 'brick_station']) expect(kinds.has(k as never), k).toBe(true);
  });

  it('nothing festive: no holiday props in the scenery kinds', () => {
    const kinds = MEADOWMERE.scenery!.props.map((p) => p.kind).join(' ');
    expect(kinds).not.toMatch(/tree_decorated|present|gift|cake|balloon|festive/);
  });
});
