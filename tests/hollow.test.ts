import { beforeEach, describe, expect, it } from 'vitest';
import { canStep, decodeGrid, distances, encodeGrid, H, idx, makeGrid, PLACES, W, walkMap } from '../src/games/hollow/world';
import {
  buildable, BUILDINGS, canStamp, DAY, feeling, GOALS, loadHollow, newHollow, paintDig, paintFarm, paintStore, paintTidy, placeBuilding, saveHollow, shooAt, soilInReach, stamp, step, TEMPLATES,
  type HollowState,
} from '../src/games/hollow/sim';
import { autoStep } from '../src/games/hollow/autoplay';
import { addPlayer } from '../src/core/profiles';
import type { Store } from '../src/core/save';
import { initState } from '../src/core/state';
import { town } from '../src/core/town';
import { BADGES, BOARDS, TROPHIES } from '../src/core/leaderboards';
import { UNLOCKS } from '../src/town/unlocks';
import { BUILDINGS as TOWN, SPOTS } from '../src/town/buildings';
import { GAMES } from '../src/core/game';

const mem = (): Store => { const d: Record<string, string> = {}; return { getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; } }; };
const run = (s: HollowState, sec: number, auto = false) => {
  for (let t = 0; t < sec; t += 0.1) {
    step(s, 0.1);
    s.events = [];
    if (auto && Math.round(t * 10) % 20 === 0) autoStep(s);
  }
};

describe('the hillside', () => {
  it('is the same hill from the same seed, with three floors and the lake', () => {
    expect(encodeGrid(makeGrid(5))).toBe(encodeGrid(makeGrid(5)));
    const g = makeGrid(5);
    expect(g).toHaveLength(W * H);
    expect(g[idx(PLACES.door[0], PLACES.door[1])]).toBe('open');
    expect(g[idx(PLACES.lake[0], PLACES.lakeRow)]).toBe('water');
    expect(g.filter((c) => c === 'crystal').length).toBeGreaterThan(5);
    expect(decodeGrid(encodeGrid(g))).toEqual(g);
    expect(decodeGrid('nonsense')).toBeNull();
  });

  it('lets Pebblings walk from the grass in through the front door', () => {
    const g = makeGrid(1);
    const w = walkMap(g);
    const d = distances(g, w, 12, 1);
    expect(d[idx(9, 3)]).toBeGreaterThan(0);
    expect(d[idx(4, 1)]).toBeGreaterThan(0); // the dock
    expect(w[idx(12, 0)]).toBe(0); // nobody floats in the sky
  });

  it('only climbs where a shaft reaches the ground, and needs a bridge to cross the lake', () => {
    const g = makeGrid(1);
    // A shaft from the first room down into the lake cavern
    for (let y = 4; y <= 14; y++) g[idx(8, y)] = 'open';
    let w = walkMap(g);
    let d = distances(g, w, 9, 3);
    expect(d[idx(8, 18)]).toBeGreaterThan(0);
    expect(d[idx(PLACES.glowVisit[0], PLACES.glowVisit[1])]).toBe(-1);
    for (let x = PLACES.lake[0]; x <= PLACES.lake[1]; x++) g[idx(x, PLACES.lakeRow)] = 'bridge';
    w = walkMap(g);
    d = distances(g, w, 9, 3);
    expect(d[idx(PLACES.glowVisit[0], PLACES.glowVisit[1])]).toBeGreaterThan(0);
    expect(canStep(g, w, 8, 5, 9, 6)).toBe(false); // no diagonal steps
  });
});

