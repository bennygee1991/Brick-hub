import { describe, expect, it } from 'vitest';
import { hideTreasures, treasure, TREASURES } from '../src/games/hollow/finds';
import { WISH_ICON } from '../src/games/hollow/hud';
import {
  glowPaths, goalNow, GOALS, loadHollow, lumenGlow, newHollow, openDeep, paintDig, saveHollow, sing, step, type HollowState,
} from '../src/games/hollow/sim';
import { newWishes, wish, wishDone, WISHES } from '../src/games/hollow/wishes';
import { DIGGABLE, FLOORS, floorOf, idx, W } from '../src/games/hollow/world';

const run = (s: HollowState, sec: number, each?: () => void) => { for (let t = 0; t < sec; t += 0.1) { step(s, 0.1); each?.(); } };
const again = (s: HollowState) => loadHollow(JSON.parse(JSON.stringify(saveHollow(s))));
const lamps = (s: HollowState, y: number, xs: number[]) => { for (const x of xs) s.buildings.push({ id: s.nextId++, kind: 'crystallamp', x, y, built: true, paid: true, progress: 1 }); };
/** Late enough that everything is open. */
function late(seed = 5) { const s = newHollow(seed); s.goal = GOALS.length; openDeep(s); return s; }

describe('buried treasures', () => {
  it('hides five on every floor, the same way each time, only in things that can be dug', () => {
    expect(TREASURES).toHaveLength(30);
    expect(new Set(TREASURES.map((t) => t.id)).size).toBe(30);
    for (const seed of [1, 7, 99, 2026]) {
      const s = newHollow(seed);
      expect(s.treasureAt.size).toBe(30);
      expect([...hideTreasures(seed, s.grid)]).toEqual([...s.treasureAt]);
      for (const [i, id] of s.treasureAt) { expect(DIGGABLE.has(s.grid[i])).toBe(true); expect(floorOf((i / W) | 0)).toBe(treasure(id).floor); }
      FLOORS.forEach((_, f) => expect([...s.treasureAt.values()].filter((id) => treasure(id).floor === f)).toHaveLength(5));
    }
  });

  it('gives a treasure to whoever digs there, once, and keeps it', () => {
    const s = newHollow(5);
    s.treasureAt = new Map([[idx(11, 3), 'key']]);
    s.stores.clear();
    s.grid[idx(11, 3)] = 'soil'; s.dirty = true;
    paintDig(s, 11, 3, true);
    let n = 0;
    run(s, 30, () => { n += s.events.filter((e) => e.type === 'treasure').length; s.events = []; });
    expect([n, s.found, s.treasureAt.size]).toEqual([1, ['key'], 0]);
    expect(again(s).found).toEqual(['key']);
    expect([...again(s).treasureAt.values()]).not.toContain('key');
  });

  it('hides them in an older hill, but never where it is already dug', () => {
    const s = newHollow(8);
    for (let y = 4; y < 19; y++) for (let x = 0; x < 20; x++) if (DIGGABLE.has(s.grid[idx(x, y)])) s.grid[idx(x, y)] = 'open';
    const save = JSON.parse(JSON.stringify(saveHollow(s)));
    for (const k of ['treasureAt', 'found', 'wishes', 'wishDay', 'stickers']) delete save[k];
    delete save.stats.paths; delete save.flags.sung;
    const back = loadHollow(save);
    expect(back.treasureAt.size).toBe(30);
    for (const i of back.treasureAt.keys()) expect(DIGGABLE.has(back.grid[i])).toBe(true);
    expect([back.found, back.wishes, back.stickers, back.stats.paths, back.flags.sung]).toEqual([[], [], [], 0, false]);
    // The places stay put from then on
    expect([...again(back).treasureAt].sort()).toEqual([...back.treasureAt].sort());
  });
});

