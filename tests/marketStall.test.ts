// @vitest-environment jsdom
/** The Market Stall, and Maths Quest's stickers and treasure chest. */
import * as THREE from 'three';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fam, progressFor, today, useFamilyStorage, type Child } from '../src/family/family';
import { openPlay } from '../src/homework/play/play';
import { CUSTOMERS_A_DAY, fewest, makeOrders, slideBack, tillFor } from '../src/homework/quest/play/customers';
import { marketStall } from '../src/homework/quest/play/marketStall';
import { REGIONS } from '../src/homework/quest/regions';
import { QUEST } from '../src/homework/quest/world';
import { ALL_SKILLS, seeded } from '../src/homework/questions';
import { catchUp, pagesFor } from '../src/homework/stickerBook';
import { award, clearStickerQueue, hasSticker } from '../src/homework/stickers';
import { trophyModel, trophyState } from '../src/homework/trophies';
import { stationsFor } from '../src/homework/worlds/world';

const kid = (key: string): Child => fam().family.children.find((c) => c.key === key)!;
const total = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
beforeEach(() => {
  document.body.replaceChildren(); clearStickerQueue();
  useFamilyStorage({ getItem: () => null, setItem: () => {} });
});

describe('who comes to the stall', () => {
  it('can always be served from the till, with prices that suit each child', () => {
    const r = seeded(5);
    for (let i = 0; i < 300; i++) for (const young of [true, false]) {
      const orders = makeOrders(r, young), till = tillFor(young);
      expect(orders).toHaveLength(young ? 6 : 8);
      expect(new Set(orders.map((o) => o.total)).size).toBe(orders.length);
      for (const o of orders) {
        expect(o.total).toBe(total(o.buys.map((b) => b.p)));
        const pay = fewest(o.due, till);
        expect(total(pay)).toBe(o.due); expect(pay.length).toBeLessThanOrEqual(10);
        if (young) { expect(o.buys).toHaveLength(1); expect(o.pays).toBeNull(); expect(o.due).toBe(o.total); expect(o.due).toBeGreaterThanOrEqual(1); expect(o.due).toBeLessThanOrEqual(10); } else {
          expect(o.total).toBeLessThan(500); expect(o.total % 5).toBe(0);
          expect([100, 200, 500]).toContain(o.pays); expect(o.due).toBe(o.pays! - o.total); expect(o.due).toBeGreaterThan(0);
        }
      }
    }
    for (const young of [true, false]) for (const id of marketStall.skills!({ young } as never)) expect(ALL_SKILLS.some((s) => s.id === id), id).toBe(true);
  });
  it('slides back only what is too much', () => {
    expect(slideBack([5, 2, 2], 7)).toEqual([5, 2]);
    expect(slideBack([10], 7)).toEqual([]);
    expect(slideBack([5], 7)).toEqual([5]);
  });
});

