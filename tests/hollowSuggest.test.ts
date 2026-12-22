import { describe, expect, it } from 'vitest';
import { autoStep } from '../src/games/hollow/autoplay';
import {
  chapterDone, chapterOf, CHAPTERS, chapterStarsNow, gather, goalNow, GOALS, loadHollow, newHollow, PARTY_AT, saveHollow, step, storeRoom, type HollowState, type Mode,
} from '../src/games/hollow/sim';
import { sensible, suggest, useSuggestion } from '../src/games/hollow/suggest';
import { idx, inside } from '../src/games/hollow/world';

const run = (s: HollowState, sec: number) => { for (let t = 0; t < sec; t += 0.1) { step(s, 0.1); s.events = []; } };
/** Follows the chalk all the way, checking each new suggestion as it comes. */
function follow(seed: number, mode: Mode, limit = 2600) {
  const s = newHollow(seed, mode), seen = new Set<string>();
  let t = 0;
  for (let k = 0; t < limit && s.goal < GOALS.length; t += 0.1, k++) {
    step(s, 0.1); s.events = [];
    if (k % 20) continue;
    const g = suggest(s);
    if (g) { expect(sensible(s, g), `${mode} ${seed} ${goalNow(s)?.id}: ${JSON.stringify(g)}`).toBe(true); seen.add(goalNow(s)!.id); }
    autoStep(s);
  }
  return { s, t, seen };
}

describe('the chalk marks', () => {
  it('start with six cells beside the first room', () => {
    const s = newHollow(3, 'little');
    expect(suggest(s)).toEqual({ tool: 'dig', cells: [12, 13, 14, 15, 16, 17].map((x) => [x, 3]) });
    // Only looks: nothing is painted until it's used
    expect(s.marks.size).toBe(0);
    useSuggestion(s, suggest(s)!);
    expect(s.marks.size).toBe(6);
    expect(suggest(s)).toBeNull();
  });

  for (const mode of ['little', 'keeper'] as const) it(`lead to the end of every goal (${mode})`, () => {
    for (const seed of [1, 99, 2026]) {
      const { s, seen } = follow(seed, mode);
      expect(s.goal, `seed ${seed} stuck on ${goalNow(s)?.id}`).toBe(GOALS.length);
      // Every goal is shown the way, except the ones that are only for watching
      for (const g of GOALS) if (!(g.id === 'store' && mode === 'little') && !['friend', 'six', 'eight', 'baths', 'happyhill', 'sing'].includes(g.id)) expect(seen.has(g.id), `${mode} ${seed} ${g.id}`).toBe(true);
      expect(s.pebblings.every((p) => s.walk[idx(Math.round(p.x), Math.round(p.y))])).toBe(true);
    }
  }, 60000);
});

describe('Little Keeper', () => {
  it('comes from the difficulty each time, with the same Hollow', () => {
    const s = newHollow(12, 'little');
    run(s, 20);
    const save = JSON.parse(JSON.stringify(saveHollow(s)));
    expect(save.mode).toBe('little');
    const back = loadHollow(save, 'keeper');
    expect([back.mode, back.goal, back.inv.wood]).toEqual(['keeper', s.goal, s.inv.wood]);
    expect(loadHollow(save).mode).toBe('little');
    delete save.mode; // a save from before there were two styles
    expect([loadHollow(save).mode, loadHollow(save, 'little').mode]).toEqual(['keeper', 'little']);
    expect(loadHollow(null, 'little').mode).toBe('little');
  });

  it('never fills the store, gets cold, or has mud to sweep', () => {
    const s = newHollow(12, 'little');
    s.inv.stone = 500;
    expect(storeRoom(s)).toBeGreaterThan(100);
    s.time = 150 * 9 + 5; // winter
    s.items.push({ id: 900, kind: 'mess', x: 9, y: 3 });
    run(s, 29);
    expect(s.items.some((i) => i.id === 900)).toBe(true);
    run(s, 3);
    expect(s.items.some((i) => i.id === 900)).toBe(false);
    expect(s.pebblings.every((p) => p.cold === 0)).toBe(true);
  });

  it('Gobblegrubs only wave, and gems turn into ideas', () => {
    const s = newHollow(12, 'little');
    s.goal = 9; s.time = 150 * 4 + 1; s.day = 4; s.grubT = 0; s.inv.gem = 2;
    for (const p of s.pebblings) p.hunger = 0;
    const food = s.inv.food;
    let came = false;
    for (let t = 0; t < 45; t += 0.1) { step(s, 0.1); came ||= s.grubs.length > 0; expect(s.grubs.every((g) => g.munched === 0)).toBe(true); s.events = []; }
    expect(came).toBe(true);
    expect(s.grubs).toHaveLength(0);
    expect(s.inv.food).toBe(food);
    expect([s.inv.gem, s.ideas]).toEqual([0, ['shovels']]);
  });
});