describe('the Deep Glow', () => {
  it('counts three lamps side by side as a path', () => {
    const s = late();
    lamps(s, 38, [6, 7]); expect(glowPaths(s)).toBe(0);
    lamps(s, 38, [8]); expect(glowPaths(s)).toBe(1);
    lamps(s, 38, [9, 10, 11]); expect(glowPaths(s)).toBe(2);
    lamps(s, 36, [6, 8, 10]); expect(glowPaths(s)).toBe(2);
    s.goal = 26; expect(lumenGlow(s)).toBe(2);
  });

  it('wakes Lumen when everyone sings, once, and only when it is time', () => {
    const s = late();
    expect(sing(s)).toBe(false);
    s.goal = GOALS.findIndex((g) => g.id === 'sing');
    expect(sing(s)).toBe(true);
    expect(sing(s)).toBe(false);
    let done = 0;
    run(s, 30, () => { done += s.events.filter((e) => e.type === 'chapter').length; s.events = []; });
    expect(done).toBe(1);
    expect(goalNow(s)).toBeUndefined();
    const back = again(s);
    expect([back.flags.sung, lumenGlow(back)]).toEqual([true, 5]);
    run(back, 60, () => { expect(back.events.some((e) => e.type === 'chapter')).toBe(false); back.events = []; });
  });
});

describe('Pebbling wishes', () => {
  it('has at least 24, each with a picture and something kind to say', () => {
    expect(WISHES.length).toBeGreaterThanOrEqual(24);
    for (const w of WISHES) {
      expect(WISH_ICON[w.id], w.id).toContain('<svg');
      expect(w.say('Mossy')).toContain('Mossy');
      expect(w.coins).toBeGreaterThanOrEqual(2); expect(w.coins).toBeLessThanOrEqual(4);
    }
  });

  it('starts after the first chapter, and brings up to three each new day', () => {
    const s = newHollow(5);
    s.goal = 3; newWishes(s, '2026-01-01'); expect(s.wishes).toHaveLength(0);
    s.goal = 9; newWishes(s, '2026-01-02'); expect(s.wishes).toHaveLength(3);
    expect(new Set(s.wishes.map((w) => w.who)).size).toBe(3);
    expect(new Set(s.wishes.map((w) => w.id)).size).toBe(3);
    for (const w of s.wishes) expect(wish(w.id)!.open(s)).toBe(true);
    // Nothing more that day, even with a wish granted
    s.wishes.pop(); newWishes(s, '2026-01-02'); expect(s.wishes).toHaveLength(2);
    // The next day keeps the ones still waiting
    const old = s.wishes.map((w) => w.id); newWishes(s, '2026-01-03');
    expect(s.wishes.map((w) => w.id).slice(0, 2)).toEqual(old); expect(s.wishes).toHaveLength(3);
    expect(again(s).wishes).toEqual(s.wishes);
  });

  it('is the same for the same hill on the same day', () => {
    const of = (day: string) => { const s = late(12); newWishes(s, day); return JSON.stringify(s.wishes); };
    expect(of('2026-03-04')).toBe(of('2026-03-04'));
    expect(new Set(['2026-03-04', '2026-03-05', '2026-03-06', '2026-03-07'].map((d) => of(d).replace(/2026-03-0\d/g, ''))).size).toBeGreaterThan(1);
  });

  it('gives three every day after the last chapter', () => {
    const s = late(3);
    for (let d = 1; d <= 60; d++) { newWishes(s, `day ${d}`); expect(s.wishes).toHaveLength(3); s.wishes = []; }
  });

  it('can grant every one, once, with a sticker', () => {
    for (const w of WISHES) {
      const s = late(), p = s.pebblings[1];
      s.wishes = [{ who: p.id, id: w.id, made: 'x' }]; s.events = [];
      if (w.own) expect(wishDone(s, w.key, s.pebblings[0]), w.id).toBe(false);
      expect(wishDone(s, w.key, p), w.id).toBe(true);
      expect(wishDone(s, w.key, p), w.id).toBe(false);
      expect([s.stickers, s.wishes, s.events.length]).toEqual([[w.id], [], 1]);
    }
  });

  it('comes true from really playing: a job, a building and a find', () => {
    const s = newHollow(5);
    s.stores.clear();
    s.wishes = [{ who: s.pebblings[2].id, id: 'treasure', made: 'x' }, { who: s.pebblings[0].id, id: 'nap', made: 'x' }];
    s.treasureAt = new Map([[idx(11, 3), 'key']]);
    s.grid[idx(11, 3)] = 'soil'; s.dirty = true;
    paintDig(s, 11, 3, true);
    s.pebblings[0].sleep = 0.99;
    run(s, 400, () => { s.events = []; });
    expect(s.stickers.sort()).toEqual(['nap', 'treasure']);
    expect(s.wishes).toEqual([]);
  });
});
