import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseLevel, type LevelData } from '../src/games/bobbin/levels';
import { B, BOBBIN_FEEL, isOneWay, isSolid, newHero, PUFF_BOUNCE, PUFF_HELD, rideDir, ridePoint, SOCK_BOUNCE, stepHero, type Ride } from '../src/games/bobbin/physics';
import { profileFor } from '../src/games/bobbin/profiles';
import { reach, validateLevel } from '../src/games/bobbin/reach';
import { NO_INPUT, Sim, type SimEvent, type SimInput } from '../src/games/bobbin/sim';

const load = (id: string) => parseLevel(id, readFileSync(`${process.cwd()}/src/games/bobbin/levels/${id}.tmj`, 'utf8'));
const normal = profileFor('normal');
/** An empty street 40 wide with its floor at row 12, and whatever is added. */
const W = 40, H = 14;
function street(add: Partial<LevelData> = {}, cells: [number, number, B][] = []): LevelData {
  const t = new Uint8Array(W * H).fill(0);
  for (let x = 0; x < W; x++) t[12 * W + x] = t[13 * W + x] = B.Ground;
  for (const [x, y, b] of cells) t[y * W + x] = b;
  return { ...load('1-1'), id: '3-9', theme: 'rooftops', grid: { w: W, h: H, t }, helpers: [], start: { x: 2, y: 11 }, bell: { x: 37, y: 11 }, buttons: [], coins: [], page: null, spools: [{ x: 1, y: 11 }], secrets: [], clues: [], baddies: [], platforms: [], items: [], doors: [], bridges: [], plantSpots: [], gusts: [], rides: [], stairs: [], npcs: [], lanterns: [], deco: [], ...add };
}
const place = (s: Sim, x: number, y: number, more = {}) => Object.assign(s.hero, newHero(x, y), more);
function run(sim: Sim, secs: number, inp: (s: Sim, t: number) => Partial<SimInput> = () => ({}), until?: (e: SimEvent[]) => boolean): SimEvent[] {
  const all: SimEvent[] = [];
  for (let i = 0; i < secs * 60 && !sim.finished; i++) { sim.step(1 / 60, { ...NO_INPUT, ...inp(sim, i / 60) }); all.push(...sim.events); if (until?.(sim.events)) break; }
  return all;
}
const has = (ev: SimEvent[], t: SimEvent['t']) => ev.some((e) => e.t === t);
const line: Ride = { kind: 'line', x: 6, y: 5, x2: 22, y2: 9, socks: [] };

describe('World 3 and 4 tiles', () => {
  it('are solid, or can be jumped up through', () => {
    expect([B.Roof, B.Chimney, B.Slate, B.Brick].map(isSolid)).toEqual([true, true, true, true]);
    expect([B.Sill, B.Gutter, B.Puff].map((t) => [isSolid(t), isOneWay(t)])).toEqual([[false, true], [false, true], [false, true]]);
  });
});

describe('Washing lines', () => {
  it('carry Bobbin to the low end with no steering, whichever end is lower', () => {
    for (const r of [line, { ...line, y: 9, y2: 5 }]) {
      const sim = new Sim(street({ rides: [r] }), { profile: normal }), p = ridePoint(r, 0.5);
      place(sim, p.x - 0.5, p.y - 1.4, { vy: 1 });
      const ev = run(sim, 4, undefined, (e) => has(e, 'zipOff'));
      expect(ev.filter((e) => e.t === 'zip').length).toBe(1);
      expect(Math.abs(sim.hero.x + 0.3 - (rideDir(r) > 0 ? r.x2 : r.x))).toBeLessThan(1);
      expect(has(run(sim, 1), 'land')).toBe(true);
    }
  });

  it('let go with a hop when Jump is pressed', () => {
    const sim = new Sim(street({ rides: [line] }), { profile: normal }), p = ridePoint(line, 0.3);
    place(sim, p.x - 0.5, p.y - 1.4, { vy: 1 });
    run(sim, 1, undefined, (e) => has(e, 'zip'));
    run(sim, 0.3);
    const y = sim.hero.y, ev = run(sim, 0.1, (_s, t) => ({ jumpPressed: t === 0, jumpHeld: true }));
    expect(has(ev, 'zipOff')).toBe(true);
    expect(sim.hero.y).toBeLessThan(y);
    expect(sim.hero.vx).toBeGreaterThan(3);
  });

  it('have socks that boing Bobbin up when he lands on one', () => {
    const r = { ...line, y: 9, y2: 9.2, socks: [0.5] }, sim = new Sim(street({ rides: [r] }), { profile: normal }), p = ridePoint(r, 0.5);
    place(sim, p.x - 0.5, Math.floor(p.y) - 3, { vy: 2 });
    const ev = run(sim, 2, undefined, (e) => has(e, 'sock'));
    expect(has(ev, 'sock')).toBe(true);
    expect(sim.hero.vy).toBeCloseTo(-SOCK_BOUNCE, 5);
  });

  it('count for the validator: a coin only a line can reach', () => {
    const wall: [number, number, B][] = Array.from({ length: 10 }, (_, y) => [24, y + 2, B.Brick]);
    const high = street({ bell: { x: 4, y: 11 }, coins: [{ x: 22, y: 8, i: 0 }] }, [...wall, [3, 9, B.Sill], [4, 9, B.Sill], [5, 6, B.Sill], [6, 6, B.Sill]]);
    expect(validateLevel({ ...high, coins: [{ x: 14, y: 2, i: 0 }] }).map((p) => p.what)).toContain('Dragon Coin 1');
    const sock = { ...line, x: 10, y: 9, x2: 18, y2: 9.1, socks: [0.5] };
    expect(validateLevel({ ...high, coins: [{ x: 14, y: 4, i: 0 }], rides: [sock] })).toEqual([]);
    expect(reach({ ...high, rides: [line] }).reaches(20, 8)).toBe(true);
  });
});

