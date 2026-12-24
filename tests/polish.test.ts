import { beforeEach, describe, expect, it } from 'vitest';
import {
  B, blast, canDig, canPlace, decode, dig, encode, flowWater, get, groundAt, H, idx, makeWorld, place, placedCount, settleSand, snapshot, SNAP_MAX_H, SNAP_MAX_W, START_X, W,
} from '../src/games/blocks/world';
import { latestBuild, loadBlocks, storeBlocks } from '../src/games/blocks/save';
import { daylightAt, DAY_LEN, stepPlayer } from '../src/games/blocks/index';
import { addItem, clampItem, freeSpot, loadDream, MAX_ITEMS, newDream, rotateItem, showTown, storeDream, windowColours } from '../src/games/dream/house';
import { ITEMS, ROOMS, RX, RZ } from '../src/games/dream/catalog';
import { challengeFor, CHALLENGES, deadline, settleWeekly, timeLeftLabel, weekKey, weeklyLeaders, weekStart } from '../src/core/weekly';
import { compose, MOODS, type MoodId } from '../src/core/music';
import { addPlayer } from '../src/core/profiles';
import type { Store } from '../src/core/save';
import { getSave, initState } from '../src/core/state';
import { town } from '../src/core/town';
import { BADGES, BOARDS, championTable, TROPHIES, trophiesOf } from '../src/core/leaderboards';
import { UNLOCKS } from '../src/town/unlocks';
import { BUILDINGS, SPOTS } from '../src/town/buildings';
import type { Profile, ScoreEntry } from '../src/core/types';

const mem = (): Store => { const d: Record<string, string> = {}; return { getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; } }; };

