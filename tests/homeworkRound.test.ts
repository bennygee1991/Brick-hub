import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const said: string[] = [];
vi.mock('../src/homework/speech', async (real) => ({ ...(await real<object>()), speak: (t: string) => { if (t) said.push(t); }, hush: () => {} }));
import { calmFrom } from '../src/core/calm';
import { fam, progressFor, settingsFor, useFamilyStorage } from '../src/family/family';
import { speedStars, starsFor } from '../src/homework/stars';
import { openRound, type RoundSummary } from '../src/homework/round';
import { openFactPractice } from '../src/homework/timesTables';
import { openTimesTables } from '../src/homework/workshop/world';

const mem = () => { const d: Record<string, string> = {}; return { getItem: (k: string) => d[k] ?? null, setItem: (k: string, v: string) => { d[k] = v; } }; };
const child = (key: string) => fam().family.children.find((c) => c.key === key)!;
const all = (sel: string) => [...document.querySelectorAll<HTMLElement>(sel)];
const tap = (label: string) => { const b = all('button').find((x) => !x.closest('[hidden]') && (x.textContent?.trim() === label || x.getAttribute('aria-label') === label)); expect(b, `a "${label}" button`).toBeTruthy(); b!.click(); };
/** The round on top (a world is an .hw-round too, but has its own class). */
const round = () => all('.hw-round:not(.nr-world)').find((r) => r.querySelector('.hw-answer, .hw-end') && !r.hidden);

/** Answers every question right until the results card is up. */
function play() {
  for (let i = 0; i < 40 && !document.querySelector('.hw-end'); i++) {
    vi.advanceTimersByTime(1700);
    const q = (window as any).__round.q();
    if (!q || (window as any).__round.closed()) continue;
    if (q.input === 'choice') all('.hw-choice').find((b) => b.textContent === q.answer || b.getAttribute('aria-label') === q.answer)?.click();
    else { for (const d of q.answer) all('.hw-key').find((b) => b.textContent === d)?.click(); all('.hw-key.ok')[0]?.click(); }
    vi.advanceTimersByTime(950);
  }
  expect(document.querySelector('.hw-end')).toBeTruthy();
}

beforeEach(() => {
  vi.useFakeTimers();
  window.history.replaceState(null, '', '/?test');
  document.body.replaceChildren();
  said.length = 0;
  useFamilyStorage(mem());
  // Goals far away, so no ticket takes the Again button off the card
  for (const c of fam().family.children) settingsFor(c.key).goal.target = 500;
});
afterEach(() => vi.useRealTimers());

describe('closing a round early', () => {
  it('the first question is never asked once they have gone', () => {
    for (const key of ['ezra', 'ebony']) {
      const closed = vi.fn();
      openRound(document.body, { child: child(key), activity: key === 'ezra' ? 'rocket' : 'maths3', onClose: closed });
      const hello = said.length;
      tap('Back to the classroom');
      vi.advanceTimersByTime(5000);
      expect([closed.mock.calls.length, said.length, all('.hw-choice, .hw-key').length], key).toEqual([1, hello, 0]);
    }
  });
  it('nor when the screen behind closes it', () => {
    const close = openRound(document.body, { child: child('ezra'), activity: 'rocket', onClose: () => {} });
    const hello = said.length;
    close();
    vi.advanceTimersByTime(5000);
    expect([said.length, all('.hw-round').length]).toEqual([hello, 0]);
  });
  it('one left open does ask it', () => {
    openRound(document.body, { child: child('ezra'), activity: 'rocket', onClose: () => {} });
    const hello = said.length;
    vi.advanceTimersByTime(1700);
    expect(said.length).toBeGreaterThan(hello);
  });
});

describe('three stars', () => {
  it('one for finishing, two for the pass mark, three for nearly all of them', () => {
    const row = (total: number, young: boolean) => Array.from({ length: total + 1 }, (_, r) => starsFor(r, total, young)).join('');
    expect(row(6, false)).toBe('1111233');
    expect(row(6, true)).toBe('1111333');
    expect(row(8, false)).toBe('111111233');
    expect(row(8, true)).toBe('111111333');
    expect(row(5, false)).toBe('111133');
    expect(row(4, true)).toBe('11133');
    expect(starsFor(0, 0, true)).toBe(1);
  });
  it('a speed run is only against their own best', () => {
    expect([speedStars(9, 8), speedStars(8, 8), speedStars(3, 8), speedStars(0, 0), speedStars(1, 0)]).toEqual([3, 2, 1, 1, 3]);
  });
  it('a finished round shows exactly three, and a mission keeps its best', () => {
    const c = child('ebony');
    const close = openTimesTables(document.body, { child: c, onClose: () => {} });
    vi.advanceTimersByTime(500);
    const w = (window as any).__workshop;
    const rec = () => progressFor('ebony').workshop!['3:packer'];
    // Played before stars were kept: worked out from the score, and never lost
    progressFor('ebony').workshop = { '3:packer': { watched: true, together: 5 } };
    w.planet(0);
    const on = (kind: string) => all(`.nr-mission.${kind} .hw-stars3-small .on`).length;
    expect([on('together'), on('own')]).toEqual([3, 0]);
    w.done(0, 'together', { right: 1, wrong: 4, ticket: null, total: 5 });
    expect(all('.hw-end .stars .icon')).toHaveLength(3);
    expect(all('.hw-end .stars .got')).toHaveLength(1);
    expect(rec().stars).toEqual({ together: 3 });
    w.done(0, 'own', { right: 4, wrong: 2, ticket: null, total: 6 });
    w.done(0, 'own', { right: 2, wrong: 4, ticket: null, total: 6 });
    expect(rec().stars).toEqual({ together: 3, own: 2 });
    w.planet(0);
    expect([on('together'), on('own')]).toEqual([3, 2]);
    close();
  });
});

