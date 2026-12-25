import { beforeEach, describe, expect, it } from 'vitest';
import { boardDay, boardJobs, boardStars, type BoardPlace } from '../src/games/comet/board';
import { BASE_HANDLING, Flyer } from '../src/games/comet/flight';
import { cometSave } from '../src/games/comet/progress';
import { flyStats, shipById } from '../src/games/comet/economy/rules';
import { addPlayer } from '../src/core/profiles';
import { initState } from '../src/core/state';
import type { Store } from '../src/core/save';

const mem = (): Store => { const d: Record<string, string> = {}; return { getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; } }; };
const PLACES: BoardPlace[] = [{ id: 'jellybean', x: 0, z: 10 }, { id: 'hootle', x: 160, z: -140 }, { id: 'fizz', x: -180, z: -125 }];
const go = { turn: 0, throttle: 1, boost: false };
const coast = { turn: 0, throttle: 0, boost: false };
const brake = { turn: 0, throttle: -1, boost: false };
const run = (f: Flyer, c: typeof go, secs: number) => { for (let i = 0; i < secs * 60; i++) f.step(c, 1 / 60); };

describe('Comet flight: Flight Assist and Pilot mode', () => {
  it('Flight Assist cruises forward on its own, as the game always did', () => {
    const f = new Flyer(null, 26, 46);
    f.place(0, 0, 0);
    run(f, coast, 3);
    expect(f.speed).toBeGreaterThan(24);
    expect(f.z).toBeGreaterThan(40);
    expect(f.slide).toBeLessThan(0.05);
  });

  it('Pilot mode starts still, speeds up with Go and keeps coasting when you let go', () => {
    const f = new Flyer(null, 26, 46);
    f.pilot = true;
    f.place(0, 0, 0);
    expect(f.speed).toBe(0);
    run(f, coast, 1);
    expect(f.z).toBeCloseTo(0, 5);
    run(f, go, 2);
    const v = f.speed;
    expect(v).toBeGreaterThan(30);
    run(f, coast, 2);
    expect(f.speed).toBeCloseTo(v, 0);
    run(f, brake, 3);
    expect(f.speed).toBe(0);
  });

  it('Pilot mode slides sideways in a turn; Flight Assist hardly does', () => {
    const turn = { turn: 1, throttle: 0, boost: false };
    const a = new Flyer(null, 26, 46); a.place(0, 0, 0); run(a, coast, 2); run(a, turn, 0.5);
    const b = new Flyer(null, 26, 46); b.pilot = true; b.place(0, 0, 0); run(b, go, 2); run(b, turn, 0.5);
    expect(b.slide).toBeGreaterThan(0.3);
    expect(a.slide).toBeLessThan(0.15);
  });

  it('a better engine picks up speed faster', () => {
    const handling = (engine: 1 | 2 | 3) => { const f = flyStats(shipById('dipper')!, { engine, cargo: 1, beam: 1 }); return { accel: f.accel, turn: f.turn, grip: f.grip }; };
    expect(handling(1)).toEqual(BASE_HANDLING);
    const slow = new Flyer(null, 26, 46); slow.pilot = true; slow.place(0, 0, 0); run(slow, go, 0.5);
    const fast = new Flyer(null, 26, 46); fast.pilot = true; fast.handling = handling(3); fast.place(0, 0, 0); run(fast, go, 0.5);
    expect(fast.speed).toBeGreaterThan(slow.speed);
  });
});

describe('Comet job board', () => {
  it('gives four jobs a day, the same all day, between two different places', () => {
    const a = boardJobs('2026-12-11', PLACES), b = boardJobs('2026-12-11', PLACES);
    expect(a).toHaveLength(4);
    expect(a).toEqual(b);
    for (const j of a) {
      expect(j.from).not.toBe(j.to);
      expect(j.par[0]).toBeLessThan(j.par[1]);
      expect(j.board).toBe(true);
      expect(j.id.startsWith('board-2026-12-11-')).toBe(true);
    }
    expect(new Set(a.map((j) => j.id)).size).toBe(4);
  });

  it('changes from day to day, with at most one big (2-box) job', () => {
    const days = ['2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15'];
    const titles = days.map((d) => boardJobs(d, PLACES).map((j) => j.title).join('|'));
    expect(new Set(titles).size).toBeGreaterThan(3);
    for (let i = 1; i <= 60; i++) {
      const jobs = boardJobs(`2027-01-${i}`, PLACES);
      expect(jobs).toHaveLength(4);
      expect(jobs.filter((j) => j.size === 2).length).toBeLessThanOrEqual(1);
      expect(jobs.filter((j) => j.tag === 'rush').length).toBeLessThanOrEqual(1);
    }
  });

  it('pays stars by time, with a bonus for rush jobs and fewer for bumped fragile cargo', () => {
    const [j] = boardJobs('2026-12-11', PLACES);
    const std = { ...j, tag: 'standard' as const }, rush = { ...j, tag: 'rush' as const }, fr = { ...j, tag: 'fragile' as const };
    expect(boardStars(std, j.par[0] - 1, 0)).toBe(3);
    expect(boardStars(std, j.par[1] + 1, 0)).toBe(1);
    expect(boardStars(rush, j.par[0] - 1, 0)).toBe(4);
    expect(boardStars(fr, j.par[0] - 1, 1)).toBe(2);
    expect(boardStars(fr, j.par[1] + 1, 5)).toBe(1);
  });

  it('names the day from the local date', () => {
    expect(boardDay(new Date(2026, 11, 1))).toBe('2026-12-01');
  });
});

