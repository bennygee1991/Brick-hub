import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { TUNES } from '../src/core/difficulty';
import { LEVELS, PEAK, stepTowards } from '../src/games/dragon/levels';
import { endingFor, isOpen, levelProg, levelPuffs, lockedText, MAX_SCALES, migrate, nextMainLevel, peekLevel, progress, racing, spendPuff, totals } from '../src/games/dragon/progress';
import { backupKey, migratePlayers } from '../src/core/migrate';
import type { Profile } from '../src/core/types';
import { mergePlayer } from '../src/family/merge';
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

  it('running out of puffs never un-finishes a level', () => {
    const p = fresh();
    for (const id of ['1-1', '1-2', '1-3', '2-1']) levelProg(p, id).done = true;
    levelProg(p, '2-1').scales = [true, false, false]; p.at = '2-2';
    const was = JSON.stringify(p);
    let left = levelPuffs(TUNES.expert), poofs = 0, out = false;
    while (!out) { ({ left, out } = spendPuff(left)); poofs++; }
    expect(poofs).toBe(3);
    expect(JSON.stringify(p)).toBe(was);
    expect([levelPuffs(TUNES.hard), left]).toEqual([5, 0]);
  });

  it('Easy and Normal have no puffs limit', () => {
    for (const t of [TUNES.easy, TUNES.normal]) {
      let left = levelPuffs(t);
      for (let i = 0; i < 100; i++) { const r = spendPuff(left); expect(r.out).toBe(false); left = r.left; }
      expect(left).toBeNull();
    }
  });

  it('after a level comes the next on the main path, never a bonus level', () => {
    const p = fresh();
    for (const l of LEVELS) if (l.id !== PEAK) levelProg(p, l.id).done = true;
    expect(nextMainLevel(p, '1-1')).toBe('1-2');
    expect(nextMainLevel(p, '1-3')).toBe('2-1');
    expect(nextMainLevel(p, '1-4')).toBe('2-1');
    expect(nextMainLevel(p, '6-3')).toBe('6-3');
    p.coins = [1, 2, 3, 4, 5, 6];
    expect(nextMainLevel(p, '6-3')).toBe(PEAK);
    expect(nextMainLevel(p, PEAK)).toBe(PEAK);
  });

  it('the walk goes past a bonus level, and to one by way of its castle', () => {
    const at = (id: string) => LEVELS.findIndex((l) => l.id === id);
    const walk = (a: string, b: string) => { const out = [a]; for (let i = at(a); i !== at(b);) { i = stepTowards(i, at(b)); out.push(LEVELS[i].id); } return out; };
    expect(walk('1-2', '2-1')).toEqual(['1-2', '1-3', '2-1']);
    expect(walk('2-1', '1-2')).toEqual(['2-1', '1-3', '1-2']);
    expect(walk('1-2', '1-4')).toEqual(['1-2', '1-3', '1-4']);
    expect(walk('1-4', '2-4')).toEqual(['1-4', '1-3', '2-1', '2-2', '2-3', '2-4']);
  });

  it('says what a locked level is waiting for', () => {
    const say = (id: string) => lockedText(LEVELS.find((l) => l.id === id)!);
    expect([say('1-2'), say('1-4'), say(PEAK)]).toEqual(['Finish the level before this one first!', 'Beat the castle Keeper to open this bonus level!', 'Ember Mountain needs all 6 Dragon Coins']);
  });

  it('looking at the map writes nothing into the save', () => {
    const p = fresh();
    totals(p); isOpen(p, '3-2'); endingFor(p); peekLevel(p, '5-1');
    expect(p.levels).toEqual({});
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

describe("Dragon's Secret times", () => {
  it("Ember has a board for every level, after Wren's", () => {
    const ids = BOARDS.filter((b) => b.game === 'dragon').map((b) => b.board);
    for (const l of LEVELS) expect(ids).toContain(`${l.id}-ember`);
    expect(BOARDS.find((b) => b.game === 'dragon' && b.board === '1-1-ember')?.name).toBe('Hello, Meadow (Ember) time');
    expect(ids.indexOf('1-1-ember')).toBeGreaterThan(ids.indexOf('peak-time'));
  });
  it('the stopwatch is off for Easy and Normal until it is chosen, and on for Hard and Expert', () => {
    const p = fresh();
    expect([TUNES.easy, TUNES.normal, TUNES.hard, TUNES.expert].map((t) => racing(p, t))).toEqual([false, false, true, true]);
    p.race = true; expect(racing(p, TUNES.easy)).toBe(true);
    p.race = false; expect(racing(p, TUNES.expert)).toBe(false);
  });
});

describe("Dragon's Secret save, version 2", () => {
  const saved = () => JSON.parse(readFileSync(resolve(__dirname, 'fixtures/saves/2026-12.json'), 'utf8')).players as Profile[];
  const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));

  it('keeps every scale, shard, coin, time and gem', () => {
    for (const p of saved()) {
      const was = clone(p.games.dragon) as any, d: Record<string, string> = {};
      migratePlayers([p], { getItem: (k: string) => d[k] ?? null, setItem: (k: string, v: string) => { d[k] = v; } });
      expect(p.saveV!.dragon).toBe(2);
      expect(JSON.parse(d[backupKey(p.id, 'dragon', 1)])).toEqual(was);
      expect(clone(progress(p))).toMatchObject(was);
      expect(progress(p)).toMatchObject({ hints: true, lair: { owned: [], placed: {}, seenKeepers: [] }, stamps: {}, lanterns: {}, stickers: [] });
      expect(progress(p).race).toBeUndefined();
    }
  });
  it('leaves a world that the old lives had reset as it is', () => {
    const p = migrate({ levels: { '1-1': { done: false, scales: [true, true, false], shard: true, bestTime: 40 } }, lives: { 1: 8 }, coins: [] });
    expect(p.levels['1-1']).toEqual({ done: false, scales: [true, true, false], shard: true, bestTime: 40 });
  });
  it('makes a fresh save from nothing, and a playable one from odd data', () => {
    const p = { games: {} } as unknown as Profile;
    expect(progress(p)).toMatchObject({ levels: {}, coins: [], gems: 0, at: '1-1', hints: true });
    expect(p.saveV).toEqual({ dragon: 2 });
    for (const odd of [null, 7, 'x', [], { levels: [1], coins: {}, gems: 'lots', lair: null, stamps: 3 }, { levels: { '1-1': null, '1-2': { done: true } }, endings: null, lair: { owned: 'rug' } }]) {
      const m = migrate(odd);
      expect(totals(m)).toEqual({ scales: 0, shards: 0, coins: 0 });
      expect([m.gems, m.lair.owned, m.endings]).toEqual([0, [], []]);
      expect(isOpen(m, '1-1')).toBe(true);
    }
  });
  it('two tablets: stamps, lanterns, stickers and the Lair from both are kept', () => {
    const a = saved()[1], b = clone(a);
    migratePlayers([a, b], null);
    a.updatedAt = '2026-12-21T10:00:00.000Z'; b.updatedAt = '2026-12-21T11:00:00.000Z';
    Object.assign(progress(a), { stamps: { '1-1': ['finish'] }, stickers: ['bug1'], lanterns: { l1: { done: true, stars: 2, best: 30 } } });
    progress(a).lair.owned = ['rug'];
    Object.assign(progress(b), { stamps: { '1-1': ['speedy'] }, lanterns: { l1: { done: true, stars: 1, best: 25 } }, hints: false });
    progress(b).lair.owned = ['lamp'];
    const g = mergePlayer(a, b)!.games.dragon as any;
    expect(g.stamps['1-1'].sort()).toEqual(['finish', 'speedy']);
    expect([g.lair.owned.sort(), g.stickers, g.lanterns.l1, g.hints]).toEqual([['lamp', 'rug'], ['bug1'], { done: true, stars: 2, best: 25 }, false]);
  });
});
