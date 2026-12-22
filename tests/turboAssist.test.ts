import { describe, expect, it } from 'vitest';
import { VEHICLES } from '../src/games/turbo/art/vehicles';
import { newWallet } from '../src/games/turbo/economy/rules';
import { Assist, HELP, YIELD_S, lineSteer } from '../src/games/turbo/race/assist';
import { STARTER_TUNE } from '../src/games/turbo/race/handling';
import { Kart, NO_INPUT } from '../src/games/turbo/race/kart';
import { bends, makeRivals, mulberry, standings, type Racer } from '../src/games/turbo/race/rivals';
import { LapCounter, TrackSense } from '../src/games/turbo/race/trackSense';
import { TownWay } from '../src/games/turbo/town/nextPlace';
import { nextGoal } from '../src/games/turbo/town/nextGoal';
import { TRACKS } from '../src/games/turbo/world/tracks';
import { WORLD, WorldSense } from '../src/games/turbo/world/worldMap';

const DT = 1 / 60;
const stats = (id: string) => VEHICLES.find((v) => v.id === id)!.stats;

/** Four-year-old steering: a random arrow, or none, for a random moment. */
function jabs(rnd: () => number) {
  let steer = 0, left = 0;
  return () => { left -= DT; if (left <= 0) { left = 0.25 + rnd() * 0.75; steer = [-1, 0, 0, 1][Math.floor(rnd() * 4)]; } return steer; };
}

function raceLittle(trackId: string, seed: number, against = true) {
  const def = TRACKS.find((t) => t.id === trackId)!, sense = new TrackSense(def), rnd = mulberry(seed);
  const sm = sense.samples, n = sm.length;
  const slot = (k: number) => { const col = k % 2 ? 1 : -1, back = 7 + Math.floor(k / 2) * 9 + (col > 0 ? 4.5 : 0), p = sm[(n - Math.round(back / 2)) % n]; return [p.x - (p.tz * col * def.width) / 4, p.z + (p.tx * col * def.width) / 4, Math.atan2(p.tx, p.tz)] as const; };
  const rivals = against ? makeRivals('zoomer', STARTER_TUNE, 'easy', rnd, 5, undefined, true) : [];
  rivals.forEach((r, i) => r.start(sense, ...slot(i), def.laps));
  const kart = new Kart(stats('zoomer'), STARTER_TUNE); kart.bumpers = true; kart.place(...slot(5), sense);
  const me: Racer = { name: 'Me', car: 'zoomer', kart, laps: new LapCounter(sense, kart.spot!.along, def.laps), finish: null, computer: false };
  const help = new Assist(), steer = jabs(rnd), all: Racer[] = [...rivals, me], silly = new Set<Racer>();
  let t = 0, stuck = 0, rescues = 0;
  const lost = new Map<Racer, number>();
  while (me.finish === null && t < 500) {
    t += DT;
    for (const r of rivals) {
      r.kart.step(r.finish !== null ? { ...NO_INPUT, brake: 0.3 } : r.drive(sense, DT, all.filter((o) => o !== r).map((o) => o.kart), r.laps.best - me.laps.best), DT, sense);
      if (r.whoopsie) silly.add(r);
      lost.set(r, r.kart.surface === 'runoff' ? (lost.get(r) ?? 0) + DT : 0);
      if (lost.get(r)! > 5) { r.kart.rescue(sense); lost.set(r, 0); }
    }
    kart.step({ ...NO_INPUT, go: 1, steer: help.steer(steer(), kart, sense, DT) }, DT, sense);
    stuck = kart.speed < 1.2 && t > 2 ? stuck + DT : 0;
    if (stuck > 2 || kart.wrongT > 2) { kart.rescue(sense); stuck = 0; rescues++; }
    for (let a = 0; a < all.length; a++) for (let b = a + 1; b < all.length; b++) Kart.bump(all[a].kart, all[b].kart);
    for (const r of all) if (r.finish === null && r.laps.update(r.kart.spot!.along, t) === 'lap' && r.laps.finished) r.finish = t;
  }
  return { t, place: standings(all).indexOf(me) + 1, rescues, silly: silly.size };
}

/** A clean lap-perfect drive in the same car, for comparison. */
function perfect(trackId: string) {
  const def = TRACKS.find((t) => t.id === trackId)!, sense = new TrackSense(def), k = new Kart(stats('zoomer'), STARTER_TUNE), p = sense.samples[sense.samples.length - 6];
  k.place(p.x, p.z, Math.atan2(p.tx, p.tz), sense);
  const laps = new LapCounter(sense, k.spot!.along, def.laps);
  let t = 0;
  while (!laps.finished && t < 500) { t += DT; k.step({ ...NO_INPUT, go: 1, steer: lineSteer(k, sense) }, DT, sense); laps.update(k.spot!.along, t); }
  return t;
}

