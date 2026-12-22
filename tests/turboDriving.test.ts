// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { input } from '../src/core/input';
import { addPlayer, choosePlayer } from '../src/core/profiles';
import { activePlayer } from '../src/core/state';
import { createDriveControls, loadPrefs, savePrefs } from '../src/games/turbo/race/driveControls';
import { steeringRows } from '../src/games/turbo/race/driveSettings';
import { VEHICLES } from '../src/games/turbo/art/vehicles';
import { STARTER_TUNE, STOCK_TUNE, driftBoost, handlingFor, levelFactor, matchTune, powerRating, weatherGrip } from '../src/games/turbo/race/handling';
import { Kart, NO_INPUT, type DriveInput } from '../src/games/turbo/race/kart';
import { LapCounter, TrackSense } from '../src/games/turbo/race/trackSense';
import { medalFor } from '../src/games/turbo/economy/rules';
import { TRACKS } from '../src/games/turbo/world/tracks';

const car = (id: string) => VEHICLES.find((v) => v.id === id)!;
const DT = 1 / 60;

/** A simple robot driver: aims a little ahead on the centre line. */
function robot(k: Kart, sense: TrackSense, extra: Partial<DriveInput> = {}): DriveInput {
  const sm = sense.samples, n = sm.length;
  const i = k.spot ? k.spot.i : sense.nearest(k.x, k.z);
  const look = sm[(i + 6 + Math.round(k.speed * 0.4)) % n];
  const want = Math.atan2(look.x - k.x, look.z - k.z);
  const diff = Math.atan2(Math.sin(want - k.h), Math.cos(want - k.h));
  // heading goes down when steering right
  return { ...NO_INPUT, steer: Math.max(-1, Math.min(1, -diff * 3)), go: 1, ...extra };
}

function onGrid(id: string, trackId = 'sunny', tune = STOCK_TUNE) {
  const def = TRACKS.find((t) => t.id === trackId)!;
  const sense = new TrackSense(def);
  const k = new Kart(car(id).stats, tune);
  const p = sense.samples[sense.samples.length - 8];
  k.place(p.x, p.z, Math.atan2(p.tx, p.tz), sense);
  return { k, sense };
}

describe('Turbo handling from stats', () => {
  it('faster stats give a higher top speed and better acceleration', () => {
    const gp = handlingFor(car('pocketgp').stats), pebble = handlingFor(car('pebble').stats);
    expect(gp.top).toBeGreaterThan(pebble.top);
    expect(handlingFor(car('zoomer').stats).accel).toBeGreaterThan(handlingFor(car('stomper').stats).accel);
  });
  it('off-road cars keep more speed on grass', () => {
    expect(handlingFor(car('dustdevil').stats).offroadTop).toBeGreaterThan(handlingFor(car('pocketgp').stats).offroadTop);
  });
  it('a starter car is down on power, and upgrades raise it past stock', () => {
    const s = car('zoomer').stats;
    expect(powerRating(s, STARTER_TUNE)).toBeLessThan(powerRating(s, STOCK_TUNE));
    expect(powerRating(s, { engine: 6, tyres: 6, steering: 6 })).toBeGreaterThan(powerRating(s, STOCK_TUNE));
    expect(levelFactor(0)).toBeCloseTo(0.88); expect(levelFactor(2)).toBe(1); expect(levelFactor(99)).toBeCloseTo(1.12);
  });
  it('rivals are tuned to land near the player', () => {
    const target = powerRating(car('zoomer').stats, STARTER_TUNE);
    for (const v of VEHICLES) {
      const r = powerRating(v.stats, matchTune(v.stats, target));
      expect(Math.abs(r - target)).toBeLessThan(target * 0.2);
    }
  });
  it('wet weather and snow take grip away', () => {
    expect(weatherGrip('sun')).toBe(1);
    expect(weatherGrip('rain')).toBeLessThan(1);
    expect(weatherGrip('snow')).toBeLessThan(weatherGrip('rain'));
  });
  it('longer drifts give longer boosts', () => {
    expect(driftBoost(0.3).level).toBe(0);
    expect(driftBoost(1).level).toBe(1);
    expect(driftBoost(2).time).toBeGreaterThan(driftBoost(1).time);
    expect(driftBoost(3).level).toBe(3);
  });
});

