import { describe, expect, it } from 'vitest';
import { courierRank, RANKS } from '../src/games/comet/progress';
import { buildInterior, HALL_R } from '../src/games/comet/interior';

// jsdom has no 2D canvas: a do-nothing one is enough to build the scene
const noop = (): unknown => new Proxy(() => {}, { get: (_t, k) => (k === 'then' ? undefined : noop()), apply: () => noop() });
HTMLCanvasElement.prototype.getContext = (() => noop()) as never;

describe('Comet Central: courier ranks', () => {
  it('starts as a Rookie Courier and climbs with deliveries', () => {
    expect(courierRank(0)).toMatchObject({ name: 'Rookie Courier', next: 'Courier', toNext: 10, progress: 0 });
    expect(courierRank(6).toNext).toBe(4);
    expect(courierRank(10).name).toBe('Courier');
    expect(courierRank(24).name).toBe('Courier');
    expect(courierRank(25).name).toBe('Senior Courier');
    expect(courierRank(500)).toMatchObject({ name: 'Star Courier', next: null, progress: 1 });
  });
  it('ranks go up in order', () => {
    for (let i = 1; i < RANKS.length; i++) expect(RANKS[i].at).toBeGreaterThan(RANKS[i - 1].at);
  });
});

describe('Comet Central: the concourse and the hover-cart', () => {
  const drive = (im: ReturnType<typeof buildInterior>, tx: number, tz: number, secs = 12) => {
    const hits: string[] = [];
    for (let t = 0; t < secs; t += 1 / 30) {
      const want = Math.atan2(tx - im.cart.x, tz - im.cart.z);
      const a = Math.atan2(Math.sin(want - im.cart.h), Math.cos(want - im.cart.h));
      const d = Math.hypot(tx - im.cart.x, tz - im.cart.z);
      const hit = im.update(1 / 30, t, { turn: Math.max(-1, Math.min(1, -a * 2)), throttle: d > 0.6 ? 1 : 0, boost: false });
      if (hit) { hits.push(hit); im.cart.v = 0; break; }
    }
    return hits;
  };

  it('has eight bays with the open ones first round from the dock', () => {
    const im = buildInterior({ animal: 'fox', colour: '#FF8C42' }, '#FFC93C');
    expect(im.bays.map((b) => b.id)).toEqual(['dock', 'hangar', 'mission', 'office', 'showroom', 'cargo', 'race', 'shop']);
    expect(im.bays.filter((b) => !b.closed).map((b) => b.id)).toEqual(['dock', 'hangar', 'mission', 'office']);
    for (const b of im.bays) expect(Math.hypot(b.x, b.z)).toBeLessThan(HALL_R - 3);
    im.dispose();
  });

  it('rolling onto a pad opens it once, and you must roll off to use it again', () => {
    const im = buildInterior({ animal: 'fox', colour: '#FF8C42' }, '#FFC93C');
    im.placeAt('dock');
    // Starting on the dock pad does not throw you straight back out
    expect(im.update(1 / 30, 0, null)).toBeNull();
    const hangar = im.bays.find((b) => b.id === 'hangar')!;
    expect(drive(im, hangar.x, hangar.z)).toEqual(['hangar']);
    // Sitting on it does nothing more
    for (let i = 0; i < 30; i++) expect(im.update(1 / 30, i / 30, null)).toBeNull();
    const mission = im.bays.find((b) => b.id === 'mission')!;
    expect(drive(im, mission.x, mission.z)).toEqual(['mission']);
    expect(drive(im, hangar.x, hangar.z)).toEqual(['hangar']);
    im.dispose();
  });

  it('the wall, the info desk and the planters stop the cart', () => {
    const im = buildInterior({ animal: 'fox', colour: '#FF8C42' }, '#FFC93C');
    im.placeAt('dock');
    // Straight at the desk in the middle
    drive(im, 0, 0, 6);
    expect(Math.hypot(im.cart.x, im.cart.z)).toBeGreaterThan(5);
    // Straight at the wall
    im.cart.x = 0; im.cart.z = 0; im.cart.h = Math.PI / 2 + 0.3;
    im.cart.z = 8;
    for (let t = 0; t < 8; t += 1 / 30) im.update(1 / 30, t, { turn: 0, throttle: 1, boost: true });
    expect(Math.hypot(im.cart.x, im.cart.z)).toBeLessThan(HALL_R);
    im.dispose();
  });

  it('the cart stops on its own when you let go, and Brake backs up', () => {
    const im = buildInterior({ animal: 'fox', colour: '#FF8C42' }, '#FFC93C');
    im.placeAt('dock');
    for (let i = 0; i < 20; i++) im.update(1 / 30, i / 30, { turn: 0, throttle: 1, boost: false });
    expect(im.cart.v).toBeGreaterThan(4);
    for (let i = 0; i < 60; i++) im.update(1 / 30, i / 30, { turn: 0, throttle: 0, boost: false });
    expect(im.cart.v).toBeLessThan(0.1);
    for (let i = 0; i < 20; i++) im.update(1 / 30, i / 30, { turn: 0, throttle: -1, boost: false });
    expect(im.cart.v).toBeLessThan(0);
    im.dispose();
  });
});
