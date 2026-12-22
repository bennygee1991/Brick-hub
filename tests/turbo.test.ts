import { beforeEach, describe, expect, it } from 'vitest';
import { carStats, defaultCar, isCar, migrateLegacyCar, statBars } from '../src/games/turbo/car';
import { kickerHeight } from '../src/games/turbo/island';
import { turboSave } from '../src/games/turbo/progress';
import { addPlayer, choosePlayer } from '../src/core/profiles';
import { migrateV1, type Store } from '../src/core/save';
import { activePlayer, initState } from '../src/core/state';
import { town } from '../src/core/town';
import { TRACKS } from '../src/games/turbo/world/tracks';
import { BOARDS, TROPHIES, TURBO_CIRCUITS } from '../src/core/leaderboards';

const mem = (): Store => { const d: Record<string, string> = {}; return { getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; } }; };

describe('carrying the old car over', () => {
  it('maps every old garage part', () => {
    expect(migrateLegacyCar({ color: 'blue', style: 'monster truck', spoiler: true, engine: 'v8', wheels: 'offroad', sticker: '🔥', number: 12 })).toEqual({
      colour: '#3A86FF', body: 'truck', spoiler: 'small', engine: 'rocket', wheels: 'mud', sticker: 'flame', number: 12, horn: 'beep', colour2: '#FBFBF8', pattern: 'none',
    });
  });

  it('reads hex and number colours, numbered levels and nested parts', () => {
    const c = migrateLegacyCar({ paint: 0x8b5cf6, parts: { body: 2, spoiler: 3, engine: 1, tyres: 'snow', decal: { id: 'heart' } } });
    expect(c).toMatchObject({ colour: '#8B5CF6', body: 'muscle', spoiler: 'wing', engine: 'zippy', wheels: 'snow', sticker: 'heart' });
    expect(migrateLegacyCar({ colour: '#f2a' }).colour).toBe('#FF22AA');
  });

  it('falls back to the defaults for junk, never crashes', () => {
    expect(migrateLegacyCar(null, '#FFC93C')).toEqual(defaultCar('#FFC93C'));
    const c = migrateLegacyCar({ body: 'spaceship', wheels: 42, number: -3 });
    expect(isCar(c)).toBe(true);
    expect(c.number).toBe(7);
  });

  it('finds the car in the old save whichever way it was stored', () => {
    const shared = migrateV1({ players: [{ name: 'Mia' }], car: { color: 'red' } });
    expect(shared.players[0].games.turbo).toEqual({ legacyCar: { color: 'red' } });
    const byName = migrateV1({ players: [{ name: 'Mia' }, { name: 'Leo' }], cars: { Leo: { body: 'buggy' } } });
    expect(byName.players[0].games.turbo).toBeUndefined();
    expect(byName.players[1].games.turbo).toEqual({ legacyCar: { body: 'buggy' } });
    const byIndex = migrateV1({ players: [{ name: 'Mia' }], garages: [{ engine: 'rocket' }] });
    expect(byIndex.players[0].games.turbo).toEqual({ legacyCar: { engine: 'rocket' } });
  });

  it('the Turbo Town save builds the car from the legacy one and marks it carried over', () => {
    initState(mem());
    const p = addPlayer('Mia', 'fox');
    choosePlayer(p.id);
    const me = activePlayer()!;
    me.games.turbo = { legacyCar: { color: 'green', wing: 'big' } };
    const s = turboSave(me);
    expect(s.car).toMatchObject({ colour: '#8AC926', spoiler: 'big' });
    expect(s.carriedOver).toBeTruthy();
    expect(s.built).toBe(true);
    // A second load keeps it as it is
    s.car.colour = '#E8443A';
    expect(turboSave(me).car.colour).toBe('#E8443A');
  });
});

