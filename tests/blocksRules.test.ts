import { describe, expect, it } from 'vitest';
import { PALETTE_HEX } from '../src/games/blocks/colours';
import { History, KEEP } from '../src/games/blocks/history';
import { onBelt, ON_BELT } from '../src/games/blocks/hud';
import { inReach, planWalk } from '../src/games/blocks/pathing';
import { stepPlayer, wallAhead, type Body } from '../src/games/blocks/player';
import { B, blast, BLOCKS, dig, flowWater, get, groundAt, idx, makeWorld, openWorld, PALETTE, place, settleSand, solidAt, START_X, WET, type World } from '../src/games/blocks/world';
import { cellsOf, count, flat, put } from './helpers/blocks';

const run = (w: World, n = 60) => { for (let i = 0; i < n; i++) { settleSand(w); flowWater(w); } };
const body = (x: number, y: number): Body => ({ x, y, vx: 0, vy: 0, ground: true, facing: 1, walkT: 0 });

describe('new worlds', () => {
  it('are ready to play: a clear start, a pond and gems', () => {
    for (const seed of [1, 7, 42, 999, 9999]) {
      const w = makeWorld(seed), g = groundAt(w, START_X);
      expect([solidAt(w, START_X, g), solidAt(w, START_X, g + 1), solidAt(w, START_X, g - 1)]).toEqual([false, false, true]);
      expect(count(w, B.Water)).toBeGreaterThan(5);
      expect(count(w, B.Gem)).toBeGreaterThan(3);
    }
  });
  it('and every block is a palette colour', () => {
    for (const b of BLOCKS) expect(PALETTE_HEX, b.name).toContain(b.colour);
  });
});

describe('water', () => {
  /** A pond one cell wide at x = 20, on flat ground. */
  const pond = () => { const w = flat(), c = w.cells.slice(); c[idx(20, 5)] = B.Water; return openWorld(1, c, w.placed, 'meadow', c.slice()); };
  it('runs along a tunnel six blocks and stops', () => {
    const w = pond();
    for (let x = 21; x < 40; x++) dig(w, x, 5);
    expect(get(w, 21, 5)).toBe(B.Air); // it trickles in, so there is time to block it
    run(w);
    expect(get(w, 20 + WET, 5)).toBe(B.Water);
    expect(get(w, 21 + WET, 5)).toBe(B.Air);
  });
  it('can be scooped up, and stays out', () => {
    const w = pond();
    expect(dig(w, 20, 5)?.from).toBe(B.Water);
    run(w);
    expect(count(w, B.Water)).toBe(0);
  });
  it('falls into a hole and can be blocked', () => {
    const w = pond();
    dig(w, 21, 5); dig(w, 21, 4); dig(w, 21, 3); put(w, 21, 4, B.Red);
    run(w);
    expect([get(w, 21, 5), get(w, 21, 3)]).toEqual([B.Water, B.Air]);
  });
  it('settles in a new world without flooding the hill', () => {
    const w = makeWorld(7), was = count(w, B.Water);
    run(w, 100);
    expect(count(w, B.Water)).toBeLessThan(was + 12);
  });
});

describe('undo', () => {
  it('puts back three blocks, a dig, and a boom with its sand', () => {
    const w = flat();
    put(w, 30, 9, B.Sand); put(w, 30, 8, B.Red);
    const h = new History(w), was = cellsOf(w), act = (f: () => void) => { h.begin(); f(); h.note(); };
    act(() => { place(w, 28, 6, B.Red); place(w, 29, 6, B.Blue); place(w, 31, 6, B.Tnt); });
    act(() => { dig(w, 10, 5); });
    act(() => { blast(w, 31, 6); h.note(); run(w); });
    expect(cellsOf(w)).not.toBe(was);
    h.undo(); expect(get(w, 31, 6)).toBe(B.Tnt); expect(get(w, 30, 9)).toBe(B.Sand);
    h.undo(); h.undo();
    expect(cellsOf(w)).toBe(was);
    expect([h.undo(), h.can]).toEqual([null, false]);
  });
  it('gives stone for a dug gem, so it can’t be found again', () => {
    const w = flat(); w.cells[idx(8, 3)] = B.Gem;
    const h = new History(w);
    h.begin(); dig(w, 8, 3); h.undo();
    expect(get(w, 8, 3)).toBe(B.Stone);
  });
  it('steps over taps that did nothing, and remembers thirty', () => {
    const w = flat(), h = new History(w);
    for (let i = 0; i < KEEP + 10; i++) { h.begin(); place(w, 2 + i, 6, B.Red); }
    h.begin(); h.begin();
    let n = 0; while (h.undo()) n++;
    expect(n).toBeLessThanOrEqual(KEEP);
    expect(n).toBeGreaterThan(KEEP - 4);
  });
});

