import { beforeEach, describe, expect, it } from 'vitest';
import { championTable, familyTop, headToHead, BOARDS, trophiesOf, weeklyBadges } from '../src/core/leaderboards';
import { addPlayer, choosePlayer } from '../src/core/profiles';
import { addScore, logPlay } from '../src/core/rewards';
import { getSave, initState } from '../src/core/state';
import { addExtra, secondsLeft, timeUp } from '../src/core/timelimit';
import type { Store } from '../src/core/save';
import type { Profile } from '../src/core/types';
import { daylight } from '../src/hub/daynight';
import { PRIZES } from '../src/homework/arcade/prizes';
import { ARCADE_PIECES, buy, DECO_SPOTS, freeSpots, moveItem, normaliseItemId, placePrizes, placeUnplaced } from '../src/town/shop';
import { BUILDINGS, buildingForGame, houseOf } from '../src/town/buildings';
import { GAMES } from '../src/core/game';

const mem = (): Store => { const d: Record<string, string> = {}; return { getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; } }; };
let mia: Profile, leo: Profile;

beforeEach(() => {
  initState(mem());
  mia = addPlayer('Mia', 'fox');
  leo = addPlayer('Leo', 'panda');
  choosePlayer(mia.id);
});

describe('Town Hall boards', () => {
  const time = BOARDS.find((b) => b.board === 'w1-1-time')!;
  const stars = BOARDS.find((b) => b.board === 'w1-1-stars')!;

  it('ranks the family, lower time first, with the helper flag kept', () => {
    addScore({ game: 'bolt', board: 'w1-1-time', value: 62, lowerIsBetter: true, assist: true }, mia);
    addScore({ game: 'bolt', board: 'w1-1-time', value: 55, lowerIsBetter: true, assist: false }, leo);
    const top = familyTop(getSave().players, time);
    expect(top.map((r) => r.player.name)).toEqual(['Leo', 'Mia']);
    expect(top[1].entry.assist).toBe(true);
  });

  it('champion points come from places and trophies, not play time', () => {
    addScore({ game: 'bolt', board: 'w1-1-stars', value: 3, lowerIsBetter: false }, mia);
    addScore({ game: 'bolt', board: 'w1-1-stars', value: 2, lowerIsBetter: false }, leo);
    logPlay({ game: 'bolt', start: new Date().toISOString(), seconds: 9999, coins: 0 }, leo);
    mia.town.stats.bolt = { boss_beaten: 1 };
    const t = championTable(getSave().players);
    expect(t[0].player.name).toBe('Mia');
    expect(t[0].points).toBe(5 + 3);
    expect(t[1].points).toBe(3);
    expect(trophiesOf(mia).map((x) => x.id)).toEqual(['bolt_gloop']);
  });

  it('head to head and weekly badges', () => {
    addScore({ game: 'bolt', board: 'w1-1-stars', value: 1, lowerIsBetter: false }, mia);
    addScore({ game: 'bolt', board: 'w1-1-stars', value: 3, lowerIsBetter: false }, leo);
    const row = headToHead(mia, leo).find((r) => r.board === stars)!;
    expect(row.winner).toBe('b');
    expect(weeklyBadges(getSave().players).find((b) => b.badge.id === 'rescuer')!.holder.name).toBe('Leo');
  });
});

describe('Town Shop', () => {
  it('buys with coins onto a free spot, and moves between spots', () => {
    mia.coins = 40;
    expect(buy(mia, 'castle')).toBeNull();
    const t = buy(mia, 'tree')!;
    expect(t.spot).toBe('d0');
    expect(mia.coins).toBe(25);
    expect(moveItem(mia, t, 'd5')).toBe(true);
    const f = buy(mia, 'flowers')!;
    expect(f.spot).toBe('d0');
    expect(moveItem(mia, f, 'd5')).toBe(false);
  });

  it('places old prototype items and maps their names', () => {
    expect(normaliseItemId('Ferris Wheel')).toBe('bigwheel');
    mia.shop.push({ id: 'Ferris Wheel', spot: null }, { id: 'trees', spot: null });
    placeUnplaced(mia);
    expect(mia.shop.map((s) => [s.id, s.spot])).toEqual([['bigwheel', 'd0'], ['tree', 'd1']]);
    expect(freeSpots(mia).length).toBe(Object.keys(DECO_SPOTS).length - 2);
  });
});

