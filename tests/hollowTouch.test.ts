import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { newHollow, paintFarm, placeBuilding, type HollowState } from '../src/games/hollow/sim';
import { fits, keepIn, newStroke, onPreview, sizeOf, strokeCell, undoStroke, type Placing } from '../src/games/hollow/touch';
import { idx } from '../src/games/hollow/world';

const speak = vi.fn(), hush = vi.fn();
vi.mock('../src/core/speak', async (real) => ({ ...(await real<object>()), speak: (...a: unknown[]) => { speak(...a); return Promise.resolve(); }, hush: () => hush() }));
const { createHollowHud, GRANITE, HAZEL, sayTime } = await import('../src/games/hollow/hud');

const plans = (s: HollowState) => JSON.stringify([[...s.marks].sort(), [...s.stores].sort(), [...s.tidy].sort(), [...s.farms], s.buildings, s.inv]);

describe('a brush stroke', () => {
  it('paints each cell once, and the first cell decides paint or rub out', () => {
    const s = newHollow(7);
    const k = newStroke(s, 'dig', 12, 3);
    expect([strokeCell(s, k, 12, 3), strokeCell(s, k, 12, 3), strokeCell(s, k, 13, 3)]).toEqual([true, 'same', true]);
    expect(s.marks.has(idx(12, 3)) && s.marks.has(idx(13, 3))).toBe(true);
    const rub = newStroke(s, 'dig', 12, 3);
    strokeCell(s, rub, 12, 3); strokeCell(s, rub, 14, 3);
    expect(s.marks.has(idx(12, 3))).toBe(false);
    expect(s.marks.has(idx(14, 3))).toBe(false);
  });

  it('takes everything back if it turns out to be a pinch', () => {
    const s = newHollow(7);
    paintFarm(s, 14, 1, true);
    const farm = s.farms.get(idx(14, 1))!; farm.stage = 1; farm.grow = 0.6;
    const bed = placeBuilding(s, 'bed', 8, 3)!; bed.paid = true; s.inv.wood -= 2;
    const before = plans(s);
    for (const [tool, cells] of [['dig', [[12, 3], [13, 3]]], ['farm', [[14, 1], [15, 1]]], ['store', [[9, 3], [10, 3]]], ['tidy', [[8, 3], [9, 3]]]] as const) {
      const k = newStroke(s, tool, cells[0][0], cells[0][1]);
      for (const [x, y] of cells) strokeCell(s, k, x, y);
      if (tool !== 'store') expect(plans(s), tool).not.toBe(before);
      undoStroke(k);
      expect(plans(s), tool).toBe(before);
    }
    expect(s.farms.get(idx(14, 1))!.grow).toBe(0.6);
  });
});

describe('a preview', () => {
  const room: Placing = { tool: 'room', id: 'bedroom' }, bed: Placing = { tool: 'build', id: 'bed' };
  it('knows its size, stays on the hill, and changes nothing until it is ticked', () => {
    const s = newHollow(7), before = plans(s);
    expect(sizeOf(room)).toEqual({ w: 4, h: 2 });
    expect(keepIn(room, 27, 0)).toEqual({ x: 24, y: 1 });
    expect(fits(s, room, { x: 13, y: 5 })).toBe(true);
    expect(fits(s, room, { x: 13, y: 2 })).toBe(false);
    expect(fits(s, bed, { x: 9, y: 3 })).toBe(true);
    expect(onPreview(room, { x: 13, y: 5 }, 16, 4)).toBe(true);
    expect(onPreview(room, { x: 13, y: 5 }, 17, 4)).toBe(false);
    expect(onPreview(room, { x: 13, y: 5 }, 14, 3)).toBe(false);
    expect(plans(s)).toBe(before);
  });
});

describe('the Hollow speaks', () => {
  const none = () => {};
  const make = (over = {}) => createHollowHud(document.body, { onHome: none, onTool: none, onFloor: none, onZoom: none, onHazel: none, onGoal: none, onConfirm: none, onBook: none, onSing: none, ...over });
  beforeEach(() => { document.body.innerHTML = ''; speak.mockClear(); hush.mockClear(); vi.useFakeTimers(); });
  afterEach(() => vi.useRealTimers());

  it('says each bubble once, in its own voice, and stops the line before', () => {
    const hud = make();
    hud.say(GRANITE, 'Dig a home!', 1000, 'granite');
    expect(speak).toHaveBeenCalledTimes(1);
    expect(speak.mock.calls[0]).toEqual(['Dig a home!', expect.objectContaining({ rate: 0.85 })]);
    hud.say(HAZEL, 'Hello, hello!', 1000, 'hazel');
    expect(hush).toHaveBeenCalledTimes(2);
    expect(speak.mock.calls[1][1].rate).toBe(1);
  });

  it('stays up long enough to hear, and says it again when asked', () => {
    const hud = make();
    const line = 'Plant 3 farm patches. Berries grow outside, mushrooms underground.';
    hud.say(GRANITE, line, 1000, 'granite');
    const bubble = document.querySelector('.hollow-bubble')!;
    vi.advanceTimersByTime(sayTime(line, 1000) - 50);
    expect(bubble.classList.contains('on')).toBe(true);
    (bubble.querySelector('.say-again') as HTMLElement).click();
    expect(speak).toHaveBeenCalledTimes(2);
    expect(speak.mock.calls[1][0]).toBe(line);
    vi.advanceTimersByTime(sayTime(line, 0) + 50);
    expect(bubble.classList.contains('on')).toBe(false);
  });

  it('shows a tick and a cross by a preview, with the tick faded when it does not fit', () => {
    const onConfirm = vi.fn();
    const hud = make({ onConfirm });
    const box = document.querySelector('.hollow-confirm') as HTMLElement;
    expect(box.style.display).toBe('none');
    hud.confirm({ x: 300, y: 300, ok: false });
    expect(box.style.display).toBe('');
    expect(box.querySelector('[aria-label="Put it here"]')!.classList.contains('cant')).toBe(true);
    (box.querySelector('[aria-label="Not here"]') as HTMLElement).click();
    expect(onConfirm).toHaveBeenCalledWith(false);
    hud.confirm(null);
    expect(box.style.display).toBe('none');
  });
});