describe('celebrations', () => {
  it('calm mode has far less confetti at the end of a round', () => {
    const bits = (calm: boolean) => {
      // Straight to the results: the scene's finale comes first otherwise
      settingsFor('ebony').access = { calm, scenes: false }; calmFrom(() => !!settingsFor('ebony').access?.calm);
      document.body.replaceChildren();
      openRound(document.body, { child: child('ebony'), activity: 'tables', tables: [2], onClose: () => {} });
      play();
      return all('.confetti i').length;
    };
    const full = bits(false), few = bits(true);
    calmFrom(() => false);
    expect(full).toBe(50);
    expect(few).toBeLessThanOrEqual(25);
    expect(few).toBeGreaterThan(0);
  });
});

describe('Again', () => {
  it('a round asks its caller to open it again, and never opens one itself', () => {
    const sums: RoundSummary[] = [];
    openRound(document.body, { child: child('ebony'), activity: 'tables', tables: [2], onClose: (s) => sums.push(s) });
    play(); tap('Again');
    expect([sums.length, sums[0].again, all('.hw-round').length]).toEqual([1, true, 0]);
  });

  it('in the workshop: the world stays hidden behind the second round, and closing the world closes it', () => {
    const close = openTimesTables(document.body, { child: child('ebony'), onClose: () => {} });
    vi.advanceTimersByTime(500);
    (window as any).__workshop.ctx.round({ activity: 'tables', tables: [3] });
    const world = document.querySelector<HTMLElement>('.nr-world')!;
    play();
    expect(world.hidden).toBe(true);
    tap('Again');
    vi.advanceTimersByTime(1000);
    expect([world.hidden, !!round()]).toEqual([true, true]);
    close();
    vi.advanceTimersByTime(3000);
    expect(all('.hw-round')).toHaveLength(0);
  });

  it('in fact practice inside the workshop: the same, two screens deep', () => {
    const close = openTimesTables(document.body, { child: child('ebony'), onClose: () => {} });
    vi.advanceTimersByTime(500);
    all('.nr-dock .tw-dock')[0].click();
    all('.tw-lights')[0].click();
    tap('Practise');
    play(); tap('Again');
    vi.advanceTimersByTime(1000);
    expect([document.querySelector<HTMLElement>('.nr-world')!.hidden, !!round()]).toEqual([true, true]);
    close();
    vi.advanceTimersByTime(3000);
    expect(all('.hw-round')).toHaveLength(0);
  });
});

describe('Fact practice', () => {
  it('never times Ezra: no Beat the Bell button, and no clock whoever asks', () => {
    const close = openFactPractice(document.body, { child: child('ezra'), onClose: () => {} });
    all('.tw-lights')[0].click();
    expect(all('.tt-mode').map((b) => b.className)).toEqual(['tt-mode learn', 'tt-mode practise']);
    tap('Say it again');
    expect(said.join(' ')).not.toMatch(/clock|race|speed/i);
    (window as any).__tables.run('speed', [2]);
    expect(round()).toBeUndefined();
    close();
    const stop = openRound(document.body, { child: child('ezra'), activity: 'speed', tables: [2], onClose: () => {} });
    vi.advanceTimersByTime(5000);
    expect(all('.hw-speed-clock')).toHaveLength(0);
    play();
    expect(progressFor('ezra').bests.speed ?? 0).toBe(0);
    stop();
  });

  it('keeps Beat the Bell for Ebony-Rose', () => {
    const close = openFactPractice(document.body, { child: child('ebony'), onClose: () => {} });
    all('.tw-lights')[2].click();
    expect(all('.tt-mode').map((b) => b.textContent)).toEqual(['Learn', 'Practise', 'Beat the Bell']);
    all('.tw-lights')[3].click();
    expect(all('.tt-mode').map((b) => b.textContent)).toEqual(['Mix', 'Beat the Bell']);
    close();
    const stop = openRound(document.body, { child: child('ebony'), activity: 'speed', tables: [2], onClose: () => {} });
    expect(all('.hw-speed-clock')).toHaveLength(1);
    stop();
  });

  it('shows a picture for every step of the 12 times table', () => {
    settingsFor('ebony').upTo12 = true;
    const close = openFactPractice(document.body, { child: child('ebony'), onClose: () => {} });
    (window as any).__tables.learn(12);
    for (let k = 1; k <= 12; k++) { expect(all('.tt-learn-sum')[0].textContent).toBe(`${k} × 12 = ${k * 12}`); expect(all('.tt-learn-pic svg'), String(k)).toHaveLength(1); if (k < 12) tap('Next'); }
    close();
  });

  it('never shows a minus number or a percentage on the wall, even after a dip', () => {
    progressFor('ebony').skills['tt-8'] = { seen: 20, right: 14, recent: [...Array(10).fill(true), ...Array.from({ length: 10 }, (_, i) => i < 4)] } as never;
    const close = openTimesTables(document.body, { child: child('ebony'), onClose: () => {} });
    vi.advanceTimersByTime(500);
    all('.nr-dock .tw-dock')[0].click();
    const words = all('.tw-wall-main')[0].textContent + all('.tw-lights').map((r) => r.getAttribute('aria-label')).join(' ');
    expect(words).toContain('8 times table'); expect(words).not.toMatch(/[-−–]\s*\d|%/);
    close();
  });
});