describe('playing it', () => {
  const pointer = (type: string, x: number, y: number) => Object.assign(new MouseEvent(type, { bubbles: true, clientX: x, clientY: y }), { pointerId: 1 });
  function open(key: string) {
    vi.useFakeTimers();
    history.replaceState({}, '', '/?test');
    const p = document.createElement('div'); document.body.append(p);
    const done = vi.fn(), close = openPlay(p, { child: kid(key), world: 'quest', activity: 'maths3', game: marketStall, ctx: { young: key === 'ezra', c: kid(key) } as never, onClose: done });
    const t = (window as unknown as { __stall: { state(): { at: number; order: { due: number }; dish: number[]; tries: number; right: number; busy: boolean; till: number[] }; fewest(): number[] } }).__stall;
    p.querySelector<HTMLElement>('.ms-till')!.getBoundingClientRect = () => ({ left: 0, top: 500, width: 1000, height: 120, right: 1000, bottom: 620, x: 0, y: 500 }) as DOMRect;
    const coin = (v: number) => p.querySelector<HTMLElement>(`.ms-coin[data-p="${v}"]`)!, give = () => p.querySelector<HTMLButtonElement>('.ms-btn.give')!.click();
    const drag = (v: number, y: number) => { coin(v).dispatchEvent(pointer('pointerdown', 100, 550)); dispatchEvent(pointer('pointermove', 100, y)); dispatchEvent(pointer('pointerup', 100, y)); coin(v).click(); vi.advanceTimersByTime(80); };
    return { p, t, done, close, coin, give, drag };
  }
  const answered = (key: string) => { const d = today(key as 'ezra' | 'ebony'); return d.correct + d.wrong; };

  it.each([['ezra', CUSTOMERS_A_DAY.young], ['ebony', CUSTOMERS_A_DAY.reader]])('%s can serve everyone, counts for the goal, and wins the sticker once', (key, n) => {
    const { p, t, coin, give, drag } = open(key);
    // Dropped back on the till, a coin isn't paid; dropped above it, it is, and only once
    drag(5, 560); expect(t.state().dish).toEqual([]);
    drag(5, 300); expect(t.state().dish).toEqual([5]);
    p.querySelector<HTMLButtonElement>('.ms-btn.back')!.click(); expect(t.state().dish).toEqual([]);
    for (let i = 0; i < n; i++) {
      expect(t.state().at).toBe(i);
      for (const v of t.fewest()) coin(v).click();
      expect(total(t.state().dish)).toBe(t.state().order.due);
      give(); give();
      expect(t.state().busy).toBe(true);
      vi.advanceTimersByTime(2000);
    }
    expect(answered(key)).toBe(n);
    expect(p.textContent).toContain(`${n} served first time`);
    expect(hasSticker(kid(key), 'quest:play:stall')).toBe(true);
    vi.useRealTimers();
  });
  it('a miss keeps the customer, is written down once, and shows the next coin after two', () => {
    const { p, t, coin, give } = open('ezra');
    const due = t.state().order.due;
    coin(10).click(); if (due === 10) coin(1).click();
    give();
    expect(t.state()).toMatchObject({ at: 0, tries: 1, right: 0 });
    expect(total(t.state().dish)).toBeLessThanOrEqual(due);
    expect(p.querySelector('.ms-coin.next')).toBeNull();
    coin(10).click(); if (due === 10) coin(1).click();
    give();
    expect(p.querySelectorAll('.ms-coin.next, .ms-btn.next')).toHaveLength(1);
    expect(answered('ezra')).toBe(1);
    vi.useRealTimers();
  });
  it('three stars for all of them, two for up to two misses, always one', () => {
    expect([6, 5, 4, 3, 0].map((s) => marketStall.stars(s, true))).toEqual([3, 2, 2, 1, 1]);
    expect([8, 7, 6, 5, 0].map((s) => marketStall.stars(s, false))).toEqual([3, 2, 2, 1, 1]);
  });
});

describe("Maths Quest's stickers", () => {
  const set = (key: string, v: object) => { progressFor(key).quest = v as never; };
  it('have a slot for every star and Quest at every place, all different', () => {
    for (const [key, n, name] of [['ezra', 6, 'Maths Quest (Explorer)'], ['ebony', 8, 'Maths Quest (Map-maker)']] as const) {
      const quest = pagesFor(kid(key)).filter((p) => p.id.startsWith('quest'));
      expect(quest[0].name).toBe(name); expect(quest[0].stickers).toHaveLength(n * 4);
      const ids = quest.flatMap((p) => p.stickers.map((s) => s.id));
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids).toContain('quest:play:stall');
    }
  });
  it('come once for each star, quietly for old progress, and old ones are kept', () => {
    set('ebony', { '3:valley': { watched: true, part: '2026-12-01', own: 6, stars: { own: 2 } } });
    catchUp(kid('ebony'));
    expect(['mission', 'star2', 'star3', 'extra', 'watch'].map((k) => hasSticker(kid('ebony'), `quest:valley:${k}`))).toEqual([true, true, false, false, false]);
    const before = { ...progressFor('ebony').stickers };
    catchUp(kid('ebony'));
    expect(progressFor('ebony').stickers).toEqual(before);
    // One given for watching, before the change, still has its place in the book
    award(kid('ebony'), 'quest:valley:watch', null);
    expect(pagesFor(kid('ebony')).flatMap((p) => p.stickers.map((s) => s.id))).toContain('quest:valley:watch');
  });
  it('the chest is shut until the map is finished, then open, with the first treasure on top after the Great Hunt', () => {
    for (const [key, track] of [['ezra', 'R'], ['ebony', '3']] as const) {
      const all = stationsFor(QUEST, track).map((s) => s.part.id), lid = (g: THREE.Object3D) => g.getObjectByName('lid')!.rotation.x;
      set(key, { [`${track}:${REGIONS.find((r) => r[track])!.id}`]: { part: '2026-12-01' } });
      expect(lid(trophyModel('quest', trophyState(kid(key), 'quest'), all))).toBe(0);
      set(key, Object.fromEntries(REGIONS.filter((r) => r[track]).map((r) => [`${track}:${r.id}`, { part: '2026-12-01' }])));
      const s = trophyState(kid(key), 'quest'), open = trophyModel('quest', s, all);
      expect(s).toMatchObject({ done: true, hunt: false }); expect(lid(open)).toBeLessThan(-1);
      award(kid(key), 'quest:hunt', null);
      expect(trophyModel('quest', trophyState(kid(key), 'quest'), all).children.length).toBe(open.children.length + 1);
    }
  });
});
