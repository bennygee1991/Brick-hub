// @vitest-environment jsdom
/** Turbo Town and Brick Town: races open things in the village, fill the boards, and pay for stars once. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BOARDS, personalBest, TROPHIES, trophiesOf } from '../src/core/leaderboards';
import { addPlayer, choosePlayer } from '../src/core/profiles';
import { bestScore } from '../src/core/rewards';
import { activePlayer } from '../src/core/state';
import { town } from '../src/core/town';
import type { Profile } from '../src/core/types';
import { CHALLENGES } from '../src/core/weekly';
import { hubLink, starsFor, VISIT_COINS } from '../src/games/turbo/hubLink';

vi.mock('../src/games/turbo/town/freeRoam', () => ({ openTown: (_el: HTMLElement, o: unknown) => { (globalThis as Record<string, unknown>).__town = o; return () => {}; } }));
vi.mock('../src/games/turbo/race/testDrive', () => ({ openRace: () => () => {} }));

let p: Profile;
beforeEach(() => { localStorage.clear(); choosePlayer(addPlayer('Test', 'robot').id); p = activePlayer()!; });
afterEach(() => { vi.restoreAllMocks(); });

describe('the link to Brick Town', () => {
  it('a finished race puts the track round the town; wins and cups open the rest', () => {
    const hub = hubLink(p);
    hub.carChosen();
    expect(town.checkUnlocks(p).map((u) => u.id)).toEqual(['turbo_my_car']);
    hub.raceFinished({ track: 'sunny', layout: 'standard', lap: 31.2346, place: 4 });
    expect(town.checkUnlocks(p).map((u) => u.id)).toEqual(['turbo_track_loop']);
    hub.raceFinished({ track: 'sunny', layout: 'standard', lap: 30.1, place: 1 });
    expect(town.checkUnlocks(p).map((u) => u.id)).toEqual(['turbo_rival_1']);
    hub.cupWon('sunshine', 'bronze');
    expect(town.checkUnlocks(p).map((u) => u.id)).toEqual(['turbo_cup_statue']);
    expect(trophiesOf(p).map((t) => t.id)).toEqual(expect.arrayContaining(['turbo_car', 'turbo_win', 'turbo_cup']));
    expect(TROPHIES.filter((t) => t.game === 'turbo')).toHaveLength(4);
  });
  it('keeps the best lap for each circuit, on the standard layout only', () => {
    const hub = hubLink(p);
    for (const [layout, lap] of [['standard', 31.2346], ['standard', 33], ['short', 12]] as const) hub.raceFinished({ track: 'harbour', layout, lap, place: 2 });
    const board = BOARDS.find((b) => b.board === 'turbo-harbour-lap')!;
    expect(personalBest(p, board)!.value).toBe(31.235);
    hub.cupWon('wild', 'gold'); hub.cupWon('wild', 'gold');
    expect(bestScore(p, 'turbo', 'turbo-cup-wins')!.value).toBe(2);
    // Every weekly challenge is about a board that still exists
    for (const c of CHALLENGES.filter((x) => x.game === 'turbo')) expect(BOARDS.some((b) => b.board === c.board), c.id).toBe(true);
  });
  it('always gives a star for finishing, and pays a coin a star, up to fifteen, once', () => {
    expect([1, 2, 3, 4, 6].map((place) => starsFor({ place }))).toEqual([3, 2, 2, 1, 1]);
    expect((['gold', 'silver', 'bronze', 'finished'] as const).map((medal) => starsFor({ medal: medal as never }))).toEqual([3, 2, 1, 1]);
    const hub = hubLink(p);
    expect(hub.trip()).toBeNull();
    hub.raceFinished({ track: 'sunny', layout: 'short', lap: 20, place: 5 });
    expect(hub.trip()).toEqual({ stars: 1, coins: 1, headline: 'Good driving!' });
    expect(hub.trip()).toBeNull();
    for (let i = 0; i < 7; i++) hub.raceFinished({ track: 'sunny', layout: 'short', lap: 20, place: 1 });
    expect(hub.trip()).toEqual({ stars: 3, coins: VISIT_COINS, headline: 'Brilliant driving!' });
  });
  it('tells Brick Town once about a car from before', () => {
    const hub = hubLink(p);
    hub.alreadyHasCar(); hub.alreadyHasCar();
    expect(town.count('turbo', 'car_built', p)).toBe(1);
  });
});

describe('leaving Turbo Town', () => {
  const play = async (viewOnly = false) => {
    const game = (await import('../src/games/turbo/townGame')).default;
    const ctx = { assist: false, viewOnly, finish: vi.fn(), exit: vi.fn(), menu: vi.fn(), setMenuExtras: vi.fn() };
    await game.start(document.createElement('div'), p, ctx as never);
    return { game, ctx, o: (globalThis as Record<string, unknown>).__town as { hub?: ReturnType<typeof hubLink>; onExit(): void } };
  };
  it('just goes when nothing was finished, and shows the results card once when something was', async () => {
    const { game, ctx, o } = await play();
    expect(game.leaving!()).toBe(false);
    o.onExit();
    expect(ctx.exit).toHaveBeenCalledTimes(1);
    o.hub!.raceFinished({ track: 'sunny', layout: 'standard', lap: 30, place: 2 });
    expect(game.leaving!()).toBe(true);
    expect(ctx.finish).toHaveBeenCalledWith({ stars: 2, coins: 2, headline: 'Good driving!' }, expect.anything());
    const had = p.coins;
    game.stop();
    expect(p.coins).toBe(had);
  });
  it('still pays when time runs out, and touches nothing when only looking', async () => {
    const a = await play(), had = p.coins;
    a.o.hub!.raceFinished({ track: 'sunny', layout: 'standard', lap: 30, place: 1 });
    a.game.stop();
    expect(p.coins).toBe(had + 3);
    const b = await play(true);
    expect(b.o.hub).toBeUndefined();
    b.game.stop();
  });
});
