import { readdirSync, readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Profile } from '../src/core/types';
import { capNews, DAY_CAP, earn, payBlueprint, payGems, payOwed, paySnap, snapCoins, snapStars, tallest } from '../src/games/blocks/rewards';
import { clearSlot, loadBlocks, type BlocksSave } from '../src/games/blocks/save';
import { B, type World } from '../src/games/blocks/world';
import { flat, player, put } from './helpers/blocks';

const day = (n: number, h = 12) => new Date(`2026-12-${String(n).padStart(2, '0')}T${h}:00:00Z`);
let p: Profile, save: BlocksSave, world: World;
beforeEach(() => { p = player(); ({ save, world } = loadBlocks(p)); });
const fill = (w: World, n: number) => { for (let i = 0; i < n; i++) put(w, 2 + (i % 60), 25 + Math.floor(i / 60), B.Red); };

describe('what Block Builder pays', () => {
  it('pays for a snap once, and nothing for the same build again', () => {
    fill(world, 30);
    expect(paySnap(p, save, world, day(1))).toBe(5);
    expect(paySnap(p, save, world, day(1))).toBe(0);
    expect(p.coins).toBe(5);
    expect([snapCoins(5, 0), snapCoins(12, 0), snapCoins(300, 0), snapCoins(10, 40)]).toEqual([0, 2, 8, 0]);
  });
  it('holds everything to the limit for one UK day, new worlds and all', () => {
    for (let i = 0; i < 12; i++) { world = clearSlot(save, 0); fill(world, 120); paySnap(p, save, world, day(1)); }
    expect(p.coins).toBe(DAY_CAP);
    expect(capNews(p, save, day(1))).toBe(true);
    expect(capNews(p, save, day(1, 13))).toBe(false);
    world = clearSlot(save, 0); fill(world, 120);
    expect(paySnap(p, save, world, day(2))).toBe(8);
  });
  it('never pays a once-only reward twice, and keeps one the limit held back for another day', () => {
    expect(earn(p, save, 5, 'challenge:tower', day(1))).toBe(5);
    expect(earn(p, save, 5, 'challenge:tower', day(2))).toBe(0);
    earn(p, save, 100, undefined, day(3));
    expect(earn(p, save, 5, 'challenge:bridge', day(3))).toBe(0);
    expect(payOwed(p, save, day(4))).toBe(5);
    expect(payOwed(p, save, day(5))).toBe(0);
    expect(save.owed).toEqual({});
  });
  it('pays a coin for every two gems found, rounded down, and never for gems in the hand', () => {
    save.gems = 50; save.gemsFound = 5;
    expect(payGems(p, save, day(1))).toBe(2);
    expect(payGems(p, save, day(1))).toBe(0);
    save.gemsFound = 6;
    expect(payGems(p, save, day(1))).toBe(1);
  });
  it('pays for new blueprint stars only, and gives gems the first time', () => {
    expect(payBlueprint(p, save, 'wall', 1, day(1))).toEqual({ coins: 1, gems: 2 });
    expect(payBlueprint(p, save, 'wall', 3, day(1))).toEqual({ coins: 2, gems: 0 });
    expect(payBlueprint(p, save, 'wall', 2, day(1))).toEqual({ coins: 0, gems: 0 });
    expect([save.blueprints.wall, save.gems, save.gemsFound]).toEqual([3, 2, 0]);
  });
  it('gives stars for this visit’s building, and always at least one', () => {
    expect([snapStars(0, 0, 9), snapStars(11, 2, 1), snapStars(12, 1, 1), snapStars(3, 3, 1), snapStars(30, 1, 1), snapStars(6, 1, 6)]).toEqual([1, 1, 2, 2, 3, 3]);
    const w = flat(); for (let i = 0; i < 7; i++) put(w, 9, 6 + i, B.Blue);
    expect(tallest(w)).toBe(7);
  });
  it('has one place that pays: nothing else in the game touches coins', () => {
    const dir = 'src/games/blocks/';
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.ts') && x !== 'rewards.ts')) expect(readFileSync(dir + f, 'utf8'), f).not.toMatch(/addCoins|\.coins\s*[+-]?=|purse/);
  });
});
