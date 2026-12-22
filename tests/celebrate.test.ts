import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as audio from '../src/core/audio';
import { newProfile } from '../src/core/save';
import { getSave, initState } from '../src/core/state';
import { celebrate, confettiBurst, finishStars, LASTS, starPop, streakSize, streakSparkle, threeStars } from '../src/ui/celebrate';
import { confetti } from '../src/ui/dom';
import { happyLine, showResults, type ResultsView } from '../src/ui/results';
import * as hub from '../src/homework/celebrate';

let box: HTMLElement;
beforeEach(() => {
  vi.useFakeTimers();
  initState(null);
  const p = { ...newProfile('Sam', 'fox'), calm: false };
  getSave().players = [p];
  getSave().activePlayerId = p.id;
  document.body.innerHTML = '<div id="b"></div>';
  box = document.getElementById('b')!;
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });
const calm = () => { getSave().players[0].calm = true; };
const pieces = () => box.querySelectorAll('.confetti i').length;

describe('three stars', () => {
  it('fills the right number, and the rest are outlines', () => {
    for (const [n, got] of [[0, 0], [1, 1], [2, 2], [3, 3], [7, 3], [-1, 0], [NaN, 0]]) {
      box.replaceChildren();
      threeStars(box, n);
      expect(box.querySelectorAll('.stars .got')).toHaveLength(got);
      expect(box.querySelectorAll('.stars .empty')).toHaveLength(3 - got);
    }
    expect(box.querySelector('.stars')!.getAttribute('aria-label')).toBe('0 stars out of 3');
  });

  it('chimes once a star, each higher, and stops when the card goes', () => {
    const tune = vi.spyOn(audio, 'tune').mockImplementation(() => {});
    threeStars(box, 3);
    vi.advanceTimersByTime(2000);
    const first = tune.mock.calls.map(([n]) => n[0]);
    expect(first).toHaveLength(3);
    expect([...first].sort((a, b) => a - b)).toEqual(first);
    tune.mockClear();
    threeStars(box, 3)();
    vi.advanceTimersByTime(2000);
    expect(tune).not.toHaveBeenCalled();
  });

  it('always gives one for finishing', () => {
    expect([0, 1, 2, 3, 9].map(finishStars)).toEqual([1, 1, 2, 3, 3]);
  });
});

describe('confetti', () => {
  it('is 30% in calm mode, and fades instead of falling', () => {
    confettiBurst(box, { amount: 50 });
    expect(pieces()).toBe(50);
    expect(box.querySelector('.confetti.still')).toBeNull();
    box.replaceChildren();
    calm();
    confettiBurst(box, { amount: 50 });
    expect(pieces()).toBe(15);
    expect(box.querySelector('.confetti.still')).not.toBeNull();
  });

  it('still works by its old name', () => {
    confetti(box, 20);
    expect(pieces()).toBe(20);
    vi.advanceTimersByTime(3100);
    expect(pieces()).toBe(0);
  });
});

describe('small celebrations', () => {
  it('are over in under 0.6 seconds and stop nothing', async () => {
    expect(LASTS.small).toBeLessThan(600);
    starPop(box, 10, 10);
    streakSparkle(box, 3);
    await celebrate(box, 'small');
    expect(box.querySelector('.big-cheer')).toBeNull();
    expect(box.children.length).toBe(3);
    vi.advanceTimersByTime(600);
    expect(box.children.length).toBe(0);
  });

  it('grow with a run of right answers, up to five', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 20].map(streakSize)).toEqual([0, 0, 6, 9, 12, 15, 15, 15]);
  });
});

describe('a world celebration', () => {
  it('ends by itself within 5 seconds', async () => {
    const done = vi.fn();
    void celebrate(box, 'world', { words: 'World done!', ms: 60000 }).then(done);
    expect(box.textContent).toContain('World done!');
    await vi.advanceTimersByTimeAsync(4900);
    expect(done).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(200);
    expect(done).toHaveBeenCalledOnce();
    expect(box.children.length).toBe(0);
  });

  it('is skipped by a tap, or a key', async () => {
    for (const skip of [() => box.querySelector('.big-cheer')!.dispatchEvent(new Event('pointerdown')), () => dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))]) {
      const done = vi.fn();
      void celebrate(box, 'world').then(done);
      await vi.advanceTimersByTimeAsync(300);
      skip();
      await vi.advanceTimersByTimeAsync(0);
      expect(done).toHaveBeenCalledOnce();
      expect(box.children.length).toBe(0);
    }
  });
});

describe('the results card', () => {
  const view = (o: Partial<ResultsView> = {}): ResultsView => ({ headline: 'Brilliant!', stars: 2, coins: 12, newInTown: [], onHome: vi.fn(), ...o });
  const buttons = () => [...box.querySelectorAll<HTMLButtonElement>('.results .row button')].map((b) => b.getAttribute('aria-label'));

  it('has at most two buttons: again, and the way back', () => {
    showResults(box, view());
    expect(buttons()).toEqual(['Back to town']);
    box.replaceChildren();
    showResults(box, view({ onAgain: vi.fn() }));
    expect(buttons()).toEqual(['Back to town', 'Again']);
    box.replaceChildren();
    const onContinue = vi.fn();
    showResults(box, view({ onAgain: vi.fn(), onContinue, continueLabel: 'Map' }));
    expect(buttons()).toEqual(['Again', 'Map']);
    box.querySelectorAll<HTMLButtonElement>('.results .row button')[1].click();
    expect(onContinue).toHaveBeenCalledOnce();
    expect(box.querySelector('.results')).toBeNull();
    box.replaceChildren();
    showResults(box, view({ onAgain: vi.fn(), againLabel: 'Keep building' }));
    expect(buttons()).toEqual(['Back to town', 'Keep building']);
    box.replaceChildren();
    showResults(box, view({ homeLabel: 'All aboard!' }));
    expect(buttons()).toEqual(['All aboard!']);
  });

  it('shows a star even when a game says none', () => {
    showResults(box, view({ stars: 0 }));
    expect(box.querySelectorAll('.stars .got')).toHaveLength(1);
  });

  it('reads one happy line aloud', () => {
    expect(happyLine(view())).toBe('Brilliant! Two stars!');
    expect(happyLine(view({ stars: 0 }))).toBe('Brilliant! One star!');
    expect(happyLine(view({ headline: '2nd place', personalBest: true }))).toBe("2nd place! That's your best ever!");
    expect(happyLine(view({ stars: undefined, coins: 1 }))).toBe('Brilliant! 1 coin for you!');
    expect(happyLine(view({ newInTown: [{ id: 'x' } as any], personalBest: true }))).toBe("Brilliant! There's something new in town!");
  });

  it('never talks about losing, in any game', () => {
    const files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(d, e.name)) : e.name.endsWith('.ts') ? [join(d, e.name)] : []));
    const bad: string[] = [];
    for (const f of [...files(resolve(__dirname, '../src/games')), resolve(__dirname, '../src/core/runner.ts')]) {
      for (const line of readFileSync(f, 'utf8').split('\n')) if (/headline/.test(line) && /game over|failed|\blost\b|\blose\b/i.test(line)) bad.push(`${f}: ${line.trim()}`);
    }
    expect(bad).toEqual([]);
  });
});

it('the Homework Hub uses the same ones', () => {
  expect(hub.confettiBurst).toBe(confettiBurst);
  expect(hub.threeStars).toBe(threeStars);
});
