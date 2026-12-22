import { describe, expect, it } from 'vitest';
import {
  boing, buildable, building, canPlace, cosyRooms, GIANT_TIME, GOALS, loadHollow, meetToasty, newHollow, openDeep, paintDig, paintFarm, placeBuilding, saveHollow, step, warmPipes, type HollowState,
} from '../src/games/hollow/sim';
import { DIGGABLE, distances, encodeGrid, FLOORS, H, idx, makeGrid, OLD_H, pathFrom, PLACES, canStep, W, walkMap } from '../src/games/hollow/world';

const run = (s: HollowState, sec: number, each?: () => void) => { for (let t = 0; t < sec; t += 0.1) { step(s, 0.1); each?.(); s.events = []; } };
const sum = (t: string) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
/** A Hollow with all its chapters begun, and a shaft from the first room to the bottom. */
function deep(seed = 5): HollowState {
  const s = newHollow(seed);
  s.goal = GOALS.length; openDeep(s);
  for (let x = 6; x < 10; x++) s.grid[idx(x, 3)] = 'open';
  for (let y = 4; y < H - 1; y++) if (s.grid[idx(6, y)] !== 'water') s.grid[idx(6, y)] = 'open';
  s.dirty = true;
  return s;
}

describe('the deeper hill', () => {
  it('keeps the top 21 rows of every hill just as they were', () => {
    // Worked out with the hill of three floors, before this change
    expect([5, 99, 2026].map((seed) => sum(encodeGrid(makeGrid(seed).slice(0, W * OLD_H))))).toEqual([3433638896,977114572,796705586]);
    expect(FLOORS.map((f) => f.bottom - f.top + 1)).toEqual([8, 6, 7, 6, 6, 6]);
  });

  it('opens a save from before with every cell, and adds the new floors underneath', () => {
    const s = newHollow(31);
    s.grid[idx(15, 8)] = 'open'; s.grid[idx(15, 20)] = 'open';
    const save = JSON.parse(JSON.stringify(saveHollow(s)));
    save.v = 1; save.grid = save.grid.slice(0, W * OLD_H); save.goal = 15;
    delete save.flags.mushrooms; delete save.stats.boings;
    const back = loadHollow(save);
    expect([back.seed, back.goal, back.stats.boings, back.flags.mushrooms]).toEqual([31, 15, 0, false]);
    expect(encodeGrid(back.grid).slice(0, W * OLD_H)).toBe(save.grid);
    // The Glow Party was over, so the Mushroom Forest is ready to dig
    expect(back.grid[idx(3, FLOORS[3].top)]).toBe('soil');
    expect(encodeGrid(back.grid).slice(W * (OLD_H + 1))).toBe(encodeGrid(makeGrid(31)).slice(W * (OLD_H + 1)));
    const twice = saveHollow(back);
    expect(twice.v).toBe(2);
    expect(encodeGrid(loadHollow(JSON.parse(JSON.stringify(twice))).grid)).toBe(encodeGrid(back.grid));
  });

  it('keeps each deep floor shut until its chapter', () => {
    const s = newHollow(8);
    for (const f of [3, 4, 5]) for (let x = 0; x < W; x++) {
      expect(s.grid[idx(x, FLOORS[f].top)]).toBe('bedrock');
      expect(paintDig(s, x, FLOORS[f].top, true)).toBe(false);
    }
    expect(DIGGABLE.has('bedrock')).toBe(false);
    s.goal = 15; openDeep(s);
    expect(paintDig(s, 14, FLOORS[3].top, true)).toBe(true);
    expect(paintDig(s, 14, FLOORS[4].top, true)).toBe(false);
  });

  it('can be walked from top to bottom, one real step at a time', () => {
    const s = deep();
    const walk = walkMap(s.grid), d = distances(s.grid, walk, 9, 3), path = pathFrom(s.grid, walk, d, 6, H - 2)!;
    expect(path.length).toBeGreaterThan(H - 5);
    for (let i = 1; i < path.length; i++) expect(canStep(s.grid, walk, ...path[i - 1], ...path[i])).toBe(true);
  });

  it('never plans a walk through thin air in a tall room', () => {
    const s = newHollow(3);
    for (let y = 3; y <= 5; y++) for (let x = 10; x <= 16; x++) s.grid[idx(x, y)] = 'open';
    const walk = walkMap(s.grid), d = distances(s.grid, walk, 12, 5);
    for (let y = 3; y <= 5; y++) for (let x = 9; x <= 16; x++) {
      const path = pathFrom(s.grid, walk, d, x, y);
      if (path) for (let i = 1; i < path.length; i++) expect(canStep(s.grid, walk, ...path[i - 1], ...path[i])).toBe(true);
    }
  });
});