describe('Chimney puffs, vanes and clock hands', () => {
  it('lift a gliding Bobbin only while the chimney is puffing', () => {
    const d = street({ gusts: [{ x: 10, y: 2, w: 3, h: 10, period: 2, on: 1 }] });
    const rise = (from: number) => { const s = new Sim(d, { profile: normal }); s.time = from; place(s, 11, 8, { vy: 1 }); run(s, 0.6, () => ({ jumpHeld: true })); return 8 - (s.hero.y + s.hero.h - 1); };
    expect(rise(0)).toBeGreaterThan(1);
    expect(rise(1.1)).toBeLessThan(0);
  });

  it('carry Bobbin round on a weathervane, and up on a clock hand', () => {
    const vane = { kind: 'vane' as const, x: 15, y: 7, w: 2, range: 0, speed: 0.06, cx: 15, cy: 7, r: 3, phase: 0.25, look: 'fish' };
    const s = new Sim(street({ platforms: [vane] }), { profile: normal }), p = s.platforms[0];
    s.hero.x = p.x + 0.7; s.hero.y = p.y - s.hero.h - 0.05; s.hero.vy = 1;
    const x0 = p.x;
    run(s, 2);
    expect(s.riding).toBe(p);
    expect(Math.abs(p.x - x0)).toBeGreaterThan(1);
    const hand = new Sim(street({ platforms: [{ ...vane, kind: 'hand', speed: 3, phase: 0, look: undefined }] }), { profile: normal }), y0 = hand.platforms[0].y;
    run(hand, 10);
    // Three turns a minute: ten seconds is half a turn
    expect(hand.platforms[0].x + hand.platforms[0].w / 2).toBeCloseTo(12, 1);
    expect(hand.platforms[0].y).toBeCloseTo(y0, 1);
  });
});

describe('Rooftop folk', () => {
  it('a bonked Night Patrol Gosling dozes off, then wanders home', () => {
    const s = new Sim(street({ baddies: [{ kind: 'nightgosling', x: 12, y: 11, range: 0, speed: 1 }] }), { profile: normal }), b = s.baddies[0];
    s.hero.x = b.x; s.hero.y = b.y - 1.2; s.hero.vy = 4;
    expect(has(run(s, 0.5, undefined, (e) => has(e, 'bonk')), 'bonk')).toBe(true);
    place(s, 2, 11);
    run(s, 2.5);
    expect(b.state).toBe('dizzy');
    run(s, 3.5);
    expect(b.state).toBe('gone');
  });

  it('a Pincushion Roly cannot be bonked: the first touch only bounces, the next costs a heart', () => {
    const s = new Sim(street({ baddies: [{ kind: 'roly', x: 12, y: 11, range: 0, speed: 1 }] }), { profile: normal }), b = s.baddies[0];
    const onto = () => { s.hero.x = b.x; s.hero.y = b.y - 1.1; s.hero.vy = 4; return run(s, 0.5, undefined, (e) => has(e, 'pointy') || has(e, 'hurt')); };
    expect(has(onto(), 'pointy')).toBe(true);
    expect(s.hearts).toBe(normal.hearts);
    run(s, 2);
    expect(has(onto(), 'hurt')).toBe(true);
    expect([s.hearts, b.state, s.bonks]).toEqual([normal.hearts - 1, 'walk', 0]);
  });

  it('a pigeon hops, and flaps away when bonked', () => {
    const s = new Sim(street({ baddies: [{ kind: 'pigeon', x: 12, y: 11, range: 0, speed: 1 }] }), { profile: normal }), b = s.baddies[0];
    const ys: number[] = []; run(s, 2, () => { ys.push(b.y); return {}; });
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(1);
    s.hero.x = b.x; s.hero.y = b.y - 1.4; s.hero.vy = 6;
    expect(has(run(s, 1, undefined, (e) => has(e, 'bonk')), 'bonk')).toBe(true);
    expect(b.state).toBe('leaving');
  });

  it('a friend speaks once each visit', () => {
    const s = new Sim(street({ npcs: [{ who: 'dozy', x: 6, y: 11, say: 'Mind how you go!' }] }), { profile: normal });
    const ev = run(s, 4, (_s, t) => ({ x: t < 1.2 ? 1 : t < 2.4 ? -1 : 1 }));
    expect(ev.filter((e) => e.t === 'npc')).toEqual([{ t: 'npc', i: 0 }]);
  });

  it('lights every lantern, and says so on the last one', () => {
    const s = new Sim(street({ lanterns: [4, 7, 10, 13, 16].map((x) => ({ x, y: 11 })) }), { profile: normal });
    const lit = run(s, 4, () => ({ x: 1 })).filter((e) => e.t === 'lantern');
    expect(lit.map((e) => e.t === 'lantern' && e.all)).toEqual([false, false, false, false, true]);
    expect(s.lit.every(Boolean)).toBe(true);
  });
});

