import { describe, expect, it } from 'vitest';
import { VEHICLES } from '../src/games/turbo/art/vehicles';
import { STARTER_TUNE, STOCK_TUNE, type Tune } from '../src/games/turbo/race/handling';
import { Kart, NO_INPUT } from '../src/games/turbo/race/kart';
import { CUP_POINTS, RIVAL_NAMES, makeRivals, mulberry, standings, type Racer, type RivalLevel } from '../src/games/turbo/race/rivals';
import { LapCounter, TrackSense } from '../src/games/turbo/race/trackSense';
import { TRACKS } from '../src/games/turbo/world/tracks';

const DT = 1 / 60;

/** Grid slots like the track model's: two staggered columns behind the line. */
function grid(sense: TrackSense) {
  const sm = sense.samples, n = sm.length, w = sense.def.width;
  return Array.from({ length: 8 }, (_, k) => {
    const col = k % 2 ? 1 : -1, back = 7 + Math.floor(k / 2) * 9 + (col > 0 ? 4.5 : 0);
    const p = sm[(n - Math.round(back / 2)) % n];
    return { x: p.x - p.tz * col * w / 4, z: p.z + p.tx * col * w / 4, h: Math.atan2(p.tx, p.tz) };
  });
}

function race(trackId: string, playerCar: string, tune: Tune, level: RivalLevel, seed = 1, layout: 'standard' | 'short' | 'long' = 'standard') {
  const def = TRACKS.find((t) => t.id === trackId)!;
  const sense = new TrackSense(def, layout);
  const rnd = mulberry(seed);
  const rivals = makeRivals(playerCar, tune, level, rnd);
  const me = { name: 'Me', car: playerCar, kart: new Kart(VEHICLES.find((v) => v.id === playerCar)!.stats, tune), laps: null as unknown as LapCounter, finish: null as number | null, computer: false };
  const slots = grid(sense);
  rivals.forEach((r, i) => r.start(sense, slots[i].x, slots[i].z, slots[i].h, def.laps));
  me.kart.place(slots[5].x, slots[5].z, slots[5].h, sense);
  me.laps = new LapCounter(sense, me.kart.spot!.along, def.laps);
  const all: Racer[] = [...rivals, me];
  const sm = sense.samples, n = sm.length;
  let t = 0, offMax = 0;
  const off = new Map<Racer, number>();
  while (all.some((r) => r.finish === null) && t < 400) {
    t += DT;
    for (const r of rivals) {
      if (r.finish !== null) { r.kart.step({ ...NO_INPUT, brake: 0.3 }, DT, sense); continue; }
      const lead = r.laps.best - me.laps.best;
      r.kart.step(r.drive(sense, DT, all.filter((o) => o !== r).map((o) => o.kart), lead), DT, sense);
    }
    // The stand-in player: the perfect-line robot
    const k = me.kart, i = k.spot!.i, look = sm[(i + 6 + Math.round(k.speed * 0.4)) % n];
    const diff = Math.atan2(Math.sin(Math.atan2(look.x - k.x, look.z - k.z) - k.h), Math.cos(Math.atan2(look.x - k.x, look.z - k.z) - k.h));
    k.step(me.finish !== null ? { ...NO_INPUT, brake: 0.3 } : { ...NO_INPUT, steer: Math.max(-1, Math.min(1, -diff * 3)), go: 1 }, DT, sense);
    for (let a = 0; a < all.length; a++) for (let b = a + 1; b < all.length; b++) Kart.bump(all[a].kart, all[b].kart);
    for (const r of all) {
      if (r.finish === null && r.laps.update(r.kart.spot!.along, t) === 'lap' && r.laps.finished) r.finish = t;
      const o = r.kart.surface === 'runoff' ? (off.get(r) ?? 0) + DT : 0;
      off.set(r, o); offMax = Math.max(offMax, o);
      // Stuck on the grass for a long time: put back like the player's button does
      if (o > 6) { r.kart.rescue(sense); off.set(r, 0); }
    }
  }
  return { t, order: standings(all), me, rivals, offMax };
}

describe('Turbo computer rivals', () => {
  it('are five different cars, never the player\'s, with original names', () => {
    const rs = makeRivals('vroom', STOCK_TUNE, 'normal', mulberry(3));
    expect(rs.length).toBe(5);
    expect(new Set(rs.map((r) => r.car)).size).toBe(5);
    expect(rs.some((r) => r.car === 'vroom')).toBe(false);
    for (const r of rs) { expect(r.name).toBe(RIVAL_NAMES[r.car]); expect(r.computer).toBe(true); }
  });

  it('upgrade to match the player: a starter car meets weak rivals, a tuned car meets tuned ones', () => {
    const weak = makeRivals('zoomer', STARTER_TUNE, 'normal', mulberry(5));
    const strong = makeRivals('zoomer', { engine: 6, tyres: 6, steering: 6 }, 'normal', mulberry(5));
    for (let i = 0; i < 5; i++) expect(strong[i].kart.hd.top).toBeGreaterThan(weak[i].kart.hd.top);
  });

  it('race all ten circuits to the finish with six cars bumping, staying on the track', () => {
    for (const t of TRACKS) {
      const r = race(t.id, 'zoomer', STOCK_TUNE, 'normal', 7);
      expect(r.order.every((x) => x.finish !== null), `${t.id}: everyone finishes`).toBe(true);
      expect(r.offMax, `${t.id}: nobody lost on the grass`).toBeLessThan(6.5);
      expect(r.t, t.id).toBeLessThan(220);
    }
  }, 120000);

  it('easy rivals let a good driver win; expert rivals give a close race', () => {
    let easyWins = 0;
    const expertGaps: number[] = [];
    for (const id of ['sunny', 'pinewood', 'frosty']) {
      const e = race(id, 'pebble', STARTER_TUNE, 'easy', 11);
      if (e.order[0] === e.me) easyWins++;
      const x = race(id, 'pebble', STARTER_TUNE, 'expert', 11);
      expertGaps.push(Math.abs(x.order[0].finish! - x.me.finish!));
    }
    expect(easyWins).toBe(3);
    for (const g of expertGaps) expect(g).toBeLessThan(15);
  }, 60000);

  it('orders finished cars by time, then the rest by distance', () => {
    const mk = (name: string, finish: number | null, best: number) => ({ name, car: 'zoomer', kart: null as unknown as Kart, laps: { best } as LapCounter, finish, computer: true });
    const o = standings([mk('c', null, 900), mk('a', 50, 1000), mk('d', null, 400), mk('b', 52, 1000)]);
    expect(o.map((x) => x.name)).toEqual(['a', 'b', 'c', 'd']);
    expect(CUP_POINTS[0]).toBeGreaterThan(CUP_POINTS[5]);
  });

  it('a lap only counts when it is driven: jumping ahead skips nothing', () => {
    const def = TRACKS[0], sense = new TrackSense(def);
    const sm = sense.samples, n = sm.length;
    const lc = new LapCounter(sense, sm[n - 5].s, def.laps);
    // Over the line, then jump straight to just before the line again
    lc.update(sm[2].s, 1);
    lc.update(sm[n - 3].s, 2);
    lc.update(sm[3].s, 3);
    expect(lc.lapTimes.length).toBe(0);
    expect(lc.checkpoints).toBe(0);
  });
});