describe('Turbo kart physics on a circuit', () => {
  it('pulls away and reaches its top speed on the start straight', () => {
    const { k, sense } = onGrid('pocketgp');
    for (let t = 0; t < 4; t += DT) k.step({ ...NO_INPUT, go: 1 }, DT, sense);
    expect(k.vf).toBeGreaterThan(k.hd.top * 0.7);
    expect(k.vf).toBeLessThanOrEqual(k.hd.top + 0.01);
  });
  it('brakes to a stop and then reverses', () => {
    const { k, sense } = onGrid('zoomer');
    for (let t = 0; t < 2; t += DT) k.step({ ...NO_INPUT, go: 1 }, DT, sense);
    for (let t = 0; t < 2; t += DT) k.step({ ...NO_INPUT, brake: 1 }, DT, sense);
    expect(k.vf).toBeLessThan(0);
    expect(k.vf).toBeGreaterThanOrEqual(-k.hd.reverse);
  });
  it('a robot driver gets round three laps of every circuit inside the fences', () => {
    for (const def of TRACKS) {
      const { k, sense } = onGrid('zoomer', def.id);
      const laps = new LapCounter(sense, k.spot!.along, 3);
      let t = 0, worst = 0;
      while (!laps.finished && t < 400) {
        k.step(robot(k, sense), DT, sense);
        laps.update(k.spot!.along, t);
        worst = Math.max(worst, Math.abs(k.spot!.lat) - sense.limit(k.spot!.lat, k.spot!.along));
        t += DT;
      }
      expect(laps.finished, `${def.id} finished`).toBe(true);
      expect(laps.lapTimes.length, def.id).toBe(3);
      expect(worst, `${def.id} stayed inside`).toBeLessThan(0.01);
    }
  });
  it('a clean drive in a starter car earns gold; braking for half the lap earns bronze', () => {
    const race = (id: string, trackId: string, brakeHalf = false) => {
      const def = TRACKS.find((t) => t.id === trackId)!, { k, sense } = onGrid(id, trackId, STARTER_TUNE);
      const laps = new LapCounter(sense, k.spot!.along, def.laps);
      let t = 0;
      while (!laps.finished && t < 600) {
        const inp = robot(k, sense), hold = brakeHalf && laps.checkpoints % 2 === 1 && k.vf > 6;
        k.step({ ...inp, boost: Math.abs(inp.steer) < 0.15, ...(hold ? { go: 0, brake: 1 } : {}) }, DT, sense);
        laps.update(k.spot!.along, t); t += DT;
      }
      return medalFor(trackId, 'standard', laps.lapTimes.reduce((a, b) => a + b, 0), id, STARTER_TUNE);
    };
    expect(race('zoomer', 'sunny')).toBe('gold');
    expect(race('zoomer', 'sunny', true)).toBe('bronze');
    const got = TRACKS.map((t) => `${t.id} ${race('zoomer', t.id)}`);
    expect(got.filter((g) => g.endsWith('bronze'))).toEqual([]);
  });
  it('a faster car laps quicker than a slow one', () => {
    const lap = (id: string) => {
      const { k, sense } = onGrid(id);
      const laps = new LapCounter(sense, k.spot!.along, 1);
      let t = 0;
      while (!laps.finished && t < 200) { k.step(robot(k, sense), DT, sense); laps.update(k.spot!.along, t); t += DT; }
      return t;
    };
    expect(lap('pocketgp')).toBeLessThan(lap('pebble'));
  });
  it('grass slows a road car more than a buggy', () => {
    const onGrass = (id: string) => {
      const { k, sense } = onGrid(id);
      // Onto the run-off beside the start straight, away from the pit lane, already at full speed
      const p = sense.samples[20];
      const off = -sense.pit.side * (sense.width / 2 + 5);
      k.place(p.x - p.tz * off, p.z + p.tx * off, Math.atan2(p.tx, p.tz), sense);
      k.vf = k.hd.top;
      for (let t = 0; t < 1; t += DT) k.step({ ...NO_INPUT, go: 1 }, DT, sense);
      expect(k.surface).toBe('runoff');
      return k.vf / k.hd.top;
    };
    expect(onGrass('dustdevil')).toBeGreaterThan(onGrass('pocketgp'));
  });
  it('driving into the fence bounces back without getting through', () => {
    const { k, sense } = onGrid('stomper');
    const p = sense.samples[20];
    k.place(p.x, p.z, Math.atan2(-p.tz, p.tx), sense); // facing straight at the fence
    for (let t = 0; t < 3; t += DT) k.step({ ...NO_INPUT, go: 1 }, DT, sense);
    expect(Math.abs(k.spot!.lat)).toBeLessThanOrEqual(sense.limit(k.spot!.lat, k.spot!.along));
  });
  it('a held drift through a bend charges a mini-boost', () => {
    const { k, sense } = onGrid('zoomer');
    for (let t = 0; t < 3; t += DT) k.step({ ...NO_INPUT, go: 1 }, DT, sense);
    let level = 0;
    for (let t = 0; t < 2; t += DT) { k.step({ ...NO_INPUT, go: 1, steer: 1, drift: true }, DT, sense); }
    expect(k.drifting).toBe(true);
    k.step({ ...NO_INPUT, go: 1 }, DT, sense);
    level = k.events.driftLevel;
    expect(level).toBeGreaterThan(0);
    expect(k.boosting).toBe(true);
  });
  it('the boost button uses one bar of the meter', () => {
    const { k, sense } = onGrid('zoomer');
    k.meter = 2;
    k.step({ ...NO_INPUT, go: 1, boost: true }, DT, sense);
    expect(k.boosting).toBe(true);
    expect(k.meter).toBeCloseTo(1, 1);
  });
  it('turning round shows the wrong-way warning', () => {
    const { k, sense } = onGrid('zoomer');
    const p = sense.samples[20];
    k.place(p.x, p.z, Math.atan2(-p.tx, -p.tz), sense);
    for (let t = 0; t < 2; t += DT) k.step({ ...NO_INPUT, go: 1 }, DT, sense);
    expect(k.wrongT).toBeGreaterThan(1);
  });
  it('laps are not counted by reversing back and forth over the line', () => {
    const def = TRACKS[0];
    const sense = new TrackSense(def);
    const laps = new LapCounter(sense, sense.total - 10, 3);
    expect(laps.update(2, 1)).toBe('start');
    laps.update(sense.total - 5, 2);
    laps.update(3, 3);
    expect(laps.done).toBe(0);
    expect(laps.lap).toBe(1);
  });
});

