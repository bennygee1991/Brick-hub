/** The Moonscale Door, and the buttons made for the youngest. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { input } from '../src/core/input';
import { mergeGame } from '../src/family/gameMerge';
import { coinTimes, DOOR_NEEDS, doorState, openTheDoor, slotAt } from '../src/games/bobbin/ending';
import { OUTFITS } from '../src/games/bobbin/outfits';
import { isOpen, levelProg, mapPath, progress, type BobbinProgress } from '../src/games/bobbin/progress';
import { ENDING, ENDING_TEASE } from '../src/games/bobbin/story';
import { keepUp } from '../src/games/bobbin/view';
import { ALL_COINS } from '../src/games/bobbin/worlds';
import { touchControls } from '../src/ui/touchControls';

const withCoins = (n: number): BobbinProgress => {
  const p = progress({ games: {} } as never);
  for (const id of mapPath()) { const l = levelProg(p, id); l.done = id !== '4-f'; l.coins = l.coins.map(() => n-- > 0); }
  p.owned = ['classic']; p.door.opened = false; p.worlds[4].done = false;
  return p;
};

describe('The Moonscale Door', () => {
  it('needs 34 coins, says how many are missing, and never asks twice', () => {
    expect(DOOR_NEEDS).toBe(34);
    expect(doorState(withCoins(33))).toEqual({ state: 'short', have: 33, need: 1 });
    expect(doorState(withCoins(34))).toEqual({ state: 'open', have: 34, need: 0 });
    const p = withCoins(20); p.door.opened = true;
    expect(doorState(p)).toEqual({ state: 'open', have: 20, need: 0 });
  });

  it('opens once: the flags, the level and the Little Dragon outfit are kept, and given only once', () => {
    const p = withCoins(40);
    expect(isOpen(p, '4-f')).toBe(true);
    expect(openTheDoor(p)).toBe(true);
    expect(openTheDoor(p)).toBe(false);
    expect([p.door.opened, p.worlds[4].done, p.levels['4-f'].done]).toEqual([true, true, true]);
    expect(p.owned).toEqual(['classic', 'dragon']);
    expect(OUTFITS.find((o) => o.id === 'dragon')).toMatchObject({ price: 0, gift: expect.any(String) });
    // Joined with a tablet that has not seen it, it is still open
    const both = mergeGame('bobbin', p, withCoins(10)) as BobbinProgress;
    expect([both.door.opened, both.owned.filter((x) => x === 'dragon').length]).toEqual([true, 1]);
  });

  it('has a slot for every coin, none on top of another, and counts slowly to ten before it hurries', () => {
    const at = Array.from({ length: ALL_COINS }, (_, i) => slotAt(i));
    at.forEach(([x, y], i) => at.slice(i + 1).forEach(([a, b]) => expect(Math.hypot(x - a, y - b)).toBeGreaterThan(0.4)));
    const t = coinTimes(48), gaps = t.slice(1).map((x, i) => x - t[i]);
    expect(Math.min(...gaps.slice(0, 9))).toBeGreaterThan(0.5);
    expect(gaps[46]).toBeCloseTo(0.12);
    expect(t[47]).toBeLessThan(15);
    expect(coinTimes(0)).toEqual([]);
  });

  it('is told in short lines', () => { for (const c of [...ENDING, ...ENDING_TEASE]) expect(c.text.length).toBeLessThan(80); });
});

describe('Big buttons', () => {
  beforeEach(() => { document.body.innerHTML = ''; });
  afterEach(() => input.reset());
  const ev = (type: string, x: number, id = 1) => Object.assign(new Event(type, { bubbles: true, cancelable: true }), { pointerId: id, clientX: x, clientY: 0 });

  it('are two arrows in place of the stick, and push left or right at full speed', () => {
    const off = touchControls(document.body, undefined, { mode: 'arrows' });
    expect((document.querySelector('.stick-zone') as HTMLElement).style.display).toBe('none');
    const [left, right] = [...document.querySelectorAll('.walker')];
    expect([left, right].map((b) => b.getAttribute('aria-label'))).toEqual(['Left', 'Right']);
    const x = () => { input.update(); return input.move.x; };
    right.dispatchEvent(ev('pointerdown', 5));
    expect(x()).toBe(1);
    // A second thumb on the other arrow wins, and lifting it goes back to the first
    left.dispatchEvent(ev('pointerdown', -5, 2));
    expect(x()).toBe(-1);
    left.dispatchEvent(ev('pointerup', -5, 2));
    expect(x()).toBe(1);
    right.dispatchEvent(ev('pointerup', 5));
    expect(x()).toBe(0);
    right.dispatchEvent(ev('pointerdown', 5));
    window.dispatchEvent(new Event('blur'));
    expect(x()).toBe(0);
    off();
    expect(document.querySelector('.walker')).toBeNull();
  });

  it('leave the stick alone unless asked for', () => {
    const off = touchControls(document.body);
    expect(document.querySelector('.walker')).toBeNull();
    expect((document.querySelector('.stick-zone') as HTMLElement).style.display).toBe('');
    off();
  });
});

it('a calm camera is slow close by, and keeps up before Bobbin can leave the page', () => {
  expect(keepUp(1, 0.5)).toBe(0.5);
  expect(keepUp(-6, 0.5)).toBe(1);
  expect(keepUp(0, 1)).toBe(1);
});
