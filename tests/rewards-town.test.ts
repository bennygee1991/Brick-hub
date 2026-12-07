import { beforeEach, describe, expect, it } from 'vitest';
import { addPlayer, choosePlayer } from '../src/core/profiles';
import { addCoins, addScore, bestScore, spendCoins } from '../src/core/rewards';
import { activePlayer, initState } from '../src/core/state';
import { town } from '../src/core/town';
import type { Store } from '../src/core/save';

const mem = (): Store => { const d: Record<string, string> = {}; return { getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; } }; };

beforeEach(() => {
  initState(mem());
  choosePlayer(addPlayer('Mia', 'fox').id);
});

describe('coins and scores', () => {
  it('adds and spends coins, never below zero', () => {
    addCoins(30);
    expect(spendCoins(50)).toBe(false);
    expect(spendCoins(20)).toBe(true);
    expect(activePlayer()!.coins).toBe(10);
  });

  it('tracks personal bests, lower-is-better too', () => {
    expect(addScore({ game: 'turbo', board: 'sunny-lap', value: 45, lowerIsBetter: true }).personalBest).toBe(true);
    expect(addScore({ game: 'turbo', board: 'sunny-lap', value: 47, lowerIsBetter: true }).personalBest).toBe(false);
    const r = addScore({ game: 'turbo', board: 'sunny-lap', value: 41.2, lowerIsBetter: true, assist: true });
    expect(r).toMatchObject({ personalBest: true, previousBest: 45 });
    expect(bestScore(activePlayer()!, 'turbo', 'sunny-lap')).toMatchObject({ value: 41.2, assist: true });
  });

  it('keeps the board short but never drops the best', () => {
    addScore({ game: 'demo', board: 'coins', value: 999, date: new Date(2020, 0, 1) });
    for (let i = 0; i < 30; i++) addScore({ game: 'demo', board: 'coins', value: i });
    const p = activePlayer()!;
    expect(p.scores.length).toBe(20);
    expect(bestScore(p, 'demo', 'coins')!.value).toBe(999);
  });
});

describe('town events and unlocks', () => {
  it('counts events and moves earned unlocks to pending, once', () => {
    town.report({ game: 'turbo', event: 'race_won', data: { track: 'sunny', place: 1, lapTime: 41.2 } });
    town.report({ game: 'turbo', event: 'race_finished' });
    const fresh = town.checkUnlocks().map((u) => u.id);
    expect(fresh).toEqual(expect.arrayContaining(['turbo_track_loop', 'turbo_rival_1']));
    expect(town.checkUnlocks()).toEqual([]);
    expect(town.pending().map((u) => u.id)).toEqual(fresh);
    town.markRevealed(fresh);
    expect(town.pending()).toEqual([]);
    expect(activePlayer()!.town.unlocked).toEqual(fresh);
  });

  it('each player has their own town', () => {
    town.report({ game: 'demo', event: 'round_finished' });
    choosePlayer(addPlayer('Leo', 'panda').id);
    expect(town.count('demo', 'round_finished')).toBe(0);
    expect(town.checkUnlocks()).toEqual([]);
  });

  it('unlocks can read the last event data', () => {
    town.report({ game: 'hollow', event: 'hollow_size', data: { size: 6 } });
    expect(town.checkUnlocks().map((u) => u.id)).toContain('hollow_garden');
  });
});

describe('input', () => {
  it('never misses a quick tap that starts and ends between frames', async () => {
    const { input } = await import('../src/core/input');
    input.reset();
    input.update();
    input.setTouchButton('a', true);
    input.setTouchButton('a', false);
    input.update();
    expect(input.pressed('a')).toBe(true);
    input.update();
    expect(input.pressed('a')).toBe(false);
  });
});

describe("Bolt's level doors", () => {
  it('open one at a time', async () => {
    const { isUnlocked, levelProgress } = await import('../src/games/platformer/progress');
    const p = activePlayer()!;
    expect(isUnlocked(p, 'w1-1')).toBe(true);
    expect(isUnlocked(p, 'w1-2')).toBe(false);
    levelProgress(p, 'w1-1').done = true;
    expect(isUnlocked(p, 'w1-2')).toBe(true);
    expect(isUnlocked(p, 'w1-boss')).toBe(false);
  });
});
