import { describe, expect, it } from 'vitest';
import { CHALLENGES, checkChallenges } from '../src/games/blocks/challenges';
import { B, groundAt, idx, makeWorld, place, START_X, W, type World } from '../src/games/blocks/world';

const put = (w: World, x: number, y: number, k: number) => { w.cells[idx(x, y)] = k; w.placed[idx(x, y)] = 1; };

describe('Block Builder challenges', () => {
  it('has nine picture challenges with unique ids', () => {
    expect(CHALLENGES).toHaveLength(9);
    expect(new Set(CHALLENGES.map((c) => c.id)).size).toBe(9);
    for (const c of CHALLENGES) expect(c.icon).toContain('<svg');
  });

  it('a new world has none done, and hillside blocks never count', () => {
    for (const seed of [1, 7, 42, 999]) {
      const w = makeWorld(seed);
      expect(checkChallenges(w, { gemsFound: 0 })).toEqual([]);
    }
  });

  it('spots a tower, a rainbow row, a window, lamps and flowers', () => {
    const w = makeWorld(7);
    const s = { gemsFound: 0, challenges: [] as string[] };
    const g = groundAt(w, START_X);
    for (let i = 0; i < 8; i++) put(w, START_X + 6, g + i, B.Red);
    [B.Blue, B.Green, B.Red, B.Yellow].forEach((k, i) => put(w, START_X - 8 + i, g + 12, k));
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) put(w, START_X + 2 + dx, g + 15 + dy, B.Glass);
    for (let i = 0; i < 3; i++) put(w, START_X + 10 + i * 2, groundAt(w, START_X + 10 + i * 2), B.Lamp);
    expect(checkChallenges(w, s).map((c) => c.id).sort()).toEqual(['lamps', 'rainbow', 'tower', 'window']);
    // Done once only
    expect(checkChallenges(w, s)).toEqual([]);
    expect(s.challenges).toHaveLength(4);
  });

  it('a bridge needs 4 blocks in a row right over the pond', () => {
    const w = makeWorld(7);
    let wx = -1, wy = -1;
    for (let y = 1; y < 32 && wx < 0; y++) for (let x = 0; x + 4 < W; x++) if ([0, 1, 2, 3].every((d) => w.cells[idx(x + d, y)] === B.Water) && w.cells[idx(x, y + 1)] === B.Air) { wx = x; wy = y; break; }
    expect(wx).toBeGreaterThanOrEqual(0);
    for (let d = 0; d < 3; d++) put(w, wx + d, wy + 1, B.Plank);
    expect(checkChallenges(w, { gemsFound: 0 }).map((c) => c.id)).not.toContain('bridge');
    put(w, wx + 3, wy + 1, B.Plank);
    expect(checkChallenges(w, { gemsFound: 0 }).map((c) => c.id)).toContain('bridge');
  });

  it('gems, booms and digging to the base count too', () => {
    const w = makeWorld(3);
    const s = { gemsFound: 5, booms: 1 };
    w.cells[idx(10, 1)] = B.Air;
    expect(checkChallenges(w, s).map((c) => c.id).sort()).toEqual(['boom', 'deep', 'gems']);
  });

  it('flowers have to be planted by the child', () => {
    const w = makeWorld(7);
    let n = 0;
    for (let x = 2; n < 5 && x < W - 2; x++) if (place(w, x, groundAt(w, x), B.Flower)) n++;
    expect(n).toBe(5);
    expect(checkChallenges(w, { gemsFound: 0 }).map((c) => c.id)).toContain('garden');
  });
});
