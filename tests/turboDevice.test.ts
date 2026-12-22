import { beforeEach, describe, expect, it } from 'vitest';
import { deviceTurbo, hasDeviceWallet } from '../src/games/turbo/economy/deviceBank';
import { CAR_PRICES, CUPS, TRACK_FACTS, newWallet } from '../src/games/turbo/economy/rules';

const lapsOf = (track: string, lap: number) => Array(TRACK_FACTS[track].laps).fill(lap) as number[];
const T0 = 1_800_000_000_000;

describe('Turbo wallet kept on the device (no home computer)', () => {
  beforeEach(() => localStorage.clear());

  it('lets you choose a starter car straight away, then shop and upgrade with the same rules', () => {
    const call = (b: Record<string, unknown>) => deviceTurbo('p1', b);
    expect(hasDeviceWallet('p1')).toBe(false);
    expect(call({ op: 'get' }).body.wallet).toEqual(newWallet());
    expect(call({ op: 'starter', car: 'stomper' }).status).toBe(200);
    expect(hasDeviceWallet('p1')).toBe(true);
    expect(call({ op: 'starter', car: 'zoomer' }).status).toBe(400);
    const buy = call({ op: 'buy', car: 'pocketgp' });
    expect(buy.status).toBe(400);
    expect(String(buy.body.error)).toMatch(/coins/i);
    expect(call({ op: 'upgrade', car: 'stomper', part: 'engine' }).status).toBe(400);
    expect(call({ op: 'buy', car: 'not-a-car' }).body.error).toBe('Unknown action');
    expect(CAR_PRICES.pocketgp).toBeGreaterThan(0);
  });

  it("gives the medal for your own car's speed", () => {
    // 30 seconds a lap: gold in a starter Zoomer, not in one tuned to the top
    const trial = (p: string) => { const s = deviceTurbo(p, { op: 'raceStart', track: 'sunny', layout: 'standard', car: 'zoomer', mode: 'trial' }, undefined, T0); return deviceTurbo(p, { op: 'raceEnd', token: s.body.token, time: 90, lapTimes: lapsOf('sunny', 30) }, undefined, T0 + 97_000).body.medal; };
    deviceTurbo('p1', { op: 'starter', car: 'zoomer' }, undefined, T0);
    expect(trial('p1')).toBe('gold');
    deviceTurbo('p2', { op: 'get' }, { ...newWallet(), starter: 'zoomer', current: 'zoomer', cars: { zoomer: { tune: { engine: 6, tyres: 6, steering: 6 } } } }, T0);
    expect(trial('p2')).toBe('silver');
  });

  it('pays real races, refuses impossible ones and paying twice', () => {
    deviceTurbo('p1', { op: 'starter', car: 'zoomer' }, undefined, T0);
    const lap = 40, laps = lapsOf('sunny', lap), time = lap * laps.length;
    const s = deviceTurbo('p1', { op: 'raceStart', track: 'sunny', layout: 'standard', car: 'zoomer', mode: 'race' }, undefined, T0);
    const token = s.body.token as string;
    expect(deviceTurbo('p1', { op: 'raceEnd', token, time, lapTimes: laps, place: 1 }, undefined, T0 + 5000).body.error).toBe('Finished too soon');
    const s2 = deviceTurbo('p1', { op: 'raceStart', track: 'sunny', layout: 'standard', car: 'zoomer', mode: 'race' }, undefined, T0);
    const end = deviceTurbo('p1', { op: 'raceEnd', token: s2.body.token, time, lapTimes: laps, place: 1 }, undefined, T0 + time * 1000 + 500);
    expect(end.status).toBe(200);
    expect(end.body.coins).toBeGreaterThan(0);
    expect((end.body.wallet as { coins: number }).coins).toBe(end.body.coins);
    expect(deviceTurbo('p1', { op: 'raceEnd', token: s2.body.token, time, lapTimes: laps, place: 1 }, undefined, T0 + time * 1000 + 900).body.error).toBe('Already paid');
    expect(deviceTurbo('p1', { op: 'raceEnd', token: 'race-made-up', time, lapTimes: laps, place: 1 }).body.error).toBe('No such race');
  });

  it('plays a whole cup to a trophy and bonus', () => {
    deviceTurbo('p1', { op: 'starter', car: 'zoomer' });
    const cup = CUPS[0];
    const ct = deviceTurbo('p1', { op: 'cupStart', cup: cup.id }).body.cupToken as string;
    expect(deviceTurbo('p1', { op: 'raceStart', track: cup.tracks[1], layout: 'standard', car: 'zoomer', mode: 'cup', cupToken: ct }).body.error).toBe('Not this cup\'s next race');
    let clock = T0, last: Record<string, unknown> = {};
    for (const track of cup.tracks) {
      const tok = deviceTurbo('p1', { op: 'raceStart', track, layout: 'standard', car: 'zoomer', mode: 'cup', cupToken: ct }, undefined, clock).body.token;
      const lap = 40, laps = lapsOf(track, lap);
      clock += laps.length * lap * 1000 + 500;
      last = deviceTurbo('p1', { op: 'raceEnd', token: tok, time: lap * laps.length, lapTimes: laps, place: 1 }, undefined, clock).body;
    }
    expect(last.cup).toMatchObject({ id: cup.id, done: true, points: 30, trophy: 'gold', bonus: cup.prize });
    expect((last.wallet as { cups: Record<string, string> }).cups[cup.id]).toBe('gold');
  });

  it('starts from the last copy the home computer sent, and keeps players apart', () => {
    const seed = { ...newWallet(), coins: 120, starter: 'zoomer', current: 'zoomer', cars: { zoomer: { tune: { engine: 0, tyres: 0, steering: 0 } } } };
    expect((deviceTurbo('p1', { op: 'get' }, seed).body.wallet as { coins: number }).coins).toBe(120);
    expect((deviceTurbo('p2', { op: 'get' }).body.wallet as { coins: number }).coins).toBe(0);
    expect(deviceTurbo('p1', { op: 'upgrade', car: 'zoomer', part: 'tyres' }).status).toBe(200);
    expect((deviceTurbo('p1', { op: 'get' }).body.wallet as { coins: number }).coins).toBe(60);
  });
});
