import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DISCOVERY_PACKS } from '../src/discovery/packs';
import { checkExhibit, EXHIBITS } from '../src/discovery/exhibits';
import { walker } from '../src/homework/walk';
import { pickSilly, SILLY, type SillyId } from '../src/homework/museum/silly';
import { canWalk } from '../src/homework/museum/world3d';
import { exhibitCase } from '../src/homework/museum/rooms3d';
import { freshStreak, lift, right, wrong } from '../src/homework/museum/juice';
import { compose } from '../src/core/music';
import { getSave } from '../src/core/state';

describe('walking round a room', () => {
  const g = walker({ bounds: { x0: -5, x1: 5, z0: -5, z1: 5 }, blocks: [{ x0: -1, x1: 1, z0: -1, z1: 1 }] });
  it('goes round what is in the way', () => {
    const from = { x: -3, z: 0 }, way = g.route(from, { x: 3, z: 0 });
    expect(way.length).toBeGreaterThan(1);
    expect(way.at(-1)).toEqual({ x: 3, z: 0 });
    let a = from;
    for (const b of way) { for (let k = 0; k <= 20; k++) expect(g.blocked(a.x + ((b.x - a.x) * k) / 20, a.z + ((b.z - a.z) * k) / 20, 0.3)).toBe(false); a = b; }
  });
  it('goes as near as it can to somewhere solid', () => {
    const end = g.route({ x: -3, z: 0 }, { x: 0, z: 0 }).at(-1)!;
    expect(g.blocked(end.x, end.z)).toBe(false);
    expect(Math.hypot(end.x, end.z)).toBeLessThan(2.4);
  });
  it('keeps the walker inside, and out of solid things', () => {
    const p = { x: 9, z: 0.2 }; g.collide(p); expect(p.x).toBe(5);
    const q = { x: 0.9, z: 0 }; g.collide(q); expect(g.blocked(q.x, q.z, 0.41)).toBe(false);
    const r = walker({ bounds: { x0: -9, x1: 9, z0: -9, z1: 9 }, round: 4, blocks: [] }), s = { x: 6, z: 6 };
    r.collide(s); expect(Math.hypot(s.x, s.z)).toBeCloseTo(4);
  });
});

describe('the cases', () => {
  it('every exhibit has a hello for both children, and Ezra\'s is short', () => {
    for (const e of EXHIBITS) {
      expect(checkExhibit(e, DISCOVERY_PACKS)).toEqual([]);
      expect(e.greet.young.split(/\s+/).length).toBeLessThanOrEqual(12);
      expect(checkExhibit({ ...e, greet: { young: 'one two three four five six seven eight nine ten eleven twelve thirteen', older: 'Hello' } }, DISCOVERY_PACKS).join()).toMatch(/hello/);
    }
    expect(new Set(EXHIBITS.map((e) => e.greet.older)).size).toBe(EXHIBITS.length);
  });
  it('a toy that is awake is silly at most once every two seconds', () => {
    const k = exhibitCase(DISCOVERY_PACKS[0], '#7BC74D');
    k.setState({ done: [true, false, false, false, false, false], gold: false, fresh: true });
    k.update(0.1, 10, false);
    expect(k.play()).toBe(true); expect(k.play()).toBe(false);
    k.update(0.1, 12.1, false); expect(k.play()).toBe(true);
  });
  it('the glass goes up when it wakes and is shut again afterwards', () => {
    const k = exhibitCase(DISCOVERY_PACKS[0], '#7BC74D');
    const glass = k.group.children.find((x) => (x as any).material?.transparent && (x as any).isMesh)!;
    const y0 = glass.position.y;
    k.wake(); for (let t = 0; t < 1; t += 0.05) k.update(0.05, t, false);
    expect(glass.position.y).toBeGreaterThan(y0 + 0.8);
    for (let t = 1; t < 5; t += 0.05) k.update(0.05, t, false);
    expect(glass.position.y).toBeCloseTo(y0);
  });
});

describe('silly moments', () => {
  it('each happens at most once in a visit, and only now and then', () => {
    const seen = new Set<SillyId>();
    expect(pickSilly('animals', seen, () => 0.9)).toBeNull();
    const a = pickSilly('animals', seen, () => 0), b = pickSilly('animals', seen, () => 0);
    expect(new Set([a!.id, b!.id])).toEqual(new Set(['snore', 'ink']));
    expect(pickSilly('animals', seen, () => 0)).toBeNull();
    expect(pickSilly('science', seen, () => 0)).toBeNull();
    for (const x of Object.values(SILLY).flat()) expect(x!.say.young.split(/\s+/).length).toBeLessThanOrEqual(12);
  });
});

describe('sound and feel', () => {
  beforeEach(() => { document.body.replaceChildren(); freshStreak(); });
  it('has its two tunes', () => {
    expect(compose('museum').length).toBeGreaterThan(50);
    expect(compose('sleepover').length).toBeGreaterThan(50);
  });
  it('the coin goes up for each in a row, and no more than five steps', () => {
    expect([1, 2, 3, 9].map(lift)).toEqual([0, 1, 2, 5]);
  });
  it('sparkles for right, wobbles for wrong, and clears both away', () => {
    vi.useFakeTimers();
    const b = document.createElement('button'), box = document.createElement('div');
    box.className = 'hw-round'; box.append(b); document.body.append(box);
    right(b); expect(box.querySelectorAll('.mu-fly i').length).toBeGreaterThan(0);
    wrong(b); expect(b.classList.contains('mu-wobble')).toBe(true);
    vi.advanceTimersByTime(1000);
    expect(box.querySelector('.mu-fly')).toBeNull(); expect(b.classList.contains('mu-wobble')).toBe(false);
    vi.useRealTimers();
  });
});

describe('when the flat museum is used', () => {
  it('without 3D, or when a grown-up asks for Battery saver', () => {
    expect(canWalk()).toBe(false);
    vi.stubGlobal('WebGL2RenderingContext', class {});
    const spy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as any);
    expect(canWalk()).toBe(true);
    getSave().settings.saver = true; expect(canWalk()).toBe(false);
    delete getSave().settings.saver;
    spy.mockRestore(); vi.unstubAllGlobals();
  });
});
