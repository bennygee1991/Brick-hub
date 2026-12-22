// @vitest-environment jsdom
/** The Play games frame: a game's answers count exactly like a round's, and only the frame keeps score. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fam, progressFor, today, useFamilyStorage, type Child } from '../src/family/family';
import { openPlay, type PlayApi, type PlayGame } from '../src/homework/play/play';
import type { Question } from '../src/homework/questions';
import { ROCKET } from '../src/homework/rocket/world';
import { openRound, type RoundSummary } from '../src/homework/round';
import { pagesFor } from '../src/homework/stickerBook';
import { clearStickerQueue } from '../src/homework/stickers';
import { openWorld, stationRecord, type WorldCtx } from '../src/homework/worlds/world';

const kid = (key: string): Child => fam().family.children.find((c) => c.key === key)!;
const all = (q: string) => [...document.querySelectorAll<HTMLElement>(q)];
let api: PlayApi, stopped = 0, seen: { young: boolean } | null = null;
const dummy: PlayGame = {
  id: 'dummy', name: 'Dummy', icon: '<svg class="dummy"></svg>', colour: '#3BA7E8', unlockAfter: 'number',
  skills: (ctx) => ctx.openSkills(), stars: (n) => (n >= 5 ? 3 : n >= 3 ? 2 : 1),
  start(_el, a, o) { api = a; seen = o; return () => { stopped++; }; },
};
beforeEach(() => {
  useFamilyStorage({ getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 } as Storage);
  vi.useFakeTimers(); vi.setSystemTime(new Date('2026-10-05T16:00:00')); history.replaceState(null, '', '/?test'); document.body.replaceChildren(); stopped = 0; clearStickerQueue();
});
afterEach(() => { vi.useRealTimers(); });
const open = (key: string) => openWorld({ ...ROCKET, games: [dummy] }, document.body, { child: kid(key), onClose: () => {} });
const win = (key: string) => { stationRecord(kid(key), 'rocket', key === 'ezra' ? 'R' : '3', 'number').part = '2026-10-01'; };

describe('Play games', () => {
  it('are locked until the station is won, and the padlock says what opens them', () => {
    let close = open('ezra');
    all('.play-open')[0].click();
    all('.play-card')[0].click();
    expect(document.querySelector('.nr-bubble')!.textContent).toBe('Win the nose cone at Number Planet to open Dummy!');
    expect(all('.play-game')).toHaveLength(0);
    close(); win('ezra'); close = open('ezra');
    all('.play-open')[0].click(); all('.play-card')[0].click();
    expect(all('.play-game')).toHaveLength(1);
    expect(seen).toMatchObject({ young: true });
    close();
    expect(stopped).toBe(1);
    expect(all('.play-game, .hw-round')).toHaveLength(0);
  });
  it("show three-star results, keep the child's own best and give a sticker once", () => {
    win('ebony');
    const close = open('ebony'), start = () => { (window as any).__rocket.play(dummy); };
    start(); api.end(3); api.end(9);
    expect(all('.stars .got')).toHaveLength(2);
    expect(progressFor('ebony').bests['play:dummy']).toBe(3);
    expect(today('ebony').rounds).toBe(1);
    expect(stopped).toBe(1);
    // Again is a fresh game, and a lower score never takes a best away
    all('.hw-end .btn.green')[0].click(); api.end(1);
    expect(progressFor('ebony').bests['play:dummy']).toBe(3);
    expect(all('.stars .got')).toHaveLength(1);
    all('.hw-end .btn.green')[0].click(); api.end(6);
    expect(progressFor('ebony').bests['play:dummy']).toBe(6);
    expect(document.querySelector('.hw-best')!.textContent).toBe('New best: 6!');
    expect(Object.keys(progressFor('ebony').stickers ?? {})).toEqual(['rocket:play:dummy']);
    close();
  });
  it('count answers exactly as a round does', () => {
    const q: Question = { skill: 'tt-3', say: '3 times 4', text: '3 × 4', input: 'choice', answer: '12', choices: ['12', '7', '9'], fact: true, factKey: '3x4' };
    const plan = [true, false, true];
    const tidy = (_k: string, v: unknown) => (typeof v === 'number' ? Math.round(v) : v);
    const book = () => { const p = progressFor('ebony'), d = today('ebony'); return JSON.parse(JSON.stringify({ d: { ...d, rounds: 0 }, skills: p.skills, facts: p.facts, log: p.factLog, levels: p.levels }, tidy)); };
    const blank = JSON.stringify(book());
    const ctx = { young: false, openSkills: () => ['tt-3'] } as unknown as WorldCtx;
    openPlay(document.body, { child: kid('ebony'), world: 'rocket', activity: 'tables', game: dummy, ctx, onClose: () => {} });
    expect(api.question().skill).toBe('tt-3');
    for (const ok of plan) api.answer(q, ok ? '12' : '7', ok, 2);
    api.end(2);
    const played = book();
    expect(played.d).toMatchObject({ correct: 2, wrong: 1, seconds: 6, byActivity: { tables: 3 } });
    // The same answers in a round
    useFamilyStorage({ getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 } as Storage);
    expect(JSON.stringify(book())).toBe(blank);
    let sum: RoundSummary | undefined;
    openRound(document.body, { child: kid('ebony'), activity: 'tables', onClose: (s) => { sum = s; }, source: { name: 'T', colour: '#3BA7E8', icon: '<svg></svg>', total: 3, next: () => q } });
    // Each one is answered two seconds after it is shown
    vi.advanceTimersByTime(700);
    for (const ok of plan) {
      vi.advanceTimersByTime(2000);
      if (ok) all('.hw-choice').find((b) => b.textContent === '12')!.click();
      else { for (let i = 0; i < 3 && !all('.hw-answer .btn.green').length; i++) all('.hw-choice:not([disabled])').find((b) => b.textContent !== '12')!.click(); all('.hw-answer .btn.green')[0].click(); }
      if (ok) vi.advanceTimersByTime(900);
    }
    expect(sum).toMatchObject({ right: 2, wrong: 1 });
    expect(book()).toEqual(played);
  });
  it('have their own row in the Sticker Book', () => {
    const cfg = ROCKET as { games?: PlayGame[] }, had = cfg.games;
    cfg.games = [dummy];
    expect(pagesFor(kid('ezra')).filter((p) => p.id === 'rocket').flatMap((p) => p.stickers).map((s) => s.id)).toContain('rocket:play:dummy');
    cfg.games = had;
  });
});
