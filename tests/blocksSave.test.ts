import { describe, expect, it } from 'vitest';
import { blocksV2 } from '../src/core/saveSteps';
import { mergePlayer } from '../src/family/merge';
import { clearSlot, latestBuild, loadBlocks, storeBlocks } from '../src/games/blocks/save';
import { B, encode, makeWorld, W } from '../src/games/blocks/world';
import { player, put } from './helpers/blocks';

const old = () => { const w = makeWorld(77); put(w, 20, 25, B.Red); return { v: 1, seed: 77, cells: encode(w.cells), placed: encode(w.placed), gems: 7, paid: 22, px: 30.5, py: 15, time: 50, snap: { w: 1, h: 1, cells: 'Q' }, snaps: 3, booms: 2, challenges: ['tower'] }; };
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));

describe('Block Builder’s save, version 2', () => {
  it('puts the one old world on the shelf with nothing lost', () => {
    const p = player(), o = old(); p.games.blocks = blocksV2(o);
    const { save, world } = loadBlocks(p);
    expect(encode(world.cells)).toBe(o.cells); expect(encode(world.placed)).toBe(o.placed);
    expect(save).toMatchObject({ slot: 0, worlds: [{ seed: 77, paid: 22, px: 30.5, time: 50 }, null, null], gems: 7, gemsFound: 7, gemsPaid: 7, snaps: 3, booms: 2, challenges: ['tower'] });
    expect(latestBuild(p)?.cells).toBe('Q');
    // And straight from a version 1 save too, whichever way it gets here
    p.games.blocks = old(); expect(loadBlocks(p).save.worlds[0]!.seed).toBe(77);
  });
  it('makes a new world of rubbish, but keeps the counts that are numbers', () => {
    for (const junk of [null, 5, 'x', [], { v: 2 }, { v: 2, worlds: 'no', slot: 9, gems: 12, challenges: 4 }, { seed: 3, cells: 'A5', gems: 12 }]) {
      const p = player(); p.games.blocks = junk;
      const { save, world } = loadBlocks(p);
      expect(world.cells).toHaveLength(64 * 32); expect(save.worlds).toHaveLength(3); expect(save.challenges).toEqual([]);
      if ((junk as any)?.gems) expect([save.gems, save.gemsFound]).toEqual([12, 12]);
    }
  });
  it('keeps three busy worlds under 16 KB', () => {
    const p = player(), { save } = loadBlocks(p);
    for (const slot of [0, 1, 2] as const) { const w = clearSlot(save, slot); for (let i = 0; i < 350; i++) put(w, (i * 7) % W, 14 + ((i * 5) % 16), 13 + (i % 5)); storeBlocks(p, save, w); }
    expect(save.worlds.every(Boolean)).toBe(true);
    expect(JSON.stringify(p.games.blocks).length).toBeLessThan(16 * 1024);
  });
  it('clears only the world it is told to, and keeps everything won', () => {
    const p = player(), { save, world } = loadBlocks(p); Object.assign(save, { gems: 9, gemsFound: 20, challenges: ['deep'], blueprints: { wall: 3 } });
    storeBlocks(p, save, world); clearSlot(save, 1); storeBlocks(p, save, clearSlot(save, 1));
    expect(encode(world.cells)).toBe(save.worlds[0]!.cells);
    expect(save).toMatchObject({ slot: 1, gems: 9, gemsFound: 20, challenges: ['deep'], blueprints: { wall: 3 } });
  });
  it('joins two tablets world by world, and a cleared one stays cleared', () => {
    const p = player(); p.games.blocks = blocksV2(old()); p.saveV = { blocks: 2 };
    const a = clone(p) as any, b = clone(p) as any;
    a.updatedAt = '2026-12-01T10:00:00.000Z'; b.updatedAt = '2026-12-02T10:00:00.000Z';
    a.games.blocks.worlds[1] = { seed: 5, cells: 'a', placed: '', made: '2026-12-01T09', upd: '2026-12-01T09' };
    a.games.blocks.blueprints = { wall: 2, door: 1 }; b.games.blocks.blueprints = { wall: 3 };
    b.games.blocks.worlds[0] = { seed: 9, cells: 'b', placed: '', made: '2026-12-02T09', upd: '2026-12-02T09' }; b.games.blocks.cleared[0] = '2026-12-02T09';
    for (const m of [mergePlayer(clone(a), clone(b)), mergePlayer(clone(b), clone(a))] as any[]) {
      expect(m.games.blocks.worlds.map((w: any) => w?.seed)).toEqual([9, 5, undefined]);
      expect(m.games.blocks.blueprints).toEqual({ wall: 3, door: 1 });
    }
    // The other tablet has cleared it and not saved the new one yet: the old one doesn't come back
    b.games.blocks.worlds[0] = null;
    expect((mergePlayer(a, b) as any).games.blocks.worlds[0]).toBeNull();
  });
});
