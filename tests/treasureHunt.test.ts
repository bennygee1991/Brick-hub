// @vitest-environment jsdom
/** The Great Treasure Hunt, alone and together: same seed, same Hunt; every answer goes to the right child; the ending is given once. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fam, progressFor, today, useFamilyStorage, type Child } from '../src/family/family';
import { mergeHunt, mergeProgress } from '../src/family/merge';
import { clueFor, HUNT_STOPS, hunting, huntOf, huntStops, placesOf } from '../src/homework/quest/hunt';
import { REGIONS } from '../src/homework/quest/regions';
import { bothDone, mapDone, pair, TURNS, turns } from '../src/homework/quest/togetherHunt';
import { openMathsQuest } from '../src/homework/quest/world';
import { award, clearStickerQueue, hasSticker, showStickers } from '../src/homework/stickers';

const kid = (key: string): Child => fam().family.children.find((c) => c.key === key)!;
const w = window as any;
beforeEach(() => {
  vi.useFakeTimers();
  document.body.replaceChildren(); clearStickerQueue();
  history.replaceState({}, '', '/?test');
  useFamilyStorage({ getItem: () => null, setItem: () => {} });
});
afterEach(() => { vi.useRealTimers(); });
const fill = (key: 'ezra' | 'ebony', but = 0) => { const T = key === 'ezra' ? 'R' : '3'; progressFor(key).quest = Object.fromEntries(placesOf(T).slice(but).map((r) => [`${T}:${r.id}`, { own: 6, part: '2026-12-10' }])); };
const wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const tap = (sel: string) => (document.querySelector(sel) as HTMLElement).click();
/** Answers the Quest that is open, to its end. */
async function solve(missFirst = false) {
  await wait(2000);
  for (let i = 0; i < 12 && document.querySelector('.mq-story'); i++) {
    const q = w.__round.q(), text = (b: Element) => b.getAttribute('aria-label') ?? b.textContent;
    const give = (good: boolean) => { if (q.input === 'pad') { for (const d of good ? q.answer : '99999') dispatchEvent(new KeyboardEvent('keydown', { key: d })); dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); } else [...document.querySelectorAll<HTMLElement>('.hw-choice:not([disabled])')].find((b) => (text(b) === q.answer) === good)!.click(); };
    if (missFirst && i === 0) { give(false); await wait(100); const next = [...document.querySelectorAll<HTMLElement>('.hw-answer .btn')].find((b) => /Next/.test(b.textContent!)); if (next) { next.click(); await wait(200); continue; } }
    give(true); await wait(1200);
  }
  await wait(100);
}
const hold = async () => { const b = document.querySelector<HTMLElement>('.grownups-area .btn.orange')!; b.dispatchEvent(new Event('pointerdown', { bubbles: true })); await wait(3500); };

describe('the plan', () => {
  it('is the same every time for one seed, in a new order for another, with no place twice', () => {
    for (const track of ['R', '3'] as const) {
      const routes = new Set<string>();
      for (let seed = 1; seed < 40; seed++) {
        const a = huntStops(seed, track);
        expect(a).toEqual(huntStops(seed, track));
        expect(a).toHaveLength(HUNT_STOPS[track]);
        expect(new Set(a.map((s) => s.region.id)).size).toBe(a.length);
        for (const s of a) { expect(s.template.region).toBe(s.region.id); expect(s.template.track).toBe(track); }
        routes.add(a.map((s) => s.region.id).join());
      }
      expect(routes.size).toBeGreaterThan(30);
    }
  });
  it('has a clue for every place, that never says its name', () => {
    expect(new Set(REGIONS.map(clueFor)).size).toBe(REGIONS.length);
    for (const r of REGIONS) { expect(clueFor(r).length).toBeGreaterThan(20); expect(clueFor(r)).not.toContain(r.name); }
  });
  it('takes turns when together, each from their own year, with team stops for the youngest one', () => {
    for (let seed = 1; seed < 30; seed++) {
      const t = turns(seed, ['R', '3']);
      expect(t.map((x) => x.who)).toEqual([0, 1, 0, 1, 0, 1, 0, 1]);
      for (const x of t) expect(x.template.track).toBe(x.who ? '3' : 'R');
      expect(t.map((x) => x.team)).toEqual([false, false, true, false, false, false, true, false]);
      expect(turns(seed, ['3', '3']).some((x) => x.team)).toBe(false);
    }
  });
});