describe('painting jobs', () => {
  it('marks and rubs out digging, and the Pebblings dig it out and keep what they find', () => {
    const s = newHollow(3);
    expect(paintDig(s, 12, 3, true)).toBe(true);
    expect(paintDig(s, 12, 3, false)).toBe(true);
    expect(s.marks.size).toBe(0);
    expect(paintDig(s, 12, 0, true)).toBe(false); // sky
    for (let x = 12; x <= 14; x++) paintDig(s, x, 3, true);
    run(s, 40);
    expect(s.grid[idx(14, 3)]).toBe('open');
    expect(s.stats.dug).toBe(3);
    expect(s.inv.stone + s.inv.wood).toBeGreaterThan(8);
  });

  it("won't dig out the floor under furniture, a store or a farm", () => {
    const s = newHollow(3);
    expect(paintDig(s, 10, 4, true)).toBe(false); // under the starting store
    expect(placeBuilding(s, 'lamp', 8, 3)).not.toBeNull();
    expect(paintDig(s, 8, 4, true)).toBe(false);
    expect(paintDig(s, 7, 4, true)).toBe(true);
  });

  it('plants berries outside and mushrooms underground, and they grow into snacks', () => {
    const s = newHollow(3);
    expect(paintFarm(s, 14, 1, true)).toBe(true);
    expect(s.farms.get(idx(14, 1))?.kind).toBe('berries');
    expect(paintFarm(s, 8, 3, true)).toBe(true);
    expect(s.farms.get(idx(8, 3))?.kind).toBe('mushrooms');
    expect(paintFarm(s, 14, 5, true)).toBe(false); // solid earth
    run(s, 120);
    expect(s.stats.harvested).toBeGreaterThan(0);
  });

  it('stores only go on a dug floor, and the broom sweeps away plans', () => {
    const s = newHollow(3);
    expect(paintStore(s, 13, 3, true)).toBe(false);
    expect(paintStore(s, 8, 3, true)).toBe(true);
    const wood = s.inv.wood;
    placeBuilding(s, 'bed', 7, 3);
    expect(paintTidy(s, 7, 3)).toBe('site');
    expect(s.inv.wood).toBe(wood);
    expect(s.buildings).toHaveLength(0);
  });

  it('the broom only marks real mess, and old saves lose their stuck marks', () => {
    const s = newHollow(3);
    for (const [x, y] of [[8, 3], [9, 3], [14, 5], [14, 1]]) expect(paintTidy(s, x, y)).toBeNull();
    expect(s.tidy.size).toBe(0);
    s.items.push({ id: 900, kind: 'mess', x: 9, y: 3 }, { id: 901, kind: 'stone', x: 8, y: 3 });
    expect([paintTidy(s, 9, 3), paintTidy(s, 8, 3)]).toEqual(['tidy', null]);
    const save = JSON.parse(JSON.stringify(saveHollow(s)));
    save.tidy.push(idx(8, 3), idx(20, 6));
    expect([...loadHollow(save).tidy]).toEqual([idx(9, 3)]);
    run(s, 60);
    expect([s.tidy.size, s.items.filter((i) => i.kind === 'mess').length]).toEqual([0, 0]);
  });

  it('wood never runs out: acorns grow into trees that come back, and the river brings driftwood', () => {
    const s = newHollow(3);
    s.grid = s.grid.map((c) => (c === 'soil' ? 'rock' : c)); s.dirty = true;
    s.inv.food = 60; s.stores.add(idx(9, 3)); s.stores.add(idx(8, 3)); s.inv.wood = 0;
    expect(soilInReach(s)).toBe(false);
    expect(soilInReach(newHollow(3))).toBe(true);
    expect(paintFarm(s, 14, 1, true, 'tree') && paintFarm(s, 16, 1, true, 'tree')).toBe(true);
    expect(paintFarm(s, 7, 3, true, 'tree')).toBe(false); // trees like to be outside
    const stages = new Set<number>(), harvested = s.stats.harvested;
    for (let i = 0; i < DAY * 3 * 4; i++) { stages.add(s.farms.get(idx(14, 1))!.stage); run(s, 0.25); }
    expect([...stages]).toEqual([0, 1, 2]);
    // Three mornings of driftwood is 6, so the trees gave the rest
    expect(s.inv.wood + s.items.filter((i) => i.kind === 'wood').length).toBeGreaterThan(8);
    expect(s.stats.harvested).toBe(harvested);
    const back = loadHollow(JSON.parse(JSON.stringify(saveHollow(s))));
    expect(back.farms.get(idx(14, 1))?.kind).toBe('tree');
  });

  it('has 10 buildings to start with, 3 more further down, and 6 room templates that stamp a whole room at once', () => {
    const s = newHollow(3);
    expect(buildable(s)).toHaveLength(10);
    expect(BUILDINGS.map((b) => b.id).slice(10, 13)).toEqual(['shroomlamp', 'pool', 'pipe']);
    expect(TEMPLATES).toHaveLength(6);
    expect(canStamp(s, 'bedroom', 12, 4)).toBe(true);
    expect(canStamp(s, 'bedroom', 12, 1)).toBe(false); // not in the sky
    expect(stamp(s, 'bedroom', 12, 4)).toBe(true);
    expect(s.buildings.filter((b) => b.kind === 'bed')).toHaveLength(2);
    expect(s.marks.size).toBe(8);
    expect(placeBuilding(s, 'bridge', 12, 4)).toBeNull(); // bridges only go on the lake
    expect(placeBuilding(s, 'bridge', PLACES.lake[0], PLACES.lakeRow)).not.toBeNull();
  });
});