describe('looking after everyone', () => {
  it('nobody is stuck in a shaft dug over the lake', () => {
    const s = newHollow(5);
    for (let y = 4; y <= 14; y++) s.grid[idx(14, y)] = 'open';
    s.grid[idx(12, 3)] = s.grid[idx(13, 3)] = s.grid[idx(14, 3)] = 'open';
    s.dirty = true;
    s.pebblings[0].x = 14; s.pebblings[0].y = 9;
    step(s, 0.1);
    expect(s.walk[idx(14, 9)]).toBe(1);
    // Somewhere nobody can stand: helped home
    s.pebblings[1].x = 20; s.pebblings[1].y = 6;
    s.assignT = 0;
    step(s, 0.1);
    const p = s.pebblings[1];
    expect(inside(p.x, p.y) && s.walk[idx(Math.round(p.x), Math.round(p.y))]).toBe(1);
  });
});

describe('chapters', () => {
  it('cover every goal in order', () => {
    expect(CHAPTERS.flatMap((c) => Array.from({ length: c.last - c.first + 1 }, (_, i) => c.first + i))).toEqual(GOALS.map((_, i) => i));
    expect([0, 6, 7, 9, 10, 14, 15, 19, 20, 24, 25, 29].map(chapterOf)).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
  });
  it('finishing is always a star, with more for happy friends', () => {
    const s = newHollow(4);
    expect(chapterStarsNow(s, 0)).toBe(2); // three happy Pebblings, one short of four
    s.pebblings[0].hunger = 0.9;
    expect(chapterStarsNow(s, 0)).toBe(1);
  });
  it('an older save at goal 12 opens with two chapters done, a star each and their party things', () => {
    const save = JSON.parse(JSON.stringify(saveHollow(newHollow(4))));
    delete save.chapterStars;
    save.goal = 11; save.flags = { caves: true, lake: true, festival: true, party: false };
    const s = loadHollow(save);
    expect(s.goal).toBe(11);
    expect(s.chapterStars).toEqual([1, 1, 0, 0, 0, 0]);
    expect([0, 1, 2].map((i) => chapterDone(s, i))).toEqual([true, true, false]);
    expect(s.buildings.filter((b) => ['bunting', 'feast', 'lanterns'].includes(b.kind)).map((b) => b.kind)).toEqual(['bunting', 'feast', 'lanterns']);
    // Opening it again never adds a second set, and best stars are kept
    s.chapterStars = [3, 2, 0, 0, 0, 0];
    const again = loadHollow(JSON.parse(JSON.stringify(saveHollow(s))));
    expect(again.chapterStars).toEqual([3, 2, 0, 0, 0, 0]);
    expect(again.buildings).toHaveLength(s.buildings.length);
  });
  it('everyone gets to each party, however far away', () => {
    const { s } = follow(99, 'keeper');
    expect(s.chapterStars.every((n) => n >= 1)).toBe(true);
    CHAPTERS.forEach((_, ch) => {
      for (let t = 0; t < 2; t += 0.1) gather(s, ch, 0.1);
      expect(gather(s, ch, 0.1, true)).toBe(true);
      for (const p of s.pebblings) expect(Math.abs(p.x - PARTY_AT[ch][0]) <= 6 && p.y === PARTY_AT[ch][1]).toBe(true);
    });
    // And they carry on with life afterwards
    run(s, 60);
    expect(s.pebblings.every((p) => s.walk[idx(Math.round(p.x), Math.round(p.y))])).toBe(true);
  }, 30000);
});
