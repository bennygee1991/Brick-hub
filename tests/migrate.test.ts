import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { backupKey, migrate, migratePlayers, STEPS, type Step } from '../src/core/migrate';
import { loadSave, SAVE_KEY, writeSave, type Store } from '../src/core/save';
import { initState, getSave } from '../src/core/state';
import type { GameId, Profile } from '../src/core/types';
import { mergePlayer } from '../src/family/merge';
import * as bolt from '../src/games/platformer/progress';
import * as dragon from '../src/games/dragon/progress';
import * as bobbin from '../src/games/bobbin/progress';
import { cometSave } from '../src/games/comet/progress';
import { turboSave } from '../src/games/turbo/progress';
import { towerSave } from '../src/games/tower/rules';
import { loadBlocks } from '../src/games/blocks/save';
import { loadHollow, saveHollow } from '../src/games/hollow/sim';
import { loadDream, totalItems } from '../src/games/dream/house';
import { freshProgress, loadProgress, memoryStore } from '../src/games/clickety-junction/core/progress';

const file = readFileSync(resolve(__dirname, 'fixtures/saves/2026-12.json'), 'utf8');
const mem = (d: Record<string, string> = {}): Store & { d: Record<string, string> } => ({ d, getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; } });
const fixture = () => loadSave(mem({ [SAVE_KEY]: file }));
/** The file as it is, before anything is brought up to date. */
const asSaved = () => JSON.parse(file).players as Profile[];
const GAMES_PLAYED: GameId[] = ['bolt', 'tower', 'comet', 'turbo', 'hollow', 'blocks', 'dream', 'dragon', 'bobbin', 'clickety'];
/** Dream House's save without its colours and version, which version 2 changed on purpose. */
const noDreamColours = (games: any) => ({ ...games, dream: { ...games.dream, v: 2, rooms: games.dream.rooms.map((r: any) => ({ floor: r.floor, items: r.items.map(({ c: _, ...it }: any) => it) })) } });
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));

/** The one Block Builder world is now the first of three; the rest of that save is where it was. */
const asNow = (v: any) => {
  const games = noDreamColours(v) as any, { v: _v, seed, cells, placed, px, py, time, paid, ...rest } = games.blocks;
  return { ...games, blocks: { ...rest, worlds: [{ seed, cells, placed, px, py, time, paid }, null, null], gemsFound: rest.gems } };
};

describe('the December 2026 saves', () => {
  it('hold every game, and load with nothing lost', () => {
    const raw = JSON.parse(file);
    const save = fixture();
    expect(save.players.map((p) => p.name)).toEqual(['Robin', 'Sam']);
    save.players.forEach((p, i) => {
      expect(Object.keys(p.games).sort()).toEqual([...GAMES_PLAYED].sort());
      for (const [k, v] of Object.entries(raw.players[i])) {
        // Games may have gained places to keep new things, but everything saved is still there
        // (Dream House's colours have new names: tests/dreamProgress.test.ts checks each one)
        if (k === 'games') expect(clone(p.games), `${p.name} games`).toMatchObject(asNow(v));
        else expect(clone((p as any)[k]), `${p.name} ${k}`).toEqual(v);
      }
    });
  });

  it('are read by every game with nothing lost', () => {
    initState(mem({ [SAVE_KEY]: file }));
    const [robin, sam] = getSave().players;
    const t = bolt.totals(sam);
    expect([t.stars, t.gears]).toEqual([18, 6]);
    expect(bolt.totals(robin).stars).toBeGreaterThan(0);
    expect(dragon.totals(dragon.progress(sam))).toMatchObject({ shards: 3, coins: 2 });
    expect(bobbin.progress(sam)).toMatchObject({ buttons: 85, buttonsAll: 205, owned: ['classic', 'berry', 'bee'], glade: true });
    expect(cometSave(sam)).toMatchObject({ stars: 28, deliveries: 31, visited: ['jellybean', 'hootle', 'fizz'], finds: ['old-buoy'] });
    expect(turboSave(sam)).toMatchObject({ cupWins: 2, chaseBest: 61, tracks: { sunny: { races: 22, wins: 9, bestLap: 24.8 } } });
    expect(towerSave(sam)).toMatchObject({ embers: 47, upgrades: { hearts: 2, puff: 1, dash: 1 }, hats: ['party', 'bow', 'wizard'], bestFloor: 3, lanternLit: true });
    expect(towerSave(sam).found).toHaveLength(14);
    const b = loadBlocks(sam);
    expect(b.save).toMatchObject({ slot: 0, worlds: [{ seed: 4321, paid: 140 }, null, null], gems: 19, gemsFound: 19, challenges: ['tower', 'bridge'] });
    expect(clone(saveHollow(loadHollow(sam.games.hollow)))).toMatchObject({ seed: 999, goal: 7, flags: { caves: true } });
    expect(totalItems(loadDream(sam))).toBe(9);
    const cj = loadProgress(memoryStore(sam.games.clickety as any), {} as any);
    expect(cj).toMatchObject({ coppers: 64, jobsDone: 21, stars: 49, built: ['bakery'] });
    void freshProgress;
  });

  it('joined with themselves are the same', () => {
    for (const p of fixture().players) expect(clone(mergePlayer(clone(p), clone(p)))).toEqual(clone(p));
  });
});

