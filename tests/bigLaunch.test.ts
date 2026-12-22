// @vitest-environment jsdom
/** The Big Launch: a fair question at every planet, no hurry at the rings, and an ending every time. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fam, progressFor, useFamilyStorage, type Child } from '../src/family/family';
import { seeded } from '../src/homework/questions';
import { PLANETS } from '../src/homework/rocket/planets';
import { launchStars } from '../src/homework/rocket/play/bigLaunch';
import { flightSkills, makeGate, route } from '../src/homework/rocket/play/rings';
import { ROCKET } from '../src/homework/rocket/world';
import { catchUp, pagesFor } from '../src/homework/stickerBook';
import { clearStickerQueue } from '../src/homework/stickers';
import { openWorld, stationRecord } from '../src/homework/worlds/world';

const kid = (key: string): Child => fam().family.children.find((c) => c.key === key)!;
const all = (q: string) => [...document.querySelectorAll<HTMLElement>(q)];
beforeEach(() => {
  document.body.replaceChildren(); clearStickerQueue();
  useFamilyStorage({ getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 } as Storage);
  vi.useFakeTimers(); history.replaceState(null, '', '/?test');
});
afterEach(() => { vi.useRealTimers(); });

describe('the rings', () => {
  it("every planet asks one of its own questions, with three different answers and one right one", () => {
    const r = seeded(11);
    for (const track of ['R', '3'] as const) for (const p of PLANETS) {
      expect(flightSkills(p, track).length, `${track} ${p.id}`).toBeGreaterThan(0);
      for (let i = 0; i < 200; i++) {
        const { q, rings } = makeGate(r, p, track);
        expect(p[track]!.skills).toContain(q.skill);
        expect(rings).toHaveLength(3);
        expect(new Set(rings.map((x) => x.text)).size).toBe(3);
        expect(rings.filter((x) => x.right).map((x) => x.text)).toEqual([q.answer]);
        // Short enough to read in a ring, and never a long column sum in flight
        if (!rings[0].visual) for (const x of rings) expect(x.text.length, x.text).toBeLessThanOrEqual(6);
        expect(q.visual?.kind).not.toBe('column');
      }
    }
  });
  it('flies in order the first time, and a new way round after that', () => {
    expect(route(seeded(1), false)).toEqual(PLANETS);
    const next = route(seeded(1), true);
    expect(next).not.toEqual(PLANETS);
    expect(new Set(next).size).toBe(8);
  });
});

type State = { phase: string; at: number; gap: number; passed: number; score: number; ready: boolean; hover: number; gate: { rings: { right: boolean }[] } };
type Hook = { step(dt: number): void; to(l: number, tapped: boolean): void; launch(): void; credits(): void; state(): State };
const hook = () => (window as unknown as { __launch: Hook }).__launch;
function open(key: string) {
  const track = key === 'ezra' ? 'R' : '3';
  for (const p of PLANETS) stationRecord(kid(key), 'rocket', track, p.id).part = '2026-10-01';
  const close = openWorld(ROCKET, document.body, { child: kid(key), onClose: () => {} });
  all('.nr-launch')[0].click();
  return close;
}
const until = (ok: () => boolean) => { let n = 0; while (!ok() && n++ < 3000) hook().step(0.05); expect(n).toBeLessThan(3000); };
function fly(right: (at: number) => boolean) {
  hook().launch(); vi.advanceTimersByTime(3000);
  for (let i = 0; i < 8; i++) {
    until(() => hook().state().ready && hook().state().at === i);
    const want = right(i);
    hook().to(hook().state().gate.rings.findIndex((r) => r.right === want), true);
    until(() => hook().state().passed >= 0);
  }
  until(() => hook().state().phase === 'credits');
}

describe('the Big Launch', () => {
  it('waits on the map until all eight parts are mended', () => {
    PLANETS.slice(0, 7).forEach((p) => { stationRecord(kid('ezra'), 'rocket', 'R', p.id).part = '2026-10-01'; });
    let close = openWorld(ROCKET, document.body, { child: kid('ezra'), onClose: () => {} });
    expect(all('.nr-launch')).toHaveLength(0);
    close(); document.body.replaceChildren(); close = open('ezra');
    expect(all('.bl-start .btn')).toHaveLength(1);
    close();
  });
  it('never hurries: it hovers at the rings and chooses nothing by itself', () => {
    const close = open('ezra');
    hook().launch(); vi.advanceTimersByTime(3000);
    for (let i = 0; i < 2400; i++) hook().step(0.05);
    const s = hook().state();
    expect([s.phase, s.at, s.passed, s.score]).toEqual(['fly', 0, -1, 0]);
    expect(Math.abs(s.gap - s.hover)).toBeLessThan(40);
    close();
  });
  it('a perfect flight counts every ring, shows the name and wins both stickers', () => {
    const close = open('ebony');
    fly(() => true);
    expect(all('.bl-name')[0].textContent).toBe(`Captain ${kid('ebony').displayName}`);
    all('.bl-credits .btn')[0].click();
    const p = progressFor('ebony');
    expect(Object.values(p.days)[0]).toMatchObject({ correct: 8, wrong: 0, byActivity: { rocket: 8 } });
    expect(p.bests['play:launch']).toBe(8);
    all('.hw-end .btn')[0].click();
    expect(p.stickers).toMatchObject({ 'rocket:play:launch': expect.any(String), 'rocket:launch:perfect': expect.any(String) });
    close();
  });
  it('wrong rings lose nothing: the flight still ends, with a star', () => {
    const close = open('ezra');
    fly((i) => i % 2 === 0);
    vi.advanceTimersByTime(15000);
    const p = progressFor('ezra');
    expect(Object.values(p.days)[0]).toMatchObject({ correct: 4, wrong: 4 });
    expect(all('.star-row .on, .stars .on, .hw-end').length).toBeGreaterThan(0);
    catchUp(kid('ezra'));
    expect(p.stickers?.['rocket:play:launch']).toBeTruthy();
    expect(p.stickers?.['rocket:launch:perfect']).toBeUndefined();
    expect(pagesFor(kid('ezra')).flatMap((x) => x.stickers).filter((x) => x.id.includes('launch'))).toHaveLength(2);
    close();
  });
  it('gives stars for rings', () => { expect([8, 7, 6, 5, 0].map(launchStars)).toEqual([3, 2, 2, 1, 1]); });
});
