import { beforeEach, describe, expect, it } from 'vitest';
import { deviceTurbo, deviceKey } from '../src/games/turbo/economy/deviceBank';
import { ALL_STARS, CHASES, chaseDone, chaseOpen, LITTLE_FINISHES, STAR, TRACK_FACTS, WIN_CHALLENGES, newWallet, payRace, starTotal, starsFrom, starsOn, upToDate, type RaceResult, type Wallet } from '../src/games/turbo/economy/rules';
import { TRACKS, type Weather } from '../src/games/turbo/world/tracks';
import { ChallengeWatch, PUDDLES } from '../src/games/turbo/race/challenge';
import { Kart } from '../src/games/turbo/race/kart';
import { TrackSense } from '../src/games/turbo/race/trackSense';
import { STARTER_TUNE } from '../src/games/turbo/race/handling';
import { VEHICLES } from '../src/games/turbo/art/vehicles';
import { nextGoal } from '../src/games/turbo/town/nextGoal';
import { ALL, licencePages } from '../src/games/turbo/town/licence';
import { WORLD } from '../src/games/turbo/world/worldMap';

const race = (track: string, more: Partial<RaceResult> = {}): RaceResult => ({ track, layout: 'standard', time: 120, lapTimes: Array(TRACK_FACTS[track].laps).fill(60), ...more });
const owner = (): Wallet => ({ ...newWallet(), starter: 'zoomer', current: 'zoomer', cars: { zoomer: { tune: { engine: 0, tyres: 0, steering: 0 } } } });

describe('race stars', () => {
  it('star 1: finishing anything, star 2: the top three or a silver', () => {
    expect(starsFrom(race('sunny'), 'bronze', 1)).toBe(STAR.finish);
    expect(starsFrom(race('sunny'), 'silver', 1)).toBe(STAR.finish | STAR.podium);
    expect(starsFrom(race('sunny'), 'gold', 1)).toBe(STAR.finish | STAR.podium);
    expect(starsFrom(race('sunny', { place: 3, of: 6 }), 'bronze', 1)).toBe(STAR.finish | STAR.podium);
    expect(starsFrom(race('sunny', { place: 4, of: 6 }), 'gold', 1)).toBe(STAR.finish);
  });

  it('star 3: the challenge, and a win has to be a win', () => {
    for (const t of TRACKS) {
      const won = starsFrom(race(t.id, { layout: 'long', place: 1, of: 6, challenge: true }), 'gold', 1);
      expect(won, t.id).toBe(ALL_STARS);
      const lost = starsFrom(race(t.id, { layout: 'long', place: 5, of: 6, challenge: true }), 'bronze', 1);
      expect(!!(lost & STAR.challenge), t.id).toBe(!WIN_CHALLENGES.includes(t.id));
      expect(starsFrom(race(t.id, { place: 1, of: 6 }), 'gold', 1) & STAR.challenge, t.id).toBe(0);
    }
    expect(starsFrom(race('starlight', { place: 1, of: 6, challenge: true }), 'gold', 1) & STAR.challenge).toBe(0);
  });

  it('star 3 for a Little Driver: finishing there three times', () => {
    let w = owner();
    for (let i = 1; i <= LITTLE_FINISHES; i++) {
      const p = payRace(w, race('sunny', { place: 6, of: 6, little: true }), '2026-12-01');
      expect(!!(p.stars & STAR.challenge)).toBe(i === LITTLE_FINISHES);
      w = p.wallet;
    }
  });

  it('keeps every star, says which are new, and never pays for them', () => {
    const a = payRace(owner(), race('harbour', { place: 2, of: 6 }), '2026-12-01');
    expect(a.newStars).toBe(STAR.finish | STAR.podium);
    const b = payRace(a.wallet, race('harbour', { place: 6, of: 6, challenge: true }), '2026-12-01');
    expect([b.newStars, b.stars]).toEqual([STAR.challenge, ALL_STARS]);
    expect(starsOn(b.wallet, 'harbour', 'short')).toBe(0);
    const plain = payRace(a.wallet, race('harbour', { place: 6, of: 6 }), '2026-12-01');
    expect(b.coins).toBe(plain.coins);
  });

  it('can reach all 90', () => {
    let w = owner();
    for (const t of TRACKS) for (const layout of ['short', 'standard', 'long'] as const) w = payRace(w, race(t.id, { layout, place: 1, of: 6, challenge: true }), '2026-12-01').wallet;
    expect(starTotal(w)).toBe(90); expect(ALL).toBe(90);
  });
});

describe('wallets from before the stars', () => {
  const old = (): Wallet => { const w = owner(); delete w.stars; delete w.finishes; return { ...w, coins: 77, best: { 'sunny:standard': 41, practice: 20, 'nowhere:short': 5 }, cups: { sunshine: 'gold' } }; };
  beforeEach(() => localStorage.clear());

  it('come up to date with nothing lost, and a finish star where a lap was driven', () => {
    const w = old(), now = upToDate(w);
    expect(now).toMatchObject(w);
    expect(now.stars).toEqual({ 'sunny:standard': STAR.finish });
    expect(upToDate(now)).toBe(now);
  });

  it('on this device', () => {
    localStorage.setItem(deviceKey('p1'), JSON.stringify({ wallet: old(), races: [], cups: [] }));
    const w = deviceTurbo('p1', { op: 'get' }).body.wallet as Wallet;
    expect([w.coins, w.stars]).toEqual([77, { 'sunny:standard': 1 }]);
  });
});