describe('garden prizes from the arcade', () => {
  it('stand in the town once each, on a free spot, and are never for sale', () => {
    const prizes = { 'duck-pond': '2026-03-02', 'toy-duck': '2026-03-02', 'bulb-arch': '2026-03-03' };
    const coins = mia.coins;
    placePrizes(mia, prizes); placePrizes(mia, prizes); placePrizes(mia, undefined);
    expect(mia.shop.map((s) => s.id).sort()).toEqual(['bulb-arch', 'duck-pond']);
    expect(new Set(mia.shop.map((s) => s.spot)).size).toBe(2);
    expect(mia.coins).toBe(coins);
    expect(buy(mia, 'duck-pond')).toBeNull();
    expect(ARCADE_PIECES).toEqual(PRIZES.filter((p) => p.kind === 'garden').map((p) => p.id));
  });
});

describe('daily time limit', () => {
  it('no limit by default; counts today and grown-up extras', () => {
    expect(secondsLeft(mia)).toBe(Infinity);
    getSave().settings.dailyLimitMinutes = 20;
    logPlay({ game: 'bolt', start: new Date().toISOString(), seconds: 15 * 60, coins: 0 }, mia);
    expect(secondsLeft(mia)).toBe(5 * 60);
    expect(timeUp(mia, new Date(), 5 * 60)).toBe(true);
    expect(secondsLeft(leo)).toBe(20 * 60);
    addExtra(mia, 15);
    expect(secondsLeft(mia)).toBe(20 * 60);
  });
});

describe('day and night', () => {
  it('follows UK sunrise and sunset', () => {
    const dec = new Date('2026-12-07T12:00:00Z');
    expect(daylight(dec, 12)).toBe(1);
    expect(daylight(dec, 22)).toBe(0);
    expect(daylight(dec, 16)).toBeGreaterThan(0);
    expect(daylight(dec, 16)).toBeLessThan(1);
    const jun = new Date('2026-06-15T12:00:00Z');
    expect(daylight(jun, 20)).toBe(1);
    expect(daylight(jun, 23)).toBe(0);
  });
});

describe('village buildings', () => {
  it('every building opens a game or a teaser; game buildings point at real games', () => {
    for (const b of BUILDINGS) {
      expect(b.teaser.length).toBeGreaterThan(5);
      if (b.kind === 'game' && b.built) expect(GAMES.some((g) => g.id === b.game)).toBe(true);
    }
    expect(BUILDINGS.filter((b) => b.kind === 'game' && b.built).map((b) => b.id).sort()).toEqual(['burrow', 'dragongate', 'engineshed', 'garage', 'launchpad', 'mountain', 'quarry', 'tower', 'workshop'].sort());
  });

  it("Ezra's games are on the west side and Ebony-Rose's on the east", () => {
    const side = (k: string) => BUILDINGS.filter((b) => b.side === k && b.kind === 'game').map((b) => b.game).sort();
    expect(side('ezra')).toEqual(['blocks', 'bolt', 'comet', 'turbo']);
    expect(side('ebony')).toEqual(['bobbin', 'dragon', 'hollow', 'tower']);
    for (const b of BUILDINGS) {
      if (b.side === 'ezra') expect(b.x).toBeLessThan(0);
      if (b.side === 'ebony') expect(b.x).toBeGreaterThan(0);
    }
    // Shared places stay in the middle or belong to no side
    for (const id of ['townhall', 'shop', 'station']) expect(BUILDINGS.find((b) => b.id === id)?.side).toBeUndefined();
  });

  it('each child has a house nearest the square that opens Dream House', () => {
    for (const k of ['ezra', 'ebony']) {
      const h = houseOf(k)!;
      expect(h.kind).toBe('house');
      expect(h.game).toBe('dream');
      expect(h.side).toBe(k);
      const sameSide = BUILDINGS.filter((b) => b.side === k && b.z === h.z && b.id !== h.id);
      for (const b of sameSide) expect(Math.abs(b.x)).toBeGreaterThan(Math.abs(h.x));
    }
    expect(buildingForGame('dream')).toBeUndefined();
    expect(buildingForGame('tower')?.id).toBe('tower');
  });

  it('no two buildings share a plot', () => {
    const seen = new Set<string>();
    for (const b of BUILDINGS) { const k = `${b.x},${b.z}`; expect(seen.has(k)).toBe(false); seen.add(k); }
  });
});