describe('Pebblings, visitors and Gobblegrubs', () => {
  it('get hungry and sleepy but never leave; spare beds bring friends by raft', () => {
    const s = newHollow(9);
    s.pebblings[0].hunger = 0.8;
    expect(feeling(s.pebblings[0])).toBe('hungry');
    s.inv.wood = 20;
    for (const x of [7, 8, 9]) expect(placeBuilding(s, 'bed', x, 3)).not.toBeNull();
    expect(placeBuilding(s, 'bed', 12, 3, true)).not.toBeNull(); // a plan: dig first, then build
    run(s, 200);
    expect(s.pebblings.length).toBeGreaterThanOrEqual(4);
    expect(s.stats.arrived).toBeGreaterThan(0);
    run(s, 600);
    expect(s.pebblings.length).toBeGreaterThanOrEqual(4); // nobody ever leaves
  });

  it('a tap shoos a Gobblegrub, and a door keeps them out', () => {
    const s = newHollow(9);
    s.goal = 8;
    s.grubT = 0;
    run(s, 1);
    expect(s.grubs).toHaveLength(1);
    const g = s.grubs[0];
    expect(shooAt(s, g.x, g.y)).toBe(true);
    expect(s.stats.shooed).toBe(1);
    // A door in the front hall: no way in for the next one
    const door = placeBuilding(s, 'door', 9, 3)!;
    door.built = true;
    s.grubT = 0;
    step(s, 0.1);
    expect(s.events.some((e) => e.type === 'grubBlocked')).toBe(true);
    run(s, 30);
    expect(s.grubs.filter((q) => q.state !== 'out')).toHaveLength(0);
  });
});

describe('Old Granite\'s goals', () => {
  it('teaches the game in 10 steps, then 5 more, then 5 for each deeper floor, and every one can be reached', () => {
    expect(GOALS).toHaveLength(30);
    for (const seed of [1, 99, 2026]) {
      const s = newHollow(seed);
      let t = 0;
      for (; t < 4000 && s.goal < GOALS.length; t += 0.1) { step(s, 0.1); s.events = []; if (Math.round(t * 10) % 20 === 0) autoStep(s); }
      expect(s.goal, `seed ${seed} (stuck on ${GOALS[s.goal]?.id})`).toBe(GOALS.length);
      expect(s.flags).toMatchObject({ caves: true, lake: true, crossed: true, festival: true, party: true, mushrooms: true, warm: true, toasty: true });
    }
  });

  it('cheers one goal at a time', () => {
    const s = newHollow(4);
    s.stats.dug = 6;
    s.inv.stone = 9; // goal 2 is also met already
    step(s, 0.1);
    expect(s.events.filter((e) => e.type === 'goal')).toHaveLength(1);
    s.events = [];
    step(s, 0.1);
    expect(s.events.filter((e) => e.type === 'goal')).toHaveLength(1);
  });

  it('saves and loads the whole Hollow, and mends a broken save', () => {
    const s = newHollow(12);
    run(s, 60, true);
    const saved = JSON.parse(JSON.stringify(saveHollow(s)));
    const back = loadHollow(saved);
    expect(encodeGrid(back.grid)).toBe(encodeGrid(s.grid));
    expect(back.pebblings.map((p) => p.name)).toEqual(s.pebblings.map((p) => p.name));
    expect(back.goal).toBe(s.goal);
    expect(back.inv).toEqual(s.inv);
    expect([...back.farms.keys()]).toEqual([...s.farms.keys()]);
    expect(loadHollow({ v: 1, seed: 3, grid: 'oops' }).grid).toHaveLength(W * H);
    expect(loadHollow(null).pebblings.map((p) => p.name)).toEqual(['Flint', 'Mossy', 'Nugget']);
  });
});

describe('Pebble Hollow in the village', () => {
  beforeEach(() => initState(mem()));

  it('the Burrow Door is open and every Hollow unlock has a place', () => {
    expect(TOWN.find((b) => b.id === 'burrow')?.built).toBe(true);
    expect(GAMES.some((g) => g.id === 'hollow')).toBe(true);
    for (const u of UNLOCKS.filter((u) => u.game === 'hollow')) expect(SPOTS[u.spot], u.id).toBeDefined();
  });

  it('crystals, the Deep Glow, the garden and the festival unlock from game events', () => {
    const p = addPlayer('Mia', 'fox');
    const got = () => town.checkUnlocks(p).map((u) => u.id).sort();
    town.report({ game: 'hollow', event: 'hollow_size', data: { size: 4 } }, p);
    expect(got()).toEqual([]);
    town.report({ game: 'hollow', event: 'crystal_caves_reached' }, p);
    expect(got()).toEqual(['hollow_crystals']);
    town.report({ game: 'hollow', event: 'glowworm_lake_reached' }, p);
    town.report({ game: 'hollow', event: 'hollow_size', data: { size: 5 } }, p);
    expect(got()).toEqual(['hollow_garden', 'hollow_glow']);
    town.report({ game: 'hollow', event: 'festival' }, p);
    expect(got()).toEqual(['hollow_festival']);
  });

  it('has Hollow size and goals boards, a trophy for each big day, and the Master Builder badge counts Pebblings', () => {
    expect(BOARDS.filter((b) => b.game === 'hollow').map((b) => b.board)).toEqual(['hollow-size', 'goals']);
    expect(TROPHIES.filter((t) => t.game === 'hollow')).toHaveLength(9);
    const p = addPlayer('Mia', 'fox');
    p.scores.push({ game: 'hollow', board: 'hollow-size', value: 7, lowerIsBetter: false, assist: true, date: new Date().toISOString() });
    expect(BADGES.find((b) => b.id === 'builder')!.score(p, new Date(Date.now() - 864e5))).toBe(7);
  });
});
