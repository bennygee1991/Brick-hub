import { beforeEach, describe, expect, it } from 'vitest';
import {
  calmAfter, FLOORS, LITTLE_CLIMB, phaseAt, pipsLeft, ringWithGap, buyHat, buyUpgrade, CHARMS, climbResult, dailyScore, dailySeed, DIRS, genFloor, offerCharms, OPPOSITE, pathToEnd, startHearts, todayKey, towerSave, upgradeCost, type Dir,
} from '../src/games/tower/rules';
import { clearLine, doorNear, roomFor, wayTo } from '../src/games/tower/walk';
import { wayIn } from '../src/games/tower/bosses/careful';
import { lately } from '../src/games/tower/feel';
import { WICK_R, type Session } from '../src/games/tower/session';
import { earn, starSpot } from '../src/games/tower/stars';
import { addPlayer } from '../src/core/profiles';
import type { Store } from '../src/core/save';
import { initState } from '../src/core/state';
import { town } from '../src/core/town';
import { BADGES, BOARDS, familyTop, TROPHIES } from '../src/core/leaderboards';
import { UNLOCKS } from '../src/town/unlocks';
import { towerV2 } from '../src/core/saveSteps';
import { BUILDINGS, SPOTS } from '../src/town/buildings';
import { GAMES } from '../src/core/game';

const mem = (): Store => { const d: Record<string, string> = {}; return { getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; } }; };