describe('Turbo weather on the road', () => {
  const stopDistance = (brake: number) => {
    const { k, sense } = onGrid('zoomer');
    k.weatherBrake = brake;
    for (let i = 0; i < 300; i++) k.step(robot(k, sense), DT, sense);
    const x0 = k.x, z0 = k.z;
    let d = 0, px = x0, pz = z0;
    for (let i = 0; i < 600 && k.vf > 0.3; i++) { k.step({ ...robot(k, sense), go: 0, brake: 1 }, DT, sense); d += Math.hypot(k.x - px, k.z - pz); px = k.x; pz = k.z; }
    return d;
  };
  it('takes longer to stop in the rain, and longer still in a storm', async () => {
    const { weatherBrake } = await import('../src/games/turbo/race/handling');
    const dry = stopDistance(weatherBrake('sun')), rain = stopDistance(weatherBrake('rain')), storm = stopDistance(weatherBrake('heavyrain'));
    expect(rain).toBeGreaterThan(dry * 1.1);
    expect(storm).toBeGreaterThan(rain);
    expect(storm).toBeLessThan(dry * 2); // still stops: kind to small drivers
  });
  it('a gust pushes the car sideways, but the robot still drives a whole lap in the wind', () => {
    const calm = onGrid('pebble'), windy = onGrid('pebble');
    windy.k.wind = 2;
    for (let i = 0; i < 120; i++) { calm.k.step({ ...NO_INPUT, go: 1 }, DT, calm.sense); windy.k.step({ ...NO_INPUT, go: 1 }, DT, windy.sense); }
    expect(Math.hypot(windy.k.x - calm.k.x, windy.k.z - calm.k.z)).toBeGreaterThan(0.3);
    const { k, sense } = onGrid('pebble');
    const laps = new LapCounter(sense, k.spot!.along, 1);
    let off = 0, t = 0;
    for (let i = 0; i < 60 * 120 && !laps.finished; i++) {
      t += DT; k.wind = 1.3 * Math.sin(t * 0.45) + 0.7 * Math.sin(t * 1.3 + 1);
      k.step(robot(k, sense), DT, sense); laps.update(k.spot!.along, t);
      if (k.surface === 'runoff') off++;
    }
    expect(laps.finished).toBe(true);
    expect(off / (t * 60)).toBeLessThan(0.1);
  });
  it('every circuit offers at least one weather, and some offer an evening race', () => {
    for (const t of TRACKS) expect(t.weather.length).toBeGreaterThan(0);
    expect(TRACKS.filter((t) => t.weather.includes('evening')).length).toBeGreaterThanOrEqual(3);
  });
});