describe('Block Builder world', () => {
  it('is the same world from the same seed, with an undiggable base and gems in the stone', () => {
    const a = makeWorld(9), b = makeWorld(9);
    expect(encode(a.cells)).toBe(encode(b.cells));
    for (let x = 0; x < W; x++) expect(get(a, x, 0)).toBe(B.Base);
    expect([...a.cells].filter((c) => c === B.Gem).length).toBeGreaterThan(5);
    expect([...a.cells].some((c) => c === B.Water)).toBe(true);
    // Somewhere to stand at the start
    const y = groundAt(a, START_X);
    expect(y).toBeGreaterThan(5);
    expect(get(a, START_X, y)).toBe(B.Air);
  });

  it('digs and builds with simple rules', () => {
    const w = makeWorld(3);
    const y = groundAt(w, 10) - 1;
    expect(canDig(w, 10, 0)).toBe(false);
    expect(dig(w, 10, 0)).toBeNull();
    expect(dig(w, 10, y)?.to).toBe(B.Air);
    // Can't build where the child is standing
    expect(canPlace(w, 10, y, B.Red, { x: 10.5, y })).toBe(false);
    expect(place(w, 10, y, B.Red)).not.toBeNull();
    expect(w.placed[idx(10, y)]).toBe(1);
    expect(place(w, 10, y, B.Blue)).toBeNull();
    // Flowers need something under them
    expect(canPlace(w, 10, H - 1, B.Flower)).toBe(false);
  });

  it('TNT pops what is near, sets off other TNT, never the base', () => {
    const w = makeWorld(4);
    w.cells.fill(B.Stone); w.cells.fill(B.Base, 0, W);
    w.cells[idx(10, 2)] = B.Tnt; w.cells[idx(12, 2)] = B.Tnt;
    const r = blast(w, 10, 2);
    expect(r.popped.length).toBeGreaterThan(15);
    expect(r.chain).toEqual([[12, 2]]);
    expect(get(w, 10, 0)).toBe(B.Base);
    expect(get(w, 10, 2)).toBe(B.Air);
    expect(get(w, 12, 2)).toBe(B.Tnt);
  });

  it('sand falls and water fills a hole', () => {
    const w = makeWorld(4);
    w.cells.fill(B.Air); w.cells.fill(B.Base, 0, W);
    w.cells[idx(5, 5)] = B.Sand;
    for (let i = 0; i < 6; i++) settleSand(w);
    expect(get(w, 5, 1)).toBe(B.Sand);
    w.cells[idx(20, 3)] = B.Water;
    for (let i = 0; i < 4; i++) flowWater(w);
    expect(get(w, 20, 1)).toBe(B.Water);
  });

  it('snaps the child’s own blocks, cropped small for the quarry', () => {
    const w = makeWorld(5);
    expect(snapshot(w)).toBeNull();
    for (let x = 0; x < 30; x++) for (let y = 20; y < 31; y++) { w.cells[idx(x, y)] = B.Air; place(w, x, y, x % 2 ? B.Red : B.Blue); }
    const s = snapshot(w)!;
    expect(s.w).toBeLessThanOrEqual(SNAP_MAX_W);
    expect(s.h).toBeLessThanOrEqual(SNAP_MAX_H);
    expect(s.cells).toHaveLength(s.w * s.h);
    expect(placedCount(w)).toBe(330);
  });

  it('saves and loads the world compactly', () => {
    initState(mem());
    const p = addPlayer('Mia', 'fox');
    const { save, world } = loadBlocks(p);
    dig(world, 20, groundAt(world, 20) - 1);
    place(world, 21, groundAt(world, 21), B.Lamp);
    save.snap = { w: 1, h: 1, cells: 'Q' };
    storeBlocks(p, save, world);
    expect(JSON.stringify(p.games.blocks).length).toBeLessThan(6000);
    const back = loadBlocks(p);
    expect(encode(back.world.cells)).toBe(encode(world.cells));
    expect(back.world.placed[idx(21, groundAt(world, 21) - 1)]).toBe(1);
    expect(latestBuild(p)?.cells).toBe('Q');
    expect(decode('A5B', 7)).toBeNull();
  });

  it('walks, hops up one block and never falls through the floor', () => {
    const w = makeWorld(6);
    w.cells.fill(B.Air); w.cells.fill(B.Base, 0, W);
    for (let x = 0; x < W; x++) w.cells[idx(x, 1)] = B.Stone;
    w.cells[idx(14, 2)] = B.Stone;
    const s = { world: w, p: { x: 10.5, y: 2, vx: 0, vy: 0, ground: true, facing: 1 as 1 | -1, walkT: 0 } };
    for (let i = 0; i < 120; i++) stepPlayer(s, 1 / 60, 1, false, false, true);
    expect(s.p.x).toBeGreaterThan(14.5);
    expect(s.p.y).toBeGreaterThanOrEqual(2);
    // A jump goes up and comes back down
    stepPlayer(s, 1 / 60, 0, true, true, true);
    let top = 0;
    for (let i = 0; i < 120; i++) { stepPlayer(s, 1 / 60, 0, false, false, true); top = Math.max(top, s.p.y); }
    expect(top).toBeGreaterThan(3.2);
    expect(s.p.ground).toBe(true);
  });

  it('has long days and a night', () => {
    const samples = Array.from({ length: 48 }, (_, i) => daylightAt((i / 48) * DAY_LEN));
    expect(samples.filter((d) => d < 0.25).length).toBeGreaterThan(5);
    expect(samples.filter((d) => d > 0.6).length).toBeGreaterThan(samples.filter((d) => d < 0.25).length);
  });
});

