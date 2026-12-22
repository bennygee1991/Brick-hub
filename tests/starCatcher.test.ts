// @vitest-environment jsdom
/** Star Catcher: always one right star, sums that are right, and a game that can be played to its end. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fam, progressFor, useFamilyStorage, type Child } from '../src/family/family';
import { ALL_SKILLS, seeded } from '../src/homework/questions';
import { openPlay, type PlayGame } from '../src/homework/play/play';
import { bumps, catcherStars, starCatcher } from '../src/homework/rocket/play/starCatcher';
import { CATCH_3, CATCH_R, makeTarget } from '../src/homework/rocket/play/targets';
import { clearStickerQueue } from '../src/homework/stickers';
import { ROCKET } from '../src/homework/rocket/world';

const kid = (key: string): Child => fam().family.children.find((c) => c.key === key)!;
beforeEach(() => {
  document.body.replaceChildren(); clearStickerQueue();
  useFamilyStorage({ getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 } as Storage);
});

describe('what there is to catch', () => {
  const each = (skill: string, lanes: number, check: (t: ReturnType<typeof makeTarget>) => void) => { const r = seeded(5); for (let i = 0; i < 300; i++) check(makeTarget(r, skill, lanes)); };
  it('has one right star in every lane-full, and says what to catch', () => {
    for (const [list, lanes] of [[CATCH_R, 3], [CATCH_3, 4]] as const) for (const skill of list) {
      expect(ALL_SKILLS.some((s) => s.id === skill), skill).toBe(true);
      each(skill, lanes, (t) => {
        expect(t.stars.filter((s) => s.right).map((s) => s.text), skill).toEqual([t.q.answer]);
        expect(new Set(t.stars.map((s) => s.text)).size, skill).toBe(lanes);
        for (const s of t.stars) expect(+s.text, skill).toBeGreaterThan(0);
        expect(t.q.say).toMatch(/^Catch .+[!.]$/);
        expect(t.q.say).not.toMatch(/[+−×?]/);
        expect(t.q.skill).toBe(skill);
      });
    }
  });
  it('the sums are right', () => {
    const nums = (s: string) => s.match(/\d+/g)!.map(Number);
    each('n3-partition', 4, (t) => expect(+t.q.answer).toBe(nums(t.show).reduce((a, b) => a + b)));
    each('y3-t348', 4, (t) => { const [a, b] = nums(t.show); expect(+t.q.answer).toBe(a * b); });
    each('n3-bonds100', 4, (t) => { const [a, total] = nums(t.show); expect(+t.q.answer + a).toBe(total); });
    each('n3-mental', 4, (t) => { const [a, b] = nums(t.show); expect(+t.q.answer).toBe(t.show.includes('+') ? a + b : a - b); });
    each('y3-moreless', 4, (t) => { const [by, n] = nums(t.show); expect(+t.q.answer).toBe(t.show.includes('more') ? n + by : n - by); });
    each('y3-place', 4, (t) => {
      const d = nums(t.show)[0], at = t.show.includes('hundred') ? 0 : t.show.includes('ten') ? 1 : 2;
      expect(t.stars.filter((s) => +s.text[at] === d).map((s) => s.text)).toEqual([t.q.answer]);
    });
  });
  it('the youngest see dots, dice and ten frames for the numbers they know', () => {
    each('nr-count', 3, (t) => { expect(t.dots).toBe(+t.q.answer); expect(+t.q.answer).toBeLessThanOrEqual(10); });
    each('nr-dice', 3, (t) => { for (const s of t.stars) { expect(s.visual).toEqual({ kind: 'dice', n: +s.text }); expect(+s.text).toBeLessThanOrEqual(6); } });
    each('nr-frame', 3, (t) => { for (const s of t.stars) expect(s.visual).toEqual({ kind: 'tenframe', n: +s.text }); });
    each('nr-teens', 3, (t) => { for (const s of t.stars) expect(+s.text).toBeGreaterThan(10); });
  });
});

describe('Star Catcher', () => {
  type Hook = { step(dt: number): void; go(l: number): void; state(): { lane: number; caught: number; bumped: number; waiting: boolean; target: { q: { say: string } }; falling: { lane: number; right: boolean; gone: boolean; y: number }[] } };
  function open(key: string) {
    history.replaceState(null, '', '?test');
    vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(0);
    const c = kid(key), young = key === 'ezra';
    const ctx = { child: c, young, track: young ? 'R' : '3', openSkills: () => [...CATCH_R, ...CATCH_3], stationsOpen: () => [0] } as never;
    const stop = openPlay(document.body, { child: c, world: 'rocket', activity: 'rocket', game: starCatcher as PlayGame, ctx, onClose: () => {} });
    return { hook: (window as unknown as { __catcher: Hook }).__catcher, stop, c };
  }
  const run = (hook: Hook, until: () => boolean, max = 4000) => { let n = 0; while (!until() && n++ < max) hook.step(0.05); expect(n).toBeLessThan(max); };
  it('is played to the end by sliding under the right stars, and every catch counts', () => {
    for (const [key, total] of [['ezra', 8], ['ebony', 12]] as const) {
      const { hook, c, stop } = open(key);
      for (let i = 0; i < total; i++) {
        hook.go(hook.state().falling.find((f) => f.right)!.lane);
        run(hook, () => hook.state().caught === i + 1);
        if (i < total - 1) run(hook, () => !hook.state().waiting);
      }
      run(hook, () => !hook.state().waiting);
      const p = progressFor(c.key), day = Object.values(p.days)[0];
      expect([day.correct, day.wrong, day.byActivity?.rocket]).toEqual([total, 0, total]);
      expect(p.bests?.['play:catcher']).toBe(100);
      expect(p.stickers?.['rocket:play:catcher']).toBeTruthy();
      expect(document.body.textContent).toContain('No bumps at all!');
      stop(); document.body.innerHTML = '';
    }
  });
  it('sitting still never bumps, and the stars come round again', () => {
    const { hook, stop } = open('ezra');
    for (let i = 0; i < 1200; i++) hook.step(0.05);
    expect(hook.state()).toMatchObject({ caught: 0, bumped: 0 });
    expect(hook.state().falling.filter((f) => !f.gone)).toHaveLength(3);
    stop();
  });
  it('a wrong star bounces away and the same one is still wanted', () => {
    const { hook, c, stop } = open('ezra');
    const say = hook.state().target.q.say, here = hook.state().lane;
    const wrong = hook.state().falling.find((f) => !f.right && f.lane !== here)!;
    hook.go(wrong.lane);
    run(hook, () => hook.state().bumped === 1);
    expect(wrong.gone).toBe(true);
    expect(hook.state().target.q.say).toBe(say);
    hook.go(hook.state().falling.find((f) => f.right)!.lane);
    run(hook, () => hook.state().caught === 1);
    expect(Object.values(progressFor(c.key).days)[0]).toMatchObject({ correct: 0, wrong: 1 });
    stop();
  });
  it('gives stars for few bumps, and always one', () => {
    expect([0, 1, 2, 4, 5, 40].map((n) => catcherStars(100 - n))).toEqual([3, 3, 2, 2, 1, 1]);
    expect(bumps(97)).toBe(3);
    expect(ROCKET.games?.map((g) => g.id)).toContain('catcher');
    expect(starCatcher.unlockAfter).toBe('number');
  });
});