describe('Up in the clouds', () => {
  it('a bouncy cloud throws Bobbin up, higher with Jump held', () => {
    const d = street({}, [[10, 9, B.Puff], [11, 9, B.Puff]]);
    for (const [held, v] of [[false, PUFF_BOUNCE], [true, PUFF_HELD]] as const) {
      const h = Object.assign(newHero(10, 7), { vy: 3 });
      let r = stepHero(h, { x: 0, jumpHeld: held, jumpPressed: false }, d.grid, 1 / 60);
      for (let i = 0; i < 90 && r.ride !== 'puff'; i++) r = stepHero(h, { x: 0, jumpHeld: held, jumpPressed: false }, d.grid, 1 / 60);
      expect(r.ride).toBe('puff');
      expect(h.vy).toBe(-v);
    }
    expect(PUFF_HELD).toBeGreaterThan(BOBBIN_FEEL.jumpSpeed);
  });

  it('cloud stairs come out one by one after Bobbin lands on the star, and stay', () => {
    const cells: [number, number][] = [[14, 10], [16, 8], [18, 6]], s = new Sim(street({ stairs: [{ x: 10, y: 9, w: 3, h: 4, cells }] }), { profile: normal });
    const at = ([x, y]: [number, number]) => s.d.grid.t[y * W + x];
    run(s, 0.5);
    expect(cells.map(at)).toEqual([0, 0, 0]);
    place(s, 11, 9, { vy: 2 });
    const ev = run(s, 1);
    expect(ev.filter((e) => e.t === 'cloud').length).toBe(3);
    expect(cells.map(at)).toEqual([B.Cloud, B.Cloud, B.Cloud]);
    // The validator climbs them
    const top = street({ stairs: [{ x: 10, y: 9, w: 3, h: 4, cells }], coins: [{ x: 18, y: 4, i: 0 }] });
    expect(validateLevel(top)).toEqual([]);
    expect(validateLevel({ ...top, stairs: [] }).map((p) => p.what)).toEqual(['Dragon Coin 1']);
  });

  it('a rainbow is a fast slide, downhill all the way', () => {
    const r: Ride = { kind: 'rainbow', x: 8, y: 4, x2: 22, y2: 11, socks: [] };
    for (let i = 1; i <= 20; i++) expect(ridePoint(r, i / 20).y).toBeGreaterThan(ridePoint(r, (i - 1) / 20).y);
    const s = new Sim(street({ rides: [r] }), { profile: normal }), p = ridePoint(r, 0.1);
    place(s, p.x - 0.5, Math.floor(p.y) - 2, { vy: 2 });
    const ev = run(s, 4, undefined, (e) => has(e, 'zipOff'));
    expect(ev.find((e) => e.t === 'zip')).toEqual({ t: 'zip', kind: 'rainbow' });
    expect(s.hero.x).toBeGreaterThan(20);
  });

  it('a Sky Gosling floats up and down on its kite', () => {
    const s = new Sim(street({ baddies: [{ kind: 'skygosling', x: 20, y: 6, range: 3, speed: 1 }] }), { profile: normal }), ys: number[] = [];
    run(s, 4, () => { ys.push(s.baddies[0].y); return {}; });
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(1);
  });
});

describe('The Paper Boat Parade', () => {
  it('floats Bobbin to the square, hopping the goslings, past eight lanterns', () => {
    const sim = new Sim(load('3-f'), { profile: normal });
    const ev = run(sim, 90, (s) => {
      const hx = s.hero.x, goose = s.baddies.some((b) => b.state === 'walk' && b.x - hx > 0 && b.x - hx < 2.4);
      return s.cartDone ? { x: 1 } : { jumpPressed: goose && s.hero.onGround, jumpHeld: goose || !s.hero.onGround, x: s.riding ? 0 : (s.cart!.x + 1 - hx) * 0.8 };
    });
    expect(has(ev, 'cartEnd')).toBe(true);
    expect(has(ev, 'page')).toBe(true);
    expect(sim.lit.every(Boolean)).toBe(true);
    expect(sim.finished).toBe('bell');
  });
});