describe('bringing a save up to date', () => {
  const steps: Step[] = [
    { to: 3, run: (o) => ({ ...o, hats: [...o.hats, 'crown'] }) },
    { to: 2, run: (o) => ({ ...o, hats: [] }) },
  ];
  let player: Profile;
  beforeEach(() => { player = asSaved()[1]; });

  it('runs the steps in order, once, and keeps everything else', () => {
    const was = clone(player.games.bolt);
    const store = mem();
    expect(migratePlayers([player], store, { bolt: steps })).toBe(true);
    expect(player.games.bolt).toEqual({ ...(was as object), hats: ['crown'] });
    expect(player.saveV).toEqual({ bolt: 3 });
    expect(migratePlayers([player], store, { bolt: steps })).toBe(false);
    expect(player.games.bolt).toEqual({ ...(was as object), hats: ['crown'] });
  });

  it('keeps the save as it was, once, under its own key', () => {
    const was = JSON.stringify(player.games.bolt);
    const store = mem();
    migratePlayers([player], store, { bolt: steps });
    const key = backupKey(player.id, 'bolt', 1);
    expect(store.d[key]).toBe(was);
    player.saveV = {};
    player.games.bolt = { spoilt: true, hats: [] };
    migratePlayers([player], store, { bolt: steps });
    expect(store.d[key]).toBe(was);
  });

  it('starts from the version the save is at', () => {
    expect(migrate('bolt', { hats: ['cap'] }, 2, steps)).toEqual({ saved: { hats: ['cap', 'crown'] }, version: 3 });
  });

  it('leaves a save from a later version alone', () => {
    player.saveV = { bolt: 9 };
    const was = clone(player.games.bolt), store = mem();
    expect(migratePlayers([player], store, { bolt: steps })).toBe(false);
    expect(player.games.bolt).toEqual(was);
    expect(player.saveV).toEqual({ bolt: 9 });
    expect(store.d).toEqual({});
  });

  it('leaves the save exactly as it was if a step goes wrong', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const was = clone(player.games.bolt);
    migratePlayers([player], mem(), { bolt: [{ to: 2, run: (o) => { o.levels = null; throw new Error('oops'); } }] });
    expect(player.games.bolt).toEqual(was);
    expect(player.saveV).toBeUndefined();
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });

  it('happens when the app opens, and is written down', () => {
    const was = STEPS.bolt;
    STEPS.bolt = steps;
    try {
      const store = mem({ [SAVE_KEY]: file });
      const save = loadSave(store);
      expect((save.players[0].games.bolt as any).hats).toEqual(['crown']);
      expect(JSON.parse(store.d[SAVE_KEY]).players[0].saveV).toEqual({ blocks: 2, bolt: 3, clickety: 2, dragon: 2, dream: 2, tower: 2 });
      writeSave(save, store);
      expect((loadSave(store).players[0].games.bolt as any).hats).toEqual(['crown']);
    } finally { STEPS.bolt = was; }
  });
});