describe('Dream House', () => {
  it('keeps furniture inside the room and on the back wall', () => {
    const it = clampItem({ k: 'sofa', x: 50, z: -50, r: 0, c: 0 });
    expect(it.x).toBeLessThanOrEqual(RX - 1.2);
    expect(it.z).toBeGreaterThanOrEqual(-RZ + 0.5);
    const pic = clampItem({ k: 'picture', x: 0, z: 2, y: 99, r: 2, c: 0 });
    expect(pic.z).toBe(-RZ);
    expect(pic.r).toBe(0);
    const bed = { k: 'bed', x: RX, z: 0, r: 0, c: 0 };
    rotateItem(bed);
    expect(bed.r).toBe(1);
    expect(bed.x).toBeLessThanOrEqual(RX - 1.5);
  });

  it('drops tapped things in free spots and caps a room', () => {
    const d = newDream();
    const room = d.rooms[0];
    const a = addItem(room, freeSpot(room, 'sofa'))!;
    const b = addItem(room, freeSpot(room, 'table'))!;
    expect(Math.abs(a.x - b.x) + Math.abs(a.z - b.z)).toBeGreaterThan(0.5);
    for (let i = 0; i < 40; i++) addItem(room, freeSpot(room, 'plant'));
    expect(room.items.length).toBe(MAX_ITEMS);
  });

  it('pays coins only for new things and saves safely', () => {
    initState(mem());
    const p = addPlayer('Leo', 'panda');
    const d = loadDream(p);
    for (const [i, r] of d.rooms.entries()) for (let n = 0; n < 4; n++) addItem(r, freeSpot(r, ITEMS[(i * 4 + n) % ITEMS.length].id));
    const first = showTown(d, '2026-12-24');
    expect(first.items).toBe(4 * ROOMS.length);
    expect(first.coins).toBeGreaterThan(3);
    expect(first.allRooms).toBe(true);
    expect(showTown(d, '2026-12-24').coins).toBe(0);
    d.rooms[1].wall = '#B8E4FF';
    storeDream(p, d);
    expect(windowColours(p)).toEqual([ROOMS[0].wall, '#B8E4FF', ROOMS[2].wall]);
    // Junk in a save is cleaned up rather than crashing
    p.games.dream = { v: 1, rooms: [{ wall: 'red', floor: 'lava', items: [{ k: 'dragon' }, { k: 'bed', x: 99, z: 0, r: 7, c: 99 }] }] };
    const back = loadDream(p);
    expect(back.rooms[0].wall).toBe(ROOMS[0].wall);
    expect(back.rooms[0].items).toHaveLength(1);
    expect(back.rooms[0].items[0].x).toBeLessThan(RX);
    expect(back.rooms).toHaveLength(6);
  });
});

describe('town unlocks for the re-skinned games', () => {
  beforeEach(() => initState(mem()));
  it('a snap puts the build in the quarry; a finished room colours the cottage windows', () => {
    const p = addPlayer('Ava', 'koala');
    town.report({ game: 'blocks', event: 'build_saved' }, p);
    town.report({ game: 'dream', event: 'room_done' }, p);
    const ids = town.checkUnlocks(p).map((u) => u.id);
    expect(ids).toEqual(expect.arrayContaining(['blocks_build', 'dream_windows']));
    expect(ids).not.toContain('dream_garden');
    for (const u of UNLOCKS.filter((x) => x.game === 'blocks' || x.game === 'dream')) expect(SPOTS[u.spot]).toBeDefined();
    expect(BUILDINGS.find((b) => b.id === 'quarry')?.built).toBe(true);
    expect(BUILDINGS.filter((b) => b.kind === 'house' && b.game === 'dream' && b.built)).toHaveLength(2);
  });
  it('has boards, trophies and badges for both', () => {
    for (const g of ['blocks', 'dream'] as const) {
      expect(BOARDS.some((b) => b.game === g)).toBe(true);
      expect(TROPHIES.filter((t) => t.game === g).length).toBeGreaterThanOrEqual(3);
      expect(BADGES.some((b) => b.game === g)).toBe(true);
    }
  });
});

