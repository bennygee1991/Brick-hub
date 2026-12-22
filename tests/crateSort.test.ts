// @vitest-environment jsdom
/** Crate Sort: every crate has a bin, missed facts come first, and the game can be played to its end by dragging, tapping or keys. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fam, progressFor, today, useFamilyStorage, type Child } from '../src/family/family';
import { openPlay } from '../src/homework/play/play';
import { ALL_SKILLS, seeded } from '../src/homework/questions';
import { clearStickerQueue } from '../src/homework/stickers';
import { crateSort } from '../src/homework/workshop/play/crateSort';
import { makeLoads, type CrateOpts } from '../src/homework/workshop/play/crates';
import { machineRecord } from '../src/homework/workshop/world';

const kid = (key: string): Child => fam().family.children.find((c) => c.key === key)!;
beforeEach(() => {
  document.body.replaceChildren(); clearStickerQueue();
  useFamilyStorage({ getItem: () => null, setItem: () => {} });
});
const base: CrateOpts = { young: false, tables: [3, 4, 8], upTo: 12, due: [], doubles: true, divides: true };

describe('what is in the crates', () => {
  it('always has a bin with the right answer, three different bins, and skills that exist', () => {
    const r = seeded(3);
    for (let i = 0; i < 400; i++) for (const young of [true, false]) {
      const loads = makeLoads(r, { ...base, young });
      expect(loads.flatMap((l) => l.crates)).toHaveLength(young ? 8 : 10);
      for (const l of loads) {
        expect(new Set(l.bins).size).toBe(3);
        for (const c of l.crates) {
          expect(l.bins).toContain(c.answer);
          expect(ALL_SKILLS.some((s) => s.id === c.q.skill), c.q.skill).toBe(true);
          const [a, b] = c.q.factKey!.split('x').map(Number), n = (c.text.match(/\d+/g) ?? []).map(Number);
          if (young) { expect(c.trays!.n * c.trays!.each).toBe(c.answer); expect(c.answer).toBeLessThanOrEqual(10); } else if (c.text.includes('÷')) expect(n[0] / n[1]).toBe(c.answer); else expect(a * b).toBe(c.answer);
          if (c.text.includes('×')) expect(n[0] * n[1]).toBe(c.answer);
          expect(c.q.answer).toBe(String(c.answer));
        }
      }
    }
  });
  it('brings missed facts first, and divides only once the Splitter is built', () => {
    const r = seeded(8);
    for (let i = 0; i < 100; i++) {
      const l = makeLoads(r, { ...base, due: ['8x7', '8x9', '7x6'] });
      expect(l[0].crates.slice(0, 2).map((c) => c.q.factKey).sort()).toEqual(['8x7', '8x9']);
      expect(makeLoads(r, { ...base, young: true, due: ['5x2', '3x3'] })[0].crates.slice(0, 2).map((c) => c.answer)).toEqual([10, 9]);
      expect(makeLoads(r, { ...base, divides: false }).some((x) => x.crates.some((c) => c.text.includes('÷')))).toBe(false);
    }
  });
});

describe('Crate Sort', () => {
  type Hook = { step(dt: number): void; state(): { load: number; bins: number[]; boxes: { x: number; el: HTMLButtonElement; crate: { answer: number } }[]; done: number; total: number; bounced: number; W: number; end: number } };
  function open(key: string) {
    vi.useFakeTimers(); history.replaceState(null, '', '?test');
    vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(0);
    const c = kid(key), young = key === 'ezra', track = young ? 'R' : '3';
    machineRecord(c, track, 'packer').part = '2026-12-10';
    const stop = openPlay(document.body, { child: c, world: 'workshop', activity: 'tables', game: crateSort, ctx: { child: c, young, track, openSkills: () => ['tt-3', 'twr-groups'], stationsOpen: () => [0] } as never, onClose: () => {} });
    return { hook: (window as unknown as { __crates: Hook }).__crates, c, stop };
  }
  const bin = (n: number) => document.querySelector<HTMLButtonElement>(`.cs-bin[data-n="${n}"]`)!;
  const put = (hook: Hook, right = true) => { const s = hook.state(), b = s.boxes[0]; b.el.click(); bin(right ? b.crate.answer : s.bins.find((n) => n !== b.crate.answer)!).click(); vi.advanceTimersByTime(1000); };

  it('is played to the end by tapping; every crate counts once, and bounces cost only stars', () => {
    for (const [key, total, stars] of [['ezra', 8, 3], ['ebony', 10, 2]] as const) {
      document.body.replaceChildren();
      const { hook, c, stop } = open(key);
      put(hook, false); expect(hook.state().done).toBe(0);
      if (key === 'ebony') put(hook, false);
      for (let i = 0; i < total; i++) put(hook);
      expect(document.querySelectorAll('.hw-stars3')).toHaveLength(1);
      const day = today(c.key);
      expect(day.correct + day.wrong).toBe(total); expect([day.wrong, hook.state().bounced]).toEqual([1, key === 'ebony' ? 2 : 1]);
      expect(day.byActivity!.tables).toBe(total);
      expect(crateSort.stars(progressFor(c.key).bests['play:crates'], key === 'ezra')).toBe(stars);
      expect(progressFor(c.key).stickers).toHaveProperty(['workshop:play:crates']);
      expect(Object.keys(progressFor(c.key).factLog!).length).toBeGreaterThan(3);
      stop(); vi.useRealTimers();
    }
  });
  it('drags with one finger, and the belt waits while a crate is held', () => {
    const { hook, stop } = open('ezra');
    for (const [i, b] of [...document.querySelectorAll('.cs-bin')].entries()) b.getBoundingClientRect = () => ({ left: 100 + i * 250, width: 200, top: 220, height: 100 }) as DOMRect;
    const b = hook.state().boxes[0], before = b.x, at = (type: string, x: number, y: number, el: EventTarget = window) => { const e = new MouseEvent(type, { clientX: x, clientY: y, bubbles: true }); Object.defineProperty(e, 'pointerId', { value: 1 }); el.dispatchEvent(e); };
    at('pointerdown', 60, 90, b.el);
    hook.step(1); expect(b.x).toBe(before);
    at('pointermove', 300, 200);
    // Let go over the belt: it goes back
    at('pointerup', 300, 100); expect(hook.state().done).toBe(0);
    vi.advanceTimersByTime(100);
    hook.step(1); expect(b.x).toBeGreaterThan(before);
    at('pointerdown', 60, 90, b.el); at('pointermove', 300, 250);
    at('pointerup', 200 + hook.state().bins.indexOf(b.crate.answer) * 250, 260);
    expect([hook.state().done, hook.state().bounced]).toEqual([1, 0]);
    stop(); vi.useRealTimers();
  });
  it('stops at the end for Ezra, and comes round again for Ebony-Rose', () => {
    let o = open('ezra');
    for (let i = 0; i < 100; i++) o.hook.step(1);
    expect(Math.max(...o.hook.state().boxes.map((b) => b.x))).toBeCloseTo(o.hook.state().end);
    o.stop(); document.body.replaceChildren();
    o = open('ebony');
    for (let i = 0; i < 600; i++) { o.hook.step(0.1); expect(o.hook.state().boxes.every((b) => b.x <= o.hook.state().W + 10)).toBe(true); }
    const xs = o.hook.state().boxes.map((b) => b.x).sort((a, b) => a - b);
    for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBeGreaterThan(90);
    o.stop(); vi.useRealTimers();
  });
});
