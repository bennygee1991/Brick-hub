import { describe, expect, it } from 'vitest';
import { TUNES } from '../src/core/difficulty';
import { LEVELS, PEAK } from '../src/games/dragon/levels';
import { addGems, endingFor, isOpen, levelProg, livesIn, loseLife, MAX_SCALES, progress, totals } from '../src/games/dragon/progress';
import { BOARDS } from '../src/core/leaderboards';
import { BUILDINGS } from '../src/town/buildings';
import { GAMES } from '../src/core/game';

const fresh = () => progress({ games: {} } as any);

describe("Dragon's Secret progress", () => {
  it('levels open one after another; the mountain needs all six coins', () => {
    const p = fresh();
    expect(isOpen(p, '1-1')).toBe(true);
    expect(isOpen(p, '1-2')).toBe(false);
    levelProg(p, '1-1').done = true;
    expect(isOpen(p, '1-2')).toBe(true);
    for (const l of LEVELS) if (l.id !== PEAK) levelProg(p, l.id).done = true;
    expect(isOpen(p, PEAK)).toBe(false);
    p.coins = [1, 2, 3, 4, 5];
    expect(isOpen(p, PEAK)).toBe(false);
    p.coins.push(6);
    expect(isOpen(p, PEAK)).toBe(true);
  });

  it('a bonus level opens with its castle and is never needed to go on', () => {
    const p = fresh();
    for (const id of ['1-1', '1-2']) levelProg(p, id).done = true;
    expect(isOpen(p, '1-4')).toBe(false);
    levelProg(p, '1-3').done = true;
    expect(isOpen(p, '1-4')).toBe(true);
    expect(isOpen(p, '2-1')).toBe(true);
    expect(levelProg(p, '1-4').done).toBe(false);
  });

  it('lives per world by difficulty; running out sends you back to the start of the world', () => {
    const p = fresh();
    expect(livesIn(p, 1, TUNES.easy)).toBe(8);
    const q = fresh();
    expect(livesIn(q, 2, TUNES.expert)).toBe(3);
    levelProg(q, '2-1').done = true; levelProg(q, '2-2').done = true; levelProg(q, '2-1').scales = [true, false, false];
    loseLife(q, 2, TUNES.expert); loseLife(q, 2, TUNES.expert);
    const r = loseLife(q, 2, TUNES.expert);
    expect(r).toEqual({ lives: 3, gameOver: true, worldReset: true });
    expect(levelProg(q, '2-1').done).toBe(false);
    expect(levelProg(q, '2-1').scales[0]).toBe(true); // scales are kept
    expect(q.at).toBe('2-1');
    // With the coin home, the world is not reset
    q.coins = [2]; levelProg(q, '2-1').done = true;
    for (let i = 0; i < 3; i++) loseLife(q, 2, TUNES.expert);
    expect(levelProg(q, '2-1').done).toBe(true);
  });

  it('100 gems give a life', () => {
    const p = fresh();
    livesIn(p, 1, TUNES.normal);
    expect(addGems(p, 1, 99, TUNES.normal)).toBe(0);
    expect(addGems(p, 1, 1, TUNES.normal)).toBe(1);
    expect(livesIn(p, 1, TUNES.normal)).toBe(6);
  });

  it('three endings', () => {
    const p = fresh();
    expect(endingFor(p)).toBe('wake');
    for (const l of LEVELS.slice(0, 6)) levelProg(p, l.id).shard = true;
    expect(totals(p).shards).toBe(6);
    expect(endingFor(p)).toBe('secret');
    for (const l of LEVELS) if (!l.castle) levelProg(p, l.id).scales = [true, true, true];
    expect(totals(p).scales).toBe(MAX_SCALES);
    expect(endingFor(p)).toBe('golden');
  });

  it('is in the village, the game list and the Town Hall boards', () => {
    expect(GAMES.some((g) => g.id === 'dragon')).toBe(true);
    expect(BUILDINGS.find((b) => b.id === 'mountain')?.game).toBe('dragon');
    for (const l of LEVELS) expect(BOARDS.some((b) => b.game === 'dragon' && b.board === `${l.id}-time`), l.id).toBe(true);
  });
});