describe('Weekly Challenge', () => {
  const score = (game: ScoreEntry['game'], board: string, value: number, date: Date, lower = false): ScoreEntry => ({ game, board, value, lowerIsBetter: lower, assist: true, date: date.toISOString() });

  it('weeks run Monday to Sunday 6 pm, one challenge each, every board real', () => {
    const wed = new Date(2026, 11, 9, 15);
    const mon = weekStart(wed);
    expect(mon.getDay()).toBe(1);
    expect(weekKey(mon)).toBe('2026-12-07');
    const end = deadline(mon);
    expect(end.getDay()).toBe(0);
    expect(end.getHours()).toBe(18);
    expect(weekStart(new Date(2026, 11, 13, 23))).toEqual(mon);
    expect(challengeFor(wed)).toBe(challengeFor(new Date(2026, 11, 13, 12)));
    expect(challengeFor(wed)).not.toBe(challengeFor(new Date(2026, 11, 16)));
    for (const c of CHALLENGES) expect(BOARDS.some((b) => b.game === c.game && b.board === c.board)).toBe(true);
    expect(timeLeftLabel(new Date(2026, 11, 13, 10))).toBe('Ends this evening!');
    expect(timeLeftLabel(new Date(2026, 11, 8, 10))).toMatch(/days left/);
  });

  it('only counts this week’s scores and hands the trophy out once, after Sunday evening', () => {
    initState(mem());
    const a = addPlayer('Mia', 'fox'), b = addPlayer('Leo', 'panda');
    const now = new Date(2026, 11, 9, 12);
    const c = challengeFor(now);
    const board = BOARDS.find((x) => x.game === c.game && x.board === c.board)!;
    const good = board.lowerIsBetter ? 30 : 50, ok = board.lowerIsBetter ? 40 : 20, old = board.lowerIsBetter ? 1 : 999;
    a.scores.push(score(c.game, c.board, ok, new Date(2026, 11, 8, 9), board.lowerIsBetter));
    b.scores.push(score(c.game, c.board, good, new Date(2026, 11, 10, 9), board.lowerIsBetter));
    a.scores.push(score(c.game, c.board, old, new Date(2026, 11, 1, 9), board.lowerIsBetter));
    const rows = weeklyLeaders([a, b], c, weekStart(now));
    expect(rows.map((r) => r.player.name)).toEqual(['Leo', 'Mia']);
    const save = getSave();
    // Not yet: it's Wednesday
    expect(settleWeekly(save, now).filter((w) => w.week === '2026-12-07')).toHaveLength(0);
    const after = new Date(2026, 11, 13, 18, 30);
    const won = settleWeekly(save, after).filter((w) => w.week === '2026-12-07');
    expect(won).toHaveLength(1);
    expect(won[0].player.name).toBe('Leo');
    expect(settleWeekly(save, after)).toHaveLength(0);
    expect(b.weeklyWins?.some((w) => w.week === '2026-12-07')).toBe(true);
    expect(trophiesOf(b).some((t) => t.id === 'weekly_winner')).toBe(true);
    const table = championTable([a, b]);
    expect(table[0].player.name).toBe('Leo');
  });
});

describe('music', () => {
  it('every mood is an 8-bar loop of sensible notes, the same every time', () => {
    for (const id of Object.keys(MOODS) as MoodId[]) {
      const n = compose(id);
      expect(n.length).toBeGreaterThan(100);
      expect(Math.max(...n.map((x) => x.step))).toBeLessThan(128);
      const pitched = n.filter((x) => x.part !== 'hat' && x.part !== 'kick');
      expect(Math.min(...pitched.map((x) => x.note))).toBeGreaterThanOrEqual(28);
      expect(Math.max(...pitched.map((x) => x.note))).toBeLessThanOrEqual(96);
      expect(n.filter((x) => x.part === 'lead').length).toBeGreaterThan(12);
      expect(JSON.stringify(compose(id))).toBe(JSON.stringify(n));
    }
    expect(JSON.stringify(compose('village'))).not.toBe(JSON.stringify(compose('turbo')));
  });
});

// Keep the Profile type import used in strict builds
export type _P = Profile;
