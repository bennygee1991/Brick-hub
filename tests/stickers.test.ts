// @vitest-environment jsdom
/** Stickers: won once, kept for good, and an empty slot says how to win it. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as voice from '../src/core/speak';
import { fam, progressFor, settingsFor, useFamilyStorage } from '../src/family/family';
import { catchUp, openStickerBook, pagesFor } from '../src/homework/stickerBook';
import { award, clearStickerQueue, showStickers } from '../src/homework/stickers';
import { openNumberRocket } from '../src/homework/rocket/world';

const child = (key: string) => fam().family.children.find((c) => c.key === key)!;
const all = (q: string) => [...document.querySelectorAll<HTMLElement>(q)];
const mine = (key = 'ezra') => Object.keys(progressFor(key).stickers ?? {});
beforeEach(() => {
  useFamilyStorage({ getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 } as Storage);
  vi.useFakeTimers(); history.replaceState(null, '', '/?test'); document.body.replaceChildren(); clearStickerQueue();
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

const watch = () => { (window as any).__rocket.example(0); for (let i = 0; i < 12 && !all('.nr-missions').length; i++) all('.nr-ex .btn.green')[0].click(); };

describe('winning stickers', () => {
  it('watching to the end gives exactly one, once', () => {
    const close = openNumberRocket(document.body, { child: child('ezra'), onClose: () => {} });
    watch();
    expect(mine()).toEqual(['rocket:number:watch']);
    expect(all('.sticker-moment')).toHaveLength(1);
    vi.advanceTimersByTime(4000);
    expect(all('.sticker-moment')).toHaveLength(0);
    watch();
    expect(mine()).toHaveLength(1);
    expect(all('.sticker-moment')).toHaveLength(0);
    close();
  });
  it('a mission gives one when its part is won, Extra when it is passed, one moment at a time', () => {
    const close = openNumberRocket(document.body, { child: child('ezra'), onClose: () => {} });
    const r = (window as any).__rocket, sum = (right: number, total: number) => ({ right, wrong: total - right, ticket: null, total });
    r.done(0, 'together', sum(5, 5)); r.done(0, 'own', sum(3, 6)); r.done(0, 'extra', sum(1, 4));
    expect(mine()).toEqual([]);
    r.done(0, 'own', sum(4, 6)); r.done(0, 'extra', sum(3, 4)); r.done(0, 'own', sum(6, 6));
    expect(mine()).toEqual(['rocket:number:mission', 'rocket:number:extra']);
    vi.advanceTimersByTime(1600);
    expect(all('.sticker-moment')).toHaveLength(1);
    vi.advanceTimersByTime(3000);
    expect(all('.sticker-moment .hw-sticker.extra')).toHaveLength(1);
    vi.advanceTimersByTime(4000);
    expect(all('.sticker-moment')).toHaveLength(0);
    close();
  });
  it('waits while its screen is hidden, and is never shown to the other child', () => {
    const box = document.createElement('div'); document.body.append(box);
    award(child('ezra'), 'x:1', { art: '<svg></svg>', kind: 'watch' });
    box.hidden = true; showStickers(box, child('ezra'));
    expect(all('.sticker-moment')).toHaveLength(0);
    box.hidden = false; showStickers(box, child('ebony'));
    expect(all('.sticker-moment')).toHaveLength(0);
  });
});

describe('the Sticker Book', () => {
  it('opens empty for a new child, and an empty slot says how to win it', () => {
    const said = vi.spyOn(voice, 'speak');
    openStickerBook(document.body, child('ezra'), () => {});
    expect(all('.sticker-slot')).toHaveLength(12);
    expect(all('.sticker-slot.got')).toHaveLength(0);
    all('[data-sticker="rocket:number:watch"]')[0].click();
    expect(all('[data-sticker="rocket:number:watch"]')[0].getAttribute('aria-label')).toBe('Empty. Finish Watch Beep at Number Planet.');
    said.mockRestore();
  });
  it('puts each sticker in its own slot, and turns pages', () => {
    award(child('ezra'), 'workshop:packer:watch', null);
    let closed = 0;
    openStickerBook(document.body, child('ezra'), () => { closed++; });
    // Past Number Rocket's three pages
    all('.sb-arrow')[1].click();
    all('.sb-arrow')[1].click();
    all('.sb-arrow')[1].click();
    expect(all('.sticker-slot.got').map((b) => b.dataset.sticker)).toEqual(['workshop:packer:watch']);
    for (let i = 0; i < 9; i++) dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    expect(all('.sticker-slot').map((b) => b.dataset.sticker)).toEqual(['hub:ticket', 'hub:plan', 'hub:biscuit', 'hub:flowers']);
    dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(closed).toBe(1);
    expect(all('.sticker-book')).toHaveLength(0);
  });
  it('every sticker has its own name, and each child sees their own places', () => {
    for (const key of ['ezra', 'ebony']) {
      const ids = pagesFor(child(key)).flatMap((p) => p.stickers.map((s) => s.id));
      expect(new Set(ids).size).toBe(ids.length);
    }
    expect(pagesFor(child('ezra')).map((p) => p.stickers.length)).toEqual([12, 12, 11, 12, 12, 14, 24, 4, 9, 4]);
    expect(pagesFor(child('ebony')).map((p) => p.stickers.length)).toEqual([24, 3, 24, 16, 32, 4, 12, 4]);
  });
  it('a hidden table has no page, unless there are stickers on it already', () => {
    settingsFor('ezra').roomTables = ['spell'];
    expect(pagesFor(child('ezra')).map((p) => p.id)).toEqual(['hub']);
    award(child('ezra'), 'quest:meadow:watch', null);
    expect(pagesFor(child('ezra')).map((p) => p.id)).toEqual(['quest', 'quest', 'hub']);
  });
  it('things done before there were stickers are in the book already, with nothing lost', () => {
    const p = progressFor('ebony');
    p.rocket = { '3:number': { watched: true, together: 5, own: 6, extra: 4, part: '2026-09-01' }, '3:add': { watched: true, extra: 1 } };
    p.days['2026-09-02'] = { ...p.days['2026-09-02'], correct: 30, wrong: 0, seconds: 1, rounds: 1, ticket: true } as any;
    catchUp(child('ebony')); catchUp(child('ebony'));
    expect(p.stickers).toMatchObject({ 'rocket:number:mission': '2026-09-01', 'hub:ticket': '2026-09-02' });
    expect(mine('ebony').sort()).toEqual(['hub:ticket', 'rocket:add:watch', 'rocket:number:extra', 'rocket:number:mission', 'rocket:number:watch']);
    expect(p.rocket!['3:number'].own).toBe(6);
  });
});