describe('Comet save: flying settings and board', () => {
  beforeEach(() => initState(mem()));

  it('old saves get Flight Assist, normal steering and an empty board', () => {
    const p = addPlayer('Mia', 'fox');
    p.games.comet = { stars: 5, done: { cake: 3 } } as unknown as Record<string, unknown>;
    const s = cometSave(p);
    expect(s.flight).toEqual({ pilot: false, sens: 'normal', talk: true });
    expect(s.board).toEqual({ day: '', done: [] });
    expect(s.stars).toBe(5);
  });

  it("keeps each child's own settings, and mends bad ones", () => {
    const a = addPlayer('Ebony', 'fox'), b = addPlayer('Ezra', 'robot');
    a.games.comet = { flight: { pilot: true, sens: 'quick', talk: false } } as unknown as Record<string, unknown>;
    b.games.comet = { flight: { pilot: 'yes', sens: 'turbo' }, board: { day: 3 } } as unknown as Record<string, unknown>;
    expect(cometSave(a).flight).toEqual({ pilot: true, sens: 'quick', talk: false });
    expect(cometSave(b).flight).toEqual({ pilot: false, sens: 'normal', talk: true });
    expect(cometSave(b).board).toEqual({ day: '', done: [] });
  });
});

describe('Comet galaxy: Star Lanes and saves', () => {
  beforeEach(() => initState(mem()));

  it('finds the way between regions through Comet Central', async () => {
    const { nextHop, LANES } = await import('../src/games/comet/regions');
    expect(nextHop('sparkle', 'central')).toBe('central');
    expect(nextHop('sparkle', 'bloom')).toBe('central');
    expect(nextHop('central', 'bloom')).toBe('bloom');
    expect(nextHop('bloom', 'sparkle')).toBe('central');
    expect(nextHop('bloom', 'bloom')).toBeNull();
    // Every lane joins two different regions, both ways
    for (const [a, b] of LANES) { expect(a).not.toBe(b); expect(nextHop(a, b)).toBe(b); expect(nextHop(b, a)).toBe(a); }
  });

  it('keeps regions visited and finds per child, and mends bad ones', () => {
    const a = addPlayer('Ebony', 'fox'), b = addPlayer('Ezra', 'robot');
    a.games.comet = { regions: ['central'], finds: ['bloom:flower', 7] } as unknown as Record<string, unknown>;
    b.games.comet = { regions: 'all', finds: null } as unknown as Record<string, unknown>;
    expect(cometSave(a).regions).toEqual(['central']);
    expect(cometSave(a).finds).toEqual(['bloom:flower']);
    expect(cometSave(b).regions).toEqual([]);
    expect(cometSave(b).finds).toEqual([]);
  });

  it("the player's ship only moves while Go is held, and glides to a stop", () => {
    const f = new Flyer(null, 26, 46);
    f.holdToGo = true;
    f.place(0, 0, 0);
    expect(f.speed).toBe(0);
    run(f, { turn: 0, throttle: 0, boost: false }, 2);
    expect(Math.hypot(f.x, f.z)).toBe(0);
    run(f, { turn: 0, throttle: 1, boost: false }, 2);
    expect(f.speed).toBeGreaterThan(26);
    run(f, { turn: 0, throttle: 0, boost: false }, 3);
    expect(f.speed).toBe(0);
    run(f, { turn: 0, throttle: 1, boost: false }, 2);
    run(f, { turn: 0, throttle: -1, boost: false }, 1.6);
    expect(f.speed).toBe(0);
  });
});
