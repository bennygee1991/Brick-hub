import { describe, expect, it } from 'vitest';
import { BLUEPRINTS, blueprint, boardOpen, fitBlueprint, ghostsLeft, matchBlueprint, matchStars, onBoard } from '../src/games/blocks/blueprints';
import { blueprintPic } from '../src/games/blocks/icons';
import { B, H, idx, makeWorld, PALETTE, START_X, W } from '../src/games/blocks/world';
import { build, flat, put } from './helpers/blocks';

const SIZES: Record<number, [number, number]> = { 1: [6, 12], 2: [15, 25], 3: [25, 40], 4: [40, 60], 5: [25, 60] };

describe('Digby’s blueprints', () => {
  it('are thirty, six on each board, of the right size, from blocks on the belt', () => {
    expect(BLUEPRINTS).toHaveLength(30);
    expect(new Set(BLUEPRINTS.map((b) => b.id)).size).toBe(30);
    for (const n of [1, 2, 3, 4, 5]) expect(onBoard(n)).toHaveLength(6);
    for (const b of BLUEPRINTS) {
      expect(b.count, b.id).toBeGreaterThanOrEqual(SIZES[b.board][0]); expect(b.count, b.id).toBeLessThanOrEqual(SIZES[b.board][1]);
      for (const k of b.cells) expect(k === 0 || k === B.StairsL || PALETTE.includes(k as B), `${b.id} uses ${k}`).toBe(true);
      expect(b.cells.slice(0, b.w).some(Boolean), `${b.id} stands on the ground`).toBe(true);
      expect(blueprintPic(b)).toContain('<svg');
    }
  });
  it('need no flower floating, and nothing that falls or goes boom', () => {
    for (const b of BLUEPRINTS) b.cells.forEach((k, i) => { if (k === B.Flower) expect(b.cells[i - b.w], b.id).toBeTruthy(); if (k === B.Sand) expect(i < b.w || b.cells[i - b.w], b.id).toBeTruthy(); expect(k).not.toBe(B.Tnt); });
  });
  it('are found wherever they are built, with the hillside ignored', () => {
    for (const b of BLUEPRINTS) {
      const w = flat(); build(w, b, 20, 6);
      expect(matchBlueprint(w, b), b.id).toMatchObject({ x: 20, y: 6, shape: 1, colour: 1 });
      expect(matchStars(matchBlueprint(w, b))).toBe(3);
    }
    const tower = blueprint('little-tower')!, w = flat();
    for (const c of [0, 1, 2]) w.cells[idx(20 + c, 6)] = B.Red; // not the child's own
    expect(matchBlueprint(w, tower).shape).toBe(0);
  });
  it('give one star for most of the shape, two for all of it, three with the right blocks', () => {
    const b = blueprint('wall')!, w = flat();
    build(w, b, 9, 6); w.cells[idx(9, 6)] = B.Air;
    expect(matchStars(matchBlueprint(w, b))).toBe(1);
    put(w, 9, 6, B.Glass);
    expect(matchStars(matchBlueprint(w, b))).toBe(2);
    put(w, 9, 6, b.cells[0]);
    expect(matchStars(matchBlueprint(w, b))).toBe(3);
    const d = blueprint('door')!, v = flat();
    build(v, d, 9, 6); put(v, 10, 6, B.Red);
    expect(matchStars(matchBlueprint(v, d)), 'a filled-in doorway').toBe(1);
  });
  it('show what is left to build', () => {
    const b = blueprint('door')!, w = flat();
    expect(ghostsLeft(w, b, 9, 6)).toHaveLength(7);
    build(w, b, 9, 6);
    expect(ghostsLeft(w, b, 9, 6)).toEqual([]);
  });
  it('fit in the world near the tap, on the ground, over nothing', () => {
    for (const seed of [1, 7, 42, 999]) for (const b of BLUEPRINTS) for (const at of [0, 20, START_X, W - 1]) {
      const w = makeWorld(seed), { x, y } = fitBlueprint(w, b, at, 14);
      expect(x).toBeGreaterThanOrEqual(0); expect(x + b.w).toBeLessThanOrEqual(W); expect(y + b.h).toBeLessThanOrEqual(H);
      for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) expect([B.Air, B.Water, B.Flower]).toContain(w.cells[idx(x + i, y + j)]);
    }
  });
  it('open board by board, after four stars', () => {
    expect([boardOpen(1, {}), boardOpen(2, {}), boardOpen(2, { wall: 3 }), boardOpen(2, { wall: 3, door: 1 }), boardOpen(3, { wall: 3, door: 1 })]).toEqual([true, false, false, true, false]);
  });
});