describe('car parts change how it drives', () => {
  it('mud tyres beat road tyres in the mud, and lose a little on tarmac', () => {
    const road = defaultCar(), mud = { ...defaultCar(), wheels: 'mud' as const };
    expect(carStats(mud, 'mud').grip).toBeGreaterThan(carStats(road, 'mud').grip);
    expect(carStats(mud, 'tarmac').speed).toBeLessThan(carStats(road, 'tarmac').speed);
  });

  it('a big wing adds grip, the rocket adds top speed', () => {
    const base = defaultCar();
    expect(carStats({ ...base, spoiler: 'wing' }).grip).toBeGreaterThan(carStats({ ...base, spoiler: 'none' }).grip);
    expect(carStats({ ...base, engine: 'rocket' }).speed).toBeGreaterThan(carStats({ ...base, engine: 'zippy' }).speed);
    expect(carStats({ ...base, engine: 'zippy' }).accel).toBeGreaterThan(carStats({ ...base, engine: 'rocket' }).accel);
  });

  it('stat bars stay between 1 and 5 for every combination', () => {
    for (const body of ['racer', 'buggy', 'muscle'] as const) for (const spoiler of ['none', 'small', 'big', 'wing'] as const)
      for (const engine of ['zippy', 'turbo', 'rocket'] as const) for (const wheels of ['road', 'mud', 'snow'] as const) {
        const b = statBars({ ...defaultCar(), body, spoiler, engine, wheels });
        for (const v of Object.values(b)) { expect(v).toBeGreaterThanOrEqual(1); expect(v).toBeLessThanOrEqual(5); }
      }
  });
});

describe('jumps', () => {
  it('kickers start and end flush with the road and peak at the lip', () => {
    expect(kickerHeight(0)).toBe(0);
    expect(kickerHeight(1)).toBe(0);
    expect(kickerHeight(0.72)).toBeCloseTo(1);
    // Steepest just before the lip, so a fast car takes off
    expect(kickerHeight(0.72) - kickerHeight(0.7)).toBeGreaterThan(kickerHeight(0.12) - kickerHeight(0.1));
  });
});

describe('Turbo Town in the village', () => {
  beforeEach(() => { initState(mem()); choosePlayer(addPlayer('Mia', 'fox').id); });

  it('race wins, Cups and chases unlock their village pieces', () => {
    town.report({ game: 'turbo', event: 'car_built' });
    expect(town.checkUnlocks().map((u) => u.id)).toEqual(['turbo_my_car']);
    for (let i = 0; i < 3; i++) { town.report({ game: 'turbo', event: 'race_finished' }); town.report({ game: 'turbo', event: 'race_won' }); }
    expect(town.checkUnlocks().map((u) => u.id)).toEqual(['turbo_track_loop', 'turbo_rival_1', 'turbo_rival_2', 'turbo_rival_3']);
    town.report({ game: 'turbo', event: 'cup_won' });
    expect(town.checkUnlocks().map((u) => u.id)).toEqual(['turbo_cup_statue']);
    for (let i = 0; i < 3; i++) town.report({ game: 'turbo', event: 'chase_won' });
    expect(town.checkUnlocks().map((u) => u.id)).toEqual(['turbo_doughnut_stall']);
  });

  it('has its boards and trophies', () => {
    expect(BOARDS.filter((b) => b.game === 'turbo').map((b) => b.board)).toEqual([...TRACKS.map((t) => `turbo-${t.id}-lap`), 'turbo-cup-wins', 'turbo-chase', 'turbo-spanners']);
    expect(TURBO_CIRCUITS).toEqual(TRACKS.map((t) => [t.id, t.name]));
    const p = activePlayer()!;
    p.town.stats.turbo = { car_built: 1, race_won: 1 };
    expect(TROPHIES.filter((t) => t.game === 'turbo' && t.when(p)).map((t) => t.id)).toEqual(['turbo_car', 'turbo_win']);
  });
});

describe('the new car bodies', () => {
  it('every closed body has wheel arches that clear its tyres', async () => {
    const { SPECS, archRadius } = await import('../src/games/turbo/carModel');
    for (const [id, s] of Object.entries(SPECS)) {
      if (s.outside) continue;
      for (const z of [s.zf, s.zr]) expect(archRadius(s, z) - 0.04, `${id} at ${z}`).toBeGreaterThanOrEqual(s.wr + 0.01);
    }
  });
  it('every body, pattern and part has drive stats in range', async () => {
    const { BODIES, PATTERNS } = await import('../src/games/turbo/car');
    for (const body of Object.keys(BODIES) as (keyof typeof BODIES)[]) for (const pattern of Object.keys(PATTERNS) as (keyof typeof PATTERNS)[]) {
      const b = statBars({ ...defaultCar(), body, pattern });
      for (const v of Object.values(b)) { expect(v).toBeGreaterThanOrEqual(1); expect(v).toBeLessThanOrEqual(5); }
    }
  });
});