describe('alone', () => {
  it('waits for the whole map, and Rowan tells them once', () => {
    fill('ezra', 1);
    openMathsQuest(document.body, { child: kid('ezra'), onClose() {} })();
    expect(mapDone(kid('ezra'))).toBe(false);
    let close = openMathsQuest(document.body, { child: kid('ezra'), onClose() {} });
    expect(document.querySelector('.hunt-open')).toBeNull(); close();
    fill('ezra');
    close = openMathsQuest(document.body, { child: kid('ezra'), onClose() {} });
    expect(document.querySelector('.hunt-open')).toBeTruthy();
    expect(document.querySelector('.hunt-news')).toBeTruthy();
    // A new sticker waits until Rowan's question has been answered
    clearStickerQueue(); award(kid('ezra'), 'quest:test', { art: '<svg></svg>', kind: 'special' });
    const world = document.querySelector<HTMLElement>('.hunt-news')!.parentElement!;
    showStickers(world, kid('ezra'));
    expect(document.querySelector('.sticker-moment')).toBeNull();
    [...document.querySelectorAll<HTMLElement>('.hunt-news .btn')].find((b) => /Later/.test(b.textContent!))!.click();
    expect(document.querySelector('.sticker-moment')).toBeTruthy();
    clearStickerQueue();
    expect(document.querySelector('.hunt-open.both')).toBeNull();
    close();
    close = openMathsQuest(document.body, { child: kid('ezra'), onClose() {} });
    expect(document.querySelector('.hunt-news')).toBeNull(); close();
  });
  it('follows the clues in order, comes back to the same stop, and gives the ending once', async () => {
    fill('ezra'); progressFor('ezra').questHunt = { seed: 21, stop: 0, right: 0, asked: 0, runs: 0, told: true };
    const order = huntStops(21, 'R').map((s) => s.region.id);
    let close = openMathsQuest(document.body, { child: kid('ezra'), onClose() {} });
    expect(document.querySelector('.nr-bubble')!.textContent).toMatch(/carry on with the Treasure Hunt/);
    tap('.hunt-open');
    expect(w.__hunt.stops()).toEqual(order);
    // Somewhere else is not a wrong answer: the pawn stays, and after two the right one shines
    const wrong = placesOf('R').find((r) => r.id !== order[0])!.id;
    tap(`.hunt [data-planet=${wrong}]`); expect(document.querySelector('.hunt .nr-planet.next')).toBeNull();
    tap(`.hunt [data-planet=${wrong}]`); expect(document.querySelector('.hunt .nr-planet.next')!.getAttribute('data-planet')).toBe(order[0]);
    expect(huntOf(kid('ezra')).asked).toBe(0);
    for (let i = 0; i < order.length; i++) {
      if (i === 2) {
        // Left inside a stop: that stop again. Then the whole app closed
        tap(`.hunt [data-planet=${order[i]}]`); await wait(3500);
        tap('.hw-round.mq-round .hw-head button'); expect(w.__hunt.save().stop).toBe(2);
        close(); document.body.replaceChildren();
        close = openMathsQuest(document.body, { child: kid('ezra'), onClose() {} }); tap('.hunt-open');
        expect(w.__hunt.save().stop).toBe(2);
      }
      tap(`.hunt [data-planet=${order[i]}]`); await wait(3000);
      await solve();
      if (i < order.length - 1) expect(w.__hunt.save()).toMatchObject({ stop: i + 1, runs: 0 });
    }
    expect(document.querySelectorAll('.hunt-finale')).toHaveLength(1);
    expect(huntOf(kid('ezra'))).toMatchObject({ runs: 1, stop: 0 }); expect(hunting(kid('ezra'))).toBe(false);
    expect(hasSticker(kid('ezra'), 'quest:hunt')).toBe(true); expect(hasSticker(kid('ezra'), 'quest:hunt-gold')).toBe(true);
    await wait(12000);
    expect(document.querySelector('.hunt-finale')).toBeNull();
    expect(document.querySelector('.nr-end')!.textContent).toMatch(/golden/i);
    // Again is a new one
    [...document.querySelectorAll<HTMLElement>('.nr-end .btn')].find((b) => /New Hunt/.test(b.textContent!))!.click();
    expect(w.__hunt.save()).toMatchObject({ stop: 0, runs: 1 }); expect(w.__hunt.save().seed).toBeGreaterThan(0);
    close();
  });
  it('has no gold after a miss, but everything else', async () => {
    fill('ebony'); progressFor('ebony').questHunt = { seed: 4, stop: 7, right: 15, asked: 15, runs: 0, told: true };
    const close = openMathsQuest(document.body, { child: kid('ebony'), onClose() {} }); tap('.hunt-open');
    tap(`.hunt [data-planet=${w.__hunt.stops()[7]}]`); await wait(4000); await solve(true);
    expect(hasSticker(kid('ebony'), 'quest:hunt')).toBe(true); expect(hasSticker(kid('ebony'), 'quest:hunt-gold')).toBe(false);
    // Closing during the show is safe
    close(); await wait(12000);
    expect(huntOf(kid('ebony')).runs).toBe(1);
    expect(document.body.children).toHaveLength(0);
  });
});

