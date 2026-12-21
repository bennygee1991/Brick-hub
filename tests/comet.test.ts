import { beforeEach, describe, expect, it } from 'vitest';
import { JOBS, PLANET_NAMES, jobStars, openJobs } from '../src/games/comet/jobs';
import { introLine } from '../src/games/comet/lines';
import { cometSave, legacyPatrolBest, recordJob } from '../src/games/comet/progress';
import { flyStats, shipById } from '../src/games/comet/economy/rules';
import { addPlayer } from '../src/core/profiles';
import { migrateV1, type Store } from '../src/core/save';
import { initState } from '../src/core/state';
import { town } from '../src/core/town';
import { BADGES, BOARDS, TROPHIES } from '../src/core/leaderboards';
import { UNLOCKS } from '../src/town/unlocks';
import { BUILDINGS, SPOTS } from '../src/town/buildings';

const mem = (): Store => { const d: Record<string, string> = {}; return { getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; } }; };

describe('Comet Couriers jobs', () => {
  it('has 18 numbered jobs over 3 planets, with every job kind', () => {
    expect(JOBS).toHaveLength(18);
    expect(JOBS.map((j) => j.n)).toEqual(Array.from({ length: 18 }, (_, i) => i + 1));
    expect(new Set(JOBS.flatMap((j) => [j.from, j.to]))).toEqual(new Set(['jellybean', 'hootle', 'fizz']));
    for (const k of ['deliver', 'race', 'tow', 'magpie', 'post', 'nest']) expect(JOBS.some((j) => j.kind === k)).toBe(true);
    expect(new Set(JOBS.filter((j) => j.kind === 'race').map((j) => j.course))).toEqual(new Set(['jellybean', 'hootle', 'fizz']));
  });

  it('names the right planet in the very first line', () => {
    expect(introLine()).toContain(PLANET_NAMES[JOBS[0].to]);
    for (const [id, name] of Object.entries(PLANET_NAMES)) if (id !== JOBS[0].to) expect(introLine()).not.toContain(name);
  });

  it('gives stars by time, or by place in a race', () => {
    const cake = JOBS[0];
    expect(jobStars(cake, cake.par[0])).toBe(3);
    expect(jobStars(cake, cake.par[1])).toBe(2);
    expect(jobStars(cake, 999)).toBe(1);
    const race = JOBS.find((j) => j.kind === 'race')!;
    expect([1, 2, 3].map((p) => jobStars(race, 10, p))).toEqual([3, 2, 1]);
  });

  it('opens jobs one at a time', () => {
    expect(openJobs({}).map((j) => j.id)).toEqual(['cake']);
    expect(openJobs({ cake: 1 }).map((j) => j.id)).toEqual(['cake', 'race_jelly']);
    expect(openJobs(Object.fromEntries(JOBS.map((j) => [j.id, 3])))).toHaveLength(18);
  });
});

describe('the ship and its save', () => {
  beforeEach(() => initState(mem()));

  it('only pays stars for beating your best', () => {
    const s = cometSave(addPlayer('Mia', 'fox'));
    expect(recordJob(s, 'cake', 2)).toBe(2);
    expect(recordJob(s, 'cake', 1)).toBe(0);
    expect(recordJob(s, 'cake', 3)).toBe(1);
    expect(s.stars).toBe(3);
    expect(s.done.cake).toBe(3);
  });

  it('keeps the old star upgrades in the save, for bringing over to the Little Dipper', () => {
    const s = cometSave(addPlayer('Mia', 'fox'));
    expect(s.upgrades).toEqual({ engine: 1, cargo: 1, beam: 1 });
    const dipper = shipById('dipper')!;
    expect(flyStats(dipper, { engine: 3, cargo: 1, beam: 1 }).speed).toBeGreaterThan(flyStats(dipper, s.upgrades).speed);
  });

  it('mends a broken save', () => {
    const p = addPlayer('Mia', 'fox');
    p.games.comet = { ship: 'rocket', stars: -4 } as unknown as Record<string, unknown>;
    const s = cometSave(p);
    expect(s.ship.colour).toMatch(/^#/);
    expect(s.stars).toBe(0);
    expect(s.upgrades).toEqual({ engine: 1, cargo: 1, beam: 1 });
  });

  it('remembers the old Star Patrol high score', () => {
    const save = migrateV1({ players: [{ name: 'Mia', scores: { starPatrol: 4200 } }] });
    expect(legacyPatrolBest(save.players[0])).toBe(4200);
  });
});

describe('Comet Couriers in the village', () => {
  beforeEach(() => initState(mem()));

  it('the launch pad is open and every unlock has a place', () => {
    expect(BUILDINGS.find((b) => b.id === 'launchpad')?.built).toBe(true);
    for (const u of UNLOCKS.filter((u) => u.game === 'comet')) expect(SPOTS[u.spot]).toBeDefined();
  });

  it('planets, post rockets, the ship and the nest unlock from game events', () => {
    const p = addPlayer('Mia', 'fox');
    const got = () => town.checkUnlocks(p).map((u) => u.id);
    town.report({ game: 'comet', event: 'planet_visited' }, p);
    expect(got()).toEqual(['comet_moon_jellybean']);
    town.report({ game: 'comet', event: 'planet_visited' }, p);
    town.report({ game: 'comet', event: 'planet_visited' }, p);
    town.report({ game: 'comet', event: 'ship_painted' }, p);
    for (let i = 0; i < 5; i++) town.report({ game: 'comet', event: 'delivery_done' }, p);
    town.report({ game: 'comet', event: 'magpie_nest_found' }, p);
    expect(got().sort()).toEqual(['comet_magpie_nest', 'comet_moon_fizz', 'comet_moon_hootle', 'comet_post_rockets', 'comet_ship']);
  });

  it('has Town Hall boards, trophies and the Star Pilot badge', () => {
    const boards = BOARDS.filter((b) => b.game === 'comet').map((b) => b.board);
    expect(boards).toEqual(['deliveries', 'jellybean-rings', 'hootle-rings', 'fizz-rings', 'patrol']);
    expect(TROPHIES.filter((t) => t.game === 'comet')).toHaveLength(4);
    const p = addPlayer('Mia', 'fox');
    p.scores.push({ game: 'comet', board: 'patrol', value: 5000, lowerIsBetter: false, assist: true, date: new Date().toISOString() });
    expect(BADGES.find((b) => b.id === 'pilot')!.score(p, new Date(Date.now() - 864e5))).toBe(5000);
  });
});