describe('Little Driver help in races', () => {
  it('gets a wildly steering driver round every circuit in under twice the time of a perfect drive', () => {
    const slow = TRACKS.map((t) => { const r = raceLittle(t.id, 11, false); return { id: t.id, times: +(r.t / perfect(t.id)).toFixed(2), rescues: r.rescues }; });
    expect(slow.filter((s) => s.times >= 2)).toEqual([]);
  });

  it('puts them in the top three in at least 7 races out of 10 on the first two circuits, but not first every time', () => {
    const places = ['meadows', 'sunny'].map((id) => Array.from({ length: 10 }, (_, s) => raceLittle(id, 100 + s)));
    for (const p of places) {
      expect(p.filter((r) => r.place <= 3).length).toBeGreaterThanOrEqual(7);
      for (const r of p) expect(r.silly).toBeGreaterThanOrEqual(2);
    }
    expect(places.flat().some((r) => r.place > 1)).toBe(true);
  });

  it('steps back for half a second when the child turns firmly, then leans in again', () => {
    const sense = new TrackSense(TRACKS[0]), k = new Kart(stats('zoomer')), p = sense.samples[10];
    k.place(p.x, p.z, Math.atan2(p.tx, p.tz), sense);
    const a = new Assist();
    expect(a.help).toBe(HELP);
    for (let t = 0; t < YIELD_S - 0.05; t += DT) a.steer(1, k, sense, DT);
    expect(a.help).toBeLessThan(0.03);
    expect(a.steer(1, k, sense, DT)).toBeGreaterThan(0.95);
    for (let t = 0; t < 1; t += DT) a.steer(1, k, sense, DT);
    expect(a.help).toBeGreaterThan(HELP * 0.9);
  });

  it('soft edges never slow the car, and only a Little Driver has them', () => {
    const run = (bumpers: boolean) => {
      const sense = new TrackSense(TRACKS.find((t) => t.id === 'sunny')!), k = new Kart(stats('pocketgp')), p = sense.samples[20], off = -sense.pit.side * (sense.width / 2 + 3);
      k.bumpers = bumpers; k.place(p.x - p.tz * off, p.z + p.tx * off, Math.atan2(p.tx, p.tz), sense); k.vf = k.hd.top;
      for (let t = 0; t < 1; t += DT) k.step({ ...NO_INPUT, go: 1 }, DT, sense);
      return { speed: k.vf / k.hd.top, lat: Math.abs(k.spot!.lat), half: sense.width / 2 };
    };
    const soft = run(true), hard = run(false);
    expect(soft.speed).toBeGreaterThan(0.95); expect(soft.lat).toBeLessThan(soft.half + 1.3);
    expect(hard.speed).toBeLessThan(0.8);
  });

  it('every circuit has bends for a silly wide line', () => {
    for (const t of TRACKS) expect(bends(new TrackSense(t)).length, t.id).toBeGreaterThan(1);
  });
});

describe('Little Driver arrow in town', () => {
  const sense = new WorldSense(), way = new TownWay(sense);
  it('leads from the square to every place by road', () => {
    for (const pad of WORLD.pads) {
      way.aim(pad.id);
      let x = 0, z = 34, steps = 0, gone = 0;
      for (let to = way.from(x, z); to && steps < 60; to = way.from(x, z), steps++) {
        const d = Math.hypot(to.x - x, to.z - z), go = Math.min(d, 6);
        x += ((to.x - x) / d) * go; z += ((to.z - z) / d) * go; gone += go;
        if (gone > 6) steps -= 1 - 1 / 20;
        expect(sense.contact(x, z, 1), `${pad.id} at ${x.toFixed(0)}, ${z.toFixed(0)}`).toBeNull();
      }
      expect(way.from(x, z), pad.id).toBeNull();
    }
  });
  it('suggests a first race, then an upgrade, then somewhere new', () => {
    const w = newWallet(); w.starter = w.current = 'zoomer'; w.cars.zoomer = { tune: { engine: 0, tyres: 0, steering: 0 } };
    const first = nextGoal(w).pad;
    expect(TRACKS.find((t) => t.id === first)?.difficulty).toBe(1);
    w.best[`${first}:short`] = 40; w.coins = 10;
    expect(nextGoal(w).pad).not.toBe(first);
    w.coins = 100;
    expect(nextGoal(w).pad).toBe('garage');
  });
});