describe('joining two tablets that both played', () => {
  /** Two tablets that last met at the fixture, then each played alone. */
  const apart = () => {
    const a = clone(fixture().players[1]) as any, b = clone(fixture().players[1]) as any;
    a.updatedAt = '2026-12-21T10:00:00.000Z';
    b.updatedAt = '2026-12-21T11:00:00.000Z';
    return { a, b };
  };
  const both = (a: any, b: any) => {
    const x = clone(mergePlayer(clone(a), clone(b))) as any, y = clone(mergePlayer(clone(b), clone(a))) as any;
    expect(x.games).toEqual(y.games); // whichever tablet asks first
    expect(clone(mergePlayer(clone(x), clone(a)))).toEqual(x); // and as often as it likes
    return x;
  };

  it('keeps stars, bests and unlocks from both in every game', () => {
    const { a, b } = apart();
    const l = Object.keys(a.games.bolt.levels);
    a.games.bolt.levels[l[0]].bestTime = 31.5; b.games.bolt.levels[l[1]].bestTime = 30.5;
    a.games.bolt.levels['w9-1'] = { done: true, rescued: ['x1'], gear: true, bestTime: 50, bestStars: 2 };
    b.games.bolt.levels['w9-1'] = { done: false, rescued: ['x2'], gear: false, bestTime: null, bestStars: 0 };
    a.games.dragon.levels['3-1'] = { done: true, scales: [true, false, false], shard: true, bestTime: 70 };
    b.games.dragon.levels['3-1'] = { done: false, scales: [false, false, true], shard: false, bestTime: null };
    a.games.dragon.endings = ['wake']; a.games.dragon.coins.push(3);
    a.games.bobbin.levels['2-2'] = { done: true, coins: [true, false, false], page: true, secrets: ['q'], bestTime: 44 };
    a.games.comet.done.spoon = 3; b.games.comet.done.cake = 1; a.games.comet.regions.push('far'); a.games.comet.board.done.push('spoon');
    a.games.turbo.tracks.sunny.bestLap = 22.1; b.games.turbo.tracks.castle = { races: 1, wins: 1, bestLap: 40 }; a.games.turbo.chaseBest = 55;
    a.games.tower.found.push('newcharm'); a.games.tower.bosses.push('moth'); a.games.tower.friends = ['lou']; a.games.tower.stars.loft = [false, true, false]; b.games.tower.friends = ['ned'];
    a.games.blocks.challenges.push('rainbow'); a.games.blocks.gems = 25;
    a.games.hollow.goal = 9; a.games.hollow.ideas = ['lanterns'];
    a.games.clickety.built.push('bridge'); a.games.clickety.goals.bridge = 15; a.games.clickety.stage = 3;
    const g = both(a, b).games;
    expect(g.bolt.levels[l[0]].bestTime).toBe(31.5);
    expect(g.bolt.levels[l[1]].bestTime).toBe(30.5);
    expect(g.bolt.levels['w9-1']).toMatchObject({ done: true, gear: true, bestTime: 50, bestStars: 2 });
    expect(g.bolt.levels['w9-1'].rescued.sort()).toEqual(['x1', 'x2']);
    expect(g.dragon.levels['3-1']).toEqual({ done: true, scales: [true, false, true], shard: true, bestTime: 70 });
    expect([g.dragon.endings, g.dragon.coins]).toEqual([['wake'], [1, 2, 3]]);
    expect(g.bobbin.levels['2-2'].page).toBe(true);
    expect([g.comet.done.spoon, g.comet.done.cake, g.comet.regions.includes('far'), g.comet.board.done.sort()]).toEqual([3, 3, true, ['cake', 'spoon']]);
    expect([g.turbo.tracks.sunny.bestLap, g.turbo.tracks.castle.wins, g.turbo.chaseBest]).toEqual([22.1, 1, 55]);
    expect([g.tower.found.includes('newcharm'), g.tower.bosses.includes('moth')]).toEqual([true, true]);
    expect([g.tower.friends.sort(), g.tower.stars.loft]).toEqual([['lou', 'ned'], [true, true, false]]);
    expect([g.blocks.challenges.includes('rainbow'), g.blocks.gems]).toEqual([true, 25]);
    expect([g.hollow.goal, g.hollow.ideas]).toEqual([9, ['lanterns']]);
    expect([g.clickety.built.sort(), g.clickety.goals.bridge, g.clickety.stage]).toEqual([['bakery', 'bridge'], 15, 3]);
  });

  it('keeps a game that only the older tablet has played', () => {
    const { a, b } = apart();
    delete b.games.dream;
    expect(both(a, b).games.dream).toEqual(a.games.dream);
  });

  it('never mixes two different worlds', () => {
    const { a, b } = apart();
    a.games.hollow.goal = 12; b.games.hollow = { ...b.games.hollow, seed: 5, goal: 0, grid: 'new' };
    Object.assign(a.games.blocks.worlds[0], { cells: 'old world', upd: '2026-12-01' }); Object.assign(b.games.blocks.worlds[0], { seed: 8, cells: 'new world', upd: '2026-12-02' });
    a.games.blocks.worlds[1] = { seed: 3, cells: 'only on the older tablet', made: '2026-12-01', upd: '2026-12-01' };
    const g = both(a, b).games;
    expect([g.hollow.seed, g.hollow.goal, g.hollow.grid]).toEqual([5, 0, 'new']);
    expect([g.blocks.worlds[0].seed, g.blocks.worlds[0].cells, g.blocks.worlds[1].seed, g.blocks.gems]).toEqual([8, 'new world', 3, 19]);
  });

  it('does not hand back what was spent on something both now own', () => {
    const { a, b } = apart();
    // The older tablet bought a crown (40 embers) and a 70-Button outfit; the newer one only collected
    a.games.tower.embers = 7; a.games.tower.hats.push('crown'); b.games.tower.embers = 60;
    a.games.bobbin.buttons = 15; a.games.bobbin.owned.push('acorn'); b.games.bobbin.buttons = 95; b.games.bobbin.buttonsAll = 215;
    const g = both(a, b).games;
    expect([g.tower.hats.includes('crown'), g.tower.embers]).toEqual([true, 7]);
    expect([g.bobbin.owned.includes('acorn'), g.bobbin.buttons]).toEqual([true, 25]);
  });

  it('joins the town: unlocks, decorations and counts', () => {
    const { a, b } = apart();
    a.town.pending = []; a.town.unlocked.push('one', b.town.pending[0]); a.town.stats.bolt.level_finished = 40;
    a.shop.push({ id: 'fountain', spot: 'd1' }, { id: 'balloons', spot: 'd9' });
    const m = both(a, b);
    expect(m.town.unlocked).toEqual(expect.arrayContaining(['one', b.town.pending[0]]));
    expect(m.town.pending).toEqual([]);
    expect(m.town.stats.bolt.level_finished).toBe(40);
    // d1 already has a bench on it, so the fountain waits to be placed
    expect(m.shop).toEqual([...b.shop, { id: 'fountain', spot: null }, { id: 'balloons', spot: 'd9' }]);
  });

  it('takes a save from a later version than this app knows whole', () => {
    const { a, b } = apart();
    a.saveV = { bolt: 99 }; a.games.bolt = { levels: {}, hats: ['cap'] };
    const m = both(a, b);
    expect(m.games.bolt).toEqual({ levels: {}, hats: ['cap'] });
    expect(m.saveV).toEqual({ blocks: 2, bolt: 99, clickety: 2, dragon: 2, dream: 2, tower: 2 });
  });
});