describe('together', () => {
  it('needs both maps and a grown-up, counts each answer for the one who gave it, and saves for both', async () => {
    fill('ezra'); fill('ebony', 1);
    expect(bothDone()).toBe(false);
    fill('ebony'); expect(bothDone()).toBe(true); expect(pair()!.map((c) => c.key)).toEqual(['ezra', 'ebony']);
    for (const k of ['ezra', 'ebony'] as const) progressFor(k).questHunt = { stop: 0, right: 0, asked: 0, runs: 0, told: true };
    let close = openMathsQuest(document.body, { child: kid('ebony'), onClose() {} });
    tap('.hunt-open.both'); expect(document.querySelector('.together')).toBeNull();
    await hold();
    expect(document.querySelector('.together')).toBeTruthy();
    expect(document.querySelectorAll('.hunt-two .hunt-pawn')).toHaveLength(2);
    const sum = (k: 'ezra' | 'ebony') => today(k).correct + today(k).wrong;
    for (let i = 0; i < TURNS; i++) {
      const t = w.__together.plan()[i], me = t.who ? 'ebony' : 'ezra', other = t.who ? 'ezra' : 'ebony', had = [sum(me), sum(other)] as const;
      expect(document.querySelector('.turn-card')!.textContent).toContain(t.team ? 'Team stop' : `${kid(me).displayName}'s turn`);
      tap('.turn-card .btn'); await wait(4000);
      if (t.team) { expect(document.querySelector('.hunt-read p')!.textContent!.length).toBeGreaterThan(15); tap('.hunt-read .btn'); }
      await solve();
      expect(sum(me)).toBeGreaterThan(had[0]); expect(sum(other)).toBe(had[1]);
      if (i < TURNS - 1) expect(progressFor('ezra').questTogether).toEqual(progressFor('ebony').questTogether);
      if (i === 3) {
        // Carried on from the other child's classroom
        const at = w.__together.save(); close(); document.body.replaceChildren();
        close = openMathsQuest(document.body, { child: kid('ezra'), onClose() {} }); tap('.hunt-open.both'); await hold();
        expect(w.__together.save()).toEqual(at);
      }
    }
    for (const k of ['ezra', 'ebony']) { expect(hasSticker(kid(k), 'quest:hunt-together')).toBe(true); expect(huntOf(kid(k), 'questTogether').runs).toBe(1); expect(hasSticker(kid(k), 'quest:hunt')).toBe(false); }
    await wait(16000);
    expect(document.querySelector('.nr-end')!.textContent).toContain('You found it together!');
    close();
  }, 20000);
});

describe('two tablets', () => {
  const at = (stop: number, o = {}) => ({ seed: 5, stop, right: stop, asked: stop, runs: 0, ...o });
  it('keep whichever got furthest, and never lose a finished Hunt', () => {
    expect(mergeHunt(at(2), at(4))!.stop).toBe(4);
    expect(mergeHunt(at(4), at(2))!.stop).toBe(4);
    // Finished on one: the half-way copy doesn't bring it back
    expect(mergeHunt(at(4), { stop: 0, right: 0, asked: 0, runs: 1 })).toEqual({ stop: 0, right: 0, asked: 0, runs: 1 });
    // The newer tablet hasn't started one
    expect(mergeHunt({ stop: 0, right: 0, asked: 0, runs: 0, told: true }, at(3))).toEqual({ ...at(3), told: true });
    const base = { skills: {}, days: {}, words: {}, bests: {}, tricky: [] };
    const older = { ...base, updatedAt: '2026-12-20T10:00:00.000Z', questHunt: at(3), questTogether: at(1) }, newer = { ...base, updatedAt: '2026-12-21T10:00:00.000Z' };
    for (const m of [mergeProgress(older as never, newer as never), mergeProgress(newer as never, older as never)] as any[]) { expect(m.questHunt).toEqual(at(3)); expect(m.questTogether).toEqual(at(1)); }
    // An old save is fine without either
    expect(mergeProgress(newer as never, newer as never)).not.toHaveProperty('questHunt');
  });
});