describe('the Mushroom Forest', () => {
  it('grows giant mushrooms into bouncy caps, and nowhere else', () => {
    const s = deep();
    s.flags.mushrooms = true;
    const y = PLACES.glade[3];
    expect(paintFarm(s, 8, 3, true, 'giant')).toBe(false);
    expect(paintFarm(s, 12, 1, true, 'giant')).toBe(false);
    expect(paintFarm(s, 7, y, true, 'giant')).toBe(true);
    s.farms.get(idx(7, y))!.stage = 1;
    run(s, GIANT_TIME * 0.9);
    expect(s.farms.get(idx(7, y))?.stage).toBe(1);
    run(s, 90);
    const cap = s.buildings.find((b) => b.kind === 'cap');
    expect(cap).toMatchObject({ x: 7, y, built: true });
    expect(s.farms.has(idx(7, y))).toBe(false);
  });

  it('a tap on a cap counts, and anyone close by bounces', () => {
    const s = deep(), y = PLACES.glade[3], p = s.pebblings[0];
    s.buildings.push({ id: s.nextId++, kind: 'cap', x: 7, y, built: true, paid: true, progress: 1 });
    expect(boing(s, 8, y)).toBe(false);
    p.x = 8; p.y = y; p.task = null; p.path = []; p.fun = 0.4;
    expect(boing(s, 7, y)).toBe(true);
    expect([s.stats.boings, p.task!.kind]).toEqual([1, 'bounce']);
    run(s, 3);
    expect(p.fun).toBeLessThan(0.1);
  });
});

describe('the Warm Rocks', () => {
  const [a, b, , y] = PLACES.pocket;
  it('has a pool two squares wide, only by the Warm Rocks', () => {
    const s = deep();
    s.flags.warm = true;
    expect(buildable(s).some((k) => k.id === 'pool')).toBe(true);
    expect(canPlace(s, 'pool', 9, 3)).toBe(false);
    expect(canPlace(s, 'pool', b, y)).toBe(false); // half of it would be in the rock
    expect(canPlace(s, 'bed', ...PLACES.toasty)).toBe(false); // somebody is asleep there
    expect(placeBuilding(s, 'pool', a, y)).not.toBeNull();
    expect(canPlace(s, 'bed', a + 1, y)).toBe(false);
    expect(building('pool').cost).toEqual({ stone: 4 });
  });

  it('pipes joined on to the pool keep winter out; loose ones do nothing', () => {
    const s = deep();
    const put = (kind: 'pool' | 'pipe', x: number, yy: number) => s.buildings.push({ id: s.nextId++, kind, x, y: yy, built: true, paid: true, progress: 1 });
    s.time = 150 * 9 + 5; // winter
    put('pipe', a + 3, y); put('pipe', a + 4, y);
    expect(warmPipes(s)).toHaveLength(0);
    const p = s.pebblings[0], sit = () => { p.x = a + 2; p.y = y; p.task = { kind: 'play', tx: p.x, ty: p.y, work: 999, target: -1 }; p.path = []; };
    p.cold = 0; sit(); run(s, 10, sit);
    expect(p.cold).toBeGreaterThan(0.1);
    put('pool', a, y); put('pipe', a + 2, y);
    expect(warmPipes(s)).toHaveLength(3);
    p.cold = 0.5; run(s, 10, sit);
    expect(p.cold).toBe(0);
  });

  it('everyone can have a bath, once each is enough, and it is remembered', () => {
    const s = deep();
    s.goal = 24; s.flags.warm = true;
    for (let x = 7; x < a; x++) s.grid[idx(x, y)] = 'open';
    s.dirty = true;
    s.buildings.push({ id: s.nextId++, kind: 'pool', x: a, y, built: true, paid: true, progress: 1 });
    run(s, 90);
    expect(s.pebblings.every((p) => p.bathed)).toBe(true);
    expect(loadHollow(JSON.parse(JSON.stringify(saveHollow(s)))).pebblings.filter((p) => p.bathed).length).toBeGreaterThanOrEqual(3);
  });

  it('Toasty says hello once', () => {
    const s = deep();
    meetToasty(s);
    expect(s.flags.toasty).toBe(false); // not until the Warm Rocks are found
    s.flags.warm = true;
    meetToasty(s); meetToasty(s);
    expect(s.events.filter((e) => e.type === 'toasty')).toHaveLength(1);
  });

  it('three different things close together make a cosy room', () => {
    const s = newHollow(3);
    s.buildings = [];
    const put = (kind: 'bed' | 'lamp' | 'rug', x: number) => s.buildings.push({ id: s.nextId++, kind, x, y: 3, built: true, paid: true, progress: 1 });
    for (let x = 4; x < 16; x++) s.grid[idx(x, 3)] = 'open';
    put('bed', 5); put('bed', 6); put('lamp', 7);
    expect(cosyRooms(s).map((r) => r.kinds.size)).toEqual([2]);
    put('rug', 8);
    expect(cosyRooms(s).map((r) => r.kinds.size)).toEqual([3]);
  });
});