describe('driving settings for each player', () => {
  const EASY = { steer: 'buttons', feel: 'gentle', autoGo: true, littleDriver: true, lefty: false, buzz: false };
  const PLAIN = { steer: 'wheel', feel: 'normal', autoGo: false, littleDriver: false, lefty: false, buzz: true };
  let a = '', b = '';
  const as = (id: string) => { choosePlayer(id); return activePlayer()!; };
  beforeAll(() => { a = addPlayer('One', 'robot').id; b = addPlayer('Two', 'penguin').id; });
  beforeEach(() => { localStorage.clear(); as(a).difficulty = 'easy'; as(b).difficulty = 'normal'; });
  afterEach(() => { vi.restoreAllMocks(); });

  it('an Easy player starts as a Little Driver; everyone else with the wheel', () => {
    as(a); expect(loadPrefs()).toEqual(EASY);
    for (const d of ['normal', 'hard', 'expert'] as const) { as(b).difficulty = d; expect(loadPrefs()).toEqual(PLAIN); }
  });
  it('two players on one tablet keep their own', () => {
    as(a); savePrefs({ steer: 'tilt' });
    as(b); savePrefs({ feel: 'quick' });
    as(a); expect(loadPrefs()).toEqual({ ...EASY, steer: 'tilt' });
    as(b); expect(loadPrefs()).toEqual({ ...PLAIN, feel: 'quick' });
  });
  it('starts from what the tablet was set to before, once', () => {
    localStorage.setItem('turbo_drive_prefs', JSON.stringify({ steer: 'wheel', feel: 'quick', autoGo: false }));
    as(a); expect(loadPrefs()).toEqual({ steer: 'wheel', feel: 'quick', autoGo: false, littleDriver: true, lefty: false, buzz: false });
    localStorage.setItem('turbo_drive_prefs', JSON.stringify({ feel: 'normal' }));
    expect(loadPrefs().feel).toBe('quick');
    expect(JSON.parse(localStorage.getItem('turbo_drive_prefs')!)).toEqual({ feel: 'normal' });
  });
  it('the Steering card switches Little Driver, and only keeps what was chosen', () => {
    as(b);
    const c = createDriveControls(document.body), card = steeringRows(c), row = card.querySelector('[aria-label="Little Driver"]')!;
    const [on, off] = row.querySelectorAll('button');
    expect([on, off].every((x) => x.querySelector('.pic svg'))).toBe(true);
    expect(off.getAttribute('aria-pressed')).toBe('true');
    on.click();
    expect(c.root.classList.contains('little')).toBe(true);
    expect(JSON.parse(localStorage.getItem(`turbo_drive_prefs_${b}`)!)).toEqual({ littleDriver: true });
    c.dispose();
  });
  it('steering and Go held by two thumbs never cancel each other', () => {
    as(b);
    for (const steer of ['wheel', 'buttons'] as const) {
      const c = createDriveControls(document.body); c.setPrefs({ steer });
      const q = (s: string) => c.root.querySelector(s)!, on = (el: Element, type: string, id: number, x = 0) => el.dispatchEvent(new PointerEvent(type, { pointerId: id, clientX: x, bubbles: true, cancelable: true }));
      const now = () => { input.update(); const r = c.read(); input.update(); return { ...r, ...c.read() }; };
      const go = q('[aria-label="Go"]'), left = steer === 'wheel' ? q('.tt-wheel') : q('[aria-label="Steer right"]');
      on(left, 'pointerdown', 1, 100); on(left, 'pointermove', 1, 200); on(go, 'pointerdown', 2, 700);
      expect(now()).toMatchObject({ steer: 1, go: 1 });
      // Sliding or lifting one thumb leaves the other alone, whichever goes first
      on(go, 'pointermove', 2, 720); expect(now()).toMatchObject({ steer: 1, go: 1 });
      on(go, 'pointerup', 2); expect(now()).toMatchObject({ steer: 1, go: 0 });
      on(go, 'pointerdown', 3, 700); on(left, 'pointerup', 1); expect(now()).toMatchObject({ steer: 0, go: 1 });
      on(go, 'pointerup', 3); c.dispose();
    }
  });
  it('left-handed and buzz are kept for each player; a Little Driver has no buzz unless it is chosen', () => {
    as(b);
    const parent = document.createElement('div'), c = createDriveControls(parent);
    expect([c.prefs.lefty, c.prefs.buzz]).toEqual([false, true]);
    c.setPrefs({ lefty: true });
    expect(c.root.classList.contains('lefty') && parent.classList.contains('tt-lefty')).toBe(true);
    c.setPrefs({ littleDriver: true }); expect(c.prefs.buzz).toBe(false);
    c.setPrefs({ buzz: true }); expect(loadPrefs().buzz).toBe(true);
    c.dispose();
    as(a); expect([loadPrefs().lefty, loadPrefs().buzz]).toEqual([false, false]);
  });
  it('shows how to drag the wheel for the first two times only', () => {
    as(b);
    const seen = [0, 1, 2].map(() => { const c = createDriveControls(document.body), wheel = c.root.querySelector('.tt-wheel')!, had = !!c.root.querySelector('.tt-hand'); wheel.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1 })); expect(c.root.querySelector('.tt-hand')).toBeNull(); c.dispose(); return had; });
    expect(seen).toEqual([true, true, false]);
  });
  it('a Little Driver boosts by themselves: on a straight, with a full meter', () => {
    let now = 1000; vi.spyOn(performance, 'now').mockImplementation(() => now);
    as(a);
    const c = createDriveControls(document.body);
    const later = (ms: number) => { now += ms; input.update(); return c.read().boost; };
    c.setMeter(3, false); later(0);
    expect(later(300)).toBe(false);
    expect(later(300)).toBe(true);
    c.setMeter(2, true); expect(later(1000)).toBe(false);
    c.setMeter(2.9, false); expect(later(1000)).toBe(false);
    c.setMeter(3, false); input.setTouchButton('brake', true); expect(later(1000)).toBe(false);
    c.dispose();
    as(b);
    const d = createDriveControls(document.body); d.setMeter(3, false); input.setTouchButton('go', true); input.update(); d.read(); now += 2000; input.update();
    expect(d.read().boost).toBe(false);
    d.dispose();
  });
});
