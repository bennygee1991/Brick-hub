import { describe, expect, it } from 'vitest';
import { Flicker, hiddenWalls, pickScale, pickWall, type FlickerEvent, type FlickerView } from '../src/games/dragon/flicker';

const hero = { x: 10, y: 10, facing: 1 };
const view = (o: Partial<FlickerView> = {}): FlickerView => ({ hero, scales: [], hidden: [], keeper: null, ...o });
const run = (f: Flicker, sec: number, v: FlickerView) => {
  const out: FlickerEvent[] = [];
  for (let i = 0; i < sec * 60; i++) out.push(...f.step(1 / 60, v));
  return out;
};
const scales = [{ x: 18, y: 6, i: 1 }, { x: 13, y: 8, i: 0 }, { x: 40, y: 8, i: 2 }];

describe('Flicker the firefly', () => {
  it('picks the nearest scale still to find, and nothing out of reach', () => {
    expect(pickScale(hero, scales)?.i).toBe(0);
    expect(pickScale(hero, scales.filter((s) => s.i === 2))).toBeNull();
    expect(pickScale(hero, [])).toBeNull();
  });

  it('shows the way after 15 seconds with nothing found, circles it, and comes back', () => {
    const f = new Flicker(hero);
    expect(run(f, 14.5, view({ scales }))).toEqual([]);
    expect(run(f, 1, view({ scales }))).toEqual([{ t: 'say', text: 'This way! This way!' }]);
    run(f, 1, view({ scales }));
    expect(Math.hypot(f.x - 13, f.y - 8)).toBeLessThan(1.2);
    run(f, 4, view({ scales }));
    expect(f.job).toBeNull();
    expect(Math.hypot(f.x - hero.x, f.y - hero.y)).toBeLessThan(2.5);
  });

  it('waits at least 20 seconds between hints', () => {
    const f = new Flicker(hero), at: number[] = [];
    for (let i = 0; i < 90 * 60; i++) if (f.step(1 / 60, view({ scales })).some((e) => e.t === 'say')) at.push(i / 60);
    expect(at.length).toBeGreaterThan(2);
    for (let i = 1; i < at.length; i++) expect(at[i] - at[i - 1]).toBeGreaterThanOrEqual(19.9);
  });

  it('finding something starts the wait again', () => {
    const f = new Flicker(hero);
    run(f, 14, view({ scales })); f.found();
    expect(run(f, 14, view({ scales }))).toEqual([]);
  });

  it('says nothing when every scale is found', () => {
    expect(run(new Flicker(hero), 60, view())).toEqual([]);
  });

  it('knocks twice, once for each pretend wall with something behind it', () => {
    const wall = [{ x: 13, y: 10 }, { x: 14, y: 10 }], f = new Flicker(hero);
    expect(pickWall(hero, [{ id: 'far', wall: [{ x: 20, y: 10 }] }])).toBeNull();
    expect(run(f, 10, view({ hidden: [{ id: 'a', wall }] }))).toEqual([{ t: 'knock' }, { t: 'knock' }]);
  });

  it('says when a Keeper can be jumped on, the first time only', () => {
    const f = new Flicker(hero), keeper = { x: 14, y: 9 };
    expect(run(f, 2, view({ keeper }))).toEqual([{ t: 'say', text: 'Now! Jump on them!' }]);
    run(f, 3, view());
    expect(run(f, 2, view({ keeper }))).toEqual([]);
  });

  it('joins the tiles of a pretend wall, and leaves out walls with nothing to find', () => {
    const w = hiddenWalls([{ x: 1, y: 1 }, { x: 2, y: 1 }, { x: 2, y: 2 }, { x: 9, y: 9 }], [{ id: 'shard0', x: 2, y: 2 }, { id: 'scale0', x: 5, y: 5 }]);
    expect(w.map((h) => [h.id, h.wall.length])).toEqual([['shard0', 3]]);
  });
});