describe('watching for the challenge', () => {
  const start = (id: string, weather: Weather = 'sun', long = false) => {
    const def = TRACKS.find((t) => t.id === id)!, sense = new TrackSense(def), k = new Kart(VEHICLES[0].stats, STARTER_TUNE);
    const at = (along: number, lat = 0) => { const s = sense.samples.reduce((a, b) => (Math.abs(b.s - along) < Math.abs(a.s - along) ? b : a)); k.place(s.x - s.tz * lat, s.z + s.tx * lat, Math.atan2(s.tx, s.tz), sense); };
    at(0);
    return { k, sense, at, w: new ChallengeWatch(sense, weather, long) };
  };
  it('Sunny: every boost pad, every lap', () => {
    const { k, sense, at, w } = start('sunny');
    const lap = (pads: number[]) => { for (const b of pads) { at(b); w.step(k, 0.02); } w.lap(); };
    lap(sense.boosts); lap(sense.boosts); expect(w.done({})).toBe(true);
    lap(sense.boosts.slice(1)); lap(sense.boosts); expect(w.done({})).toBe(false);
  });
  it('Harbour: not one touch of the fence', () => {
    const { k, w } = start('harbour');
    w.step(k, 0.02); expect(w.done({})).toBe(true);
    k.events.bump = 0.5; w.step(k, 0.02); k.events.bump = 0; w.step(k, 0.02); expect(w.done({})).toBe(false);
  });
  it('Pinewood: three seconds of drifting in one go', () => {
    const { k, w } = start('pinewood');
    const drift = (s: number) => { k.drifting = true; for (let t = 0; t < s; t += 0.02) w.step(k, 0.02); k.drifting = false; w.step(k, 0.02); };
    drift(2); drift(2); expect(w.sure).toBe(false);
    drift(3.1); expect(w.sure).toBe(true);
  });
  it('Volcano: three bars filled', () => {
    const { k, w } = start('volcano');
    for (const m of [1, 1.6, 2.01, 3, 2, 2.9]) { k.meter = m; w.step(k, 0.02); }
    expect(w.sure).toBe(false);
    k.meter = 3; w.step(k, 0.02); expect(w.sure).toBe(true);
  });
  it('Jungle: ten puddles; Frosty: snow; Brick City: a win at night', () => {
    const j = start('jungle').w; for (let i = 0; i < PUDDLES - 1; i++) j.puddle();
    expect(j.sure).toBe(false); j.puddle(); expect(j.sure).toBe(true);
    expect([start('frosty', 'snow').w.done({}), start('frosty', 'fog').w.done({})]).toEqual([true, false]);
    expect([start('brickcity', 'night').w.done({ place: 1 }), start('brickcity', 'night').w.done({ place: 2 }), start('brickcity', 'rain').w.done({ place: 1 })]).toEqual([true, false, false]);
  });
  it('Dunes: two seconds clear; Meadows: a win; Starlight: a win on the long track', () => {
    const d = start('dunes').w;
    expect([d.done({ place: 1, lead: 2.1 }), d.done({ place: 1, lead: 1.5 }), d.done({ place: 2, lead: 5 })]).toEqual([true, false, false]);
    expect(ChallengeWatch.lead(1000, [900, 980], 100)).toBeCloseTo(20 / 9.8, 3);
    expect(start('meadows').w.done({ place: 1 })).toBe(true);
    expect([start('starlight', 'space', true).w.done({ place: 1 }), start('starlight', 'space').w.done({ place: 1 })]).toEqual([true, false]);
  });
});

describe('the next good thing to do', () => {
  it('always leads somewhere real, through cups and stars to the very end', () => {
    let w = owner(); const seen: string[] = [];
    for (let i = 0; i < 300; i++) {
      const g = nextGoal(w); seen.push(g.kind);
      expect(WORLD.pads.some((p) => p.id === g.pad), g.pad).toBe(true);
      if (g.kind === 'cup') { if (w.cups?.[g.cup!] === 'gold') break; w = { ...w, cups: { ...w.cups, [g.cup!]: 'gold' } }; }
      else if (g.kind === 'chase') w = { ...w, chases: { ...w.chases, [CHASES.find((c) => chaseOpen(w, c.n) && !chaseDone(w, c.n))!.n]: 0 } };
      else if (g.track) { w = payRace(w, race(g.track, { layout: g.layout, place: 1, of: 6, challenge: true }), '2026-12-01').wallet; w.coins = 0; }
      if (starTotal(w) === 90 && Object.keys(w.cups ?? {}).length === 4) break;
    }
    expect(seen[0]).toBe('race'); expect(seen).toContain('cup'); expect(seen).toContain('star');
    expect(seen.filter((k) => k === 'chase')).toHaveLength(3);
    expect(starTotal(w)).toBe(90); expect(Object.keys(w.cups!)).toHaveLength(4);
  });
  it('mentions a car once it is nearly affordable', () => {
    let w = owner(); for (const t of TRACKS) w = payRace(w, race(t.id), '2026-12-01').wallet;
    w.cars.zoomer.tune = { engine: 6, tyres: 6, steering: 6 }; w.cups = { sunshine: 'gold', wild: 'gold', bigcity: 'gold', star: 'gold' }; w.chases = { 1: 0, 2: 0, 3: 0 };
    w.coins = 0; expect(nextGoal(w).kind).toBe('star');
    w.coins = 5000; expect(nextGoal(w)).toMatchObject({ kind: 'car', pad: 'showroom' });
  });
});

describe('the Licence book', () => {
  it('has a cover, a page for each circuit, the trophies and the chase stickers, and each one speaks', () => {
    const pages = licencePages({ wallet: owner(), driver: 'Test Driver', little: true, carPic: document.createElement('i'), portrait: () => '' });
    expect(pages).toHaveLength(TRACKS.length + 3);
    for (const p of pages) expect(p.say.length).toBeGreaterThan(10);
  });
});