describe('the tower that rearranges itself', () => {
  it('builds the same floor from the same seed, and a different one from another', () => {
    const a = genFloor(1234, 0), b = genFloor(1234, 0), c = genFloor(99, 0);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(JSON.stringify(a.rooms.map((r) => [r.gx, r.gy, r.kind]))).not.toBe(JSON.stringify(c.rooms.map((r) => [r.gx, r.gy, r.kind])));
  });

  it('every floor has 6 to 9 rooms, all joined up, with the right room at the end', () => {
    for (let seed = 1; seed <= 300; seed++) {
      for (const index of [0, 1, 2, 3]) {
        const f = genFloor(seed * 7919, index);
        expect(f.rooms.length).toBeGreaterThanOrEqual(6);
        expect(f.rooms.length).toBeLessThanOrEqual(9);
        expect(f.rooms[f.start].kind).toBe('start');
        expect(f.rooms[f.end].kind).toBe(FLOORS[index].end);
        expect(f.rooms.filter((r) => r.kind === 'treasure')).toHaveLength(1);
        // Doors always match on both sides and no two rooms share a square
        const squares = new Set(f.rooms.map((r) => `${r.gx},${r.gy}`));
        expect(squares.size).toBe(f.rooms.length);
        for (const r of f.rooms) {
          for (const [d, to] of Object.entries(r.doors) as [Dir, number][]) {
            const o = f.rooms[to];
            expect(o.gx - r.gx).toBe(DIRS[d][0]);
            expect(o.gy - r.gy).toBe(DIRS[d][1]);
            expect(o.doors[OPPOSITE[d]]).toBe(r.id);
          }
        }
        // Following the gold arrows always reaches the end
        let at = f.start, steps = 0;
        while (at !== f.end && steps < 20) { const d = pathToEnd(f, at)!; at = f.rooms[at].doors[d]!; steps++; }
        expect(at).toBe(f.end);
        // Fight rooms have baddies from this floor's own pool
        for (const r of f.rooms.filter((x) => x.kind === 'fight')) expect(r.wave.length).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('2,000 towers, big and little: every room, treasure and Lantern Star can be walked to', () => {
    for (let seed = 1; seed <= 2000; seed++) {
      for (const [index, size] of [...FLOORS.map((_, i) => [i, undefined] as const), ...Array.from({ length: LITTLE_CLIMB.floors }, (_, i) => [i, LITTLE_CLIMB.size(i)] as const)]) {
        const f = genFloor(seed * 104_729, index, size);
        const seen = new Set([f.start]), next = [f.start];
        while (next.length) for (const to of Object.values(f.rooms[next.pop()!].doors) as number[]) if (!seen.has(to)) { seen.add(to); next.push(to); }
        const bad = seen.size !== f.rooms.length || !seen.has(f.end) || (!size && f.rooms.filter((r) => r.kind === 'treasure').length !== 1)
          || JSON.stringify(f.rooms.flatMap((r) => r.star ?? []).sort()) !== '[0,1,2]';
        if (bad) expect.fail(`floor ${index}${size ? ' (little)' : ''} of tower ${seed * 104_729}: ${seen.size} of ${f.rooms.length} rooms, stars ${f.rooms.flatMap((r) => r.star ?? [])}`);
      }
    }
  });

  it('gets a little harder higher up', () => {
    let low = 0, high = 0;
    for (let seed = 1; seed <= 50; seed++) {
      low += genFloor(seed, 0).rooms.reduce((n, r) => n + r.wave.length, 0);
      high += genFloor(seed, 3).rooms.reduce((n, r) => n + r.wave.length, 0);
    }
    expect(high).toBeGreaterThan(low);
    expect(genFloor(5, 3).rooms.flatMap((r) => r.wave).every((k) => ['gear', 'cuckoo', 'windup', 'book'].includes(k))).toBe(true);
    expect(genFloor(5, 2).rooms.flatMap((r) => r.wave).every((k) => ['pot', 'bunny', 'windup', 'sock'].includes(k))).toBe(true);
    expect(FLOORS.map((f) => f.id)).toEqual(['cellar', 'library', 'greenhouse', 'loft']);
  });

  it('the Daily Tower is the same all day for the whole family', () => {
    const morning = new Date(2026, 11, 7, 8, 0), night = new Date(2026, 11, 7, 22, 30), tomorrow = new Date(2026, 11, 8, 8, 0);
    expect(dailySeed(morning)).toBe(dailySeed(night));
    expect(dailySeed(morning)).not.toBe(dailySeed(tomorrow));
    expect(todayKey(morning)).toBe('2026-12-07');
  });
});

describe('charms', () => {
  it('has 20 different charms, two of them button powers', () => {
    expect(CHARMS).toHaveLength(20);
    expect(new Set(CHARMS.map((c) => c.id)).size).toBe(20);
    expect(CHARMS.filter((c) => c.power).map((c) => c.id).sort()).toEqual(['burst', 'sleepy']);
    for (const c of CHARMS) { expect(c.name.length).toBeGreaterThan(2); expect(c.colour).toMatch(/^#/); }
  });

  it('offers 3 charms you have not got, the same 3 for the same room', () => {
    const a = offerCharms(42, 3, []);
    expect(a).toHaveLength(3);
    expect(new Set(a).size).toBe(3);
    expect(offerCharms(42, 3, [])).toEqual(a);
    const held = a.slice(0, 2);
    expect(offerCharms(42, 3, held).some((id) => held.includes(id))).toBe(false);
    expect(offerCharms(1, 1, CHARMS.map((c) => c.id))).toEqual([]);
  });
});

describe("Mrs Teacup's shop and the save", () => {
  beforeEach(() => initState(mem()));

  it('starts fresh and mends a broken save', () => {
    const p = addPlayer('Mia', 'fox');
    const s = towerSave(p);
    expect(s).toMatchObject({ embers: 0, bestFloor: 0, lanternLit: false, found: [], hat: null, starter: null });
    p.games.tower = { embers: -5, upgrades: { hearts: 9 }, hats: ['crown', 'cape'], hat: 'cape', found: ['jam', 'nope'], bestFloor: 12 } as unknown as Record<string, unknown>;
    const t = towerSave(p);
    expect(t.embers).toBe(0);
    expect(t.upgrades.hearts).toBe(2);
    expect(t.hats).toEqual(['crown']);
    expect(t.hat).toBeNull();
    expect(t.found).toEqual(['jam']);
    expect(t.bestFloor).toBe(4);
  });

  it('brings a first-version save up to date with nothing lost, and stars for the floors already climbed', () => {
    const old = {
      embers: 47, upgrades: { hearts: 2, puff: 1, dash: 1, anvil: 1 }, hats: ['bow', 'crown'], hat: 'crown', found: ['jam', 'tea'], bestFloor: 3, lanternLit: false,
      bosses: ['big_mop'], runs: 12, starter: 'jam', daily: { date: '2026-12-01', best: 2310 }, introSeen: true,
    };
    const p = addPlayer('Mia', 'fox');
    p.games.tower = towerV2(structuredClone(old));
    const s = towerSave(p);
    expect(s).toMatchObject(old);
    expect(s.stars).toEqual({ cellar: [true, false, false], library: [true, false, false] });
    expect(s.stickers).toEqual(['big_mop']);
    expect([s.friends, s.lifts, s.flame, s.bossTries, s.littleFlame]).toEqual([[], [], { colour: 'orange', size: 0 }, {}, undefined]);
    // Relighting the Lantern means every floor's end was reached; going twice changes nothing
    const lit = towerV2({ ...old, lanternLit: true });
    expect(Object.keys(lit.stars)).toEqual(['cellar', 'library', 'greenhouse', 'loft']);
    expect(towerV2(lit)).toEqual(lit);
  });

  it('mends broken new fields, and keeps the ones it does not know the names of', () => {
    const p = addPlayer('Mia', 'fox');
    p.games.tower = {
      stars: { cellar: [true, 'yes'], moon: [true, true, true] }, lanternStars: { library: [2, 0, 0, 7, 'x'] }, friends: ['lou', 'lou', 5], lifts: ['loft', 'moon'],
      flame: { colour: 'black', size: 99 }, bossTries: { big_mop: -2, tick_tock: 40, x: 'no' }, littleFlame: 'on',
    } as unknown as Record<string, unknown>;
    expect(towerSave(p)).toMatchObject({
      stars: { cellar: [true, false, false] }, lanternStars: { library: [0, 2] }, friends: ['lou'], lifts: ['loft'],
      flame: { colour: 'orange', size: 4 }, bossTries: { big_mop: 0, tick_tock: 9 },
    });
    expect(towerSave(p).littleFlame).toBeUndefined();
    expect(Object.keys(towerSave(p).stars)).toEqual(['cellar']);
  });

  it('spends embers on upgrades and hats, and only once each', () => {
    const s = towerSave(addPlayer('Mia', 'fox'));
    expect(buyUpgrade(s, 'hearts')).toBe(false);
    s.embers = 100;
    expect(upgradeCost(s, 'hearts')).toBe(20);
    expect(buyUpgrade(s, 'hearts')).toBe(true);
    expect(upgradeCost(s, 'hearts')).toBe(45);
    expect(buyUpgrade(s, 'hearts')).toBe(true);
    expect(upgradeCost(s, 'hearts')).toBeNull();
    expect(buyUpgrade(s, 'hearts')).toBe(false);
    expect(s.embers).toBe(35);
    expect(buyHat(s, 'bow')).toBe(true);
    expect(s.hat).toBe('bow');
    expect(buyHat(s, 'bow')).toBe(true); // tap again to take it off, free
    expect(s.hat).toBeNull();
    expect(s.embers).toBe(25);
  });

  it('assist adds two hearts, upgrades add more', () => {
    const s = towerSave(addPlayer('Mia', 'fox'));
    expect(startHearts(s, false)).toBe(3);
    expect(startHearts(s, true)).toBe(5);
    s.upgrades.hearts = 2;
    expect(startHearts(s, true)).toBe(7);
  });

  it('daily scores rank floors first, then rooms, then embers', () => {
    expect(dailyScore(2, 1, 0, false)).toBeGreaterThan(dailyScore(1, 9, 99, false));
    expect(dailyScore(3, 20, 50, true)).toBeGreaterThan(dailyScore(3, 20, 50, false));
  });
});

describe('how a climb is scored', () => {
  it('every floor counts for more than the one below, and the Lantern for most', () => {
    const lost = FLOORS.map((_, i) => climbResult(i + 1, false).reached), won = climbResult(FLOORS.length + 1, true).reached;
    expect(lost).toEqual(FLOORS.map((_, i) => i + 1));
    expect(won).toBe(FLOORS.length + 1);
    const daily = FLOORS.map((_, i) => dailyScore(climbResult(i + 1, false).reached, 0, 0, false));
    for (let i = 1; i < daily.length; i++) expect(daily[i]).toBeGreaterThan(daily[i - 1]);
  });

  it('gives a star for any climb, two from half way up and three for the Lantern', () => {
    expect(FLOORS.map((_, i) => climbResult(i + 1, false).stars)).toEqual([1, 2, 2, 2]);
    expect(climbResult(FLOORS.length + 1, true).stars).toBe(3);
  });
});

describe('Tumbledown Tower in the village', () => {
  beforeEach(() => initState(mem()));

  it('the Crooked Tower is open and every tower unlock has a place', () => {
    expect(BUILDINGS.find((b) => b.id === 'tower')?.built).toBe(true);
    expect(GAMES.some((g) => g.id === 'tower')).toBe(true);
    for (const u of UNLOCKS.filter((u) => u.game === 'tower')) expect(SPOTS[u.spot]).toBeDefined();
  });

  it('lanterns, the two stalls and the lighthouse unlock from game events', () => {
    const p = addPlayer('Mia', 'fox');
    const got = () => town.checkUnlocks(p).map((u) => u.id).sort();
    town.report({ game: 'tower', event: 'floor_reached', data: { floor: 2 } }, p);
    expect(got()).toEqual(['tower_lanterns_1']);
    town.report({ game: 'tower', event: 'boss_beaten', data: { boss: 'big_mop' } }, p);
    expect(got()).toEqual(['tower_teacup_stall']);
    town.report({ game: 'tower', event: 'floor_reached', data: { floor: 3 } }, p);
    town.report({ game: 'tower', event: 'boss_beaten', data: { boss: 'tick_tock' } }, p);
    town.report({ game: 'tower', event: 'great_lantern_lit' }, p);
    expect(got()).toEqual(['tower_bramble_stall', 'tower_lanterns_2', 'tower_lighthouse']);
  });

  it('has a highest-floor board, a today-only Daily Tower board, trophies and the Tower Climber badge', () => {
    const boards = BOARDS.filter((b) => b.game === 'tower');
    expect(boards.map((b) => b.board)).toEqual(['highest-floor', 'daily', 'little-climb', 'climb-time', 'big_mop-time']);
    expect(TROPHIES.filter((t) => t.game === 'tower')).toHaveLength(5);
    const p = addPlayer('Mia', 'fox');
    const yesterday = new Date(Date.now() - 2 * 864e5).toISOString();
    p.scores.push({ game: 'tower', board: 'daily', value: 9000, lowerIsBetter: false, assist: true, date: yesterday });
    const daily = boards.find((b) => b.board === 'daily')!;
    expect(familyTop([p], daily)).toHaveLength(0);
    p.scores.push({ game: 'tower', board: 'daily', value: 1200, lowerIsBetter: false, assist: true, date: new Date().toISOString() });
    expect(familyTop([p], daily)[0].entry.value).toBe(1200);
    p.scores.push({ game: 'tower', board: 'highest-floor', value: 3, lowerIsBetter: false, assist: true, date: new Date().toISOString() });
    expect(BADGES.find((b) => b.id === 'climber')!.score(p, new Date(Date.now() - 864e5))).toBe(3);
  });

  it('gives Little Flame one more heart, on by itself only for Easy', () => {
    const p = addPlayer('Mia', 'fox'), s = towerSave(p);
    expect([startHearts(s, false), startHearts(s, false, true), startHearts(s, true, true)]).toEqual([3, 4, 6]);
  });
});

describe('the Little Climb', () => {
  it('is three floors of four rooms, one more on the second, with every room reachable', () => {
    for (let seed = 1; seed <= 400; seed++) for (let i = 0; i < LITTLE_CLIMB.floors; i++) {
      const f = genFloor(seed, i, LITTLE_CLIMB.size(i));
      expect(f.rooms.length, `seed ${seed} floor ${i}`).toBe(i === 1 ? 5 : 4);
      expect(f.rooms.filter((r) => r.kind === 'treasure' || r.kind === 'tea').length).toBe(i === 1 ? 1 : 0);
      expect(f.rooms[f.end].kind).toBe(['stairs', 'boss', 'stairs'][i]);
      const seen = new Set([f.start]), q = [f.start];
      while (q.length) for (const to of Object.values(f.rooms[q.pop()!].doors)) if (to !== undefined && !seen.has(to)) { seen.add(to); q.push(to); }
      expect(seen.size).toBe(f.rooms.length);
      expect(pathToEnd(f, f.start)).toBeTruthy();
      expect(Math.max(...f.rooms.map((r) => r.wave.length))).toBeLessThanOrEqual(4);
    }
  });
  it('is the same tower for the same seed, and leaves the big climb as it was', () => {
    expect(genFloor(7, 1, LITTLE_CLIMB.size(1))).toEqual(genFloor(7, 1, LITTLE_CLIMB.size(1)));
    for (let seed = 1; seed < 60; seed++) expect(genFloor(seed, 1).rooms.length).toBeGreaterThanOrEqual(6);
  });
  it('gives three stars for the little lantern', () => {
    expect([climbResult(1, false, 3).stars, climbResult(2, false, 3).stars, climbResult(4, true, 3).stars]).toEqual([1, 2, 3]);
  });
});

describe('walking to where a finger tapped', () => {
  const shelf = { solids: [{ kind: 'box' as const, x: 0, z: 0, hx: 3, hz: 0.5, r: 0 }] };
  it('goes straight there when nothing is in the way', () => { expect(wayTo({ x: -4, z: -3 }, { x: 4, z: -3 }, shelf)).toEqual([{ x: 4, z: -3 }]); });
  it('goes round furniture, never through it', () => {
    const way = [{ x: 0, z: 3 }, ...wayTo({ x: 0, z: 3 }, { x: 0, z: -3 }, shelf)];
    expect(way.length).toBeGreaterThan(2);
    expect(way.at(-1)).toEqual({ x: 0, z: -3 });
    for (let i = 1; i < way.length; i++) expect(clearLine(way[i - 1], way[i], shelf)).toBe(true);
  });
  it('stops beside furniture that was tapped', () => {
    const end = wayTo({ x: 0, z: 4 }, { x: 0, z: 0.2 }, shelf).at(-1)!;
    expect(roomFor(end.x, end.z, shelf)).toBe(true);
    expect(Math.hypot(end.x, end.z)).toBeLessThan(1.8);
  });
  it('knows a tap on a doorway, and only where there is a door', () => {
    expect([doorNear({ x: 0.5, z: -7 }, { n: 1 }), doorNear({ x: 0.5, z: -7 }, { e: 1 }), doorNear({ x: 10, z: 1 }, { e: 1 }), doorNear({ x: 0, z: 0 }, { n: 1 })]).toEqual(['n', null, 'e', null]);
  });
});

describe('bosses that are fair', () => {
  it('get a tenth sleepier each time they are tried, down to six tenths', () => {
    expect([0, 1, 2, 3, 4, 5, 9].map((n) => calmAfter(30, n))).toEqual([30, 27, 24, 21, 18, 18, 18]);
    expect(calmAfter(1, 9)).toBe(1);
  });
  it('have five pips and three phases', () => {
    expect([30, 25, 24, 18.1, 18, 12.1, 12, 1, 0].map((hp) => pipsLeft(hp, 30))).toEqual([5, 5, 4, 4, 3, 3, 2, 1, 0]);
    expect([5, 4, 3, 2, 1].map(phaseAt)).toEqual([1, 1, 2, 3, 3]);
  });
  it('always leave a gap in a ring at least two and a half Wicks wide, on the side away from the wall', () => {
    for (const [x, z, way] of [[0, -5, Math.PI / 2], [0, 5, -Math.PI / 2], [-8.5, 0, 0], [8.5, 0, Math.PI]]) {
      expect(wayIn({ x, z })).toBeCloseTo(way);
      for (const gap of [1.6, 2]) {
        const all = ringWithGap(12, way, gap), off = all.map((a) => Math.abs(Math.atan2(Math.sin(a - way), Math.cos(a - way))));
        expect(all).toHaveLength(12);
        expect(Math.min(...off)).toBeCloseTo(gap / 2);
        // Clear floor between the two bubbles either side, by the time the ring is 2.3 out
        expect(2 * 2.3 * Math.sin(gap / 2) - 2 * 0.3).toBeGreaterThanOrEqual(2.5 * 2 * WICK_R);
        // And no other gap to be fooled by
        const between = all.slice(1).map((a, i) => a - all[i]);
        expect(Math.max(...between)).toBeLessThan(0.5);
      }
    }
  });
});

describe('floor stars and Lantern Stars', () => {
  it('hides exactly three on every floor, in rooms Wick can get to', () => {
    for (let seed = 1; seed <= 500; seed++) for (const [i, size] of [[0], [1], [2], [3], [0, 0], [1, 1], [2, 2]] as [number, number?][]) {
      const f = genFloor(seed, i, size === undefined ? undefined : LITTLE_CLIMB.size(size));
      const with3 = f.rooms.filter((r) => r.star !== undefined);
      expect(with3.map((r) => r.star).sort(), `seed ${seed} floor ${i}`).toEqual([0, 1, 2]);
      expect(with3.every((r) => r.kind !== 'start' && r.kind !== 'boss' && (r.id === f.end || pathToEnd(f, r.id)))).toBe(true);
    }
  });
  it('puts them where Wick can stand, never under the stairs or in a doorway', () => {
    const solids = [{ kind: 'circle' as const, x: -6, z: -4, hx: 0, hz: 0, r: 0.7 }, { kind: 'box' as const, x: 5, z: 2, hx: 1.2, hz: 0.5, r: 0 }];
    for (let seed = 0; seed < 200; seed++) {
      const p = starSpot({ solids }, seed);
      expect(roomFor(p.x, p.z, { solids })).toBe(true);
      expect(Math.abs(p.x) < 2.6 && p.z < 1.4).toBe(false);
      expect(starSpot({ solids }, seed)).toEqual(p);
    }
    expect(starSpot({ solids: [] }, 1)).toBeTruthy();
  });
  it('are saved the moment they are won, once each, and a full page is told to the town once', () => {
    const p = addPlayer('Mia', 'fox'), save = towerSave(p), shown: unknown[] = [];
    const s = { save, profile: p, t: 0, later: [], run: { earned: [] }, hud: { floorStars: (have: boolean[], n: number) => shown.push([[...have], n]), say: () => undefined } } as unknown as Session;
    earn(s, 'cellar', 0); earn(s, 'cellar', 0); earn(s, 'cellar', 2);
    expect(towerSave(p).stars.cellar).toEqual([true, false, true]);
    expect(p.town.stats.tower?.floor_page_done).toBeUndefined();
    earn(s, 'cellar', 1); earn(s, 'cellar', 1);
    expect(p.town.stats.tower?.floor_page_done).toBe(1);
    expect(shown).toHaveLength(3);
    expect(s.run!.earned).toHaveLength(3);
  });
  it('knows a puff party', () => {
    expect([lately([1, 2, 2.9], 3, 2), lately([0.5, 2, 2.9], 3, 2)]).toEqual([3, 2]);
  });
});