describe('climbing', () => {
  it('goes up a six-block ladder and stands on top', () => {
    const w = flat(), s = { world: w, p: body(20.5, 6) };
    for (let i = 0; i < 6; i++) put(w, 20, 6 + i, B.Ladder);
    for (let i = 0; i < 240; i++) stepPlayer(s, 1 / 60, 0, false, false, false, 1);
    for (let i = 0; i < 60; i++) stepPlayer(s, 1 / 60, 0, false, false, false);
    expect(s.p.y).toBeCloseTo(12, 1);
    for (let i = 0; i < 240; i++) stepPlayer(s, 1 / 60, 0, false, false, false, -1);
    expect(s.p.y).toBeCloseTo(6, 1);
  });
  it('on Easy, pushing at the wall climbs the ladder and steps off at the top', () => {
    const w = flat(), s = { world: w, p: body(20.5, 6) };
    for (let i = 0; i < 5; i++) { put(w, 20, 6 + i, B.Ladder); put(w, 21, 6 + i, B.Red); }
    expect(wallAhead(w, s.p, 1)).toBe(5);
    for (let i = 0; i < 260; i++) stepPlayer(s, 1 / 60, 1, false, false, true);
    expect(s.p.x).toBeGreaterThan(21);
  });
  it('walks up stairs without a jump', () => {
    const w = flat(), s = { world: w, p: body(20.5, 6) };
    for (let i = 0; i < 4; i++) for (let y = 0; y <= i; y++) put(w, 22 + i, 6 + y, y === i ? B.Stairs : B.Plank);
    let top = 0;
    for (let i = 0; i < 200; i++) { stepPlayer(s, 1 / 60, 1, false, false, false); top = Math.max(top, s.p.y); }
    expect(top).toBe(10);
  });
  it('never gets the child stuck in a block', () => {
    const w = flat(), s = { world: w, p: body(20.5, 6) };
    put(w, 20, 6, B.Red); put(w, 20, 7, B.Red);
    stepPlayer(s, 1 / 60, 0, false, false, false);
    expect(s.p.y).toBeGreaterThanOrEqual(8);
  });
});

describe('walking to somewhere far away', () => {
  const go = (w: World, to: { x: number; y: number }) => { const s = { world: w, p: body(10.5, 6) }; let r = planWalk(w, s.p, to); for (let i = 0; i < 1200 && !r.done && !r.stuck; i++) { stepPlayer(s, 1 / 60, r.dir, false, false, false, r.up); r = planWalk(w, s.p, to); } return { ...r, x: s.p.x, y: s.p.y }; };
  it('gets in reach over single steps', () => {
    const w = flat(); for (let x = 15; x < 40; x++) put(w, x, 6, B.Red); for (let x = 18; x < 40; x++) put(w, x, 7, B.Red);
    const r = go(w, { x: 35, y: 8 });
    expect(r.done).toBe(true); expect(inReach(r, 35, 8, 6.5)).toBe(true);
  });
  it('stops at a wall, and uses a ladder', () => {
    const w = flat(); for (let y = 6; y < 10; y++) for (let x = 20; x < 45; x++) put(w, x, y, B.Red);
    expect(go(w, { x: 40, y: 10 }).stuck).toBe(true);
    for (let y = 6; y < 10; y++) put(w, 19, y, B.Ladder);
    expect(go(w, { x: 40, y: 10 }).done).toBe(true);
  });
  it('knows where the child is already near enough', () => {
    expect(planWalk(flat(), body(10.5, 6), { x: 12, y: 6 }).done).toBe(true);
  });
});

describe('the belt', () => {
  it('puts the latest block first, never twice, and doesn’t move one that is there', () => {
    const start = onBelt(undefined);
    expect(start).toHaveLength(ON_BELT);
    const a = onBelt(start, B.Lamp);
    expect(a[0]).toBe(B.Lamp);
    expect(onBelt(a, a[3])).toEqual(a);
    expect(new Set(onBelt(a, B.Tnt)).size).toBe(ON_BELT);
    expect(onBelt([999, B.StairsL, B.Red])[0]).toBe(B.Red);
    expect(PALETTE).toEqual(expect.arrayContaining([B.Ladder, B.Stairs]));
  });
});
