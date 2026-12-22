// @vitest-environment jsdom
/** The little scenes above a round: they play along, and can never get in the way of it. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fam, settingsFor, useFamilyStorage } from '../src/family/family';
import { openRound, type RoundSummary } from '../src/homework/round';
import { confettiJar, SCOOP } from '../src/homework/skins/confettiJar';
import { conveyor } from '../src/homework/skins/conveyor';
import { machineRecord } from '../src/homework/workshop/world';
import { launch } from '../src/homework/skins/launch';
import { recordFor } from '../src/homework/rocket/world';
import { FINALE_MS, seatSkin, SKINS, type RoundSkin } from '../src/homework/skins/skin';

const all = (q: string) => [...document.querySelectorAll<HTMLElement>(q)];
const real = SKINS['confetti-jar'];
let log: string[] = [];
let finale: Promise<void>;
const spy = (): RoundSkin => ({
  mount: (_s, o) => { log.push(`mount ${o.total}`); }, question: (i) => { log.push(`q${i}`); }, right: (i, f, s) => { log.push(`right${i} ${f} ${s}`); },
  miss: (i, a) => { log.push(`miss${i} ${a}`); }, end: (n) => { log.push(`end ${n}`); return finale; }, dispose: () => { log.push('gone'); },
});
beforeEach(() => {
  useFamilyStorage({ getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 } as Storage);
  vi.useFakeTimers();
  history.replaceState(null, '', '/?test');
  document.body.replaceChildren(); log = []; finale = Promise.resolve();
  SKINS['confetti-jar'] = async () => spy();
});
afterEach(() => { SKINS['confetti-jar'] = real; vi.useRealTimers(); });

const round = (skin?: 'confetti-jar') => {
  let sum: RoundSummary | undefined;
  const close = openRound(document.body, { child: fam().family.children.find((c) => c.key === 'ebony')!, activity: 'maths3', onClose: (s) => { sum = s; },
    source: { name: 'Test', colour: '#3BA7E8', icon: '<svg></svg>', total: 3, skin, next: (i) => ({ skill: 'x', say: 'Pick', text: `${i}`, input: 'choice', answer: 'a', choices: ['a', 'b', 'c', 'd'] }) } });
  const press = (t: string) => all('.hw-choice').find((b) => b.textContent === t)!.click();
  return { close, press, sum: () => sum };
};

describe('a round with a scene', () => {
  it('tells it about every question and answer, then waits for the finale', async () => {
    const r = round('confetti-jar');
    await vi.advanceTimersByTimeAsync(800);
    const wrong = all('.hw-choice').map((b) => b.textContent!).find((t) => t !== 'a')!;
    r.press(wrong); r.press('a'); await vi.advanceTimersByTimeAsync(1000);
    r.press('a'); await vi.advanceTimersByTimeAsync(1000);
    let end = () => {}; finale = new Promise((ok) => { end = ok; });
    r.press('a'); await vi.advanceTimersByTimeAsync(1500);
    expect(log).toEqual(['mount 3', 'q0', 'miss0 true', 'right0 false 0', 'q1', 'right1 true 1', 'q2', 'right2 true 2', 'end 3']);
    expect(r.sum()).toBeUndefined();
    end(); await vi.advanceTimersByTimeAsync(0);
    expect(r.sum()).toMatchObject({ right: 2, wrong: 1, total: 3 });
    expect(log[log.length - 1]).toBe('gone');
  });
  it('a stuck finale lets go after 3.5 s, a tap skips it, and leaving drops it', async () => {
    finale = new Promise(() => {});
    const play = async () => { const r = round('confetti-jar'); await vi.advanceTimersByTimeAsync(800); for (let i = 0; i < 3; i++) { r.press('a'); await vi.advanceTimersByTimeAsync(1000); } return r; };
    const a = await play();
    expect(a.sum()).toBeUndefined();
    await vi.advanceTimersByTimeAsync(FINALE_MS);
    expect(a.sum()).toBeDefined();
    const b = await play();
    await vi.advanceTimersByTimeAsync(400);
    document.querySelector('.hw-round')!.dispatchEvent(new Event('pointerdown'));
    expect(b.sum()).toBeDefined();
    const c = await play();
    c.close(); await vi.advanceTimersByTimeAsync(FINALE_MS * 2);
    expect(c.sum()).toBeUndefined();
    expect(all('.hw-round')).toHaveLength(0);
  });
  it('a scene that breaks or cannot load goes away, and the round carries on', async () => {
    for (const bad of [async () => { throw new Error('offline'); }, async () => ({ ...spy(), right: () => { throw new Error('oops'); } })]) {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      SKINS['confetti-jar'] = bad as () => Promise<RoundSkin>;
      const r = round('confetti-jar');
      await vi.advanceTimersByTimeAsync(800);
      for (let i = 0; i < 3; i++) { r.press('a'); await vi.advanceTimersByTimeAsync(1000); }
      expect(all('.hw-skin')).toHaveLength(0);
      expect(r.sum()).toMatchObject({ right: 3 });
      warn.mockRestore();
    }
  });
  it('no scene when none is asked for, or when a grown-up has turned them off', () => {
    round().close();
    settingsFor('ebony').access = { scenes: false };
    round(); round('confetti-jar');
    expect(all('.hw-skin, .has-skin')).toHaveLength(0);
    expect(log).toEqual([]);
  });
});

describe('the number pad', () => {
  it('starts each question fresh, not still green from the last one', async () => {
    openRound(document.body, { child: fam().family.children[1], activity: 'maths3', onClose: () => {}, source: { name: 'Test', colour: '#3BA7E8', icon: '<svg></svg>', total: 3, next: () => ({ skill: 'x', say: 'Six', text: '6', input: 'pad', answer: '6' }) } });
    await vi.advanceTimersByTimeAsync(800);
    for (const key of ['6', 'Enter']) window.dispatchEvent(new KeyboardEvent('keydown', { key }));
    expect(all('.hw-typed.good')).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1000);
    expect(all('.hw-typed')).toHaveLength(1);
    expect(all('.hw-typed.good')).toHaveLength(0);
  });
});

describe('the confetti jar', () => {
  it('gets one scoop for each right answer, all inside the glass, and none for a miss', async () => {
    const strip = document.createElement('div');
    const seat = seatSkin(async () => confettiJar(), strip, { young: true, total: 6, calm: false });
    // Answers given before it has loaded still count
    seat.question(0); seat.right(0, true, 1);
    await vi.advanceTimersByTimeAsync(0);
    seat.miss(1, true);
    expect(strip.querySelectorAll('.scoop')).toHaveLength(1);
    for (let i = 1; i < 6; i++) seat.right(i, true, i + 1);
    expect(strip.querySelectorAll('.scoop')).toHaveLength(6);
    const bits = [...strip.querySelectorAll('.scoop rect')].map((r) => [Number(r.getAttribute('x')), Number(r.getAttribute('y'))]);
    expect(bits).toHaveLength(6 * SCOOP);
    for (const [x, y] of bits) { expect(x).toBeGreaterThan(350); expect(x).toBeLessThan(440); expect(y).toBeGreaterThan(50); expect(y).toBeLessThan(186); }
    await seat.end(3);
    seat.dispose();
  });
});

describe('the launch', () => {
  const kid = () => fam().family.children.find((c) => c.key === 'ezra')!;
  it("shows the child's own rocket, and fuels one notch for each right answer without ever emptying", async () => {
    recordFor(kid(), 'R', 'number').part = '2026-10-01';
    recordFor(kid(), 'R', 'add').part = '2026-10-01';
    const strip = document.createElement('div'), s = launch();
    s.mount(strip, { young: true, total: 5, calm: false, child: kid() });
    expect(strip.querySelectorAll('.nr-ask')).toHaveLength(6);
    const notches = () => [...strip.querySelectorAll('.notch')].map((n) => `${Math.round(+n.firstElementChild!.getAttribute('x')! - 440)}${n.classList.contains('half') ? ' half' : ''}`);
    s.question(0); s.right(0, true, 1);
    s.question(1); s.miss(1, true); s.right(1, false, 0);
    s.question(2); s.miss(2, true); s.miss(2, false);
    s.question(3); s.right(3, true, 1);
    expect(notches()).toEqual(['0', '64 half', '192']);
    await s.end(3);
    expect(notches()).toHaveLength(3);
    expect(strip.querySelectorAll('.moon, .streamer').length).toBeGreaterThan(5);
    s.dispose();
    expect(strip.children).toHaveLength(0);
  });
  it('flies further for more stars', async () => {
    for (const [stars, moon, streamers] of [[1, 0, false], [2, 1, false], [3, 1, true]] as const) {
      const strip = document.createElement('div'), s = launch();
      s.mount(strip, { young: false, total: 8, calm: false });
      await s.end(stars);
      expect(strip.querySelectorAll('.moon')).toHaveLength(moon);
      expect(strip.querySelectorAll('.streamer').length > 0).toBe(streamers);
      expect([...strip.querySelectorAll('.count')].map((n) => n.textContent!.trim())).toEqual(['3', '2', '1']);
    }
  });
});

describe('the conveyor', () => {
  const ebony = () => fam().family.children.find((c) => c.key === 'ebony')!;
  const start = (total: number, art?: string) => { const strip = document.createElement('div'), s = conveyor(); s.mount(strip, { young: false, total, calm: false, child: ebony(), art }); return { strip, s, n: (q: string) => strip.querySelectorAll(q).length }; };
  it('puts one part in the crate for each right answer, a wonky one for a second try, and none for a miss', async () => {
    machineRecord(ebony(), '3', 'packer').part = '2026-12-10';
    const { strip, s, n } = start(5, '<svg class="my-machine" viewBox="0 0 9 9"></svg>');
    expect([n('.slot'), n('.my-machine')]).toEqual([5, 1]);
    s.question(0); expect(n('.blank')).toBe(1); s.right(0, true, 1); expect(n('.blank')).toBe(0);
    s.question(1); s.miss(1, true); s.right(1, false, 0);
    s.question(2); s.miss(2, true); s.miss(2, false);
    s.question(3); s.right(3, true, 1);
    expect([n('.widget'), n('.widget.wonky')]).toEqual([3, 1]);
    await s.end(3);
    expect(n('.carrier .tw-robot')).toBe(1);
    s.dispose();
    expect(strip.children).toHaveLength(0);
  });
  it('starts another crate when one is full, and Cog carries it before there is a robot', async () => {
    const { s, n } = start(0);
    expect(n('.slot')).toBe(12);
    for (let i = 0; i < 14; i++) { s.question(i); s.right(i, true, i + 1); }
    expect(n('.widget')).toBe(2);
    await s.end(1);
    expect([n('.carrier .tw-robot'), n('.carrier .tw-cog')]).toEqual([0, 1]);
  });
  it('uses the thing the question is about', () => {
    const { strip, s } = start(5);
    s.question(0, { skill: 'x', text: '', say: '', answer: '4', input: 'choice', visual: { kind: 'boxes', counts: [2, 2], item: 'wheel' } }); s.right(0, true, 1);
    expect(strip.querySelector('.widget')!.innerHTML).toContain('#66768D');
  });
});
