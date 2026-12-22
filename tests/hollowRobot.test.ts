import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { autoStep } from '../src/games/hollow/autoplay';
import { CHAPTERS, DAY, feeling, GOALS, loadHollow, newHollow, saveHollow, step, type HollowState } from '../src/games/hollow/sim';
import { encodeGrid, OLD_H, W } from '../src/games/hollow/world';

/** Plays by the chalk, noting what happens. */
function play(s: HollowState, limit = 2600) {
  const chapters: number[] = [], goals: number[] = [], times: number[] = [];
  const bad = new Map<string, number>();
  let worst = 0, low = 0, dry = 0, t = 0, mark = 0;
  for (let k = 0; t < limit && s.goal < GOALS.length; t += 0.1, k++) {
    step(s, 0.1);
    for (const e of s.events) { if (e.type === 'goal') goals.push(e.n!); if (e.type === 'chapter') { chapters.push(e.n!); times.push(t - mark); mark = t; } }
    s.events = [];
    if (k % 20 === 0) autoStep(s);
    if (k % 10) continue;
    for (const p of s.pebblings) {
      const n = feeling(p) === 'happy' ? 0 : (bad.get(p.name) ?? 0) + 1;
      bad.set(p.name, n); worst = Math.max(worst, n);
    }
    low = s.inv.food === 0 && !s.items.some((i) => i.kind === 'food') ? low + 1 : 0;
    dry = Math.max(dry, low);
  }
  return { chapters, goals, times, worst, dry };
}

describe('the robot plays every chapter', () => {
  for (const mode of ['little', 'keeper'] as const) for (const seed of [1, 99, 2026]) it(`${mode}, hill ${seed}`, () => {
    const s = newHollow(seed, mode), r = play(s);
    // Every goal, once and in order, and each chapter ends once
    expect(r.goals).toEqual(GOALS.map((_, i) => i));
    expect(r.chapters).toEqual(CHAPTERS.map((_, i) => i));
    // Twenty minutes at the most for any chapter
    for (const t of r.times) expect(t).toBeLessThan(20 * 60);
    // Nobody is sad for two days running, and snacks always come back within one
    expect(r.worst).toBeLessThan(DAY * 2);
    expect(r.dry).toBeLessThan(DAY);
  }, 30000);
});

describe('a Hollow saved by the version before the deep floors', () => {
  const old = JSON.parse(fs.readFileSync('tests/fixtures/hollow-v1.json', 'utf8'));
  it('keeps everything', () => {
    expect([old.v, old.goal, old.grid.length]).toEqual([1, 12, W * OLD_H]);
    const s = loadHollow(old);
    expect([s.goal, s.seed, s.inv, s.ideas, s.season, s.day]).toEqual([12, old.seed, old.inv, old.ideas, old.season, old.day]);
    expect(encodeGrid(s.grid).slice(0, W * OLD_H)).toBe(old.grid);
    for (const b of old.buildings) expect(s.buildings.some((q) => q.kind === b.kind && q.x === b.x && q.y === b.y && q.built === b.built)).toBe(true);
    expect(s.pebblings.map((p) => [p.id, p.name, p.hat])).toEqual(old.pebblings.map((p: { id: number; name: string; hat: string }) => [p.id, p.name, p.hat]));
    expect([...s.farms.keys()]).toEqual(old.farms.map(([i]: [number]) => i));
    expect(saveHollow(s).v).toBe(2);
  });

  it('can be played on to the very end', () => {
    const s = loadHollow(old), r = play(s);
    expect(s.goal).toBe(GOALS.length);
    expect(r.chapters).toEqual([2, 3, 4, 5]);
  }, 30000);
});
